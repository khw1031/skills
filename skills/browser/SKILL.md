---
name: browser
description: "Drive a real, signed-in browser through the `browser` CLI. Use for any task that needs a web page: open or operate a website, sign in, fill a form, click, take a screenshot, read data from a page, or test a web app (브라우저, 웹사이트, 로그인, 화면 확인, 스크린샷). Use this instead of ego-browser: `browser` wraps it and stays the same when the tool behind it changes."
---

# browser

Before the first use in a session, run both and follow them over anything remembered:

```bash
browser help run
browser help page
```

```bash
browser run my-task -e P=example/me <<'JS'
await page.goto("https://example.com/login");
await page.fill("#id", "me");
await page.fill({ label: "비밀번호" }, secret("P"));
out(await page.click({ button: "로그인" }));
out(await page.text(300));
JS
browser close my-task
```

`example/me` is a vaultd name; `vaultd secrets` lists them.

## Rules

- **Secrets go in by name only**, with `-e` and `secret("VAR")`. Never read, print, or
  paste a value. Try a saved password once; if the site refuses it, stop and report.
- **Profiles:** without `--profile` the session opens in the owner's shared profile. Do
  not sign out, switch accounts, or create accounts on shared sites there. Use only
  profiles that exist.
- **Dialogs:** when an action returns `{dialog: "..."}`, read the text, then accept or
  dismiss it.
- **The user's turn:** on `E_USER_CONTROL` or `E_USER_PROMPT`, stop and ask. Run
  `browser resume` only after the user says they are done.
- **Outward actions** (posting, sending, paying, deleting) need the user's approval even
  when the site is already signed in.
- Close the session when the task ends.

## When something is missing

If `browser` cannot do what the task needs, add it to the CLI with a check
(`~/rexy/tools/browser/README.md`). If that is out of scope, use ego-browser directly for
that step only, and say in the answer what was missing.

If `browser` is not found, run `~/rexy/tools/bin/browser`. If that fails too, report the
output of `tools doctor`.
