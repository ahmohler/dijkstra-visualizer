import test from 'node:test'
import assert from 'node:assert/strict'
import { MinHeap, buildGraph, dijkstra, astar, bellmanFord, randomGraph, gridGraph } from '../src/algorithms.js'

const G = (n, e, o) => buildGraph(n, e, o)

test('heap pops in ascending order', () => {
  const h = new MinHeap(); [[3, 'c'], [1, 'a'], [4, 'd'], [2, 'b']].forEach(([k, i]) => h.push(i, k))
  assert.deepEqual([0, 1, 2, 3].map(() => h.pop().item), ['a', 'b', 'c', 'd'])
  assert.equal(h.pop(), undefined)
})
test('simple graph', () => {
  const r = dijkstra(G(3, [[0, 1, 1], [1, 2, 2], [0, 2, 5]]), 0, 2)
  assert.equal(r.distance, 3); assert.deepEqual(r.path, [0, 1, 2])
})
test('multiple paths picks the cheapest', () => {
  const r = dijkstra(G(4, [[0, 1, 2], [0, 2, 5], [1, 2, 1], [1, 3, 7], [2, 3, 2]]), 0, 3)
  assert.equal(r.distance, 5); assert.deepEqual(r.path, [0, 1, 2, 3])
})
test('zero-weight edges', () => {
  const r = dijkstra(G(3, [[0, 1, 0], [1, 2, 0]]), 0, 2)
  assert.equal(r.distance, 0); assert.deepEqual(r.path, [0, 1, 2])
})
test('disconnected destination', () => {
  const r = dijkstra(G(3, [[0, 1, 1]]), 0, 2)
  assert.equal(r.distance, Infinity); assert.deepEqual(r.path, [])
})
test('single-node graph', () => assert.deepEqual(dijkstra(G(1, []), 0, 0).path, [0]))
test('directed arcs are respected', () => assert.deepEqual(dijkstra(G(2, [[0, 1, 1]], { directed: true }), 1, 0).path, []))
test('empty graph throws', () => assert.throws(() => dijkstra(G(0, []), 0), /empty/i))
test('invalid source throws', () => assert.throws(() => dijkstra(G(2, []), 5), /source/i))
test('invalid destination throws', () => assert.throws(() => dijkstra(G(2, []), 0, 9), /destination/i))
test('negative weights are rejected', () => assert.throws(() => G(2, [[0, 1, -1]]), /negative/i))

test('bellman-ford handles a negative arc', () => {
  const g = G(3, [[0, 1, 4], [0, 2, 5], [2, 1, -3]], { directed: true, allowNegative: true })
  const r = bellmanFord(g, 0, 1); assert.equal(r.distance, 2); assert.deepEqual(r.path, [0, 2, 1])
})
test('bellman-ford detects a negative cycle', () => {
  const g = G(3, [[0, 1, 1], [1, 2, -3], [2, 1, 1]], { directed: true, allowNegative: true })
  assert.equal(bellmanFord(g, 0, 2).negativeCycle, true)
})
test('dijkstra agrees with bellman-ford on random graphs', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const g = randomGraph(60, 180, seed), d = dijkstra(g, 0), b = bellmanFord(g, 0)
    for (let i = 0; i < g.n; i++) assert.equal(d.dist[i], b.dist[i])
  }
})
test('A* matches dijkstra on grids and explores no more nodes', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const g = gridGraph(25, seed), t = g.n - 1
    const a = astar(g, 0, t, 'manhattan'), d = dijkstra(g, 0, t)
    assert.ok(Math.abs(a.distance - d.distance) < 1e-9); assert.ok(a.explored <= d.explored)
  }
})
