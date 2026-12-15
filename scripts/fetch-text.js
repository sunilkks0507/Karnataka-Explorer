#!/usr/bin/env node
// Prints the readable text of a web page (for research). Usage: node scripts/fetch-text.js <url> [maxChars]
"use strict";
const { execFileSync } = require("child_process");
const url = process.argv[2], max = +process.argv[3] || 40000;
if (!/^https:\/\//.test(url || "")) { console.error("usage: fetch-text.js https://..."); process.exit(2); }
let html = "";
try { html = execFileSync("curl", ["-sL", "--max-time", "30", "-A", "KarnatakaExplorerResearch/1.0 (static travel guide research)", url], { maxBuffer: 2e7 }).toString(); }
catch (e) { console.error("fetch failed"); process.exit(1); }
const txt = html.replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, " ")
  .replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr|table|section)>/gi, "\n").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8377;|&#x20b9;/gi, "₹").replace(/&[a-z#0-9]+;/gi, " ")
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
console.log(txt.slice(0, max));
