# XylemRadio Desk — design decisions

Built on the Jeevy / Ferrum design system. Where this project departs from it,
the departure is named and argued below. `scripts/check_compliance.py` enforces
the parts that can be checked mechanically.

---

## 1. What this screen is for

A radio presenter in Karamoja has a five-minute segment, often in
Ngakarimojong, with listeners calling in. They need three things in this
order: what is happening, what to say, and an answer if someone asks what a
word means. Everything else is in their way.

That is why the layout is a reading column and a card stack, not a dashboard.

---

## 2. What the design system gives us, unchanged

| Contract | How it lands here |
| :--- | :--- |
| Monotonic surface ladder | chrome, surface, elevated, hover, active. Depth is lightness, never a drop shadow. |
| Three-tier shape contract | app chrome and the map square-ish (`--radius-none` on chrome), controls and fields 4px, cards and panels 6px, counts full. |
| Control ladder 36 / 32 / 28 | every button. There is no fourth tier; gate X1 fails one. |
| Chip contract | 20 / 24 / 32, label 12px **regular**, borderless, 4px corner. Chips are deliberately off the button ladder (gate X5). |
| Count badge | 18 / 22 / 30, `--radius-full`, tabular Inter. Never hand-rolled, never nested in a chip. |
| 16% soft tints | every `-soft` token. |
| 44px glove-touch boundary | any pressable thing under 44px carries the `::after` (gate X3). |
| No dashed or dotted borders | gate X2. Glossary words use an inset box-shadow hairline instead. |
| No monospace | figures set in Inter with `font-variant-numeric: tabular-nums`. |
| Zero em dashes | gate X9. |
| Terracotta split by job | `--primary` fills, `--primary-mark` draws lines, `--link` is link text. |
| Selected nav row | `--nav-selected-bg` / `--nav-selected-ink`, the 8% terracotta wash. Not a raised tile. |
| Inset rule | every row, cell and tinted area keeps 8px above and below, 12px at the sides. |

---

## 3. Where this branches, and why

### 3.1 A read-aloud type tier
Jeevy tops out at 38px for a cover headline and 13px for body, because nothing
in a fab-shop OS is spoken. This product is nothing else. `--text-air` is
23–28px fluid on 1.58 leading: large enough to read off a screen at arm's
length without losing your place mid-sentence.

### 3.2 A serif for the words, a grotesk for everything else
Source Serif 4 for the script, Inter for the interface and every figure. Not
decoration: the presenter never has to work out whether something on screen is
to be spoken or is a label. Script is serif, interface is not.

### 3.3 The drought scale aliases the status families
Three readings plus an absence. Rather than invent four hues, the domain layer
in `tokens.css` points at the semantic families the portal already ships:

```
moderate -> error      the harm
mild     -> warning    the caution
normal   -> success    the clear state
unstated -> neutral    an absence of information, so never a hue
```

A status hue names a condition, and these are conditions. Moving the palette
off terracotta later means editing the primitives at the top of `tokens.css`;
nothing else changes.

---

## 4. The map

**Its job** is to answer "where is this district", and to show the pattern
across the region at a glance. It is a **panel**, not a canvas.

The first build made it a full-bleed background. Three things went wrong and
all three are instructive:

1. **`preserveAspectRatio="xMidYMid slice"`** on a 1000x1926 portrait viewBox
   in a landscape window zooms to fill, which cropped seven of the nine
   districts. It is now `meet`: the whole region is always visible.
2. **Labels were sized in user units.** With the viewBox 1000 wide inside a
   ~300px panel, a label written as 19 renders at roughly 3x that. `sizeLabels()`
   now solves for the rendered scale and writes back the size that lands at
   11px on screen, recomputed on resize.
3. **`fill-opacity: .5`** on saturated status hues across a whole viewport is a
   wash, not terrain. Resting fill is now `--map-fill-rest` (0.14); only the
   focused district comes up to 0.52.

**It does not zoom.** A nine-district region fits whole at any panel size, so
panning a map that already fits is motion for its own sake. Focus is carried by
fill, stroke and label weight.

---

## 5. The card stack

Two kinds of card share one stack and are told apart by their **mark**, never
by their place:

- **update** — something arrived. Unread dot. Opening it clears the dot.
- **condition** — a district reading. Pinned. Opening it clears nothing.

That split is the product, not a style choice. Karamoja is rated *act now* all
season. If a district were a notification it would read as "done" on day two
and the screen would be empty while two districts were still in moderate
drought — exactly the failure Catherine named: no new news is not the same as
no news.

### The nested-button bug

The first build put the action inside the card trigger:

```html
<button class="card">   …   <button class="go">Read it on air</button>   </button>
```

Nesting one interactive control inside another is invalid HTML. The parser
closes the outer `<button>` at the inner tag, so the card broke open and the
action escaped it onto the canvas. This is banned in the portal's own rules and
I did it anyway.

The fix is structural rather than remembered. `C.disclosure()` is now the only
way to build an expandable card, and it emits the trigger and the panel as
**siblings**, with the action inside the panel. Gate X4 scans for static
nesting; gate X8 forbids any file but `components.js` from writing an
interactive tag at all, which is what makes the first guarantee hold.

---

## 6. Honesty, as an interface problem

Five places where the design refuses to be smoother than the data.

1. **Two districts carry no reading.** The script's counts are complete (2
   moderate, 4 mild, 3 normal) but it names only five districts. Abim and
   Karenga are one mild and one normal and nothing says which. They are
   `unstated`, greyed on the map, and their card tells the presenter to give
   the regional picture and not invent a district reading on air.
2. **The legend prints "3 of 4".** The script's regional counts are complete
   (2 moderate, 4 mild, 3 normal) but it names only five districts, so one
   mild and one normal cannot be placed. The legend shows what is on the map
   against what the script states, rather than quietly printing one number
   and letting four coloured districts sit under a badge reading 4.
3. **Every figure carries its source.** `C.stat` takes a `cite` and the card
   panels print the citation beside each action. The script cites every number
   inline; a tile that dropped the citation would be less honest than the
   thing it is summarising.
4. **The caveat is a surface, not a footnote**, phrased as something to say out
   loud: these are an analysis, not an official government forecast.
5. **The Ngakarimojong button is deliberately disabled** and says why. An
   unchecked machine translation going to air is precisely the failure the
   broadcaster workshop existed to prevent.

---

## 7. Components

`js/components.js` is the local stand-in for `@/shared/components`. Vanilla
HTML has no import graph, so adoption is enforced by gate X8: a file that
writes `<button`, or a `chip`/`card`/`badge` class of its own, fails.

`button · chip · badge · card · disclosure · navItem · defRow · factRow ·
stat · mark · pin · meter · icon · segmented · toolbar`

`index.html` contains **no `<button>` at all**. It is containers with ids; the
chrome, the toolbar and the nav are rendered from the factory, which is what
lets the gate be strict rather than advisory.

Icons follow the five Phosphor tiers (12 / 14 / 16 / 20 / 24) and always state
a weight.

---

## 8. Motion

One curve (`--ease`, Jeevy's ease-out-expo) and three durations (150 / 300 /
420ms). Cards settle in sequence 40ms apart; panels fade. Nothing loops.
Everything is disabled under `prefers-reduced-motion`.

No parallax, no scroll-triggered reveals. Someone is about to speak off this.

---

## 9. Structure

```
01-natgeo-radio/
  README.md                 the project: grant, region, constraints, sources
  brief.md                  research notes and references
  scripts/check_compliance.py   the gate (11 rules, all self-tested)
  prototype/
    index.html              containers only, no controls
    css/tokens.css          the only file holding a colour literal
    css/components.css      the shared primitives
    css/desk.css            Desk layout
    css/app.css             shell and reader layout
    js/components.js        the component factory
    js/data.js              Karamoja, transcribed from the broadcast scripts
    js/geo.js               nine district boundaries, projected
    js/desk.js              the Desk
    js/app.js               the reader
    DESIGN.md
```

`js/data.js` and `js/geo.js` are the only files that change when another
region is added. That is the point: the next region is data, not a rebuild.

---

## 10. Not done yet

- **Only Karamoja**, and only from the two scripts in `Radio Transcripts`.
- **Nothing is live.** Figures are transcribed as broadcast, not fetched.
- The script wording is the project's own; the district readings still need
  Gordon and a working presenter to check before anyone trusts them.
- **No print stylesheet.** If presenters print this, it needs one.
- The six stations are not on the map, because nobody has said where they are.
