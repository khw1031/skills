# Skill Lifecycle

## TOC

- [Create](#create)
- [Create a CLI wrapper skill](#create-a-cli-wrapper-skill)
- [Modify](#modify)
- [Update an external skill](#update-an-external-skill)
  - [Procedure](#procedure)
  - [UPSTREAM.json schema](#upstreamjson-schema)
  - [Intake checklist](#intake-checklist)
  - [Project copies and bundles](#project-copies-and-bundles)
- [Review](#review)
- [Test](#test)
  - [Behavioral check](#behavioral-check)
- [Disable](#disable)
- [Delete](#delete)
- [Layouts and registration](#layouts-and-registration)

## Create

If the skill exists to drive one command-line tool, follow
[Create a CLI wrapper skill](#create-a-cli-wrapper-skill) instead
(`scripts/skill prompt create-cli`).

1. Capture the user goal and target slug.
2. Check whether an existing skill already covers the behavior.
3. Read the target environment's local rules if present, and relevant provider references.
4. Write `SKILL.md` first with lean routing and safety guidance.
5. Eval-first: run three representative tasks without the skill and record the
   concrete failures; write eval assertions for those gaps before extensive
   documentation, then write only enough instruction to close them. Lightweight
   skills may skip this step when no fragile behavior exists.
6. Add references only for details that should not stay in the body.
7. Add scripts when the workflow is fragile, repetitive, or worth deterministic validation.
8. Register per the environment's existing mechanism (installer, index, adapter symlink) if present; otherwise skip and note it in the report.
9. Run validation and eval.

## Create a CLI wrapper skill

A wrapper skill (a stub) teaches the agent to use one CLI tool without copying
the tool's manual. The installed tool prints its own guide, so the guide always
matches the installed version and an update to the tool updates what the agent
reads. The stub carries only what the tool cannot say for itself: when to use
it, which executable to run, and what to do when running it fails.

1. **Check the tool's guide.** The tool needs a command that lists its commands
   (`<tool> list`) and one that prints one command's usage
   (`<tool> help <command>`). The guide's last line should be a fixed end
   marker such as `[acme] end of guide v1.4.0`. If the tool has no guide
   command, stop and propose adding one to the tool; a stub that copies usage
   text goes stale with the next release.
2. **Write `SKILL.md` with four parts only.**
   - frontmatter: `name`, a `description` whose first sentence names the tool's
     job and the words users type, and `metadata.skill-stub: "1"` (under
     `metadata`, not a top-level key)
   - when to use
   - the commands to run: `<tool> list`, then `<tool> help <command>` before the
     first use of a command; their output wins over anything remembered
   - the four failure guards below, each as one sentence
3. **Write the four failure guards.** The guide cannot answer when the tool
   cannot run, so these live in the stub:
   - wrong executable (another program or build with the same name on `PATH`):
     give the absolute path to run instead, and stop if that one fails too
   - no shell, or the shell is blocked (sandbox, permission denied): stop and
     tell the user what was blocked; do not guess the tool's output
   - tool missing or an old version (command not found, unknown command):
     say how to install or update and which version is needed; do not invent
     commands or flags
   - output cut short: if the last line is not the guide's `end of guide`
     marker, save the output to a file and read it in parts
4. **Keep it small.** `SKILL.md` stays at or under 4 KB (shipped stubs measured
   1–4 KB). Anything longer belongs in the tool's guide; facts needed when the
   tool is missing (install steps) may go in a reference file.
5. **Validate.** `scripts/validate-skill` applies the stub checks to any skill
   with `metadata.skill-stub`: size (FAIL), then each failure guard and the
   help command (WARN with the reason). `--stub` applies them to an unmarked
   skill.

Example for a tool named `acme`:

```markdown
---
name: acme
description: Runs acme deploys and reads acme logs. Use when the user says deploy, rollback, or acme logs.
metadata:
  skill-stub: "1"
---
# acme

Use for deploys, rollbacks, and log reads on acme.

Run `acme list`, then `acme help <command>` before the first use of a command.
Follow their output over anything remembered.

- If `acme` is not found or is a different program, run `/opt/acme/bin/acme list`;
  if that fails too, stop and report the error.
- If there is no shell or the command is blocked, stop and tell the user what was
  blocked. Do not guess the output.
- If acme is not installed or too old (unknown command), say so, point to
  `acme update` or the install page, and do not invent commands.
- The guide ends with `[acme] end of guide v<version>`. If that line is missing,
  the output was cut: save it to a file and read it in parts.
```

## Modify

An update is not an append. The default failure mode is bolting a new rule onto a body
whose existing logic was never read — which ships two rules that disagree and lets the
agent satisfy either one. Minimal *diff* is not the goal; minimal *contradiction* is.

1. **Identify** the existing skill directory. If it was copied or installed from
   elsewhere (it has an `UPSTREAM.json` or another provenance note), follow
   [Update an external skill](#update-an-external-skill) instead.
2. **Map before editing.** Read the target `SKILL.md` end to end, plus every file it
   links — references, scripts, agents — and its `scripts/eval`. Reading only the
   section you intend to touch is how contradictions get shipped.
3. **Restate the current logic** before writing anything: what the steps are, which
   gates stop the agent, what invariant each section protects, and which sections are
   load-bearing for the requested change. If you cannot restate it, you do not yet
   know enough to change it.
4. **Find where the change belongs.** A request usually names a symptom ("stop asking
   me X"). Locate the structure that produces the symptom — step ordering, a gate's
   definition, a termination condition — and change that. A fix written next to its
   cause leaves the cause in place.
5. **Choose patch or restructure, deliberately.** If the change contradicts an
   existing line, edit that line rather than adding a competing one. If it alters
   control flow (a new phase, a new gate, a different exit condition), restructure the
   affected sections instead of appending a caveat to the old flow.
6. **Sweep the coupled surfaces.** The same logic is usually spelled out in several
   places: frontmatter `description`, when-to-use triggers, workflow steps, failure
   spec rows, termination conditions, references, and eval checks. List the surfaces
   that encode the changed behavior and update them in one pass.
7. **Respect shared contracts.** When a file is shared with — or duplicated by —
   something outside this skill (a data format, a spec both sides read), changing it
   breaks the other side. Prefer deriving the new behavior from what the contract
   already guarantees; if the contract must change, state the migration explicitly.
8. **Preserve public trigger behavior** unless the user asked to change it.
9. **Extend the eval to assert the new invariant.** A behavior change that no check
   protects regresses silently on the next edit, and the eval still passing means
   nothing because it only tested the old shape.
10. **Re-run validation and affected scripts.** Record the pre-change baseline first —
    if a check was already failing, say so instead of reading it as your regression.

## Update an external skill

An external skill was written elsewhere and copied or installed here. Its
provenance record pins the upstream commit the local copy is based on, so a
three-way diff (base→latest upstream, base→local) can bring in what upstream
fixed without overwriting what was adapted locally.

| Category | Record | What may change |
|---|---|---|
| vendored | `UPSTREAM.json` in the skill directory | the copy, through the procedure below |
| installer-managed (an installer or app writes the files: a symlink into an app bundle, or files listed in the installer's own manifest) | a row in the environment's rule document (installer, version command, upgrade command); no file is written into the skill | nothing — upgrade only with the installer's command, after the user's explicit approval |
| project-bundle (a project installed a set of skills from its own manifest) | the project's manifest entry; `UPSTREAM.json` with `"management": "project-bundle"` only when the project has no manifest | as the project's rules allow; they take precedence |

### Procedure

1. **Identify the record.** Read `UPSTREAM.json` (or the project manifest
   entry, or a legacy provenance note). Installer-managed → stop here: report
   the installed version and the upgrade command. No record → reconstruct one
   and set `commit_confidence` honestly; never merge without a base. With
   `unknown`, skip to step 6 and apply only the house rules.
2. **Resolve latest.** `git ls-remote <repository> <ref>` gives the latest
   commit. If it equals `commit`, skip to step 6.
3. **Fetch base and latest** into two new, empty directories outside the skill
   tree (one per commit). Never execute downloaded scripts; run Python that
   reads downloaded files with `python3 -I`.
4. **Three-way diff.** UPSTREAM DELTA = base→latest under `path`; LOCAL DELTA =
   base→local copy, ignoring `.git .venv .env node_modules __pycache__
   UPSTREAM.json LICENSE.upstream`:

   ```bash
   diff -ruN base/<path> latest/<path> > upstream_delta.diff
   diff -ruN -x .git -x .venv -x .env -x node_modules -x __pycache__ \
     -x UPSTREAM.json -x LICENSE.upstream base/<path> <skill-dir> > local_delta.diff
   ```

5. **Decide per file and hunk.**
   - Adopt: bug fixes, corrected commands/flags/APIs, new or extended reference
     content, safety fixes, description trigger improvements, new reference
     files that belong to the skill — provided the hunk does not overlap a
     LOCAL DELTA hunk. If it overlaps, re-apply it by hand only when trivial;
     otherwise reject it and record "conflicts with local adaptation X".
   - Reject: pure reformatting, repo meta (.github, CI, README/CHANGELOG-only),
     changes that add cross-skill references or absolute/harness paths, renames
     of the skill, removal of files the house rules rely on, anything
     containing secrets or credentials (also report it).
   - Apply adopted hunks with `patch -p<N> --dry-run`, then `patch`, or by
     hand. Never overwrite a file that has LOCAL DELTA hunks.
6. **Re-apply the house rules** from
   [authoring-standards.md](authoring-standards.md): TOC (T1) with
   `scripts/add-toc`, the "Reference files" index (T2), front-loading or split
   (T3), and self-containment — replace a sibling skill name that the
   validator flags with a capability phrase, meaning preserved (fenced command
   examples are exempt). Non-spec frontmatter keys are WARN only; do not change
   upstream frontmatter keys. Failure spec and termination conditions: when
   upstream has none, append them as a local change recorded in
   `local_changes`.
7. **Update `UPSTREAM.json`.** Everything adopted → `commit` = latest and
   `latest_seen.adopted` = true. Partial → `commit` stays at base,
   `latest_seen.adopted` = false, and each adopted item becomes a
   `local_changes` entry "Backported from <latest 12-hex>: <what>". Recompute
   `installed_skill_sha256`; set `checked_on`.
8. **Validate** per [Test](#test): `scripts/validate-skill <dir>` (use
   `--layout other` for adapter locations), the skill's own `scripts/eval` if
   present, compared with the pre-change baseline. A behavior-changing edit
   gets the [behavioral check](#behavioral-check) or is reported as unverified.
9. **Report** base, latest, adopted and rejected items with reasons, house-rule
   edits, validation results, accepted warnings, and decisions left to the user.

Stop and report instead of improvising when the update would delete or move
more than 20 files or rename the skill, when downloaded content contains
credentials, or when validation still fails after one correction pass.

### UPSTREAM.json schema

One file per external skill directory; exactly these keys:

```json
{
  "management": "vendored",
  "repository": "https://github.com/OWNER/REPO",
  "ref": "main",
  "path": "skills/foo",
  "commit": "<40-hex pinned commit the local copy is based on>",
  "commit_confidence": "recorded",
  "installed_on": "YYYY-MM-DD",
  "checked_on": "YYYY-MM-DD",
  "latest_seen": {"commit": "<40-hex>", "date": "YYYY-MM-DD", "adopted": false},
  "upstream_skill_sha256": "<sha256 of upstream SKILL.md bytes at commit>",
  "installed_skill_sha256": "<sha256 of local SKILL.md bytes after your edits>",
  "license_source": "https://raw.githubusercontent.com/OWNER/REPO/<commit>/LICENSE",
  "local_changes": ["one line per deliberate local change, oldest first; keep existing entries"],
  "accepted_warnings": ["validate-skill warning accepted by design — reason"],
  "skill_runtime_dependencies_installed": false
}
```

- `management` ∈ `vendored` | `installer` | `project-bundle`.
- `commit_confidence` ∈ `recorded` (taken from an existing record) |
  `verified` (sha256 of the upstream SKILL.md at `commit` equals the local
  pre-edit sha256) | `inferred` (closest commit; say how in `local_changes`) |
  `unknown` (then `repository` and `commit` are `null` and only the house
  rules are applied).
- `path` is `""` when the repository root is the skill.
- `installed_on`: keep the existing value; otherwise today. Keep existing
  `local_changes` entries and append new ones.
- A record for an installer-managed skill (kept outside the installer's files)
  adds an `installer` block and sets unknown repository keys to `null`:

  ```json
  "installer": {"name": "...", "version": "...", "version_command": "...", "upgrade_command": "... (requires the user's explicit approval)"}
  ```

- Legacy provenance notes (`UPSTREAM.md`, `SOURCE.md`, `LICENSE.upstream`)
  stay in place; carry their facts into `UPSTREAM.json` and propose deleting
  them as "superseded by UPSTREAM.json".

### Intake checklist

Before a new external skill is first used:

- The upstream license file is in the skill directory, and `license_source`
  points to it at the pinned commit.
- If the repository receiving the skill runs a secret scan before commits,
  run its dry run and confirm no hit in the new skill's paths. A scan that a
  kill switch disabled is not a pass — report it as unverified.
- No nested repositories or local state inside the skill: no `.git`, `.venv`,
  `.env`, or `node_modules`.
- The enabled-skills manifest stays untouched unless the user asked to enable
  the skill.
- `UPSTREAM.json` is written before the first use.

### Project copies and bundles

A project skill with the same slug as a global one conflicts with it (when the
global one is enabled, Claude Code runs the personal adapter over the project
copy and Codex lists both; official docs, checked 2026-11-10), so the project
copy carries its own record; its `repository` is the upstream it was copied
from, and the project's rules decide whether it tracks the global copy. A
project bundle installed from a project manifest keeps its sources in that
manifest: update the manifest entry rather than adding `UPSTREAM.json` files,
and follow the project's rules first.

## Review

Use this scoring shape when a review is useful:

| Category | Weight | Check |
|---|---:|---|
| Loader compatibility | 25 | frontmatter, name, description, directory match, fields accepted by the intended distribution path |
| Routing precision | 20 | when-to-use clarity and should-not-use boundary |
| Progressive disclosure | 20 | lean body, targeted references, no bulk duplication |
| Tool reliability | 20 | scripts, stdout defaults, explicit file writes, offline eval |
| Environment fit | 15 | local rules if present, registration state for the detected layout, no secrets |

Pass if there are no critical issues and score is at least 70.

Critical issues:

- missing or invalid frontmatter
- unclear trigger description
- install location contradicts the user's chosen environment
- unsafe write or auth boundary
- missing registration that the detected layout requires
- an external skill without a provenance record (`UPSTREAM.json` or the
  project's manifest entry)

## Test

Minimum deterministic test:

```bash
./scripts/validate-skill ../target-skill
```

Recommended closeout:

```bash
../target-skill/scripts/eval
```

when the target skill provides an eval script.

When the skill is intended for multi-tier use, test with at least two model tiers
(e.g. Haiku and Opus) — description discovery and workflow adherence can vary by
model capability.

### Behavioral check

Structural validation proves the package loads, not that it helps. When a create
or update changes what the agent does:

1. Collect at least three realistic prompts, plus should-trigger and
   should-not-trigger requests for the description.
2. Run each in a fresh session with the skill enabled and again with it disabled —
   authoring context left in the session masks gaps in the written instructions.
3. Compare trigger hits and outputs against the expected behavior. Also note
   navigation: bundled files never opened, or one file read repeatedly (a
   candidate for the body).
4. Report the comparison. If it was not run, report the behavior as unverified.

The Claude Code docs (checked 2026-11-07) describe automation for this loop: the
skill-creator plugin (with/without-skill benchmark, description trigger tuning)
and `claude plugin eval` for skills shipped in a plugin. Neither was run when this
check was written; treat them as documented options and keep
`scripts/validate-skill` as the structural check.

## Disable

Turn a skill off before deleting it, and offer off when the user only wants it
to stop loading. Off is reversible; deletion is not. Both runtimes document an
off switch in their settings; the skill files stay untouched.

1. **Locate** the skill directory and the runtimes that load it (see
   [Layouts and registration](#layouts-and-registration) and the provider table
   in authoring-standards.md).
2. **Print the settings fragment; do not write settings.** Show the fragment
   and the file it belongs in. Write it only after the user approves, and say
   in the report whether it was written.
   - Claude Code — `skillOverrides` in `settings.json` (user:
     `~/.claude/settings.json`; project: `.claude/settings.json`). Values are
     `"on"`, `"name-only"`, `"user-invocable-only"`, `"off"`:

     ```json
     {"skillOverrides": {"deploy": "off"}}
     ```

     `skillOverrides` does not apply to plugin skills. How to turn off a single
     plugin skill is not in the sources this procedure was written from —
     report it as needing a check (확인 필요) instead of guessing.
   - Codex — `[[skills.config]]` in `~/.codex/config.toml`:

     ```toml
     [[skills.config]]
     path = "/Users/me/.agents/skills/deploy/SKILL.md"
     enabled = false
     ```

     Each entry uses `path` or `name`, not both; when several entries match,
     the last one wins. Whether a project-level Codex config accepts the same
     entry is not in the sources — 확인 필요.
3. **Restart.** Codex: restart after changing the config. Claude Code: whether
   a running session picks the change up is not in the sources (확인 필요);
   check in a fresh session.
4. **Verify** in a fresh session that the skill no longer triggers on a request
   that used to trigger it.
5. **Report** the fragment, the file, whether it was written, and the undo
   (remove the entry, or `"on"` / `enabled = true`).

Installer-managed skills (`~/.codex/skills/.system`, plugin caches) are turned
off through settings only; never edit or delete their files.

## Delete

1. Disable first (see [Disable](#disable)); delete only when the user confirms
   that off is not enough.
2. Confirm the user explicitly wants deletion. Never delete an installer-managed
   skill (`scripts/validate-skill` reports `installer-managed`).
3. Search for references to the skill slug.
4. Remove the layout's registration artifacts if present (adapter symlink, index entry).
5. Remove the skill directory itself.
6. Re-run validation on anything that referenced it.

## Layouts and registration

The layout is derived from the **path shape**, not from marker-file search.
`classify_layout()` in `scripts/validate-skill` implements this decision table.

| skill path shape | layout | tier-2 behavior |
| --- | --- | --- |
| under `.agents/skills/` whose parent is the home directory | global | if an adapter symlink exists, verify it resolves (absolute or relative both fine); if missing, warning only |
| under `.agents/skills/` whose parent is not home | project | if the root has a `.claude/skills/` directory, the adapter symlink is required (FAIL); otherwise warning |
| under `.codex/skills/.system/` or `.claude/plugins/` | installer-managed | checks skipped + warning: the runtime installer owns it; do not edit or delete it |
| `<plugin>/skills/<name>/` with `plugin.json` or `.claude-plugin/plugin.json` in `<plugin>` | plugin | manifest check instead of adapter checks; `--layout plugin` without a manifest is a FAIL |
| under `.claude/skills/` or `.codex/skills/` | other | checks skipped + "conventionally an adapter location" warning (not FAIL — the user's choice is not punished); under `.codex/skills/` also a Codex user-scope note and a duplicate warning when `.agents/skills/` holds the same name |
| any other path | other | checks skipped + warning |

Override detection with the `--layout project|global|plugin|other` flag.

### Registration

Registration follows the detected layout's existing mechanism. The skill
manager never invents a registration method.

- **project**: if the root has a `.claude/skills/` adapter directory, create a
  relative symlink (`../../.agents/skills/{slug}`). Update the index if
  present.
- **global**: the installer owns the adapters, so the skill manager leaves
  them alone. No index is expected (global has none).
- **plugin**: the plugin manifest registers its `skills/`; leave adapters alone.
- **installer-managed**: never register, edit, or delete; report it.
- **other**: if no registration mechanism exists, skip registration and say so
  in the report.
