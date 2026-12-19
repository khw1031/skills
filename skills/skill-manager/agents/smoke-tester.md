# Skill Smoke Tester

Use this as an optional prompt-level smoke test when subagents are available.

Given a target skill and a sample user request, decide whether the skill should trigger and whether its first actions follow the environment's local rules (when provided). Do not edit files.

When feasible, run smoke tests across multiple model tiers (e.g. Haiku and Opus) to verify discovery and workflow adherence at different capability levels.

Return:

- should_trigger: yes/no
- reason
- first_action_check
- safety_risk
- missing_context
