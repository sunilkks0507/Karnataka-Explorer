# Karnataka Explorer

A plain, practical guide to tourist places in every district of Karnataka, starting
with Bengaluru. It is the bigger sister of *Bangalore Explorer* and uses the same look.

Every place lists its timings, entry fee, best months, effort, distance from Bengaluru,
how to get there, practical tips, a **Check before you go** list where sources disagree,
and at least two sources. Five places also have long "deep guides" (Cubbon Park, Lalbagh,
Madhugiri, Kudremukh and Netravathi).

## View it

Open `index.html` in a browser, or turn on GitHub Pages for this repository
(Settings → Pages → deploy from the `main` branch, root folder). No build step and no
dependencies.

## Layout

- `data/districts/<district-id>.js`: one file per district (`KA.add({...})`). A large
  district can be split into `<district-id>--<part>.js` files that add more places.
- `data/guides/*.js`: the deep guides.
- `js/ka.js`: merges district data. `js/app.js`: the whole site (home, district, place
  and guide pages, search and filters). `css/site.css`: styles.
- `docs/DATA_SCHEMA.md`: the data format. `docs/RESEARCH_BRIEF.md`: how places are
  researched and fact-checked.

## Add or update a place

1. Edit or add a file in `data/districts/` following `docs/DATA_SCHEMA.md`.
2. `node scripts/validate.js` (must show 0 errors).
3. `node scripts/build-index.js` if you added a new file, so `index.html` loads it.

## Honesty note

Timings, fees and rules change often, and forest treks and waterfalls close for fire
risk, rain or works. Where a detail could not be confirmed it says "Not confirmed", and
where sources disagree the place's Check before you go list says who says what. Each
place shows the date it was last checked. Confirm locally before you travel.

## Photos

`data/photos.js` holds up to 5 openly licensed photos per place (public domain, CC0, CC BY, CC BY-SA), newest first, each credited on the place page. To refresh them:

```
node scripts/add-photos.js --refresh   # Wikipedia, Wikidata, Commons category + map search, Openverse
node scripts/filter-photos.js          # keep only photos whose file name names the place
node scripts/validate.js && node scripts/build-index.js
```

The Wikipedia API rate-limits cloud servers, so run `add-photos.js` from a home connection. Places with no suitable photo show an illustration instead.
