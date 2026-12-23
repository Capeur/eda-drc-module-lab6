# Part 3 — The rule id (slides 20–28)

Scene: `pattern` (lesson-animator engine 5.11.0). One storyboard drives EN + FR + ZH.
Source script: `courses/learn_drc/module02-03-violation-markers/transcript.md` slides 20–28 (23 sentences),
per `tools/lab06-notes/LESSON_PLANS.md` (Part 3) and the standing gates of
`tools/drc-synthesis/CURRICULUM_MAP.md` (Lab 06 row).

## Inputs

| Input | Value |
|---|---|
| Transcript EN | `../eda-learning-lab06-drc/courses/learn_drc/module02-03-violation-markers/transcript.md` slides 20–28 |
| Transcript FR | `i18n/fr/module02-03-violation-markers/transcript.md` slides 20–28 (site repo) |
| Transcript ZH | `i18n/zh/module02-03-violation-markers/transcript.md` slides 20–28 (site repo) |
| Slide range | 20–28 (23 sentences per language; counts match per slide: 3,2,4,3,2,2,3,2,2) |
| Voices | EN `en-US-AndrewMultilingualNeural` · FR `fr-FR-RemyMultilingualNeural` · ZH `zh-CN-YunxiNeural`, all `--rate=-4%` |
| Lab data | `lessons/part-3/data/tiny_drc.json` = `examples/violation_markers_check.py --json` on the canonical instance (identical to part-1/part-2 files, md5 `540667e6…`; 2 scene markers + 8 measurements, engine re-verified both ways) |
| Output | `docs/lessons/part-3/` (EN), `docs/fr/lessons/part-3/` (FR), `docs/zh/lessons/part-3/` (ZH) |

## Curriculum gates (CURRICULUM_MAP.md, Lab 06 row)

- **(a) Intro bridge:** satisfied by Part 1 (opens from the Lab 05 takeaway). Part 3 opens by answering
  Part 2's closing card — S20 "The rule id." — then reads that field.
- **(b) Zero overlap:** width/space/enclosure semantics are never re-explained — no `gap`/`width`
  measurement keys, no margin readouts, no single-type run widgets anywhere in this part (those readouts
  belong to Labs 03–05 and to Part 4's record walkthrough). The chip/deck are referenced as given; the
  only shape interaction is a camera zoom + highlight ring on D while S21 names its record's id. The
  scene's built-in Pair/Width try-it bench stays (blessed by the CURRICULUM_MAP scene-fit note item 4);
  no enclosure/boolean bench mode is implied. The S26 headline *references* the browser lab's marker
  table (the Stage 4 lab's widget) in text only — no scene widget is drawn for it.
- **(c) Handoff hook to Lab 07:** not in this part (it closes Part 5, S48). This part's closing card
  points forward to Part 4 (same lab).
- **(d) N+1 ban:** no boolean visual, no hit list, no cross-layer classifier, no engine ok badge, no
  goldens tally, no offline table — narration, overlays, all three languages. The rule ids named
  (W.M1, W.M2, W.VIA) are width-rule ids from Lab 02's deck, referenced as given.

## Scene limits honored (LESSON_PLANS Wishes 1–3, UPGRADE_NOTES §14)

- No enclosure measurement overlay exists → this part shows **no measurements at all** and **no scene
  markers** (`markers: 0` throughout); the counter widget never appears.
- Scene markers carry no `rule_id` → the rule id rides in overlay text only (the S21 tag "rule id on D:
  W.M1", the S27 tag listing the width rule ids); scene marker objects are never used to carry it.
- `claims: []` — no engine-claimable number is spoken in Part 3 (rule ids are identifiers, not
  measurements; the chip/deck facts in the note are verified by `tools/lab06-notes/stage3_facts.py`).
- Never claim `{"markers": 3}` (measured FAIL); the scene implies exactly 2 markers on tiny_drc.

## Mid-part "Pause & Predict" checkpoints (auto-lab SKILL.md, Standing UI requirements items 3–4)

Two mid-part checkpoints in addition to the closing question, each a NON-TRIVIAL PRE-REVEAL prediction
with its own `{"type": "question", "q": i}` overlay, auto-pause, 3 options with instant EN/FR/ZH replies,
Skip/Continue, and a 2.5 s designed pause:

| # | At | Question (EN) | Answer | Revealed by |
|---|---|---|---|---|
| Q0 | `slide:22:end+0.3` | One shape can be checked by several deck rules. If two different rules ever flagged the same shape, would the list hold one record carrying both rule ids? | No — each violation gets its own record, with one id (options: one record lists both ids / **each violation its own record, one id** / only the first id kept) | S23 (slide 23): "Every record carries exactly one id. … One record, one rule, one id." |
| Q1 | `slide:26:end+0.3` | Two records in the list both come from width rules. Must they carry the same rule id? | No — the id names the exact rule, not just the type (options: same type same id / **id names the exact rule** / depends on shape names) | S27 (slide 27): "Two records can share a type and still carry different ids. The id, not the type, names the exact rule." + the W.M1 · W.M2 · W.VIA tag |
| closing | `slide:28:end+0.3` | Width records carry a value and a layer. Does the enclosure record carry the same fields? | No — different fields (options: same fields / **different fields** / same plus one extra) | Part 4, S29–S37 (record walkthrough) |

Pre-reveal verification (read top to bottom): at Q0's `at` the only active overlay is the card itself
(the S22 headline ends at `slide:22:end`); slides 20–22 narration says each record carries *the* id of
*the* rule that produced it and tells the luggage-tag analogy, but never addresses the two-rules-one-shape
case — the explicit answer ("exactly one id", "one record, one rule, one id") is first spoken at S23,
after the card. At Q1's `at` the only active overlay is the card itself (the S26 headline ends at
`slide:26:end`); slides 20–26 never state that same-type records can carry different ids (only W.M1 is
ever named before S27), and no page text, chapter title, note or tag active at that time contains the
answer (the W.M1 · W.M2 · W.VIA tag starts at `@share`, inside S27, after the card). Question texts
avoid their answer words (Q0 never says "one record, one rule, one id"; Q1 never says "different";
the closing text never says "different fields"). Option labels carry no accent markup (checker-enforced).

All three cards dim the scene (`dim: 0.25`) for exactly their card window, so the centered card never
covers a shape (dimmed layers are excluded from the checker's collision test); every other overlay ends
at the card window's start, so no text-over-text overlap is possible. Checkpoint spacing: Q0→Q1 spans
slides 23–26 (10 sentences), Q1→closing spans slides 27–28 (4 sentences) — all ≥ 2.5 s apart,
checker-verified.

## Storyboard notes

- `initial: {camera: "chip", focus: "all", markers: 0}`. Camera: whole chip throughout, out to the full
  stage at `@keyed` (S25) — same discipline as Part 2. The Stage-3 plan sketched a `camera: "D"` zoom at
  S21; it was **dropped after measurement**: under the D shot, node C (M2, upper-left of the chip) lands
  in the top-left headline zone and check_lesson warned "text covers node C" 3× per language (draft
  build, measured). The highlight ring on D (`hl: "D"` at `@copied`, cleared at `slide:23`) plus the
  W.M1 tag carries the S21 idea instead. Dim keys: `0.25` at `@luggage` (S22 analogy, held through the
  Q0 card), back to `1` at `slide:23`; `0.25` bracketing the Q1 card (`slide:26:end-0.3`→`slide:27`)
  and the closing card (`slide:28:end-0.3`→end).
- Headlines sit top-left (x:3, y:4, size 3.6, width 42) for FR room, one per slide idea, each ending at
  the next card window's start; subs appear on their anchor word via `{piece@anchor}`. A `term` card
  ("Rule id", x:64/y:4/w:32 — the part-1 proven position) introduces the term at `@ruleid+0.3`.
- Two `tag` overlays top-right (x:56, y:4, width 40 — the part-2 proven pill position): "rule id on D:
  W.M1" at `@wm1` (S21) and "width rule ids: W.M1 · W.M2 · W.VIA" at `@share` (S27, part of Q1's
  reveal). Both stay clear of the headline column (x 3–45 vs 56–96).
- Scene strings (bench, verdicts) use the engine's built-in EN/FR/ZH I18N — consistent with the
  narration's vocabulary; no overrides needed. No per-option reaction clips (same as Part 2; Part 1
  carried one anim-only pulse).
- FR/ZH free text was localized by the lab-localizer subagent (mechanical translation, model
  mistral-5-0-nano) from `lessons/part-3/i18n-task.json` into `lessons/part-3/i18n-strings.json`, then
  reviewed and merged here (anchors were chosen against the real transcripts, not translated; all
  14 anchors × 3 languages verified with lessonlib `find_anchor_sentence`).

## Commands (from the site repo; `P=/home/capeur/eda-venv/bin/python`, `SK=~/.vibe/skills/lesson-animator`, `T=../eda-learning-lab06-drc`)

```bash
export PYTHONDONTWRITEBYTECODE=1; unset LD_LIBRARY_PATH
# Data (canonical instance, read-only teacher clone)
$P $T/courses/learn_drc/module02-03-violation-markers/examples/violation_markers_check.py --json > lessons/part-3/data/tiny_drc.json
# Draft timing (silent, no VPN) — EN / FR
$P $SK/scripts/draft_timing.py --transcript $T/courses/learn_drc/module02-03-violation-markers/transcript.md --slides 20-28 --lang en --storyboard lessons/part-3/storyboard.json --repo $T --out-audio build/lessons/part-3/draft-en.m4a --out-timing build/lessons/part-3/timing-en-draft.json
# (same for fr -> i18n/fr/module02-03-violation-markers/transcript.md)
# Draft builds + checks
$P $SK/scripts/build_lesson.py --storyboard lessons/part-3/storyboard.json --timing build/lessons/part-3/timing-en-draft.json --audio build/lessons/part-3/draft-en.m4a --lang en --out build/lessons/part-3/en-draft --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-3/data/tiny_drc.json
$P $SK/scripts/check_lesson.py build/lessons/part-3/en-draft/index.html --sheets build/lessons/part-3/check-en-draft
# (same for fr -> fr-draft)
# Voices (network; finished sentences cached in .cache/voice)
$P $SK/scripts/voice_build.py --transcript <transcript> --slides 20-28 --lang <lang> --voice <voice> --rate=-4% --storyboard lessons/part-3/storyboard.json --repo $T --workdir .cache/voice --out-audio build/lessons/part-3/lesson-<lang>.m4a --out-timing build/lessons/part-3/timing-<lang>.json
# ZH subs (for the EN/FR pages' subtitle menus)
$P $SK/scripts/subs_build.py --transcript i18n/zh/module02-03-violation-markers/transcript.md --slides 20-28 --lang zh --against build/lessons/part-3/timing-en.json --out build/lessons/part-3/subs-zh.json
# Final builds
$P $SK/scripts/build_lesson.py --storyboard lessons/part-3/storyboard.json --timing build/lessons/part-3/timing-en.json --audio build/lessons/part-3/lesson-en.m4a --lang en --out docs/lessons/part-3 --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-3/data/tiny_drc.json --subs fr=build/lessons/part-3/timing-fr.json --subs zh=build/lessons/part-3/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang fr --out docs/fr/lessons/part-3 --subs en=build/lessons/part-3/timing-en.json --subs zh=build/lessons/part-3/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang zh --out docs/zh/lessons/part-3 --subs en=build/lessons/part-3/timing-en.json --subs fr=build/lessons/part-3/timing-fr.json
# Checks (all three)
$P $SK/scripts/check_lesson.py docs/lessons/part-3/index.html docs/fr/lessons/part-3/index.html docs/zh/lessons/part-3/index.html --sheets build/lessons/part-3/check-final
# Players + site + tests (exact player flags preserved in docs/*/lessons/build-cmd.json)
$P $SK/scripts/build_player.py --lessons docs/lessons --lang en --heading "DRC violations" --eyebrow "Lab 06 · animated lessons" --other fr=fr/lessons/index.html --other zh=zh/lessons/index.html --back ../index.html#lessons --back-label "Back to the lab page" --next-url ../tools/violation-markers/index.html --next-label "Open the browser lab" --storage-key lab06-lessons
# (fr: --lessons docs/fr/lessons --lang fr --heading "Violations DRC" --eyebrow "Lab 06 · leçons animées" --other en=../lessons/index.html --other zh=../zh/lessons/index.html --back ../index.html#lessons --back-label "Retour à la page du lab" --next-url ../tools/violation-markers/index.html --next-label "Ouvrir le lab dans le navigateur" --storage-key lab06-lessons)
# (zh: --lessons docs/zh/lessons --lang zh --heading "DRC 违规" --eyebrow "实验六 · 动画课" --other en=../lessons/index.html --other fr=../fr/lessons/index.html --back ../index.html#lessons --back-label "返回实验页面" --next-url ../tools/violation-markers/index.html --next-label "打开浏览器实验" --storage-key lab06-lessons)
$P build_site.py --repo $T
$P $SK/scripts/serve.py docs 8090 &   # then: $P tools/test_site.py; kill the server
```

## Check results

- Anchor verification (lessonlib `find_anchor_sentence` on the real transcripts, anchors read back from
  the merged storyboard): 14 anchors × 3 languages, all resolve on the intended sentences; sentence
  counts per slide identical across EN/FR/ZH (3,2,4,3,2,2,3,2,2 = 23).
- FR/ZH free text: localized by the lab-localizer subagent (55 paths), then reviewed — 18 corrections
  applied before merge (FR "la slide suivante" → "la diapositive suivante" ×9, ZH "下一张幻灯片" →
  "下一页" ×6, ZH pageTitle/eyebrow matched to the part-1/2 style, three ZH "规则 deck 规则"
  duplications reworded); markup, anchors, rule ids and plain option labels re-verified programmatically
  (0 issues), then merged into the storyboard (55 paths, no EN-only node left).
- Draft timing (silent, estimated words): **EN 0 errors / 0 warnings · FR 0 / 0** after one fix — the
  first draft had the plan's `camera: "D"` zoom and check_lesson warned "text covers node C" 3× per
  language (6 warnings); the zoom was dropped (ring + tag instead), rebuilt: EN 88.1 s · FR 112.7 s
  draft-estimated, checkpoints at 30.0/67.6/85.9 s EN, 35.8/86.1/110.5 s FR; pattern data: 12
  markers/measurements recomputed by the engine, all equal, in both languages. Contact sheets inspected
  (EN/FR): headlines, term card, tags, dim windows and all three cards render cleanly, card rendering
  identical to Part 2's accepted sheets.
- Voices (edge-tts, `--rate=-4%`, cache `.cache/voice`): the EN endpoint hit the known `NoAudioReceived`
  outage burst, so the cache was warmed first with one `prefetch_loop.sh` per language IN PARALLEL
  (SLIDES=20-28) — FR/ZH completed on round 1, EN needed several rounds (7→12→22→23 cached); completeness
  verified by recomputing the sha1(voice|rate|text) cache keys: **23/23 cached in all three languages**
  (mp3+json), all three loops exited 0 (ALL_CACHED). Voice builds then ran entirely from cache:
  **words = "exact" for all three** (EN 102.6 s · FR 117.9 s · ZH 114.5 s, 23 sentences each, word
  boundaries EN 207 · FR 213 · ZH 205; ZH boundaries segment CJK correctly).
- ZH subs (`subs_build.py --against timing-en.json`): 23 sentences, lined up with the voice.
- Final voiced pages (`--data lessons/part-3/data/tiny_drc.json`, EN/FR with `--subs` of the other two
  languages, ZH voiced with EN/FR subs): **check_lesson.py 0 errors / 0 warnings on all three**
  (EN checkpoints at 34.8/79.0/100.0 s · FR 38.7/90.9/114.8 s · ZH 40.1/88.7/111.4 s; pattern data: 12
  markers/measurements recomputed by the engine, **all equal**, 2 implied / 2 shown, in every language —
  CJK anchors resolve exactly like Latin ones; script per frame p95 ≤ 1.2 ms on a 6× slowed CPU).
  Contact sheets inspected for all three languages (EN/FR/ZH): no overflow, cards clean.
- Players (`build_player.py`, flags identical to Parts 1–2, preserved in `docs/*/lessons/build-cmd.json`):
  EN/FR/ZH players rewritten, **3 parts** each (5.5 / 6.3 / 6.4 min), no verbatim-link warnings.
- Site (`build_site.py --repo ../eda-learning-lab06-drc`): sentence check clean (132 sentences per
  language), lesson player detected on all three shells; `tools/test_site.py` against
  `serve.py docs 8090`: **127 checks, 0 failed** (EN 41 · FR 41 · ZH 29 · static 16), including the ZH
  checks. Extra HTTP sanity: all three part-3 pages and players serve 200 and the three lesson audio
  files answer Range requests with 206. Server stopped afterwards. Nothing committed or pushed.
