# Readme Card Studio skill

An agent skill that builds GitHub READMEs out of SVG cards. Ask your AI agent for a project card, a career timeline, a tech stack or a whole profile page, and it writes the files in a dark and a light version, ready to commit.

It uses the same engine as [Readme Card Studio](https://github.com/Lucas-AV/readme-card-studio), the [online editor](https://lucas-av.github.io/readme-card-studio/). Every card the agent makes comes with a link that opens it there, so you can finish it by hand, and a card made there can go back to the agent.

## Install

It needs Node.js 18.17 or newer, and nothing else.

**Claude Code**, as a plugin:

```
/plugin marketplace add Lucas-AV/readme-card-studio-skill
/plugin install readme-card-studio@readme-card-studio
```

**Any agent that reads `SKILL.md` files:** copy the folder `skills/readme-card-studio` into the agent's skills folder. For Claude Code that is `~/.claude/skills/` for every project, or `.claude/skills/` for one.

## Ask for it

- "Make my GitHub profile README look good. My projects are in this folder."
- "Add cards for these three projects to the README, two per row."
- "Turn my experience into a timeline card, something that looks like a terminal."
- "Make the cards move a little."
- "I changed the card here, update the README: (studio link)"
- "Change the colors of the card in assets/card.svg."

## Use it without an agent

```sh
node skills/readme-card-studio/scripts/build.mjs readme-cards.json --out . --preview preview.html
node skills/readme-card-studio/scripts/build.mjs --options
```

The spec is described in [`references/options.md`](skills/readme-card-studio/references/options.md).

## What it does on your computer

The script reads the spec, plus the logo and font files it names. It writes the SVG files, the preview you ask for and, for a whole README, `README.md`. It does not replace an existing `README.md` unless told to with `--force`. It makes no network requests.

The settings of each card are saved inside its SVG, and those of a whole README in a comment at the end of `README.md`, so they can be opened and edited later. The text of hidden sections is left out.

The "adjust by hand" link holds the text of your card after the `#`, a part that browsers do not send to servers. Anyone you give the link to can read it.

## Development

```sh
node --test
node tools/sync-engine.mjs ../readme-card-studio   # bring in a new version of the engine
```

`skills/readme-card-studio/engine` is a copy. Change the engine in [readme-card-studio](https://github.com/Lucas-AV/readme-card-studio), then sync.

## License

MIT. Fonts are under the SIL Open Font License (see `engine/fonts/OFL-*.txt`), and opentype.js is under the MIT license (see `engine/vendor/`).
