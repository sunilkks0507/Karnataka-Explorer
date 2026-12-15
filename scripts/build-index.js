#!/usr/bin/env node
// Rewrites the script tags in index.html between <!-- data:start --> and <!-- data:end -->.
// Loads js/ka.js first, then data/guides/*.js and data/districts/*.js (sorted), then js/app.js.
// Usage: node scripts/build-index.js
"use strict";
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const indexPath = path.join(root, "index.html");
const list = dir => {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter(f => f.endsWith(".js")).sort().map(f => dir + "/" + f);
};
const guides = list("data/guides"), districts = list("data/districts");
const photos = fs.existsSync(path.join(root, "data/photos.js")) ? ["data/photos.js"] : [];
const files = ["js/ka.js", ...guides, ...districts, ...photos, "js/app.js"];
const v = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
const tags = files.map(f => '<script src="' + f.split("/").map(encodeURIComponent).join("/") + '?v=' + v + '"></script>').join("\n");
let html = fs.readFileSync(indexPath, "utf8");
const re = /<!-- data:start -->[\s\S]*?<!-- data:end -->/;
if (!re.test(html)) { console.error("index.html has no <!-- data:start --> ... <!-- data:end --> markers"); process.exit(1); }
html = html.replace(/href="css\/site.css[^"]*"/, `href="css/site.css?v=${v}"`);
html = html.replace(re, "<!-- data:start -->\n" + tags + "\n<!-- data:end -->");
fs.writeFileSync(indexPath, html);
console.log(`index.html: ${guides.length} guide file(s), ${districts.length} district file(s)`);
