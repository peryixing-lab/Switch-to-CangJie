<p align="center">
  <img src="docs/banner.webp" alt="Switch to CangJie · 从 ArkTS 迁移到仓颉，检索 SDK 与官方文档并验证互操作" width="100%" />
</p>

<h1 align="center">switch to CangJie</h1>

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
  <a href="#安装">安装</a> ·
  <a href="#验证安装">验证</a> ·
  <a href="#使用示例">使用示例</a> ·
  <a href="#命令行工具">命令行工具</a> ·
  <a href="#更新与测试">更新与测试</a>
</p>

**switch to CangJie** 是面向 HarmonyOS 和 OpenHarmony 的编程 Agent 技能。它帮助你从现有 ArkTS 工程中选出值得迁移的业务，接入仓颉实现，再用同一批输入对照新旧行为。已有混合工程也可以从上次完成的模块继续。

例如，导入 5 万条乱序记录时，可以让仓颉批量校验引用和去重，由 ArkTS 管理文件句柄、进度和取消。验收时同时检查损坏输入是否被拒绝、取消后是否仍写库，以及从读取到预览的峰值内存。这样能看出跨语言拷贝是否抵消了计算收益。

## 安装

**一键安装到 Codex** · 准备好 Node.js 和 Git，选择一个安装范围即可。[Skills CLI](https://github.com/vercel-labs/skills) 会直接从 GitHub 获取技能，`-y` 表示自动确认安装。

**所有工程共用**

```bash
npx skills add peryixing-lab/Switch-to-CangJie -g -a codex -y
```

**仅当前工程** · 在应用工程根目录执行。

```bash
npx skills add peryixing-lab/Switch-to-CangJie -p -a codex -y
```

如需从本地安装，把 `peryixing-lab/Switch-to-CangJie` 换成包含 [SKILL.md](SKILL.md) 的技能目录路径。

**手动安装**　按 [Codex 技能目录说明](https://developers.openai.com/codex/skills/) 将整个文件夹放到 `~/.agents/skills/switch-to-cangjie/` 或工程内的 `.agents/skills/switch-to-cangjie/`。确保 `SKILL.md` 直接位于该目录下，保留 `agents/`、`scripts/` 和 `references/`。

| 用途 | 所需环境 |
| --- | --- |
| 只读扫描工程 | Python 3.9+，仅使用标准库 |
| 检索文档和运行检索测试 | Node.js 22.20+，无需另装 MCP 服务或其他技能 |
| 编译仓颉、接入鸿蒙应用 | 与工程版本和目标架构匹配的仓颉工具链、鸿蒙 SDK 和构建工具，见[接入与排错](references/interop.md) |

## 验证安装

在新会话中发送这条只读请求，无需打开鸿蒙工程。

> 请使用 `$switch-to-cangjie`，显示加载的 SKILL.md 路径。离线查询 `JSModule.registerModule`，区分本机 SDK 声明和随包文档。不要修改文件。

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

## 更新与测试

更新前先备份本地修改。从 GitHub 全局安装后可用 `npx skills update switch-to-cangjie -g` 更新。项目安装则在应用工程根目录执行 `npx skills update switch-to-cangjie -p`。本地来源请先更新源目录再重新安装。手动安装请下载[最新 ZIP](https://github.com/peryixing-lab/Switch-to-CangJie/archive/refs/heads/main.zip) 并替换完整目录。更新后在新会话核对加载路径。

在技能目录用 Python 3.9+ 和 Node.js 22.20+ 运行与 [GitHub Actions](.github/workflows/validate.yml) 相同的检查，无需安装 SDK 或连接设备。

```bash
python3 scripts/validate.py
node --test references/official-docs/official-docs.test.mjs
```

测试覆盖 SDK 声明和重载、文档链接、断网回退与诊断提取。迁移后的应用还需单独验证真实桥接、构建产物和设备行为。

## 许可与致谢

本仓库的原创内容采用 [MITNC-1.0](LICENSE) 许可。适用范围、排除条款及再分发条件见[对应版本原文](https://github.com/the-shop/mitnc/blob/v1.0/LICENSE)。

迁移流程来自 LexiGlow 的 ArkTS 与仓颉混合开发实践。相关资料包括[华为仓颉与 ArkTS 互操作指南](https://developer.huawei.com/consumer/cn/doc/cangjie-guides-V5/cangjie_arkts_overview-V5/)、[OpenHarmony 互操作项目](https://gitcode.com/openharmony/arkcompiler_cangjie_ark_interop) 和 [Way Lau 的仓颉教程](https://github.com/waylau/cangjie-programming-language-tutorial)。

文档检索入口、华为 MCP 客户端和 ArkTS 声明查找改编自 [HarmonyOS Development Skill](https://github.com/peryixing-lab/HarmonyOS-Development-Skill)，相关组件保留[原 MIT 许可与署名](references/official-docs/LICENSE)。
