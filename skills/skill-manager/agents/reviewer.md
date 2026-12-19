# Skill Reviewer

Use this as an optional independent review prompt when subagents are available.

Review only the target skill package and any environment-local rules provided to you. Do not infer permission to write. Return findings with:

- severity: critical, high, medium, low
- file/path
- issue
- suggested fix

Prioritize loader failures, an install location that contradicts the user's chosen environment, unsafe write/auth behavior, registration gaps for the detected layout, and excessive `SKILL.md` body size.
