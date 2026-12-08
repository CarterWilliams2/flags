# Flags

A small static site for memorizing country flags (built with GeoGuessr in mind).

Modes, all filterable by continent and by smaller regions (Central America, Caribbean, Middle East, Balkans, Nordic countries, Southeast Asia, West Africa, the EU and more). Regions can overlap, and a flag is in the game if it is in any ticked group. The region lists are `REGIONS` in `app.js`.

- **Type it**: see a flag, type the country. Common alternate names are accepted, case and accents ignored.
- **Multiple choice**: see a flag, pick from four countries (distractors come from the same continent).
- **Match**: pair N flags with N country names.
- **Master quiz**: every selected flag on one page with a box under each, Sporcle style, with a timer.

Open `index.html` directly or serve the folder with any static host. There is no build step.

## Deploys

Every merge to `main` deploys the site to GitHub Pages through `.github/workflows/deploy-pages.yml`. It can also be run by hand from the Actions tab. In the repository settings, Pages > Build and deployment > Source must be set to "GitHub Actions".

## Data

- Flags: [flag-icons](https://github.com/lipis/flag-icons) 4:3 SVGs (MIT), copied into `flags/`.
- Names, alternate spellings and regions: [world-countries](https://github.com/mledoze/countries) (ODbL), reduced into `data/countries.js`.

The set is the UN members plus Kosovo, Taiwan, Palestine, Vatican City, and territories with their own flag that appear in GeoGuessr (Greenland, Faroe Islands, Hong Kong, Puerto Rico, Guam, and so on). Territories can be switched off on the home page.

A second toggle limits every mode to the 122 places with regular official Street View coverage in GeoGuessr. The list is `GEOGUESSR` in `tools/build-data.mjs`, taken from [GeoHints](https://geohints.com)' common and uncommon countries (checked November 2026). Rare-coverage countries are left out, and Réunion, Svalbard and Saint Pierre and Miquelon are not in the set. Coverage changes, so the list needs an occasional recheck.

To regenerate the data, or to change which entries or alternate names are included, edit `tools/build-data.mjs` and run:

```
npm install
npm run build-data
```
