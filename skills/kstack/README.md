# kstack

kstack is pstack, made compatible with Claude Code and Codex: an unofficial plain Agent Skills port of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (MIT).
Generated from `https://github.com/cursor/plugins` at `398a4386fc824cb5e5aa538b156fccc93c73857a` (pstack 0.15.50, 2026-12-01). Do not edit this folder by hand.

kstack installs as one skill. Its 58 pstack skills and 1 local skill written for kstack (`unslop-ko`, with its own LICENSE) live in `.skills/`, so they never collide with other skills of the same name.

- Claude Code: `/kstack <task>` runs poteto-mode. `/kstack <skill> <args>` runs one bundled skill. `/kstack help` asks poteto-help.
- Codex: the same with `$kstack`.
- `harness/claude-code.md` and `harness/codex.md` map pstack's Cursor names.

```bash
npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack -a claude-code -a codex
```

Regenerate with `node scripts/port-kstack.mjs`. Sources and the porting guide are in `kstack-src/` in the source repository.
