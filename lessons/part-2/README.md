# Part 2 — The collect pipeline (slides 9–19)

Scene: `pattern` (lesson-animator engine 5.11.0). One storyboard drives EN + FR + ZH.
Source script: `courses/learn_drc/module02-03-violation-markers/transcript.md` slides 9–19 (30 sentences),
per `tools/lab06-notes/LESSON_PLANS.md` (Part 2) and the standing gates of
`tools/drc-synthesis/CURRICULUM_MAP.md` (Lab 06 row).

## Inputs

| Input | Value |
|---|---|
| Transcript EN | `../eda-learning-lab06-drc/courses/learn_drc/module02-03-violation-markers/transcript.md` slides 9–19 |
| Transcript FR | `i18n/fr/module02-03-violation-markers/transcript.md` slides 9–19 (site repo) |
| Transcript ZH | `i18n/zh/module02-03-violation-markers/transcript.md` slides 9–19 (site repo) |
| Slide range | 9–19 (30 sentences per language; counts match per slide: 3,4,2,4,2,2,3,3,2,3,2) |
| Voices | EN `en-US-AndrewMultilingualNeural` · FR `fr-FR-RemyMultilingualNeural` · ZH `zh-CN-YunxiNeural`, all `--rate=-4%` |
| Lab data | `lessons/part-2/data/tiny_drc.json` = `examples/violation_markers_check.py --json` on the canonical instance (identical to part-1's file; 2 scene markers + 8 measurements, engine re-verified both ways) |
| Output | `docs/lessons/part-2/` (EN), `docs/fr/lessons/part-2/` (FR), `docs/zh/lessons/part-2/` (ZH) |

## Curriculum gates (CURRICULUM_MAP.md, Lab 06 row)

- **(a) Intro bridge:** satisfied by Part 1 (opens from the Lab 05 takeaway). Part 2 opens by answering
  Part 1's closing card — S9 "Three." — then builds the list step by step.
- **(b) Zero overlap:** width/space/enclosure semantics are never re-explained — no `gap`/`width`
  measurement keys, no margin readouts, no single-type run widgets anywhere in this part (those readouts
  belong to Labs 03–05 and to Part 4's record walkthrough). The chip/deck are referenced as given. The
  scene's built-in Pair/Width try-it bench stays (blessed by the CURRICULUM_MAP scene-fit note item 4);
  no enclosure/boolean bench mode is implied.
- **(c) Handoff hook to Lab 07:** not in this part (it closes Part 5, S48). This part's closing card
  points forward to Part 3 (same lab).
- **(d) N+1 ban:** no boolean visual, no hit list, no cross-layer classifier, no engine ok badge, no
  goldens tally, no offline table — narration, overlays, all three languages.

## Scene limits honored (LESSON_PLANS Wishes 1–3, UPGRADE_NOTES §14)

- No enclosure measurement overlay exists → this part shows **no measurements at all** and **no scene
  markers** (`markers: 0` throughout); the counter widget never appears.
- Scene markers carry no `rule_id` → no rule id is drawn; the closing question's answer rides in the
  card text only (Part 3 owns the rule id).
- `claims: []` — no engine-claimable number is spoken in Part 2 (the collected count 3 and the step
  order are overlay text, verified by `tools/lab06-notes/stage3_facts.py`).
- Never claim `{"markers": 3}` (measured FAIL); the scene implies exactly 2 markers on tiny_drc.

## Mid-part "Pause & Predict" checkpoints (auto-lab SKILL.md, Standing UI requirements items 3–4)

Two mid-part checkpoints in addition to the closing question, each a NON-TRIVIAL PRE-REVEAL prediction
with its own `{"type": "question", "q": i}` overlay, auto-pause, 3 options with instant EN/FR/ZH replies,
Skip/Continue, and a 2.5 s designed pause:

| # | At | Question (EN) | Answer | Revealed by |
|---|---|---|---|---|
| Q0 | `slide:13:end+0.3` | A teammate says the list order simply follows the deck's rule order. Is that right? | No — the rule type fixes the order (options: deck order / **rule type** / shape names) | S14 (slide 14): "That order is fixed by rule type. The order of the rules inside the deck does not decide it." + the S15 example |
| Q1 | `slide:17:end+0.3` | On another chip, the space step finds no violation at all. What does that step add to the list? | Nothing — the list stays unchanged (options: **nothing** / one empty record / one record with value zero) | S18 (slide 18): "A step that finds nothing simply adds nothing to the list." |
| closing | `slide:19:end+0.3` | The three records come from three different rules. What field names the rule that produced each record? | The rule id (options: the layer / **the rule id** / the shape name) | Part 3, S20: "The rule id." |

Pre-reveal verification (read top to bottom): at Q0's `at` the only active overlay is headline 5 ("The
clerks stack the forms" + sub about stacking order — states the order, never what decides it); nothing in
slides 9–13 narration says rule type decides the list order (S11 "only the rule type changes" describes
the steps, not the list order). At Q1's `at` the active overlay is headline 9 ("A fixed order is
predictable" — no empty-step content); slides 9–17 never state what an empty step adds (S16 "no record is
dropped" is about found records). At the closing `at` headline 11 poses the question without answering
it; no page text, chapter title, note or bench string contains "rule id" (the note was worded to avoid
it). Question texts avoid their answer words (Q0 never says "rule type"; Q1 never says "nothing"; the
closing text never says "id").

All three cards dim the scene (`dim: 0.25`) for exactly their card window, so the centered card never
covers a shape (dimmed layers are excluded from the checker's collision test); every other overlay ends
at the card window's start, so no text-over-text overlap is possible. Checkpoint spacing: Q0→Q1 spans
slides 14–17, Q1→closing spans slide 18 (all ≥ 2.5 s apart, checker-verified).

## Storyboard notes

- `initial: {camera: "chip", focus: "all", markers: 0}`; the only camera move is `camera: "full"` at
  `@predictable17` (S17, "step back and see the whole report"); dim keys bracket each card window
  (`slide:13:end-0.3`→`slide:14`, `slide:17:end-0.3`→`slide:18`, `slide:19:end-0.3`→end).
- A `tags` overlay (top-right, x:56/y:4) shows the three steps as pills "1 · width rules",
  "2 · space rules", "3 · enclosure rules", appearing one by one at `@width10`/`@space10`/`@enclosure10`
  (S10), window `@steps`→`slide:13`. Pills worded "rules" (not "records") so they do not pre-reveal any
  checkpoint answer.
- A `highlight` show window rings all five shapes from `@same11` to `slide:12` ("every step reads the
  same chip") — neutral reference, no violation information.
- Headlines sit top-left (x:3, y:4, size 3.6, width 42) for FR room; each ends at the next card window's
  start; subs appear on their anchor word via `{piece@anchor}`.
- Scene strings (bench, verdicts) use the engine's built-in EN/FR/ZH I18N — consistent with the
  narration's vocabulary; no overrides needed.
- FR/ZH free text was localized by the lab-localizer subagent (mechanical translation, model
  mistral-5-0-nano) from `lessons/part-2/i18n-task.json` into `lessons/part-2/i18n-strings.json`, then
  reviewed, four strings corrected and merged here (anchors were chosen against the real transcripts,
  not translated; all 19 anchors × 3 languages verified with lessonlib `find_anchor_sentence`).

## Commands (from the site repo; `P=/home/capeur/eda-venv/bin/python`, `SK=~/.vibe/skills/lesson-animator`, `T=../eda-learning-lab06-drc`)

```bash
export PYTHONDONTWRITEBYTECODE=1; unset LD_LIBRARY_PATH
# Data (canonical instance, read-only teacher clone)
$P $T/courses/learn_drc/module02-03-violation-markers/examples/violation_markers_check.py --json > lessons/part-2/data/tiny_drc.json
# Draft timing (silent, no VPN) — EN / FR
$P $SK/scripts/draft_timing.py --transcript $T/courses/learn_drc/module02-03-violation-markers/transcript.md --slides 9-19 --lang en --storyboard lessons/part-2/storyboard.json --repo $T --out-audio build/lessons/part-2/draft-en.m4a --out-timing build/lessons/part-2/timing-en-draft.json
# (same for fr -> i18n/fr/module02-03-violation-markers/transcript.md)
# Draft builds + checks
$P $SK/scripts/build_lesson.py --storyboard lessons/part-2/storyboard.json --timing build/lessons/part-2/timing-en-draft.json --audio build/lessons/part-2/draft-en.m4a --lang en --out build/lessons/part-2/en-draft --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-2/data/tiny_drc.json
$P $SK/scripts/check_lesson.py build/lessons/part-2/en-draft/index.html --sheets build/lessons/part-2/check-en-draft
# (same for fr -> fr-draft)
# Voices (network; finished sentences cached in .cache/voice)
$P $SK/scripts/voice_build.py --transcript <transcript> --slides 9-19 --lang <lang> --voice <voice> --rate=-4% --storyboard lessons/part-2/storyboard.json --repo $T --workdir .cache/voice --out-audio build/lessons/part-2/lesson-<lang>.m4a --out-timing build/lessons/part-2/timing-<lang>.json
# ZH subs (for the EN/FR pages' subtitle menus)
$P $SK/scripts/subs_build.py --transcript i18n/zh/module02-03-violation-markers/transcript.md --slides 9-19 --lang zh --against build/lessons/part-2/timing-en.json --out build/lessons/part-2/subs-zh.json
# Final builds
$P $SK/scripts/build_lesson.py --storyboard lessons/part-2/storyboard.json --timing build/lessons/part-2/timing-en.json --audio build/lessons/part-2/lesson-en.m4a --lang en --out docs/lessons/part-2 --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-2/data/tiny_drc.json --subs fr=build/lessons/part-2/timing-fr.json --subs zh=build/lessons/part-2/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang fr --out docs/fr/lessons/part-2 --subs en=build/lessons/part-2/timing-en.json --subs zh=build/lessons/part-2/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang zh --out docs/zh/lessons/part-2 --subs en=build/lessons/part-2/timing-en.json --subs fr=build/lessons/part-2/timing-fr.json
# Checks (all three)
$P $SK/scripts/check_lesson.py docs/lessons/part-2/index.html docs/fr/lessons/part-2/index.html docs/zh/lessons/part-2/index.html --sheets build/lessons/part-2/check-final
# Players + site + tests (exact player flags preserved in docs/*/lessons/build-cmd.json)
$P $SK/scripts/build_player.py --lessons docs/lessons --lang en --heading "DRC violations" --eyebrow "Lab 06 · animated lessons" --other fr=fr/lessons/index.html --other zh=zh/lessons/index.html --back ../index.html#lessons --back-label "Back to the lab page" --next-url ../tools/violation-markers/index.html --next-label "Open the browser lab" --storage-key lab06-lessons
# (fr: --lessons docs/fr/lessons --lang fr --heading "Violations DRC" --eyebrow "Lab 06 · leçons animées" --other en=../lessons/index.html --other zh=../zh/lessons/index.html --back ../index.html#lessons --back-label "Retour à la page du lab" --next-url ../tools/violation-markers/index.html --next-label "Ouvrir le lab dans le navigateur" --storage-key lab06-lessons)
# (zh: --lessons docs/zh/lessons --lang zh --heading "DRC 违规" --eyebrow "实验六 · 动画课" --other en=../lessons/index.html --other fr=../fr/lessons/index.html --back ../index.html#lessons --back-label "返回实验页面" --next-url ../tools/violation-markers/index.html --next-label "打开浏览器实验" --storage-key lab06-lessons)
$P build_site.py --repo $T
$P $SK/scripts/serve.py docs 8090 &   # then: $P tools/test_site.py; kill the server
```

## Check results

- Anchor verification (lessonlib `find_anchor_sentence` on the real transcripts, anchors read back from
  the merged storyboard): 19 anchors × 3 languages, all resolve on the intended sentences; sentence
  counts per slide identical across EN/FR/ZH (3,4,2,4,2,2,3,3,2,3,2 = 30).
- Draft timing (silent, estimated words): **EN 0 errors / 0 warnings · FR 0 / 0**
  (EN 112.6 s · FR 132.6 s draft-estimated; checkpoints at 48.9/88.6/110.4 s EN, 60.0/103.9/130.4 s FR;
  pattern data: 12 markers/measurements recomputed by the engine, all equal, in both languages).
- Voices (edge-tts, `--rate=-4%`, cache `.cache/voice`): the EN endpoint hit a `NoAudioReceived`
  outage burst on the first attempt; warmed with one `prefetch_loop.sh` per language in parallel
  (SLIDES=9-19) — FR/ZH were already fully cached from Part 1's warming, EN needed two rounds
  (round 1 gave up on 2 sentences, round 2 completed; completeness verified by recomputing the
  sha1(voice|rate|text) cache keys: **30/30 cached in all three languages**). Voice builds then ran
  entirely from cache: **words = "exact" for all three** (EN 123.9 s · FR 141.5 s · ZH 147.1 s,
  30 sentences each, every sentence carries word boundaries; ZH boundaries segment CJK correctly).
- ZH subs (`subs_build.py --against timing-en.json`): 30 sentences, lined up with the voice.
- Final voiced pages (`--data lessons/part-2/data/tiny_drc.json`, EN/FR with `--subs` of the other
  two languages, ZH voiced with EN/FR subs): **check_lesson.py 0 errors / 0 warnings on all three**
  (EN checkpoints at 55.9/97.7/121.3 s · FR 65.8/112.4/138.4 s · ZH 65.7/116.5/144.0 s; pattern data:
  12 markers/measurements recomputed by the engine, **all equal**, 2 implied / 2 shown, in every
  language — CJK anchors resolve exactly like Latin ones; script per frame p95 ≤ 1.2 ms on a 6×
  slowed CPU). Contact sheets inspected for all three languages (EN/FR/ZH): headlines, tags pills,
  highlight rings and all three question cards render cleanly, no overflow.
- Players (`build_player.py`, flags identical to Part 1's, preserved in `docs/*/lessons/build-cmd.json`):
  EN/FR/ZH players rewritten, **2 parts** each (3.8 / 4.3 / 4.5 min), no verbatim-link warnings.
- Site (`build_site.py --repo ../eda-learning-lab06-drc`): sentence check clean (132 sentences per
  language), lesson player detected on all three shells; `tools/test_site.py` against
  `serve.py docs 8090`: **127 checks, 0 failed** (EN 41 · FR 41 · ZH 29 · static 16), including the
  ZH checks, Part-1 auto-load and theme sync into the player iframe. Extra HTTP sanity: all three
  part-2 pages and players serve 200 and the lesson audio answers Range requests with 206. Server
  stopped afterwards. Nothing committed or pushed.
