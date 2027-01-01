# progress: How far along work is, as bars: measured goals (start, previous, newest build), or jobs in effort points

One spec draws goals or jobs, never both; draw two figures for both.

Goals, each with a line at its right end, where the goal is:

- `goals`: a list in the order to show, each
  - `name`: a few words. `goal`: the number to reach. `unit`: `"fps"`, `"ms"`, `"%"`; leave it out when the name says it.
  - `start`, `previous`, `newest`: the measured number on each build. Leave one out when it wasn't timed:
    its row says "not timed". When no goal has `previous`, only two bars are drawn.
  - `lower: true`: a lower number is better (a time, a cost, memory). The bar is then goal/value, so longer is still better.
  - `noise`: how far two runs of one build differ. The newest bar turns red when it is worse than the
    start or the previous build by more than this (default 0). A goal that is met is never red.
  - `predicted`: what you expect of the next build, a number or `[lowest, highest]` (the smaller number first). Drawn last, dashed and
    nearly empty, so that nobody takes it for a measurement.
- `builds`: names for the legend, optional: `{"start": "before the rebuild", "newest": "2 Jan"}`. Keep them to three words.

Jobs, each bar as long as its `total`:

- `now`, `waiting`, `next`: lists for "Being worked on now", "Waiting on you", and "Next", each job
  - `name`. `done` and `total`: effort points. `left`: what's left, about ten words.
  - `was`: points done last time; the gain since then is drawn lighter. Leave it out for a new job.
  - `predicted`: points you expect to be done next time, at least `done`; the step there is drawn dashed.

The summary gives every goal's numbers, its share of the way, and WORSE where one is, or the jobs' points added up.

```json
{"v": 1, "kind": "progress", "goals": [
  {"name": "Slowest 1% of frames", "goal": 240, "unit": "fps", "start": 98, "previous": 70, "newest": 74, "noise": 5},
  {"name": "Cost of one tile", "goal": 7.7, "unit": "ms", "lower": true, "start": 36, "newest": 10, "predicted": [5, 7]}]}
```

```json
{"v": 1, "kind": "progress",
 "now": [{"name": "Water spray", "done": 12, "was": 8, "total": 40, "left": "New 3D shape, then pictures to pick from"}],
 "next": [{"name": "Softer clouds", "done": 0, "total": 50, "left": "Starts after the water"}]}
```
