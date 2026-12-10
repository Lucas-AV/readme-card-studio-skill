# Options

Names and limits come from `node scripts/build.mjs --options`. This file says what they are for. Every option is optional.

## Contents

- [Only in the spec](#only-in-the-spec)
- [Every card](#every-card)
- [Project](#project)
- [Timeline](#timeline)
- [Stack](#stack)
- [Whole README](#whole-readme)
- [Colors](#colors)
- [Movement](#movement)
- [Space](#space)

## Only in the spec

| Option | Use |
|---|---|
| `type` | `project` (default), `timeline`, `stack` or `readme` |
| `template` | Starting look. Anything else you set wins over it |
| `palette` | Replaces the template's colors |
| `colors` | Changes single colors, see [Colors](#colors) |
| `motion` | `true` plays the movement made for the template, see [Movement](#movement) |
| `cards` | List of cards. Options outside the list apply to all of them. Each needs its own `file` |
| `image` | Project card logo: path to a PNG, JPG, WebP, GIF or SVG up to 500 KB, relative to the spec. It is embedded in the card |
| `fontFile` | Path to a TTF, OTF or WOFF, relative to the spec. Used for titles; set `"bodyFont": "custom"` to use it for the text too |

## Every card

- **Files:** `folder` (default `assets`), `file` (name without extension), `readmeWidth` (`auto`, `100%`, `49%` for two per row, `32%` for three per row), `alt` (made from the text when empty), `url` (what the card opens).
- **Size:** `width`, `height` (minimum; the card grows with the text), `pad`, `gap` (between texts). GitHub shows READMEs about 840 px wide: use 840 for a full row, 420 for two per row, 280 for three. With `49%` or `32%` the cards stay side by side on phones and their text gets very small; for text that matters there, use `auto` with a `width` of 410 for two or 270 for three, and they stack. Most templates set `readmeWidth`, so write it yourself when it matters.
- **Frame:** `radius`, `borderWidth`, `borderStyle` (`solid`, `accent`, `gradient`, `dashed`), `bar` (color bar on one side) with `barSize`, `windowBar` (three dots on top).
- **Background:** `fill` (`solid`, `gradient`, `none`), `angle` of the gradient, `pattern` with `patternOpacity`. Keep patterns under 0.25 so text stays readable.
- **Letters:** `titleFont`, `titleWeight`, `bodyFont`, `bodyWeight`, `lineHeight`, and sizes `titleSize`, `descSize`, `metricSize`, `stackSize`, `kickerSize`. `kickerUpper` and `kickerSpacing` style the small category label.

## Project

Text: `kicker` (small label on top), `title`, `desc`, `metric` (highlighted line), `stack` (technologies, as plain text), `cta` (button text; the whole card is the link, through `url`).

Look: `align` (`left`, `center`), `ctaStyle`, `ctaPos`, `ctaRadius`, `ctaSize`, `imageSize`, `imageRadius`.

## Timeline

`title` and `items`, newest first: `role`, `org`, `date`, `desc`. Any of them can be left out.

Look: `marker` (`dot`, `ring`, `square`, `diamond`, `number`, `none`), `itemBox` (box around each entry), `dateSide` (`right`, `under`), `itemGap`, `itemSize` (size of the role), `underline` (short line under the title).

`flow` puts the entries side by side instead of in a list, the oldest first: `across` is a route with a planet for each entry, `stars` is a star chart with a real constellation for each one. Pick the constellation with `figure` on the item: `carina` (a ship's keel), `auriga` (the charioteer), `gemini` (the twins), `orion` (the hunter), `cassiopeia` (the queen) or `dipper` (the Big Dipper). It suits two to four entries with short texts; when an entry gets under 150 px, the list is used. `marker`, `itemBox` and `dateSide` do not apply, and `space` draws nothing more.

## Stack

`title` and `groups`: `name` and `techs`, separated with commas.

Look: `stackStyle` (`text`, or tags: `outline`, `tint`, `solid`) with `chipRadius`, `labelSide` (`left`, `top`), `itemGap`, `underline`.

Two more styles for a space theme: `worlds` puts a planet, a star, a black hole and so on beside each category, and `stars` makes each category a constellation with a star for each tech. The first tech of each category is the brightest star, so put the main one first.

## Whole README

Sections, in the order they start:

| Section | Options |
|---|---|
| `banner` | `title` (name), `desc` (one line) |
| `links` | `links`: `label`, `url`. Up to 8 buttons |
| `metrics` | `metrics`: `value`, `label`. Up to 4 |
| `about` | `about` |
| `projects` | `projectsTitle`, `projects` (the same text options as a project card, with `url`), `perRow` (`"1"`, `"2"`, `"3"`), `shown` (how many stay visible), `moreTitle` (title of the folded rest) |
| `timeline` | `timelineTitle`, `items` |
| `stack` | `stackTitle`, `groups` |
| `text` | `markdown`: free Markdown, for install steps, badges or pictures of your own. Writing it is enough to show it |
| `contact` | `contact`: closing line. The link buttons are repeated below it |

A section with nothing in it does not appear. To reorder or hide sections, list them in `sections`; the ones you leave out follow in their usual order:

```json
"sections": [{ "id": "banner", "on": true }, { "id": "projects", "on": true }, { "id": "text", "on": true }, { "id": "metrics", "on": false }]
```

Sizes inside a README are fixed so that the cards line up. The look options (template, colors, fonts, frame, background) and the `marker`, `stackStyle`, `align` and `cta…` options apply to all of it.

## Colors

`colors` has `dark` and `light`, for the two GitHub themes. Set both, because readers use both. Roles: `bg`, `bg2` (end of the gradient), `border`, `title`, `desc`, `kicker`, `metric`, `stack`, `accent` (button, markers, texture).

```json
"colors": { "dark": { "accent": "#7ee2a8", "metric": "#7ee2a8" }, "light": { "accent": "#116b3a", "metric": "#116b3a" } }
```

A brand color that works on dark is usually too light for the light theme: use a darker shade there. The script warns when contrast is under 4.5.

## Movement

`"motion": true` is enough: each template has its own pair. To mix, set the two by hand:

- `textMotion`, how the title comes in (the other texts only fade in with it): `none`, `fade`, `rise`, `slide`, `wipe` (written left to right), `focus`, `letters`, `type` (typed, with a cursor), `draw` (outline first), `flicker` (a sign switching on), `wave`.
- `cardMotion`, what happens around the text: `none`, `trace` (border drawn), `scan`, `breathe`, `ripple`, `spark`, `sheen`, `pop`, `line`, `load`, `twinkle`, `orbit` (lights around the border), `guides`, `sun`, `curtain`, `doodle` (hand-drawn underline), `tide`.
- `motionLoop`: `true` repeats the card movement forever; the text still comes in once. It pulls attention away from reading, so use it only if the user asks, and on one card rather than a whole page. `pop` and `curtain` never repeat, but a `space` picture on the same card does.

In a whole README the link buttons stay still and the small cards only animate their text. Cards start when the page loads, so one far down the page may have finished before the reader gets there. To check the final look without waiting, open the preview and let it play for five seconds.

## Space

`space` draws something in the bottom right corner, under the text, in the card's own colors: `star`, `blackhole`, `planet`, `rings`, `system`, `moon`, `eclipse`, `pulsar`, `supernova`, `binary`, `galaxy`, `constellation`, `meteors`, `satellite`. `comet` crosses the whole card instead. The second color is `kicker`.

It is a still picture until the card has a `textMotion` or `cardMotion`, and it adds to them: `"cardMotion": "pop", "motionLoop": true` brings the card in once and keeps the planet turning. In a set, give each card a different one that fits its subject.

A description beside the picture gets narrower to stay clear of it. Cards under about 400 px have no room for that, so keep their descriptions to two lines. On a `timeline`, dates and long texts on the right can meet the picture.
