---
name: skill-manager
description: >
  Creates, updates, reviews, tests, and deletes agent skills in whichever
  location the user chooses (global or per-project). Use when the user asks to
  write or improve SKILL.md, create a reusable skill, validate skill structure
  or frontmatter, run a skill eval, or restructure a skill package.
metadata:
  operating-targets: .agents/skills, .claude/skills, .codex/skills
---

# Skill Manager

## When to use

- "create a skill", "fix this skill", "write a SKILL.md", "skill review",
  "validate the skill structure", "test this skill", "run the skill eval",
  "delete this skill"
- creating a reusable workflow skill, restructuring an existing skill package,
  consolidating a skill's references, or deleting a skill
- validating a skill's frontmatter, references, scripts, or registration state
- updating a skill copied from an upstream repository, or adding one

## Boundary

- **The user chooses the install location.** This skill never forces a
  specific install path or harness.
- Default rules — ask only when signals conflict:
  - update / review / test / delete: the target skill's current location is
    the answer. Do not ask for a location.
  - create: if the current working context has a project skills directory
    (`.agents/skills/` or similar), propose a project install; otherwise
    propose global (`~/.agents/skills/` or similar).
  - The user's explicit choice and the target environment's rule documents
    (`AGENTS.md` etc., if present) always override the defaults.
- Propose first when a change affects route behavior, a safety boundary, or
  shared instruction artifacts.
- Do not store secrets, browser cookies, tokens, or private API keys in a
  skill.

## Layout detection

The layout (global/project/other) is derived from the **path shape**, not from
marker files. The decision table with each detected layout's tier-2 checks and
registration rules is in [lifecycle.md](references/lifecycle.md) under Layouts
and registration. Override detection with `--layout`.

## Workflow

1. **Pick the operation** — create (`create-cli` for a skill that wraps one
   CLI tool), update, review, test, disable, or delete — and the target
   location per the Boundary defaults. Ask only when ambiguous. For an update,
   read the target skill in full before editing.
2. **Get the procedure** — run `scripts/skill prompt <operation>` from this
   skill directory and follow its output (`update-external` for a target with
   `UPSTREAM.json`). The output wins over anything remembered; re-run it after
   the conversation is compacted.
3. **Check the end line** — the output ends with
   `[skill] end of prompt <operation>`. If that line is missing, the output was
   cut; run it again. Exit 2 prints the usage: the operation is not one of
   those listed — pick one of them instead of inventing a procedure.
4. **Author** — authoring rules (body vs references, failure spec, frontmatter)
   are in [authoring-standards.md](references/authoring-standards.md);
   `scripts/skill guide <heading>` prints one section.
5. **Validate and report** — run `scripts/validate-skill` on the target, and
   the behavioral check when the change alters what the agent does; then
   report changed files, validation results, and registration state.

## Review Gates

Hard blockers before declaring a skill complete:

- Valid YAML frontmatter with `name` (kebab-case, ≤64 chars, = dirname, no
  `anthropic`/`claude`) and `description` (third person, says when to load;
  the first sentence carries the core use and the words users type).
- `description` ≤ **1024 bytes UTF-8** — a house-policy hard limit; measure
  with `scripts/validate-skill`. Over-budget triage:
  [authoring-standards.md](references/authoring-standards.md).
- `SKILL.md` ≤ 500 lines; details go to references.
- Portability: no dependency on paths outside the skill directory; declare
  intentional targets in `metadata.operating-targets`, and keep other
  harness-path mentions conditional.
- Self-containment: do not reference other skills by name; state boundaries by
  capability. Enforced by `scripts/validate-skill`.
- Failure spec + termination conditions required. Details:
  [authoring-standards.md](references/authoring-standards.md).
- An update leaves no contradiction behind: fix at the source, synchronize
  every coupled surface, and make the eval assert the new invariant.
- External skill: `UPSTREAM.json` present and current (three-way diff
  recorded); installer-managed files left untouched.
- CLI wrapper skill (`metadata.skill-stub`): `SKILL.md` ≤ 4 KB, points at the
  tool's own guide, and carries the four failure guards.
- Registration: confirm the registration state the detected layout requires
  (decision table: [lifecycle.md](references/lifecycle.md)).
- CLI changes update `SKILL.md`, references, and eval together. CLI output
  defaults to stdout; file writes require explicit options.

## Commands

Run from this skill directory:

```bash
./scripts/skill prompt create                      # procedure for one operation
./scripts/validate-skill ../skill-manager
./scripts/validate-skill --layout other /path/to/any-skill
./scripts/validate-skill --strict-structure <dir>   # T1/T2 as FAIL
./scripts/add-toc references/x.md --write          # preview without --write
./scripts/eval                                     # --sweep also validates sibling skills
```

## Optional Independent Checks

When the environment supports subagents, use [reviewer.md](agents/reviewer.md)
for an independent quality pass and [smoke-tester.md](agents/smoke-tester.md)
for prompt-level smoke tests. These checks are advisory; the main agent keeps
final write-safety and routing responsibility.
