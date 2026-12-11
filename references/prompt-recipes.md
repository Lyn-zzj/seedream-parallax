# Seedream 5.5 提示词配方与分风格/分场景防翻车指南

提示词保持 **2–4 句具体清晰的物理与构图描述**，严格遵守 **4 条底层铁律**：
1. **按风格路由，拒绝“AI 塑料网图腔”**：不同画风走各自对应的顶级材质与光线词汇（见第 0 节），不要把 35mm 胶片硬套到国风/剪纸上，也不要在摄影类里堆砌廉价 CG 词。
2. **底图禁止出现 `typography` / `text` / `headline` / `buttons` / 分辨率数字**（防 Seedream 5.5 直接把假文字画进画面）。
3. **透明层禁止出现密集远景树林/背景景物**（防细碎叶片间残留天空泛白晕边）。
4. **非玻璃类的遮挡前景（垂帘/布幔/门板/框景）必须写死全实心哑光不透明**（防布料画出半透明透光并残留建筑/玻璃反光）。

---

## 0. 6 大视觉风格路由与专属防翻车黑名单

先根据用户选择的风格（或题材气质）锁定下面对应的一条 **Style Anchor**，并严格遵守该风格的禁用词：

### A. 电影胶片实拍（Film Documentary）
- **风格锚点模板**：`candid 35mm documentary photograph shot on Kodak Vision3 500T / Portra 400 with a 50mm lens, understated natural exposure, deep organic uncrushed shadows, subtle film grain, natural optical halation`
- **严禁黑名单（一眼 AI 假图重灾区）**：`luxurious`、`opulent`、`glittering`、`mirror-like`、`cinematic color grade`、`amber and magenta`、`uniformly <color> sky`、`ornate`、满屏 `polished marble / polished brass / crystal`。
- **关键替换**：用 `broken rippling water reflections` 替换镜面反射；用 `overcast sky fading into dark slate mist with faint urban skyglow` 替换均匀纯色夜空；用 `weathered granite / aged unlacquered brass / damp worn stone` 替换崭新抛光材质；远景大场景配极近镜头 `z-near` 时允许 `subtle natural foreground shallow-DOF softness` 保持焦段物理一致。

### B. 东方国风 / 水墨青绿（Ink & Mineral Pigment）
- **风格锚点模板**：`traditional Chinese Song dynasty mineral pigment and ink wash painting on raw aged xuan paper, visible subtle paper fibers, matte malachite green, mineral indigo, and warm ochre washes, quiet poetic negative space`
- **严禁黑名单**：`3D render`、`Unreal Engine`、`glossy`、`glowing neon particles`、廉价仙侠网游大光效、`photorealistic`。
- **透明前景注意点**：国风透明层避免画大面积极淡的半透明水墨晕染（容易在透明边缘产生脏灰边），前景优先选**轮廓清晰的松枝、山石、窗棂、木舟、题扇、青瓷器物**等实心笔触主体。

### C. 立体剪纸 / 微缩绘本（Cut-Paper & Diorama）
- **风格锚点模板**：`hand-crafted layered matte cotton-paper diorama and storybook miniature theater, visible crisp cut-paper edges and subtle paper thickness, warm raking side studio light casting soft physical shadows between planes`
- **严禁黑名单**：`glossy plastic 3D toy`、`smooth clay CGI`、`metallic sheen`。
- **天然优势**：剪纸微缩天生契合 2.5D 三平面视差，每层前景只需强调 `matte textured cotton paper edge, solid opaque paper cutout` 即可获得极干净的 Alpha 通道。

### D. 复古版画 / 潮流海报（Screenprint & Risograph）
- **风格锚点模板**：`mid-century risograph and screenprint editorial illustration on toothy warm cotton paper stock, disciplined 3-4 spot-ink palette (e.g. burnt vermilion, deep teal, warm ochre, charcoal ink), subtle ink grain and halftone texture`
- **严禁黑名单**：`generic corporate flat vector`、`smooth digital airbrush gradient`、`3D glossy icon`。
- **透明前景注意点**：前景主体保持纯色实心版画块面（`solid opaque spot-ink shapes, crisp hand-printed edges`），不要带外发光或半透明笔刷羽化。

### E. 现代极简商业 / 建筑画册（Editorial Architecture & Studio）
- **风格锚点模板**：`medium-format editorial photograph shot on Hasselblad in diffused overcast daylight, honest architectural materials (board-formed concrete, raw linen, matte travertine, brushed aluminum), restrained muted palette, clean geometric shadows`
- **严禁黑名单**：`over-saturated HDR`、`CGI architectural visualization`、`spotless synthetic plastic`、`harsh neon accent`。
- **构图要点**：克制留白、强调材质真实肌理和克制影调，避免地产 3D 效果图式的假蓝天和过度锐化。

### F. 动画电影 / 概念插画（Theatrical Anime & Concept Art）
- **风格锚点模板**：`hand-painted gouache and watercolor theatrical anime background art, expressive painterly brushwork, delicate atmospheric perspective, coherent soft directional light, rich hand-drawn environmental storytelling`
- **严禁黑名单**：`generic mobile-game splash art`、`overly glossy plastic skin`、`noisy lens flares`、`cluttered floating glowing runes`。
- **透明前景注意点**：确保前景与底图画笔颗粒度和描边粗细完全一致（靠 `--ref` 锁定），且非玻璃前景写死不透明实心涂色。

---

## 1. 6 大场景主题的专属生图防翻车规则

规划分镜与写 Prompt 时，额外检查对应主题的专属红线：

| 主题方向 | 专属生图要求与避坑红线 |
| :--- | :--- |
| **A. 线下空间 / 品牌门面**<br>*(茶舍、咖啡馆、书店、民宿、私房菜)* | 按真实参观动线设计幕次（室外入口/环境 → 室内核心器物或手作过程 → 临窗/暮色留座）；多用有使用痕迹的真实物件（旧木台、陶杯、微湿石阶），**严禁每幕都塞满全新抛光样板间道具**；每幕光线要有自然时间递进（晨雾→午光→暮灯）。 |
| **B. 个人主页 / 作品集**<br>*(设计师、摄影师、开发者、创作者)* | **严禁生成假网页 UI 截图、假文字作品海报、发光大脑或黑客代码雨**（必然出现乱码和廉价科技感）；改用**象征性真实创作空间**（自然光工作室桌面、建筑模型台、胶片暗房、户外取景地、画架与手稿）托举你的真实文字与代表作卡片。 |
| **C. 新品发布 / 活动请柬**<br>*(硬件新品、展览、音乐会、婚礼沙龙)* | 若用户未提供真实产品实拍图作为 `--ref`，**严禁让模型胡乱画带假英文字母 Logo 的产品**；聚焦抽象材质特写、建筑光影空间、器物剪影与请柬氛围，写死 `strictly no fake brand logos, no gibberish text`；展台用哑光石材/亚麻替代高反光镜面。 |
| **D. 城市记忆 / 强地标旅行**<br>*(上海、京都、北京、纽约、公路)* | **强现实地标严禁“正面明信片全景 + 高饱和霓虹”**（地标比例稍变形就会触发一眼假 AI 恐怖谷）；优先采用**侧角窥视、湿润薄雾/阴雨柔化远景、真实市井细节**（过江货轮、电车轨迹、街角斑驳石阶）；多幕之间必须变换时段或天气（拂晓→午后→黄昏→深夜），**严禁 5 幕全复制同一种蓝紫夜空**。 |
| **E. 东方美学 / 奇幻概念**<br>*(长安、敦煌、赛博、微缩童话)* | 整站必须锁死单一媒介世界观（严禁第 1 幕工笔画、第 2 幕切 3D 渲染）；东方古建严格区分唐宋明清规制，**禁止混入日式鸟居、欧美哥特尖顶**；赛博/科幻禁止低质紫青霓虹糊脸，用克制雨雾、钠灯暖光和厚重工业材质拉质感。 |
| **F. 通用透明层构图提醒** | 减少僵硬的“占最左 12%、留白 88%”机械算术（易把柱子切得死板如 UI 边框），改用自然构图描述（`framing the far-left edge while leaving the open scene unobstructed`）；每幕只放 1–2 个与底图透视一致的原生接地元素。 |

---

## 2. 不透明 16:9 底图模板（`--background opaque`）

> `Full-frame edge-to-edge [对应第 0 节的 Style Anchor] of [完整远中景场景，明确主视觉地标或主体方位，并遵守第 1 节主题红线]. Keep the [留白区域，如 upper-left sky / quiet shadowed plaster wall] calm, uncluttered, and naturally graded with authentic atmospheric depth rather than a flat color fill. Keep the [前景锚定边/角] quiet and understated. Pure clean image, strictly no text, no letters, no numbers, no words, no signage anywhere.`

---

## 3. 接地中景透明层模板（`z-mid`，`--background transparent --ref work/sN_scene_raw.png`）

> `Matching the exact directional light, medium texture, color temperature, and eye-level camera perspective of the reference image: a close-up foreground [接地主体/器物/陈设，避免抛光样板间套图] resting off the [bottom-right / bottom-left / bottom-center] edge of the frame, leaving the upper area and open sightline zone completely empty and transparent. Strictly do not draw any [底图里已存在的物体，防重复复制]. Natural material edges (with true translucent glass only if the object is glass), no background scenery, no sky, no white halo, no text, isolated on a completely transparent background, RGBA PNG.`

---

## 4. 近镜头框景 / 开孔窗框透明层模板（`z-near`，`--background transparent --ref work/sN_scene_raw.png`）

### A. 边缘框景（单边或双边出血）
> `Matching the exact lighting, texture grain, and color temperature of the reference image: close-up foreground [贴近镜头 0.5-2m 的原生框景，优先有岁月质感的风化石材/旧木/暗哑实心织物，或 2-3 枝稀疏独立前景枝叶] framing the [outer corner / margin] and bleeding off the outer borders of the frame, leaving the main open scene completely empty and transparent. Natural silhouette (with subtle shallow-DOF softness when framing a distant photographic landscape), no dense foliage wall, no background scenery, no sky, no white halo, no text, isolated on a completely transparent background, RGBA PNG.`

### B. 穿镜开孔前景壳（拱门 / 落地窗 / 车窗 / 观景框，适合穿镜推进转场）
> `Matching the palette, medium, and lighting of the reference image: a full-frame 16:9 close-up foreground frame of [拱门 / 室内窗框 / 游船舷窗 / 展馆入口] bleeding cleanly off the outer edges, with the entire central opening completely empty and transparent so a separate distant world shows cleanly through the aperture. Solid opaque framing material with zero unwanted glass reflections inside the opening, no background scenery inside the opening, no sky, no white halo, no text, isolated on a completely transparent background, RGBA PNG.`

---

## 5. 按需选用的自由转场透明层参考（纯摇镜/穿镜推进时可完全不生成）

以下仅在对应转场需要独立实体遮挡物时按需选用，鼓励结合题材自由发明：

- **顶部悬垂元素（适合向上抬升揭幕：垂帘 / 暖帘 / 遮阳棚 / 舞台幕眉）**：
  `Matching the exact lighting of the reference image: a close-up foreground [heavy fabric curtain / noren / canopy / architectural lintel] anchored strictly along the top 30-35% edge and bleeding cleanly off the top, left, and right outer borders, leaving the lower 65-70% completely empty and transparent. Completely solid opaque matte fabric/material with zero translucency, absolutely no see-through areas, no glass, no reflections of background buildings, crisp lower edge, no background scenery, no sky, no white halo, no text, RGBA PNG.`
- **全宽横向实心带（适合上下纵向俯仰掠过：石台沿 / 吧台面 / 桥栏横梁，无竖向侧柱）**：
  `Matching the exact lighting and material of the reference image: a close-up full-width horizontal [stone parapet / counter slab / steel crossbeam] spanning continuously from the very left edge to the very right edge across the middle 30% height of the frame, with completely empty transparent space above and below it and zero vertical side pillars. Completely solid opaque material across the full width, crisp top and bottom edges, no background scenery, no sky, no white halo, no text, RGBA PNG.`
- **全高垂直实心体（适合左右横向掠过：石柱 / 墙垛 / 树干 / 舱壁）**：
  `Matching the exact lighting and shadows of the reference image: a close-up, full-height vertical [architectural column / stone pier / bulkhead] spanning continuously from the very top edge to the very bottom edge across the center 30% of the frame, with completely empty transparent space on both the left 35% and right 35%. Completely solid opaque center spine, crisp vertical edges, no background scenery, no sky, no white halo, no text, RGBA PNG.`
- **对称开合元素（大门 / 电梯门 / 帷幕，配合 `clean-rgba --split-left --split-right` 拆为两半）**：
  `Matching the exact lighting of the reference image: symmetrical foreground [paired doors / elevator doors / curtains / shutters] anchored strictly along the left 30-32% and right 30-32% of the frame, bleeding off the outer edges and leaving the center 36-40% completely empty and transparent. Completely solid opaque panels with zero see-through reflections, crisp inner vertical edges, no background scenery, no sky, no white halo, no text, RGBA PNG.`
