# Karnataka Explorer data format

Each district lives in `data/districts/<district-id>.js`. A district that is split
across researchers can add more files named `data/districts/<district-id>--<part>.js`;
the site merges every `KA.add` call that shares an `id`. Only ONE file per district
carries the district fields (name, intro, ...). Part files carry just `id` and `places`.

```js
KA.add({
  id: "mysuru",                       // district id, kebab-case (see list below)
  name: "Mysuru",
  kannada: "ಮೈಸೂರು",
  hq: "Mysuru",                       // district headquarters town
  region: "South Karnataka",          // one of: Bengaluru region, South Karnataka, Malnad, Coast, Central Karnataka, North Karnataka, Kalyana Karnataka
  fromBlr: "≈145 km · 3 hr by road",  // HQ from Bengaluru
  intro: ["2-3 short paragraphs for a tourist: what the district is known for, how to plan."],
  bestTime: "October to February. Dasara falls in September or October.",
  reach: "How to reach the HQ from Bengaluru by road, rail and air.",
  festivals: [["Mysuru Dasara", "Ten days in September or October. ..."]],
  food: "Local dishes worth trying and where.",
  verified: "15 Dec 2026",
  sources: [["Mysuru district official website, Tourism", "https://mysore.nic.in/en/tourism/"]],
  places: [ /* PLACE objects, most important first */ ]
});
```

## PLACE object

```js
{
  id: "mysuru-palace",               // GLOBALLY unique kebab-case. Prefix with the town if the name is common (e.g. "srirangapatna-ranganathaswamy-temple")
  name: "Mysuru Palace (Amba Vilas)",
  cat: "heritage",                   // exactly one category key, see below
  top: true,                         // optional. Must-see in this district. At most 6 per district
  tags: ["palace", "light show"],    // 1-5 short lowercase words
  area: "Mysuru city",               // town or taluk
  tagline: "One plain sentence, at most 30 words.",
  about: ["2-3 paragraphs. Facts only: what it is, history, why visit."],
  highlights: ["3-6 things to see or do there"],
  time: "2-3 hrs",                   // time needed on site
  timings: "10 am to 5:30 pm, daily", // or "Open all day", or "Not confirmed"
  entry: "₹120 adults, ₹70 children (6-18)", // or "Free"; give foreigner fee if different
  best: "Oct-Feb",                   // best months, short
  effort: "Easy",                    // Easy | Moderate | Hard  (walking/climbing involved)
  fromBlr: "≈150 km · 3-3.5 hr",     // from Bengaluru by road
  fromHq: "In the city",             // from district HQ, e.g. "≈35 km from Mysuru"
  reach: "Nearest railway station, bus, road route, last-mile options.",
  tips: ["Practical tips: dress code, permits/bookings, photography rules, closures, crowds, safety, toilets, food nearby."],
  checkFirst: [["Opening hours", "Karnataka Tourism says X; the temple trust says Y."]], // where sources disagree or info may be stale; may be []
  mapQuery: "Mysore Palace, Mysuru, Karnataka", // Google Maps search text that finds the exact place
  guide: "cubbon-park",              // optional: id of a deep guide in data/guides/ (only these exist: cubbon-park, lalbagh-botanical-garden, madhugiri-hill, netravathi-peak, kudremukh-peak)
  verified: "15 Dec 2026",          // date you checked
  sources: [["Karnataka Tourism, Mysore Palace", "https://karnatakatourism.org/..."], ["...", "..."]] // at least 2, real URLs you actually opened or saw in search results
}
```

## Category keys (`cat`)

| key | label | what goes here |
|---|---|---|
| heritage | Heritage & forts | palaces, forts, monuments, ruins, historic buildings, stepwells, inscriptions |
| worship | Temples & shrines | temples, mosques, dargahs, churches, Jain basadis, monasteries |
| wildlife | Wildlife & forests | national parks, tiger reserves, sanctuaries, bird sanctuaries, safaris, elephant camps |
| hills | Hills & treks | hills, peaks, treks, viewpoints, hill stations, caves |
| falls | Waterfalls | waterfalls |
| water | Lakes, rivers & dams | lakes, dams, reservoirs, river spots, backwaters, rafting, coracle |
| beach | Beaches & islands | beaches, islands, sea forts reached by boat |
| garden | Parks & gardens | parks, gardens, zoos, plantations open to visitors |
| museum | Museums & culture | museums, galleries, science centres, craft villages, cultural centres |
| city | City & experiences | markets, neighbourhoods, food streets, amusement parks, adventure, experiences |

## District ids (31)

bengaluru-urban, bengaluru-rural, bengaluru-south (formerly Ramanagara), chikkaballapura, kolar,
tumakuru, mandya, mysuru, chamarajanagar, kodagu, hassan, chikkamagaluru, shivamogga,
dakshina-kannada, udupi, uttara-kannada, chitradurga, davanagere, vijayanagara, ballari,
koppal, raichur, yadgir, bagalkote, vijayapura, belagavi, dharwad, gadag, haveri,
kalaburagi, bidar

## Validate

`node scripts/validate.js data/districts/<file>.js` (no args = all files).
