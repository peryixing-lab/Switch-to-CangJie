# Installation by client

[Back to README](../README.en.md) · [Update an existing installation](../README.en.md#update-the-skill) · [简体中文](installation.md)

Select one installation method. Keep `SKILL.md`, `agents/`, `references/` and `scripts/` together. CLI examples use [Skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md).

```bash
npx skills add peryixing-lab/Switch-to-CangJie -g -a codex
```

Replace `codex` with the agent ID in the table (add `-y` to skip prompts, or use `-a '*'` to install for all supported agents). Use `-p` in place of `-g` to install in one project.

## Major Coding Agent Directories & Invocation

The `--agent` flags, default directories, and invocation methods for common Agents are listed below (see the [Vercel Skills CLI supported agents list](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) for the full list):

| Tool | `--agent` Flag | Project Directory | Global Directory (`-g`) | How to Invoke in Session |
|---|---|---|---|---|
| **Claude Code** | `claude-code` | `.claude/skills/` | `~/.claude/skills/` | `/switch-to-cangjie` or ask directly ([Docs](https://code.claude.com/docs/en/skills)) |
| **Codex** | `codex` | `.agents/skills/` | `~/.agents/skills/` | Mention `$switch-to-cangjie` ([Docs](https://developers.openai.com/codex/skills)) |
| **Cursor** | `cursor` | `.agents/skills/` / `.cursor/skills/` | `~/.cursor/skills/` | `/switch-to-cangjie` or chat trigger ([Docs](https://cursor.com/docs/skills)) |
| **OpenCode** | `opencode` | `.agents/skills/` / `.opencode/skills/` | `~/.config/opencode/skills/` | Specify the skill name in your prompt ([Docs](https://opencode.ai/docs/skills/)) |
| **Antigravity** | `antigravity` | `.agents/skills/` | `~/.gemini/config/skills/` | Describe your Cangjie migration task or name the skill |
| **Gemini CLI** | `gemini-cli` | `.agents/skills/` / `.gemini/skills/` | `~/.gemini/skills/` | Auto-matched; check with `/skills list` ([Docs](https://geminicli.com/docs/cli/skills/)) |
| **GitHub Copilot** | `github-copilot` | `.agents/skills/` / `.github/skills/` | `~/.copilot/skills/` | Mention in chat; commit project folder for cloud Agent ([Docs](https://docs.github.com/en/copilot/concepts/customizations/agent-skills)) |
| **Windsurf / Cascade** | `windsurf` | `.windsurf/skills/` | `~/.codeium/windsurf/skills/` | Specify `switch-to-cangjie` in Cascade chat |
| **Cline / Roo Code / Amp** | `cline` / `roo` / `amp` | `.cline/skills/` / `.roo/skills/` / `.agents/skills/` | `~/.cline/skills/` / `~/.roo/skills/` / `~/.config/agents/skills/` | Specify skill in chat (`amp skills list` for Amp) |
| **Trae / CodeBuddy / Qoder / Kiro CLI** | `trae` / `codebuddy` / `qoder` / `kiro-cli` | See [supported list](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) | See [supported list](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) | Trigger by skill name or Cangjie migration keywords in a new session |

> Check the active skill path in your client before installing a second copy.

## Tool-Specific & GUI Installation

[DevEco Code](#deveco-code) · [DeepSeek Harness](#deepseek-harness) · [Gemini CLI](#gemini-cli) · [Tencent WorkBuddy](#tencent-workbuddy)

### DevEco Code

Check whether DevEco Code already lists the skill from a shared directory (such as `~/.agents/skills/`). For a dedicated global clone, run the following commands.

```bash
mkdir -p ~/.config/deveco/skills
git clone --depth 1 https://github.com/peryixing-lab/Switch-to-CangJie.git \
  ~/.config/deveco/skills/switch-to-cangjie
```

For a single project, extract the [ZIP](https://github.com/peryixing-lab/Switch-to-CangJie/archive/refs/heads/main.zip) into `.deveco/skills/switch-to-cangjie/`. Check that `SKILL.md` sits directly inside that folder. Restart [DevEco Code](https://gitcode.com/openharmony-sig/deveco-code) after installation or update.

### DeepSeek Harness

In addition to auto-detecting `.agents/skills/` and `~/.agents/skills/`, you can clone into `$DSH_HOME/skills` (defaults to `~/.dsh/skills/`):

```bash
dsh_skill_root="${DSH_HOME:-$HOME/.dsh}/skills"
mkdir -p "$dsh_skill_root"
git clone --depth 1 https://github.com/peryixing-lab/Switch-to-CangJie.git \
  "$dsh_skill_root/switch-to-cangjie"
```

### Gemini CLI

Besides `npx skills add ... -a gemini-cli`, you can install with the native command and verify with `/skills list` or `gemini skills list`:

```bash
gemini skills install https://github.com/peryixing-lab/Switch-to-CangJie.git
```

### Tencent WorkBuddy

Download the [latest ZIP](https://github.com/peryixing-lab/Switch-to-CangJie/archive/refs/heads/main.zip). Extract it and choose the folder containing `SKILL.md` in **Skills → Add Skill → Upload Skill**. Verify `switch-to-cangjie` under **Installed**. [WorkBuddy documentation](https://intl.cloud.tencent.com/zh/document/product/1316/84503)

## Offline Manual Copy & Rule-Based Integration

Ensure `agents/`, `references/`, `scripts/`, and `SKILL.md` stay in the same directory level.

<details>
<summary>Expand: Local directory copy scripts (macOS / Linux / Windows PowerShell)</summary>

### macOS / Linux

Navigate to your HarmonyOS project root, update `SKILL_SRC` to your local skill pack path, and set `SKILLS_DIR` to the target tool directory (for global install, set `"$HOME/.agents/skills"`):

```bash
SKILL_SRC="/path/to/switch-to-cangjie"
SKILLS_DIR=".agents/skills"
SKILL_DEST="$SKILLS_DIR/switch-to-cangjie"

if [ ! -f "$SKILL_SRC/SKILL.md" ]; then
  printf 'Skill entry not found: %s\n' "$SKILL_SRC" >&2
  false
elif [ -e "$SKILL_DEST" ] || [ -L "$SKILL_DEST" ]; then
  printf 'Destination already exists; decide how to handle the existing version first: %s\n' "$SKILL_DEST" >&2
  false
else
  mkdir -p "$SKILLS_DIR" && cp -R "$SKILL_SRC" "$SKILL_DEST" && test -f "$SKILL_DEST/SKILL.md"
fi
```

### Windows PowerShell

Navigate to your HarmonyOS project root, update `$SkillSrc` and `$SkillsDir`, and run (for global install, set `Join-Path $HOME '.agents\skills'`):

```powershell
$SkillSrc = 'C:\path\to\switch-to-cangjie'
$SkillsDir = '.agents\skills'
$SkillDest = Join-Path $SkillsDir 'switch-to-cangjie'

if (-not (Test-Path -LiteralPath (Join-Path $SkillSrc 'SKILL.md') -PathType Leaf)) {
    throw "Skill entry not found: $SkillSrc"
}
if (Test-Path -LiteralPath $SkillDest) {
    throw "Destination already exists; decide how to handle the existing version first: $SkillDest"
}
New-Item -ItemType Directory -Path $SkillsDir -Force -ErrorAction Stop | Out-Null
Copy-Item -LiteralPath $SkillSrc -Destination $SkillDest -Recurse -Force -ErrorAction Stop
Test-Path -LiteralPath (Join-Path $SkillDest 'SKILL.md') -PathType Leaf
```

</details>

<details>
<summary>Expand: Integration via rules or context (Jules / Aider / Continue / Web Chat Tools)</summary>

- **Agents supporting `AGENTS.md` (such as Jules)**: Append `"Before handling ArkTS-to-Cangjie migration or interop tasks, read <relative-path>/switch-to-cangjie/SKILL.md as needed"` to your project-level `AGENTS.md` and ensure the runtime environment can access that path ([Jules Docs](https://jules.google/docs/)).
- **Aider**: Run `aider --read /path/to/switch-to-cangjie/SKILL.md` from the project root, and attach specific reference files via `--read` as needed ([Aider Conventions](https://aider.chat/docs/usage/conventions.html)).
- **Continue**: First place the skill at `.agents/skills/switch-to-cangjie`, then create `.continue/rules/switch-to-cangjie.md` in your project ([Continue Rules](https://docs.continue.dev/customize/deep-dives/rules)):
  ```markdown
  ---
  name: Switch to CangJie
  alwaysApply: true
  ---

  When working on HarmonyOS / OpenHarmony ArkTS-to-Cangjie migration, Cangjie docs lookup, or interop tasks, read
  `.agents/skills/switch-to-cangjie/SKILL.md` in the project, then read the referenced documentation it points to as needed.
  ```
- **Web-based Chat Tools (ChatGPT, Gemini, DeepSeek, Qwen, Kimi, etc.)**: Upload or paste `SKILL.md` along with the relevant reference guide (such as [integration and troubleshooting](../references/interop.md), [porting examples and data boundaries](../references/porting.md), or [verification and delivery](../references/verification.md)).

</details>
