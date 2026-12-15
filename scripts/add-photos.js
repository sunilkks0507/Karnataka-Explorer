#!/usr/bin/env node
// Collects up to 5 openly licensed photos per place, newest and sharpest first, and writes
// data/photos.js: window.PHOTOS = { placeId: [ {src, page, author, license, licenseUrl, year, from}, ... ] }.
//
// Sources, in order:
//   1. the place's Wikipedia article: its images, Wikidata item (P18 image, P373 Commons category, P625 coordinates)
//   2. Wikimedia Commons: the place's category (newest uploads first) and photos taken within 800 m
//   3. Openverse (Creative Commons search across Flickr and other collections) when a place still has none
// Only public domain, CC0, CC BY and CC BY-SA are kept (no NC/ND). Every photo keeps author + licence for credits.
//
// Usage: node scripts/add-photos.js [--refresh] [--no-search] [--no-openverse] [--only=id1,id2]
// Progress is cached in <tmp>/ke-photo-cache.json, so an interrupted run resumes where it stopped.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), os = require("os"), { execFileSync } = require("child_process");
const root = path.join(__dirname, ".."), out = path.join(root, "data", "photos.js");
const UA = "KarnatakaExplorerPhotos/2.0 (static travel guide; credits every photo)";
const ARGS = process.argv.slice(2), flag = f => ARGS.includes(f);
const ONLY = ((ARGS.find(a => a.startsWith("--only=")) || "").slice(7)).split(",").filter(Boolean);
const PER_PLACE = 5;
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const log = (...a) => process.stderr.write(new Date().toISOString().slice(11, 19) + " " + a.join(" ") + "\n");

/* ---------- polite cached HTTP ---------- */
const CACHE = path.join(os.tmpdir(), "ke-photo-cache.json");
let cache = {}; try { cache = JSON.parse(fs.readFileSync(CACHE, "utf8")); } catch (e) {}
let dirty = 0;
function saveCache(force) { if (force || ++dirty % 20 === 0) fs.writeFileSync(CACHE, JSON.stringify(cache)); }
const GAP = { "en.wikipedia.org": 1500, "www.wikidata.org": 1500, "commons.wikimedia.org": 1500, "api.openverse.org": 4000 };
const last = {};
function getJSON(url) {
  if (cache[url]) return cache[url];
  const host = url.split("/")[2];
  for (let i = 0; i < 40; i++) {
    const wait = (last[host] || 0) + (GAP[host] || 1500) - Date.now(); if (wait > 0) sleep(wait);
    last[host] = Date.now();
    let t = "";
    try { t = execFileSync("curl", ["-s", "-m", "60", "-A", UA, url], { maxBuffer: 1e8 }).toString(); } catch (e) {}
    if (t.startsWith("{") || t.startsWith("[")) { const j = JSON.parse(t); cache[url] = j; saveCache(); return j; }
    const back = Math.min(300, 30 * (i + 1)); log("busy:", host, "waiting", back + "s"); sleep(back * 1000);
  }
  log("giving up on", url.slice(0, 120)); return {};
}
const qs = o => Object.entries(o).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
const mw = base => p => getJSON(base + "?" + qs(Object.assign({ format: "json", formatversion: "2" }, p)));
const WP = mw("https://en.wikipedia.org/w/api.php"), WD = mw("https://www.wikidata.org/w/api.php"), CM = mw("https://commons.wikimedia.org/w/api.php");

/* ---------- text matching ---------- */
const STOP = new Set("the of and a in at on temple temples sri shri lake falls fort hill hills park garden beach dam church mosque masjid museum national sanctuary wildlife district karnataka india bengaluru city town road betta kere gudi".split(" "));
const words = s => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(w => w.length > 2);
const sig = s => words(s).filter(w => !STOP.has(w));
const overlap = (a, b) => { const B = new Set(words(b)); return sig(a).filter(w => B.has(w)).length; };
const strip = s => String(s || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
const fname = t => String(t).replace(/^(File|Image):/i, "").replace(/ /g, "_");
const BAD = /(map|locator|logo|seal|emblem|flag|icon|symbol|plan|diagram|chart|coat_of_arms|signature|commons-|wiki|edit-|question_book|ambox|padlock|portal|stub|disambig|location|silhouette|banner|poster|screenshot|document|letter|stamp|coin|currency|graph)/i;
const okFile = f => /\.(jpe?g|png|webp|tiff?)$/i.test(f) && !BAD.test(f);

/* ---------- load places ---------- */
const places = [];
for (const f of fs.readdirSync(path.join(root, "data", "districts")).filter(f => f.endsWith(".js")).sort()) {
  const adds = [];
  vm.runInNewContext(fs.readFileSync(path.join(root, "data", "districts", f), "utf8"), { KA: { add: o => adds.push(o) } });
  adds.forEach(d => (d.places || []).forEach(p => places.push({ p, dname: d.name })));
}
let photos = {};
if (fs.existsSync(out)) { const c = { window: {} }; vm.runInNewContext(fs.readFileSync(out, "utf8"), c); photos = c.window.PHOTOS || {}; }
Object.keys(photos).forEach(k => { if (!Array.isArray(photos[k])) photos[k] = [photos[k]]; });
const todo = places.filter(({ p }) => (ONLY.length ? ONLY.includes(p.id) : true) && (flag("--refresh") || !(photos[p.id] && photos[p.id].length >= PER_PLACE)));
log("places:", places.length, "to do:", todo.length);

/* ---------- 1. Wikipedia article per place ---------- */
const art = {};
for (const { p, dname } of todo) {
  const wikis = (p.sources || []).map(s => s[1]).filter(u => /en\.wikipedia\.org\/wiki\//.test(u))
    .map(u => decodeURIComponent(u.split("/wiki/")[1].split("#")[0]).replace(/_/g, " "));
  const best = wikis.map(t => [t, overlap(p.name, t)]).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] > 0) { art[p.id] = best[0]; continue; }
  if (flag("--no-search")) continue;
  const r = WP({ action: "query", list: "search", srsearch: p.name + " " + (dname || "") + " Karnataka", srlimit: "3" });
  const hit = ((r.query && r.query.search) || []).find(h => overlap(p.name, h.title) > 0);
  if (hit) art[p.id] = hit.title;
}
log("articles matched:", Object.keys(art).length);

/* ---------- 2. article images, Wikidata ids, coordinates (10 titles per call) ---------- */
const titles = [...new Set(Object.values(art))], A = {};
for (let i = 0; i < titles.length; i += 10) {
  const batch = titles.slice(i, i + 10);
  const r = WP({ action: "query", prop: "images|pageimages|pageprops|coordinates", piprop: "name", ppprop: "wikibase_item", imlimit: "max", redirects: "1", titles: batch.join("|") });
  const Q = r.query || {}, map = {};
  (Q.redirects || []).concat(Q.normalized || []).forEach(x => { map[x.from] = x.to; });
  const by = {}; (Q.pages || []).forEach(pg => { by[pg.title] = pg; });
  batch.forEach(t => {
    let k = t; for (let j = 0; j < 3 && map[k]; j++) k = map[k];
    const pg = by[k]; if (!pg) return;
    A[t] = { imgs: (pg.images || []).map(x => fname(x.title)), lead: pg.pageimage ? fname(pg.pageimage) : null,
      qid: pg.pageprops && pg.pageprops.wikibase_item, coord: pg.coordinates && pg.coordinates[0] };
  });
}
log("articles read:", Object.keys(A).length);
/* ---------- 3. Wikidata: P18 image, P373 Commons category, P625 coordinates (50 per call) ---------- */
const qids = [...new Set(Object.values(A).map(a => a.qid).filter(Boolean))], WDX = {};
for (let i = 0; i < qids.length; i += 50) {
  const r = WD({ action: "wbgetentities", ids: qids.slice(i, i + 50).join("|"), props: "claims" });
  Object.values(r.entities || {}).forEach(e => {
    const c = e.claims || {}, v = pid => (c[pid] || []).map(x => x.mainsnak && x.mainsnak.datavalue && x.mainsnak.datavalue.value).filter(Boolean);
    WDX[e.id] = { p18: v("P18").map(fname), cat: v("P373")[0] || null, coord: v("P625")[0] || null };
  });
}
log("wikidata items:", Object.keys(WDX).length);
/* ---------- 4. Commons: category (newest uploads first), else photos within 800 m ---------- */
const extra = {};
for (const { p } of todo) {
  const a = A[art[p.id]] || {}, w = (a.qid && WDX[a.qid]) || {}, list = [];
  if (w.cat) {
    const r = CM({ action: "query", list: "categorymembers", cmtitle: "Category:" + w.cat, cmtype: "file", cmlimit: "60", cmsort: "timestamp", cmdir: "desc" });
    (((r.query || {}).categorymembers) || []).forEach(m => list.push(fname(m.title)));
  }
  const co = w.coord ? { lat: w.coord.latitude, lon: w.coord.longitude } : a.coord;
  if (list.length < 6 && co && co.lat) {
    const r = CM({ action: "query", list: "geosearch", gscoord: co.lat + "|" + co.lon, gsradius: "800", gsnamespace: "6", gslimit: "40" });
    (((r.query || {}).geosearch) || []).forEach(m => list.push(fname(m.title)));
  }
  extra[p.id] = list;
}
log("commons lookups done");
/* ---------- 5. licence, author, size, date for every candidate file (50 per call) ---------- */
const all = new Set();
for (const { p } of todo) {
  const a = A[art[p.id]] || {}, w = (a.qid && WDX[a.qid]) || {};
  [].concat(a.imgs || [], a.lead ? [a.lead] : [], w.p18 || [], extra[p.id] || []).filter(okFile).forEach(f => all.add(f));
}
const files = [...all], INFO = {};
const FREE = lic => /^(public domain|pd|cc0|cc by(-sa)?( [0-9.]+)?( [a-z]+)?|cc-by(-sa)?-[0-9.]+)/i.test(lic) && !/\b(nc|nd)\b/i.test(lic);
for (let i = 0; i < files.length; i += 50) {
  const r = CM({ action: "query", prop: "imageinfo", iiprop: "url|size|extmetadata|timestamp", iiurlwidth: "1600", titles: files.slice(i, i + 50).map(f => "File:" + f).join("|") });
  (((r.query || {}).pages) || []).forEach(pg => {
    const ii = pg.imageinfo && pg.imageinfo[0]; if (!ii) return;
    const m = ii.extmetadata || {}, lic = strip(m.LicenseShortName && m.LicenseShortName.value);
    if (!FREE(lic)) return;
    const when = strip(m.DateTimeOriginal && m.DateTimeOriginal.value) || String(ii.timestamp || "");
    INFO[fname(pg.title)] = {
      src: ii.thumburl || ii.url, page: ii.descriptionurl, w: ii.width, h: ii.height,
      year: +((when.match(/(19|20)\d\d/) || [0])[0]) || null,
      cats: strip(m.Categories && m.Categories.value),
      author: strip(m.Artist && m.Artist.value).slice(0, 120) || "Unknown author",
      license: lic, licenseUrl: (m.LicenseUrl && m.LicenseUrl.value) || ""
    };
  });
  log("licence checks:", Math.min(i + 50, files.length), "/", files.length);
}
saveCache(true);
/* ---------- scoring: sharp, landscape, recent, quality, relevant ---------- */
function score(f, ctx) {
  const i = INFO[f]; if (!i || i.w < 1000) return -1;
  const r = i.w / i.h; if (r < 1.15 || r > 2.6) return -1;
  let s = Math.min(i.w, 4000) / 1000;
  if (i.year >= 2018) s += 3 + (i.year - 2018) * 0.4; else if (i.year >= 2010) s += 1; else if (i.year && i.year < 1990) s -= 4;
  if (/quality images|featured pictures|valued images/i.test(i.cats)) s += 3;
  s += Math.min(2, overlap(ctx.name, f.replace(/_/g, " "))) * 1.5;
  if (ctx.p18.includes(f)) s += 3;
  if (ctx.lead === f) s += 2;
  if (/(black_and_white|_b&w|sketch|drawing|painting|engraving|lithograph|1[89]\d\d_|selfie|portrait)/i.test(f)) s -= 4;
  return s;
}
let changed = 0;
for (const { p } of todo) {
  const t = art[p.id], a = A[t] || {}, w = (a.qid && WDX[a.qid]) || {};
  const exact = t && overlap(p.name, t) >= Math.max(1, Math.ceil(sig(p.name).length / 2));
  const ctx = { name: p.name, p18: w.p18 || [], lead: a.lead };
  // article images only when the article is about this place or the file names it; category, nearby and P18 are place-specific
  const fromArticle = (a.imgs || []).filter(f => exact || f === a.lead || overlap(p.name, f.replace(/_/g, " ")) > 0);
  const nearby = exact ? (extra[p.id] || []) : (extra[p.id] || []).filter(f => overlap(p.name, f.replace(/_/g, " ")) > 0);
  const pool = [...new Set([].concat(ctx.p18, fromArticle, nearby))].filter(okFile);
  const picked = pool.map(f => [f, score(f, ctx)]).filter(x => x[1] >= 0).sort((x, y) => y[1] - x[1]).slice(0, PER_PLACE)
    .map(([f]) => { const i = INFO[f]; return { src: i.src, page: i.page, author: i.author, license: i.license, licenseUrl: i.licenseUrl, year: i.year, from: "Wikimedia Commons" }; });
  if (picked.length) { photos[p.id] = picked; changed++; }
}
/* ---------- 6. Openverse fallback for places still without a photo ---------- */
if (!flag("--no-openverse")) {
  for (const { p, dname } of todo) {
    if (photos[p.id] && photos[p.id].length) continue;
    const r = getJSON("https://api.openverse.org/v1/images/?" + qs({ q: p.name + " " + (dname || ""), license: "by,by-sa,cc0,pdm", page_size: "12", aspect_ratio: "wide", size: "large" }));
    const hits = (r.results || []).filter(h => overlap(p.name, h.title || "") > 0 && (h.width || 0) >= 1000)
      .sort((x, y) => (y.width || 0) - (x.width || 0)).slice(0, 3);
    if (hits.length) {
      photos[p.id] = hits.map(h => ({ src: h.url, page: h.foreign_landing_url || h.detail_url, author: strip(h.creator) || "Unknown author",
        license: /^cc0$/i.test(h.license) ? "CC0" : /^pdm$/i.test(h.license) ? "Public domain" : ("CC " + String(h.license).toUpperCase() + " " + (h.license_version || "")).trim(),
        licenseUrl: h.license_url || "", year: null, from: "Openverse" + (h.source ? " (" + h.source + ")" : "") }));
      changed++;
    }
  }
}
saveCache(true);
const body = "/* Openly licensed photos (public domain, CC0, CC BY, CC BY-SA), newest and sharpest first.\n   Generated by scripts/add-photos.js from Wikimedia Commons, Wikidata and Openverse. Each entry credits author and licence. */\nwindow.PHOTOS = " + JSON.stringify(photos, null, 1) + ";\n";
fs.writeFileSync(out, body);
const n = Object.values(photos).filter(a => a.length).length, tot = Object.values(photos).reduce((s, a) => s + a.length, 0);
console.log(`places: ${places.length}, with photos: ${n}, photos in total: ${tot} (updated ${changed})`);
