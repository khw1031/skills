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

## kstack (pstack for Claude Code and Codex)

`skills/kstack/` (kstack) is a generated, unofficial port of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (MIT) for Claude Code and Codex. Do not edit it by hand.

```bash
# Install the whole set (the skills reference each other)
npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack --skill '*' -a claude-code -a codex

# Maintainers
node scripts/pstack-refs.mjs check      # what changed upstream (reads .refs/, gitignored)
node scripts/pstack-refs.mjs update     # refresh .refs/pstack and write per-skill CHANGELOG.md
node scripts/port-kstack.mjs --bump     # move the pin to upstream main and regenerate skills/kstack
node scripts/port-kstack.mjs --check    # fail if skills/kstack is stale
```

See [ports/kstack/PORTING.md](ports/kstack/PORTING.md) for the porting guide.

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
