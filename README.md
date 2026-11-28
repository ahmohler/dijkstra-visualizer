# Dijkstra Visualizer

An interactive, dark-themed web app that shows how Dijkstra's algorithm finds the shortest path in a weighted graph. Draw your own graph, pick a start and an end node, and watch the algorithm work one step at a time.

**Live demo:** `https://ahmohler.github.io/dijkstra-visualizer/` (available after you enable GitHub Pages, see below)

## Features

- Draw graphs: add nodes, connect them with weighted lines, drag nodes, edit weights, delete nodes or lines.
- Five ready-made graphs: Simple, Complex, Many paths, Disconnected, and Random.
- Step-by-step playback: Run, Pause, Back, Next, Show answer, Reset, and 0.5x / 1x / 2x / 4x speed.
- Plain-language explanation of every step.
- Live distance table with Node, Distance, Previous, and Status columns.
- Clear result: the shortest path and its total cost, or a "no path" message for disconnected graphs.
- Input checks: negative weights, self-loops, and duplicate lines are rejected with a message.
- Responsive layout and keyboard-visible focus styles. Animations respect `prefers-reduced-motion`.

## How to use

1. **Build:** load an example, or choose *Add node* and click the canvas. Choose *Connect* and click two nodes to join them (set the weight first). Click a line to select it and change its weight.
2. **Choose:** select *Pick start and end*, then click a start node and an end node.
3. **Run:** press *Run*, or use *Back* and *Next* to go step by step. Press *Delete* to remove the selected node or line.

## How it works

The algorithm is written by hand in plain JavaScript, with no external libraries:

- The graph is stored as an **adjacency list**.
- A **binary min-heap** picks the unvisited node with the smallest distance.
- Every distance starts at infinity, except the start node (0).
- Each neighbor of the chosen node is relaxed, and the distance and previous node are updated when a shorter route is found.
- The search stops once the end node is finalized, and the path is rebuilt from the previous-node map.
- Every step is recorded as a snapshot, so the interface replays the real execution rather than a fake animation.

| | Complexity |
|---|---|
| Time | O((V + E) log V) |
| Space | O(V + E) |

`V` is the number of nodes and `E` is the number of lines. Dijkstra requires non-negative weights. Zero-weight lines are supported.

## Engine, tests, and benchmark

The algorithms live in `src/algorithms.js`, separate from the UI (the visualizer in `index.html` keeps its own inline copy of Dijkstra so it stays a single file).

- `dijkstra`: binary min-heap and adjacency list, O((V + E) log V), with early exit at the destination.
- `astar`: Euclidean or Manhattan heuristic (the benchmark uses Manhattan on grids). It stays optimal only if the heuristic never overestimates, for example when every weight is at least the distance the heuristic assumes.
- `bellmanFord`: O(VE), supports negative arcs and reports negative cycles.
- `randomGraph` and `gridGraph`: seeded, reproducible test graphs.

Run the 15 tests with `npm test` (Node 20+, no dependencies). They cover simple and multi-path graphs, zero-weight edges, disconnected, single-node and empty graphs, invalid source and destination, negative weights, a negative cycle, and cross-checks that Dijkstra matches Bellman-Ford on random graphs and A* matches Dijkstra on grids. GitHub Actions runs them on every push.

Open `benchmark.html` through a local server (`npm run serve`, then visit `/benchmark.html`) or GitHub Pages to time the algorithms on your own machine. It compares Dijkstra with Bellman-Ford and with A*, and plots Dijkstra's scaling against the expected growth. Results depend on your hardware, so none are quoted here. On the open grids it generates, corner to corner, A* explores almost as many nodes as Dijkstra (in my check on a 300x300 grid, 89,941 versus 90,000). Open grids have many near-equal paths, so a heuristic cannot rule much out. A* pays off on graphs with obstacles or dead ends, which the generator does not have yet.

## Run locally

No build step or dependencies are needed.

```bash
git clone https://github.com/ahmohler/dijkstra-visualizer.git
cd dijkstra-visualizer
# open index.html in your browser, or serve it:
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Project structure

```
dijkstra-visualizer/
├── index.html          # the interactive visualizer
├── benchmark.html      # in-browser performance benchmark
├── src/algorithms.js   # heap, Dijkstra, A*, Bellman-Ford, graph generators
├── test/algorithms.test.js
├── .github/workflows/test.yml
├── package.json
└── README.md
```

## Deploy on GitHub Pages

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
4. After a minute, your site is live at `https://ahmohler.github.io/dijkstra-visualizer/`.

## Limitations

- Lines are undirected.
- The visualizer shows Dijkstra only. A* and Bellman-Ford are in the engine and benchmark, not in the animation.
- There is no graph import or export.
- The graph is not saved between page reloads.

## License

Add a license file before sharing widely. MIT is a common choice.
