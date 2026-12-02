---
name: kstack
description: "kstack is pstack (poteto's agent workflows) for Claude Code and Codex: one entry for 58 bundled skills (poteto-mode playbooks, architect, arena, swarm, interrogate, unslop, how, why, principles). Use when the user types /kstack or $kstack."
disable-model-invocation: true
license: MIT
compatibility: Claude Code and Codex. kstack port of pstack (cursor/plugins).
metadata:
  collection: kstack
  upstream: cursor/plugins/pstack
  port: khw1031/skills
---

# kstack

> kstack: pstack, made compatible with Claude Code and Codex. An unofficial port of cursor/plugins pstack (MIT, Lauren Tan).

## Step 1: Read the harness adapter

Once per session, read the adapter next to this file before following any bundled skill:

- In Claude Code, read `harness/claude-code.md`.
- In Codex, read `harness/codex.md`.

## Step 2: Dispatch on the arguments

Inspect the arguments after `/kstack` (Claude Code) or `$kstack` (Codex).

- **Empty arguments.** Reply with a short menu and stop. Tell the user to run `setup` once, then start tasks with `/kstack <task>` (`poteto-mode`). Name the most useful workflows (`architect`, `arena`, `swarm`, `interrogate`, `unslop`, `how`, `why`, `tdd`). Mention `help` for questions. Write commands as `/kstack ...` in Claude Code and `$kstack ...` in Codex.
- **Bundled skill name or alias.** Match the first word against an exact folder name in `.skills/` or one of these aliases:
  - `mode` maps to `poteto-mode`.
  - `help` maps to `poteto-help`.
  - `setup` maps to `setup-pstack`.
  - `principle <title>` or a bare `<title>` matching `.skills/principle-<title>/` maps to `principle-<title>`.
  Read `.skills/<skill>/SKILL.md` in full and follow it. The rest of the arguments is the user's request to that skill. That skill counts as user-invoked, even if pstack only runs it on user request.
- **Anything else.** The whole argument is a task. Read `.skills/poteto-mode/SKILL.md` in full and follow it. `poteto-mode` is pstack's default entry for any task needing rigor, and it counts as user-invoked.

## Rules

- Never act from a catalog row alone. Always read the skill's `SKILL.md` in full first.
- Resolve a bundled skill's relative paths from its own folder (`.skills/<skill>/`).
- When a bundled skill says to run "the **x** skill" or `/x`, read `.skills/x/SKILL.md` (`../x/SKILL.md` from inside a bundled skill).
- When a bundled skill tells the user to type `/x`, write `/kstack x` in Claude Code or `$kstack x` in Codex.
- Do not echo the bundled skills catalog below unless asked.

## Examples

| Input | Skill |
| --- | --- |
| `/kstack fix the scroll drift, repro first` | `poteto-mode` |
| `/kstack arena write median()` | `arena` |
| `/kstack how does auth work` | `how` |
| `/kstack help which skill fits a perf bug?` | `poteto-help` |
| `/kstack setup` | `setup-pstack` |

Codex uses `$kstack` the same way (for example, `$kstack setup` or `$kstack arena write median()`).
