<p align="center">
  <img src="docs/banner.webp" alt="Switch to CangJie · 从 ArkTS 迁移到仓颉，检索 SDK 与官方文档并验证互操作" width="100%" />
</p>

<h1 align="center">Switch to CangJie</h1>

<p align="center">
  <strong>从 ArkTS 到仓颉，逐个模块迁移，逐项验证行为。</strong>
</p>

<p align="center">
  <a href="https://github.com/peryixing-lab/Switch-to-CangJie/actions/workflows/validate.yml"><img src="https://github.com/peryixing-lab/Switch-to-CangJie/actions/workflows/validate.yml/badge.svg?branch=main" alt="Validate skill" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MITNC--1.0-red.svg" alt="MITNC-1.0" /></a>
  <a href="SKILL.md"><img src="https://img.shields.io/badge/Agent_Skill-ArkTS_%E2%86%92_Cangjie-3755B0" alt="ArkTS → Cangjie Agent Skill" /></a>
  <a href="references/official-docs/GUIDE.md"><img src="https://img.shields.io/badge/Docs-Online_%2B_Offline-077563" alt="在线与离线文档检索" /></a>
</p>

<p align="center">
  <strong>简体中文</strong> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="#安装到编程-agent">安装</a> ·
  <a href="#更新技能"><strong>更新已有安装</strong></a> ·
  <a href="#验证安装">验证</a> ·
  <a href="#使用示例">使用示例</a> ·
  <a href="#命令行工具">命令行工具</a> ·
  <a href="#开发与校验">校验</a>
</p>

**Switch to CangJie** 是面向 HarmonyOS 和 OpenHarmony 的编程 Agent 技能。它帮助你从现有 ArkTS 工程中选出值得迁移的业务，接入仓颉实现，再用同一批输入对照新旧行为。已有混合工程也可以从上次完成的模块继续。

例如，导入 5 万条乱序记录时，可以让仓颉批量校验引用和去重，由 ArkTS 管理文件句柄、进度和取消。验收时同时检查损坏输入是否被拒绝、取消后是否仍写库，以及从读取到预览的峰值内存。这样能看出跨语言拷贝是否抵消了计算收益。

## 安装到编程 Agent

使用 Node.js 22.20+ 和 Git。通过 [Skills CLI](https://github.com/vercel-labs/skills) 选择一种安装范围，按提示选择编程 Agent 客户端。所有鸿蒙工程共用时，执行全局安装。

```bash
npx skills add peryixing-lab/Switch-to-CangJie -g
```

只在一个项目使用时，在鸿蒙工程根目录执行项目安装。

```bash
npx skills add peryixing-lab/Switch-to-CangJie -p
```

可在命令末尾加 `-a codex`、`-a cursor`、`-a claude-code` 等指定客户端（加 `-y` 跳过交互确认，或用 `-a '*'` 安装到所有已支持的 Agent）。如需从本地安装，把 `peryixing-lab/Switch-to-CangJie` 换成包含 [SKILL.md](SKILL.md) 的技能目录路径。更多方式见 [DevEco Code](docs/installation.md#deveco-code) · [DeepSeek Harness](docs/installation.md#deepseek-harness) · [WorkBuddy](docs/installation.md#腾讯-workbuddy) · [客户端目录与手动安装](docs/installation.md)。

| 用途 | 所需环境 |
| --- | --- |
| 只读扫描工程 | Python 3.9+，仅使用标准库 |
| 检索文档和运行检索测试 | Node.js 22.20+，无需另装 MCP 服务或其他技能 |
| 编译仓颉、接入鸿蒙应用 | 与工程版本和目标架构匹配的仓颉工具链、鸿蒙 SDK 和构建工具，见[接入与排错](references/interop.md) |

## 更新技能

按最初的安装方式更新。若改过技能包内的文件，先备份改动。使用 [Skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) 时，以下命令只更新 `switch-to-cangjie`。全局和项目均有副本时，先确认 Agent 正在读取哪个目录。

**全局安装**（安装时用了 `-g`）

```bash
npx skills update switch-to-cangjie -g
```

**项目安装**（在含 `skills-lock.json` 的工程根目录执行）

```bash
npx skills update switch-to-cangjie -p
```

如需先检查更新，将对应命令的 `update` 换成 `check`。从本地路径安装时，请先更新源目录再重新执行原安装命令。项目通过 Git 共享技能时，请同步更新后的 `skills-lock.json`，以及已经纳入版本管理的技能文件。

| 其他安装方式 | 更新操作 |
| --- | --- |
| Git 克隆 | 进入技能仓库目录，用 `git status --short` 检查本地改动。确认在跟踪 `origin/main` 的 `main` 分支且工作区干净后，运行 `git pull --ff-only`。 |
| ZIP 或手动复制 | 下载[最新 ZIP](https://github.com/peryixing-lab/Switch-to-CangJie/archive/refs/heads/main.zip)，把旧目录移到技能搜索路径之外，再将完整新版放回原位置。保留同级的 `SKILL.md`、`agents/`、`references/` 和 `scripts/`。 |
| WorkBuddy 等图形客户端 | 在原客户端重新导入新版完整技能包，确认启用的是新副本。 |

更新后开启新会话。若 DevEco Code 仍显示旧版，重启客户端。若 CLI 找不到技能，先核对安装范围和原安装方式。只在需要移除时使用 `npx skills remove switch-to-cangjie`，全局卸载加 `-g`。

## 验证安装

全局安装运行 `npx skills list -g`，项目安装运行 `npx skills list`，确认列表中有 `switch-to-cangjie`。也可以在新会话中发送这条只读请求，无需打开鸿蒙工程。

> 请使用 switch-to-cangjie，显示加载的 SKILL.md 路径。离线查询 `JSModule.registerModule`，区分本机 SDK 声明和随包文档。不要修改文件。

即使没有安装仓颉 SDK，也应找到 [互操作指南](references/interop.md) 中的相关段落。若本机有匹配的 SDK，还应看到声明文件、行号和可用的版本标注。出现重复技能时，检查全局和项目目录各自加载了哪一份。

## 使用示例

| 目标 | 可以直接发给 Agent 的请求 |
| --- | --- |
| 只做评估 | 扫描当前工程，找出一条适合批处理的调用链。列出入口、跨语言传递的数据、保留在 ArkTS 的职责和验收办法，先不改代码。 |
| [查询官方文档](references/official-docs/GUIDE.md) | 核对目标 SDK 中 `JSModule.registerModule` 的各个重载。给出声明位置、起始版本和官方来源，说明本工程可用哪一个。 |
| [迁移首个模块](references/porting.md) | 将批量到期统计迁到仓颉，接回原页面。保留界面、包名和时间单位，用空数组、重复记录及临界时间对照原版。 |
| 继续混合工程 | 阅读已有改动和测试日志，用现有互操作层接入下一批导入校验。避免逐条跨语言调用，保持旧备份可读。 |
| [回归与性能验证](references/verification.md) | 对照两版的导入结果、回滚行为、端到端耗时和峰值内存。区分主机与真机结果，只构建未签名包。 |

默认保留应用标识、界面、数据格式与对外行为。需要迁移 UI 或系统能力时，可明确指定范围。签名、覆盖安装、清除数据和发布需另行授权。

## 命令行工具

在**技能目录**中执行下列命令。两个工具均输出 JSON，也可单独使用。

### 扫描工程

```bash
python3 scripts/scan_project.py "/path/to/harmonyos-project"
```

[扫描脚本](scripts/scan_project.py) 只读取文件，按模块列出配置、语言统计和可能涉及 UI、数据库、异步任务或互操作的位置。查看 `nested_projects` 和 `skipped`，对嵌套工程单独运行。文本命中用于定位代码，性能热点仍需实测。

### 搜索 SDK 与官方文档

```bash
node scripts/official-docs.mjs search JSModule.registerModule --offline
node scripts/official-docs.mjs search router.pushUrl --offline
node scripts/official-docs.mjs search ArrayList --manual --limit 3
node scripts/official-docs.mjs read manual/source_zh_cn/basic_data_type/strings.html --find Unicode
node scripts/official-docs.mjs search ArkTS ArrayBuffer --limit 3
node scripts/official-docs.mjs error - --offline < build.log
```

- `--offline` 关闭网络访问。多版本并存时，用 `--cj-sdk` 和 `--sdk` 分别指定仓颉与 ArkTS SDK 目录。
- `--manual` 从仓颉官网下载中文指南索引，在本地匹配。已有索引可用 `--offline --index "/path/to/searchindex.json"`。压缩包不含完整官网索引。
- 默认在线搜索向[华为开发者知识 MCP](https://developer.huawei.com/consumer/cn/doc/start/hosknowledgemcp-0000002664603963/) 发送查询词。只输入公开关键词，避免上传源码、密钥、路径和完整日志。用 `error - --offline` 从本地日志提取诊断，再决定是否联网检索。

用搜索结果的 `parent` 替换示例文档标识。核对原文时注意适用版本和调用方向。参数、返回字段和失败处理见[文档搜索指南](references/official-docs/GUIDE.md)。

## 开发与校验

在技能目录用 Python 3.9+ 和 Node.js 22.20+ 运行与 [GitHub Actions](.github/workflows/validate.yml) 相同的离线检查，无需安装 SDK 或连接设备。

```bash
python3 scripts/validate.py
node --test references/official-docs/official-docs.test.mjs
```

测试覆盖包元数据、文档链接与锚点、SDK 声明和重载、断网回退与诊断提取。迁移后的应用还需单独验证真实桥接、构建产物和设备行为。

[技能入口](SKILL.md) · [按客户端安装](docs/installation.md) · [文档搜索指南](references/official-docs/GUIDE.md) · [接入与排错](references/interop.md) · [提交记录](https://github.com/peryixing-lab/Switch-to-CangJie/commits/main/)

## 许可与致谢

本仓库的原创内容采用 [MITNC-1.0](LICENSE) 许可。适用范围、排除条款及再分发条件见[对应版本原文](https://github.com/the-shop/mitnc/blob/v1.0/LICENSE)。该许可不向 Anthropic 及第 2 条列明的其他主体授予权利，再分发时须保留版权声明、许可声明和第 2 条。

迁移流程来自 LexiGlow 的 ArkTS 与仓颉混合开发实践。相关资料包括[华为仓颉与 ArkTS 互操作指南](https://developer.huawei.com/consumer/cn/doc/cangjie-guides-V5/cangjie_arkts_overview-V5/)、[OpenHarmony 互操作项目](https://gitcode.com/openharmony/arkcompiler_cangjie_ark_interop) 和 [Way Lau 的仓颉教程](https://github.com/waylau/cangjie-programming-language-tutorial)。

文档检索入口、华为 MCP 客户端和 ArkTS 声明查找改编自 [HarmonyOS Development Skill](https://github.com/peryixing-lab/HarmonyOS-Development-Skill)，相关组件保留[原 MIT 许可与署名](references/official-docs/LICENSE)。
