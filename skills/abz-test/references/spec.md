# Spec format

A spec sits in an empty working folder outside any repository. `spec.json` writes
to `out/`, any other name to `out-<name>/`, so `screen.json` and `final.json` can
share a folder. Do not put secrets or customer data in them.

```json
{
  "stage": "final",
  "after": "screen.json",
  "question": "Does naming the principle change the answers?",
  "options": {
    "A": {"label": "current rule", "direction": "now", "text": "You are a coding agent."},
    "B": {"label": "rule plus one line", "direction": "user", "text": "You are a coding agent. Prefer the simplest fix."}
  },
  "cases": [
    {"id": "retry", "input": "Add a retry to this function: ..."},
    {"id": "cause", "input": "Find the cause of this error: ..."}
  ],
  "runs": 5,
  "command": ["claude", "-p", "{input}", "--append-system-prompt-file", "{option_file}",
              "--no-session-persistence", "--strict-mcp-config", "--tools", ""],
  "metrics": [
    {"id": "chars", "source": "chars", "better": "lower", "primary": true, "min_change": 0.15},
    {"id": "correct", "source": "judge", "better": "higher", "guard": 0.5,
     "criterion": "0-10: names the real cause and gives steps that fix it"}
  ]
}
```

## Fields

| Field | Meaning |
| --- | --- |
| `stage` | `screen` (up to 26 options, `rank`) or `final` (up to 5, `report`). Default `final` |
| `after` | In a final, the screening spec. Its cases may not be used again. Leave out in a quick comparison |
| `options` | Named A to Z. `A` is required and is the baseline. `direction` says which route it came from. `text` is written to a file for that option |
| `cases` | Realistic inputs, 2 or more. One case only shows what happens on that case |
| `runs` | Runs per option and case. 1 or 2 when screening. In a final 5 is a reasonable start for model output, 10 or more for timing |
| `command` | An argument list, run without a shell in an empty folder. `{input}`, `{option}`, `{option_text}`, `{option_file}`, `{case}` are replaced |
| `timeout` | Seconds per run. Default 180 |
| `cwd` | Fixed folder to run in, when the command needs one. Runs share it, so they must not write there |

## Metrics

Exactly one has `"primary": true` with `min_change`: the relative change from A
worth acting on (0.15 is 15%). For a metric where A can be zero, use
`min_change_abs`.

At least one other has `guard`: how far it may get worse than A, as an absolute
number in the metric's own unit.

| `source` | Value |
| --- | --- |
| `chars`, `lines`, `seconds` | Measured from the output or the run |
| `number` | The last number in the output. For benchmark commands |
| `match` | 1 if `pattern` (regular expression) is in the output, else 0. `cases` limits it to some cases |
| `judge` | A score from `scores.json`, given blind against `criterion` |

Do not let the option's own text into the criterion: a judge told to reward
"simple" will reward the option that says "simple".

## Judging

`scripts/abz blind` writes shuffled `blind/<code>.md` files in the output folder, each with the
input and the output, and `key.json`, which the judge must not open.
`scores.json` maps every code to its scores: `{"r07": {"correct": 8}}`.

## How the verdict is made

For each option against A, the primary metric is compared within each case and the
differences are averaged over cases. A permutation test shuffles the labels inside
each case. `better` needs both the predeclared minimum change and p below 0.05
divided by the number of options compared. Fewer than 4 runs per case usually
cannot reach that.

Guards compare means and have no significance test, so a small loss close to the
limit may be noise in either direction. Name it in the answer.

## Why two stages

Choosing the best of many also chooses the luckiest, so the winner of a screening
looks better than it is. New cases in the final remove that. Spreading runs over
options that differ in kind finds better winners than repeating a few similar ones.

Sources: Hyperband and successive halving (arXiv 1502.07943, 1603.06560); planning
distinct directions before generating (arXiv 2605.30150); idea fixation in language
models (arXiv 2602.20408); keeping options with different strengths and combining
them (arXiv 2507.19457).
