# skills

Agent skills for Claude Code and Codex, installable with [`npx skills`](https://github.com/vercel-labs/skills).

## Install

Requires Node.js 22.20 or later.

```bash
# List available skills
npx skills add khw1031/skills --list

# Choose skills and agents interactively
npx skills add khw1031/skills

# Install one skill for Claude Code and Codex
npx skills add khw1031/skills --skill <name> -a claude-code -a codex

# Install globally instead of into the current project
npx skills add khw1031/skills --skill <name> -g
```

## Layout

```
skills/
  <skill-name>/
    SKILL.md        # required: frontmatter + instructions
    scripts/        # optional: helper scripts
    references/     # optional: docs loaded on demand
    assets/         # optional: templates, files used in output
```

Each skill lives in its own directory under `skills/`. The directory name should match the `name` in its frontmatter.

Check a skill with `skills/skill-manager/scripts/validate-skill skills/<name>`. `skills/skill-manager/scripts/eval` tests skill-manager itself; add `--sweep` to validate every skill under `skills/` as well.

## kstack (pstack for Claude Code and Codex)

`skills/kstack/` is kstack: a generated, unofficial port of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (MIT) for Claude Code and Codex. It installs as one skill; its 59 bundled skills (58 from pstack plus `unslop-ko`, a local Korean counterpart of `unslop`) live inside it in `.skills/`, so their names never collide with other skills. Do not edit it by hand.

```bash
npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack -a claude-code -a codex
```

Use `/kstack <task>` (Claude Code) or `$kstack <task>` (Codex) to run poteto-mode, `/kstack <skill> <args>` for one bundled skill, `/kstack help` for questions.

| Path | Role |
| --- | --- |
| `kstack-src/` | Generator inputs: upstream pin, excludes and patches, adapters, router, menu, [porting guide](kstack-src/PORTING.md) |
| `kstack-src/skills/` | Local skills written for kstack (`unslop-ko`), copied as is into `skills/kstack/.skills/` |
| `scripts/port-kstack.mjs` | Renders `skills/kstack/` (`--check`, `--bump [ref]`) |
| `scripts/pstack-refs.mjs` | Pristine upstream copy in `.refs/pstack/` (gitignored) with per-skill CHANGELOG.md; `check`, `update` (also bumps the port) |

## Overrides for installed third-party skills

`skill-overrides.json` lists local changes to globally installed skills, such as making `find-skills` (vercel-labs/skills) manual-only. `npx skills update` replaces a changed skill folder whole, so re-apply the overrides after every update:

```bash
node scripts/skill-overrides.mjs update    # npx skills update -g -y, then re-apply overrides
node scripts/skill-overrides.mjs --check   # exit 1 if an override is missing
```

An Orca automation ("전역 스킬 업데이트 + overrides", daily 09:00) runs `node ~/.agents/scripts/skill-overrides.mjs update`; that path is a symlink to this script. Manage it in Orca's Automations view.

`manualOnly` sets `disable-model-invocation: true` (Claude Code) and `agents/openai.yaml` `allow_implicit_invocation: false` (Codex). Both still run the skill by name: `/find-skills`, `$find-skills`.

## Adding a skill

```bash
cd skills
npx skills init <skill-name>
```

Then edit `skills/<skill-name>/SKILL.md`:

```markdown
---
name: skill-name
description: What this skill does and when the agent should use it
---

# Skill Name

Instructions for the agent.
```

- `name`: lowercase letters, numbers, and hyphens
- `description`: the agent decides when to load the skill from this, so say both what it does and when to use it
- To hide a work-in-progress skill from install, add `metadata.internal: true` to the frontmatter

## License

[MIT](LICENSE)
