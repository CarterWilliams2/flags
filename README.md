# Flags

A small static site for memorizing country flags (built with GeoGuessr in mind).

Modes, all filterable by continent:

- **Type it**: see a flag, type the country. Common alternate names are accepted, case and accents ignored.
- **Multiple choice**: see a flag, pick from four countries (distractors come from the same continent).
- **Match**: pair N flags with N country names.
- **Master quiz**: every selected flag on one page with a box under each, Sporcle style, with a timer.

Open `index.html` directly or serve the folder with any static host (GitHub Pages works as is). There is no build step.

## Data

- Flags: [flag-icons](https://github.com/lipis/flag-icons) 4:3 SVGs (MIT), copied into `flags/`.
- Names, alternate spellings and regions: [world-countries](https://github.com/mledoze/countries) (ODbL), reduced into `data/countries.js`.

The set is the UN members plus Kosovo, Taiwan, Palestine, Vatican City, and territories with their own flag that appear in GeoGuessr (Greenland, Faroe Islands, Hong Kong, Puerto Rico, Guam, and so on). Territories can be switched off on the home page.

To regenerate the data, or to change which entries or alternate names are included, edit `tools/build-data.mjs` and run:

```
npm install
npm run build-data
```
