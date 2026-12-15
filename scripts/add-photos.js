#!/usr/bin/env node
// Finds an openly licensed lead photo for each place from Wikipedia / Wikimedia Commons and
// writes data/photos.js (window.PHOTOS = { placeId: {src, page, author, license, licenseUrl, title} }).
// Only public domain, CC0, CC BY and CC BY-SA images are kept. Existing entries are kept unless --refresh.
// Usage: node scripts/add-photos.js [--refresh] [--search]
// --search also looks up places that do not cite a Wikipedia article (slower; more API calls).
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), { execFileSync } = require("child_process");
const root = path.join(__dirname, ".."), out = path.join(root, "data", "photos.js");
const UA = "KarnatakaExplorerResearch/1.0 (static travel guide; photo credits)";
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

const CACHE = require("os").tmpdir() + "/ke-photo-cache.json";
let cache = {}; try { cache = JSON.parse(fs.readFileSync(CACHE, "utf8")); } catch (e) {}
function api(params) {
  const qs = Object.entries(Object.assign({ format: "json", formatversion: "2" }, params))
    .map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
  if (cache[qs]) return cache[qs];
  for (let i = 0; i < 40; i++) {
    try {
      const t = execFileSync("curl", ["-s", "-m", "40", "-A", UA, "https://en.wikipedia.org/w/api.php?" + qs], { maxBuffer: 5e7 }).toString();
      if (t.startsWith("{")) { sleep(2500); cache[qs] = JSON.parse(t); fs.writeFileSync(CACHE, JSON.stringify(cache)); return cache[qs]; }
    } catch (e) {}
    const wait = Math.min(300, 30 * (i + 1));
    process.stderr.write(new Date().toISOString() + " rate limited, waiting " + wait + "s\n");
    sleep(wait * 1000);
  }
  process.stderr.write("giving up on one request\n");
  return { query: {} };
}

const STOP = new Set("the of and a in at on temple temples sri shri lake falls fort hill hills park garden beach dam church mosque masjid museum national sanctuary wildlife district karnataka india bengaluru city town road betta kere gudi".split(" "));
const words = s => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(w => w.length > 2);
const sig = s => words(s).filter(w => !STOP.has(w));
function overlap(a, b) { const B = new Set(words(b)); return sig(a).filter(w => B.has(w)).length; }

// load places
const places = [];
for (const f of fs.readdirSync(path.join(root, "data", "districts")).filter(f => f.endsWith(".js")).sort()) {
  const adds = [];
  vm.runInNewContext(fs.readFileSync(path.join(root, "data", "districts", f), "utf8"), { KA: { add: o => adds.push(o) } });
  adds.forEach(d => (d.places || []).forEach(p => places.push({ p, district: d.id, dname: d.name })));
}
let existing = {};
if (fs.existsSync(out) && !process.argv.includes("--refresh")) {
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(out, "utf8"), ctx); existing = ctx.window.PHOTOS || {};
}

// 1. candidate article titles: Wikipedia sources that match the place name, else search
const cand = {};
for (const { p } of places) {
  if (existing[p.id]) continue;
  const wikis = (p.sources || []).map(s => s[1]).filter(u => /en\.wikipedia\.org\/wiki\//.test(u))
    .map(u => decodeURIComponent(u.split("/wiki/")[1].split("#")[0]).replace(/_/g, " "));
  const best = wikis.map(t => [t, overlap(p.name, t)]).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] > 0) cand[p.id] = best[0];
}
for (const { p, dname } of (process.argv.includes("--search") ? places : [])) {
  if (existing[p.id] || cand[p.id]) continue;
  const r = api({ action: "query", list: "search", srsearch: p.name + " " + (dname || "") + " Karnataka", srlimit: "3" });
  const hit = ((r.query && r.query.search) || []).find(h => overlap(p.name, h.title) > 0);
  if (hit) cand[p.id] = hit.title;
}
console.log("candidates:", Object.keys(cand).length);

// 2. every image used in each article (lead image remembered), 10 titles per call
const titles = [...new Set(Object.values(cand))], imgs = {}, lead = {};
const norm = t => t.replace(/^File:/, "").replace(/ /g, "_");
for (let i = 0; i < titles.length; i += 10) {
  const batch = titles.slice(i, i + 10);
  const r = api({ action: "query", prop: "images|pageimages", piprop: "name", imlimit: "max", redirects: "1", titles: batch.join("|") });
  const map = {}; (r.query.redirects || []).concat(r.query.normalized || []).forEach(x => { map[x.from] = x.to; });
  const byTitle = {}; (r.query.pages || []).forEach(pg => { byTitle[pg.title] = pg; });
  batch.forEach(t => { let k = t; for (let j = 0; j < 3 && map[k]; j++) k = map[k]; const pg = byTitle[k]; if (!pg) return;
    imgs[t] = (pg.images || []).map(x => norm(x.title)); if (pg.pageimage) { lead[t] = norm(pg.pageimage); if (!imgs[t].includes(lead[t])) imgs[t].push(lead[t]); } });
}
// 3. licence, author, size, date and categories for every candidate file, 50 per call
const BAD = /(map|locator|logo|seal|emblem|flag|icon|symbol|plan|diagram|chart|coat_of_arms|signature|commons-|wiki|edit-|question_book|ambox|padlock|portal|stub|disambig|location|india_karnataka|silhouette)/i;
const files = [...new Set([].concat(...Object.values(imgs)))].filter(f => /\.(jpe?g|png|webp)$/i.test(f) && !BAD.test(f));
const info = {};
const strip = s => String(s || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();
for (let i = 0; i < files.length; i += 50) {
  const r = api({ action: "query", prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "1600", titles: files.slice(i, i + 50).map(f => "File:" + f).join("|") });
  (r.query.pages || []).forEach(pg => {
    const ii = pg.imageinfo && pg.imageinfo[0]; if (!ii) return;
    const m = ii.extmetadata || {}, lic = strip(m.LicenseShortName && m.LicenseShortName.value);
    const free = /^(public domain|pd|cc0|cc by(-sa)?( [0-9.]+)?|cc-by(-sa)?-[0-9.]+)/i.test(lic) && !/\b(nc|nd)\b/i.test(lic);
    if (!free) return;
    const when = strip(m.DateTimeOriginal && m.DateTimeOriginal.value) || strip(m.DateTime && m.DateTime.value);
    const year = +((when.match(/(19|20)\d\d/) || [0])[0]);
    info[norm(pg.title)] = {
      src: ii.thumburl || ii.url, page: ii.descriptionurl, w: ii.width, h: ii.height, year,
      cats: strip(m.Categories && m.Categories.value),
      author: strip(m.Artist && m.Artist.value).slice(0, 120) || "Unknown author",
      license: lic, licenseUrl: (m.LicenseUrl && m.LicenseUrl.value) || ""
    };
  });
}
// score: sharp landscape photo, recent, good quality, relevant to the place; lead image as tie-break
function score(f, t, name) {
  const i = info[f]; if (!i || i.w < 1000) return -1;
  const r = i.w / i.h; if (r < 1.15 || r > 2.6) return -1;           // landscape only, no panorama strips
  let s = Math.min(i.w, 4000) / 1000;                                   // resolution, capped
  if (i.year >= 2018) s += 3 + (i.year - 2018) * 0.4; else if (i.year >= 2010) s += 1;
  if (/quality images|featured pictures|valued images/i.test(i.cats)) s += 3;
  s += Math.min(2, overlap(name, f.replace(/_/g, " "))) * 1.5;           // filename names the place
  if (lead[t] === f) s += 2.5;
  if (/(black_and_white|_b&w|sketch|drawing|painting|engraving|lithograph|1[89]\d\d_)/i.test(f)) s -= 4;
  return s;
}
// 4. assemble
const photos = Object.assign({}, existing);
let added = 0;
for (const { p } of places) {
  if (photos[p.id]) continue;
  const t = cand[p.id]; if (!t || !imgs[t]) continue;
  const exact = overlap(p.name, t) >= Math.max(1, Math.ceil(sig(p.name).length / 2));
  const best = imgs[t].filter(f => exact || lead[t] === f || overlap(p.name, f.replace(/_/g, " ")) > 0)
    .map(f => [f, score(f, t, p.name)]).filter(x => x[1] >= 0).sort((a, b) => b[1] - a[1])[0];
  if (!best) continue;
  const i = info[best[0]];
  photos[p.id] = { src: i.src, page: i.page, author: i.author, license: i.license, licenseUrl: i.licenseUrl, year: i.year || null, article: t };
  added++;
}
const body = "/* Openly licensed lead photos from Wikimedia Commons, matched to places via Wikipedia.\n   Generated by scripts/add-photos.js. Each entry credits the author and licence. */\nwindow.PHOTOS = " + JSON.stringify(photos, null, 1) + ";\n";
fs.writeFileSync(out, body);
console.log(`places: ${places.length}, with photo: ${Object.keys(photos).length} (added ${added})`);
