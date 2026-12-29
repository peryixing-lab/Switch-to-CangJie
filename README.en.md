<p align="center">
  <img src="docs/banner.en.webp" alt="Switch to CangJie · ArkTS migration, SDK and docs search, interop and regression testing" width="100%" />
</p>

<h1 align="center">Switch to CangJie</h1>

<p align="center">
  <strong>Move from ArkTS to Cangjie one module at a time. Verify behavior at every step.</strong>
</p>

<p align="center">
  <a href="https://github.com/peryixing-lab/Switch-to-CangJie/actions/workflows/validate.yml"><img src="https://github.com/peryixing-lab/Switch-to-CangJie/actions/workflows/validate.yml/badge.svg?branch=main" alt="Validate skill" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MITNC--1.0-red.svg" alt="MITNC-1.0" /></a>
  <a href="SKILL.md"><img src="https://img.shields.io/badge/Agent_Skill-ArkTS_%E2%86%92_Cangjie-3755B0" alt="ArkTS → Cangjie Agent Skill" /></a>
  <a href="references/official-docs/GUIDE.md"><img src="https://img.shields.io/badge/Docs-Online_%2B_Offline-077563" alt="Online and offline documentation search" /></a>
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <strong>English</strong>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#update-the-skill"><strong>Update</strong></a> ·
  <a href="#verify-your-installation">Verify</a> ·
  <a href="#example-prompts">Examples</a> ·
  <a href="#command-line-tools">CLI tools</a> ·
  <a href="#development-and-validation">Validation</a>
</p>

**Switch to CangJie** is a coding agent skill for HarmonyOS and OpenHarmony. It helps you choose which parts of an ArkTS app to port, connect the Cangjie implementation to existing callers, and compare both versions on the same inputs. You can also resume work on a mixed-language project.

Consider an import of 50,000 out-of-order records. Cangjie can validate references and remove duplicates in batches while ArkTS manages file handles, progress, and cancellation. Check whether both versions reject corrupt input, whether writes continue after cancellation, and how much memory each uses from file read to preview. Those measurements reveal whether copying data across the language boundary offsets the gains.

## Install

Use Node.js 22.20+ and Git. Pick one scope with the [Skills CLI](https://github.com/vercel-labs/skills) and select your coding agent client when prompted. For all your HarmonyOS and OpenHarmony projects, install globally.

```bash
npx skills add peryixing-lab/Switch-to-CangJie -g
```

For a single project, run this from the app's root directory.

```bash
npx skills add peryixing-lab/Switch-to-CangJie -p
```

Append `-a codex`, `-a cursor`, or `-a claude-code` to target a specific client (add `-y` to skip prompts, or use `-a '*'` to install for all supported agents). For a local copy, replace `peryixing-lab/Switch-to-CangJie` with the path to the folder containing [SKILL.md](SKILL.md). See [DevEco Code](docs/installation.en.md#deveco-code), [DeepSeek Harness](docs/installation.en.md#deepseek-harness), [WorkBuddy](docs/installation.en.md#tencent-workbuddy), or [other clients and manual installation](docs/installation.en.md).

| Task | Requirements |
| --- | --- |
| Read-only project scan | Python 3.9+ with the standard library |
| Documentation search and search tests | Node.js 22.20+. No separate MCP service or companion skill required |
| Compile Cangjie and integrate it into an app | Cangjie toolchain, platform SDK, and build tools matching your project and target architecture. See the [integration guide](references/interop.md) |

## Update the skill

Use the method you originally installed with. Back up any edits to the installed files first. The [Skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) commands below target only `switch-to-cangjie`. If you have both global and project copies, check which directory your agent loads.

**Global installation** (installed with `-g`)

```bash
npx skills update switch-to-cangjie -g
```

**Project installation** (run from the directory containing `skills-lock.json`)

```bash
npx skills update switch-to-cangjie -p
```

To check for available updates first, replace `update` with `check` in the corresponding command. For a local source, update it and repeat the original installation. If your team shares project skills via Git, commit the updated `skills-lock.json` along with any skill files already under version control.

| Other installation method | How to update |
| --- | --- |
| Git clone | Run `git status --short` inside the skill clone. With a clean working tree on `main` tracking `origin/main`, run `git pull --ff-only`. |
| ZIP or manual copy | Download the [latest ZIP](https://github.com/peryixing-lab/Switch-to-CangJie/archive/refs/heads/main.zip). Move the old copy outside the skill search path, then place the full new folder in its original location. Keep `SKILL.md`, `agents/`, `references/` and `scripts/` together. |
| WorkBuddy or another GUI client | Reimport the full updated package in the original client and confirm that the new copy is active. |

Start a new session after updating. Restart DevEco Code if it still shows the old version. If the CLI cannot find the skill, check the installation scope and original installation method. To uninstall, run `npx skills remove switch-to-cangjie` and append `-g` for a global copy.

## Verify your installation

Run `npx skills list -g` for a global install or `npx skills list` for a project install. Look for `switch-to-cangjie`. You can also try this read-only prompt in a fresh session without opening an app project.

> Use switch-to-cangjie. Show the path of the SKILL.md you loaded. Look up `JSModule.registerModule` offline and separate local SDK declarations from bundled references. Leave all files unchanged.

Even without a Cangjie SDK, you should see a match in the [interop guide](references/interop.md). With a compatible SDK, you should also see declaration files, line numbers, and available version annotations. If the skill appears twice, check which copy your agent loads from the project and user directories.

## Example prompts

| Goal | Ask your agent |
| --- | --- |
| Assess a project | Scan this project for a call path that could benefit from batching. Identify the entry point, data crossing the language boundary, responsibilities to keep in ArkTS, and acceptance tests. Leave the code unchanged. |
| [Check official documentation](references/official-docs/GUIDE.md) | Look up each overload of `JSModule.registerModule` in the target SDK. Show its declaration, introduction version, and official source. Which one can this project use? |
| [Port a first module](references/porting.md) | Port the batch count of records due for review to Cangjie and connect it to the existing page. Preserve the UI, bundle name, and time units. Compare empty arrays, duplicates, and timestamps at the cutoff. |
| Resume a mixed project | Review the current changes and test logs. Use the existing bridge to validate the next batch of imported records. Avoid per-record calls and keep old backups readable. |
| [Verify behavior and performance](references/verification.md) | Compare import results, rollback behavior, end-to-end time, and peak memory. Report host and device results separately. Build an unsigned package only. |

By default, the skill preserves app identity, UI, data formats, and external behavior. Specify the scope if you want to port UI or platform features too. Signing, replacing an installed app, clearing data, and publishing require separate authorization.

## Command-line tools

Run these commands from the **skill directory**. Both tools output JSON and work independently of the coding agent.

### Scan a project

```bash
python3 scripts/scan_project.py "/path/to/harmonyos-project"
```

The [read-only scanner](scripts/scan_project.py) lists configuration files, language counts, and possible UI, database, async, and interop call sites by module. Review `nested_projects` and `skipped`, then scan nested projects separately. Use text matches to locate code and measurements to identify bottlenecks.

### Search SDKs and official documentation

```bash
node scripts/official-docs.mjs search JSModule.registerModule --offline
node scripts/official-docs.mjs search router.pushUrl --offline
node scripts/official-docs.mjs search ArrayList --manual --limit 3
node scripts/official-docs.mjs read manual/source_zh_cn/basic_data_type/strings.html --find Unicode
node scripts/official-docs.mjs search ArkTS ArrayBuffer --limit 3
node scripts/official-docs.mjs error - --offline < build.log
```

- `--offline` disables network access. If several SDK versions are installed, use `--cj-sdk` for Cangjie and `--sdk` for ArkTS.
- `--manual` downloads the official Chinese Cangjie guide index and matches keywords locally. To use an existing index, pass `--offline --index "/path/to/searchindex.json"`. The ZIP does not include the full online index.
- The default online search sends your query to [Huawei's developer knowledge MCP](https://developer.huawei.com/consumer/cn/doc/start/hosknowledgemcp-0000002664603963/). Use only public keywords. Keep source code, credentials, paths, and full logs out of queries. Extract a diagnostic locally with `error - --offline` before deciding whether to search online.

Replace the example document ID with a search result's `parent`. Check the applicable SDK version and which language calls which. See the [search guide](references/official-docs/GUIDE.md) for flags, response fields, and troubleshooting. The bundled reference guides are in Chinese.

## Development and validation

Run the same offline checks as [GitHub Actions](.github/workflows/validate.yml) from the skill directory with Python 3.9+ and Node.js 22.20+. No SDK or device is required.

```bash
python3 scripts/validate.py
node --test references/official-docs/official-docs.test.mjs
```

These tests cover package metadata, document links and anchors, SDK declarations and overloads, network failure handling, and diagnostic extraction. Verify the migrated app's actual bridge, build artifacts, and device behavior separately.

[Skill entry](SKILL.md) · [Installation by client](docs/installation.en.md) · [Search guide](references/official-docs/GUIDE.md) · [Integration guide](references/interop.md) · [Commit history](https://github.com/peryixing-lab/Switch-to-CangJie/commits/main/)

## License and credits

Original work in this repository is available under [MITNC-1.0](LICENSE). See the [versioned license text](https://github.com/the-shop/mitnc/blob/v1.0/LICENSE) for the exclusions and redistribution terms. The license excludes Anthropic and the other parties defined in Section 2; redistributors must retain the copyright and permission notices and Section 2.

The migration workflow grew out of the LexiGlow project, which combines ArkTS and Cangjie. References include [Huawei's Cangjie and ArkTS interop guide](https://developer.huawei.com/consumer/cn/doc/cangjie-guides-V5/cangjie_arkts_overview-V5/), the [OpenHarmony interop project](https://gitcode.com/openharmony/arkcompiler_cangjie_ark_interop), and [Way Lau's Cangjie tutorial](https://github.com/waylau/cangjie-programming-language-tutorial).

The search entry point, Huawei MCP client, and ArkTS declaration lookup were adapted from [HarmonyOS Development Skill](https://github.com/peryixing-lab/HarmonyOS-Development-Skill). Those components retain the [original MIT license and attribution](references/official-docs/LICENSE).
