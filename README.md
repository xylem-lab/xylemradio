# XylemRadio

A climate information board for radio presenters in Karamoja, Uganda.

Forecasts for the region already exist. What is missing is the last mile: getting
a forecast to a presenter in a form they can read on air in thirty seconds, in a
language their audience speaks. This is a working prototype of that board.

## What it does

Fifteen standing readings cover drought level by district, the seasonal rain
forecast, flood preparedness, livestock, hunger figures and the government
drought declaration. Each one is
written as a short on-air message: a headline, the place, one line of what it
means, and one action a listener can take.

- **Reading time on every message**, because presenters have roughly thirty
  seconds a slot.
- **One press to broadcast** to the presenters' WhatsApp group. Nothing is
  automated across that gap; an operator relays each alert by hand, so the board
  leads with what has not gone out yet.
- **A map and an alert rail**, filterable by district and by category.
- **Readings go stale on a weekly cycle.** A standing drought is not finished
  because it was broadcast once; it goes out again next week while it still holds.

## Language

The messages are authored in English. Ngakarimojong is the language most of the
audience actually speaks, and almost none of it is written down for this kind of
material.

The board handles that in two layers:

1. **Machine translation** by [Sunflower](https://sunflower.sunbird.ai), from
   Sunbird AI in Uganda, which covers Karamojong (`kdj`).
2. **A glossary correction pass** that substitutes 34 climate terms agreed at
   local translation workshops back into the output.

The second layer is not optional polish. Measured across all fifteen readings,
the model used a workshop-agreed term **zero times out of eight opportunities**.
It is internally consistent, it has simply settled on different vocabulary than
the workshops did. `applyGlossary()` in `js/ngakarimojong.js` puts the agreed
terms back, preserving the case of what it replaced.

Speaker-written text always wins over the machine file where it exists. None
exists yet, which is the next thing this project needs.

Translations in `js/machine-ngk.js` are machine-generated and have not been
checked by a speaker.

## Running it

```bash
python3 serve.py
```

Then open http://localhost:8788. No build step, no dependencies, no bundler.
Plain HTML, CSS and JavaScript.

## Design system

The board follows a token-based design system with automated gates: colour
literals live only in `css/tokens.css`, control heights resolve to three tiers,
anything under 44px carries a touch boundary, and no em dashes reach the screen.
`DESIGN.md` documents the reasoning.

## Sources

Readings are drawn from ICPAC seasonal outlooks, IPC acute food insecurity
figures, Uganda government declarations and local reporting including Daily
Monitor and Karamoja News. The seasonal rain maps come from the
[East Africa OND forecast](https://bensonkenduiywo.github.io/EA_OND/#uganda).

Each reading carries its own source line, and the board shows it.

## Status

Prototype. Not in production use.
