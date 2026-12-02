## Plain-skills install (overrides the rows above)

This port installs pstack as plain Agent Skills via `npx skills`, so these rows win wherever they conflict with the tables above.

### Names, paths, and skill routing

| Upstream row or Cursor term | Plain-skills override |
| --- | --- |
| `/pstack:<name>` | Plain skills have no `pstack:` prefix in Claude Code. Users type `/<name>`. When telling the user to type a command, write `/<name>`. This replaces `/pstack:<name>` above. |
| `<pstack>`, `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<pstack>` is the folder that holds this skill's folder (sibling skill folders). No plugin directory or manifest is installed. |
| `<pstack>/README.md`, `<pstack>/docs/...` | Local copies live in `<pstack>/poteto-help/README.md` and `<pstack>/poteto-help/guide/`. Any `<pstack>/README.md` or `<pstack>/docs/...` row above points there instead. Unshipped assets such as guide images stay on GitHub. |
| Run another pstack skill | `Read` `../<name>/SKILL.md` (at `<pstack>/<name>/SKILL.md`) and follow it. If that file is missing, say so and give `npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack --skill <name> -a claude-code`. Never improvise the skill. |

### Subagents and setup-pstack

`pstack:poteto-agent` and `pstack:comment-sicko` are not installed as agents.

- **poteto-agent.** Spawn `subagent_type: "general-purpose"` whose prompt starts `Read <abs path to poteto-mode>/briefs/poteto-agent.md before anything else.` Keep `poteto-mode`'s `worker.md` read line when required. Still pass `model` and `effort` per the Models table, using only values the live `Agent` tool schema accepts. With no `~/.claude/rules/pstack-models.md` or no matching role line, use the default slug the skill names for that role: for `poteto-agent` code work that is `claude-opus-5-5-xhigh-fast`, so pass `model: "opus"` and `effort: "xhigh"`. Do not omit both.
- **comment-sicko.** Spawn `subagent_type: "general-purpose"` whose prompt starts `Read <abs path to no-comments>/briefs/comment-sicko.md before anything else.` Still pass `model` and `effort` per the Models table.
- **Optional user-installed agents.** If the user installed `~/.claude/agents/poteto-agent.md` (or `comment-sicko.md`) via setup, `subagent_type: "poteto-agent"` (or `"comment-sicko"`) may be used if the live `Agent` tool schema accepts it. That user-agent path is unverified here, so fall back to `"general-purpose"` with the brief if the tool rejects it.
- **setup-pstack.** Follow the `setup-pstack` section above to write `~/.claude/rules/pstack-models.md`. Do not register native agents by default. Only if the user asks, write native agent files to `~/.claude/agents/` from `poteto-mode/briefs/poteto-agent.md` and `no-comments/briefs/comment-sicko.md`, omitting Cursor model slugs and `is_background`.

### Generated and edited skills

- **Generated skills.** For `automate-me`, `reflect`, `create-verification-skill`, `maintain-verification-skill`, and other generated project skills, write to `.claude/skills/<name>/` (or `~/.claude/skills/<name>/` for personal skills).
- **Shared Codex projects.** If the project also uses Codex, you may write to `.agents/skills/<name>/` and link `.claude/skills/<name>` to it. That shared layout is inferred, so verify that Claude Code loads the link.
- **Installed skills are read-only.** Never edit an installed pstack skill. `npx skills update` replaces changed skill folders and overwrites local edits. Copy the skill folder into the project first, then edit the copy.

### Missing upstream rows

| Cursor | Claude Code |
| --- | --- |
| `cursor-team-kit` `/deslop`, `control-ui`, `control-cli` | Use the skill if it is installed. Otherwise do the step by hand and say so. |
| Project workers | Run as an ordinary `Agent` subagent, using the same brief and model rules. |
| Cursor Custom Mode | Skip with the `Skipped in Claude Code: <step>. <reason>.` line. Users can start each task with `/poteto-mode` instead. |
| `/loop` | Bundled Claude Code skill. Use `/loop` directly without a skip line. |
