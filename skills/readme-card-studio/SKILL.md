---
name: readme-card-studio
description: Builds polished GitHub READMEs out of SVG cards with matching dark and light versions - single project cards, a career timeline, a tech stack card, or a whole profile or project README with banner, link buttons, numbers and project grid. Use this whenever the user wants to create, redesign, beautify or update a GitHub README or profile page (the username/username repository), asks for project cards, a banner, "make my README look better", "deixa meu README mais bonito", or a visual way to show experience, projects or technologies in Markdown, even if they never say "card" or "SVG". Also use it when the user shares a link from lucas-av.github.io/readme-card-studio. Do not use it for plain text documentation edits such as fixing install steps.
license: MIT
compatibility: Needs Node.js 18.17 or newer. No packages to install and no network access.
---

# Readme Card Studio

Write a small JSON spec, run one script, get SVG files in a dark and a light version plus the README code that lets GitHub pick between them. Text becomes vector outlines, so cards look the same everywhere.

Never write the cards themselves by hand. The script measures text with the real font, so cards grow instead of overflowing, and it checks contrast and links. A small drawing to go inside a card is welcome, see step 2.

`build.mjs` below means `scripts/build.mjs` inside this skill's folder. Use its full path.

## 1. Find out what is true

A README speaks for a real person or project, so every word must come from them.

- Read what exists first: the current README, the manifest (`package.json`, `pyproject.toml`...), the repository's description, files the user pointed to.
- Do not invent numbers, employers, dates or links. If a number would help and you have none, ask, or leave the field out: empty fields simply do not appear.
- Write in the language of the user's README.

## 2. Pick what to build

| The user wants | `type` |
|---|---|
| To highlight one or a few projects | `project` (several at once with `cards`) |
| Experience or education | `timeline` |
| Technologies by category | `stack` |
| A header and selling points for a library or app | `project` cards: a wide one (`width` 840, `readmeWidth` `100%`) with the name and tagline, then one small card per point |
| A whole page, usually a profile | `readme` |

For the look, choose one `template`, and change `palette` or fonts only with a reason:

- **calm**: `classic`, `terminal`, `banner`, `compact`, `bare`, `window`, `blueprint`
- **vivid**: `poster`, `centered`, `spine`, `sunset`, `bold`
- **playful**: `cosmos`, `neon`, `notebook`, `tide`

Match the subject: `terminal` or `window` for developer tools, `bold` for something loud, `classic` when in doubt. Use the same template for every card in one README so they read as a set.

Cards are still unless you add `"motion": true`, which plays the movement made for that template: `terminal` types its title, `cosmos` twinkles, `notebook` underlines by hand. Use it when the user asks for something animated or lively, or offer it in one line; do not turn it on silently. It plays once, stops within five seconds, and people who set their system to reduce motion see the finished card.

For a space theme, `space` draws a planet, an eclipse, a comet and others in the corner of a card, see `references/options.md`. A timeline (`flow`) and a stack (`stackStyle`) have space versions too.

A template alone looks like everybody else's. Add one thing that belongs only to this subject: the project's own colors through `colors`, its logo, or a simple drawing you make as an SVG without text (a route for a delivery tool, a grid for a table library) and pass to a project card as `image`.

## 3. Write the spec

Save it in the user's repository as `readme-cards.json`, so the cards can be rebuilt when something changes. Only set what you need.

Several project cards, sharing a look:

```json
{
  "template": "terminal",
  "readmeWidth": "49%",
  "cards": [
    { "file": "project-api", "kicker": "Open source", "title": "Fast API", "desc": "What it does and who it is for, in one or two sentences.", "metric": "12k downloads a month", "stack": "Go · PostgreSQL", "cta": "Live demo ↗", "url": "https://example.com" },
    { "file": "project-cli", "title": "Tiny CLI", "desc": "...", "stack": "Rust" }
  ]
}
```

A whole README:

```json
{
  "type": "readme",
  "template": "classic",
  "title": "Ana Souza",
  "desc": "Backend developer",
  "links": [{ "label": "Portfolio", "url": "https://example.com" }, { "label": "Email", "url": "mailto:ana@example.com" }],
  "metrics": [{ "value": "40+", "label": "clients served" }],
  "about": "Two or three sentences.",
  "projectsTitle": "Projects",
  "projects": [{ "title": "Fast API", "desc": "...", "stack": "Go", "cta": "Code ↗", "url": "https://example.com" }],
  "timelineTitle": "Experience",
  "items": [{ "role": "Backend developer", "org": "Company", "date": "2023 – present", "desc": "One result." }],
  "stackTitle": "Stack",
  "groups": [{ "name": "Backend", "techs": "Go, PostgreSQL, Redis" }],
  "contact": "Let's talk?"
}
```

With exactly three projects, set `"perRow": "3"` so none is left alone. Anything the cards do not cover goes in `markdown`, which appears just before the contact line.

Some READMEs have blocks that an action rewrites, such as latest posts, between comments like `<!-- BLOG-POST-LIST:START -->` and `<!-- BLOG-POST-LIST:END -->`. Put the whole block in `markdown`, comments included. When you build again with `--force`, the script keeps what the README has there now, not the old copy in the spec.

A single `timeline` card takes `title` and `items`; a single `stack` card takes `title` and `groups`.

Read `references/options.md` for section order, folding extra projects, colors, logos, your own font and sizes. `node build.mjs --options` lists every option with its limits.

A card opens one link. When a project has a demo and a repository, use the one a visitor wants first, usually the demo, and put the other in the README as a normal link: an address written on a card cannot be clicked.

Short text looks best: titles up to 4 words, descriptions up to 2 sentences, highlights that are one concrete fact. Give every project a description: a card with only a title looks empty. When the current README has nothing but names, read the projects themselves or ask.

Emoji are not in the fonts. Leave them out, or use a logo file through `image`.

## 4. Build and look

```sh
node build.mjs readme-cards.json --out <repository> --preview <temporary folder>/preview.html
```

The script writes `assets/*.svg`. Wrong option names or values stop it with a message that says what is accepted. Fix every `Warning:` line too: each one is something a reader would notice, such as text that is hard to read.

Then look at the result. If you can open a browser or take screenshots, open the preview, which shows both GitHub themes side by side. Free Markdown shows there as plain text; GitHub will format it. If you cannot look, give the user the path. Check that no description is much longer than its neighbors and that the page opens with what matters most.

## 5. Put it in the README

- **Cards:** paste the printed code where it belongs, and keep the rest of the README as it was. To put something between cards, such as badges under a header, split the code into two `<p align="center">` blocks. Keep each `<picture>` on its one line, or GitHub separates the link from the picture.
- When a header card replaces the `#` title, do not repeat the same words right below it. Keep the other headings as text, because links point to them.
- **Whole README:** when a `README.md` already exists, the script leaves it alone and writes `README.generated.md`. Compare the two and carry over anything that would be lost, such as install steps, badges or licenses (free Markdown goes in the `markdown` option). Use `--force` only after the user agrees to replace it, then delete `README.generated.md`.
- The SVG files must be committed with the README, or the pictures will be broken. They hold the spec of the card, and `README.md` holds the one of the page in a comment at the end; keep that comment, since it is what lets the page be opened and edited again. Do not commit or push unless the user asked for it.
- A profile page is the `README.md` of a public repository named after the username.

Finish by telling the user which files are new, including `readme-cards.json`, and giving the "Adjust by hand" link the script printed (one per card when there are several). It opens the same card in the [studio](https://lucas-av.github.io/readme-card-studio/), where they can change anything visually. The text of the card is inside that link, so treat it as private if the content is.

## Coming back from the studio

When the user sends a studio link, turn it into a spec and rebuild:

```sh
node build.mjs --from-link "<link>" > readme-cards.json
```

When there is no link and no `readme-cards.json`, the files themselves have the settings: `--from-file assets/card.svg` prints the spec of one card, and `--from-file README.md` the spec of a whole README made here. Use it to change a card without guessing how it was made. A README with several single cards has one spec per SVG.

If `readme-cards.json` already exists, write to another file and merge, because this replaces it. To add more cards in the same style, keep the look options at the top level, move the text ones (`kicker`, `title`, `desc`, `metric`, `stack`, `cta`, `url`) into the first entry of `cards`, and give every entry its own `file`.

Uploaded logos do not travel in links, though an SVG has its own. Uploaded fonts travel in neither. Ask for the files and set `image` or `fontFile`.
