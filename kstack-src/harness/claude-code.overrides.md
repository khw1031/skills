## Plain-skills install (overrides the rows above)

kstack installs all pstack skills inside one plain Agent Skill folder (`kstack/`) via `npx skills`. These overrides win wherever they conflict with the sections above.

### Names, paths, and skill routing

| Upstream row or Cursor term | Plain-skills override |
| --- | --- |
| `/pstack:<name>`, `/<name>` | kstack exposes one registered skill (`/kstack`). Users type `/kstack <name> [args]`, or `/kstack <task>` for `poteto-mode`. When a skill tells the user to type `/<name>` or `/pstack:<name>`, write `/kstack <name>`. Direct `/<name>` invocation is not registered. |
| `<pstack>`, `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `<pstack>` is `kstack/.skills/`, which holds all bundled skills as sibling folders. Harness adapters live in `kstack/harness/`. No plugin directory or manifest is installed. |
| `<pstack>/README.md`, `<pstack>/docs/...` | Local copies live in `<pstack>/poteto-help/README.md` and `<pstack>/poteto-help/guide/`. Any `<pstack>/README.md` or `<pstack>/docs/guide/...` reference above points there instead. References to `docs/harness/...` point to `kstack/harness/`. Unshipped assets such as guide images stay on GitHub. |
| Run another pstack skill | Bundled skills are not registered skills at all, so never call the `Skill` tool for them. This replaces the upstream note that `Skill` refuses most pstack skills. Always `Read` `.skills/<name>/SKILL.md` (or `../<name>/SKILL.md` from another bundled skill) and follow it. Bundled skills are always installed together. If `../<name>/SKILL.md` is missing, the install is broken. Say so and give `npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack -a claude-code`. Never improvise the skill. |

### Subagents and setup-pstack

`pstack:poteto-agent` and `pstack:comment-sicko` are not installed as agents.

- **Default effort override.** If `~/.claude/rules/pstack-models.md` is missing or has no line for a role, map the role's default slug with the Models table above. Apply one kstack change: `claude-opus-5-5-xhigh-fast` and `claude-opus-5-5-xhigh` pass `model: "opus"` and `effort: "high"` instead of `"xhigh"`. Other default slugs keep their own effort. A matching role line in `~/.claude/rules/pstack-models.md` still wins when present.
- **poteto-agent.** Spawn `subagent_type: "general-purpose"` whose prompt starts `Read <abs path to kstack>/.skills/poteto-mode/briefs/poteto-agent.md before anything else.` Keep `poteto-mode`'s `worker.md` read line when required. Still pass `model` and `effort` per the Models table, using only values the live `Agent` tool schema accepts. With no `~/.claude/rules/pstack-models.md` role line, map the role's default slug per the Models table with the kstack change above: `claude-opus-5-5-xhigh-fast` and `claude-opus-5-5-xhigh` use `model: "opus"` and `effort: "high"`. Never omit both `model` and `effort`.
- **comment-sicko.** Spawn `subagent_type: "general-purpose"` whose prompt starts `Read <abs path to kstack>/.skills/no-comments/briefs/comment-sicko.md before anything else.` Still pass `model` and `effort` per the Models table and the default effort override above, using only values the live `Agent` tool schema accepts. Never omit both `model` and `effort`.
- **Optional user-installed agents.** If the user installed `~/.claude/agents/poteto-agent.md` (or `comment-sicko.md`) via setup, `subagent_type: "poteto-agent"` (or `"comment-sicko"`) may be used if the live `Agent` tool schema accepts it. That user-agent path is unverified here, so fall back to `"general-purpose"` with the brief if the tool rejects it.
- **setup-pstack.** Follow the `setup-pstack` section above to write `~/.claude/rules/pstack-models.md`. This overrides the upstream Defaults bullet. Write `opus high` (not `opus xhigh`) for roles whose upstream default is `claude-opus-5-5-xhigh-fast`. Other default slugs keep their own effort: `claude-opus-5-5-high-fast` is `opus high`, `claude-fable-5-2-high` is `fable high`, and `gemini-4-neon-xhigh` is `inherit-parent`. Do not register native agents by default. Only if the user asks, write native agent files to `~/.claude/agents/` from `kstack/.skills/poteto-mode/briefs/poteto-agent.md` and `kstack/.skills/no-comments/briefs/comment-sicko.md`, omitting Cursor model slugs and `is_background`.

### Generated and edited skills

- **Generated skills.** For `automate-me`, `reflect`, `create-verification-skill`, `maintain-verification-skill`, and other generated project skills, write to `.claude/skills/<name>/` (or `~/.claude/skills/<name>/` for personal skills).
- **Shared Codex projects.** If the project also uses Codex, you may write to `.agents/skills/<name>/` and link `.claude/skills/<name>` to it. That shared layout is inferred, so verify that Claude Code loads the link.
- **Installed skills are read-only.** Never edit anything inside the installed `kstack/` folder. `npx skills update` replaces the folder and overwrites local edits. Copy a bundled skill folder into `.claude/skills/<name>/` in the project first, then edit the copy.

### Missing upstream rows

| Cursor | Claude Code |
| --- | --- |
| `cursor-team-kit` `/deslop`, `control-ui`, `control-cli` | Use the skill if it is installed. Otherwise do the step by hand and say so. |
| Project workers | Run as an ordinary `Agent` subagent, using the same brief and model rules. |
| Cursor Custom Mode | Skip with the `Skipped in Claude Code: <step>. <reason>.` line. Users can start each task with `/kstack <task>` instead. |
| `/loop` | Bundled Claude Code skill. Use `/loop` directly without a skip line. |
