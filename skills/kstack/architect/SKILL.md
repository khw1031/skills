---
name: architect
description: "Sketch types, signatures, and module structure before code, then stay in the loop while implementation fills in. Use for /architect, 'architect this', 'design this', or non-trivial work where jumping to code would lock in the wrong shape."
disable-model-invocation: true
license: MIT
compatibility: Claude Code and Codex. kstack port of pstack (cursor/plugins).
metadata:
  collection: kstack
  upstream: cursor/plugins/pstack
  port: khw1031/skills
---

# Architect

> kstack: pstack, made compatible with Claude Code and Codex. An unofficial port of cursor/plugins pstack (MIT, Lauren Tan).

Before you follow this skill, read the adapter for your harness once per session: [the Claude Code adapter](harness/claude-code.md) in Claude Code, [the Codex adapter](harness/codex.md) in Codex. They map the Cursor names in pstack skills.

Before writing code, trace every system the change touches, then sketch two different shapes for it (types, signatures, module boundaries) and pick the one where each piece of state has one owner, each task has one way to do it, and callers need to know least. Redesign instead of patching if workarounds repeat.

For a large or contested design, run the **arena** skill instead of sketching alone.
