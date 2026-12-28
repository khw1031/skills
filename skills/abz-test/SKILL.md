---
name: abz-test
description: "Compares two to five ways of doing something by running them and measuring, then recommends one with its trade-offs. Use when the user asks which option is better and it can be run: prompt or rule wording, skills, implementations, models, tools, settings (/abz-test, A/B test, 실측 비교, 차이가 있을까, 어느 쪽이 나아, 재보고 정하자, 안 비교해줘). Not for matters of taste, questions a single test or document answers, or anything that acts on production or other people."
---

# abz-test

Settle "which is better?" with a measurement whose rules were fixed before the
results were seen.

- **A** is what exists now, or the plainest version.
- **B** is the best known improvement.
- **Z** drops a premise that A and B share. Include it when such a premise exists.

## When not to run

Say so and use the cheaper route instead:

- A document, a type check or one ordinary test answers it.
- It is a matter of taste. Show the options side by side and let the user pick.
- No case resembling real use can be run, or nobody can say what "better" means.
- Running an option would send, publish, pay, delete, or touch production.

## Workflow

1. **State the decision.** One sentence: what will be done differently depending
   on the result. If nothing would change, stop.
2. **Find strong options.** Look for how others solve it before writing B and Z.
   Change one thing per option; if options differ in several ways, say that the
   test compares packages and cannot tell which part mattered.
3. **Fix the rules before running.** Write the spec
   ([spec.md](references/spec.md), open it now): one primary metric, the smallest
   difference worth acting on, and at least one guard for what must not get worse.
   A size metric (length, lines, time) as primary needs a quality guard, because
   shorter is not better by itself.
4. **Check the cost.** `scripts/abz plan spec.json` prints the number of runs.
   Tell the user that number in one line. Up to 45 runs, go on; above that, ask.
5. **Run.** `scripts/abz run spec.json`. Try one run per cell first
   (`--runs 1`) and read an output, so that a broken command does not burn the rest.
6. **Judge quality blind.** When a metric has `"source": "judge"`, run
   `scripts/abz blind spec.json` and give a fresh agent only `blind/` and the
   criteria. It must not see the options or `key.json`. It writes `scores.json`.
   Without a separate agent, score from `blind/` yourself before opening the key,
   and report that the judge was not independent.
7. **Report.** `scripts/abz report spec.json`. Read at least one output per
   option before writing, and look for a loss that no metric covered.
8. **Confirm when it matters.** If the choice is costly to reverse, rerun A
   against the winner on cases that were not used before.

## Verdict rules

- The script's verdict stands. `no clear difference` means exactly that: do not
  argue from the medians. Recommend the simpler or existing option.
- A guard that got worse blocks the recommendation, however good the primary is.
- Never change the primary metric, threshold or guards after seeing results. If
  they were wrong, say so, write a new spec and run again with new cases.
- A finding noticed while reading is a hypothesis. Label it as noticed afterwards.

## Answer format

In the user's language, shortest form that keeps all five:

1. The recommendation, or that there is no clear difference.
2. One table: options, primary metric, guards.
3. What is gained and what is lost.
4. What was not tested, and the number of runs.
5. The question for the user, if the decision is theirs.

## Failure spec

| Signal | Action |
| --- | --- |
| `plan` or `run` exits 2 | The spec is invalid. Fix the named field; do not work around it. |
| `run` exits 1 | Some runs failed. Read the printed error, fix the cause, run again; finished runs are kept. Never report with one option missing runs. |
| `spec changed` | Rules changed after running. Use a new output folder and say why. |
| All outputs of an option are identical | The option may not have been applied. Check that its text reached the command. |
| Every option passes everything | The cases are too easy to tell them apart. Use harder ones or stop. |

These look like success and are not: picking the metric after reading outputs,
reporting only the metric that moved, calling five runs proof, a judge who knew
which option was which.

Finished when the answer above is given. Stop without a recommendation when the
runs cannot be made comparable, and say what is missing.
