# Skill Authoring Standards

## TOC

- [Progressive disclosure](#progressive-disclosure)
  - [General principle](#general-principle)
  - [Applying it to skill structure](#applying-it-to-skill-structure)
  - [body/reference allocation decision rules](#bodyreference-allocation-decision-rules)
- [Failure spec and termination conditions](#failure-spec-and-termination-conditions)
- [Write skills self-contained](#write-skills-self-contained-no-cross-skill-or-internal-path-references)
- [Skill package contract](#skill-package-contract)
- [Reference files: one hop deep, TOC over 100 lines](#reference-files-one-hop-deep-toc-over-100-lines)
- [Runtime lifecycle constraints](#runtime-lifecycle-constraints)
- [Provider facts](#provider-facts)
- [Frontmatter rules](#frontmatter-rules)
- [Content and script rules](#content-and-script-rules)
- [Trigger caution for destructive / externally-visible skills](#trigger-caution-for-destructive--externally-visible-skills)
- [Validation closeout](#validation-closeout)
- [Provenance](#provenance-2026-08-27)

## Progressive disclosure

### General principle

Do not hand over everything at once — reveal information **at the moment a
decision needs it, and only as much as it needs**. The reader's processing
capacity (a human's attention, an agent's context window) is finite: pay for
everything up front and the signal at decision time drowns in noise. Every
piece of information has a moment of consumption; anything loaded earlier
costs context without producing effect. So layer it: the outer layer carries
just enough to decide whether to read further, the inner layer carries
everything the actual work needs. One line — **match the moment of payment to
the moment of consumption.**

### Applying it to skill structure

Provider docs and the Agent Skills open standard converge on a 3-tier mapping.
Each tier answers exactly one question:

| Tier | Loaded | Question it answers | Budget |
| --- | --- | --- | --- |
| `name` + `description` (signboard) | always (every skill, in the system prompt) | "when should I be loaded" | ~100 tokens |
| `SKILL.md` body (main text) | in full, on activation | "what do I do now, in what order" | ~150-line target, 500-line ceiling (<5000 tokens) |
| `references/`, `scripts/`, `assets/`, `agents/` (warehouse) | only at the step that needs it | "how exactly do I do this step" | one hop; TOC over 100 lines |

A typical `SKILL.md` skeleton — every section is in the body for the same
reason: it is needed on every run:

```text
---
name / description        # signboard: load-decision signal only
---
# Title
## When to use            # triggers + capability-based NOT-for boundary
## Boundary               # safety limits, default rules
## Workflow               # step list — one step = one-line instruction (+ reference link for detail)
## Checklist / gates      # verifiable one-liners (when applicable)
## Failure spec & termination  # failure signals, stop conditions — always body (see below)
## Commands               # when scripts exist
```

Allocation at work — four representative cases:

- **Per-operation procedures** (create in 9 steps, modify in 10, …): one run
  uses one operation → move them to a single reference file; the body's
  workflow keeps the step name plus a link.
- **An 8-line closeout checklist**: needed at the end of every run → stays in
  the body. Keep each item a verifiable one-liner — the moment rationale or
  mechanism prose starts accreting, move that prose (only) to a reference.
- **A 40-line external format/spec table**: consumed at one step only →
  reference. Put the **opening moment** in the link sentence ("open
  [X](references/x.md) when starting the transform step") — a bare link
  carries no load-timing signal, so the agent either reads everything too
  early or never reads to the end.
- **Failure signals and stop conditions** (the counterexample — tempting to
  move down, but never do): failure can occur at any step, and at that moment
  the reference may not be open yet → the failure spec and termination
  conditions stay in the body. Only the recovery detail for an individual
  failure may go to a reference.

### body/reference allocation decision rules

Judge each unit of content (section, rule, table) in this order; stop at the
first question that decides it:

1. **Load timing** — is it needed in **every** task the skill activates for?
   Yes → body candidate. No (only for a specific operation or branch) →
   reference. File splitting follows the same criterion: content read together
   in the same task lives in one file.
2. **Action vs rationale** — does it change the agent's next action, or does
   it justify the instruction (history, origin, sources)? Instruction → body
   candidate. Rationale/origin/provenance → reference.
3. **Determinism** — is the rule mechanically checkable? → send it to
   `scripts/` and keep one line plus the script name in the docs.
4. **Size trigger** — even a body candidate that passed 1 and 2: when a
   section exceeds 10 lines, keep only the checkable one-liner (what/when) in
   the body and move the detail (how/why/tables/examples) to a reference.

**Litmus (borderline cases)**: if this line were deleted, would an agent that
has not opened the reference get the next action wrong? Wrong → body;
otherwise → reference.

**What stays in the body**: triggers and boundary, workflow control flow
(steps, order, stop conditions), one-line gate checklist items, the failure
spec and termination conditions, reference links.

**What moves to references**: rule rationale and origin stories,
per-operation procedures, spec tables and decision tables, long examples,
provenance. No duplication — when the same content exists in both body and
reference, single-source it: the one-line instruction in the body, the detail
in the reference.

## Failure spec and termination conditions

Alongside the success path, write a failure spec (false-success /
out-of-scope / insufficient-evidence signals plus the action for each) and
observable termination conditions (success / abstain / escalate). LLMs default
to no abstention output — the wrong-answer space exists only if it is written
into the skill's context explicitly. A skill with only a success path is
incomplete.

## Write skills self-contained (no cross-skill or internal-path references)

When creating or fixing a skill, it must be able to **work on its own**.

- **Do not reference other skills.** The body and description must not name a
  sibling skill or route to one ("→ use skill `X`", "same rule as `X`", "see
  `X`'s SKILL.md"). State NOT-for boundaries **by capability** (e.g. "not a
  tool for capturing ideas") — never by routing to a named sibling.
- **Do not depend on paths outside the skill.** Required behavior must not
  depend on reading documents or paths outside the skill directory —
  **rewrite** the needed rules and logic directly into `SKILL.md` or
  `references/`. The only exceptions are (a) optional provenance the skill
  works without, and (b) the skill's explicit operating targets declared in
  frontmatter `metadata.operating-targets`.
- **Shared contracts are written on both sides.** When two skills share logic
  or a data contract, do not point at each other — each restates the contract
  internally. The duplication buys independence: the skill keeps working when
  a sibling is renamed or removed.

The lint detects backticked, parenthesized, arrow-routed, linked, and (for
hyphenated slugs) bare mentions; fenced code is exempt, so command examples
stay legal. The precise enforcement rules are owned by the
`scripts/validate-skill` code.

## Skill package contract

Minimal package: `{skill-slug}/SKILL.md`. Recommended: `SKILL.md` +
`references/` + `scripts/` + `agents/` (+ `assets/`). Do not add README,
changelog, install guide, or broad narrative docs unless the user explicitly
asks. Put runtime guidance in `SKILL.md`; put heavy details in `references/`;
put deterministic checks in `scripts/`.

## Reference files: one hop deep, TOC over 100 lines

- Files referenced from `SKILL.md` (`references/`, `scripts/`, `agents/`) must
  stay within one hop — when a reference points to yet another reference, the
  runtime handles it with partial reads (`head -100`) and information is lost.
- A reference file over 100 lines carries a table of contents at the top: a
  heading (`Contents`, `TOC`, `목차`, `차례`) followed by list items — plain
  section names or `[name](#anchor)` links whose anchors match the file's
  headings — or at least three anchor items without a heading. A heading with
  no items, or anchors that match no heading, does not count —
  `scripts/validate-skill` checks the content, not the title. For a
  skill whose `metadata.operating-targets` names a Codex or shared location
  (`.codex/…`, `.agents/…`), one `Search terms: a, b, c` line in the first 60
  lines also counts, because Codex's own authoring guide accepts search terms
  in place of a contents section.
- Relative links in `SKILL.md` must resolve from the skill directory
  (`scripts/validate-skill` checks that targets exist).
- `scripts/validate-skill` reports the structure checks as WARN:
  - **T1** — a reference over 100 lines without a TOC in its first 60 lines.
  - **T2a** — a reference reachable only through another reference.
  - **T2b** — an orphan: a reference nothing links to.
  - **T3** — a `SKILL.md` body over 15,000 chars (an estimate of ~4–5k
    tokens, not a measured count). A body over 500 lines is already a FAIL.

  `--strict-structure` turns T1/T2 into FAIL; it becomes the default once the
  house-authored skills are clean. The script code owns the exact detection
  rules and exclusions.

**Adding a TOC (T1).** Never hand-write it: run `scripts/add-toc FILE` to
preview and `scripts/add-toc FILE --write` to insert. The shape is fixed:

```markdown
## Contents

- [H2 text](#anchor)
  - [H3 text](#anchor)

```

It goes after the frontmatter (if any) and after the first H1 line and its
blank line, or at the top when there is no H1. Use `--heading 목차` when the
file's first heading is Korean. Only files over 100 lines without an existing
TOC get one; headings and anchors are never changed and no other text is
touched.

**Reference index (T2).** Every reference file is linked directly from
`SKILL.md` with its reading moment. Extend an existing reference list;
otherwise append this as the last section of `SKILL.md`:

```markdown
## Reference files

Read each file only at the step that needs it.

- [references/x.md](references/x.md) — <what it holds>; read when <condition>.
```

With more than 12 files use a table: `| File | Holds | Read when |`. Link an
orphan (T2b) when it clearly belongs to the skill; otherwise leave it unlinked
and propose its deletion with a reason (old version, duplicate, asset). Move a
file only within the skill and only while updating every link to it. Keep
`SKILL.md` ≤500 lines after the additions.

**Long bodies (T3).** The compaction limit in
[Runtime lifecycle constraints](#runtime-lifecycle-constraints) is why the
control flow must come first.

- Body over 500 lines: split. Keep in `SKILL.md`, in this order:
  frontmatter, title, when-to-use/boundary, workflow/control flow,
  gates/checklist, failure spec + termination, reference index. Move each
  remaining H2 section verbatim into `references/<kebab-of-h2>.md` whose first
  line is `# <section title>`, followed by the original content with heading
  levels unchanged. Replace the moved section with one line:
  `See [references/<file>](references/<file>) — read when <condition>.` Add a
  TOC to moved files over 100 lines, and `diff` the concatenated moved
  sections against the original to prove nothing was reworded.
- Body ≤500 lines but over 15,000 chars: no split. Move whole sections so the
  boundary, gates, and failure spec/termination appear within the first ~150
  lines, without rewording. For an external skill, record the remaining T3
  WARN under `accepted_warnings` in `UPSTREAM.json`.

## Runtime lifecycle constraints

Measured against the Claude Code skills docs (checked 2026-11-07). Other
runtimes may differ; the authoring consequences are safe everywhere.

- A loaded body stays in the conversation and is not re-read on later turns →
  write rules that apply through the whole task as standing instructions
  ("run the tests after every edit"), not one-time steps.
- After context compaction only the first 5,000 tokens of each invoked skill
  are re-attached (25,000 tokens across skills) → the <5000-token body budget
  is load-bearing; a body that cannot meet it puts gates and the failure spec
  before long procedures.
- A rule that must hold on every occurrence cannot rely on prose alone →
  enforce it deterministically (a hook or a script gate).
- Every installed skill's `name` + `description` occupies context on every
  turn, and when the listing overflows its budget (about 1% of the context
  window) the least-used skills lose their descriptions → before creating a
  skill, confirm no existing one covers the behavior; retire unused ones.

## Provider facts

확인 날짜: 2026-12-09

Re-check this table against the provider docs when the date above is more than
60 days old; `scripts/validate-skill` warns once it is. The listing numbers
below are also constants in `scripts/validate-skill`; change both together.

| | Claude Code | Codex |
| --- | --- | --- |
| Listing budget | names always listed; descriptions within about 1% of the context window, least-used dropped first | about 2% of the context window; 8,000 chars when the window is unknown; `skills.max_context_tokens` ≤ 10,000 |
| One skill's entry | `description` + `when_to_use` cut at 1,536 chars | shortened when the budget overflows (no per-skill number documented) |
| After compaction | first 5,000 tokens per invoked skill, 25,000 in total | not documented |
| Manual-only invocation | `disable-model-invocation: true` (description leaves the context); `user-invocable: false` hides it from the user instead | `agents/openai.yaml` → `policy.allow_implicit_invocation: false` (not injected by default; `$skill` still invokes it) |
| Turning a skill off | `skillOverrides` in `settings.json`: `"on"`, `"name-only"`, `"user-invocable-only"`, `"off"`; not for plugin skills | `[[skills.config]]` in `config.toml` with `path` or `name` and `enabled = false`; last match wins; restart |
| Where skills load from | `~/.claude/skills`, project `.claude/skills` (and nested `.claude/skills`), plugin `skills/`, `~/.claude/skills/synced/` (v2.1.273+) | `.agents/skills` from the working directory up to the repo root, `$HOME/.agents/skills`, `/etc/codex/skills`, built-in system skills |
| Installer-managed | plugin cache under `~/.claude/plugins/` | `~/.codex/skills/.system/`; whether user skills in `~/.codex/skills/` load is unconfirmed (확인 필요) |
| Plugin skills | `<plugin>/skills/<name>/SKILL.md`, manifest `.claude-plugin/plugin.json` | `skills/<name>/SKILL.md` beside `plugin.json` |
| Same name in two places | not documented here | both are listed; not merged |
| Body syntax only it expands | `` !`cmd` `` injection, `$ARGUMENTS`, `${CLAUDE_SKILL_DIR}` (not in claude.ai or the API either) | none documented; the text stays literal |

Sources: Claude Code skills docs, the Agent Skills overview and specification,
the Codex skills docs and built-in skill-creator, and observations with Codex
0.174.0, all as of the date above.

## Frontmatter rules

- Required `name`, required `description`, valid YAML. The open standard's
  optional fields: `license`, `compatibility` (≤500 chars, **only when the
  skill has real environment requirements** — most skills do not need it),
  `metadata` (string→string map, the official home for extensions beyond the
  spec), `allowed-tools` (experimental).
- `metadata.operating-targets` is this skill manager's house extension: the
  repository path prefixes a skill intentionally operates on
  (comma-separated). It is the exception channel for the portability lint in
  `scripts/validate-skill`. The old top-level `repo-operating-targets` is
  accepted as legacy with a warning.
- Fields outside the open standard (`argument-hint`,
  `disable-model-invocation`, `user-invocable`, `when_to_use`, `paths`,
  `context`, …) are runtime extensions. Claude Code accepts its own and
  silently ignores keys it does not know; claude.ai uploads and the Skills API
  accept only the six spec fields and reject anything else with a hard error
  (checked 2026-11-07). Use an extension only when the skill's distribution
  path supports it, and keep custom data under `metadata`.
  `scripts/validate-skill` warns on non-spec keys.
- `allowed-tools` pre-approves tools without a permission prompt. Grant the
  narrowest patterns the workflow needs (e.g. `Bash(git status *)`) and check
  the field when reviewing a repository skill: in Claude Code a checked-in
  project skill's grant applies even in a folder the user never marked as
  trusted (checked 2026-11-07).
- `name`: lowercase kebab-case, ≤64 chars, matches the directory name. Watch
  the Claude runtime's reserved words — do not put "anthropic"/"claude" in
  `name` (Claude-specific, not part of the open standard). Enforced by
  `scripts/validate-skill`.
- `description`: says when to load, written in third person ("Creates X",
  "Validates Y") — descriptions are inserted verbatim into the system prompt,
  and mixed viewpoints degrade discovery precision. The spec ceiling is 1024
  chars; house policy is **1024 bytes UTF-8 hard** (the stricter of the two —
  a prompt-budget policy, not a claim about runtime behavior). Hangul costs
  about 3 bytes per character, so Korean text can overflow near ~340
  characters. A folded `>` block hides its own length, so always measure with
  `scripts/validate-skill`. When over budget, cut restated *what it is* prose
  and duplicated trigger phrasings first; keep the load signal (concrete
  triggers + capability-based NOT-for boundaries).
- Front-load the `description`: both runtimes shorten descriptions when the
  listing overflows (see [Provider facts](#provider-facts)), so the first
  sentence carries the core use and the words users actually type, and a
  "Use when …" trigger clause follows. Do not open with "This skill …". Add a
  NOT-for boundary only when a real neighbor would be misrouted.
  `scripts/validate-skill` warns on a "This skill" opener, a description with
  no trigger clause, an entry over Claude's 1,536 chars, and an install folder
  whose listing exceeds Codex's 8,000-char default.
- Do not store secrets, browser cookies, tokens, or private API keys in a
  skill.

## Content and script rules

Checks to apply while authoring and reviewing — not prose to copy into the
target skill.

- One default per decision, plus one escape hatch for the known exception —
  not a menu of equivalent options.
- One term per concept across `SKILL.md`, references, and scripts.
- No time-conditional instructions ("before <date> use X"). Keep the current
  method in the body; move superseded methods to a collapsed "old patterns"
  section. Dated provenance is fine.
- When output style matters, give concrete input/output pairs instead of
  describing the style.
- State script intent: run it ("run `scripts/x` to …" — only its output enters
  context) or read it as reference. Prefer running.
- Scripts handle expected error conditions themselves; their error messages
  name what failed and the valid values; every constant carries a one-line
  justification.
- Batch, destructive, or complex-rule operations follow plan → validate →
  execute → verify: write the plan to a file and check it with a script before
  applying it.
- List required packages and commands; do not assume they are installed.
  Network and install permissions differ by runtime.
- Name MCP tools server-qualified (`ServerName:tool_name`, or the runtime's
  equivalent prefix form) so the tool resolves when several servers are
  loaded.
- Paths use forward slashes.
- Claude Code-only body syntax — `` !`cmd` `` injection, `$ARGUMENTS`,
  `${CLAUDE_SKILL_DIR}` — is expanded by Claude Code only; claude.ai, the API,
  and Codex show it as literal text, and a failing `!` injection aborts the
  whole invocation. Keep it out of skills meant for Codex or a shared
  `.agents/skills` folder; `scripts/validate-skill` warns when such a skill uses
  it.

## Trigger caution for destructive / externally-visible skills

Destructive or externally-visible skills (file deletion, external API calls,
message sending, …) must not rely on description-based auto-triggering alone —
at minimum, name the destructive behavior in the description so the user can
recognize it in advance. Where the runtime supports it, set
`disable-model-invocation: true` so only the user can invoke the skill: Claude
Code (checked 2026-11-07; the description then also leaves the context) and
the Pi coding agent (checked 2026-08-27) both do. It is a runtime extension,
not an open-standard field — see the portability rule in Frontmatter rules.
This policy is an authoring-time caution, not a Review Gate.

## Validation closeout

A complete skill change should report:

- the skill path and the detected (or user-specified) layout
- registration state: what was registered (index, symlink, …) or "no
  registration mechanism in this environment — skipped"
- validation command and result
- remaining risk or follow-up proposal

## Provenance (2026-08-27)

The original raw-source captures (2026-06-05) are no longer on disk; the
2026-08-27 re-survey used the URLs below as primary evidence. Core structure
(3-tier progressive disclosure, 500-line/~5000-token budget, package shape,
the `.agents/skills/` convention independently converged on by OpenAI Codex)
confirmed unchanged from the 2026-06-05 baseline. The self-containment,
failure-spec, and termination-condition mandates are **local hardening** with
no counterpart in any surveyed provider doc.

The 2026-11-07 re-survey read the full best-practices text, the Claude Code
skills doc, and the spec: structure and budgets unchanged. It added the
frontmatter portability and `allowed-tools` rules, the runtime lifecycle
constraints, the behavioral check in lifecycle Test, and the content and
script rules, and corrected the earlier claim that `disable-model-invocation`
is Pi-only. The best-practices page still says no built-in eval runner exists;
the Claude Code docs now describe one (lifecycle Test).

2026-11-07: the one-hop/TOC lint landed in `scripts/validate-skill` (T1, T2a,
T2b, T3 as WARN; `--strict-structure` for FAIL), with `scripts/add-toc` for
inserting TOCs; it replaces the earlier documentation-only stage.

- [Claude Code — Extend Claude with skills](https://code.claude.com/docs/en/skills)
- [Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)
- [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)
- [Agent Skills open standard specification](https://agentskills.io/specification)
- [OpenAI — Using skills to accelerate OSS maintenance](https://developers.openai.com/blog/skills-agents-sdk)
- [Pi coding agent skills docs](https://pi.dev/docs/latest/skills)
