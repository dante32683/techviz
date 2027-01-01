// progress: how far along work is, as bars. Two views, one per spec:
// - goals: each measured goal as bars for the start, the previous build, and the newest build,
//   with a line at the goal.
// - jobs (now, waiting, next): one bar per job, as long as the job is big, filled as far as it is
//   done, with what is new since last time in a lighter shade.
// Either can show what is predicted for next time: dashed and nearly empty, since nobody measured it.
// Two views rather than two kinds, since a status report usually shows one after the other.

import { SpecError } from '../../diag.js'
import { el } from '../../svg.js'
import { measure } from '../../label.js'
import { color } from '../../theme.js'

const WIDTH = 680 // the chat widget's width, so 1 unit is 1 px there
const EDGE = 4
const NAME = 15, TEXT = 13 // font sizes
const BAR = 11, BAR_PITCH = 19 // one bar, and from one bar to the next
const VALUE_W = 96 // right of a goal's bar: its number, "100–115 fps" at the longest. The legend alone names the builds.
const GOAL_MARK = 3
const COUNT_W = 74 // room for "120/200" right of a job's bar
const LINE = 18 // one line of small text
const PREVIOUS = 0.5, TRACK = 0.16 // opacities: the previous build's bar, what is left of a job
const NEW = '#8FCBFA' // points new since last time: the done blue, lighter in both themes
const SURE = 0.22, UNSURE = 0.08 // opacities of a predicted bar: as far as its low end, and from there to its high end

const BUILDS = ['start', 'previous', 'newest']
const LEGEND = { start: 'Start', previous: 'Previous', newest: 'Newest' }
const GROUPS = { now: 'Being worked on now', waiting: 'Waiting on you', next: 'Next' }

const width = (text, size) => measure([{ text }], size)
const number = (v) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100))

function need(ok, path, message) {
  if (!ok) throw new SpecError(path, message)
}

const isNumber = (v) => typeof v === 'number' && Number.isFinite(v)

// ---- goals: reading the spec -----------------------------------------------------------------

function readGoal(g, path) {
  need(g && typeof g === 'object', path, 'a goal is {"name", "goal", "unit", "start", "previous", "newest"}')
  need(typeof g.name === 'string' && g.name.trim(), `${path}.name`, 'name the goal in a few words')
  need(isNumber(g.goal) && g.goal > 0, `${path}.goal`, 'the goal is a number above 0')
  for (const b of BUILDS) need(g[b] === undefined || g[b] === null || (isNumber(g[b]) && g[b] >= 0), `${path}.${b}`, 'a measured number of 0 or more; leave it out when it was not timed')
  const lower = g.lower === true
  const share = (v) => lower ? (v <= g.goal ? 1 : g.goal / v) : Math.min(1, v / g.goal)
  const met = (v) => lower ? v <= g.goal : v >= g.goal
  const noise = isNumber(g.noise) ? Math.abs(g.noise) : 0
  const predicted = g.predicted === undefined || g.predicted === null ? null : [g.predicted].flat()
  need(!predicted || (predicted.length <= 2 && predicted.every((v) => isNumber(v) && v >= 0) && predicted[0] <= predicted.at(-1)),
    `${path}.predicted`, 'what you expect of the next build: a number, or [lowest, highest]')
  const worse = (a, b) => isNumber(a) && isNumber(b) && !met(a) && (lower ? a - b : b - a) > noise
  return { ...g, lower, share, met, predicted, worseThan: BUILDS.slice(0, 2).filter((b) => worse(g.newest, g[b])) }
}

const unitText = (v, unit) => number(v) + (!unit ? '' : unit === '%' ? '%' : ` ${unit}`)
const rangeText = ([low, high = low], unit, between = '–') => (low === high ? '' : number(low) + between) + unitText(high, unit)

// ---- drawing ---------------------------------------------------------------------------------

const GUESS = 'guess' // in place of a swatch's colour

function painter(theme) {
  const parts = []
  const text = (s, x, y, { size = TEXT, fill = theme.fg, anchor = 'start', weight } = {}) =>
    parts.push(el('text', { x, y, 'font-size': size, fill, 'text-anchor': anchor, 'font-weight': weight }, escText(s)))
  const bar = (x, y, w, fill, opacity) => w > 0 && parts.push(el('rect', { x, y, width: w, height: BAR, rx: Math.min(3, w / 2), fill, 'fill-opacity': opacity }))
  // Filled as far as `sure`, outlined with dashes as far as `most`.
  const guess = (x, y, sure, most, height = BAR) => {
    const blue = color('blue')
    if (most <= 1) return
    parts.push(el('rect', { x, y, width: sure, height, rx: Math.min(3, sure / 2), fill: blue, 'fill-opacity': SURE }))
    parts.push(el('rect', { x: x + 0.5, y: y + 0.5, width: most - 1, height: height - 1, rx: Math.min(3, most / 2), fill: blue, 'fill-opacity': UNSURE, stroke: blue, 'stroke-width': 1, 'stroke-dasharray': '4 3' }))
  }
  const swatch = (x, y, label, fill, opacity, w = 14) => {
    if (fill === GUESS) guess(x, y - 9, w, w, 10)
    else parts.push(el('rect', { x, y: y - 9, width: w, height: 10, rx: 2, fill, 'fill-opacity': opacity }))
    text(label, x + w + 6, y, { fill: theme.muted })
    return x + w + 6 + width(label, TEXT) + 20
  }
  // Drawn, since a check mark in the text makes the PNG set the whole number in a fallback font.
  const check = (x, y, stroke) => parts.push(el('path', { d: `M${x.toFixed(1)} ${y - 4}l3 3.5l5.5 -8`, fill: 'none', stroke, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))
  return { parts, text, bar, guess, swatch, check }
}

const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function renderGoals(spec, { theme, diag }) {
  const goals = spec.goals.map((g, i) => readGoal(g, `goals[${i}]`))
  const builds = BUILDS.filter((b) => b !== 'previous' || goals.some((g) => isNumber(g.previous)))
  const names = { ...LEGEND, ...spec.builds }
  const fills = { start: [theme.muted, 0.75], previous: [color('blue'), PREVIOUS], newest: [color('blue'), 1] }
  const red = color('red'), amber = color('amber')
  const p = painter(theme)
  const barX = EDGE, barW = WIDTH - 2 * EDGE - VALUE_W

  let x = EDGE
  for (const b of builds) x = p.swatch(x, 14, names[b] === LEGEND[b] ? LEGEND[b] : `${LEGEND[b]}: ${names[b]}`, ...fills[b])
  if (goals.some((g) => g.worseThan.length)) x = p.swatch(x, 14, 'Newest, but worse', red, 1)
  const predicts = goals.some((g) => g.predicted)
  if (predicts) x = p.swatch(x, 14, spec.builds?.predicted ? `Predicted: ${spec.builds.predicted}` : 'Predicted', GUESS)
  x = p.swatch(x, 14, 'Goal', amber, 1, GOAL_MARK)
  if (x - 20 > WIDTH - EDGE) diag.warn('builds', 'the legend is wider than the figure; shorten the build names')

  let y = 42
  goals.forEach((g, i) => {
    if (i) { p.parts.push(el('line', { x1: EDGE, x2: WIDTH - EDGE, y1: y - 20, y2: y - 20, stroke: theme.grid })) }
    const aim = `goal ${g.lower ? 'at most ' : ''}${unitText(g.goal, g.unit)}`
    p.text(g.name, EDGE, y, { size: NAME, weight: 600 })
    p.text(aim, WIDTH - EDGE, y, { anchor: 'end', fill: theme.muted })
    if (width(g.name, NAME) * 1.06 + width(aim, TEXT) + 16 > WIDTH - 2 * EDGE) diag.warn(`goals[${i}].name`, 'the name runs into the goal; shorten it')
    const first = y + BAR_PITCH - BAR + 1
    for (const b of builds) {
      y += BAR_PITCH
      const top = y - BAR + 1
      const v = g[b]
      const newest = b === 'newest'
      if (isNumber(v)) {
        p.bar(barX, top, barW * g.share(v), ...(newest && g.worseThan.length ? [red, 1] : fills[b]))
        const ink = newest ? theme.fg : theme.muted
        p.text(unitText(v, g.unit), barX + barW + 10, y, { fill: ink, weight: newest ? 600 : undefined })
        if (g.met(v)) p.check(barX + barW + 10 + width(unitText(v, g.unit), TEXT) * (newest ? 1.06 : 1) + 7, y, ink)
      } else {
        p.text('not timed', barX + barW + 10, y, { fill: theme.muted })
      }
    }
    if (g.predicted) {
      y += BAR_PITCH
      const shares = g.predicted.map((v) => barW * g.share(v)), said = rangeText(g.predicted, g.unit)
      p.guess(barX, y - BAR + 1, Math.min(...shares), Math.max(...shares))
      p.text(said, barX + barW + 10, y, { fill: theme.muted })
      if (width(said, TEXT) + 10 > VALUE_W) diag.warn(`goals[${i}].predicted`, 'the range is too wide for its place; round it')
    }
    p.parts.push(el('rect', { x: barX + barW - GOAL_MARK, y: first - 2, width: GOAL_MARK, height: y + 1 - first + 4, rx: 1, fill: amber }))
    y += 42
  })

  const facts = goals.map((g) => {
    const run = builds.map((b) => isNumber(g[b]) ? number(g[b]) : 'not timed').join(' -> ')
    const now = isNumber(g.newest) ? (g.met(g.newest) ? 'met' : `${Math.round(100 * g.share(g.newest))}% of the way`) : 'newest not timed'
    const next = g.predicted ? `, predicted ${rangeText(g.predicted, g.unit, ' to ')}` : ''
    return `${g.name}: ${run}${next} (goal ${g.lower ? '<= ' : ''}${unitText(g.goal, g.unit)}, ${now}${g.worseThan.length ? `, WORSE than ${g.worseThan.join(' and ')}` : ''})`
  })
  const untimed = goals.filter((g) => !isNumber(g.newest)).length
  if (untimed) diag.note('goals', `${untimed} of ${goals.length} goals not timed on the newest build`)
  return { body: p.parts.join(''), width: WIDTH, height: y - 42 + 12, summary: facts.join('; '), alt: `Goals: ${facts.join('; ')}` }
}

// ---- jobs ------------------------------------------------------------------------------------

function readJob(j, path) {
  need(j && typeof j === 'object', path, 'a job is {"name", "done", "total", "was", "left"}')
  need(typeof j.name === 'string' && j.name.trim(), `${path}.name`, 'name the job in a few words')
  need(isNumber(j.total) && j.total > 0, `${path}.total`, 'total effort points, above 0')
  need(isNumber(j.done) && j.done >= 0 && j.done <= j.total, `${path}.done`, 'points done, from 0 to total')
  need(j.was === undefined || (isNumber(j.was) && j.was >= 0), `${path}.was`, 'points done last time, 0 or more; leave it out for a new job')
  need(j.predicted === undefined || (isNumber(j.predicted) && j.predicted >= j.done && j.predicted <= j.total), `${path}.predicted`, 'points you expect to be done next time, from done to total')
  return j
}

function renderJobs(spec, { theme, diag }) {
  const groups = Object.keys(GROUPS).filter((k) => spec[k]?.length).map((k) => ({ key: k, jobs: spec[k].map((j, i) => readJob(j, `${k}[${i}]`)) }))
  const jobs = groups.flatMap((g) => g.jobs)
  const blue = color('blue')
  const heads = { now: blue, waiting: color('amber'), next: theme.muted }
  const p = painter(theme)
  const room = WIDTH - 2 * EDGE
  const perPoint = (room - COUNT_W) / Math.max(...jobs.map((j) => j.total))
  const gained = (j) => j.was !== undefined && j.was < j.done
  const grows = (j) => j.predicted > j.done

  let x = p.swatch(EDGE, 14, 'Done', blue, 1)
  if (jobs.some(gained)) x = p.swatch(x, 14, 'New since last time', NEW, 1)
  if (jobs.some(grows)) x = p.swatch(x, 14, 'Predicted for next time', GUESS)
  p.swatch(x, 14, 'Left', theme.muted, TRACK)

  let y = 14
  for (const g of groups) {
    y += 34
    p.text(GROUPS[g.key], EDGE, y, { fill: heads[g.key], weight: 600, size: 14 })
    for (const j of g.jobs) {
      y += 26
      p.text(j.name, EDGE, y, { size: NAME, weight: 600 })
      if (width(j.name, NAME) * 1.06 > room) diag.warn(`${g.key}: ${j.name}`, 'the name is wider than the figure; shorten it')
      if (j.left) {
        const beside = width(j.name, NAME) * 1.06 + width(j.left, TEXT) + 20 <= room
        if (!beside) y += LINE
        if (width(j.left, TEXT) > room) diag.warn(`${g.key}: ${j.name}`, 'what is left is wider than the figure; about ten words fit')
        p.text(j.left, beside ? WIDTH - EDGE : EDGE, y, { fill: theme.muted, anchor: beside ? 'end' : 'start' })
      }
      y += BAR + 8
      const top = y - BAR + 1
      const old = gained(j) ? j.was : j.done
      p.bar(EDGE, top, j.total * perPoint, theme.muted, TRACK)
      p.bar(EDGE, top, old * perPoint, blue, 1)
      if (gained(j)) p.bar(EDGE + old * perPoint, top, (j.done - old) * perPoint, NEW, 1)
      if (grows(j)) p.guess(EDGE + j.done * perPoint, top, (j.predicted - j.done) * perPoint, (j.predicted - j.done) * perPoint)
      p.text(`${number(j.done)}/${number(j.total)}`, WIDTH - EDGE, y, { anchor: 'end', weight: 600 })
    }
  }
  const sum = (f) => number(jobs.reduce((t, j) => t + f(j), 0))
  const done = sum((j) => j.done), total = sum((j) => j.total)
  const facts = `${jobs.length} jobs, ${done}/${total} points done, ${sum((j) => (gained(j) ? j.done - j.was : 0))} new since last time${jobs.some(grows) ? `, ${sum((j) => j.predicted ?? j.done)} predicted for next time` : ''}`
  return { body: p.parts.join(''), width: WIDTH, height: y + 12, summary: facts, alt: `${facts}: ${jobs.map((j) => `${j.name} ${number(j.done)}/${number(j.total)}`).join(', ')}` }
}

export default {
  kind: 'progress',
  fields: ['goals', 'builds', ...Object.keys(GROUPS)],
  collections: [],
  render(spec, ctx) {
    const hasGoals = Array.isArray(spec.goals) && spec.goals.length > 0
    const hasJobs = Object.keys(GROUPS).some((k) => Array.isArray(spec[k]) && spec[k].length > 0)
    need(hasGoals !== hasJobs, 'goals', hasGoals ? 'give goals or jobs, not both: draw two figures' : 'give "goals": [...], or jobs in "now", "waiting", and "next"')
    return hasGoals ? renderGoals(spec, ctx) : renderJobs(spec, ctx)
  },
}
