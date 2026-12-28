---
name: abz-test
description: "Finds the best way to reach a goal by turning a vague wish into a measurable goal, laying out many different options (A to Z), running them, and recommending one with its trade-offs. Use when the user asks for the best way or which option is better and the options can be run: prompt or rule wording, skills, implementations, models, tools, settings (/abz-test, A/B test, 최선의 방법 찾아줘, 실측 비교, 차이가 있을까, 어느 쪽이 나아, 재보고 정하자, 안 비교해줘). Not for matters of taste, questions a single test or document answers, or anything that acts on production or other people."
---

# abz-test

From A to Z: make the goal clear, spread out options that differ in kind, narrow
them by running them, and confirm the winner on cases nobody has seen. The rules
are fixed before the results.

## When not to run

Say so and use the cheaper route instead:

- A document, a type check or one ordinary test answers it.
- It is a matter of taste. Show the options side by side and let the user pick.
- No case resembling real use can be run.
- Running an option would send, publish, pay, delete, or touch production.

## Workflow

### 1. Goal

Write three lines before any option:

- **Goal**: what should be different afterwards, for whom.
- **Measured by**: what shows it, and the smallest change worth acting on.
- **Must not get worse**: what a winner may not damage.

A request often names a means ("add rule X", "make it shorter"). Find the goal
behind it from the conversation and the files. If the goal is clear, state the
three lines and go on. If two readings would pick different winners, ask one
question with your best reading as the default, and wait. If nothing would be
done differently whatever the result, stop.

### 2. Options

Collect them from these sources, in this order:

1. **A**: what exists now, or the plainest version. Always present.
2. **The user's proposal**, as the user meant it, when there is one. Give it its
   strongest form and do not weaken it to make another option win.
3. **Without it**: the same goal with the proposal left out or reversed. When A
   already is that, it counts.
4. **Other routes**: name about five directions that differ in kind first, then
   make options inside each direction separately. Directions that often help: how
   others solve it (look it up), take something away, enforce it in a program
   instead of words, move it to another moment or place, change who does it.

Options that only reword each other are one option. Strike out without running
those that cannot meet the third goal line, and keep the reason for the report.

Then choose the size:

| | When | Options |
| --- | --- | --- |
| **Quick** | Yes or no about one proposal, cheap to reverse | 2 to 5, straight to the final |
| **Full** | "The best way", or costly to reverse | 8 to 26, screening then final |

Tell the user the three goal lines, the options in one line each, and the total
number of runs. Above 120 runs in total, ask first.

### 3. Rules

Write the spec ([spec.md](references/spec.md), open it now) from the goal lines:
one primary metric with its smallest useful change, and at least one guard. The
metric follows the goal, not the proposal: a proposal to shorten answers is judged
by whether the reader is served, with length beside it.

### 4. Screening (full only)

`scripts/abz run screen.json`, one or two runs per case, then `scripts/abz rank`.
Take the best three from different directions, plus A and the user's proposal
even if it ranked low: it is owed a real answer. Read an output of anything
dropped for a guard, because few runs are noisy. Draw no conclusion here.

### 5. Final

Use **new cases** and about five runs per case. Try `--runs 1` first and read an
output. Then run it all and use `scripts/abz report`.

### 6. Blind judging

When a metric has `"source": "judge"`, run `scripts/abz blind` in that stage and
give a fresh agent only `out/blind/` and the criteria. It must not see the
options, `key.json`, or which one the user proposed. It writes `out/scores.json`.
Without a separate agent, score before opening the key and say that the judge was
not independent.

### 7. Combine (optional)

If two finalists win on different things, make one option from both and compare
it with A and the better parent on new cases. Once.

## Verdict rules

- The script's verdict stands. `no clear difference` means exactly that: do not
  argue from the medians. Recommend what exists or the simpler option.
- A guard that got worse blocks the recommendation, however good the primary is.
- Never change the goal, metric, threshold or guards after seeing results. If
  they were wrong, say so, write a new spec and run again with new cases.
- Say plainly when the user's proposal lost, and what it did well.
- A finding noticed while reading is a hypothesis. Label it as noticed afterwards.

## Answer format

In the user's language, shortest form that keeps all of these:

1. The recommendation, or that there is no clear difference, against the goal.
2. One table of the finalists: primary metric and guards.
3. How the user's proposal did, what is gained and what is lost.
4. The directions tried and dropped, one line.
5. What was not tested, and the number of runs.
6. The question for the user, if the decision is theirs.

## Failure spec

| Signal | Action |
| --- | --- |
| `plan` or `run` exits 2 | The spec is invalid. Fix the named field; do not work around it. |
| `run` exits 1 | Some runs failed. Read the printed error, fix the cause, run again; finished runs are kept. Never report with one option missing runs. |
| `spec changed` | Rules changed after running. Use a new folder and say why. |
| All outputs of an option are identical | The option may not have been applied. Check that its text reached the command. |
| Every option passes everything | The cases are too easy to tell them apart. Use harder ones or stop. |
| Every option came from one direction | The search was not wide. Go back to step 2. |

These look like success and are not: picking the metric after reading outputs,
reporting only the metric that moved, calling screening or five runs proof, many
options that say the same thing, a judge who knew which option was which.

Finished when the answer above is given. Stop without a recommendation when the
runs cannot be made comparable, and say what is missing.
