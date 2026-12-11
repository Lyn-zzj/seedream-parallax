<p align="center">
  <img src="assets/icon.png" alt="2.5D 视差滚动网站生成器" width="108" height="108" />
</p>

<h1 align="center">2.5D 视差滚动网站生成器 (parallax-site-builder)</h1>

<p align="center">
  基于原生 RGBA 透明通道生图模型 + Playwright 像素级对比度质检的 Agent Skill<br/>
  默认国内直连火山方舟 Seedream 5.5，支持自由切换模型与接口 · 开箱适配 <strong>腾讯 WorkBuddy</strong> / <strong>SkillHub</strong> / <strong>Claude Code</strong>
</p>

<p align="center">
  <img alt="License" src="https://img.shields.io/badge/License-Apache--2.0-blue.svg" />
  <img alt="Version" src="https://img.shields.io/badge/Version-1.5.0-brightgreen.svg" />
  <img alt="Node" src="https://img.shields.io/badge/Node.js-%3E%3D22-339933.svg" />
</p>

---

## 核心特性

- **生图模型不写死，自由替换**：默认开箱直连火山方舟北京节点 `doubao-seedream-5-5-261028`（原生 4 通道 RGBA 透明 PNG，自动关闭水印），无需改一行代码即可通过 `ARK_IMAGE_MODEL`、`ARK_BASE_URL` 或 `--model` 切换其他兼容 OpenAI `/images/generations` 且支持原生透明通道的模型与节点。
- **冷启动不发呆，3 题引导 + 抽盲盒**：不知道做什么主题时，直接说“帮我做一个 2.5D 视差网站”，Agent 自动弹出 **主题方向（含盲盒提案）/ 6 大视觉画风 / 3 幕或 5 幕规格** 三道选择题；需求清晰则自动跳过不啰嗦。
- **6 大画风 × 6 大场景防翻车规范**：覆盖 **电影胶片实拍、东方国风青绿、立体剪纸绘本、复古丝网版画、现代极简建筑、动画电影**，内置反 AI 塑料感黑名单与强地标防失真红线。
- **自由物理镜头转场**：不写死固定套路，支持按题材自由设计穿镜推进、纯摇移/俯仰、顶部垂帘抬升、实体掠过、对称门扉开合与浅景深移焦。
- **小白零门槛配 Key**：除了 `.env`，支持直接在项目文件夹右键新建普通文本文件 **`ark-key.txt`** 纯粘贴 API Key，也支持保存到 `~/.workbuddy/seedream-key.txt` 实现所有 WorkBuddy 项目一次配置永久免填。
- **代码级防假验收质检**：
  - `qa_capture.mjs --site-dir ./site --expect-title "<站名>"` 进程内自带随机空闲端口静态服并强校验 `<title>`，彻底杜绝旧服务占端口“假全绿”与受限 shell 后台进程退出问题；
  - `layer_pipeline.mjs preview` 自动将 2K 原图降采样为 `<=1280px` 轻量 JPG（透明层自动叠深色棋盘格），杜绝看图工具 `Image too large` 报错，一眼查出白边与透光穿帮。
- **纯静态零 Key 交付**：最终产出的 `site/` 目录仅 2–4 MB，零 API Key 残留，可直接丢进 Cloudflare Pages / Vercel / 静态托管秒开。

---

## 快速安装

### 方式一：在腾讯 WorkBuddy / SkillHub 一键安装（推荐）
- 在 **WorkBuddy 客户端技能市场** 或 **腾讯 SkillHub**（[skillhub.cn](https://skillhub.cn)）搜索 **`2.5D 视差滚动网站生成器`** 或 **`seedream-parallax`**，点击安装即可。

### 方式二：通过 CLI 安装（支持 Claude Code / Codex / OpenClaw 等）
```bash
npx skills add Lyn-zzj/parallax-site-builder
```

### 方式三：手动导入到 WorkBuddy
将本仓库目录复制到以下任一路径并重启 WorkBuddy：
- 全局可用：`~/.workbuddy/skills/seedream-parallax/`
- 单项目可用：`<你的项目目录>/.agents/skills/seedream-parallax/`

---

## 3 步准备生图 Key（以默认火山方舟为例）

1. 确认本机已安装 **Node.js 22+**（终端运行 `node -v` 查看）。
2. 登录 [火山方舟控制台](https://console.volcengine.com/ark)：
   - 在左侧「开通管理 / 模型广场」开通 **`Doubao-Seedream-5.5`**（`doubao-seedream-5-5-261028`）；
   - 在左侧「API Key 管理」新建并复制你的 API Key。
3. 任选一种方式保存 Key（**请勿将 Key 明文直接发进聊天框**）：
   - **最简单（单项目）**：在项目文件夹新建普通文本文件 **`ark-key.txt`**，直接粘贴那串 Key 保存即可（不用写前缀）。
   - **最省事（全局一次配置）**：保存到 `~/.workbuddy/seedream-key.txt`，后续所有 WorkBuddy 新任务自动免填。
   - **开发者 / 自定义模型**：在 `.env` 中配置：
     ```env
     ARK_API_KEY=你的API_KEY
     # 可选：自定义其他兼容 OpenAI /images/generations 且支持透明通道的模型或接口
     # ARK_IMAGE_MODEL=doubao-seedream-5-5-261028
     # ARK_BASE_URL=https://ark.cn-beijing.volces.com/api/v3
     ```

---

## 一句话开始制作

* **还没想好做什么（触发 3 题引导 + 盲盒）**：
  > 用 `seedream-parallax` 技能，我想做一个 2.5D 视差网站，先引导我选下主题和风格吧。

* **已经有明确主题**：
  > 用 `seedream-parallax` 技能，帮我做一个杭州山间竹林茶舍的 3 幕胶片实拍风 2.5D 视差官网，全站中文文案。先做环境自检并给我看分镜和自由转场规划，确认后再分层生图，网页写完跑通 Playwright 像素对比度全绿质检再打开预览。

---

## 目录结构

```text
parallax-site-builder/
├── SKILL.md                          # 核心执行规范（Step 0 ~ Step 6 端到端 SOP）
├── README.md                         # 说明文档
├── LICENSE                           # Apache-2.0 开源协议
├── NOTICE                            # 上游版权与改造声明
├── assets/
│   └── icon.png                      # 512×512 自定义图标
├── references/
│   ├── prompt-recipes.md             # 6 大画风 × 6 大场景防翻车提示词配方
│   └── frontend-architecture.md      # 固定舞台、自由转场底线与 Playwright 确定性 QA 钩子
└── scripts/
    ├── package.json                  # 仅依赖 sharp 与 playwright（零海外 SDK）
    ├── layer_pipeline.mjs            # 生图 + 透明清洗 + preview 棋盘格目检 + Alpha/对比度检查
    └── qa_capture.mjs                # Playwright 多视口截屏与内置随机端口静态服质检
```

---

## 开源协议与致谢

本项目基于 Google 官方开源的 [google-gemini/demolab](https://github.com/google-gemini/demolab) 中的 `nano-banana-parallax`（Copyright 2026 Google LLC）深度改造，继续采用 **Apache-2.0** 协议开源。完整声明见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。

维护者：**Lynz（公众号：有效位View）**
