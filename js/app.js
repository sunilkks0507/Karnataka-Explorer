/* Karnataka Explorer: every district of Karnataka, every place worth a visit.
   District data lives in data/districts/*.js (KA.add calls, see docs/DATA_SCHEMA.md).
   Deep guides live in data/guides/*.js (window.PLACES).
   Routes: #home (default), #d/<district-id>, #p/<place-id>, #g/<guide-id>.
   Section jumps scroll inside the page without changing the hash. */
(function () {
  "use strict";

  /* ---------- master district list (order and grouping are fixed here) ---------- */
  var REGIONS = [
    ["Bengaluru region", [["bengaluru-urban", "Bengaluru Urban"], ["bengaluru-rural", "Bengaluru North", "formerly Bengaluru Rural"], ["bengaluru-south", "Bengaluru South", "formerly Ramanagara"], ["chikkaballapura", "Chikkaballapura"], ["kolar", "Kolar"], ["tumakuru", "Tumakuru"]]],
    ["South Karnataka", [["mandya", "Mandya"], ["mysuru", "Mysuru"], ["chamarajanagar", "Chamarajanagar"]]],
    ["Malnad", [["kodagu", "Kodagu"], ["hassan", "Hassan"], ["chikkamagaluru", "Chikkamagaluru"], ["shivamogga", "Shivamogga"]]],
    ["Coast", [["dakshina-kannada", "Dakshina Kannada"], ["udupi", "Udupi"], ["uttara-kannada", "Uttara Kannada"]]],
    ["Central Karnataka", [["chitradurga", "Chitradurga"], ["davanagere", "Davanagere"]]],
    ["Kittur Karnataka (North)", [["belagavi", "Belagavi"], ["dharwad", "Dharwad"], ["gadag", "Gadag"], ["haveri", "Haveri"], ["bagalkote", "Bagalkote"], ["vijayapura", "Vijayapura"]]],
    ["Kalyana Karnataka", [["vijayanagara", "Vijayanagara"], ["ballari", "Ballari"], ["koppal", "Koppal"], ["raichur", "Raichur"], ["yadgir", "Yadgir"], ["kalaburagi", "Kalaburagi"], ["bidar", "Bidar"]]]
  ];
  var REGION_ART = { "Bengaluru region": "city", "South Karnataka": "fort", "Malnad": "ridge", "Coast": "beach", "Central Karnataka": "fort", "Kittur Karnataka (North)": "temple", "Kalyana Karnataka": "fort" };
  var CATS = [
    ["heritage", "Heritage & forts"], ["worship", "Temples & shrines"], ["wildlife", "Wildlife & forests"], ["hills", "Hills & treks"], ["falls", "Waterfalls"],
    ["water", "Lakes, rivers & dams"], ["beach", "Beaches & islands"], ["garden", "Parks & gardens"], ["museum", "Museums & culture"], ["city", "City & experiences"]
  ];
  var CAT_LABEL = {}; CATS.forEach(function (c) { CAT_LABEL[c[0]] = c[1]; });
  var CAT_ART = { heritage: "fort", worship: "temple", wildlife: "wildlife", hills: "peak", falls: "falls", water: "lake", beach: "beach", garden: "park", museum: "museum", city: "city" };
  var GUIDE_HOME = { "cubbon-park": "bengaluru-urban", "lalbagh-botanical-garden": "bengaluru-urban", "madhugiri-hill": "tumakuru", "netravathi-peak": "chikkamagaluru", "kudremukh-peak": "chikkamagaluru" };
  var KIND = { city: "In the city", day: "Day trip", overnight: "Overnight trek" };

  /* ---------- helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    if (s == null) return "";
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  };
  var arr = function (x) { return Array.isArray(x) ? x : (x == null || x === "" ? [] : [x]); };
  var paras = function (x) { return arr(x).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join(""); };
  var safeUrl = function (u) { return /^https?:\/\//i.test(String(u || "")) ? String(u) : "#"; };
  var has = function (x) { return x != null && x !== "" && !(Array.isArray(x) && !x.length); };
  var app = $("#app");

  /* ---------- assemble data ---------- */
  var KA = window.KA || { get: function () { return null; } };
  var DISTRICTS = [], DIST_BY_ID = {}, PLACES = [], PLACE_BY_ID = {};
  REGIONS.forEach(function (r) {
    r[1].forEach(function (m) {
      var data = KA.get(m[0]);
      var d = { id: m[0], name: m[1], note: m[2] || "", region: r[0], data: null, places: [] };
      if (data && (has(data.name) || (data.places && data.places.length))) {
        d.data = data;
        data.places.forEach(function (p) {
          if (!p || !p.id || PLACE_BY_ID[p.id]) return; // first id wins
          p._d = d; PLACE_BY_ID[p.id] = p; d.places.push(p); PLACES.push(p);
        });
      }
      DISTRICTS.push(d); DIST_BY_ID[d.id] = d;
    });
  });
  var COVERED = DISTRICTS.filter(function (d) { return d.data; });
  var GUIDES = window.PLACES || [], GUIDE_BY_ID = {};
  var GORDER = ["cubbon-park", "lalbagh-botanical-garden", "madhugiri-hill", "netravathi-peak", "kudremukh-peak"];
  GUIDES.sort(function (a, b) { return GORDER.indexOf(a.id) - GORDER.indexOf(b.id); });
  GUIDES.forEach(function (g) { GUIDE_BY_ID[g.id] = g; });
  function guideDistrict(gid) {
    for (var i = 0; i < PLACES.length; i++) if (PLACES[i].guide === gid) return PLACES[i]._d;
    return DIST_BY_ID[GUIDE_HOME[gid]] || null;
  }
  function dName(d) { return (d.data && d.data.name) || d.name; }

  /* ---------- hero illustrations (original, simple, flat) ---------- */
  var SKY = '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f3a4a"/><stop offset=".6" stop-color="#b9743a"/><stop offset="1" stop-color="#f0c670"/></linearGradient></defs><rect width="960" height="340" fill="url(#sky)"/>';
  var GROUND = '<path d="M0 322 C200 300 380 318 560 306 C740 294 860 316 960 304 L960 340 L0 340Z" fill="#232320"/>';
  function repeat(n, f) { var s = ""; for (var i = 0; i < n; i++) s += f(i); return s; }
  var SUN = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 34) + '" fill="#fbe3a1" opacity=".95"/>'; };
  var ART = {
    dome: SUN(730, 236) + '<path d="M0 300 C120 270 220 282 330 262 C400 250 470 140 560 118 C650 100 720 170 790 236 C850 270 910 270 960 276 L960 340 L0 340Z" fill="#3a3a36"/><path d="M360 262 C420 200 470 130 560 118 C650 104 700 150 760 214" fill="none" stroke="#f0c670" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/><path d="M440 190 l0 -12 l8 0 l0 12 m10 -8 l0 -12 l8 0 l0 12 m10 -14 l0 -12 l8 0 l0 12 m18 -22 l0 -10 l8 0 l0 10 m14 -4 l0 -10 l8 0 l0 10" fill="none" stroke="#e9d8a8" stroke-width="2.5"/>',
    park: SUN(730, 170) + '<g fill="#2f4a2c"><circle cx="120" cy="150" r="80"/><circle cx="210" cy="130" r="70"/><circle cx="330" cy="160" r="64"/><circle cx="560" cy="140" r="72"/><circle cx="860" cy="150" r="84"/><circle cx="780" cy="170" r="56"/></g><g fill="#3b2f25"><rect x="114" y="200" width="12" height="110"/><rect x="204" y="190" width="12" height="120"/><rect x="326" y="210" width="10" height="100"/><rect x="554" y="200" width="12" height="110"/><rect x="854" y="210" width="12" height="100"/></g><path d="M380 340 C430 318 470 306 500 300 C530 306 570 318 620 340Z" fill="#8a7f68" opacity=".85"/>',
    glasshouse: SUN(760, 150) + '<path d="M0 290 C200 270 380 286 560 276 C740 266 860 282 960 272 L960 340 L0 340Z" fill="#2f4a2c"/><g fill="#cfe0dc" stroke="#3a3a36" stroke-width="2" opacity=".95"><rect x="300" y="226" width="270" height="70"/><path d="M300 226 L435 168 L570 226Z"/><rect x="405" y="196" width="60" height="30" fill="#f0c670" stroke="none"/></g><g stroke="#3a3a36" stroke-width="2" opacity=".6"><path d="M335 226v70M370 226v70M405 226v70M435 196v100M465 226v70M500 226v70M535 226v70M300 260h270"/></g><g fill="#3f6b3a"><circle cx="90" cy="290" r="30"/><circle cx="130" cy="300" r="20"/><circle cx="250" cy="294" r="22"/><circle cx="620" cy="296" r="24"/><circle cx="930" cy="298" r="20"/></g>',
    ridge: SUN(200, 140, 30) + '<path d="M0 250 C150 230 260 200 400 150 C520 108 600 120 700 170 C800 220 880 236 960 240 L960 340 L0 340Z" fill="#3b5a37"/><path d="M0 290 C200 260 360 250 520 232 C700 214 820 250 960 266 L960 340 L0 340Z" fill="#2f4a2c"/><path d="M300 250 C380 200 440 160 520 132 C600 112 660 140 720 190" fill="none" stroke="#f0c670" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/><g stroke="#232320" stroke-width="3" stroke-linecap="round" fill="none"><path d="M300 248 L300 226"/></g><g fill="#232320"><circle cx="300" cy="218" r="10"/></g>',
    peak: SUN(780, 130, 30) + '<path d="M0 270 C140 240 260 210 380 170 C470 140 560 120 650 150 C760 186 860 232 960 252 L960 340 L0 340Z" fill="#3b5a37"/><path d="M0 300 C200 270 380 270 540 252 C720 232 840 270 960 286 L960 340 L0 340Z" fill="#2f4a2c"/><path d="M180 290 C260 250 360 220 450 188 C540 160 590 150 650 152" fill="none" stroke="#f0c670" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/><path d="M520 230 l0 40 m6 -40 l0 46" stroke="#cfe0dc" stroke-width="3" stroke-linecap="round" opacity=".8"/>',
    /* new variants for Karnataka Explorer */
    temple: SUN(770, 140) + '<path d="M0 286 C200 270 380 282 560 274 C740 266 860 280 960 272 L960 340 L0 340Z" fill="#3a3a36"/>' +
      '<g fill="#5a4a38"><rect x="300" y="250" width="360" height="52"/><path d="M412 250 L426 212 L534 212 L548 250Z"/><path d="M430 212 L442 178 L518 178 L530 212Z"/><path d="M446 178 L455 148 L505 148 L514 178Z"/><path d="M459 148 L466 124 L494 124 L501 148Z"/><ellipse cx="480" cy="120" rx="26" ry="10"/></g>' +
      '<rect x="478" y="94" width="4" height="18" fill="#f0c670"/><circle cx="480" cy="92" r="6" fill="#f0c670"/>' +
      '<g stroke="#e9d8a8" stroke-width="2" opacity=".7"><path d="M330 258v40M370 258v40M590 258v40M630 258v40M426 212h108M442 178h76M455 148h50"/></g><rect x="466" y="266" width="28" height="36" rx="12" fill="#232320"/>' +
      '<g fill="#2f4a2c"><circle cx="160" cy="262" r="40"/><circle cx="214" cy="276" r="26"/><circle cx="820" cy="262" r="36"/></g>',
    falls: SUN(190, 112, 30) + '<path d="M0 128 C90 112 190 136 300 124 L420 128 L420 340 L0 340Z" fill="#3b5a37"/><path d="M540 128 L680 118 C790 112 880 132 960 122 L960 340 L540 340Z" fill="#3b5a37"/>' +
      '<path d="M420 128 L540 128 L560 300 L400 300Z" fill="#cfe0dc" opacity=".92"/><g stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".75"><path d="M440 140v140M468 136v156M496 140v150M522 136v146"/></g>' +
      '<ellipse cx="480" cy="304" rx="170" ry="20" fill="#9fc3c4"/><g fill="#2f4a2c"><circle cx="80" cy="130" r="34"/><circle cx="150" cy="122" r="26"/><circle cx="350" cy="126" r="30"/><circle cx="610" cy="124" r="30"/><circle cx="700" cy="116" r="26"/><circle cx="880" cy="122" r="36"/></g>',
    beach: SUN(690, 214, 40) + '<rect x="0" y="232" width="960" height="108" fill="#2b5f86"/><g stroke="#cfe0dc" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"><path d="M80 254 q20 -8 40 0 t40 0"/><path d="M380 268 q20 -8 40 0 t40 0"/><path d="M640 250 q20 -8 40 0 t40 0"/><path d="M780 276 q20 -8 40 0 t40 0"/></g>' +
      '<path d="M0 292 C200 276 420 282 600 296 C760 308 880 298 960 302 L960 340 L0 340Z" fill="#d9b77a"/>' +
      '<path d="M190 312 C196 260 206 210 226 168" fill="none" stroke="#3b2f25" stroke-width="10" stroke-linecap="round"/><g fill="#2f4a2c"><path d="M226 168 C190 150 160 160 140 184 C170 170 200 168 226 168Z"/><path d="M226 168 C250 140 290 140 310 160 C280 156 250 160 226 168Z"/><path d="M226 168 C210 130 220 110 240 98 C236 124 232 146 226 168Z"/><path d="M226 168 C260 170 286 190 294 214 C270 194 248 180 226 168Z"/><path d="M226 168 C196 176 178 198 176 222 C192 200 208 184 226 168Z"/></g>',
    wildlife: SUN(760, 150) + '<g fill="#2f4a2c"><circle cx="90" cy="170" r="76"/><circle cx="200" cy="150" r="64"/><circle cx="830" cy="160" r="80"/><circle cx="930" cy="190" r="60"/></g><g fill="#3b2f25"><rect x="84" y="220" width="12" height="90"/><rect x="194" y="200" width="12" height="110"/><rect x="824" y="220" width="12" height="90"/></g>' +
      '<path d="M0 296 C200 280 380 290 560 284 C740 278 860 290 960 284 L960 340 L0 340Z" fill="#3b5a37"/>' +
      '<g fill="#57564f"><ellipse cx="500" cy="252" rx="78" ry="46"/><circle cx="580" cy="236" r="32"/><ellipse cx="566" cy="238" rx="18" ry="26" fill="#4b4b46"/><rect x="440" y="270" width="22" height="40" rx="6"/><rect x="474" y="276" width="22" height="36" rx="6"/><rect x="516" y="276" width="22" height="36" rx="6"/><rect x="546" y="270" width="22" height="40" rx="6"/></g>' +
      '<path d="M604 248 C620 274 618 296 604 308" fill="none" stroke="#57564f" stroke-width="12" stroke-linecap="round"/><path d="M596 258 l16 6" stroke="#e9d8a8" stroke-width="4" stroke-linecap="round"/><circle cx="588" cy="228" r="3" fill="#232320"/><path d="M424 246 c-12 8 -14 20 -10 30" fill="none" stroke="#57564f" stroke-width="4"/>',
    fort: SUN(780, 120, 30) + '<path d="M0 300 C120 280 220 260 320 210 C380 182 600 176 660 206 C760 254 860 282 960 290 L960 340 L0 340Z" fill="#3a3a36"/>' +
      '<g fill="#6b5a45"><rect x="350" y="168" width="280" height="44"/><rect x="330" y="150" width="46" height="62"/><rect x="604" y="150" width="46" height="62"/><rect x="462" y="136" width="56" height="76"/>' +
      repeat(10, function (i) { return '<rect x="' + (384 + i * 22) + '" y="158" width="12" height="12"/>'; }) +
      repeat(3, function (i) { return '<rect x="' + (330 + i * 17) + '" y="140" width="10" height="12"/><rect x="' + (604 + i * 17) + '" y="140" width="10" height="12"/><rect x="' + (462 + i * 20) + '" y="126" width="12" height="12"/>'; }) + '</g>' +
      '<path d="M480 212 L480 186 Q490 172 500 186 L500 212Z" fill="#232320"/><path d="M490 136 L490 104" stroke="#e9d8a8" stroke-width="2.5"/><path d="M490 104 L512 111 L490 118Z" fill="#f0c670"/>',
    museum: SUN(790, 130, 30) + '<path d="M0 292 C200 276 380 288 560 280 C740 272 860 286 960 278 L960 340 L0 340Z" fill="#2f4a2c"/>' +
      '<g fill="#e9d8a8"><path d="M320 186 L480 130 L640 186Z"/><rect x="320" y="186" width="320" height="14"/><rect x="310" y="282" width="340" height="12"/><rect x="296" y="294" width="368" height="12"/></g>' +
      '<g fill="#d8c48f">' + repeat(6, function (i) { return '<rect x="' + (338 + i * 52) + '" y="204" width="24" height="78"/>'; }) + '</g>' +
      '<circle cx="480" cy="166" r="12" fill="#b9743a"/><rect x="320" y="200" width="320" height="4" fill="#3a3a36" opacity=".4"/>',
    lake: SUN(640, 178, 36) + '<path d="M0 220 C140 180 260 196 380 170 C500 146 600 190 720 176 C840 162 900 190 960 186 L960 250 L0 250Z" fill="#3b5a37"/>' +
      '<rect x="0" y="244" width="960" height="96" fill="#4f7d93"/><g stroke="#f0c670" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M612 258h56M622 270h36M630 282h20"/></g><g stroke="#cfe0dc" stroke-width="2.5" stroke-linecap="round" opacity=".55"><path d="M120 266h60M300 290h80M760 270h70M820 296h50"/></g>' +
      '<ellipse cx="420" cy="284" rx="40" ry="10" fill="#3b2f25"/><path d="M412 274 L412 250" stroke="#232320" stroke-width="5" stroke-linecap="round"/><circle cx="412" cy="244" r="7" fill="#232320"/><path d="M420 262 L450 296" stroke="#3b2f25" stroke-width="3"/>',
    city: SUN(800, 120, 30) + '<g fill="#3a3a36"><rect x="40" y="200" width="90" height="120"/><rect x="140" y="150" width="70" height="170"/><rect x="220" y="220" width="80" height="100"/><rect x="310" y="120" width="60" height="200"/><rect x="380" y="180" width="100" height="140"/><rect x="490" y="96" width="64" height="224"/><rect x="564" y="200" width="90" height="120"/><rect x="664" y="160" width="70" height="160"/><rect x="744" y="216" width="100" height="104"/><rect x="854" y="176" width="70" height="144"/></g>' +
      '<g fill="#f0c670" opacity=".8">' + repeat(36, function (i) {
        var xs = [56, 92, 156, 184, 236, 268, 324, 348, 400, 444, 506, 532, 584, 620, 680, 708, 764, 808, 870, 898];
        return '<rect x="' + xs[i % 20] + '" y="' + (230 + (i % 3) * 28 - (i % 20 > 9 ? 0 : 10)) + '" width="10" height="12"/>';
      }) + '</g><path d="M522 96 L522 70" stroke="#3a3a36" stroke-width="4"/>'
  };
  function art(kind, cls, label) {
    return '<svg class="' + cls + '" viewBox="0 0 960 340" preserveAspectRatio="xMidYMax slice" role="img" aria-label="' + esc(label) + '">' + SKY + (ART[kind] || ART.dome) + GROUND + '</svg>';
  }
  /* ---------- open-licence photos (data/photos.js, Wikimedia Commons) ---------- */
  function photosOf(id) {
    var v = window.PHOTOS && window.PHOTOS[id];
    if (!v) return [];
    return (Array.isArray(v) ? v : [v]).filter(function (x) { return x && x.src; });
  }
  function photoOf(id) { return photosOf(id)[0] || null; }
  // Commons thumbnails come only in standard widths (other widths return HTTP 400), so snap to one.
  // Photos are at least 1000px wide, so 960 is always available.
  function sized(src, w) {
    var b = [250, 330, 500, 960].filter(function (x) { return x >= w; })[0] || 960;
    return String(src).replace(/\/(\d+)px-([^\/?]+)(\?.*)?$/, "/" + b + "px-$2");
  }
  function credit(ph) {
    return 'Photo: <a href="' + esc(safeUrl(ph.page)) + '" target="_blank" rel="noopener">' + esc(ph.author || "Unknown author") + '</a>, ' +
      (ph.licenseUrl ? '<a href="' + esc(safeUrl(ph.licenseUrl)) + '" target="_blank" rel="noopener">' + esc(ph.license) + '</a>' : esc(ph.license)) +
      (ph.year ? ', ' + esc(ph.year) : '') + ', via ' + esc(ph.from || "Wikimedia Commons");
  }
  /* hero: one photo fills the banner; 2+ photos make a collage (one large, the rest stacked) */
  function heroMedia(ph, kind, label) {
    var list = Array.isArray(ph) ? ph : (ph ? [ph] : []);
    if (!list.length) return art(kind, "art", label);
    if (list.length === 1) {
      return '<figure class="hero-photo"><img src="' + esc(safeUrl(sized(list[0].src, 960))) + '" alt="' + esc(label) + '" decoding="async"><figcaption class="credit">' + credit(list[0]) + '</figcaption></figure>';
    }
    var shown = list.slice(0, 5);
    return '<figure class="hero-photo hero-collage n' + shown.length + '">' + shown.map(function (x, i) {
      return '<img class="c' + i + '" src="' + esc(safeUrl(sized(x.src, i ? 500 : 960))) + '" alt="' + (i ? '' : esc(label)) + '" decoding="async"' + (i ? ' loading="lazy"' : '') + '>';
    }).join("") + '<figcaption class="credit">' + shown.length + ' photos. ' + credit(shown[0]) + (shown.length > 1 ? ' and others, see Sources' : '') + '</figcaption></figure>';
  }
  function photoCredits(list) {
    if (!list.length) return '';
    return '<div class="photo-credit"><strong>Photo credits</strong><ul>' + list.map(function (x) { return '<li>' + credit(x) + '</li>'; }).join("") + '</ul></div>';
  }
  function cardMedia(ph, kind) {
    return ph ? '<img class="thumb photo" src="' + esc(safeUrl(sized(ph.src, 500))) + '" alt="" loading="lazy" decoding="async">' : thumb(kind);
  }
  function thumb(kind) { return art(kind, "thumb", "").replace('role="img" aria-label=""', 'aria-hidden="true" focusable="false"'); }
  function placeArt(p) { return CAT_ART[p.cat] || "dome"; }

  /* ---------- shared pieces ---------- */
  function catTag(cat) { return CAT_LABEL[cat] ? '<span class="cat cat-' + esc(cat) + '">' + esc(CAT_LABEL[cat]) + '</span>' : ''; }
  function crumbs(items) { // items: [label, href] ; last item has no href
    return '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + items.map(function (it) {
      return '<li>' + (it[1] ? '<a href="' + esc(it[1]) + '">' + esc(it[0]) + '</a>' : '<span aria-current="page">' + esc(it[0]) + '</span>') + '</li>';
    }).join("") + '</ol></nav>';
  }
  function fact(k, v, n) {
    if (!has(v)) v = "Not listed";
    var long = String(v).length > 26 ? " long" : "";
    return '<div class="fact"><div class="k">' + esc(k) + '</div><div class="v' + long + '">' + esc(v) + '</div>' + (has(n) ? '<div class="n">' + esc(n) + '</div>' : '') + '</div>';
  }
  function secNav(back, backHref, hash, secs) {
    return '<nav class="sec" aria-label="Sections"><div class="wrap"><a class="home" href="' + esc(backHref) + '">← ' + esc(back) + '</a>' +
      secs.map(function (s) { return '<a href="' + esc(hash) + '" data-sec="' + esc(s[0]) + '">' + esc(s[1]) + '</a>'; }).join("") + '</div></nav>';
  }
  function sourcesList(src) {
    var list = arr(src).filter(function (s) { return Array.isArray(s) && s.length; });
    if (!list.length) return '<p class="empty">No sources listed yet.</p>';
    return '<ul class="src">' + list.map(function (s) {
      return '<li><a href="' + esc(safeUrl(s[1])) + '" target="_blank" rel="noopener">' + esc(s[0] || s[1]) + '</a></li>';
    }).join("") + '</ul>';
  }
  function placeCard(p) { // full card with thumbnail (district page)
    return '<a class="place-card" href="#p/' + esc(p.id) + '">' + cardMedia(photoOf(p.id), placeArt(p)) +
      '<span class="body"><span class="tags">' + catTag(p.cat) + (p.top ? '<span class="must">Must-see</span>' : '') + '</span><h3>' + esc(p.name) + '</h3>' +
      (has(p.area) ? '<span class="region">' + esc(p.area) + '</span>' : '') +
      (has(p.tagline) ? '<p>' + esc(p.tagline) + '</p>' : '') +
      '<span class="mini"><div>From HQ<b>' + esc(p.fromHq || "Not listed") + '</b></div><div>Time<b>' + esc(p.time || "Not listed") + '</b></div><div>Entry<b>' + esc(p.entry || "Not listed") + '</b></div></span></span></a>';
  }
  function compactCard(p) { // light card without art (search results, must-see strip)
    var where = [p.area, dName(p._d)].filter(has).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(" · ");
    return '<a class="cc" href="#p/' + esc(p.id) + '">' + catTag(p.cat) + '<h3>' + esc(p.name) + '</h3><span class="where">' + esc(where) + '</span>' +
      (has(p.tagline) ? '<span class="tl">' + esc(p.tagline) + '</span>' : '') + '</a>';
  }

  /* ---------- home ---------- */
  var homeState = { q: "", cat: "all" };
  function haystack(p) {
    if (!p._hay) p._hay = [p.name, p.area, arr(p.tags).join(" "), dName(p._d), p._d.data && p._d.data.kannada, p._d.note, CAT_LABEL[p.cat], p.cat].filter(has).join(" ").toLowerCase();
    return p._hay;
  }
  function renderHome() {
    document.title = "Karnataka Explorer: every district, every place worth a visit";
    var counts = {}; CATS.forEach(function (c) { counts[c[0]] = 0; });
    PLACES.forEach(function (p) { if (counts[p.cat] != null) counts[p.cat]++; });

    var must = [], perD = {};
    PLACES.forEach(function (p) { if (p.top && (perD[p._d.id] = (perD[p._d.id] || 0) + 1) <= 2) must.push(p); });

    /* collage: must-see photos first, one or two per district, up to 24 */
    var collage = [], seenD = {};
    PLACES.filter(function (p) { return p.top; }).concat(PLACES.filter(function (p) { return !p.top; })).forEach(function (p) {
      var ph = photoOf(p.id); if (!ph || collage.length >= 24 || (seenD[p._d.id] || 0) >= 2) return;
      seenD[p._d.id] = (seenD[p._d.id] || 0) + 1; collage.push({ p: p, ph: ph });
    });
    var h =
      '<header class="hero home-hero' + (collage.length >= 8 ? ' has-collage' : '') + '">' + (collage.length >= 8 ?
        '<div class="collage" aria-hidden="true">' + collage.map(function (c) { return '<img src="' + esc(safeUrl(sized(c.ph.src, 400))) + '" alt="" loading="lazy" decoding="async">'; }).join("") + '</div>' :
        art("dome", "art", "Hills and a sunrise over Karnataka")) +
      '<div class="hero-text"><div class="eyebrow">Karnataka Explorer</div><h1>Karnataka Explorer</h1>' +
      '<p>Every district, every place worth a visit. Start in Bengaluru.</p>' +
      '<button type="button" class="hero-search" data-qs-open>Search ' + PLACES.length + ' places by name, town or district</button>' +
      '<div class="verdict"><span class="chip">' + COVERED.length + ' of ' + DISTRICTS.length + ' districts covered</span><span class="chip">' + PLACES.length + ' places</span><span class="chip">Every place lists its sources</span></div></div></header>' +
      '<main class="wrap" id="main">' +
      '<section id="find" style="padding-top:32px"><h2>Find a place</h2>' +
      '<div class="search"><label for="q">Search by name, town, district or tag</label>' +
      '<input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="Try Hampi, waterfall, Mysuru, trek" value="' + esc(homeState.q) + '"></div>' +
      '<div class="filters" role="group" aria-label="Filter by category">' +
      '<button type="button" data-f="all" aria-pressed="' + (homeState.cat === "all") + '">All (' + PLACES.length + ')</button>' +
      CATS.map(function (c) {
        return '<button type="button" data-f="' + c[0] + '" class="f-' + c[0] + '" aria-pressed="' + (homeState.cat === c[0]) + '"' + (counts[c[0]] ? '' : ' disabled') + '>' + esc(c[1]) + ' (' + counts[c[0]] + ')</button>';
      }).join("") + '</div>' +
      '<p class="status" id="status" role="status" aria-live="polite"></p><div class="cc-grid" id="results"></div></section>' +

      (must.length ? '<section id="must"><h2>Must-see</h2><p class="lede">A few highlights from each district. Every district page lists all its must-sees.</p><div class="strip" tabindex="0" aria-label="Must-see places, scroll sideways for more">' + must.map(compactCard).join("") + '</div></section>' : '') +

      '<section id="districts"><h2>Districts</h2><p class="lede">All 31 districts, grouped by region. Districts marked Coming soon are still being researched.</p>' +
      REGIONS.map(function (r) {
        return '<h3 class="region-h">' + esc(r[0]) + '</h3><div class="dgrid">' + DISTRICTS.filter(function (d) { return d.region === r[0]; }).map(districtCard).join("") + '</div>';
      }).join("") + '</section>' +

      '<section id="how"><h2>How to use this guide</h2><div class="card"><ul class="notes" style="margin:0;padding-left:20px">' +
      '<li>Fees, timings and rules change. Many places have a <b>Check before you go</b> list where sources disagree or details may be out of date. Read it before you travel.</li>' +
      '<li>Distances are by road from central Bengaluru and from each district headquarters. Treat travel times as a rough guide.</li>' +
      '<li>Temples often have a dress code, and forest areas often need a permit or a guide. Each place lists what we found.</li>' +
      '<li>In an emergency in India, dial 112.</li></ul></div></section>' +
      (collage.length >= 8 ? '<details class="credits"><summary>Photo credits for the banner</summary><ul>' + collage.map(function (c) { return '<li><a href="#p/' + esc(c.p.id) + '">' + esc(c.p.name) + '</a>: ' + credit(c.ph) + '</li>'; }).join("") + '</ul></details>' : '') +
      footer() + '</main>';
    app.innerHTML = h;

    var input = $("#q"), results = $("#results"), status = $("#status");
    function draw() {
      var q = homeState.q.trim().toLowerCase(), cat = homeState.cat;
      if (!q && cat === "all") { results.innerHTML = ""; status.textContent = PLACES.length ? "Type to search, or pick a category." : "Places will appear here as districts are added."; return; }
      var terms = q.split(/\s+/).filter(Boolean);
      var list = PLACES.filter(function (p) {
        if (cat !== "all" && p.cat !== cat) return false;
        var hay = haystack(p);
        return terms.every(function (t) { return hay.indexOf(t) !== -1; });
      });
      var shown = list.slice(0, 60);
      results.innerHTML = shown.map(compactCard).join("");
      status.textContent = !list.length ? "No places match. Try a shorter word or another category." :
        list.length > shown.length ? "Showing the first " + shown.length + " of " + list.length + " places. Add a word to narrow it down." :
        list.length + (list.length === 1 ? " place matches." : " places match.");
    }
    input.addEventListener("input", function () { homeState.q = input.value; draw(); });
    app.querySelectorAll(".filters button").forEach(function (b) {
      b.addEventListener("click", function () {
        homeState.cat = b.getAttribute("data-f");
        app.querySelectorAll(".filters button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        draw();
      });
    });
    draw();
  }
  function districtCard(d) {
    if (!d.data) {
      return '<div class="dcard soon" aria-disabled="true"><h4>' + esc(d.name) + '</h4>' + (d.note ? '<span class="dnote">' + esc(d.note) + '</span>' : '') + '<span class="soon-tag">Coming soon</span></div>';
    }
    var D = d.data;
    return '<a class="dcard" href="#d/' + esc(d.id) + '"><h4>' + esc(dName(d)) + '</h4>' +
      (has(D.kannada) ? '<span class="kn" lang="kn">' + esc(D.kannada) + '</span>' : '') +
      (d.note ? '<span class="dnote">' + esc(d.note) + '</span>' : '') +
      '<dl>' + (has(D.hq) ? '<div><dt>HQ</dt><dd>' + esc(D.hq) + '</dd></div>' : '') +
      (has(D.fromBlr) ? '<div><dt>From Bengaluru</dt><dd>' + esc(D.fromBlr) + '</dd></div>' : '') + '</dl>' +
      '<span class="count">' + d.places.length + (d.places.length === 1 ? ' place' : ' places') + ' →</span></a>';
  }
  function footer(extra) {
    return '<footer>Karnataka Explorer. A plain guide to tourist places in every district of Karnataka, built from public sources listed on each page. Timings, fees and rules change, so confirm locally before you travel.' + (extra || '') + ' <a href="#home">All districts</a></footer>';
  }

  /* ---------- district page ---------- */
  function renderDistrict(d) {
    var D = d.data, name = dName(d), hash = "#d/" + d.id;
    document.title = name + " district · Karnataka Explorer";
    var guides = [];
    d.places.forEach(function (p) { if (p.guide && GUIDE_BY_ID[p.guide] && guides.indexOf(p.guide) === -1) guides.push(p.guide); });
    var counts = {}; d.places.forEach(function (p) { counts[p.cat] = (counts[p.cat] || 0) + 1; });
    var fest = arr(D.festivals).filter(function (f) { return f; });
    var i = COVERED.indexOf(d), prev = COVERED[(i + COVERED.length - 1) % COVERED.length], next = COVERED[(i + 1) % COVERED.length];

    var secs = [["overview", "Overview"], ["places", "Places"]];
    if (has(D.reach)) secs.push(["reach", "Getting there"]);
    if (fest.length) secs.push(["festivals", "Festivals"]);
    if (has(D.food)) secs.push(["food", "Food"]);
    if (guides.length) secs.push(["guides", "Deep guides"]);
    secs.push(["sources", "Sources"]);

    var h =
      '<header class="hero">' + (function () { // collage of the district's places, must-see first, one photo each
        var ps = d.places.filter(function (x) { return x.top && photoOf(x.id); }).concat(d.places.filter(function (x) { return !x.top && photoOf(x.id); })).slice(0, 5);
        return ps.length ? heroMedia(ps.map(function (x) { return photoOf(x.id); }), "dome", ps[0].name + ", " + name) : art(REGION_ART[d.region] || "dome", "art", "Illustration for " + name); })() +
      '<div class="hero-text">' + crumbs([["Home", "#home"], ["All districts", "#home"], [name]]) +
      '<div class="eyebrow">' + esc(d.region) + (d.note ? ' · ' + esc(d.note) : '') + '</div><h1>' + esc(name) + '</h1>' +
      (has(D.kannada) ? '<p class="kn-big" lang="kn">' + esc(D.kannada) + '</p>' : '') +
      '<div class="verdict"><span class="chip">' + d.places.length + (d.places.length === 1 ? ' place' : ' places') + '</span>' + (has(D.hq) ? '<span class="chip">HQ ' + esc(D.hq) + '</span>' : '') + '</div></div></header>' +
      secNav("All districts", "#home", hash, secs) +
      '<main class="wrap" id="main"><div class="facts">' + fact("HQ", D.hq) + fact("From Bengaluru", D.fromBlr) + fact("Best time", D.bestTime) + fact("Places", String(d.places.length)) + '</div>' +

      '<section id="overview"><h2>Overview</h2>' + (paras(D.intro) || '<p class="empty">An introduction is on its way.</p>') + '</section>' +

      '<section id="places"><h2>Places to visit</h2>' +
      (d.places.length ? '<div class="filters" role="group" aria-label="Filter places by category"><button type="button" data-f="all" aria-pressed="true">All (' + d.places.length + ')</button>' +
        CATS.filter(function (c) { return counts[c[0]]; }).map(function (c) { return '<button type="button" data-f="' + c[0] + '" class="f-' + c[0] + '" aria-pressed="false">' + esc(c[1]) + ' (' + counts[c[0]] + ')</button>'; }).join("") +
        '</div><div class="places" id="grid"></div>' : '<p class="empty">Places for this district are still being added.</p>') + '</section>' +

      (has(D.reach) ? '<section id="reach"><h2>Getting there</h2>' + paras(D.reach) + '</section>' : '') +
      (fest.length ? '<section id="festivals"><h2>Festivals</h2><div class="grid2">' + fest.map(function (f) {
        f = arr(f); return '<div class="card"><h3>' + esc(f[0]) + '</h3>' + (has(f[1]) ? '<p style="margin:6px 0 0">' + esc(f[1]) + '</p>' : '') + '</div>';
      }).join("") + '</div></section>' : '') +
      (has(D.food) ? '<section id="food"><h2>Food</h2>' + paras(D.food) + '</section>' : '') +
      (guides.length ? '<section id="guides"><h2>Deep guides</h2><div class="grid2">' + guides.map(guideLinkCard).join("") + '</div></section>' : '') +
      '<section id="sources"><h2>Sources</h2>' + sourcesList(D.sources) + photoCredits(d.places.filter(function (x) { return x.top && photoOf(x.id); }).concat(d.places.filter(function (x) { return !x.top && photoOf(x.id); })).slice(0, 5).map(function (x) { return photoOf(x.id); })) + '</section>' +

      (COVERED.length > 1 ? '<section id="more"><h2>More districts</h2><div class="grid2">' +
        [["Previous", prev], ["Next", next]].filter(function (x, k, a) { return k === 0 || x[1] !== a[0][1]; }).map(function (x) {
          return '<a class="card link" href="#d/' + esc(x[1].id) + '"><span class="tag">' + x[0] + ' district</span><h3 style="margin-top:6px">' + esc(dName(x[1])) + '</h3><p style="margin:6px 0 0">' + esc(x[1].region) + ' · ' + x[1].places.length + ' places</p><p class="go" style="margin:8px 0 0">Open the district →</p></a>';
        }).join("") + '</div></section>' : '') +
      footer(has(D.verified) ? ' District details last checked ' + esc(D.verified) + '.' : '') + '</main>';
    app.innerHTML = h;

    var grid = $("#grid");
    if (!grid) return;
    function draw(f) { grid.innerHTML = d.places.filter(function (p) { return f === "all" || p.cat === f; }).map(placeCard).join(""); }
    draw("all");
    app.querySelectorAll("#places .filters button").forEach(function (b) {
      b.addEventListener("click", function () {
        app.querySelectorAll("#places .filters button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        draw(b.getAttribute("data-f"));
      });
    });
  }
  function guideLinkCard(gid) {
    var g = GUIDE_BY_ID[gid];
    return '<a class="card link" href="#g/' + esc(gid) + '"><span class="tag">Deep guide</span><h3 style="margin-top:6px">' + esc(g.name) + '</h3><p style="margin:6px 0 0">' + esc(g.tagline) + '</p><p class="go" style="margin:8px 0 0">Read the full guide →</p></a>';
  }

  /* ---------- place page ---------- */
  function renderPlaceLite(p) {
    var d = p._d, D = d.data || {}, name = dName(d), hash = "#p/" + p.id;
    document.title = p.name + " · " + name + " · Karnataka Explorer";
    var i = d.places.indexOf(p), prev = d.places[(i + d.places.length - 1) % d.places.length], next = d.places[(i + 1) % d.places.length];
    var check = arr(p.checkFirst).filter(function (r) { return Array.isArray(r) && r.length; });
    var guide = p.guide && GUIDE_BY_ID[p.guide];
    var mapQ = p.mapQuery || [p.name, p.area, name, "Karnataka"].filter(has).join(", ");
    var where = [p.area, name === p.area ? "" : name + " district"].filter(has).join(" · ");

    var secs = [["overview", "Overview"]];
    if (has(p.highlights)) secs.push(["highlights", "Highlights"]);
    if (has(p.reach)) secs.push(["reach", "Getting there"]);
    if (has(p.tips)) secs.push(["tips", "Tips"]);
    if (check.length) secs.push(["verify", "Check first"]);
    if (guide) secs.push(["guide", "Deep guide"]);
    secs.push(["sources", "Sources"]);

    function short(s) { s = String(s); var m = s.match(/^[^.;(]{1,40}/); var t = m ? m[0].trim() : s; return t.length < s.length ? t + "…" : t; }
    var chips = [CAT_LABEL[p.cat], p.time, has(p.entry) ? "Entry: " + short(p.entry) : "", has(p.effort) ? p.effort + " effort" : ""].filter(has);
    var h =
      '<header class="hero">' + heroMedia(photosOf(p.id), placeArt(p), p.name) +
      '<div class="hero-text">' + crumbs([["Home", "#home"], [name, "#d/" + d.id], [p.name]]) +
      '<div class="eyebrow">' + esc(where) + '</div><h1>' + esc(p.name) + '</h1>' + (has(p.tagline) ? '<p>' + esc(p.tagline) + '</p>' : '') +
      '<div class="verdict">' + (p.top ? '<span class="chip">Must-see</span>' : '') + chips.map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join("") + '</div></div></header>' +
      secNav(name, "#d/" + d.id, hash, secs) +
      '<main class="wrap" id="main"><div class="facts">' + fact("Timings", p.timings) + fact("Entry", p.entry) + fact("Time needed", p.time) + fact("Best months", p.best) +
      fact("From Bengaluru", p.fromBlr) + fact(/bengaluru/i.test(D.hq || "") ? "Where in Bengaluru" : "From " + (D.hq || "district HQ"), p.fromHq) + '</div>' +

      '<section id="overview"><h2>Overview</h2>' + (paras(p.about) || (has(p.tagline) ? '<p>' + esc(p.tagline) + '</p>' : '')) +
      (has(p.tags) ? '<p class="taglist">' + arr(p.tags).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join("") + '</p>' : '') +
      '<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=' + esc(encodeURIComponent(mapQ)) + '">Open in Maps</a></section>' +

      (has(p.highlights) ? '<section id="highlights"><h2>Highlights</h2><ul class="hl">' + arr(p.highlights).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul></section>' : '') +
      (has(p.reach) ? '<section id="reach"><h2>Getting there</h2>' + paras(p.reach) + '</section>' : '') +
      (has(p.tips) ? '<section id="tips"><h2>Tips</h2><div class="card"><ul class="notes" style="margin:0;padding-left:20px">' + arr(p.tips).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ul></div></section>' : '') +
      (check.length ? '<section id="verify"><h2>Check before you go</h2><div class="flag"><p>Sources disagree on these details, or they may be out of date. Confirm them before you travel.</p><div class="scroll"><table><tbody>' + check.map(function (r) {
        return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>';
      }).join("") + '</tbody></table></div></div></section>' : '') +
      (guide ? '<section id="guide"><h2>Deep guide</h2>' + guideLinkCard(p.guide) + '</section>' : '') +
      '<section id="sources"><h2>Sources</h2>' + sourcesList(p.sources) + photoCredits(photosOf(p.id)) + '</section>' +

      (d.places.length > 1 ? '<section id="more"><h2>More in ' + esc(name) + '</h2><div class="grid2">' +
        [["Previous", prev], ["Next", next]].filter(function (x, k, a) { return k === 0 || x[1] !== a[0][1]; }).map(function (x) {
          var q = x[1];
          return '<a class="card link" href="#p/' + esc(q.id) + '"><span class="tag">' + x[0] + '</span>' + catTag(q.cat) + '<h3 style="margin-top:6px">' + esc(q.name) + '</h3><p style="margin:6px 0 0">' + esc([q.area, q.time].filter(has).join(" · ")) + '</p><p class="go" style="margin:8px 0 0">Open →</p></a>';
        }).join("") + '</div></section>' : '') +
      '<footer>' + (has(p.verified) ? 'Last checked ' + esc(p.verified) + ' from the sources listed above. ' : '') + 'Timings, fees and rules change, so confirm locally before you travel. <a href="#d/' + esc(d.id) + '">All places in ' + esc(name) + '</a> · <a href="#home">All districts</a></footer></main>';
    app.innerHTML = h;
  }

  /* ---------- deep guide page (Bangalore Explorer format) ---------- */
  var SECTIONS = [
    ["overview", "Overview"], ["when", "When"], ["reach", "Getting there"], ["trail", null], ["day", "Day plan"],
    ["history", "History"], ["pack", "Carry"], ["safety", "Safety"], ["food", "Food"], ["nearby", "Nearby"], ["verify", "Check first"], ["sources", "Sources"]
  ];
  function renderGuide(P) {
    document.title = P.name + " Guide · Karnataka Explorer";
    var hash = "#g/" + P.id, d = guideDistrict(P.id), dn = d ? dName(d) : "Home", dh = d && d.data ? "#d/" + d.id : "#home";
    var i = GUIDES.indexOf(P), prev = GUIDES[(i + GUIDES.length - 1) % GUIDES.length], next = GUIDES[(i + 1) % GUIDES.length];
    var stages = arr(P.stages), max = Math.max.apply(null, stages.map(function (s) { return s.mins || 0; }).concat([1]));
    var lab = ["Avoid", "Hot or limited", "Good", "Best"];

    var h =
      '<header class="hero">' + heroMedia(photosOf(P.id), P.art, P.name) +
      '<div class="hero-text">' + crumbs(d ? [["Home", "#home"], [dn, dh], [P.name + " guide"]] : [["Home", "#home"], [P.name + " guide"]]) +
      '<div class="eyebrow">Deep guide · ' + esc(P.region) + '</div><h1>' + esc(P.name) + '</h1><p>' + esc(P.tagline) + '</p>' +
      '<div class="verdict">' + arr(P.verdict).map(function (v) { return '<span class="chip">' + esc(v) + '</span>'; }).join("") + '</div></div></header>' +
      secNav(d ? dn : "All districts", dh, hash, SECTIONS.map(function (s) { return [s[0], s[1] || P.trailNav || "Visit"]; })) +
      '<main class="wrap" id="main"><div class="facts">' + arr(P.facts).map(function (f) { return fact(f.k, f.v, f.n); }).join("") + '</div>' +

      '<section id="overview"><h2>Overview</h2>' + paras(P.overview) +
      '<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=' + esc(encodeURIComponent(P.mapQuery || P.name)) + '">Open in Maps</a></section>' +

      '<section id="when"><h2>Best time to go</h2><div class="months">' + arr(P.months).map(function (m) { return '<div class="m r' + (+m[1] || 0) + '">' + esc(m[0]) + '<small>' + lab[+m[1] || 0] + '</small></div>'; }).join("") + '</div>' +
      '<div class="legend"><span><i style="background:var(--moss)"></i>Best</span><span><i style="background:var(--accent)"></i>Good</span><span><i style="background:#8a8a80"></i>' + esc(P.legendMid) + '</span><span><i style="background:var(--warn)"></i>' + esc(P.legendLow) + '</span></div>' +
      '<div style="margin-top:14px">' + paras(P.whenNotes) + '</div></section>' +

      '<section id="reach"><h2>Getting there</h2><div class="grid2">' + arr(P.reach).map(function (r) {
        return '<div class="card"><h3>' + esc(r.mode) + '</h3><p style="color:var(--muted);margin:2px 0 8px">' + esc(r.t) + '</p><p style="margin:0">' + esc(r.d) + '</p></div>';
      }).join("") + '</div></section>' +

      '<section id="trail"><h2>' + esc(P.trailTitle) + '</h2><ol class="stages">' + stages.map(function (s) {
        return '<li class="stage"><div class="t">' + esc(s.mins) + '<small>min</small></div><div><h3>' + esc(s.name) + '</h3><p style="margin:2px 0 4px;color:var(--muted)">' + esc(s.dist) + '</p><p style="margin:0">' + esc(s.d) + '</p><div class="bar" aria-hidden="true"><b style="width:' + Math.round((s.mins || 0) / max * 100) + '%"></b></div></div></li>';
      }).join("") + '</ol>' + (has(P.gates) ? '<p style="margin-top:14px">' + esc(P.gates) + '</p>' : '') + '</section>' +

      '<section id="day"><h2>A day plan from Bengaluru</h2><div class="scroll"><table><thead><tr><th>Time</th><th>Plan</th></tr></thead><tbody>' + arr(P.day).map(function (r) {
        return '<tr><td style="white-space:nowrap;font-variant-numeric:tabular-nums"><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td></tr>';
      }).join("") + '</tbody></table></div></section>' +

      '<section id="history"><h2>History</h2><ul class="timeline">' + arr(P.history).map(function (r) { return '<li><div class="y">' + esc(r[0]) + '</div>' + esc(r[1]) + '</li>'; }).join("") + '</ul></section>' +

      '<section id="pack"><h2>What to carry</h2><div class="card"><ul class="check" id="packlist"></ul></div></section>' +

      '<section id="safety"><h2>Safety and rules</h2><div class="grid2">' + arr(P.safety).map(function (s) {
        return '<div class="card"><span class="tag ' + (s.t === "go" ? "go" : "no") + '">' + (s.t === "go" ? "Do" : "Don’t") + '</span><h3 style="display:inline">' + esc(s.s) + '</h3><p style="margin:8px 0 0">' + esc(s.d) + '</p></div>';
      }).join("") + '</div></section>' +

      '<section id="food"><h2>Food and water</h2>' + paras(P.food) + '</section>' +

      '<section id="nearby"><h2>Nearby places</h2><div class="grid2">' + arr(P.nearby).map(function (n) {
        var inner = '<span class="tag">' + esc(n.t) + '</span><h3 style="margin-top:6px">' + esc(n.n) + '</h3><p style="margin:6px 0 0">' + esc(n.d) + '</p>';
        return n.link && GUIDE_BY_ID[n.link] ? '<a class="card link" href="#g/' + esc(n.link) + '">' + inner + '<p class="go" style="margin:8px 0 0">Read the guide →</p></a>' : '<div class="card">' + inner + '</div>';
      }).join("") + '</div></section>' +

      '<section id="verify"><h2>Check before you go</h2><div class="flag"><p>Sources disagree on these details. Confirm them on the day.</p><div class="scroll"><table><tbody>' + arr(P.verify).map(function (r) {
        return '<tr><th scope="row" style="white-space:nowrap">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>';
      }).join("") + '</tbody></table></div></div></section>' +

      '<section id="sources"><h2>Sources</h2>' + sourcesList(P.sources) + photoCredits(photosOf(P.id)) + '</section>' +

      (GUIDES.length > 1 ? '<section id="more"><h2>More deep guides</h2><div class="grid2">' +
        [prev, next].filter(function (p, k, a) { return a.indexOf(p) === k; }).map(function (p) {
          var c = p.card || {};
          return '<a class="card link" href="#g/' + esc(p.id) + '"><span class="tag">' + esc(KIND[p.kind] || "Guide") + '</span><h3 style="margin-top:6px">' + esc(p.name) + '</h3><p style="margin:6px 0 0">' + esc(c.from) + ' from Bengaluru · ' + esc(c.time) + '</p><p class="go" style="margin:8px 0 0">Read the guide →</p></a>';
        }).join("") + '</div></section>' : '') +

      '<footer>Details last checked ' + esc(P.verified) + ' from the sources listed above. Timings, fees and rules change, so confirm locally before you travel. ' +
      (d && d.data ? '<a href="' + esc(dh) + '">More in ' + esc(dn) + '</a> · ' : '') + '<a href="#home">All districts</a></footer></main>';
    app.innerHTML = h;

    /* packing checklist, remembered per guide when storage is available */
    var key = "pack:" + P.name, saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) {}
    var ul = $("#packlist");
    arr(P.pack).forEach(function (item, k) {
      var li = document.createElement("li"), lb = document.createElement("label"), cb = document.createElement("input"), sp = document.createElement("span");
      cb.type = "checkbox"; cb.checked = !!saved[k]; sp.textContent = item;
      cb.addEventListener("change", function () { saved[k] = cb.checked; try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {} });
      lb.appendChild(cb); lb.appendChild(sp); li.appendChild(lb); ul.appendChild(li);
    });
  }

  /* ---------- router ---------- */
  var current = null;
  function scrollToSec(sec) {
    var t = sec && document.getElementById(sec);
    if (t) t.scrollIntoView({ block: "start" }); else window.scrollTo(0, 0);
  }
  function route() {
    var h = (location.hash || "").replace(/^#/, "");
    try { h = decodeURIComponent(h); } catch (e) {}
    var m = /^([dpg])\/([a-z0-9-]+)$/.exec(h), target = null, render = null;
    if (!h || h === "home") { target = "home"; render = renderHome; }
    else if (m && m[1] === "d" && DIST_BY_ID[m[2]] && DIST_BY_ID[m[2]].data) { target = DIST_BY_ID[m[2]]; render = renderDistrict; }
    else if (m && m[1] === "p" && PLACE_BY_ID[m[2]]) { target = PLACE_BY_ID[m[2]]; render = renderPlaceLite; }
    else if (m && m[1] === "g" && GUIDE_BY_ID[m[2]]) { target = GUIDE_BY_ID[m[2]]; render = renderGuide; }
    if (!render) { location.replace("#home"); return; }
    var key = h || "home";
    if (current !== key) {
      try { render(target); }
      catch (e) {
        if (window.console) console.error(e);
        app.innerHTML = '<main class="wrap" id="main"><section><h2>Something went wrong</h2><p>This page could not be shown. <a href="#home">Go back to all districts</a>.</p></section></main>';
      }
      current = key;
      window.scrollTo(0, 0);
    }
  }
  /* section jumps: scroll without touching the hash (the hash holds the route) */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("nav.sec a[data-sec]");
    if (!a) return;
    e.preventDefault();
    scrollToSec(a.getAttribute("data-sec"));
  });
  /* ---------- quick search: on every page (Search button or "/") ---------- */
  var qs = document.createElement("div");
  qs.className = "qs"; qs.hidden = true;
  qs.innerHTML = '<div class="qs-box" role="dialog" aria-modal="true" aria-label="Search places">' +
    '<div class="qs-top"><label class="qs-label" for="qs-in">Search places</label><button type="button" class="qs-close" aria-label="Close search">Close</button></div>' +
    '<input id="qs-in" type="search" autocomplete="off" spellcheck="false" placeholder="Try Hampi, Jog Falls, Coorg, trek" role="combobox" aria-expanded="true" aria-controls="qs-list" aria-autocomplete="list">' +
    '<p class="qs-status" aria-live="polite"></p><ul id="qs-list" class="qs-list" role="listbox"></ul></div>';
  var qsBtn = document.createElement("button");
  qsBtn.type = "button"; qsBtn.className = "qs-btn"; qsBtn.setAttribute("data-qs-open", ""); qsBtn.setAttribute("aria-label", "Search places (press /)");
  qsBtn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>Search</span>';
  document.body.appendChild(qsBtn); document.body.appendChild(qs);
  var qsIn = qs.querySelector("input"), qsList = qs.querySelector(".qs-list"), qsStatus = qs.querySelector(".qs-status"), qsSel = 0, qsItems = [], qsLastFocus = null;
  function qsFold(t) { return String(t || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, ""); }
  function qsSearch(q) {
    var terms = qsFold(q).trim().split(/\s+/).filter(Boolean); if (!terms.length) return [];
    var out = [];
    DISTRICTS.forEach(function (d) {
      if (!d.data) return;
      var name = qsFold(dName(d)), hay = name + " " + qsFold(d.name) + " " + qsFold(d.data.hq) + " district";
      if (!terms.every(function (t) { return hay.indexOf(t) !== -1; })) return;
      out.push({ href: "#d/" + d.id, title: dName(d), sub: "District · " + d.places.length + " places", score: (name.indexOf(terms[0]) === 0 ? 300 : 150) });
    });
    PLACES.forEach(function (p) {
      var name = qsFold(p.name), hay = qsFold(haystack(p));
      if (!terms.every(function (t) { return hay.indexOf(t) !== -1; })) return;
      var sc = 0;
      terms.forEach(function (t) { if (name.indexOf(t) === 0) sc += 100; else if (name.indexOf(" " + t) !== -1) sc += 60; else if (name.indexOf(t) !== -1) sc += 30; });
      if (p.top) sc += 15; if (photoOf(p.id)) sc += 5;
      out.push({ href: "#p/" + p.id, title: p.name, sub: [CAT_LABEL[p.cat], p.area, dName(p._d)].filter(has).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(" · "), ph: photoOf(p.id), score: sc });
    });
    return out.sort(function (a, b) { return b.score - a.score || a.title.localeCompare(b.title); });
  }
  function qsDraw() {
    var all = qsSearch(qsIn.value); qsItems = all.slice(0, 30); qsSel = 0;
    qsList.innerHTML = qsItems.map(function (r, i) {
      return '<li role="option" id="qs-o' + i + '" aria-selected="' + (i === 0) + '"><a href="' + esc(r.href) + '">' +
        (r.ph ? '<img src="' + esc(safeUrl(sized(r.ph.src, 250))) + '" alt="" loading="lazy">' : '<span class="qs-noimg" aria-hidden="true"></span>') +
        '<span><b>' + esc(r.title) + '</b><small>' + esc(r.sub) + '</small></span></a></li>';
    }).join("");
    qsIn.setAttribute("aria-activedescendant", qsItems.length ? "qs-o0" : "");
    qsStatus.textContent = !qsIn.value.trim() ? "Type a place, town, district or a word like waterfall." :
      !all.length ? "No places match. Try a shorter word." : all.length > qsItems.length ? "Top " + qsItems.length + " of " + all.length + " matches. Add a word to narrow it down." : all.length + (all.length === 1 ? " match." : " matches.");
  }
  function qsMove(k) {
    if (!qsItems.length) return;
    qsSel = (qsSel + k + qsItems.length) % qsItems.length;
    qsList.querySelectorAll("li").forEach(function (li, i) { li.setAttribute("aria-selected", i === qsSel ? "true" : "false"); });
    var li = document.getElementById("qs-o" + qsSel); li.scrollIntoView({ block: "nearest" }); qsIn.setAttribute("aria-activedescendant", li.id);
  }
  function qsOpen(text) {
    qsLastFocus = document.activeElement; qs.hidden = false; document.documentElement.classList.add("qs-on");
    if (typeof text === "string") qsIn.value = text;
    qsDraw(); qsIn.focus(); qsIn.select();
  }
  function qsClose() { qs.hidden = true; document.documentElement.classList.remove("qs-on"); if (qsLastFocus && qsLastFocus.focus) qsLastFocus.focus(); }
  qsIn.addEventListener("input", qsDraw);
  qsIn.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); qsMove(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); qsMove(-1); }
    else if (e.key === "Enter" && qsItems[qsSel]) { e.preventDefault(); qsClose(); location.hash = qsItems[qsSel].href; }
  });
  qs.addEventListener("click", function (e) {
    if (e.target === qs || e.target.closest(".qs-close")) { qsClose(); return; }
    if (e.target.closest(".qs-list a")) { qs.hidden = true; document.documentElement.classList.remove("qs-on"); }
  });
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-qs-open]"); if (b) { e.preventDefault(); qsOpen(); } });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !qs.hidden) { qsClose(); return; }
    var t = e.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if (qs.hidden && !typing && (e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"))) { e.preventDefault(); qsOpen(); }
  });

  window.addEventListener("hashchange", route);
  route();
})();
