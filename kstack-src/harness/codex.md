# pstack in Codex

pstack skills use Cursor names. In Codex, read this file once per session, then map each Cursor name in a skill with the tables below. If a Cursor field has no row, drop it and say so. Never pass an argument or value the live tool schema rejects.

`<pstack>` means `kstack/.skills/`, the folder that holds this skill's folder alongside sibling skill folders. The pstack README and guide live in `<pstack>/poteto-help/`. The harness adapters live in `kstack/harness/`.

## Tools

| Cursor | Codex |
| --- | --- |
| `Task` | `spawn_agent`, then collect results with `wait_agent`. Follow the V2 and V1 rules below. |
| `AskQuestion` | Use `request_user_input` if the live tool schema offers it. Otherwise ask in plain text. Never wait for user input in `codex exec`, where nobody can answer. |
| Open a todolist, or copy steps into the todolist tool | Use `update_plan` if the session offers it. Otherwise keep the list in your reply and update it at each phase. |
| Run another pstack skill ("the **<name>** skill" or `/<name>`) | Read `../<name>/SKILL.md` next to this skill's folder (at `<pstack>/<name>/SKILL.md`), resolving relative paths from the `kstack` skill folder, and follow it. Bundled skills are always installed together. If `../<name>/SKILL.md` is missing, the kstack install is broken. Say so and give `npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack -a codex`. Never improvise a missing skill. |
| User invokes `/<name>` | Users invoke pstack skills with `$kstack <name> [args]` (or `$kstack <task>` for `poteto-mode`), not `/<name>` or `/pstack:<name>`. When a skill tells the user to type `/<name>`, write `$kstack <name>`. |
| `disable-model-invocation: true` | Codex ignores this frontmatter key. Bundled skills sit in the hidden `.skills/` folder, so Codex never lists them in the skill catalog. Only the `kstack` router ships `agents/openai.yaml` with `policy: {allow_implicit_invocation: false}`, so explicit `$kstack` still works. A missing catalog entry for a bundled skill is expected. |

Rules for `spawn_agent`:

- V2 (`collaboration.spawn_agent`). Arguments are `task_name` (required), `message` (required), `agent_type`, `fork_turns` (`"all"` default, or `"none"`), `model`, and `reasoning_effort`.
- V2 sibling tools. `followup_task`, `send_message`, `wait_agent`, `interrupt_agent`, and `list_agents`. Call `collaboration.spawn_agent` directly, not from inside a shell exec tool.
- V2 overrides. Set `fork_turns: "none"` whenever you pass `model` or `reasoning_effort`. Full-history forks do not accept overrides.
- V1 (`multi_agent_v1.spawn_agent`). Arguments are `message` or `items`, `agent_type`, `fork_context`, `model`, and `reasoning_effort`. Sibling tools are `send_input`, `wait_agent`, `resume_agent`, and `close_agent`.
- Live schema. The active model selects V2 or V1. Pass only arguments the live tool schema lists, and collect results with `wait_agent`.
- Concurrency limit. V2 has 4 concurrent slots including the parent, which allows 3 concurrent children by default. Users can raise this with `[agents] max_concurrent_threads_per_session`. When a skill asks to spawn more children than the available slots, batch the fan-out into waves and say so.
- Nesting. V2 children can spawn children. V1 defaults to 6 threads and `max_depth` 1, so nested spawns from a V1 child may fail. If a child cannot spawn, run the nested work from the parent or in sequence and say so.
- Shared directory. All spawned agents share one working directory.

## Subagent fields

| Cursor | Codex |
| --- | --- |
| `subagent_type: generalPurpose` | Omit `agent_type` or pass `"default"`. Use `"worker"` for code edits when the live schema lists it. |
| `poteto-agent` | Spawn a `"default"` or `"worker"` agent (or omit `agent_type`) using the brief kickoff order below, starting with `<abs path to kstack>/.skills/poteto-mode/briefs/poteto-agent.md`. If `~/.codex/agents/poteto-agent.toml` exists and the live `agent_type` schema lists `poteto_agent`, you may pass `agent_type: "poteto_agent"` instead. |
| `comment-sicko` | Spawn a `"default"` or `"worker"` agent (or omit `agent_type`) using the brief kickoff order below, starting with `<abs path to kstack>/.skills/no-comments/briefs/comment-sicko.md`. If a custom role exists and appears in the live `agent_type` schema, you may use it instead. |
| The `model:` line in `poteto-agent`'s brief | It holds a Cursor slug. Ignore it and pass `model` and `reasoning_effort` mapped with the Models table instead, so no Cursor slug reaches `spawn_agent`. |
| `readonly: true` | Pass `agent_type: "explorer"` if the live schema lists it. Do not assume the role enforces read-only access. Also write "do not edit files" in the message, and check `git status` afterward. |
| `readonly: false` | Omit `agent_type`, or pass `"default"` or `"worker"`. |
| `environment: "cloud"` | `spawn_agent` has no per-subagent isolation and all agents share one directory. Tell each worker in its message to run `git worktree add <path> <base>` and work only inside that worktree. Check `git status` in the main checkout afterward, because this isolation is advisory. |
| `environment: "local"` | Omit. |
| `cloud_base_branch: <b>` | Pass `<b>` as the base branch for `git worktree add`, or tell the worker to check out `<b>` first. |
| `run_in_background: true` | Omit. Collect results with `wait_agent`. |
| `resume` | On V2, use `followup_task` if the live schema offers it. On V1, use `send_input` or `resume_agent` if offered. Otherwise spawn a new agent and paste the earlier result into its message. |
| `file_attachments` | List the file paths in the message. |

Kickoff order for `poteto-agent` and `comment-sicko` messages:

1. Start with `Read <abs path to kstack>/.skills/poteto-mode/briefs/poteto-agent.md before anything else.` (or `Read <abs path to kstack>/.skills/no-comments/briefs/comment-sicko.md before anything else.`).
2. Add poteto-mode's own rule next (`Read <abs path to kstack>/.skills/poteto-mode/worker.md before anything else.`) when running under `poteto-mode`.
3. Follow with the goal, the task, and the absolute path of `kstack/.skills/poteto-mode/SKILL.md` for `poteto-agent`.

## Models

Codex does not auto-load `~/.codex/pstack-models.md`. Read it on demand at the start of any skill that spawns subagents.

| Cursor | Codex |
| --- | --- |
| `claude-<family>-<version>-<effort>[-fast]`, such as `claude-opus-5-5-xhigh-fast` | Cursor Claude slugs do not apply in Codex. Read the role line from `~/.codex/pstack-models.md`. If the file or role line is missing, omit `model` and set `reasoning_effort` when the live schema accepts it. For `claude-opus-5-5-xhigh-fast` or `claude-opus-5-5-xhigh`, kstack uses `reasoning_effort: "high"` instead of `"xhigh"`. Other slugs keep their effort word (`xhigh`, `high`, `medium`, or `low`). On V2, also pass `fork_turns: "none"`. |
| `grok-*` and `gpt-*` Cursor slugs | Cursor slugs do not apply in Codex. Look up the role in `~/.codex/pstack-models.md`. If the file or role line is missing, omit `model` and keep `reasoning_effort` from the slug's effort word when accepted. |
| `gemini-*` or another cross-vendor panel or judge seat | Codex cannot enforce a second vendor. Use a second Codex model if `~/.codex/pstack-models.md` names one for that seat. Otherwise omit `model` and state that the vendor check did not run. |
| `auto` or `inherit-parent` | Omit `model`. |
| The `pstack-models.mdc` rule, `~/.cursor/rules/pstack-models.mdc` | `~/.codex/pstack-models.md`. Read it on demand at the start of any skill that spawns subagents. It is not auto-loaded. If the file or the role's line is missing, omit `model` and set `reasoning_effort` from the skill's default slug, using `"high"` instead of `"xhigh"` for `claude-opus-5-5-xhigh-fast` and `claude-opus-5-5-xhigh`. |
| A role value `<model> <effort>`, such as `gpt-6.1-sol xhigh` | Pass `model: "gpt-6.1-sol"` and `reasoning_effort: "xhigh"`. On V2, also pass `fork_turns: "none"`. If the live schema rejects either value, drop the rejected argument and say so. |

Never pass a rejected `model` or `reasoning_effort` value again. Fall back to the role line, then omit `model` while keeping a valid `reasoning_effort`, and state the fallback.

## setup-pstack

Codex has no auto-loaded prose rules directory (`~/.codex/rules/` holds execpolicy rules, not prose). Follow `setup-pstack` with these changes:

- Detect. Run `codex debug models` to list available Codex models and supported reasoning efforts (such as `low` through `xhigh`, `max`, and `ultra` on `gpt-6.x` models). Write a real entry as `<model> <effort>`, such as `gpt-6.1-sol high`. Never write a model that `codex debug models` did not list.
- Defaults. Cursor default slugs do not apply. Map each role to a detected Codex model at that role's kstack default effort, or use `inherit-parent`. Roles whose upstream default is `claude-opus-5-5-xhigh-fast` or `claude-opus-5-5-xhigh` default to `high` instead of `xhigh`. Other slugs keep their own effort word (such as `xhigh` for cross-vendor panel and judge seats). For panel and cross-judge seats, pick a second detected Codex model if available. Otherwise use `inherit-parent` and note that cross-vendor judging is unavailable.
- Budget. The effort is the last token of `<model> <effort>`, so the budget step works as written starting from each role's kstack default effort. Keep roles at `xhigh` or below per `setup-pstack`.
- Write. Write `~/.codex/pstack-models.md` with no frontmatter, then the comment lines (including `# defaults: 3`), the `# budget` line, and one line per role from step 5. Overwrite the whole file. Never write role lines into `AGENTS.md` or `~/.codex/AGENTS.md`, which share a 32 KiB instruction budget.
- Confirm. Tell the user that `~/.codex/pstack-models.md` was written and that pstack skills read it on demand before spawning subagents. Re-running `$kstack setup-pstack` updates it.
- Optional native agent files. Do not create native agent files by default. Only if the user asks, write `~/.codex/agents/poteto-agent.toml` (and optionally `comment-sicko.toml`) using only valid schema fields: `name`, `description`, `developer_instructions`, `model`, and `model_reasoning_effort`. The loader rejects unknown keys, and setting `model_reasoning_effort` in the file locks that role's effort. Verify that the live `agent_type` schema lists the role before relying on it.

## Paths

| Cursor | Codex |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.agents/skills/`, `~/.agents/skills/`. Codex also discovers project `.codex/skills/`. |
| `~/.cursor/plugins/`, `.cursor-plugin/plugin.json`, `plugins/cache/` | The `kstack/` folder (with bundled skills under `kstack/.skills/` and adapters under `kstack/harness/`). Never edit `kstack/` in place, because `npx skills update` overwrites local edits. Copy a skill folder into the project (such as `.agents/skills/<skill>/`) first and edit the copy. |
| `.cursor/rules/*.mdc`, always-applied rules | `AGENTS.md` (or `AGENTS.override.md`) in the project, or `~/.codex/AGENTS.md` (or `~/.codex/AGENTS.override.md`) globally. Codex never reads `.mdc` files, and `~/.codex/rules/` holds execpolicy rules, not prose. The model rule is the exception; see Models. |
| `https://github.com/cursor/plugins/blob/main/pstack/<path>` | Read local copies under `<pstack>/` (and `kstack/harness/` for harness adapters) when they exist. Sibling skills live at `<pstack>/<skill>/`, and the README and guide live at `<pstack>/poteto-help/README.md` and `<pstack>/poteto-help/guide/`. Never fetch a file that exists locally. Give the user the GitHub URL when they need a link or an unshipped asset. |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/` | `~/.codex/sessions/**`, best effort. Codex stores session files there, but the layout differs from Cursor's per-project `agent-transcripts/` folders. Filter to the active workspace when possible and report any gap. |

## Cursor-only features

Codex has no Cursor Automations, Bugbot, Cursor cloud agents, or built-in PR tool. When a step needs a Cursor-only feature, put one line in your reply, `Skipped in Codex: <step>. <reason>.`, then go on to the next step. Do not stop, ask, or retry. When a later step needs what the skipped step made, such as a URL or a key, leave a placeholder and name it in the line.

| Cursor | Codex |
| --- | --- |
| Cursor Automations: routines, `update_state` routine calls, `api2.cursor.sh/automations` webhooks, routine wakes, and `SendToUser` secret requests | Skip with the line. |
| Bugbot | Bugbot comments on a GitHub PR are ordinary review threads, so triage them with the forge command that the step gives. Skip with the line for a step that starts, waits for, or configures Bugbot when the PR has no Bugbot check or comment. |
| Cursor cloud agents | `environment: "cloud"` maps to a worker-created git worktree, as in Subagent fields. Skip with the line for a step that needs the cloud agent itself, such as its dashboard status or its own machine. |
| Project workers | Spawn an ordinary subagent with `spawn_agent`, following the same brief and model rules. That is not a skip, so write no line. |
| Custom Mode | Start each new task with `$kstack <name>` (such as `$kstack poteto-mode` or `$kstack <task>`). Skip with the line only when a step specifically requires enabling a Cursor Custom Mode setting. |
| `/loop` | Skip with the line unless the active session provides a loop command. |
| `/add-plugin` | Skip an interactive `/add-plugin` step with the line. When giving install instructions, tell the user to run `npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack -a codex -g`. |
| `/in-cloud` | Skip with the line. |
| A built-in PR tool | Use the forge command that the step gives, such as `gh pr create`. That is not a skip, so write no line. |
| `cursor-team-kit` skills: `/deslop`, `control-ui`, `control-cli` | Use the skill if it is installed. Otherwise do the step by hand and say so. That is not a skip, so write no line. |
