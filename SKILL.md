---
name: "seedream-parallax"
display_name: "2.5D 视差滚动网站生成器"
displayName: "2.5D 视差滚动网站生成器"
display_name_en: "2.5D Parallax Scrolling Site Builder"
description: "基于原生 RGBA 透明通道生图模型与 Playwright 像素对比度质检，端到端制作多平面 2.5D 视差滚动网站（默认国内直连火山方舟 Seedream 5.5，支持自由切换模型与接口）。适用于制作 2.5D 视差网站、滚动视差网页、多图层交互官网与品牌故事滚动页。"
description_zh: "支持原生 RGBA 透明通道生图模型（默认国内直连火山方舟 Seedream 5.5，可自由切换模型与接口），内置 3 题引导、6 大画风与场景防翻车规范、自由镜头转场及 Playwright 对比度质检，端到端生成纯静态 2.5D 视差滚动网站。"
description_en: "End-to-end 2.5D multi-plane parallax website builder powered by native RGBA transparent image models (defaulting to Volcengine Ark Seedream 5.5, customizable via env vars) and automated Playwright WCAG pixel-contrast QA."
version: "1.5.0"
author: "Lynz (有效位View)"
license: "Apache-2.0"
category: "开发编程"
visibility: "public"
platforms:
  - WorkBuddy
  - Claude Code
  - Agent
examples_zh:
  - "我想做一个 2.5D 视差网站，先引导我选下主题和风格吧"
  - "帮我做一个杭州山间竹林茶舍的 3 幕胶片实拍风 2.5D 视差官网"
  - "用东方青绿山水画风做一个 5 幕城市文化视觉故事视差网页"
examples_en:
  - "Help me build a 2.5D parallax website and guide me through choosing a theme and visual style"
  - "Create a 3-scene documentary-film 2.5D parallax microsite for an independent coffee roastery"
  - "Build a 5-scene cut-paper diorama 2.5D scrolling story site with Playwright contrast QA"
metadata:
  author: "Lynz (有效位View) · Adapted from Google DemoLab nano-banana-parallax"
  version: "1.5.0"
---

# Seedream 5.5 2.5D 视差网站制作流水线（WorkBuddy 国产直连版）

按以下 **6 步标准流水线**，使用火山方舟 **Doubao Seedream 5.5**（`doubao-seedream-5-5-261028`）原生透明通道 PNG + Playwright 自动化像素级对比度质检，端到端交付可直接部署的纯静态 2.5D 视差滚动网站。

> 编写提示词前必读 [references/prompt-recipes.md](references/prompt-recipes.md)；编写网页代码前必读 [references/frontend-architecture.md](references/frontend-architecture.md)。

---

## Step 0. 环境与密钥自检（开跑前必做）

先确认技能脚本依赖已安装，并运行 `check-env` 自检（脚本会自动在当前目录、上级目录以及 `~/.workbuddy/seedream-key.txt` 中查找 Key，支持 `.env` 或纯文本 `ark-key.txt`，且绝不打印密钥明文）：

```bash
# 1. 首次使用若 scripts/node_modules 不存在，先装依赖
cd {skill_dir}/scripts && npm install

# 2. 回到用户项目目录执行环境自检
node {skill_dir}/scripts/layer_pipeline.mjs check-env
```

- 若提示 `Playwright` 缺少 Chromium，执行一次：`cd {skill_dir}/scripts && npx playwright install chromium`。*(注：在 WorkBuddy 等受限沙箱环境里，下载末尾偶尔会打印 `[safe-delete] broker denied delete: __dirlock`，这是沙箱禁止删除临时锁文件的无害噪音；只要随后运行 `check-env` 显示 `Playwright: [OK]` 即已安装成功，无需重试。)*
- 若提示缺少火山方舟 API Key，**暂停并严禁诱导用户把 Key 明文发到聊天框**；直接给出下面 3 步小白引导：
  1. 登录火山方舟控制台 `https://console.volcengine.com/ark`；
  2. 在左侧「开通管理 / 模型广场」搜索并开通 **`Doubao-Seedream-5.5`**（`doubao-seedream-5-5-261028`）；
  3. 在左侧「API Key 管理」新建并复制 Key：在当前工作文件夹右键新建一个普通文本文件 **`ark-key.txt`**，直接粘贴那串 Key 保存即可（也可保存到 `~/.workbuddy/seedream-key.txt` 实现所有 WorkBuddy 项目一次配置永久免填），保存后回复“好了”继续。
- 若 Node 版本低于 `22`，提示用户升级到 Node.js 22+。

---

## Step 0.5. 冷启动引导与适用边界判断（防用户脑子空白）

在进入分镜规划前，先判断用户需求是否明确、是否适合做 2.5D 全屏视差网站：

1. **适用边界提醒**：本技能最适合**品牌门面、线下空间、新品预热、活动请柬、个人作品集、城市/文化视觉故事、绘本与概念页**。若用户提出的是“多级电商商品列表、长文博客、重表单后台或密集数据看板”，先坦诚说明全屏视差单屏只适合短标题 + 1–2 句短文案，建议先聚焦为“品牌首页/概念门面页”再制作。
2. **需求清晰时直接跳过**：若用户已经明确说了主题、大致风格或幕数，直接进入 Step 1，不要多此一举发问卷。
3. **需求模糊 / 冷启动时（例如只说“帮我做个 2.5D 视差网站”、“我想试试这个技能”）**：立刻抛出下面 **3 道极简选择题**，引导用户思考（用户回 `1A 2B 3A` 或选盲盒即可开跑）：

> **1. 你想做哪类主题？（回复字母，或直接说你的想法）**
> - **A. 线下空间 / 品牌门面**（山间茶舍、独立咖啡馆、书店、民宿、私房菜）
> - **B. 个人主页 / 作品集**（设计师、摄影师、独立开发者、自媒体主理人）
> - **C. 新品发布 / 活动请柬**（硬件新品、艺术展、音乐会、婚礼/沙龙邀请函）
> - **D. 城市记忆 / 旅行故事**（上海夜色、京都秋日、新疆公路、故乡小城）
> - **E. 东方美学 / 奇幻概念**（长安夜游、敦煌色彩、微缩童话、赛博雨夜）
> - **F. 帮我抽个盲盒**（我立刻出 3 个带画面感的原创提案，你挑 1 个直接干）
>
> **2. 你偏爱哪种视觉质感？（不同风格自动匹配对应画风规范）**
> - **A. 电影胶片实拍**（35mm 柯达纪实感、自然雾气颗粒，自动避开 AI 塑料感）
> - **B. 东方国风 / 水墨青绿**（宣纸肌理、矿物质感、宋画留白）
> - **C. 立体剪纸 / 微缩绘本**（层叠纸艺、暖光侧打、手作剧场感）
> - **D. 复古版画 / 潮流海报**（丝网网印纹理、克制撞色、平面设计感）
> - **E. 现代极简商业 / 建筑画册**（柔和自然光、清水混凝土/织物/金属）
> - **F. 动画电影 / 概念插画**（手绘赛璐璐、水粉笔触、戏剧光影）
>
> **3. 先跑多大规格？**
> - **A. 3 幕精简试水版**（约 9–11 张图，3–4 分钟出站，省额度先看质感）
> - **B. 5 幕完整大片版**（约 15–18 张图，完整起承转合，适合正式上线）

*(若用户选了 `1F 抽盲盒`，先给出 3 个风格迥异、一句话就能看出画面感的具体提案让用户挑 1 个，再进入 Step 1。)*

---

## Step 1. 从题材第一性原理规划分镜、运镜与自由转场（生图前必做）

**严禁套用固定视觉模板或写死的转场套路！** 每次必须从用户给出的主题、时代氛围、空间关系与故事线出发，全新设计构图、配色、字体气质与镜头动势。

除非用户指定幕数，默认提供两种规模供确认：
- **3 幕精简版（适合快速看效果）**：约 9–11 张 `2848×1600`（2K 16:9）原图，耗时约 3–4 分钟。
- **5 幕完整版（完整沉浸叙事）**：约 15–18 张原图。

生图前先向用户输出 **分镜、视线、运镜与文案规划**（用户未明确跳过确认时，等确认后再调用生图接口）：

1. **电影片头式首屏封面（`p = 0` 隐藏顶栏）**：超大主标题夹在 `z-scene` 与 `z-mid`/`z-near` 之间形成 Z 轴景深穿插；开始滚动后再显现极简透明角标（左上品牌名 + 右上 1–2 个打开原生 `<dialog>` 的按钮）。
2. **每幕目标三层真实景深（`z-scene` + `z-mid` + `z-near`）**：
   - 灵活变化各幕景别与构图重心（左右非对称、对角平衡、底部三分之一电影构图、窗框透视、仰拍天际线、微距静物等），绝不每幕重复同一种左右排布。
   - `z-scene`：完整 16:9 环境底图，规划出高挑安静的留白负空间与低细节前景锚定角。
   - `z-mid`：接地中景主体，贴底边/侧边出血，绝不悬空浮岛。
   - `z-near`：近镜头边缘框景或开孔窗框，贴 1–2 条外边出血。
3. **自由规划顺畅的单向镜头转场（绝不写死固定道具）**：
   让镜头动势在相邻两幕之间沿着自然物理方向延续；**以下方式仅为创意灵感而非必选清单，鼓励根据当前空间自由发明最贴合主题的切镜方式**：
   - **穿镜推进**：镜头顺着当前场景已有的拱门、落地窗、车窗、舱口或分枝空隙一路放大推进，穿过前景开口进入下一幕。
   - **纯镜头摇移 / 俯仰（零转场道具）**：沿着共用的夜空、云海、江面、雾气或暗场顺滑横向摇镜或纵向抬升/下潜，无需额外画遮挡道具。
   - **顶部元素顺势抬升**：把本就悬在画面顶部的垂帘、暖帘、雨棚、霓虹灯牌或低垂树枝顺着滚动平滑上抬移出画外。
   - **侧向/纵向实体掠过**：横向跟拍或纵向俯仰掠过空间里原生存在的遮挡物（石柱、桥墩、吧台台沿、石阶、船舷、建筑墙垛等），将切口隐藏在其不透明实心区内。
   - **对称门扉/帷幕开合**：空间原生存在大门、电梯门、百叶窗、剧院帷幕时，闭合后在缝后换景再拉开。
   - **可选浅景深移焦（1–3 处点睛）**：前景掠过镜头时轻微虚化（`filter: blur(...)`），或阅读段落时柔化远景再拉回清晰（虚化归零后重置 `filter: none` 释放 GPU）。

---

## Step 2. 生成底图并肉眼核验（关键闸门）

按 [references/prompt-recipes.md](references/prompt-recipes.md) 写好提示词，建议串行或最多 **2 路并发** 生成全部不透明底图：

```bash
node {skill_dir}/scripts/layer_pipeline.mjs generate \
  --background opaque \
  --prompt "<完整 16:9 场景 + 明确留白负空间 + strictly no text, no letters, no signage>" \
  --out work/s1_scene_raw.png

node {skill_dir}/scripts/layer_pipeline.mjs export-base \
  --src work/s1_scene_raw.png \
  --out site/assets/layers/s1-scene.webp

# 生成 <=1280px 轻量 JPG 供看图工具目检（不要直接把 6MB 2K 原图 PNG 喂给看图工具）
node {skill_dir}/scripts/layer_pipeline.mjs preview \
  --src work/s1_scene_raw.png \
  --out work/preview_s1_scene.jpg
```

### Seedream 5.5 底图必查红线
- **严格按所选「视觉风格」与「场景主题」套用对应防坑规则**：生图前先查 [references/prompt-recipes.md](references/prompt-recipes.md) 第 0 节（6 大画风专属反面黑名单）和第 1 节（6 大场景生图禁区）。例如：写实摄影类严禁 `luxurious / opulent / glittering / mirror-like / magenta-amber / uniformly <color> sky`；强地标城市类禁止正面明信片全景且必须有时间光影递进；国风/剪纸/版画则严禁误套 35mm 胶片或廉价 3D 网游光效。
- **严禁在底图提示词中出现 `typography`、`text`、`headline`、`buttons`、`UI` 或分辨率数字**：Seedream 5.5 会直接把假文字画进墙面或天空！必须改用 `calm, uncluttered atmospheric space` 并加 `strictly no text, no letters, no numbers, no words, no signage`。
- **必须用 `preview` 降采样图做目检**：`2848×1600` 原图 PNG 约 5–6 MB，直接传给部分 Agent 看图工具会报 `Image too large`；统一先跑 `layer_pipeline.mjs preview` 出 `1280px` 小 JPG 再检查（不要手写多行 `node -e` 内联脚本，避免 zsh 解析报错）。确认无误绘文字、留白干净、地平线不卡正文最后一行后再生成前景层。

---

## Step 3. 参考底图生成原生透明前景（及按需生成转场层）

每张透明图层都必须传 `--background transparent --ref work/sN_scene_raw.png`，脚本会自动强制 `output_format: "png"` 与 `watermark: false`：

```bash
node {skill_dir}/scripts/layer_pipeline.mjs generate \
  --background transparent \
  --ref work/s1_scene_raw.png \
  --prompt "<贴边接地前景主体或开孔框景，明确透明占比与 no dense foliage, no background scenery, no sky, no white halo, no text>" \
  --out work/s1_mid_raw.png

node {skill_dir}/scripts/layer_pipeline.mjs clean-rgba \
  --src work/s1_mid_raw.png \
  --bleed 16,18,16 \
  --out site/assets/layers/s1-mid.webp

node {skill_dir}/scripts/layer_pipeline.mjs inspect-alpha \
  --src site/assets/layers/s1-mid.webp

# 自动叠深色棋盘格并降采样为轻量 JPG，方便一次看出白边、浮空与“透光穿帮”
node {skill_dir}/scripts/layer_pipeline.mjs preview \
  --src site/assets/layers/s1-mid.webp \
  --out work/preview_s1_mid.jpg
```

*(若本方案某段转场确实设计了对称开合元素，可对单张对称透明图传 `--split-left` / `--split-right` 拆分；若采用穿镜推进、顶部抬升或纯摇镜，则无需生成额外专用转场道具，直接复用场景原生 `z-near` 或纯镜头运动即可。)*

### Seedream 5.5 透明层必查红线
- **前景真实感与景深物理匹配红线**：避免把中/近景全部写成崭新反光的 `polished marble / polished brass / crystal` 样板间道具，优先有岁月微瑕的自然材质；且当底图是大远景时，贴近镜头 0.5–1.5 米的 `z-near` 可带自然光学浅景深微虚化（`subtle natural shallow-DOF softness`），不要强行把近景和几公里外的远景画得一样锐利像 PS 硬贴纸；同时减少僵硬的“占最左 12%、留白 88%”机械百分比硬控。
- **禁画密集背景树丛/灌木墙**：细密植物背后容易粘带残留天空泛白晕边；植物近景只能写 `2-3 sparse isolated close-up branches`，并显式加 `no dense foliage wall, no background scenery, no sky, no white halo`。
- **实心遮挡型前景防“透光/倒影穿帮”红线**：除非明确需要半透明玻璃器皿（如茶壶、灯罩），凡是用于框景或遮挡转场的**垂帘、布幔、门板、窗框、石柱**，提示词必须显式写明 `completely solid opaque matte material, zero translucency, absolutely no see-through areas, no glass, no reflections of background buildings`——否则模型可能画出透出背后玻璃窗或建筑反光的半透明布料（`inspect-alpha` 测不出来，但叠到新底图上会穿帮），务必通过 `preview` 棋盘格图肉眼核查主体内部全实心！
- **防复制底图已有物体**：若底图里已有核心道具/地标，透明前景提示词需写死 `Strictly do not draw any [已有物体]`。
- **逐张跑 `inspect-alpha` + `preview`**：检查 `anchored outer borders`（避免 `NONE (warning: floating island!)`），并在需要做实心遮挡裁切时记录 `solid X/Y band` 实测区间。

---

## Step 4. 编写纯静态前端（严格对齐工程规范）

动手写 `site/index.html`、`site/styles.css`、`site/app.js` 前，完整阅读 [references/frontend-architecture.md](references/frontend-architecture.md)，并确保：
- 使用固定舞台 `#stage` + 共享 16:9 Overscan `#canvas-frame` + 滚动占位 `#scroll-track`。
- 首屏 `p = 0` 隐藏角标顶栏（`inert`），超大主标题夹在 `z-scene` 与 `z-mid`/`z-near` 之间。
- 转场严格按 Step 1 设计的自由镜头动势实现，守住三大底线：**单向连续动势（禁止往复弹回）**、**无重影干净切幕**、**零提前闪帧且 100% 离屏后再隐藏**。
- 所有互动按钮接入真实的原生 `<dialog>` 弹窗或滚动跳转。
- 避开所有廉价模板杂音：不写小眉标 kicker、不写 `01/02/I/II` 编号、不写 `Scroll to explore` 提示、不使用破折号 `—`、不使用纯 `#000000` / `#ffffff`、不请求海外 Google Fonts。
- 完整实现 `?p=<0..1>`、`?screenshot=1`、`?reducedMotion=1` 与 `#screenshot-ready` QA 钩子。

---

## Step 5. 运行 Playwright 多视口截屏与像素对比度质检

**严禁写死固定端口用 `&` 挂后台跑 QA**（受限沙箱里 `&` 后台进程会随命令退出而死掉，且固定端口极易撞上其他项目遗留服务导致“假全绿验收”）。直接把 `--site-dir ./site` 和 `--expect-title "<你的网站名>"` 传给 `qa_capture.mjs`，它会在进程内自动绑定随机空闲端口并先校验 `site/index.html` 存在与 `<title>` 匹配：

```bash
node {skill_dir}/scripts/qa_capture.mjs \
  --site-dir ./site \
  --expect-title "<填写本项目 index.html 的核心标题关键词>" \
  --out-dir "./qa-captures" \
  --chapters "0.00,0.14,0.50,0.92" \
  --transitions "0.26:0.36,0.64:0.74" \
  --cover-allow-busy-bg
```

- 如有任何 `[FAIL]`，按 [references/frontend-architecture.md](references/frontend-architecture.md) 第 4 节修正并复跑，直至 **100% 全部 `[PASS]` 且页面报错为 `0`**。
- **豁免帧必须人工目检（必做）**：凡是加了 `--cover-allow-busy-bg` 放行的封面帧（`qa_1610_p0_000.png`、`qa_169_p0_000.png`），以及关键阅读幕与转场中点帧，务必用 `layer_pipeline.mjs preview` 转成 `<=1280px` JPG 后逐一目检——重点核查**超大封面标题的首字/尾字有没有被前景立柱或道具压掉半边**、以及画面是否像同一台相机拍出的实景。

---

## Step 6. 文件清单闸门校验与启动最终预览

1. **交付前清点静态文件清单（必做闸门）**：运行 `ls -la site/ site/assets/layers/`，逐一确认 `site/index.html`、`site/styles.css`、`site/app.js` 与全部引用到的 WebP 图层都真实存在于磁盘上，且 `site/` 内绝对没有 `.env`、`ark-key.txt`、`work/` 或 `qa-captures/`。
2. **启动本地常驻预览服务**：使用你的持久化后台任务/守护进程工具（不要依赖会随命令退出的 shell `&`）在**空闲端口**启动 `python3 -m http.server <空闲端口> --directory ./site`，启动后**必须先执行一次 `curl -s http://127.0.0.1:<端口>/ | grep -i "<title>"`** 核验返回的是本项目页面，再把预览地址、生成张数、总体积和 QA 验收结果汇报给用户。
