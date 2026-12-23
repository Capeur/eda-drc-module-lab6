# Part 5 — The boolean trap, and next (slides 40–48)

Scene: `pattern` (lesson-animator engine 5.11.0). One storyboard drives EN + FR + ZH.
Source script: `courses/learn_drc/module02-03-violation-markers/transcript.md` slides 40–48 (26 sentences),
per `tools/lab06-notes/LESSON_PLANS.md` (Part 5) and the standing gates of
`tools/drc-synthesis/CURRICULUM_MAP.md` (Lab 06 row). This is the last part of the lab: it closes with the
Lab 07 handoff hook (gate c).

## Inputs

| Input | Value |
|---|---|
| Transcript EN | `../eda-learning-lab06-drc/courses/learn_drc/module02-03-violation-markers/transcript.md` slides 40–48 |
| Transcript FR | `i18n/fr/module02-03-violation-markers/transcript.md` slides 40–48 (site repo) |
| Transcript ZH | `i18n/zh/module02-03-violation-markers/transcript.md` slides 40–48 (site repo) |
| Slide range | 40–48 (26 sentences per language; counts match per slide: 3,2,2,2,4,2,4,4,3) |
| Voices | EN `en-US-AndrewMultilingualNeural` · FR `fr-FR-RemyMultilingualNeural` · ZH `zh-CN-YunxiNeural`, all `--rate=-4%` |
| Lab data | `lessons/part-5/data/tiny_drc.json` = `examples/violation_markers_check.py --json` on the canonical instance (identical to part-1/2/3/4 files, md5 `540667e6…`; 2 scene markers + 8 measurements, engine re-verified both ways) |
| Output | `docs/lessons/part-5/` (EN), `docs/fr/lessons/part-5/` (FR), `docs/zh/lessons/part-5/` (ZH) |

## Curriculum gates (CURRICULUM_MAP.md, Lab 06 row)

- **(a) Intro bridge:** satisfied by Part 1 (opens from the Lab 05 takeaway). Part 5 opens by answering
  Part 4's closing card — S40 "No. The count stays three." — then proves the boolean exclusion.
- **(b) Zero overlap:** width/space/enclosure semantics are never re-explained; no measurement keys, no
  scene markers (`markers: 0` all part, the counter widget never shows), no single-type run widgets, no
  margin readouts, no deck pill view. The scene's built-in Pair/Width try-it bench stays (blessed by the
  CURRICULUM_MAP scene-fit note item 4) with part-4's `strings` override (`ptGapLine`/`ptWidthLine` =
  `value {v} · limit {l}` in EN/FR/ZH) so the bench vocabulary stays consistent across parts and matches
  the narration's "value/limit" instead of the Lab 03/04 "min space/min(w,h)" wording.
- **(c) Handoff hook to Lab 07:** the part closes on it — S48 narration ("Our list mixes single-layer rules
  and cross-layer rules. Which deck rules actually reach across layers? Lab seven classifies the deck."),
  the S48 headline "Single-layer and **cross-layer** rules" + sub, and the tag "next: **Lab 07** classifies
  the deck" (FR « le lab sept », ZH « lab 七 », matching the transcripts' vocabulary).
- **(d) N+1 ban:** no boolean visual anywhere — no hit list, no and_not diagram, no run button, and no
  scene emphasis (no `hl`/camera key) tied to the boolean rule: the pitfall is narration + overlay text
  only, per the Stage-3 plan. The rule id `B.VIA_M1_not_M2` is named once in a tag (S42), no semantics.
  No cross-layer classifier: the closing card asks the single-vs-cross-layer prediction but **no option
  names which rules are cross-layer** — Lab 07's classification answer stays unrevealed; the correct
  reply only says "Which rules reach across? Lab 07 classifies the deck." No engine ok badge, no goldens
  tally, no offline compare table, in any language.

## Scene limits honored (LESSON_PLANS Wishes 1–4, UPGRADE_NOTES §14)

- No enclosure measurement overlay exists → none drawn or implied; the E.VIA_M2 record is not re-shown
  in this part (it was Part 4's record three).
- Scene markers carry no `rule_id` → every rule id rides in overlay text (the S42 tag, the S47 recap tag,
  the closing card's question text); scene marker objects stay schema-valid (none shown).
- The scene implies exactly 2 markers on tiny_drc → `claims: []` (nothing measurable is narrated in this
  part); the count-3 golden, the hit-only example's zero and every rule id ride in overlay text per
  Wishes 3–4; `{"markers": 3}` is never claimed (measured FAIL, Stage 2 §14). The `--data` file's
  12 markers/measurements are still engine-re-verified both ways on every build.
- One `--data` file per part → the hit-only example file (S43–44) appears as overlay text only
  (headline + sub + the Q0 card), facts verified by `stage3_facts.py`, not by the lesson engine.

## Mid-part "Pause & Predict" checkpoints (auto-lab SKILL.md, Standing UI requirements items 3–4)

Two mid-part checkpoints in addition to the closing question, each a NON-TRIVIAL PRE-REVEAL prediction
with its own `{"type": "question", "q": i}` overlay, auto-pause, 3 options with instant EN/FR/ZH replies,
Skip/Continue, and a 2.5 s designed pause:

| # | At | Question (EN) | Answer | Revealed by |
|---|---|---|---|---|
| Q0 | `slide:43:end+0.3` | One example layout has only a boolean hit. What count does its collected list report? | Zero (options: One / **Zero** / Three; correct option carries the anim reaction `pulse` target `V`, part-1 precedent) | S44: "Zero." |
| Q1 | `slide:44:end+0.3` | On our chip the count is three. If a collected list wrongly included the boolean hit as a record, what count would it report? | Four (options: Three — the hit changes nothing / **Four** / Zero — like the example) | S45: "A list that includes the boolean hit would report four." |
| closing | `slide:47:end+0.3` | Our list's records carry the rule ids W.M1, S.M1 and E.VIA_M2. Do all of these rules stay on a single layer? | No — some reach across layers (options: Yes — all on one layer / **No — some reach across layers** / No — all of them reach across) | S48: "Our list mixes single-layer rules and cross-layer rules." |

Pre-reveal verification (read top to bottom, all three languages): at each checkpoint's `at` the only
active stage overlay is the card itself (every other overlay's window ends at the card window's start;
the S48 headline that reveals the closing answer starts exactly at `slide:48`, when the card window
closes). Page text was audited too: the lede, note and chapter titles (which render upfront in the
player's chapter list) contain none of the answers — no "zero", no "four", no single/cross-layer mix.
Q0's third distractor is "Three", **not** the plan sketch's "Four", so the string "four" appears nowhere
before Q1's reveal at S45 (deviation from the Stage-3 sketch, deliberate). The closing card sits before
S48 rather than at the very end so it is pre-reveal; this is safe because engine v5.9.1 never arms the
next-part countdown on `answered` (only on the genuine `ended`), and part 5 is the last part. Checkpoint
spacing: Q0→Q1 spans slide 44 (4 sentences), Q1→closing spans slides 45–47 (10 sentences) — all far over
the checker's 2.5 s minimum (measured: EN 40.2/54.6/98.3 s, FR 43.4/59.9/111.2 s, ZH 46.5/63.1/111.5 s).
All three cards dim the scene (`dim: 0.25`) for exactly their card window, so the centered card never
covers a shape (dimmed layers are excluded from the checker's collision test); every other overlay ends
at the card window's start. Question texts avoid their answer words; option labels carry no accent markup
(checker-enforced).

## Storyboard notes

- `initial: {camera: "full", focus: "all", markers: 0}`, no camera/hl/focus keys — the picture changes via
  overlays only (one text beat per sentence group), per the Stage-3 plan's "narration + overlay text only"
  rule for the boolean pitfall. **Deviation from the plan sketch (camera "chip"), measured:** shape
  positions probed on the part-4 build at 1280 px — under the chip shot C's top sits at y≈28% and D at
  x68–71% y50–83%; under `full` C's top sits at y≈41% and D at y58–84%. This part is overlay-text-heavy
  (headlines with subs, a compare card, a 4-item recap tags) and shows no measurements or markers, so
  `full` leaves the larger text-safe band (part 1 used `full` too).
- **Second measured deviation (plan sketched `stamp` overlays at S40/S44):** the stamp's fixed 6cqw
  rotated rendering covers nodes B and D under the full camera in every slot that does not collide with
  the per-slide tags (first draft: 6 warnings — "count stays three" covers B and D at 2.00 s, "count:
  zero" covers D at 36.50 s EN; 2.46 s/45.50 s FR). Both stamps were converted to `tag` overlays at the
  proven top-right position (x56 y4 w40), and the S44 "the example file proves it" tag moved to y22 so
  the right column stacks without overlap. After the fix: 0 errors, 0 warnings on both drafts.
- Headlines sit top-left (x3 y4, size 3.6, width 42) with subs appearing on their anchor word via
  `{piece@anchor}`; tags sit top-right (x56 y4 w40 — the parts-2/3/4 proven pill position). The S45
  `compare` card (bad "a list that includes the hit → count 4" vs good "the collect step excludes hits →
  count 3") sits at x19 y20 w62 under `dim: 0.25` (window `@four`→`slide:46`), so it never covers a
  shape and appears only after Q1's card window has closed.
- The S47 recap is a 4-item `tags` overlay staggered one item per sentence (`@remember`, `@ruleid47`,
  `@three47`, `@stayout`), matching the narration beat by beat.
- No per-option reaction audio clips (same as parts 2–4); Q0's correct option carries the anim-only
  reaction `{"kind": "pulse", "target": "V"}` (part-1 precedent).
- FR/ZH free text was localized by the lab-localizer subagent (mechanical translation, model
  mistral-5-0-nano) from `lessons/part-5/i18n-task.json` into `lessons/part-5/i18n-strings.json`
  (65 paths), then reviewed and merged here. 15 paths were corrected on review, notably: FR/ZH handoff
  tag uses the transcripts' vocabulary (« le lab sept » / « lab 七 », not "Lab 07"); ZH replies use
  « 下一页 » (part-4 style) instead of « 下一张幻灯片 »; the FR recap item completes the transcript phrase
  (« restent hors de la liste »); the FR S43 headline matches the transcript (« n'a qu'un déclenchement »);
  ZH typography normalized (「计数保持**三**」, 「计数**三**」). Anchors were chosen against the real
  transcripts, not translated. Post-merge programmatic verification: 0 EN-only nodes left, anchor-ref and
  `**` markup parity per string, option labels plain, rule ids preserved — 0 problems;
  `i18n-strings.json` was re-synced from the merged storyboard so both artifacts agree.

## Commands (from the site repo; `P=/home/capeur/eda-venv/bin/python`, `SK=~/.vibe/skills/lesson-animator`, `T=../eda-learning-lab06-drc`)

```bash
export PYTHONDONTWRITEBYTECODE=1; unset LD_LIBRARY_PATH
# Data (canonical instance, read-only teacher clone)
$P $T/courses/learn_drc/module02-03-violation-markers/examples/violation_markers_check.py --json > lessons/part-5/data/tiny_drc.json
# Draft timing (silent, no VPN) — EN / FR
$P $SK/scripts/draft_timing.py --transcript $T/courses/learn_drc/module02-03-violation-markers/transcript.md --slides 40-48 --lang en --storyboard lessons/part-5/storyboard.json --repo $T --out-audio build/lessons/part-5/draft-en.m4a --out-timing build/lessons/part-5/timing-en-draft.json
# (same for fr -> i18n/fr/module02-03-violation-markers/transcript.md)
# Draft builds + checks
$P $SK/scripts/build_lesson.py --storyboard lessons/part-5/storyboard.json --timing build/lessons/part-5/timing-en-draft.json --audio build/lessons/part-5/draft-en.m4a --lang en --out build/lessons/part-5/en-draft --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-5/data/tiny_drc.json
$P $SK/scripts/check_lesson.py build/lessons/part-5/en-draft/index.html --sheets build/lessons/part-5/check-draft
# (same for fr -> fr-draft)
# Voices (network; finished sentences cached in .cache/voice; on NoAudioReceived bursts warm the cache
# with SLIDES=40-48 bash $SK/scripts/prefetch_loop.sh <lang> <voice> <transcript> $T, then rerun)
$P $SK/scripts/voice_build.py --transcript <transcript> --slides 40-48 --lang <lang> --voice <voice> --rate=-4% --storyboard lessons/part-5/storyboard.json --repo $T --workdir .cache/voice --out-audio build/lessons/part-5/lesson-<lang>.m4a --out-timing build/lessons/part-5/timing-<lang>.json
# ZH subs (for the EN/FR pages' subtitle menus)
$P $SK/scripts/subs_build.py --transcript i18n/zh/module02-03-violation-markers/transcript.md --slides 40-48 --lang zh --against build/lessons/part-5/timing-en.json --out build/lessons/part-5/subs-zh.json
# Final builds
$P $SK/scripts/build_lesson.py --storyboard lessons/part-5/storyboard.json --timing build/lessons/part-5/timing-en.json --audio build/lessons/part-5/lesson-en.m4a --lang en --out docs/lessons/part-5 --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-5/data/tiny_drc.json --subs fr=build/lessons/part-5/timing-fr.json --subs zh=build/lessons/part-5/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang fr --out docs/fr/lessons/part-5 --subs en=build/lessons/part-5/timing-en.json --subs zh=build/lessons/part-5/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang zh --out docs/zh/lessons/part-5 --subs en=build/lessons/part-5/timing-en.json --subs fr=build/lessons/part-5/timing-fr.json
# Checks (all three)
$P $SK/scripts/check_lesson.py docs/lessons/part-5/index.html docs/fr/lessons/part-5/index.html docs/zh/lessons/part-5/index.html --sheets build/lessons/part-5/check-final
# Players + site + tests (exact player flags preserved in docs/*/lessons/build-cmd.json)
$P $SK/scripts/build_player.py --lessons docs/lessons --lang en --heading "DRC violations" --eyebrow "Lab 06 · animated lessons" --other fr=fr/lessons/index.html --other zh=zh/lessons/index.html --back ../index.html#lessons --back-label "Back to the lab page" --next-url ../tools/violation-markers/index.html --next-label "Open the browser lab" --storage-key lab06-lessons
# (fr: --lessons docs/fr/lessons --lang fr --heading "Violations DRC" --eyebrow "Lab 06 · leçons animées" --other en=../lessons/index.html --other zh=../zh/lessons/index.html --back ../index.html#lessons --back-label "Retour à la page du lab" --next-url ../tools/violation-markers/index.html --next-label "Ouvrir le lab dans le navigateur" --storage-key lab06-lessons)
# (zh: --lessons docs/zh/lessons --lang zh --heading "DRC 违规" --eyebrow "实验六 · 动画课" --other en=../lessons/index.html --other fr=../fr/lessons/index.html --back ../index.html#lessons --back-label "返回实验页面" --next-url ../tools/violation-markers/index.html --next-label "打开浏览器实验" --storage-key lab06-lessons)
$P build_site.py --repo $T
$P $SK/scripts/serve.py docs 8090 &   # then: $P tools/test_site.py; kill the server
```

## Check results

- Anchor verification (lessonlib `find_anchor_sentence` on the real transcripts, anchors read back from
  the merged storyboard): **20 anchors × 3 languages, all resolve on the intended slide/sentence**;
  sentence counts per slide identical across EN/FR/ZH (3,2,2,2,4,2,4,4,3 = 26).
- FR/ZH free text: localized by the lab-localizer subagent (65 paths), then reviewed — 15 paths corrected
  (listed under Storyboard notes); markup, anchors, rule ids and plain option labels re-verified
  programmatically (0 problems), then merged into the storyboard (65 paths, no EN-only node left).
- Draft timing (silent, estimated words): **EN 0 errors / 0 warnings · FR 0 / 0** after one measured fix
  (the two plan-sketched `stamp` overlays covered nodes B and D — 6 warnings on the first draft — →
  converted to tags at the proven top-right position, S44 "proves it" tag moved to y22). Drafts:
  EN 99.4 s · FR 121.4 s, checkpoints at 33.9/45.8/84.8 s EN, 42.7/56.0/104.8 s FR; pattern data:
  12 markers/measurements recomputed by the engine, all equal, in both languages. Contact sheets
  inspected (EN/FR): headlines, tags, dim windows, all three cards and the compare card render cleanly.
- Voices (edge-tts, `--rate=-4%`, cache `.cache/voice`): the EN endpoint hit the known `NoAudioReceived`
  outage burst twice (first run gave up at sentence 4, retry at sentence 22), so the cache was warmed
  with `prefetch_loop.sh` (SLIDES=40-48) and completeness verified by recomputing the
  sha1(voice|rate|text) cache keys: **26/26 cached (mp3+json) in all three languages**. Voice builds then
  ran from cache: **words = "exact" for all three** (EN 115.5 s · FR 128.9 s · ZH 130.2 s, 26 sentences
  each; FR/ZH built cleanly on the first parallel run).
- ZH subs (`subs_build.py --against timing-en.json`): 26 sentences, lined up with the voice.
- Final voiced pages (`--data lessons/part-5/data/tiny_drc.json`, EN/FR with `--subs` of the other two
  languages, ZH voiced with EN/FR subs): **check_lesson.py 0 errors / 0 warnings on all three**
  (checkpoints at EN 40.2/54.6/98.3 s · FR 43.4/59.9/111.2 s · ZH 46.5/63.1/111.5 s; pattern data:
  12 markers/measurements recomputed by the engine, **all equal**, 2 implied / 2 shown, in every
  language — CJK anchors resolve exactly like Latin ones; script per frame p95 ≤ 1.1 ms on a 6× slowed
  CPU). Contact sheets inspected for all three languages (EN/FR/ZH): no overflow, cards clean, tags clear
  of every shape under the `full` camera.
- Players (`build_player.py`, flags identical to Parts 1–4, preserved in `docs/*/lessons/build-cmd.json`):
  EN/FR/ZH players rewritten, **5 parts** each (EN 9.6 · FR 10.7 · ZH 10.9 min), no verbatim-link warnings.
- Site (`build_site.py --repo ../eda-learning-lab06-drc`): sentence check clean (132 sentences per
  language), lesson player detected on all three shells; `tools/test_site.py` against
  `serve.py docs 8090`: **127 checks, 0 failed** (EN 41 · FR 41 · ZH 29 · static 16), including the ZH
  checks. Extra HTTP sanity: all three part-5 pages and players serve 200 and the three lesson audio
  files answer Range requests with 206. Server stopped afterwards. Nothing committed or pushed.
