import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inline, check, formatAnswers, stateStore } from '../src/quiz-core.js'

test('inline escapes HTML and keeps math for KaTeX', () => {
  assert.equal(inline('a < b and $x^2$'), 'a &lt; b and $x^2$')
  assert.equal(inline('use `a[i] < n` **now**'), 'use <code>a[i] &lt; n</code> <strong>now</strong>')
})

test('check reports missing text and bad choices', () => {
  assert.deepEqual(check({ questions: [{ q: 'ok' }] }), [])
  assert.equal(check({ questions: [] }).length, 1)
  assert.match(check({ questions: [{ q: 'x', choices: ['only one'] }] })[0], /2 to 8/)
})

test('formatAnswers writes letters, blanks, guesses, and time', () => {
  const spec = { title: 'RQ', id: 'rq-1', questions: [{ q: 'a', choices: ['x', 'y'] }, { q: 'b' }, { q: 'c' }] }
  const msg = formatAnswers(spec, [{ value: 1, guess: true }, { value: ' 15 cm ' }, {}], 125)
  assert.equal(msg, 'RQ [rq-1]: my answers (2 min 5 s)\n1: b (guess)\n2: 15 cm\n3: (blank)')
})

const memory = (init = {}) => {
  const m = new Map(Object.entries(init))
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), m }
}

test('stateStore uses localStorage when the app gives no techvizStore', async () => {
  const localStorage = memory({ 'tq:a': '{"start":1}' })
  const store = stateStore({ localStorage })
  assert.equal(await store.load('tq:a'), '{"start":1}')
  store.save('tq:b', 'x')
  assert.equal(localStorage.m.get('tq:b'), 'x')
  const blocked = stateStore({ get localStorage() { throw new Error('SecurityError') } })
  assert.equal(await blocked.load('tq:a'), null)
  blocked.save('tq:a', 'x') // no throw
})

test('stateStore prefers the app store and falls back when it does not answer', async () => {
  const saved = new Map([['tq:a', 'from app']])
  const techvizStore = { get: async (k) => saved.get(k) ?? null, set: (k, v) => saved.set(k, v) }
  const store = stateStore({ techvizStore, localStorage: memory({ 'tq:a': 'stale' }) })
  assert.equal(await store.load('tq:a'), 'from app')
  assert.equal(await store.load('tq:none'), null)
  store.save('tq:b', 'y')
  assert.equal(saved.get('tq:b'), 'y')
  const silent = stateStore({ techvizStore: { get: async () => undefined, set() {} }, localStorage: memory({ 'tq:a': 'local' }) })
  assert.equal(await silent.load('tq:a'), 'local')
})
