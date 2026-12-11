# 2.5D 视差网站前端工程规范与必过 QA 样板

编写 `site/index.html`、`site/styles.css` 与 `site/app.js` 时，在**完全自由发挥视觉风格与转场创意**的前提下，严格守住以下经过 Playwright 实测验证的工程底线。

---

## 1. 固定舞台与共享 16:9 Overscan 容器

不要使用 `position: sticky`（在高分屏长滚动轨道下易触发 Chromium 裁切 bug），改用固定舞台 + 滚动占位层：

```css
#scroll-track {
  height: 540vh; /* 3 幕约 520-560vh；5 幕约 820-900vh */
  pointer-events: none;
}

#stage {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100dvh;
  overflow: hidden;
}

/* 所有 16:9 图层共享同一过扫容器，防止任意比例视口下前景与底图错位或露黑边 */
#canvas-frame {
  position: absolute;
  top: 50%;
  left: 50%;
  --overscan: 1.08;
  width: max(calc(100vw * var(--overscan)), calc(100dvh * (16 / 9) * var(--overscan)));
  height: max(calc(100dvh * var(--overscan)), calc(100vw * (9 / 16) * var(--overscan)));
  transform: translate(-50%, -50%);
}
```

### 层级 Z 轴顺序（首屏形成 Z 轴穿插景深）
- `.z-scene { z-index: 1; }`
- `.cover-title-layer { z-index: 3; }`（超大封面主标题夹在底图与中/近景之间）
- `.z-mid { z-index: 4; }`
- `.z-near { z-index: 5; }`
- 独立转场层（仅在选用实体遮挡转场时需要）：`z-index: 50` / `60`
- 文案层 `#copy-stage`：`z-index: 120`；极简角标顶栏 `#corner-chrome`：`z-index: 200`

---

## 2. 自由转场与镜头动势的通用物理法则（不限形式，只守底线）

**不要把转场写死成固定的两种套路！** 根据空间叙事自由设计镜头切幕，只需守住 **3 条物理底线**：
1. **单向连续动势**：禁止用 `Math.sin(Math.PI * t)` 让道具从一边掉进来又原路弹回去（机械溜溜球感）。
2. **无重影干净切幕**：避免把两张高细节实景直接用 `opacity` 半透明叠影；要么通过穿镜开口放大穿过、要么借共用的夜空/水雾/暗场平滑摇移、要么把硬切 `clip-path` 藏进实心遮挡物内部。
3. **零提前闪帧 + 离屏卸载**：新幕严格在转场窗口起点才切换为 `visibility: visible`，转场前景 100% 移出视口后再隐藏；任何滚动位置同屏活跃图层控制在 `<= 6` 张。

### 常见自由运镜参考写法（可按题材自由组合或自创）

* **模式 A｜穿镜推进（Zoom-Through Aperture）**：将带中央透明开孔的 `z-near`（拱门/窗框/枝叶洞口）从 `scale(1)` 持续放大到 `scale(2.6 ~ 3.4)` 并配合轻微 `filter: blur(...)` 推过镜头，直到开口完全超过视口边缘，自然露出背后早已铺开的新一幕。
* **模式 B｜纯镜头摇移 / 纵向俯仰（Pure Pan / Tilt，零道具）**：当两幕共用夜空、云海、江面或暗调背景时，让旧幕顺着单一方向平移/俯仰出画、新幕同步接力入画，或借助柔和景深移焦过渡。
* **模式 C｜顶部垂帘/屋檐顺势抬升（Overhead Lift）**：将本就停留在旧幕顶部的垂帘/暖帘/棚檐平滑向上 `translate3d(0, -110%, 0)` 抬出视口上沿，同步推进到下一空间。
* **模式 D｜实体单向掠过（Lateral / Vertical Wipe）**：用 `inspect-alpha` 查出遮挡物实心脊柱中心（如 `solid X: 38%..62%` 或 `solid Y: 35%..65%`），两幕均保持 `opacity: 1`，将新幕 `clip-path: inset(...)` 严格锁在遮挡物实心中心随位移同步推进。
* **模式 E｜对称门扉/帷幕开合（Parting Doors）**：若用 `--split-left/--split-right` 拆分出各占 ~32% 宽的门扇，需以 `transform-origin: left/right center` 配合 `scaleX(>= 1.65)` 使单扇覆盖 `>= 53%` 宽，确保闭合阶段（`t = 0.45..0.55`）完全密封无中缝后再切换背后场景。
* **可选光学景深虚化**：仅在 1–3 处点睛使用 `filter: blur(Npx)`，当 blur 趋近 `0` 时必须显式重置 `el.style.filter = 'none'` 释放 GPU 显存。

---

## 3. 贴边不穿帮与零闪白加载

- **单向贴边夹紧（Outward-only tuck）**：贴右边/底边的图层允许往外推（`+tx`、`+ty`），禁止往画幅内拉出裁切硬边；贴左边的图层只允许 `-tx` 往左推。
- **零闪白加载**：所有图层 `<img>` **不要加 `decoding="async"`**；首屏就绪后用 `img.decode()` 异步预解码后续幕图层。
- **免翻墙中文字体栈**：优先使用系统原生字体（如 `"Songti SC", "STSong", "Noto Serif SC", Georgia, serif` 与 `"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`），避免请求 Google Fonts 导致国内打开慢或超时。

---

## 4. Playwright 像素对比度质检避坑清单

1. **浅色按钮勿用 `border-radius: 999px` 大胶囊圆角**：在深色背景上，大圆角会在按钮矩形检测框四角留下深色三角区，导致 `bg_std > 0.20` 报红。改用小圆角（`border-radius: 2px` ~ `4px`）+ 柔和米白底（如 `#e9e2d4`）即可轻松全绿。
2. **暗色半透明按钮不透明度设为 `>= 0.88`**：避免贴在亮天空上时被透亮拉低对比度。
3. **亮天空深色中文文案**：纯白天空（RGB ~250）上放深色细笔画宋体，字形抗锯齿边缘像素容易触发 `bg_std` 接近 `0.21`；给文案块加一层无边界感的柔和 `::before` 径向渐晕（如 `rgba(212, 205, 194, 0.86)` 到透明），或确保整块文案位于天际线以上且为短行排版，即可稳过 `std <= 0.18` 与 `contrast >= 10:1`。
4. **深色夜空浅色文案**：若暮色蓝天亮度偏中灰，在文案块下加一层柔和深色 `::before` `radial-gradient(closest-side, rgba(14, 21, 35, 0.65) 0%, ... 0%)` 渐晕，不露方框边即可把对比度拉到 `8:1` 以上。

---

## 5. 必须实现的确定性 Playwright QA 钩子（`app.js` + `styles.css`）

`qa_capture.mjs` 强依赖以下 URL 参数、确定性静止渲染与就绪标记，缺一不可：

```css
/* 截图模式强制关闭一切过渡/动画，杜绝 DOM 检测框与实际渲染像素之间出现一帧漂移 */
body.is-screenshot,
body.is-screenshot * {
  transition: none !important;
  animation: none !important;
}
```

```js
const qs = new URLSearchParams(window.location.search);
const isScreenshot = qs.get('screenshot') === '1';
const forceReduced = qs.get('reducedMotion') === '1';
const forcedP = qs.has('p') ? Math.max(0, Math.min(1, Number(qs.get('p')))) : null;

if (isScreenshot) document.body.classList.add('is-screenshot');

// 在 renderFrame(p, px, py) 中：
// 当 isScreenshot 为 true 时，必须把平滑插值直接 snap 到 targetP，
// 并将鼠标视差 (px, py) 以及当前活跃文案块的入场/出场位移 dy 归零，
// 确保 qa_capture 提取的 DOM bounding box 与最终截图像素严格对齐无漂移。

// 在 boot() 中等待必需 <img> 完成加载 + document.fonts.ready：
if (isScreenshot) {
  loader.style.display = 'none'; // 必须立刻隐藏，不能保留淡出动画
  renderFrame(currentP, 0, 0);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  document.body.id = 'screenshot-ready'; // qa_capture.mjs 等待此 ID 才截图
}
```
