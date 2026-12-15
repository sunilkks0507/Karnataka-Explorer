#!/usr/bin/env node
// Validates Karnataka Explorer district data files. Usage: node scripts/validate.js [files...]
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const CATS = ["heritage","worship","wildlife","hills","falls","water","beach","garden","museum","city"];
const GUIDES = ["cubbon-park","lalbagh-botanical-garden","madhugiri-hill","netravathi-peak","kudremukh-peak"];
const DISTRICTS = "bengaluru-urban bengaluru-rural bengaluru-south chikkaballapura kolar tumakuru mandya mysuru chamarajanagar kodagu hassan chikkamagaluru shivamogga dakshina-kannada udupi uttara-kannada chitradurga davanagere vijayanagara ballari koppal raichur yadgir bagalkote vijayapura belagavi dharwad gadag haveri kalaburagi bidar".split(" ");
const REQ_P = ["id","name","cat","area","tagline","about","highlights","time","timings","entry","best","effort","fromBlr","fromHq","reach","tips","checkFirst","mapQuery","verified","sources"];
const REQ_D = ["name","hq","region","fromBlr","intro","bestTime","reach","verified","sources"];
const dir = path.join(__dirname, "..", "data", "districts");
let files = process.argv.slice(2);
if (!files.length) files = fs.readdirSync(dir).filter(f => f.endsWith(".js")).map(f => path.join(dir, f));
const errors = [], warns = [], seen = {}, metas = {};
let total = 0;
for (const f of files) {
  const adds = [];
  const ctx = { KA: { add: o => adds.push(o) }, window: {} };
  try { vm.runInNewContext(fs.readFileSync(f, "utf8"), ctx, { filename: f }); }
  catch (e) { errors.push(`${f}: does not parse: ${e.message}`); continue; }
  if (!adds.length) errors.push(`${f}: no KA.add call`);
  for (const d of adds) {
    if (!DISTRICTS.includes(d.id)) errors.push(`${f}: unknown district id "${d.id}"`);
    if (d.name) {
      if (metas[d.id]) errors.push(`${f}: district fields for ${d.id} also in ${metas[d.id]}`);
      metas[d.id] = f;
      REQ_D.forEach(k => { if (d[k] == null || d[k] === "") errors.push(`${f}: district missing ${k}`); });
    }
    (d.places || []).forEach((p, i) => {
      total++;
      const at = `${f} place[${i}] ${p.id || "?"}`;
      REQ_P.forEach(k => { if (p[k] == null || p[k] === "") errors.push(`${at}: missing ${k}`); });
      if (p.id && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id)) errors.push(`${at}: id not kebab-case`);
      if (p.id && seen[p.id]) errors.push(`${at}: duplicate id (also ${seen[p.id]})`); else seen[p.id] = f;
      if (p.cat && !CATS.includes(p.cat)) errors.push(`${at}: bad cat "${p.cat}"`);
      if (p.guide && !GUIDES.includes(p.guide)) errors.push(`${at}: unknown guide "${p.guide}"`);
      if (p.effort && !["Easy","Moderate","Hard"].includes(p.effort)) errors.push(`${at}: effort must be Easy|Moderate|Hard`);
      ["about","highlights","tips","checkFirst","sources"].forEach(k => { if (p[k] && !Array.isArray(p[k])) errors.push(`${at}: ${k} must be an array`); });
      if (Array.isArray(p.sources)) {
        if (p.sources.length < 2) warns.push(`${at}: fewer than 2 sources`);
        p.sources.forEach(s => { if (!Array.isArray(s) || !/^https?:\/\//.test(s[1] || "")) errors.push(`${at}: bad source ${JSON.stringify(s)}`); });
      }
      if (Array.isArray(p.checkFirst)) p.checkFirst.forEach(r => { if (!Array.isArray(r) || r.length !== 2) errors.push(`${at}: checkFirst rows must be [item, note]`); });
      if (p.tagline && p.tagline.split(/\s+/).length > 34) warns.push(`${at}: tagline over 30 words`);
      const txt = JSON.stringify(p);
      if (/—/.test(txt)) warns.push(`${at}: contains an em dash`);
    });
  }
}
warns.forEach(w => console.log("WARN  " + w));
errors.forEach(e => console.log("ERROR " + e));
console.log(`${files.length} file(s), ${total} place(s), ${errors.length} error(s), ${warns.length} warning(s)`);
process.exit(errors.length ? 1 : 0);
