import { test } from 'node:test'
import assert from 'node:assert/strict'
import { render } from '../../index.js'

const goal = (g) => ({ v: 1, kind: 'progress', goals: [{ name: 'G', goal: 100, ...g }] })
const run = async (spec) => render(spec, { theme: 'dark' })

test('a goal says how far along it is, and when it is met or worse', async () => {
  assert.match((await run(goal({ start: 20, previous: 30, newest: 50 }))).summary, /20 -> 30 -> 50 \(goal 100, 50% of the way\)/)
  assert.match((await run(goal({ start: 20, newest: 130 }))).summary, /20 -> 130 \(goal 100, met\)/)
  assert.match((await run(goal({ start: 60, previous: 40, newest: 50 }))).summary, /WORSE than start\)/)
  assert.doesNotMatch((await run(goal({ start: 60, newest: 58, noise: 3 }))).summary, /WORSE/)
  assert.doesNotMatch((await run(goal({ start: 300, newest: 200 }))).summary, /WORSE/) // met either way
})

test('for a lower-is-better goal a longer bar is still better', async () => {
  const out = await run(goal({ lower: true, start: 400, previous: 200, newest: 250 }))
  assert.match(out.summary, /goal <= 100, 40% of the way, WORSE than previous/)
})

test('two bars without any previous build; a missing number is drawn as not timed', async () => {
  const two = (await run(goal({ start: 20, newest: 50 }))).svg
  assert.ok(!two.includes('Previous'))
  const untimed = (await run(goal({ start: 20, previous: 30 }))).svg
  assert.ok(untimed.includes('not timed') && untimed.includes('Previous'))
})

test('jobs add up, and bars are as long as the job is big', async () => {
  const out = await run({ v: 1, kind: 'progress', now: [{ name: 'A', done: 12, was: 8, total: 40 }], next: [{ name: 'B', done: 0, total: 80 }] })
  assert.match(out.summary, /2 jobs, 12\/120 points done, 4 new since last time/)
})

test('what is predicted is drawn dashed, and never counts as reached', async () => {
  const g = await run(goal({ start: 20, newest: 50, predicted: [90, 120] }))
  assert.match(g.summary, /20 -> 50, predicted 90 to 120 \(goal 100, 50% of the way\)/)
  assert.ok(g.svg.includes('Predicted') && g.svg.includes('stroke-dasharray'))
  assert.match((await run(goal({ start: 20, newest: 50, predicted: 70 }))).summary, /predicted 70 /)
  assert.ok(!(await run(goal({ start: 20, newest: 50 }))).svg.includes('Predicted'))
  const jobs = await run({ v: 1, kind: 'progress', now: [{ name: 'A', done: 12, predicted: 20, total: 40 }, { name: 'B', done: 1, total: 2 }] })
  assert.match(jobs.summary, /13\/42 points done, 0 new since last time, 21 predicted for next time/)
})

test('a prediction the wrong way round, or behind what is done, is refused', async () => {
  const message = async (spec) => { const r = await run(spec).catch((e) => ({ error: e })); return JSON.stringify(r.diagnostics ?? r.error?.message ?? r.error) }
  assert.match(await message(goal({ start: 1, predicted: [9, 3] })), /lowest, highest/)
  assert.match(await message({ v: 1, kind: 'progress', now: [{ name: 'A', done: 9, predicted: 5, total: 20 }] }), /from done to total/)
})

test('bad input says what to write', async () => {
  const message = async (spec) => { const r = await run(spec).catch((e) => ({ error: e })); return JSON.stringify(r.diagnostics ?? r.error?.message ?? r.error) }
  assert.match(await message({ v: 1, kind: 'progress' }), /give \\?"goals/)
  assert.match(await message({ ...goal({ start: 1 }), now: [{ name: 'A', done: 1, total: 2 }] }), /not both/)
  assert.match(await message({ v: 1, kind: 'progress', now: [{ name: 'A', done: 9, total: 2 }] }), /from 0 to total/)
})
