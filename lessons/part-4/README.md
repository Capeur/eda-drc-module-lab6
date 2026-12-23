# Part 4 — One list, three records (slides 29–39)

Scene: `pattern` (lesson-animator engine 5.11.0). One storyboard drives EN + FR + ZH.
Source script: `courses/learn_drc/module02-03-violation-markers/transcript.md` slides 29–39 (29 sentences),
per `tools/lab06-notes/LESSON_PLANS.md` (Part 4) and the standing gates of
`tools/drc-synthesis/CURRICULUM_MAP.md` (Lab 06 row).

## Inputs

| Input | Value |
|---|---|
| Transcript EN | `../eda-learning-lab06-drc/courses/learn_drc/module02-03-violation-markers/transcript.md` slides 29–39 |
| Transcript FR | `i18n/fr/module02-03-violation-markers/transcript.md` slides 29–39 (site repo) |
| Transcript ZH | `i18n/zh/module02-03-violation-markers/transcript.md` slides 29–39 (site repo) |
| Slide range | 29–39 (29 sentences per language; counts match per slide: 3,3,2,2,3,3,3,3,3,2,2) |
| Voices | EN `en-US-AndrewMultilingualNeural` · FR `fr-FR-RemyMultilingualNeural` · ZH `zh-CN-YunxiNeural`, all `--rate=-4%` |
| Lab data | `lessons/part-4/data/tiny_drc.json` = `examples/violation_markers_check.py --json` on the canonical instance (identical to part-1/2/3 files, md5 `540667e6…`; 2 scene markers + 8 measurements, engine re-verified both ways) |
| Output | `docs/lessons/part-4/` (EN), `docs/fr/lessons/part-4/` (FR), `docs/zh/lessons/part-4/` (ZH) |

## Curriculum gates (CURRICULUM_MAP.md, Lab 06 row)

- **(a) Intro bridge:** satisfied by Part 1 (opens from the Lab 05 takeaway). Part 4 opens by answering
  Part 3's closing card — S29 "No." — then reads the collected list record by record.
- **(b) Zero overlap:** width/space/enclosure semantics are never re-explained — the `gap`/`width`
  measurement keys appear only on the record slides (35–36) as the `value`/`limit` fields of the
  collected records, never as a how-to-compute walkthrough (LESSON_PLANS Part 4 convention). No
  single-type run widgets, no margin readouts, no deck pill view. The scene's built-in Pair/Width
  try-it bench stays (blessed by the CURRICULUM_MAP scene-fit note item 4); no enclosure/boolean
  bench mode is implied.
- **(c) Handoff hook to Lab 07:** not in this part (it closes Part 5, S48). This part's closing card
  points forward to Part 5 (same lab).
- **(d) N+1 ban:** no boolean visual, no hit list, no cross-layer classifier, no engine ok badge, no
  goldens tally, no offline table — narration, overlays, all three languages. The boolean rule is
  mentioned once in overlay text at S39, mirroring the upstream narration's one sentence; the
  exclusion pitfall itself belongs to Part 5.

## Scene limits honored (LESSON_PLANS Wishes 1–3, UPGRADE_NOTES §14)

- No enclosure measurement overlay exists → record three (E.VIA_M2 on V) rides in overlay text only
  (the S37 tags "Record three: E.VIA_M2 on V" + "detail field: null"); no enclosure measurement is
  drawn or implied anywhere.
- Scene markers carry no `rule_id` → every rule id rides in overlay text (the S35/S36/S37 record tags
  and the S38 "rule ids: W.M1 · S.M1 · E.VIA_M2" tag); scene marker objects stay schema-valid.
- The scene implies exactly 2 markers on tiny_drc → claims are `{width D 1/3}`, `{space A–B 1/2}`,
  `{markers: 2}`; `{"markers": 3}` is never claimed (measured FAIL). The count-3 golden rides in
  overlay text (S34 headline) and narration; the counter widget is kept off screen during the
  "three records" narration (markers 0 until `@recOne`) and during record three (`markers: 0` at
  `@recThree`, so the counter never contradicts "sits third").
- Scene strings overridden via top-level `"strings"` (LESSON_PLANS Part 4 convention): `ptGapLine`
  and `ptWidthLine` become `value {v} · limit {l}` in EN/FR/ZH so the measurement verdict badges
  match the narration's vocabulary ("Its value is one, against a limit of three") instead of the
  Lab 03/04 vocabulary ("min(w,h)", "min space").

## Mid-part "Pause & Predict" checkpoints (auto-lab SKILL.md, Standing UI requirements items 3–4)

Two mid-part checkpoints in addition to the closing question, each a NON-TRIVIAL PRE-REVEAL
prediction with its own `{"type": "question", "q": i}` overlay, auto-pause, 3 options with instant
EN/FR/ZH replies, Skip/Continue, and a 2.5 s designed pause:

| # | At | Question (EN) | Answer | Revealed by |
|---|---|---|---|---|
| Q0 | `slide:34:end+0.3` | The collected list holds exactly three records. Before we read them one by one, which violation do you predict sits first in the list? | The width violation on shape D (options: width on D / space on A–B / enclosure on V) | S35: "Record one is W.M1 on shape D. … It sits first in the list." |
| Q1 | `slide:35:end+0.3` | Record one is the width record on D and sits first. Which record do you predict sits second in the list? | The space record on shapes A and B (options: space on A–B / enclosure on V / a second width record) | S36: "Record two is S.M1 on shapes A and B. … It sits second." |
| closing | `slide:39:end+0.3` | The deck also holds a boolean rule, and it hits shape V too. Does the count become four? | No, three (options: yes four / **no three** / it depends) | Part 5, S40: "No. The count stays three." |

Pre-reveal verification (read top to bottom): at Q0's `at` the only active overlay is the card itself
(the S34 headline ends at `slide:34:end`); slides 29–34 never state which record sits first (the
fixed order was taught in Part 2 and is not re-spoken here), and no page text, chapter title, note or
tag active at that time contains the answer. At Q1's `at` the only active overlay is the card itself
(the S35 tag ends at `slide:35:end`); S35 reveals record one only, and record two's identity is first
spoken at S36. Q0's option labels name the three violations but not their order, so they do not
pre-reveal Q1. Question texts avoid their answer words; option labels carry no accent markup
(checker-enforced). All three cards dim the scene (`dim: 0.25`) for exactly their card window, so the
centered card never covers a shape (dimmed layers are excluded from the checker's collision test);
every other overlay ends at the card window's start. Checkpoint spacing: Q0→Q1 spans slide 35
(3 sentences), Q1→closing spans slides 36–39 (11 sentences) — all ≥ 2.5 s apart, checker-verified.

## Storyboard notes

- `initial: {camera: "chip", focus: "all", markers: 0}`. Camera path: chip → V (S31, `@inner`, with
  `focus: "VIA"` + `hl: "V"`) → chip (S33) → D (S35, `@recOne`, with `width: "D"` + `markers: 1`) →
  `abd` (S36, `@recTwo`, custom camera `[445.3, 380, 553.1]` framing A, B and D fully, with
  `focus: "M1"`, `gap: ["A","B"]`, `markers: 2`) → V (S37, `@recThree`, `markers: 0`, `gap: "none"`,
  `focus: "VIA"`, `hl: "V"`) → full (fired at `slide:37:end` so the 1.3 s pull-back settles inside
  the 1.6 s inter-slide pause before S38's headline).
- **Deviations from the Stage-3 plan, both measured:** (1) the plan sketched `camera: "A,B"` at S36 —
  under that shot D is a right-edge sliver and its width marker badge renders half-cut behind the
  record tag (draft contact sheet, measured); the custom `abd` camera frames A, B and D fully so both
  marker badges draw completely. (2) the plan sketched the S38 pull-back at `slide:38` — the FR
  3-line headline then collided with node C mid-transition (check_lesson warning at 107.6 s, draft,
  measured: C's focus-opacity ramps past 0.6 while the camera is still near the V shot); firing the
  reset at `slide:37:end` + a 1.6 s pause settles the camera before the headline fades in. The S38
  camera is `full` (not `chip`): under the chip shot C sits at view y≈152 and the FR headline + sub
  reaches ≈190; under `full` C sits at stage y≈222, clear.
- Headlines sit top-left (x:3, y:4, size 3.6, width 42) for FR room, one per slide idea; subs appear
  on their anchor word via `{piece@anchor}`. Record tags sit top-right (x:56, y:4, width 40 — the
  part-2/3 proven pill position); under the D shot a top-left headline would cover node C (the
  part-3 measured lesson), so the record slides carry tags only, no headlines.
- Counter widget at `{"x": 3, "y": 78}` (bottom-left, the pattern-demo proven position): clear of
  every shape under the D, `abd` and full cameras (checker-verified); it auto-shows only while scene
  markers are on screen (S35–S36), reading 1 then 2, matching "sits first" / "sits second".
- No per-option reaction clips (same as Parts 2–3). Scene strings otherwise use the engine's
  built-in EN/FR/ZH I18N.
- FR/ZH free text was localized by the lab-localizer subagent (mechanical translation, model
  mistral-5-0-nano) from `lessons/part-4/i18n-task.json` into `lessons/part-4/i18n-strings.json`
  (59 paths), then reviewed and merged here (anchors were chosen against the real transcripts, not
  translated; all 18 anchors × 3 languages verified with lessonlib `find_anchor_sentence`). One
  post-review fix: ZH `question.options[2].reply` "collect 步骤" → "收集步骤" to match the ZH
  transcript's vocabulary (slide 41: "收集步骤有意把它们排除在外").

## Commands (from the site repo; `P=/home/capeur/eda-venv/bin/python`, `SK=~/.vibe/skills/lesson-animator`, `T=../eda-learning-lab06-drc`)

```bash
export PYTHONDONTWRITEBYTECODE=1; unset LD_LIBRARY_PATH
# Data (canonical instance, read-only teacher clone)
$P $T/courses/learn_drc/module02-03-violation-markers/examples/violation_markers_check.py --json > lessons/part-4/data/tiny_drc.json
# Draft timing (silent, no VPN) — EN / FR
$P $SK/scripts/draft_timing.py --transcript $T/courses/learn_drc/module02-03-violation-markers/transcript.md --slides 29-39 --lang en --storyboard lessons/part-4/storyboard.json --repo $T --out-audio build/lessons/part-4/draft-en.m4a --out-timing build/lessons/part-4/timing-en-draft.json
# (same for fr -> i18n/fr/module02-03-violation-markers/transcript.md)
# Draft builds + checks
$P $SK/scripts/build_lesson.py --storyboard lessons/part-4/storyboard.json --timing build/lessons/part-4/timing-en-draft.json --audio build/lessons/part-4/draft-en.m4a --lang en --out build/lessons/part-4/en-draft --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-4/data/tiny_drc.json
$P $SK/scripts/check_lesson.py build/lessons/part-4/en-draft/index.html --sheets build/lessons/part-4/check-draft
# (same for fr -> fr-draft)
# Voices (network; finished sentences cached in .cache/voice; on NoAudioReceived bursts warm the
# cache first with one prefetch_loop.sh per language IN PARALLEL, SLIDES=29-39)
$P $SK/scripts/voice_build.py --transcript <transcript> --slides 29-39 --lang <lang> --voice <voice> --rate=-4% --storyboard lessons/part-4/storyboard.json --repo $T --workdir .cache/voice --out-audio build/lessons/part-4/lesson-<lang>.m4a --out-timing build/lessons/part-4/timing-<lang>.json
# ZH subs (for the EN/FR pages' subtitle menus)
$P $SK/scripts/subs_build.py --transcript i18n/zh/module02-03-violation-markers/transcript.md --slides 29-39 --lang zh --against build/lessons/part-4/timing-en.json --out build/lessons/part-4/subs-zh.json
# Final builds
$P $SK/scripts/build_lesson.py --storyboard lessons/part-4/storyboard.json --timing build/lessons/part-4/timing-en.json --audio build/lessons/part-4/lesson-en.m4a --lang en --out docs/lessons/part-4 --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-4/data/tiny_drc.json --subs fr=build/lessons/part-4/timing-fr.json --subs zh=build/lessons/part-4/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang fr --out docs/fr/lessons/part-4 --subs en=build/lessons/part-4/timing-en.json --subs zh=build/lessons/part-4/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang zh --out docs/zh/lessons/part-4 --subs en=build/lessons/part-4/timing-en.json --subs fr=build/lessons/part-4/timing-fr.json
# Checks (all three)
$P $SK/scripts/check_lesson.py docs/lessons/part-4/index.html docs/fr/lessons/part-4/index.html docs/zh/lessons/part-4/index.html --sheets build/lessons/part-4/check-final
# Players + site + tests (exact player flags preserved in docs/*/lessons/build-cmd.json)
$P $SK/scripts/build_player.py --lessons docs/lessons --lang en --heading "DRC violations" --eyebrow "Lab 06 · animated lessons" --other fr=fr/lessons/index.html --other zh=zh/lessons/index.html --back ../index.html#lessons --back-label "Back to the lab page" --next-url ../tools/violation-markers/index.html --next-label "Open the browser lab" --storage-key lab06-lessons
# (fr: --lessons docs/fr/lessons --lang fr --heading "Violations DRC" --eyebrow "Lab 06 · leçons animées" --other en=../lessons/index.html --other zh=../zh/lessons/index.html --back ../index.html#lessons --back-label "Retour à la page du lab" --next-url ../tools/violation-markers/index.html --next-label "Ouvrir le lab dans le navigateur" --storage-key lab06-lessons)
# (zh: --lessons docs/zh/lessons --lang zh --heading "DRC 违规" --eyebrow "实验六 · 动画课" --other en=../lessons/index.html --other fr=../fr/lessons/index.html --back ../index.html#lessons --back-label "返回实验页面" --next-url ../tools/violation-markers/index.html --next-label "打开浏览器实验" --storage-key lab06-lessons)
$P build_site.py --repo $T
$P $SK/scripts/serve.py docs 8090 &   # then: $P tools/test_site.py; kill the server
```

## Check results

- Anchor verification (lessonlib `find_anchor_sentence` on the real transcripts, anchors read back from
  the merged storyboard): **18 anchors × 3 languages, all resolve on the intended slide/sentence**;
  sentence counts per slide identical across EN/FR/ZH (3,3,2,2,3,3,3,3,3,2,2 = 29).
- FR/ZH free text: localized by the lab-localizer subagent (59 paths), then reviewed — one correction
  applied before merge (ZH "collect 步骤" → "收集步骤", matching the ZH transcript slide 41); markup,
  anchors, rule ids and plain option labels re-verified programmatically (0 issues), then merged into
  the storyboard (59 paths, no EN-only node left).
- Draft timing (silent, estimated words): **EN 0 errors / 0 warnings · FR 0 / 0** after two measured
  fixes — (1) the plan's `camera: "A,B"` at S36 left D a right-edge sliver with its width marker badge
  half-cut behind the record tag (contact sheet, measured) → custom `abd` camera `[445.3, 380, 553.1]`
  framing A, B, D fully; (2) the S38 pull-back fired at `slide:38` made the FR 3-line headline collide
  with node C mid-transition (check_lesson warning at 107.6 s, measured: C's focus-opacity ramps past
  0.6 while the camera is still near the V shot) → reset fired at `slide:37:end` + 1.6 s pause, camera
  `full`. Drafts: EN 107.6 s · FR 128.9 s, checkpoints at 61.7/71.6/105.4 s EN, 73.4/85.1/126.7 s FR;
  pattern data: 12 markers/measurements recomputed by the engine, all equal, in both languages.
  Contact sheets inspected (EN/FR): headlines, tags, dim windows, all three cards, both marker
  badges and the counter render cleanly.
- Voices (edge-tts, `--rate=-4%`, cache `.cache/voice`): the EN endpoint hit the known
  `NoAudioReceived` outage burst, so the cache was warmed first with one `prefetch_loop.sh` per
  language IN PARALLEL (SLIDES=29-39) — FR/ZH completed on round 1 (their 29 sentences were already
  cached from a prior session), EN rode the burst across several rounds (4→15→25→29 cached over
  ~11 min); completeness verified by recomputing the sha1(voice|rate|text) cache keys: **29/29 cached
  (mp3+json) in all three languages**, all three loops exited 0 (ALL_CACHED). Voice builds then ran
  entirely from cache: **words = "exact" for all three** (EN 128.4 s · FR 138.4 s · ZH 142.9 s,
  29 sentences each, word boundaries EN 243 · FR 263 · ZH 254; ZH boundaries segment CJK correctly).
- ZH subs (`subs_build.py --against timing-en.json`): 29 sentences, lined up with the voice.
- Final voiced pages (`--data lessons/part-4/data/tiny_drc.json`, EN/FR with `--subs` of the other two
  languages, ZH voiced with EN/FR subs): **check_lesson.py 0 errors / 0 warnings on all three**
  (EN checkpoints at 68.8/81.8/125.8 s · FR 75.8/89.6/135.3 s · ZH 75.6/89.9/139.8 s; pattern data:
  12 markers/measurements recomputed by the engine, **all equal**, 2 implied / 2 shown, in every
  language — CJK anchors resolve exactly like Latin ones; script per frame p95 ≤ 1.2 ms on a 6×
  slowed CPU). Contact sheets inspected for all three languages (EN/FR/ZH): no overflow, cards clean,
  both marker badges fully drawn under the `abd` camera, S38/S39 headlines clear of node C under the
  `full` camera.
- Players (`build_player.py`, flags identical to Parts 1–3, preserved in `docs/*/lessons/build-cmd.json`):
  EN/FR/ZH players rewritten, **4 parts** each (EN 7.7 · FR 8.6 · ZH 8.8 min), no verbatim-link warnings.
- Site (`build_site.py --repo ../eda-learning-lab06-drc`): sentence check clean (132 sentences per
  language), lesson player detected on all three shells; `tools/test_site.py` against
  `serve.py docs 8090`: **127 checks, 0 failed** (EN 41 · FR 41 · ZH 29 · static 16), including the ZH
  checks. Extra HTTP sanity: all three part-4 pages and players serve 200 and the three lesson audio
  files answer Range requests with 206. Server stopped afterwards. Nothing committed or pushed.
