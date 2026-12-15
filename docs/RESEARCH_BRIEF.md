# Research brief for a Karnataka Explorer district

You research tourist places for Karnataka Explorer, a plain, practical travel guide
for people new to Karnataka (a sister site to "Bangalore Explorer"). Today is 15 Dec 2026.

## Your job
1. Read `docs/DATA_SCHEMA.md` (the exact format) and skim `data/guides/cubbon-park.js`
   for the writing tone (it is the gold standard for tone and honesty).
2. Build the full list of places a tourist can visit in your district(s). Be thorough:
   famous sights AND lesser-known ones. Find candidates in:
   - Karnataka Tourism (karnatakatourism.org, search "<place> karnatakatourism")
   - the district's official NIC website (e.g. <district>.nic.in, "Tourism" / "Places of Interest")
   - Wikipedia "<district> district" and "Tourism in <district>" pages, ASI monument lists
   - Karnataka Forest Department / Aranya Vihaara (eco-tourism and trek bookings)
   - reputable travel sites and Indian newspapers (Deccan Herald, The Hindu, Times of India, Star of Mysore, Udayavani English)
   Aim for 20-35 places per district (more for very rich districts). Only include places
   inside the district's CURRENT boundaries (check: e.g. Hampi is in Vijayanagara district,
   created 2021; Ramanagara district was renamed Bengaluru South in 2025). Skip private
   businesses (hotels, resorts, ordinary malls) unless they are a genuine attraction.
3. Research each place before you write it. For every place, confirm with at least 2
   independent sources, and look for CURRENT (2025-2026) information on: timings, entry
   fees, closures/bans (trek bans, monsoon closures, forest permits, restoration works),
   booking requirements, and access. Search news for "<place> 2026" / "<place> closed".
4. Fact-check before you finalise each place: re-read every number (timings, fees,
   distances, years, heights) against your sources. If you cannot confirm a detail,
   write "Not confirmed" and add a `checkFirst` row. If sources disagree, say so in
   `checkFirst` with who says what. NEVER invent a fact, URL, fee or timing.
   Sources must be real URLs you saw in search results or opened.
5. Write the file(s) and run `node scripts/validate.js <your files>` until there are 0 errors.
   Fix warnings where you can (no em dashes, taglines under 30 words).

## Writing style
- Plain English, short sentences, full sentences. No hype words (stunning, breathtaking,
  must-visit, nestled, hidden gem, paradise). No em dashes. Use "Bengaluru" for the city.
- Practical and honest: what it is, how to get there, what it costs, what the rules are,
  what to watch out for. Use ₹ for rupees. Distances as "≈120 km · 2.5 hr".
- `about`: 2 paragraphs is typical; 3 for big sights. `tips`: 3-6 items.
- Order places most important first; mark up to 6 must-sees with `top: true`.

## Rules
- Write only your own files in `data/districts/`. Do not edit other files, do not run git.
- For a big district split between researchers, stay inside your assigned scope so places
  are not duplicated.
- When done, reply with at most 120 words: file(s) written, number of places, and any
  important current issues you found (closures, bans). No other output.

## Save as you go
Create your file early (district fields + empty places) and append places in batches of
3-5 as you finish them, running the validator each time. If you are interrupted, the
finished places must already be saved. Keep research efficient: 2-4 searches per place
is usually enough; use WebFetch only when a search snippet is not enough.

## WebFetch budget (important)
WebFetch is shared and limited to about 100 calls per hour across all researchers, and you
get about 45. Spend them well:
- First fetch 2-3 pages that list MANY places with details: the district's NIC tourism
  page, the Wikipedia district page or "Tourism in X" page, Karnataka Tourism's district page.
- Then fetch one page per place only when needed (usually its Karnataka Tourism or Wikipedia
  page). Use WebSearch (it is not limited the same way) for current news, timings and fees,
  using specific queries like "Abbey Falls entry fee 2026" or "Kodachadri trek ban 2026".
- If WebFetch starts failing with a budget error, finish with WebSearch only, and still
  include only facts you saw in a source. Do not stop early: write every place you can
  support with at least 2 sources.

## Direct page reads (if allowed)
First test: `curl -s -o /dev/null -w "%{http_code}" https://en.wikipedia.org/wiki/Karnataka`.
If it prints 200, read pages from allowed hosts with
`node scripts/fetch-text.js <url>` (prints readable text) instead of WebFetch: it has no
hourly cap. Use WebFetch only for hosts that curl cannot reach.

## Direct reads now work (15 Dec, 08:45 UTC)
These hosts are reachable with no hourly cap through `node scripts/fetch-text.js <url> [maxChars]`:
en.wikipedia.org, karnatakatourism.org (use https://karnatakatourism.org/en/tour-item/<slug>/),
www.deccanherald.com, www.thehindu.com, asi.nic.in. Prefer them over WebFetch.
For Wikipedia, the cleanest text is the API:
`node scripts/fetch-text.js "https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&titles=Gol_Gumbaz"`
Use WebFetch (capped) only for other hosts.
