# Arcana Intelligence

The portal page of Arcana Intelligence, an independent, student-led research
collective studying embodied intelligence and agents.

Plain HTML, CSS and JavaScript. There is no build step: GitHub Pages serves the
repository root as it is.

## Preview locally

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

## Layout

```
index.html              the page, including the inline SVG sprite
assets/css/style.css    all styles
assets/js/main.js       hero cut and wheel, ticker, the draw, flips, menu
assets/img/             emblem.svg, favicon.svg (generated)
assets/fonts/           Newsreader and Jost, self-hosted
tools/gen_emblem.py     draws the emblem, the wheel, the card art and the favicon
```

## Sections

| Section | What it is |
| --- | --- |
| Hero | Night and paper halves cut on one diagonal; a slow wheel carries the 22 numerals and 8 moons |
| Manifesto | Three lines, then the draw: a wheel of the 22 cards turns, three come out, and a key idea takes the stage in front of them |
| Principles | A three-card spread: The Hermit, Justice, The Star |
| The Arcana | The portal menu, one row per sub-site |
| Join | The Fool, card zero |

## Opening a card (adding a sub-site)

Each row of the menu in the `#arcana` section is one sub-site.

1. In `index.html`, find the row in `<ol class="menu">`. For a sealed row,
   remove the `menu__row--sealed` class and fill in the numeral, title and
   arcana name.
2. Replace its `<button type="button" class="menu__item">` with
   `<a class="menu__item" href="https://…">` and set the status text to `Open`.
3. Point its `data-card` at a card in `<div class="stage">`. To give it its own
   card face, add a `glyph_…()` function and a `symbol(…)` entry in
   `tools/gen_emblem.py`, then add a matching `<div class="card">`.
4. Set `data-num` on the row to its numeral; it is shown very large behind the
   list while the row is selected.
5. When the number of rows changes, update `--n` on the `<ol>`, `--i` on each
   row, and the `/ 05` total in `.stage__count`.

## Editing the draw

Each idea on the stage is one `<article class="deal__set">` in `index.html`:

- `deal__word` is the word shown large. Put each line in its own `<span>`, and
  set `--fs` on the article to scale a short word up.
- `deal__text` is the sentence under the cards.
- `deal__cards` lists the three cards. `data-i` is the card's number (0 to 21)
  and `data-key` is the word printed on its label.
- `data-center` is the card the wheel stops on; pick one in the middle of the
  three so all of them are in view.

Add a matching button to `deal__tabs` for each article. Card colours come from
the `STOPS` scale in `main.js`, and the landing positions from `LANDINGS`.

## Regenerating the artwork

```sh
python3 tools/gen_emblem.py
```

This rewrites `assets/img/emblem.svg` and `assets/img/favicon.svg`, and replaces
the sprite between the `sprite:start` and `sprite:end` markers in `index.html`.
The drawings use `currentColor` plus `--em-orbit`, `--em-moon` and `--em-paper`,
so the same artwork works on paper and on indigo.

## Fonts

[Newsreader](https://fonts.google.com/specimen/Newsreader) and
[Jost](https://fonts.google.com/specimen/Jost), both under the SIL Open Font
License 1.1.
