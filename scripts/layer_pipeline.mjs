#!/usr/bin/env node
// Adapted from Google DemoLab nano-banana-parallax (Copyright 2026 Google LLC, Apache-2.0)
// for Volcengine Ark Seedream 5.5 and WorkBuddy domestic workflows.
/**
 * 2K/4K multi-plane RGBA asset pipeline and WCAG pixel-contrast auditor for 2.5D
 * scroll storytelling websites using Volcengine Ark (Doubao Seedream 5.5).
 *
 * Subcommands: check-env, generate, export-base, clean-rgba, preview, inspect-alpha, check-contrast
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const DEFAULT_BASE_URL = 'https://ark.cn-beijing.volces.com/api/v3';
const DEFAULT_MODEL = 'doubao-seedream-5-5-261028';
const REQUEST_TIMEOUT_MS = 300_000;
const CANVAS_2K = [2848, 1600];
const CANVAS_4K = [3840, 2160];
const BACKGROUNDS = new Set(['auto', 'transparent', 'opaque']);
const WEIGHT_MAP = { normal: 400, bold: 700, bolder: 700, lighter: 300 };
const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};
const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_RE =
  /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i;

const LIN_LUT = Float64Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rgbLuma = (r, g, b) =>
  0.2126 * LIN_LUT[r] + 0.7152 * LIN_LUT[g] + 0.0722 * LIN_LUT[b];
const wcagRatio = (l1, l2) =>
  (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

function parseEnvFile(filePath) {
  const loaded = [];
  if (!fs.existsSync(filePath)) return loaded;
  const content = fs.readFileSync(filePath, 'utf8');
  const rawLines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  // Support plain single-line raw API key files (e.g. ark-key.txt / seedream-key.txt)
  if (rawLines.length === 1 && !rawLines[0].includes('=')) {
    const rawKey = rawLines[0].replace(/^["']|["']$/g, '').trim();
    if (rawKey.length >= 16 && !process.env.ARK_API_KEY) {
      process.env.ARK_API_KEY = rawKey;
      loaded.push('ARK_API_KEY');
    }
    return loaded;
  }

  for (const line of rawLines) {
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim().replace(/^export\s+/, '');
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key] && val) {
      process.env[key] = val;
      loaded.push(key);
    }
  }
  return loaded;
}

function loadEnvFallback(explicitEnvPath = null) {
  if (explicitEnvPath) {
    parseEnvFile(path.resolve(explicitEnvPath));
    return explicitEnvPath;
  }
  if (process.env.ARK_API_KEY || process.env.API_KEY) return null;
  const home = os.homedir();
  const candidates = [
    path.resolve(process.cwd(), 'ark-key.txt'),
    path.resolve(process.cwd(), 'key.txt'),
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '..', 'ark-key.txt'),
    path.resolve(process.cwd(), '..', '.env'),
    path.resolve(process.cwd(), '..', '..', '.env'),
    path.join(home, '.workbuddy', 'seedream-key.txt'),
    path.join(home, '.workbuddy', 'seedream-parallax.env'),
    path.join(home, '.seedream-parallax.env'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const keys = parseEnvFile(p);
      if (keys.length > 0 && (process.env.ARK_API_KEY || process.env.API_KEY)) {
        return p;
      }
    }
  }
  return null;
}

export function parseNum(raw, label, lo = -Infinity, hi = Infinity, gt = false) {
  const s = String(raw ?? '').trim();
  const n = s ? Number(s) : NaN;
  if (!Number.isFinite(n) || (gt ? n <= lo : n < lo) || n > hi) {
    throw new Error(`Invalid ${label}: "${raw}".`);
  }
  return n;
}

function parseCanvasSize(sizeStr) {
  const s = String(sizeStr || '2K').trim().toUpperCase();
  if (s === '2K') return CANVAS_2K;
  if (s === '4K') return CANVAS_4K;
  const m = /^(\d+)X(\d+)$/.exec(s);
  if (m) return [Number(m[1]), Number(m[2])];
  throw new Error(`Unsupported --size "${sizeStr}". Use 2K, 4K, or WxH (e.g. 2848x1600).`);
}

function parseCssColor(raw) {
  const text = String(raw ?? '').trim();
  const hexM = HEX_RE.exec(text);
  if (hexM) {
    let h = hexM[1];
    if (h.length <= 4) h = h.replace(/(.)/g, '$1$1');
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
      h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    ];
  }
  const m = RGB_RE.exec(text);
  if (m) {
    const ch = [m[1], m[2], m[3]].map((v) =>
      Math.round(parseNum(v, `RGB channel in "${raw}"`, 0, 255))
    );
    const a = m[4] !== undefined ? parseNum(m[4], `alpha in "${raw}"`, 0, 1) : 1;
    return [...ch, a];
  }
  throw new Error(`Unsupported color format: ${JSON.stringify(raw)}`);
}

async function runEnvCheck(explicitEnvPath = null) {
  const loadedFrom = loadEnvFallback(explicitEnvPath);
  const major = Number(process.versions.node.split('.')[0]);
  const apiKey = process.env.ARK_API_KEY || process.env.API_KEY;
  const keyVar = process.env.ARK_API_KEY ? 'ARK_API_KEY' : process.env.API_KEY ? 'API_KEY' : null;
  const model = process.env.ARK_IMAGE_MODEL || DEFAULT_MODEL;
  const baseUrl = process.env.ARK_BASE_URL || DEFAULT_BASE_URL;

  let chromiumReady = false;
  let chromiumHint = '';
  try {
    const pw = await import('playwright');
    const exePath = pw.chromium.executablePath();
    chromiumReady = Boolean(exePath && fs.existsSync(exePath));
    if (!chromiumReady) chromiumHint = `Missing executable at ${exePath}`;
  } catch (err) {
    chromiumHint = err.message;
  }

  console.log('=== Seedream 5.5 Parallax Environment Check ===');
  console.log(`Node.js:          v${process.versions.node} ${major >= 22 ? '[OK]' : '[FAIL: requires >= 22]'}`);
  console.log(`API Key:          ${apiKey ? `[OK] ${keyVar} loaded (len=${apiKey.length}${loadedFrom ? `, from ${loadedFrom}` : ''})` : '[FAIL] Missing Volcengine Ark key. Create ark-key.txt (paste raw key) or ~/.workbuddy/seedream-key.txt or .env'}`);
  console.log(`Model / Base URL: ${model} @ ${baseUrl}`);
  console.log(`Playwright:       ${chromiumReady ? '[OK] Chromium executable ready' : `[WARN] ${chromiumHint} (run: npx playwright install chromium)`}`);

  if (major < 22 || !apiKey) {
    process.exit(1);
  }
}

export async function generateImage(
  prompt,
  outPath,
  refPaths = [],
  {
    model = process.env.ARK_IMAGE_MODEL || DEFAULT_MODEL,
    baseUrl = process.env.ARK_BASE_URL || DEFAULT_BASE_URL,
    imageSize = '2K',
    background = 'auto',
    envPath = null,
  } = {}
) {
  loadEnvFallback(envPath);
  const bg = String(background).toLowerCase();
  if (!BACKGROUNDS.has(bg)) {
    throw new Error(`Invalid --background "${background}". Use: auto, transparent, opaque.`);
  }
  const apiKey = process.env.ARK_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    throw new Error('Missing ARK_API_KEY (or API_KEY). Put ARK_API_KEY=... in .env or export it before generating.');
  }

  const effectiveModel = model || process.env.ARK_IMAGE_MODEL || DEFAULT_MODEL;
  const effectiveBaseUrl = baseUrl || process.env.ARK_BASE_URL || DEFAULT_BASE_URL;

  const [targetW, targetH] = parseCanvasSize(imageSize);
  // Seedream 5.5 native 16:9 2K pixel size is 2848x1600
  const apiSize = imageSize.toUpperCase() === '4K' ? '2848x1600' : `${targetW}x${targetH}`;

  const body = {
    model: effectiveModel,
    prompt,
    size: apiSize,
    output_format: 'png',
    response_format: 'url',
    watermark: false,
  };
  if (bg === 'transparent' || bg === 'opaque') {
    body.background = bg;
  }

  if (refPaths.length > 0) {
    const encodedRefs = [];
    for (const refPath of refPaths) {
      const mime = MIME_BY_EXT[path.extname(refPath).toLowerCase()] || 'image/png';
      const b64 = (await fsp.readFile(refPath)).toString('base64');
      encodedRefs.push(`data:${mime};base64,${b64}`);
    }
    body.image = encodedRefs.length === 1 ? encodedRefs[0] : encodedRefs;
  }

  const endpoint = `${effectiveBaseUrl.replace(/\/+$/, '')}/images/generations`;
  const backoffMs = [0, 3000, 6000, 12000];
  let imageBytes = null;
  let usageInfo = null;
  let elapsedSec = '0';

  for (let attempt = 0; attempt < backoffMs.length; attempt++) {
    if (backoffMs[attempt] > 0) await sleep(backoffMs[attempt]);
    const t0 = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timer);
      elapsedSec = ((Date.now() - t0) / 1000).toFixed(1);
      const rawText = await res.text();
      let payload;
      try {
        payload = JSON.parse(rawText);
      } catch {
        payload = { raw: rawText.slice(0, 300) };
      }
      if (!res.ok) {
        const msg = payload?.error?.message || JSON.stringify(payload);
        const nonRetryable = res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 409 && res.status !== 429;
        if (nonRetryable || attempt === backoffMs.length - 1) {
          throw new Error(`Ark HTTP ${res.status}: ${msg}`);
        }
        console.warn(`[${effectiveModel} attempt ${attempt + 1}] HTTP ${res.status}: ${msg}; retrying...`);
        continue;
      }
      const item = payload?.data?.[0];
      usageInfo = payload?.usage || null;
      if (item?.b64_json) {
        imageBytes = Buffer.from(item.b64_json, 'base64');
      } else if (item?.url) {
        const imgRes = await fetch(item.url);
        if (!imgRes.ok) throw new Error(`Failed downloading generated image URL: HTTP ${imgRes.status}`);
        imageBytes = Buffer.from(await imgRes.arrayBuffer());
      }
      if (imageBytes) break;
      console.warn(`[${effectiveModel} attempt ${attempt + 1}] Empty image payload; retrying...`);
    } catch (err) {
      clearTimeout(timer);
      if (attempt === backoffMs.length - 1) throw err;
      console.warn(`[${effectiveModel} attempt ${attempt + 1}] ${err.message}; retrying...`);
    }
  }

  if (!imageBytes) {
    throw new Error('Model response contained no image payload.');
  }

  let meta = await sharp(imageBytes).metadata();
  if (meta.width !== targetW || meta.height !== targetH) {
    imageBytes = await sharp(imageBytes)
      .resize(targetW, targetH, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
      .png()
      .toBuffer();
    meta = await sharp(imageBytes).metadata();
  }

  await fsp.mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
  await fsp.writeFile(outPath, imageBytes);
  console.log(
    `Saved generated image -> ${outPath} (${elapsedSec}s, ${(imageBytes.length / 1024).toFixed(1)} KB, ` +
      `${meta.width}x${meta.height}, channels=${meta.channels}, hasAlpha=${Boolean(meta.hasAlpha)}` +
      `${usageInfo ? `, tokens=${usageInfo.output_tokens ?? usageInfo.total_tokens}` : ''})`
  );
  return outPath;
}

export async function exportBasePlate(srcPath, outWebpPath, { canvasSize = CANVAS_2K, quality = 88 } = {}) {
  const [w, h] = canvasSize;
  const meta = await sharp(srcPath).metadata();
  let pipe = sharp(srcPath).removeAlpha();
  if (meta.width !== w || meta.height !== h) {
    pipe = pipe.resize(w, h, { fit: 'fill', kernel: sharp.kernel.lanczos3 });
  }
  await fsp.mkdir(path.dirname(path.resolve(outWebpPath)), { recursive: true });
  await pipe.webp({ quality, effort: 4 }).toFile(outWebpPath);
  console.log(`Exported opaque scene plate -> ${outWebpPath} (${w}x${h})`);
  return outWebpPath;
}

export async function createPreviewImage(srcPath, outJpgPath, { maxWidth = 1280, checker = 'auto', quality = 84 } = {}) {
  const meta = await sharp(srcPath).metadata();
  const targetW = Math.min(maxWidth, meta.width || maxWidth);
  const targetH = Math.max(1, Math.round(((meta.height || 720) * targetW) / (meta.width || 1280)));
  const useChecker = checker === true || (checker === 'auto' && Boolean(meta.hasAlpha));

  await fsp.mkdir(path.dirname(path.resolve(outJpgPath)), { recursive: true });
  if (useChecker) {
    const bg = Buffer.alloc(targetW * targetH * 3);
    for (let y = 0; y < targetH; y++) {
      for (let x = 0; x < targetW; x++) {
        const v = (((x >> 4) + (y >> 4)) & 1) === 0 ? 28 : 48;
        const idx = (y * targetW + x) * 3;
        bg[idx] = v; bg[idx + 1] = v; bg[idx + 2] = v;
      }
    }
    const fg = await sharp(srcPath).ensureAlpha().resize(targetW, targetH, { fit: 'fill' }).png().toBuffer();
    await sharp(bg, { raw: { width: targetW, height: targetH, channels: 3 } })
      .composite([{ input: fg }])
      .jpeg({ quality, mozjpeg: true })
      .toFile(outJpgPath);
  } else {
    await sharp(srcPath)
      .resize(targetW, targetH, { fit: 'fill' })
      .flatten({ background: { r: 20, g: 22, b: 26 } })
      .jpeg({ quality, mozjpeg: true })
      .toFile(outJpgPath);
  }

  const stat = await fsp.stat(outJpgPath);
  console.log(
    `Exported inspection preview -> ${outJpgPath} ` +
      `(${targetW}x${targetH}, ${(stat.size / 1024).toFixed(1)} KB${useChecker ? ', dark-checkerboard' : ''})`
  );
  return outJpgPath;
}

function boxSum2d(mask, width, height, radius) {
  const pad = radius + 1;
  const pw = width + 2 * radius + 1;
  const csum = new Int32Array(pw * (height + 2 * radius + 1));

  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    const dst = (y + pad) * pw;
    const prev = dst - pw;
    for (let x = 0; x < width; x++) {
      rowSum += mask[y * width + x];
      csum[dst + x + pad] = csum[prev + x + pad] + rowSum;
    }
    for (let x = width; x < width + radius; x++) {
      csum[dst + x + pad] = csum[prev + x + pad] + rowSum;
    }
  }
  for (let y = height; y < height + radius; y++) {
    const dst = (y + pad) * pw;
    csum.copyWithin(dst, dst - pw, dst);
  }

  const win = 2 * radius + 1;
  const out = new Int32Array(width * height);
  for (let y = 0; y < height; y++) {
    const r1 = (y + win) * pw;
    const r0 = y * pw;
    for (let x = 0; x < width; x++) {
      out[y * width + x] = csum[r1 + x + win] - csum[r0 + x + win] - csum[r1 + x] + csum[r0 + x];
    }
  }
  return out;
}

async function writeRgbaWebp(rgbaBuf, width, height, outPath, quality) {
  await fsp.mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
  await sharp(rgbaBuf, { raw: { width, height, channels: 4 } })
    .webp({ quality, effort: 4, alphaQuality: 100, exact: true })
    .toFile(outPath);
}

export async function cleanRgbaLayer(
  rawRgbaPath,
  outWebpPath,
  {
    bleedRgb = [12, 18, 16],
    flipX = false,
    minNeighbors = 60,
    windowRadius = 10,
    canvasSize = CANVAS_2K,
    pngOutPath = null,
    splitFlanksOut = null,
    quality = 88,
  } = {}
) {
  const [targetW, targetH] = canvasSize;
  const meta = await sharp(rawRgbaPath).metadata();
  let pipe = sharp(rawRgbaPath).ensureAlpha();
  if (meta.width !== targetW || meta.height !== targetH) {
    pipe = pipe.resize(targetW, targetH, { fit: 'fill', kernel: sharp.kernel.lanczos3 });
  }
  if (flipX) pipe = pipe.flop();

  const { data, info } = await pipe.raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const total = width * height;
  const buf = Buffer.from(data);

  const mask = new Uint8Array(total);
  for (let i = 0; i < total; i++) mask[i] = buf[i * 4 + 3] > 10 ? 1 : 0;

  const neighbors = boxSum2d(mask, width, height, windowRadius);
  const [br, bg, bb] = bleedRgb;
  const upperPixels = Math.floor(height / 2) * width;
  let zeroCount = 0;
  let upperZeroCount = 0;

  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    if (buf[idx + 3] > 0 && neighbors[i] < minNeighbors) buf[idx + 3] = 0;
    if (buf[idx + 3] === 0) {
      buf[idx] = br;
      buf[idx + 1] = bg;
      buf[idx + 2] = bb;
      zeroCount++;
      if (i < upperPixels) upperZeroCount++;
    }
  }

  await writeRgbaWebp(buf, width, height, outWebpPath, quality);

  if (pngOutPath) {
    await fsp.mkdir(path.dirname(path.resolve(pngOutPath)), { recursive: true });
    await sharp(buf, { raw: { width, height, channels: 4 } }).png().toFile(pngOutPath);
  }

  if (splitFlanksOut) {
    const mid = Math.floor(width / 2);
    const leftBuf = Buffer.from(buf);
    const rightBuf = Buffer.from(buf);
    for (let y = 0; y < height; y++) {
      for (let x = mid; x < width; x++) {
        const i = (y * width + x) * 4;
        leftBuf[i] = br; leftBuf[i + 1] = bg; leftBuf[i + 2] = bb; leftBuf[i + 3] = 0;
      }
      for (let x = 0; x < mid; x++) {
        const i = (y * width + x) * 4;
        rightBuf[i] = br; rightBuf[i + 1] = bg; rightBuf[i + 2] = bb; rightBuf[i + 3] = 0;
      }
    }
    await writeRgbaWebp(leftBuf, width, height, splitFlanksOut[0], quality);
    await writeRgbaWebp(rightBuf, width, height, splitFlanksOut[1], quality);
    console.log(`Split paired foreground flanks -> ${splitFlanksOut[0]} & ${splitFlanksOut[1]}`);
  }

  const transPct = ((100 * zeroCount) / total).toFixed(1);
  const upperPct = ((100 * upperZeroCount) / upperPixels).toFixed(1);
  console.log(
    `Cleaned RGBA layer -> ${outWebpPath} ` +
      `(transparent=${transPct}%, upper_half_open=${upperPct}%${flipX ? ', flipped_x=true' : ''})`
  );
  return outWebpPath;
}

export async function inspectAlphaBounds(rgbaPath) {
  const { data, info } = await sharp(rgbaPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const colSolid = new Int32Array(width);
  const rowSolid = new Int32Array(height);
  const colVis = new Int32Array(width);
  const rowVis = new Int32Array(height);
  let zeros = 0, bL = 0, bR = 0, bT = 0, bB = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (a === 0) zeros++;
      if (a > 240) { colSolid[x]++; rowSolid[y]++; }
      if (a > 20) { colVis[x]++; rowVis[y]++; }
      if (a > 200) {
        if (x < 4) bL++;
        if (x >= width - 4) bR++;
        if (y < 4) bT++;
        if (y >= height - 4) bB++;
      }
    }
  }

  const span = (arr, denom, thresh) => {
    let first = -1, last = -1;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] / denom > thresh) {
        if (first === -1) first = i;
        last = i;
      }
    }
    return first === -1
      ? null
      : `${((first / arr.length) * 100).toFixed(2)}% .. ${((last / arr.length) * 100).toFixed(2)}%`;
  };

  const bw = height * Math.min(4, width);
  const bh = width * Math.min(4, height);
  const anchored = [
    bL / bw > 0.06 && 'left',
    bR / bw > 0.06 && 'right',
    bT / bh > 0.06 && 'top',
    bB / bh > 0.06 && 'bottom',
  ].filter(Boolean);

  const transPct = ((100 * zeros) / (width * height)).toFixed(1);
  console.log(`${path.basename(rgbaPath)}: ${width}x${height}, transparent=${transPct}%`);
  const anchorText = anchored.length ? anchored.join(', ') : 'NONE (warning: floating island!)';
  console.log(`  anchored outer borders: ${anchorText}`);
  for (const [label, val] of [
    ['visible X span (>5%): ', span(colVis, height, 0.05)],
    ['visible Y span (>5%): ', span(rowVis, width, 0.05)],
    ['solid X band (>85%):  ', span(colSolid, height, 0.85)],
    ['solid Y band (>85%):  ', span(rowSolid, width, 0.85)],
  ]) {
    if (val) console.log(`  ${label} ${val}`);
  }
}

function percentileSorted(arr, q) {
  if (arr.length <= 1) return arr[0] ?? 0;
  const idx = (q / 100) * (arr.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return lo === hi ? arr[lo] : arr[lo] + (idx - lo) * (arr[hi] - arr[lo]);
}

function resolveBoxPixels(region, imgW, imgH) {
  const norm = (vals) => Math.max(...vals.map(Math.abs)) <= 1.05;
  let x0, y0, x1, y1;
  if ('x0' in region && 'y0' in region && 'x1' in region && 'y1' in region) {
    [x0, y0, x1, y1] = ['x0', 'y0', 'x1', 'y1'].map((k) => parseNum(region[k], k));
    if (norm([x0, y0, x1, y1])) { x0 *= imgW; x1 *= imgW; y0 *= imgH; y1 *= imgH; }
  } else {
    let [x, y, w, h] = ['x', 'y', 'w', 'h'].map((k) => parseNum(region[k], k));
    if (norm([x, y, w, h])) { x *= imgW; w *= imgW; y *= imgH; h *= imgH; }
    x0 = x; y0 = y; x1 = x + w; y1 = y + h;
  }
  const ix0 = Math.max(0, Math.min(imgW - 2, Math.round(x0)));
  const iy0 = Math.max(0, Math.min(imgH - 2, Math.round(y0)));
  return [
    ix0,
    iy0,
    Math.max(ix0 + 2, Math.min(imgW, Math.round(x1))),
    Math.max(iy0 + 2, Math.min(imgH, Math.round(y1))),
  ];
}

function patchBgStats(rgb, imgW, x0, y0, x1, y1, fgRgb, fgAlpha, fgLuma) {
  const [fr, fg, fb] = fgRgb;
  const threshSq = 38 * 38;
  const w = x1 - x0;
  const total = (y1 - y0) * w;
  const translucent = fgAlpha < 0.999;

  let [mr, mg, mb] = fgRgb;
  if (translucent && total > 0) {
    const step = Math.max(1, Math.floor(total / 256));
    const sr = [], sg = [], sb = [];
    for (let p = 0; p < total; p += step) {
      const i = ((y0 + Math.floor(p / w)) * imgW + x0 + (p % w)) * 3;
      sr.push(rgb[i]); sg.push(rgb[i + 1]); sb.push(rgb[i + 2]);
    }
    const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
    mr = fgAlpha * fr + (1 - fgAlpha) * med(sr);
    mg = fgAlpha * fg + (1 - fgAlpha) * med(sg);
    mb = fgAlpha * fb + (1 - fgAlpha) * med(sb);
  }

  let bgCount = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * imgW + x) * 3;
      const dr = rgb[i] - mr, dg = rgb[i + 1] - mg, db = rgb[i + 2] - mb;
      if (dr * dr + dg * dg + db * db > threshSq) bgCount++;
    }
  }

  const useAll = bgCount < Math.max(20, Math.floor(0.45 * total));
  const count = useAll ? total : bgCount;
  const ratios = new Float64Array(count);
  const lumas = new Float64Array(count);
  const rs = new Uint8Array(count);
  const gs = new Uint8Array(count);
  const bs = new Uint8Array(count);

  let k = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * imgW + x) * 3;
      const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
      const dr = r - mr, dg = g - mg, db = b - mb;
      if (!useAll && dr * dr + dg * dg + db * db <= threshSq) continue;
      const bgLuma = rgbLuma(r, g, b);
      const effFgLuma = translucent
        ? rgbLuma(
            Math.round(fgAlpha * fr + (1 - fgAlpha) * r),
            Math.round(fgAlpha * fg + (1 - fgAlpha) * g),
            Math.round(fgAlpha * fb + (1 - fgAlpha) * b)
          )
        : fgLuma;
      lumas[k] = bgLuma;
      ratios[k] = wcagRatio(effFgLuma, bgLuma);
      rs[k] = r; gs[k] = g; bs[k] = b;
      k++;
    }
  }

  ratios.sort(); rs.sort(); gs.sort(); bs.sort();
  let sum = 0;
  for (let i = 0; i < count; i++) sum += lumas[i];
  const mean = count ? sum / count : 0;
  let sq = 0;
  for (let i = 0; i < count; i++) sq += (lumas[i] - mean) ** 2;

  return {
    ratios,
    std: count ? Math.sqrt(sq / count) : 0,
    medBgRgb: [rs, gs, bs].map((c) => Math.round(percentileSorted(c, 50))),
  };
}

export async function checkPixelContrast(
  imagePath,
  regions,
  { minRatioOverride = null, worstFactor = 0.85, maxLumaStd = 0.2, allowBusyBg = false } = {}
) {
  if (minRatioOverride !== null && minRatioOverride !== undefined) {
    minRatioOverride = parseNum(minRatioOverride, '--min-ratio', 0, Infinity, true);
  }
  maxLumaStd = parseNum(maxLumaStd, '--max-luma-std', 0, 1);

  const { data, info } = await sharp(imagePath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: imgW, height: imgH } = info;
  console.log(`Pixel-contrast audit on ${path.basename(imagePath)} (${imgW}x${imgH}):`);

  let allPassed = true;
  const results = [];

  for (const region of regions) {
    const label = String(region.label || 'text');
    const [fr, fg, fb, fgAlpha] = parseCssColor(region.color);
    const fgRgb = [fr, fg, fb];
    const fontSize = region.fontSize != null && region.fontSize !== ''
      ? parseNum(String(region.fontSize).trim().replace(/px$/i, ''), 'fontSize', 0, Infinity, true)
      : 16;
    const rawW = String(region.fontWeight ?? 400).trim().toLowerCase();
    const fontWeight = Object.hasOwn(WEIGHT_MAP, rawW)
      ? WEIGHT_MAP[rawW]
      : Math.round(parseNum(rawW, 'fontWeight', 1, 1000));
    const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
    const reqRatio =
      minRatioOverride ??
      (region.minRatio != null
        ? parseNum(region.minRatio, `${label}.minRatio`, 0, Infinity, true)
        : isLarge ? 3.0 : 4.5);
    const reqWorst = reqRatio * worstFactor;

    const [x0, y0, x1, y1] = resolveBoxPixels(region, imgW, imgH);
    const fgLuma = rgbLuma(fr, fg, fb);
    const main = patchBgStats(data, imgW, x0, y0, x1, y1, fgRgb, fgAlpha, fgLuma);
    const medRatio = percentileSorted(main.ratios, 50);
    const worstP15 = percentileSorted(main.ratios, 15);
    const bgStd = main.std;

    const boxW = x1 - x0;
    const boxH = y1 - y0;
    const botY0 = Math.max(y0, Math.min(y1 - 2, y0 + Math.round(boxH * 0.7)));
    const bot = patchBgStats(data, imgW, x0, botY0, x1, y1, fgRgb, fgAlpha, fgLuma);
    const lastLineMed = percentileSorted(bot.ratios, 50);
    const lastLineP20 = percentileSorted(bot.ratios, 20);

    let worstCellMed = medRatio;
    if (boxW >= 30 && boxH >= 16) {
      const cols = boxW >= 90 ? 3 : 2;
      for (let r = 0; r < 2; r++) {
        const cy0 = y0 + Math.round((boxH * r) / 2);
        const cy1 = y0 + Math.round((boxH * (r + 1)) / 2);
        for (let c = 0; c < cols; c++) {
          const cx0 = x0 + Math.round((boxW * c) / cols);
          const cx1 = x0 + Math.round((boxW * (c + 1)) / cols);
          if (cx1 > cx0 && cy1 > cy0) {
            const cell = patchBgStats(data, imgW, cx0, cy0, cx1, cy1, fgRgb, fgAlpha, fgLuma);
            worstCellMed = Math.min(worstCellMed, percentileSorted(cell.ratios, 50));
          }
        }
      }
    }

    const reasons = [];
    if (medRatio < reqRatio) reasons.push(`median ${medRatio.toFixed(2)}:1 < ${reqRatio.toFixed(2)}:1`);
    if (worstP15 < reqWorst) reasons.push(`worst-15% ${worstP15.toFixed(2)}:1 < ${reqWorst.toFixed(2)}:1`);
    if (worstCellMed < reqWorst) {
      reasons.push(`worst-subcell ${worstCellMed.toFixed(2)}:1 < ${reqWorst.toFixed(2)}:1`);
    }
    if (lastLineP20 < reqWorst) {
      reasons.push(`last-line(bot-30%) ${lastLineP20.toFixed(2)}:1 < ${reqWorst.toFixed(2)}:1`);
    }
    if (!(allowBusyBg || region.allowBusyBg) && bgStd > maxLumaStd) {
      reasons.push(`crosses horizon/busy edge (bg_std=${bgStd.toFixed(2)} > ${maxLumaStd.toFixed(2)})`);
    }

    const passed = reasons.length === 0;
    results.push({
      label, passed, medRatio, worstCellMed, worstP15, lastLineMed, lastLineP20, bgStd, reasons,
    });
    const metrics =
      `med=${medRatio.toFixed(2)}:1 cell_min=${worstCellMed.toFixed(2)}:1 ` +
      `p15=${worstP15.toFixed(2)}:1 last_line=${lastLineMed.toFixed(2)}:1` +
      `(p20=${lastLineP20.toFixed(2)}:1) std=${bgStd.toFixed(2)}`;
    if (!passed) {
      allPassed = false;
      const fgTag = `${fgRgb.join(', ')}${fgAlpha < 0.999 ? `, a=${fgAlpha.toFixed(2)}` : ''}`;
      console.log(
        `  [FAIL] ${label} (${Math.round(fontSize)}px, box=${x0},${y0}..${x1},${y1}): ` +
          `fg=(${fgTag}) bg_med=(${main.medBgRgb.join(', ')}) | ${metrics} -> ${reasons.join('; ')}`
      );
    } else {
      console.log(`  [PASS] ${label} (${Math.round(fontSize)}px, box=${x0},${y0}..${x1},${y1}): ${metrics}`);
    }
  }

  console.log(allPassed ? 'PIXEL-CONTRAST AUDIT PASSED.' : 'PIXEL-CONTRAST AUDIT FAILED.');
  return { passed: allPassed, results };
}

const ALL_CLI_OPTS = {
  help: { type: 'boolean', short: 'h' },
  env: { type: 'string' },
  prompt: { type: 'string' },
  out: { type: 'string' },
  ref: { type: 'string', multiple: true },
  model: { type: 'string' },
  size: { type: 'string' },
  background: { type: 'string' },
  src: { type: 'string' },
  width: { type: 'string' },
  checker: { type: 'boolean' },
  bleed: { type: 'string' },
  'flip-x': { type: 'boolean' },
  'png-out': { type: 'string' },
  'split-left': { type: 'string' },
  'split-right': { type: 'string' },
  image: { type: 'string' },
  boxes: { type: 'string', multiple: true },
  region: { type: 'string', multiple: true },
  'min-ratio': { type: 'string' },
  'max-luma-std': { type: 'string' },
  'allow-busy-bg': { type: 'boolean' },
};

const CMD_FLAGS = {
  'check-env': ['help', 'env'],
  generate: ['help', 'env', 'prompt', 'out', 'ref', 'model', 'size', 'background'],
  'export-base': ['help', 'src', 'out', 'size'],
  'clean-rgba': ['help', 'src', 'out', 'size', 'bleed', 'flip-x', 'png-out', 'split-left', 'split-right'],
  preview: ['help', 'src', 'out', 'width', 'checker'],
  'inspect-alpha': ['help', 'src'],
  'check-contrast': ['help', 'image', 'boxes', 'region', 'min-ratio', 'max-luma-std', 'allow-busy-bg'],
};

function printHelp() {
  console.log(`Usage: node layer_pipeline.mjs <subcommand> [options]

Subcommands:
  check-env       Verify Node >= 22, ARK_API_KEY/.env, and Playwright Chromium
                  [--env <path-to-.env>]

  generate        Generate a 16:9 image via Volcengine Ark (doubao-seedream-5-5-261028)
                  --prompt <text> --out <path> [--ref <path>]... [--env <path>]
                  [--background auto|transparent|opaque] [--model <id>] [--size 2K|4K|WxH]

  export-base     Export opaque scene WebP (default 2848x1600)
                  --src <path> --out <path> [--size 2K|4K|WxH]

  clean-rgba      Despeckle, bleed-protect, and optionally mirror/split RGBA WebP
                  --src <path> --out <path> [--size 2K|4K|WxH] [--bleed R,G,B] [--flip-x]
                  [--png-out <path>] [--split-left <path> --split-right <path>]

  preview         Downscale any 2K/4K PNG/WebP to a lightweight <=1280px JPG for AI visual inspection
                  (auto-composites RGBA layers over dark checkerboard)
                  --src <path> --out <path> [--width 1280] [--checker]

  inspect-alpha   Measure opaque/visible percentage bounds and anchored borders
                  --src <path>

  check-contrast  Audit WCAG 2.1 pixel contrast behind text boxes
                  --image <path> [--boxes <json>]... [--region spec]...
                  [--min-ratio <num>] [--max-luma-std <num>] [--allow-busy-bg]`);
}

function requireVal(values, name) {
  if (!String(values[name] ?? '').trim()) throw new Error(`Missing required argument: --${name}`);
  return values[name];
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === '-h' || cmd === '--help') { printHelp(); return; }
  if (!CMD_FLAGS[cmd]) throw new Error(`Unknown subcommand: ${cmd}`);

  const options = Object.fromEntries(CMD_FLAGS[cmd].map((k) => [k, ALL_CLI_OPTS[k]]));
  const { values } = parseArgs({ args: rest, options, strict: true });
  if (values.help) { printHelp(); return; }

  if (cmd === 'check-env') {
    await runEnvCheck(values.env || null);
  } else if (cmd === 'generate') {
    await generateImage(requireVal(values, 'prompt'), requireVal(values, 'out'), values.ref || [], {
      model: values.model || process.env.ARK_IMAGE_MODEL || DEFAULT_MODEL,
      imageSize: values.size || '2K',
      background: values.background || 'auto',
      envPath: values.env || null,
    });
  } else if (cmd === 'export-base') {
    await exportBasePlate(requireVal(values, 'src'), requireVal(values, 'out'), {
      canvasSize: parseCanvasSize(values.size || '2K'),
    });
  } else if (cmd === 'clean-rgba') {
    const bleedParts = String(values.bleed ?? '12,18,16').split(',');
    if (bleedParts.length !== 3 || bleedParts.some((p) => !/^\d+$/.test(p.trim()))) {
      throw new Error(`Invalid --bleed "${values.bleed}". Expected R,G,B integers in 0..255.`);
    }
    const bleedRgb = bleedParts.map((p) => parseNum(p, '--bleed', 0, 255));
    const hasL = values['split-left'] !== undefined;
    const hasR = values['split-right'] !== undefined;
    if (hasL !== hasR) throw new Error('Both --split-left and --split-right must be provided together.');
    await cleanRgbaLayer(requireVal(values, 'src'), requireVal(values, 'out'), {
      bleedRgb,
      flipX: Boolean(values['flip-x']),
      canvasSize: parseCanvasSize(values.size || '2K'),
      pngOutPath: values['png-out'] || null,
      splitFlanksOut: hasL ? [requireVal(values, 'split-left'), requireVal(values, 'split-right')] : null,
    });
  } else if (cmd === 'preview') {
    const maxWidth = values.width ? Math.round(parseNum(values.width, '--width', 256, 3840)) : 1280;
    await createPreviewImage(requireVal(values, 'src'), requireVal(values, 'out'), {
      maxWidth,
      checker: values.checker ? true : 'auto',
    });
  } else if (cmd === 'inspect-alpha') {
    await inspectAlphaBounds(requireVal(values, 'src'));
  } else if (cmd === 'check-contrast') {
    const regions = [];
    for (const boxPath of values.boxes || []) {
      const payload = JSON.parse(await fsp.readFile(boxPath, 'utf8'));
      const list = Array.isArray(payload?.boxes) ? payload.boxes : Array.isArray(payload) ? payload : null;
      if (!list) throw new Error(`Unsupported JSON structure in ${boxPath}`);
      regions.push(...list);
    }
    for (const spec of values.region || []) {
      const parts = spec.split('|').map((p) => p.trim());
      if (parts.length < 3) {
        throw new Error("Region format: 'label|color|x0,y0,x1,y1[|fontSize[|fontWeight]]'");
      }
      const coords = parts[2].split(',').map((v) => parseNum(v, 'region coordinate'));
      if (coords.length !== 4) throw new Error(`Expected 4 coordinates in ${JSON.stringify(parts[2])}`);
      regions.push({
        label: parts[0],
        color: parts[1],
        x0: coords[0], y0: coords[1], x1: coords[2], y1: coords[3],
        ...(parts[3] ? { fontSize: parts[3] } : {}),
        ...(parts[4] ? { fontWeight: parts[4] } : {}),
      });
    }
    if (regions.length === 0) throw new Error('Provide at least one --boxes JSON file or --region spec.');
    const { passed } = await checkPixelContrast(requireVal(values, 'image'), regions, {
      minRatioOverride: values['min-ratio'] !== undefined ? values['min-ratio'] : null,
      maxLumaStd: values['max-luma-std'] !== undefined ? values['max-luma-std'] : 0.2,
      allowBusyBg: Boolean(values['allow-busy-bg']),
    });
    if (!passed) process.exit(1);
  }
}

function realpathSafe(p) {
  try { return fs.realpathSync(p); } catch { return path.resolve(p); }
}

if (process.argv[1] && realpathSafe(process.argv[1]) === realpathSafe(fileURLToPath(import.meta.url))) {
  main().catch((err) => {
    console.error(`Error: ${err.message}`);
    if (err?.cause) console.error(err.cause.stack || err.cause);
    process.exit(1);
  });
}
