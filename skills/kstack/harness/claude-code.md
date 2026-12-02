# pstack in Claude Code

pstack skills use Cursor names. In Claude Code, read this file once per session, then map each Cursor name in a skill with the tables below. `<pstack>` means the folder that holds `skills/` and `docs/`. If a Cursor field has no row, drop it and say so. Never pass a field or value the tool schema rejects.

## Tools

| Cursor | Claude Code |
| --- | --- |
| `Task` | `Agent` |
| `AskQuestion` | `AskUserQuestion`. In `-p` mode it is absent, so ask in plain text. |
| Open a todolist, or copy steps into the todolist tool | Use `TodoWrite` if the session offers it. Otherwise keep the list in your reply and update it at each phase. |
| Run another pstack skill (`/name` or "the **name** skill") | `Read` `<pstack>/skills/<name>/SKILL.md` and follow it. The `Skill` tool refuses most pstack skills. When you tell the user to type it, write `/pstack:<name>`. |
| `Grep`, `Glob` | `Bash` with `rg` when the session has no `Grep` or `Glob`. |

## Subagent fields

| Cursor | Claude Code |
| --- | --- |
| `subagent_type: generalPurpose` | `subagent_type: "general-purpose"` |
| `poteto-agent`, `comment-sicko` | `pstack:poteto-agent`, `pstack:comment-sicko` |
| The `model:` line in `poteto-agent`'s file | It holds a Cursor slug. Pass `model` and `effort` on every `Agent` call that spawns `pstack:poteto-agent`, mapped with the Models table, so that slug never reaches the API. |
| `readonly: true` | `subagent_type: "Explore"`. It keeps `Bash`, so the brief also says "do not edit files", and you check `git status` afterward. |
| `readonly: false` | `general-purpose`. It keeps the session's MCP servers. |
| `environment: "cloud"` | `isolation: "worktree"`. Name the branch or commit the worker checks out. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Tell the worker to check out `<b>` first. |
| `run_in_background: true` | Omit. Subagents run in the background by default and notify you when they finish. |
| `resume` | Spawn a new agent and paste the earlier result into its brief. |
| `file_attachments` | List the paths in the brief. |

## Models

| Cursor | Claude Code |
| --- | --- |
| `claude-<family>-<version>-<effort>[-fast]`, such as `claude-opus-5-5-xhigh` | `model: "opus"` and `effort: "xhigh"`. `model` takes only `opus`, `sonnet`, `haiku`, `fable`. Drop `-fast`. |
| A `gemini-*` or other non-Claude slug | Omit `model` so the agent runs on the session model, and say so. |
| `auto` or `inherit-parent` | Omit `model`. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md`. Claude Code loads it into every new session, so its role lines are already in context. If they are not, read the file. If the file or the role's line is missing, use the skill's default slug. |
| A role value `<model> <effort>`, such as `opus high` | `model: "opus"` and `effort: "high"`. |

## setup-pstack

Claude Code loads every `.md` file in `~/.claude/rules/` into each new session, so `setup-pstack` writes its rule there. Follow its steps with these changes:

- Detect. The detected models are the `model` values that the `Agent` tool schema lists, each with an effort from its `effort` values. Write a real model as `<model> <effort>`, such as `opus xhigh`. The effort is the last token, so the budget step works as written.
- Defaults. Map each default slug with the rows above: `claude-opus-5-5-xhigh-fast` is `opus xhigh`, `claude-opus-5-5-high-fast` is `opus high`, `claude-fable-5-2-high` is `fable high`, and `gemini-4-neon-xhigh` is `inherit-parent`.
- Write. Write `~/.claude/rules/pstack-models.md` with no frontmatter, then the comment lines, the `# budget` line, and one line per role from step 5. Overwrite the whole file. Never put the role lines in `CLAUDE.md` or `AGENTS.md`.

## Paths

| Cursor | Claude Code |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.claude/skills/`, `~/.claude/skills/` |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json` | `~/.claude/plugins/`, `.claude-plugin/plugin.json` |
| `.cursor/rules/*.mdc`, always-applied rules | `CLAUDE.md`, or `AGENTS.md` when no `CLAUDE.md` exists. Claude Code never reads `.mdc` files. The model rule is the exception. See Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | `<pstack>/<path>` when that file exists. The plugin ships the skills, `docs/guide/`, and `README.md`. Read the local copy and never fetch it. Give the user the URL when they need a link. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | `~/.claude/projects/<slug>/<session>.jsonl`. The slug is the workspace path with each `/` and `.` changed to `-`, so `/Users/you/proj` is `-Users-you-proj`. The newest `.jsonl` directly in that folder is the current session. Its `<session>/subagents/` folder holds subagent transcripts. Read only this workspace's folder. |

## Cursor-only features

Claude Code has no Cursor Automations, Bugbot, Cursor cloud agents, or built-in PR tool. When a step needs one, put one line in your reply, `Skipped in Claude Code: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor | Claude Code |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| Bugbot | Bugbot comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip a step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | `environment: "cloud"` maps to a worktree, as in Subagent fields. Skip a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |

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
