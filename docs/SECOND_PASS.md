# Second pass brief (deepen and fact-check existing districts)

Read docs/RESEARCH_BRIEF.md and docs/DATA_SCHEMA.md first; all their rules apply.
Direct reads now work with no cap (see "Direct reads now work" in the brief). Use them.

For each district file you are assigned (only edit those files; for a district split into
several files, edit any of its files):
1. ADD MISSING PLACES. Fetch the district's Wikipedia page and Karnataka Tourism listing
   (https://karnatakatourism.org/en/ and search), and compare with the places already in
   the file. Add every genuine tourist place that is missing (temples, forts, falls, lakes,
   hills, sanctuaries, museums, craft villages, beaches). Targets: at least 15 places for small
   districts, 25+ for rich ones, 40+ for Bengaluru Urban, Mysuru, Uttara Kannada,
   Vijayanagara (each major Hampi monument is its own place).
2. FILL "Not confirmed". For existing places, try to confirm timings, entry fees and
   distance from Bengaluru using Karnataka Tourism, ASI (asi.nic.in ticketed monument list),
   Wikipedia, and Deccan Herald / The Hindu news (search "<place> entry fee" or "<place>
   timings" via WebSearch, then read the article directly). Replace "Not confirmed" only with
   sourced facts, and add the source. Distances from Bengaluru may come from Wikipedia or
   Karnataka Tourism; label approximations with ≈.
3. CURRENT STATUS. For treks, waterfalls, beaches, safaris and big temples, search 2025-2026
   news for closures, bans, booking rules or fee changes, and update tips/checkFirst.
4. Keep each place's `verified` as "15 Dec 2026" when you re-checked it.
5. Run `node scripts/validate.js <your files>` until 0 errors. Save after each district.

Reply in at most 100 words: places before/after per district, and key current issues.

Wikipedia rate-limits fast readers (HTTP 429). Wait 2 seconds between Wikipedia reads
(`sleep 2`), and prefer one API call that fetches several titles at once:
`...&titles=Gol_Gumbaz|Ibrahim_Rauza|Bara_Kaman&exintro=0`.
