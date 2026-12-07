# techviz specs

A visual is one JSON spec: `{"v": 1, "kind": "<kind>", ...}`. The renderer does the
layout; write what the diagram shows, never coordinates in pixels.

Kinds (call the catalog with a kind for its fields):
{{KINDS}}

Shared fields:
- `params`: named constants for expressions, each `{"value", "min", "max", "step", "unit", "label"}`.
  A static render uses `value`; the widget draws a slider per param.
- `steps`: stages shown one at a time: `{"label", "set": {id: {fields}}, "add": {collection: [items]},
  "remove": [ids], "highlight": [ids]}`, applied cumulatively. A static render shows the last step
  unless `step` (0-based) is given; the widget starts at the first with back and next buttons.
- `size`: `[width, height]` in px where the kind allows it; defaults fit the content.
- Labels use light TeX without dollar signs: `R_{1}`, `V_{in}`, `10\,k\Omega`, `\tau`, `i^{2}`, `\text{max}`.
  One- or two-letter quantities turn italic; a unit after a number stays upright (`12 V`).
- Expressions: `+ - * / ^`, parentheses, implicit multiplication (`2x`), `sin cos tan exp ln log10
  sqrt abs min max step atan2`, `pi`, `e`, params by name. JSON strings need `\\` for one backslash.

Rules: labels only inside a diagram (no titles or sentences: explain in the chat; the one exception
is the short caption per plot in a widget grid, below). Draw only where a problem needs a visual: one
figure per problem or part that needs one; text and math answers stay in the chat reply. Read the
returned summary and diagnostics and fix the spec when the picture or its computed facts (nets,
pointers, offsets) disagree with what you meant.

Showing a figure: call `show_widget` right after the text the figure explains, with exactly this
for one spec, the spec as one line of JSON, and nothing else. It draws inline in the reply, static,
sliders (params), and step-through (steps) alike. Give plots `"size":[400,230]` unless they need
more room. The image from `mcp__techviz__visual` sits in collapsed tool output that Dante rarely
opens, so use `visual` to look at a render while you get a spec right, or with `out` to save an
SVG and PNG (`theme: "paper"` for a white version for documents; on his phone, send the PNG with
`SendUserFile`):
```html
<div data-techviz-placeholder style="color:var(--text-secondary)">Loading diagram…</div>
<script type="application/json" data-techviz>{"v":1,"kind":"plot",...}</script>
<script src="{{WIDGET_URL}}"></script>
```
Several specs go in one widget, each under its own short caption (a problem number and the
equation), with the `tv-grid` layout: the bundle styles it, fills the width with as many columns
as fit (about 260px each, one column on a narrow pane), keeps the spacing tight, and the widget's
height hugs the drawings. Use it for a set of related plots, such as homework parts, instead of
several widgets or a long stack; keep the full working in the chat text. No wrapper with a fixed
height or `overflow:hidden` is needed:
```html
<div class="tv-grid">
<div class="tv-item"><p class="tv-cap"><b>#3</b> y′ = y − x<small>Dashed: isocline y = x + 1</small></p>
<div data-techviz-placeholder style="color:var(--text-secondary)">Loading…</div>
<script type="application/json" data-techviz>{"v":1,"kind":"plot",...}</script></div>
<div class="tv-item"><p class="tv-cap"><b>#15</b> y′ = x</p>
<div data-techviz-placeholder style="color:var(--text-secondary)">Loading…</div>
<script type="application/json" data-techviz>{"v":1,"kind":"plot",...}</script></div>
</div>
<script src="{{WIDGET_URL}}"></script>
```
Every figure gets an expand button in its corner; it or a click on the drawing opens the figure
(with its caption) fullscreen, or, where the app's frame blocks fullscreen, at the panel's full
width with the panel growing to fit. A second click, the button, or Esc shrinks it back. Where
fullscreen is blocked, a figure already about as wide as the panel can't grow, so it gets no button;
a wide drawing (a breadboard) must be legible at panel width. So keep
grid plots compact and let Dante enlarge the one he's reading; don't size them up for legibility.
Captions are HTML, not TeX: write math with Unicode (y′, x², −) and subscripts with `<sub>`
(`R<sub>add</sub>`, `V<sub>∞</sub>`), since `R_add` shows its underscore as typed. If no
kind fits, a hand-written SVG or HTML widget is the fallback: flat, CSS variables for colors
(`--text-primary`, `--text-secondary`, `--border`, `--bg-accent`), transparent background, no titles.
Draw a hand-written SVG at 1 unit per px: `viewBox="0 0 680 H"` with text 12 to 14 px, and put
model units (mm, say) inside a `<g transform="scale(…)">`. The app caps the first SVG in a widget
at its viewBox width in px, so a drawing authored in small units shows tiny.
