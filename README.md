# techviz

Renders technical diagrams from short JSON specs: circuit schematics, breadboard wiring, memory
and pointer diagrams, struct layouts, timing diagrams, state machines,
plots, free-body diagrams, trusses, and electric and magnetic fields. You describe what the diagram shows; techviz does the layout and
returns an SVG, a PNG, and a one-line summary of computed facts (nets,
pointer targets, offsets, force sums, potential differences) that can be checked against what you meant.

I built it so Claude can draw clean diagrams while helping with engineering
coursework. It runs as a command-line tool, a Node library, and a browser
bundle with sliders and step-through controls.

| | |
| --- | --- |
| ![Voltage divider](docs/images/circuit-divider.png) | ![Pointer diagram](docs/images/memory-pointers.png) |
| ![Moore machine detecting 101](docs/images/fsm-moore-101.png) | ![UART frame](docs/images/wave-uart.png) |

## Kinds

| Kind | Draws |
| --- | --- |
| `circuit` | Schematics in IEC symbols, with nets checked |
| `memory` | Stack, heap, globals, pointers, arrays, and code traces |
| `layout` | Struct padding and offsets, endianness, address maps |
| `wave` | Timing diagrams (WaveJSON), register bitfields, pipeline charts |
| `fsm` | Moore and Mealy state machines, or any directed graph |
| `plot` | Functions, parametric curves, data, and slope fields |
| `fbd` | Free-body diagrams: forces, inclines, ropes and pulleys, supports and beam loads, fields |
| `breadboard` | Breadboard wiring: parts in holes, jumpers, instrument leads, and header pins, with nets checked, on a board shaped like the real one (vertical or horizontal, any size, rails, printed letters) or the NI myDAQ protoboard preset |
| `truss` | Planar trusses solved by the method of joints: reactions, member forces, sections |
| `field` | Electric fields and equipotentials from charges, lines, rods, planes, and plates, with E and ΔV computed |
| `ds` | Arrays, linked lists, stacks, queues, BST and AVL trees, heaps, and hash tables, traced op by op |
| `graph` | Graphs with BFS, DFS, and Dijkstra traced step by step, and adjacency lists and matrices |
| `bfield` | Magnetism: B from wires, loops, and solenoids, Ampère paths, charged-particle paths in B and E, induction with Lenz's law, torque, and forces between wires |
| `scope` | Instrument screens computed from signals: oscilloscope traces with trigger, cursors, automatic measurements, math, XY, and FFT; spectrum analyzer with RBW, noise floor, and markers; eye diagrams |
| `logic` | Gate-level schematics and RTL blocks (muxes, adders, flip-flops, registers, ALU, register file, memory) from a netlist or Boolean expressions, simulated, with truth tables, minimal SOP, and the critical path |
| `kmap` | Karnaugh maps of 2 to 5 variables with prime implicants, wraparound groups, and minimal SOP or POS |
| `smith` | Smith charts: loads as Z, Y, Γ, or RLC models with VSWR and return loss, VSWR circles, line rotations, series and shunt L and C moves, L-section matches, quarter-wave transformers, and S11 sweeps with markers and the VSWR band |
| `ac` | AC steady state from R, L, and C values: phasor diagrams (head-to-tail sums, φ, v(t) and i(t) projections), impedance triangles in the Z or Y plane, Bode plots with asymptotes, corners, and −3 dB points, and resonance curves with f₀, Q, and bandwidth, with every value computed and checked |
| `chain` | RF signal chains and instrument block diagrams: amplifiers, filters, mixers with their LO, attenuators, couplers, and splitters, each node labeled in dBm, with a cascade table (Friis NF, noise floor), SNR, sensitivity, IIP3, compression warnings, the mixer's image on a frequency plan, and VNA and spectrum analyzer presets |
| `optics` | Ray and wave optics: thin lenses and mirrors (alone or in systems) with the principal rays traced, refraction with Snell's law, partial and total internal reflection, slabs, prisms, apparent depth, and fibers, and double slits, gratings, single slits, and thin films, with images, angles, fringes, and thicknesses computed and checked |
| `thermo` | Thermodynamics with the energy bookkeeping computed: P-V and T-S diagrams of isobaric, isochoric, isothermal, and adiabatic legs and of Carnot, Otto, Diesel, Brayton, and Stirling cycles (or any loop), with the work shaded and W, Q, ΔE_int, and ΔS per leg, efficiency against the Carnot limit, and COP run backward; heat engine, refrigerator, and heat pump energy flows; heating curves with phase changes; and Maxwell–Boltzmann speed distributions |
| `linalg` | Linear algebra with exact fractions: 2×2 maps on the grid with the unit square or an F, det as the signed area, and compositions stepped (rotations, reflections, shears, scalings, projections); vectors with head-to-tail sums, combinations that reach a target, spans, projections, and angles in ℝ² or ℝ³; eigenvector lines that stay put; row reduction to RREF one labeled operation per step with the solution in parametric vector form; and least squares, with det, the inverse, eigenpairs, rank, and bases for Col A and Nul A computed and checked |
| `progress` | How far along work is: measured goals as bars for the start, previous, and newest build on a track that ends at the goal, or jobs as bars as long as the job is big |

Every spec can also have `params` (named values, drawn as sliders in the
browser) and `steps` (stages shown one at a time). The field reference for
each kind is its `catalog.md` in [`src/kinds/<kind>/`](src/kinds/), beside 3 to 6
example specs in its `examples/` folder.

## Example

The voltage divider above is this spec:

```json
{"v": 1, "kind": "circuit",
 "parts": [
  {"id": "V1", "t": "V", "at": [0, 6], "dir": "up", "len": 6, "label": "V_{s}", "value": "9 V"},
  {"t": "wire", "dir": "right", "len": 3},
  {"id": "R1", "t": "R", "dir": "down", "label": "R_{1}", "value": "10\\,k\\Omega"},
  {"id": "R2", "t": "R", "label": "R_{2}", "value": "5\\,k\\Omega"},
  {"t": "wire", "to": "V1.start"},
  {"t": "ground", "from": "V1.start"},
  {"t": "wire", "from": "R2.start", "dir": "right", "len": 3},
  {"id": "VM", "t": "voltmeter", "dir": "down"},
  {"t": "wire", "to": "R2.end"}
 ],
 "voltages": [{"across": "R2", "label": "v_{out}"}]
}
```

## Usage

```bash
npm install
node src/cli.js render src/kinds/circuit/examples/divider.json --out out --theme paper
node src/cli.js check src/kinds/circuit/examples/divider.json
node src/cli.js catalog fbd
```

`render` writes an SVG and a PNG (`--theme paper|dark|light|host`, `--scale`,
`--step N`) and prints one JSON line with the file paths, size, diagnostics,
and summary. `check` validates a spec without drawing it. `catalog [kind ...]`
prints the spec reference Claude reads, and `kinds` lists the kinds.

As a library:

```js
import { renderAsync } from './src/index.js'
const { svg, summary, diagnostics } = await renderAsync(spec, { theme: 'paper' })
```

In a web page, put each spec in a `<script type="application/json"
data-techviz>` tag and load the bundle. It draws every spec on the page and
adds the slider and step controls:

```html
<script type="application/json" data-techviz>{"v":1,"kind":"plot", ...}</script>
<script src="https://cdn.jsdelivr.net/gh/dante32683/techviz@v0.11.0/dist/techviz.js"></script>
```

## Development

```bash
npm run build   # rebuilds dist/techviz.js and dist/quiz.js
npm test        # renders every example in all four themes and checks computed facts
```

[`docs/quiz.md`](docs/quiz.md) covers the quiz widget: a closed-book answer sheet drawn
from a `data-quiz` JSON spec, which sends the answers back to the chat.

[`docs/adding-a-kind.md`](docs/adding-a-kind.md) is the checklist for adding a kind,
with `fbd` as the worked example. `probe/` is a
small script that checks what a host page's sandbox allows.

Testing widget behavior (the expand button, sliders) in the Claude desktop app: agents can't
drive the app's own window with computer use, and its pages need app-patches' `devtools-port`
(an app restart) for `tools/cdp.py`. Without that, serve a page that puts a widget page in an
`<iframe allow="fullscreen 'none'">` (the app's frame blocks fullscreen) with a box standing in
for the app's "⋯" menu, about 28 px square and 8 px in from the frame's top-right corner, and
check it in the built-in browser. App-patches' `widget-techviz` puts the local `dist/` into every
show_widget page, so a rebuild shows up in new widgets without a release.

MIT licensed.
