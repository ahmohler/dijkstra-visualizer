// Shortest-path algorithms with no dependencies. Graph = { n, adj, coords? }.
// adj[u] = [[v, weight], ...]. Nodes are integers 0..n-1.

/** Binary min-heap keyed by priority. Duplicate items allowed (lazy deletion). */
export class MinHeap {
  constructor() { this.items = []; this.keys = [] }
  get size() { return this.items.length }
  push(item, key) {
    const { items, keys } = this
    let i = items.push(item) - 1; keys.push(key)
    while (i > 0) {
      const p = (i - 1) >> 1
      if (keys[p] <= keys[i]) break
      ;[items[p], items[i]] = [items[i], items[p]]; [keys[p], keys[i]] = [keys[i], keys[p]]; i = p
    }
  }
  pop() {
    const { items, keys } = this
    if (!items.length) return undefined
    const top = { item: items[0], key: keys[0] }
    const li = items.pop(), lk = keys.pop()
    if (items.length) {
      items[0] = li; keys[0] = lk
      let i = 0
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i
        if (l < items.length && keys[l] < keys[m]) m = l
        if (r < items.length && keys[r] < keys[m]) m = r
        if (m === i) break
        ;[items[m], items[i]] = [items[i], items[m]]; [keys[m], keys[i]] = [keys[i], keys[m]]; i = m
      }
    }
    return top
  }
}

/** Build a graph from an edge list [[u, v, w], ...]. Rejects negative or non-finite weights. */
export function buildGraph(n, edges, { directed = false, allowNegative = false } = {}) {
  const adj = Array.from({ length: n }, () => [])
  for (const [u, v, w] of edges) {
    if (!Number.isFinite(w)) throw new Error('Edge weight must be a finite number.')
    if (w < 0 && !allowNegative) throw new Error('Negative edge weights are not supported.')
    adj[u].push([v, w]); if (!directed) adj[v].push([u, w])
  }
  return { n, adj }
}

function check(g, s, t) {
  if (!g.n) throw new Error('Graph is empty.')
  if (!Number.isInteger(s) || s < 0 || s >= g.n) throw new Error('Invalid source node.')
  if (t !== undefined && t !== -1 && (!Number.isInteger(t) || t < 0 || t >= g.n)) throw new Error('Invalid destination node.')
  for (const a of g.adj) for (const [, w] of a) if (w < 0) throw new Error('Negative edge weights are not supported.')
}
function pathTo(prev, s, t) {
  if (t < 0) return []
  const p = []
  for (let a = t; a !== -1; a = prev[a]) { p.push(a); if (a === s) return p.reverse() }
  return []
}
const pack = (dist, prev, s, t, explored) => ({
  distance: t >= 0 ? dist[t] : 0, path: t >= 0 && Number.isFinite(dist[t]) ? pathTo(prev, s, t) : [], dist, prev, explored,
})

/** Dijkstra, binary heap + adjacency list: O((V + E) log V). Stops early when t is finalized. */
export function dijkstra(g, s, t = -1) {
  check(g, s, t)
  const dist = new Float64Array(g.n).fill(Infinity), prev = new Int32Array(g.n).fill(-1), done = new Uint8Array(g.n)
  dist[s] = 0
  const q = new MinHeap(); q.push(s, 0)
  let explored = 0
  while (q.size) {
    const { item: u, key } = q.pop()
    if (done[u] || key > dist[u]) continue
    done[u] = 1; explored++
    if (u === t) break
    for (const [v, w] of g.adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; q.push(v, dist[v]) }
  }
  return pack(dist, prev, s, t, explored)
}

/**
 * A*: Dijkstra guided by a heuristic. Optimal only if the heuristic never overestimates.
 * 'euclidean' needs weight >= straight-line distance; 'manhattan' suits 4-neighbour grids with weight >= 1.
 */
export function astar(g, s, t, heuristic = 'euclidean') {
  check(g, s, t)
  if (!g.coords) throw new Error('A* needs node coordinates.')
  const h = (u) => {
    const dx = Math.abs(g.coords[u][0] - g.coords[t][0]), dy = Math.abs(g.coords[u][1] - g.coords[t][1])
    return heuristic === 'manhattan' ? dx + dy : Math.hypot(dx, dy)
  }
  const dist = new Float64Array(g.n).fill(Infinity), prev = new Int32Array(g.n).fill(-1), done = new Uint8Array(g.n)
  dist[s] = 0
  const q = new MinHeap(); q.push(s, h(s))
  let explored = 0
  while (q.size) {
    const { item: u } = q.pop()
    if (done[u]) continue
    done[u] = 1; explored++
    if (u === t) break
    for (const [v, w] of g.adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; q.push(v, dist[v] + h(v)) }
  }
  return pack(dist, prev, s, t, explored)
}

/** Bellman-Ford: O(VE), allows negative arcs (build with allowNegative, directed). Flags negative cycles. */
export function bellmanFord(g, s, t = -1) {
  if (!g.n) throw new Error('Graph is empty.')
  if (!Number.isInteger(s) || s < 0 || s >= g.n) throw new Error('Invalid source node.')
  const dist = new Float64Array(g.n).fill(Infinity), prev = new Int32Array(g.n).fill(-1)
  dist[s] = 0
  let changed = true, pass = 0
  for (; pass < g.n && changed; pass++) {
    changed = false
    for (let u = 0; u < g.n; u++) {
      if (dist[u] === Infinity) continue
      for (const [v, w] of g.adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; changed = true }
    }
  }
  if (changed) return { negativeCycle: true, distance: NaN, path: [], dist, prev, explored: g.n }
  return { negativeCycle: false, ...pack(dist, prev, s, t, g.n) }
}

// ---- Reproducible graph generators (seeded) ----
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

/** Connected random graph: spanning tree plus extra edges, integer weights 1..100. */
export function randomGraph(n, m, seed = 1) {
  const r = rng(seed), edges = []
  for (let i = 1; i < n; i++) edges.push([Math.floor(r() * i), i, 1 + Math.floor(r() * 100)])
  while (edges.length < m) { const u = Math.floor(r() * n), v = Math.floor(r() * n); if (u !== v) edges.push([u, v, 1 + Math.floor(r() * 100)]) }
  return buildGraph(n, edges)
}

/** side x side grid, 4-neighbour. Weights 1 to 1.1 (never below the straight-line distance of 1), so A* stays optimal. */
export function gridGraph(side, seed = 1) {
  const r = rng(seed), edges = [], coords = []
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const id = y * side + x; coords.push([x, y])
    if (x + 1 < side) edges.push([id, id + 1, 1 + r() * 0.1])
    if (y + 1 < side) edges.push([id, id + side, 1 + r() * 0.1])
  }
  return { ...buildGraph(side * side, edges), coords }
}
