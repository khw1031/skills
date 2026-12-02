---
name: principle-laziness-protocol
description: "Apply when refactoring, evaluating diff size, or tempted to add abstractions, layers, or signal threading. Bias toward deletion and the smallest change that solves the problem."
disable-model-invocation: true
license: MIT
compatibility: Claude Code and Codex. kstack port of pstack (cursor/plugins).
metadata:
  collection: kstack
  upstream: cursor/plugins/pstack
  port: khw1031/skills
---

# Laziness Protocol

> kstack: pstack, made compatible with Claude Code and Codex. An unofficial port of cursor/plugins pstack (MIT, Lauren Tan).

- **Consolidate decisions.** Do not repeat the same choice in several places. Put it behind one source of truth and pass the result as a simple flag.
- **Minimize the diff.** Make the smallest change that solves the problem. Fewer lines beat "elegant" boilerplate.
