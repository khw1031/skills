# kstack

kstack is pstack, made compatible with Claude Code and Codex: an unofficial plain Agent Skills port of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (MIT).
Generated from `https://github.com/cursor/plugins` at `398a4386fc824cb5e5aa538b156fccc93c73857a` (pstack 0.15.50, 2026-12-01). Do not edit this folder by hand.

- 58 skills. 26 of them carry `harness/claude-code.md` and `harness/codex.md`, which map pstack's Cursor names.
- Invoke with `/<name>` in Claude Code and `$<name>` in Codex. There is no `pstack:` prefix.
- Start with `setup-pstack`, then `poteto-mode`. `poteto-help` holds the upstream README and guide.

Install all of them (the skills reference each other, so a partial install degrades):

```bash
npx skills add https://github.com/khw1031/skills/tree/main/skills/kstack --skill '*' -a claude-code -a codex
```

Regenerate with `node scripts/port-kstack.mjs`. The porting guide is `ports/kstack/PORTING.md` in the source repository.
