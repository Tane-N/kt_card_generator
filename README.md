# KT Card Generator

Editor for Kill Team datacards. A team is loaded from and saved to a single JSON file, images included,
and exported as a printable PDF. It runs entirely in the browser, so teams and images are never uploaded.

React + TypeScript + Vite + Mantine. Requires a current Node.js LTS.

NOTE: i vibecoded ts outta this thing, manage your expectations :p

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build to dist/
```

## Structure

| Path | Contents |
| --- | --- |
| `src/model/` | The team data, with no React: schemas and types (`team.ts`), starting values (`blanks.ts`), datacard sections (`datacards.ts`), reading and writing files (`teamFile.ts`, `imageFile.ts`), display formatting (`format.ts`) |
| `src/editor/` | The form. `TeamEditor.tsx` is the page, `fields.tsx` and `ListField.tsx` are the building blocks, the other components each edit one part of a team |
| `src/cards/` | The PDF export. `teamPdf.ts` lays out the pages, `operativesCard.ts`, `unitCard.ts` and `datacard.ts` draw the cards, `sides.ts` splits long ones over several sides, the rest are drawing helpers. |
| `src/icons/` | Icons printed on the cards |
| `src/theme.ts`, `src/styles.css` | Colours and component defaults |
| `sample-team.json` | Made-up team with instructions for an LLM, see below |
| `.github/workflows/deploy.yml` | Publishes the site, see below |

## Conventions

- `model/team.ts` is the single source of truth. Types are inferred from its schemas, never written by hand.
- `model/` does not import from `editor/` or `cards/`, and those two only meet in `useTeamFile.ts`.
- Editor components take a `path` into the team, such as `units.0.weapons.1`, and read the form from context.

## Printing

Cards are 63 × 88 mm, nine to an A4 page. Print at 100% / "actual size", not "fit to page".

Rules are always printed at full size. A card with more text than fits has an orange arrow in the bottom right corner,
and the rest goes on as many extra sides as it takes. These are packed a little tighter, and come right after the
front, so that a card and its back can be cut out as one piece and folded.

Rule texts, effects and descriptions understand a little formatting:

- `**bold**` makes text bold.
- A line starting with `- ` is a bullet, and every new line starts a new paragraph. Line breaks in the middle of a
  sentence, as in text copied from a PDF, are ignored.
- The team's own name is printed in orange capitals.

## Filling in a team with an LLM

Give an LLM `sample-team.json` together with the team's rules, and save its reply as a `.json` file. The icon next to
Load JSON downloads the sample. Load the reply in the editor, then add the images there. Anything the LLM could not
find in the rules is listed under `_missing` in its reply. Check that list before loading, because the editor ignores it
and leaves it out when the team is saved.

## Publishing

Every push to `main` builds the site and publishes it on GitHub Pages. This needs **Settings → Pages → Source** to be set
to **GitHub Actions** once. The build uses relative paths, so `dist/` also works in any folder of another web server.

## Adding a field

1. Add it to the schema in `model/team.ts`.
2. Give it a starting value in `model/blanks.ts`. The type checker points at the spot.
3. Add an input for it in the matching `editor/` component.
4. Draw it in `cards/unitCard.ts` or `cards/datacard.ts` if it belongs on the card.
5. Add it to `sample-team.json`, with an instruction if its meaning is not obvious.

Team files saved before the change will not load unless the new field has a `.default()` in the schema.

## License

The code is under the [MIT License](LICENSE). The fonts in `src/cards/fonts/` are under the SIL Open Font License, which
is included next to them. The icons are from [Tabler Icons](https://tabler.io/icons), under the MIT License,
copyright Paweł Kuna.

This is an unofficial fan project, not affiliated with or endorsed by Games Workshop. Kill Team and its rules, names and
artwork belong to Games Workshop and are not covered by the license.
