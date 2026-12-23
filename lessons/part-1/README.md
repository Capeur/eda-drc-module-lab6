# Part 1 — One run, one list (slides 1–8)

Scene: `pattern` (lesson-animator engine 5.11.0). One storyboard drives EN + FR + ZH.
Source script: `courses/learn_drc/module02-03-violation-markers/transcript.md` slides 1–8 (24 sentences),
per `tools/lab06-notes/LESSON_PLANS.md` (Part 1) and the standing gates of
`tools/drc-synthesis/CURRICULUM_MAP.md` (Lab 06 row).

## Inputs

| Input | Value |
|---|---|
| Transcript EN | `../eda-learning-lab06-drc/courses/learn_drc/module02-03-violation-markers/transcript.md` slides 1–8 |
| Transcript FR | `i18n/fr/module02-03-violation-markers/transcript.md` slides 1–8 |
| Transcript ZH | `i18n/zh/module02-03-violation-markers/transcript.md` slides 1–8 |
| Slide range | 1–8 (24 sentences per language; counts match per slide: 4,3,4,3,2,3,3,2) |
| Voices | EN `en-US-AndrewMultilingualNeural` · FR `fr-FR-RemyMultilingualNeural` · ZH `zh-CN-YunxiNeural`, all `--rate=-4%` |
| Lab data | `lessons/part-1/data/tiny_drc.json` = `examples/violation_markers_check.py --json` on the canonical instance (chip 24×16, layers M1/M2/VIA, 5 shapes, 8 rules; 2 scene markers + 8 measurements, engine re-verified both ways) |
| Output | `docs/lessons/part-1/` (EN), `docs/fr/lessons/part-1/` (FR), `docs/zh/lessons/part-1/` (ZH) |

## Curriculum gates (CURRICULUM_MAP.md, Lab 06 row)

- **(a) Intro bridge from Lab 05:** S1 opens with "Lab five ran one rule type at a time." — the Lab 05
  takeaway — then motivates the collected run. No Lab 02–05 concept is re-taught.
- **(b) Zero overlap:** the chip/deck are referenced in one sentence (S2, "taken as given"); width/space/
  enclosure semantics are never re-explained (no `gap`/`width` measurement keys, no margin readouts, no
  single-type run widgets in this part). The scene's built-in Pair/Width try-it bench stays (blessed by the
  CURRICULUM_MAP scene-fit note item 4); no enclosure/boolean bench mode is implied.
- **(c) Handoff hook to Lab 07:** not in this part (it closes Part 5, S48). This part's closing card points
  forward to Part 2.
- **(d) N+1 ban:** no boolean visual, no hit list, no cross-layer classifier, no engine ok badge, no goldens
  tally, no offline table — narration, overlays, all three languages. The only boolean mention is the closing
  card's "Four" reply (one clause pointing to Part 5, per the lesson plan).

## Scene limits honored (LESSON_PLANS Wishes 1–3, UPGRADE_NOTES §14)

- No enclosure measurement overlay exists → this part shows no measurements at all; the collected count and
  rule ids ride in overlay text only.
- Scene markers carry no `rule_id` → no scene marker is shown in this part (`markers: 0` throughout); the
  counter widget never appears.
- `claims: []` — no engine-claimable number is spoken in Part 1 (shape/rule counts are overlay text,
  verified by `tools/lab06-notes/stage3_facts.py`: five shapes, eight rules, one find per run).
- Never claim `{"markers": 3}` (measured FAIL); the scene implies exactly 2 markers on tiny_drc.

## Mid-part "Pause & Predict" checkpoints (auto-lab SKILL.md, Standing UI requirements items 3–4)

Two mid-part checkpoints in addition to the closing question, each a NON-TRIVIAL PRE-REVEAL prediction with
its own `{"type": "question", "q": i}` overlay, auto-pause, 3 options with instant EN/FR/ZH replies,
Skip/Continue, and a 2.5 s designed pause so the card stays on screen ≥ 2.0 s:

| # | At | Question (EN) | Answer | Revealed by |
|---|---|---|---|---|
| Q0 | `slide:2:end+0.3` | The earlier labs each ran one rule type on this same chip. How many violations did those runs find between them? | Three (options One / Three / Eight) | S8–S10 (slide 3): "found one violation … found one … found one as well" |
| Q1 | `slide:6:end+0.3` | The collect run merges the reports into one list. What does each violation become in that list? | One record (options A deck rule / One record / A new check) | S20 (slide 7): "Each violation becomes one record" |
| closing | `slide:8:end+0.3` | Each single run found one violation. How many records does one collected run report here? | Three (options Two / Three / Four; correct option pulses shape D) | Part 2, S9: "Three." |

Pre-reveal verification (read top to bottom): at Q0's `at`, the only other active overlay is headline 2
("Our chip: five shapes, eight rules" — no "three"); at Q1's `at`, headline 6 ("The word: collect") and the
compare card has ended at `@collect`; at the closing `at`, headline 8 ("How many records?") states no count.
No chapter title, page text or bench string contains any checkpoint answer. Question texts avoid the answer
word itself (Q0 never says "three"; Q1 never says "record").

All three cards dim the scene (`dim: 0.25`) for exactly their card window, so the centered card never covers
a shape (dimmed layers are excluded from the checker's collision test); every other overlay ends at the card
window's start, so no text-over-text overlap is possible.

## Storyboard notes

- `initial: {camera: "full", focus: "all", markers: 0}`; camera glides to `"chip"` at `@signoff+0.4`
  (first move ≥ 0.6 s into the audio) and back to `"full"` at `@marker` (slide 7).
- A `highlight` show window rings all five shapes from `@five` to `slide:2:end` ("five shapes").
- The `compare` card (slides 4–6, `@clerks`→`@collect`) sits at x:19/y:34 over the dimmed chip: bad row
  "Three separate runs / 3 reports / merged by hand" vs good row "One collected run / 1 list / fixed order".
- `term` card "Marker list" at `@marker` (first use, S21), x:64/y:4/width:32, clear of the headline band.
- Headlines sit top-left (x:3, y:4, size 3.6, width 40–44) for FR room; each ends at the next question
  card's window start.
- Scene strings (bench, verdicts) use the engine's built-in EN/FR/ZH I18N (ptPass="pass"/"conforme"/"通过",
  ptFail="violation"/"violation"/"违规" …) — consistent with the narration's vocabulary; no overrides needed.
- FR/ZH free text was localized by the lab-localizer subagent (mechanical translation, model
  mistral-5-0-nano) from `lessons/part-1/i18n-task.json` into `lessons/part-1/i18n-strings.json`, then
  merged and verified here (anchors were chosen against the real transcripts, not translated).

## Commands (from the site repo; `P=/home/capeur/eda-venv/bin/python`, `SK=~/.vibe/skills/lesson-animator`, `T=../eda-learning-lab06-drc`)

```bash
export PYTHONDONTWRITEBYTECODE=1; unset LD_LIBRARY_PATH
# Data (canonical instance, read-only teacher clone)
$P $T/courses/learn_drc/module02-03-violation-markers/examples/violation_markers_check.py --json > lessons/part-1/data/tiny_drc.json
# Draft timing (silent, no VPN) — EN / FR / ZH
$P $SK/scripts/draft_timing.py --transcript $T/courses/learn_drc/module02-03-violation-markers/transcript.md --slides 1-8 --lang en --storyboard lessons/part-1/storyboard.json --repo $T --out-audio build/lessons/part-1/draft-en.m4a --out-timing build/lessons/part-1/timing-en-draft.json
# (same for fr -> i18n/fr/.../transcript.md, zh -> i18n/zh/.../transcript.md)
# Draft builds + checks
$P $SK/scripts/build_lesson.py --storyboard lessons/part-1/storyboard.json --timing build/lessons/part-1/timing-en-draft.json --audio build/lessons/part-1/draft-en.m4a --lang en --out build/lessons/part-1/en-draft --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-1/data/tiny_drc.json
$P $SK/scripts/check_lesson.py build/lessons/part-1/en-draft/index.html --sheets build/lessons/part-1/check-en-draft
# Voices (network; finished sentences cached in .cache/voice)
$P $SK/scripts/voice_build.py --transcript <transcript> --slides 1-8 --lang <lang> --voice <voice> --rate=-4% --storyboard lessons/part-1/storyboard.json --repo $T --workdir .cache/voice --out-audio build/lessons/part-1/lesson-<lang>.m4a --out-timing build/lessons/part-1/timing-<lang>.json
# ZH subs (for the EN/FR pages' subtitle menus)
$P $SK/scripts/subs_build.py --transcript i18n/zh/module02-03-violation-markers/transcript.md --slides 1-8 --lang zh --against build/lessons/part-1/timing-en.json --out build/lessons/part-1/subs-zh.json
# Final builds
$P $SK/scripts/build_lesson.py --storyboard lessons/part-1/storyboard.json --timing build/lessons/part-1/timing-en.json --audio build/lessons/part-1/lesson-en.m4a --lang en --out docs/lessons/part-1 --fonts site_src/fonts --storage-key lab06-lesson-speed --data lessons/part-1/data/tiny_drc.json --subs fr=build/lessons/part-1/timing-fr.json --subs zh=build/lessons/part-1/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang fr --out docs/fr/lessons/part-1 --subs en=build/lessons/part-1/timing-en.json --subs zh=build/lessons/part-1/subs-zh.json
$P $SK/scripts/build_lesson.py ... --lang zh --out docs/zh/lessons/part-1 --subs en=build/lessons/part-1/timing-en.json --subs fr=build/lessons/part-1/timing-fr.json
# Checks (all three)
$P $SK/scripts/check_lesson.py docs/lessons/part-1/index.html docs/fr/lessons/part-1/index.html docs/zh/lessons/part-1/index.html --sheets build/lessons/part-1/check-final
# Players + site + tests
$P $SK/scripts/build_player.py --lessons docs/lessons --lang en --heading "DRC violations" --eyebrow "Lab 06 · animated lessons" --other fr=fr/lessons/index.html --other zh=zh/lessons/index.html --back ../index.html#lessons --back-label "Back to the lab page" --next-url ../tools/violation-markers/index.html --next-label "Open the browser lab" --storage-key lab06-lessons
# (fr: --lessons docs/fr/lessons --lang fr --other en=../lessons/index.html --other zh=../zh/lessons/index.html ...)
# (zh: --lessons docs/zh/lessons --lang zh --other en=../lessons/index.html --other fr=../fr/lessons/index.html ...)
$P build_site.py --repo $T
$P $SK/scripts/serve.py docs 8090 &   # then: $P tools/test_site.py; kill the server
```

## Check results (2026-12-24)

- Anchor verification (lessonlib `find_anchor_sentence` on the real transcripts): 12 anchors × 3 languages,
  all resolve; sentence counts per slide identical across EN/FR/ZH (4,3,4,3,2,3,3,2).
- Draft timing (silent, estimated words): **EN 0 errors / 0 warnings · FR 0 / 0 · ZH 0 / 0**
  (EN 92.9 s · FR 111.8 s · ZH 51.1 s draft-estimated; checkpoints at 24.9/69.4/90.7 s EN).
- Voices (edge-tts, `--rate=-4%`, cache `.cache/voice`; the EN endpoint hit a `NoAudioReceived` outage burst
  and was warmed with `prefetch_loop.sh` per language in parallel — FR/ZH cached in one round, EN in three):
  **words = "exact" for all three** (EN 104.3 s · FR 118.2 s · ZH 121.8 s, 24 sentences each, every sentence
  carries word boundaries; ZH boundaries segment CJK correctly, e.g. `lab / 五一次 / 只 / 运行 / …`).
- ZH subs (`subs_build.py --against timing-en.json`): 24 sentences, lined up with the voice.
- Final voiced pages (`--data lessons/part-1/data/tiny_drc.json`, EN/FR with `--subs` of the other two
  languages, ZH voiced with EN/FR subs): **check_lesson.py 0 errors / 0 warnings on all three**
  (EN checkpoints at 28.3/78.8/101.7 s · FR 30.4/87.7/115.1 s · ZH 33.1/91.7/118.6 s; pattern data:
  12 markers/measurements recomputed by the engine, **all equal**, 2 implied / 2 shown, in every language —
  CJK anchors resolve exactly like Latin ones; script per frame p95 ≤ 1.2 ms on a 6× slowed CPU).
- Players (`build_player.py`, `--back ../index.html#lessons`, `--next-url ../tools/violation-markers/index.html`,
  `--storage-key lab06-lessons`): EN/FR/ZH players written, no verbatim-link warnings.
- Site (`build_site.py --repo ../eda-learning-lab06-drc`): lesson player detected on all three shells;
  `tools/test_site.py` against `serve.py docs 8090`: **127 checks, 0 failed** (EN 41 · FR 41 · ZH 29 ·
  static 16), including Part-1 auto-load, theme sync into the player iframe, and zero console errors /
  external requests on every lesson surface. Server stopped afterwards.
