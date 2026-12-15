# Fill pass: replace "Not confirmed" timings and entry fees

Read docs/RESEARCH_BRIEF.md (rules on honesty, sources, style) and the end of
docs/SECOND_PASS.md (Wikipedia rate limits). Only edit your assigned files.

1. List the places in your files whose `timings` or `entry` contain "Not confirmed".
   Do places with `top: true` first, then the rest.
2. For each, look for a source that states the timing or fee: Karnataka Tourism
   (https://karnatakatourism.org/en/tour-item/<slug>/ via scripts/fetch-text.js),
   Deccan Herald / The Hindu articles (WebSearch "<place> timings" / "<place> entry fee",
   then read the article directly), Wikipedia, ASI (ticketed monuments list),
   Aranya Vihaara for forest treks, temple trust pages via WebFetch.
3. Write what the source says, e.g. "6 am to 1 pm and 4 to 8:30 pm (temple trust)".
   Valid sourced statements also count: "Open all day; no gate" or "Free" when a
   source says it is a free public lake/park/temple. Add the source URL to `sources`.
   If sources disagree, give both and add a `checkFirst` row.
4. If nothing states it, keep "Not confirmed" but make it useful, e.g.
   "Not confirmed. Temples here usually open early morning to midday and again in the
   evening; ask locally." Never invent a number.
5. Validate (`node scripts/validate.js <files>`) and save after every few places.
Reply in at most 80 words: fields filled per district, and how many remain.
