# WHAT_CHANGED — eda-drc-module-lab6 (Lab 06, DRC violation markers)

Stage 6 hand-off, 2026-12-24. Lessons-only upgrade of
`learn_drc/module02-03-violation-markers` (teacher clone `eda-learning-lab06-drc`, uncommitted —
the user reviews `git diff` there). Full stage-by-stage record: `../tools/lab06-notes/UPGRADE_NOTES.md`
(shared workspace notes dir, outside this repo).

## What the site is

A **lessons-only trilingual (EN / FR / 中文) GitHub Pages site** — no slide video, no deck, no
classic subtitles files. Five animated interactive lessons (lesson-animator `pattern` scene,
engine 5.11.0) tell the story next to a self-contained interactive browser lab:

1. **One run, one list** (transcript slides 1–8) — intro bridge from Lab 05, why one collected list.
2. **The collect pipeline** (slides 9–19) — width ++ space ++ enclosure, fixed order.
3. **The rule id** (slides 20–28) — every record carries `rule_id`; the list is keyed by it.
4. **One list, three records** (slides 29–39) — heterogeneous per-type schemas; count golden 3.
5. **The boolean trap, and next** (slides 40–48) — boolean hits are not geometry violations;
   closes with the Lab 07 handoff hook.

Transcript: 48 slides, 1,116 spoken words (~7.4 min), 5 parts, one "Pause and guess" per part,
one idea per sentence (EN/FR/ZH sentence-matched, 132 sentences per language).

## Concepts taught (all Lab 06-owned per CURRICULUM_MAP)

- The collect pipeline: one signoff run executes the whole deck and concatenates width, space,
  enclosure violations **in that fixed order** into a single marker list.
- The unified marker list: every record carries `rule_id`; per-type schemas stay heterogeneous
  after collection (width/space: `value`+`limit`+`layer`; enclosure: `inner`/`outer_layer`/
  `inner_layer`/`detail`).
- The count golden: `violation_count = 3` on tiny_drc — D/`W.M1`, A–B/`S.M1`, V/`E.VIA_M2`.
- The boolean-exclusion pitfall: `B.VIA_M1_not_M2` hits on V are NOT geometry violations and are
  excluded from the collected list (count stays 3; a hit-only layout collects 0).

## Files

Teacher clone (uncommitted, only the two allowed folders changed):

- `courses/learn_drc/module02-03-violation-markers/` — rewritten `transcript.md` (48 slides),
  `EXAMPLES.md`, `quiz.json` (8 items, varied answer positions), `CHECKLIST.md`, `README.md`;
  new `examples/violation_markers_check.py` (golden checker, `--show`/`--impl`/`--vs-node`/`--json`/
  `--data`), 5 extra `examples/ex_*.json` instances, 6 `examples/wrong/` negative impls,
  `assets/_demo.sh`.
- `platform/tools/violation-markers/` — self-contained rebuild: `violation-markers-lab-model.js`
  (pure model), `violation-markers-strings.js` (EN/FR/ZH strings), `violation-markers.js` (own
  minimal chrome — does **not** import the shared `interactive-drc-lab.js`), `violation-markers.css`,
  rewritten `index.html`, `tests/test_model_vs_checker.py` (302 PASS), `tests/test_lab_playwright.py`
  (110 PASS).

Site repo (this repo): `build_site.py` (trilingual build, EN/FR/ZH), `i18n/` (FR/ZH transcripts,
lab strings, page strings; FR/ZH `EXAMPLES.md` + `quiz.json` — ZH added 2026-12-24, see the patch
section below), `site_src/` (shell template, light/dark CSS, quiz renderer),
`tools/` (`check_sentences.py`, `check_section_parity.py`, `strings_shape.mjs`, `test_site.py`,
`test_lab_site.py`, `capture_lab.py`), `lessons/part-1..5/` (storyboards + per-part READMEs with full
build commands), `docs/` (built EN/FR/ZH site with lessons).

## Browser lab challenges (9, all behind a learner-action gate)

Collect is the learner's DOM action; an edit after a collect cancels the run; the study reveal
taints the attempt. Every check reads learner-produced state only — 0 challenges pass on load,
Start, Reset, preset or reveal (anti-gaming negatives asserted in Playwright).

1. `collect-run` — Collect on the tiny chip: count 3, every record has a non-empty rule_id.
2. `marker-order` — rule_id column reads [W.M1, S.M1, E.VIA_M2], types [width, space, enclosure].
3. `marker-schemas` — records deep-equal the computed golden; enclosure records carry
   inner/outer_layer/inner_layer/detail and NO value/layer.
4. `boolean-stays-out` — count stays 3, no boolean record.
5. `deck-order-trap` — load the collect-order example: first record is still width.
6. `boolean-excluded` — load the boolean-excluded example: count 0, empty list.
7. `fix-width-by-hand` — widen D ×2 + Collect: count 2.
8. `fix-two-by-hand` — widen D ×2 + move B right 1 + Collect: count 1 (E.VIA_M2 only).
9. `recollect-after-edit` — Collect → edit → Collect: run cancelled, fresh list on the edited design.

Pedagogy widgets (pure views, never touching challenge state): pipeline stepper (4 steps),
record inspector (field-by-field per schema), live type tally (WIDTH/SPACE/ENCLOSURE/TOTAL).

## Animated lessons (Stage 5b)

One `pattern`-scene lesson per part, one storyboard driving EN + FR + ZH, each language voiced and
carrying the other two as subtitles (`--subs` + `subs_build.py`). Voices, all `--rate=-4%`:
EN `en-US-AndrewMultilingualNeural`, FR `fr-FR-RemyMultilingualNeural`, ZH `zh-CN-YunxiNeural`.
`check_lesson.py`: 0 errors / 0 warnings on all 15 pages; pattern data recomputed by the engine,
all equal, in every language.

| Part | Slides | EN | FR | ZH |
|---|---|---|---|---|
| 1 One run, one list | 1–8 | 104.3 s | 118.2 s | 121.8 s |
| 2 The collect pipeline | 9–19 | 123.9 s | 141.5 s | 147.1 s |
| 3 The rule id | 20–28 | 102.6 s | 117.9 s | 114.5 s |
| 4 One list, three records | 29–39 | 128.4 s | 138.4 s | 142.9 s |
| 5 The boolean trap, and next | 40–48 | 115.5 s | 128.9 s | 130.2 s |

Scene limits honored (no enclosure overlay, no scene-level `rule_id`, `{"markers": 3}` never
claimed — the engine implies exactly 2 markers on tiny_drc): the count-3 golden, the E.VIA_M2
violation and every rule_id ride in overlay text, claims and the lab UI marker table. Wishes for
the engine are listed in `../tools/lab06-notes/LESSON_PLANS.md`.

## Tests (this session, all green)

```bash
~/eda-venv/bin/python build_site.py --repo ../eda-learning-lab06-drc
#   48 slides; sentences EN 132, FR 132, ZH 132 — clean
~/eda-venv/bin/python /home/capeur/.vibe/skills/lesson-animator/scripts/serve.py docs 8090 &
~/eda-venv/bin/python tools/test_site.py       # 127 checks, 0 failed (EN 41, FR 41, ZH 29, static 16)
~/eda-venv/bin/python tools/test_lab_site.py   # 218 ok, 0 FAIL (EN 109, FR 109)
# server stopped afterwards
# --- post-publish ZH parity patch re-run (2026-12-24), all green:
~/eda-venv/bin/python tools/check_section_parity.py docs   # exit 0 (was exit 1 pre-patch)
~/eda-venv/bin/python tools/test_site.py       # 140 checks, 0 failed (EN 41, FR 41, ZH 41, static 17)
~/eda-venv/bin/python tools/test_lab_site.py   # 218 ok, 0 FAIL
```

Clone-side suites (from earlier stages, unchanged): `test_model_vs_checker.py` 302 PASS,
`test_lab_playwright.py` 110 PASS, checker `--demo.sh` 50 PASS (73 with `--vs-node`, 0 DELTA),
`stage3_facts.py` 75 PASS.

## Findings for the teacher

- **Shared action-bar N+1 leak:** `platform/assets/interactive-drc-lab.js` `extraActions` renders
  Boolean / Multi-layer / Engine buttons plus a GOLDENS tally and an `ok=` line in every DRC tool.
  Lab 06's rebuild avoids it with a self-contained UI; the shared file itself is unchanged
  (read-only for us).
- **GOLDENS asymmetry:** Python `GOLDENS` has 13 keys (incl. `engine_ok`); the JS twin has 12
  (no `engineOk`). The Stage 2 checker treats the Python dict as canonical.
- **JS twin hardcodes DECK/STARTER/CHIP** instead of reading `tiny_drc.json` (verified identical
  today; divergence risk if the JSON ever changes).
- **Stale module media:** the module's old `slides.pptx` / `slides.pdf` / `audio/` / `video.mp4` /
  `frames/` / `assets/steps/` no longer match the rewritten transcript. They were left untouched
  (hard rule 4) and **must not be regenerated by the course generators**
  (`enrich_transcripts.py` rewrites transcripts with wrong claims — never run it on this module).
- **`common/` gaps** (worked around in module/tool folders): no scene-format emitter, no
  float-policy helper, no `tests/test_core_parity.py`, no per-module golden checker.
- **Float DELTA class:** JS keeps raw floats, Python `int()`-truncates in `width()`/`height()`/
  `horiz_gap()`/`enclosure_margin()`. Closing policy: integer coordinates only in lab/lesson
  content; the Stage 2 checker rejects non-integer input up front; `--vs-node` measured 0 DELTA.
- **Misleading name:** `projects_overlap_x` actually tests strict **y**-interval overlap — describe
  the semantics in narration, never repeat the name.
- **Implicit collect order:** width → space → enclosure concatenation exists only in the code;
  the Stage 2 checker writes it as an exact rule with golden tables.
- **CURRICULUM_MAP scene-fit note item 1** suggests claiming `{"markers": 3}` in storyboards —
  measured FAIL (`ERROR claim failed: {"markers":3} -> {"markers":2}`); the engine implies exactly
  2 scene markers on tiny_drc. Recommend updating the note; `{"markers": 2}` passes.
- **ZH transcript is machine translation** — a native reader should check it before publishing
  (also flagged in the file's own warning line).

## ZH Track A + quiz parity patch (2026-12-24, post-publish, zero TTS)

The originally published ZH shell carried no Track A (implement) or quiz section (delegation-scope gap
found in the post-mortem; the new `check_section_parity.py` gate failed on it, exit 1). Patched on user
go-ahead:

- **Translation delegated to the lab-localizer subagent** (now on `mistral-5-0-flash-fast`): new
  `i18n/zh/EXAMPLES.md` (Track A guide) and `i18n/zh/quiz.json` (8 questions). Structure verified 1:1
  against EN before integrating: 15 heading levels identical, 8/8 code fences, 44/44 table lines, quiz
  `module`/ids/`answer` indices/choice counts and order preserved, numeric choices unchanged, rule ids
  (W.M1, S.M1, E.VIA_M2, …), file paths, commands and code identifiers left untranslated.
- **`build_site.py`**: added the `zh` entries to the `examples_md` / `quiz_path` maps (both sections are
  gated on `quiz_path is not None`) and updated the header comment — the ZH page now builds the same
  five major sections as EN/FR.
- **Rebuild + zero-TTS proof**: `build_site.py --repo ../eda-learning-lab06-drc` re-run; sha256 of all
  208 `docs/` files diffed against the pre-patch baseline — **only `docs/zh/index.html` modified and
  `docs/zh/quiz.json` added; every `.m4a`, timing and lesson part-HTML file byte-identical**.
- **Gate wired in**: `tools/check_section_parity.py` vendored (canonical copy in
  `~/.vibe/skills/auto-lab/scripts/`) and run as a static check inside `tools/test_site.py`; the ZH
  expectations there flipped to full parity (`has_quiz: True`, ZH quiz added to the scoring checks, the
  old "ZH carries no Track A/quiz" absence check removed).
- **Verification**: `check_section_parity.py docs` exit 1 → 0 (EN/FR/ZH all 5 sections: implement, lab,
  lessons, quiz, transcript); `tools/test_site.py` 140 checks, 0 failed (ZH now runs the same 41 checks
  as EN/FR, incl. quiz 8/8 right / 0/8 wrong and Track A render); `tools/test_lab_site.py` 218 ok,
  0 FAIL; `viewport_audit.py` 180/189 — the 9 failures proven **pre-existing** by re-running the audit on
  a `git worktree` of the pre-patch HEAD (identical failure set and pixel values: shell-iframe
  allow-chain, landscape viewport-lock, pseudo-fs shell relay — v5.11.0 shell plumbing, identical on
  EN/FR/ZH, untouched by this patch); zero overflow/clipping failures anywhere.

## v5.11.0 shell plumbing fix (2026-12-24, post-publish, zero TTS)

The published shell predated the lesson-animator v5.11.0 shell plumbing and failed 9/189
`viewport_audit.py` assertions (iframe allow chain, landscape viewport-lock, pseudo-fs shell relay —
identical on EN/FR/ZH, proven pre-existing via a pre-patch `git worktree` audit). Fixed at the root
cause and here:

- **Root cause (skills commit `0e67186c861472d04a223079418f7f6ff09894a5`)**: new canonical
  `~/.vibe/skills/auto-lab/scripts/patch_shell_v5110.py` (idempotent, both shell lineages); the
  lessons-only snippet (`lesson-animator/reference/site-integration.md`) and scaffolding rule
  (`lab-upgrade/reference/site-template.md`) now carry the plumbing by default; the Stage 5 template
  site `eda-placement-module-lab7` was patched in its sources; `tools/run_lab.sh` gained
  `viewport_audit.py` as a hard gate (after the Stage 5b part loop on full-part runs, and at Stage 6).
- **This repo**: patched with the script — `build_site.py` (iframe `allow="autoplay; fullscreen;
  screen-wake-lock"` + `allowfullscreen`, height auto-sizer pauses during pseudo-fs / landscape
  theater, `{type:"lesson-pseudo-fs"}` relay listener toggling `html.pseudo-fs` +
  `.lesson-player.pseudo-fs`), `site_src/page.css` (v5.11.0 block: pseudo-fs position:fixed + body
  scroll lock, landscape theater media query viewport-locking the player iframe),
  `tools/test_site.py` (allow-chain assertion). Rebuilt `docs/`.
- **Zero-TTS proof**: sha256 of all 209 `docs/` files vs the pre-rebuild baseline — only
  `docs/{,fr/,zh/}index.html` + `docs/page.css` changed; every `.m4a`, timing and lesson part-HTML
  file byte-identical.
- **Verification**: `viewport_audit.py` **189 checks, 0 failed, exit 0** (part iframe viewport-locked
  at 308px via the shell path in landscape; pseudo-fs relay reaches the shell with position:fixed +
  body scroll lock, and restores cleanly); `tools/test_site.py` 140 checks, 0 failed (allow-chain
  assertion ok in EN/FR/ZH); `tools/test_lab_site.py` 218 ok, 0 FAIL.

## Not done here

No commits, no pushes — in neither the teacher clone nor this site repo. To publish: commit on
`main` here, push, enable GitHub Pages on `main` / `/docs`.

*(Addendum 2026-12-24: the build was since committed and published — `Capeur/eda-drc-module-lab6`,
Pages on `main`/`/docs`, EN/FR/ZH live — and two post-publish patches were committed and pushed on
`main`: the ZH parity patch above and the v5.11.0 shell plumbing fix. The teacher clone remains
uncommitted and read-only.)*

## Interactive Lab UX v2 (2026-12-27, zero TTS — codified as the auto-lab Stage 4 standard)

The interactive browser lab was redesigned to **UX v2** (the new "Interactive Lab UX v2" standing rule in
`~/.vibe/skills/auto-lab/SKILL.md`, skills commit `ee97caf23fe9d26a794ba589176ab6d75a84a590`). The teacher
clone stayed read-only: the lab source of truth is now vendored in this repo at **`lab-src/`** (build_site.py
prefers it over the clone's tool directory; the site test's static strings check points at `lab-src/`).

**Direct canvas manipulation** replaces the 13 SELECT SHAPE / MOVE / RESIZE buttons: click/tap a shape to
select, pointer-drag to move (integer grid snap, clamped to the chip), drag the 8 edge/corner handles to
resize (adaptive hit radius so tiny shapes stay draggable on small canvases), Arrow keys nudge, Shift+Arrow
resizes. The DOM skeleton is built once and render() updates only dynamic regions, so pointer capture
survives mid-drag.

**A clickable 5-step difficulty bar + Sandbox toggle** replaces the 9-item dropdown and the
Start/Check/Next ceremony. Clicking a step loads its starting chip immediately; pressing **Collect** both
runs the collect pipeline and evaluates the active challenge. The 5 challenges align to the lesson parts:
1) **Warm-up** — Collect the canonical tiny chip → exactly 3 markers (W.M1, S.M1, E.VIA_M2);
2) **Guided** — clear exactly one violation without creating another (count drops to 2, all records still
golden); 3) **Edge case** — the equal-limit example: push a shape past the limit (a width/space rule fires),
bring it back to exactly the limit, Collect 0 — equal is legal (strict `<`); 4) **Multi-rule** — clear the
E.VIA_M2 enclosure marker cleanly (V must stay inside its M1 enclosure — moving V into C fails, moving C
around V passes); 5) **Sign-off** — resolve every violation on the canonical chip to 0 markers.

**Minimal chrome**: Collect / Reset / Hint are the only visible action controls; the presets dropdown and
the Study reveal live inside Sandbox mode only; one short goal line per challenge replaces the old text
walls; the pipeline stepper / record inspector / type tally widgets remain as pure views below the fold.

**Anti-gaming invariants preserved and re-asserted**: 0/5 auto-pass on load / step click / Reset / Sandbox /
preset / Study reveal; edit-after-collect cancels the run AND downgrades a shown PASS back to idle; no
GOLDENS import (all expectations computed by running the pipeline); checks are pure readers; the N+1/N-1
button-label ban scan updated to the v2 label set; a new no-GOLDENS-import static scan.

**Localization**: FR/ZH strings produced by the lab-localizer subagent (mistral-5-0-flash-fast), same-shape
checked (`tools/strings_shape.mjs` exit 0 both), en/fr blocks byte-identical across the three strings
modules; landing-page `lab_items`/`lab_outro` updated in EN/FR/ZH to describe the v2 UX.

**Fixes found during the upgrade**: dark-mode `.panel-head` kept the shared light `rgba(255,255,255,.55)`
background (white-on-light-gray, measured 1.23:1) — fixed in build_site.py's LAB_THEME (12.7:1 after);
`[hidden]{display:none!important}` added (`.btn{display:inline-flex}` beat the UA rule); marker-table column
widths rebalanced so the canonical 7-column table fits without scrolling; new WCAG ≥ 4.5:1 contrast probes
in BOTH themes incl. state-driven pass/fail badges, validated to FAIL on the known-bad pattern first.

**Verification (all exit 0, final build)**: `tools/test_lab_site.py` **333 ok, 0 FAIL** (111 per language ×
EN/FR/ZH — drag/handle/keyboard positives, negatives, anti-gaming, widgets, ban scans, contrast, 390×844
touch); `tools/test_site.py` **140 checks, 0 failed**; `tools/check_section_parity.py docs` exit 0;
`viewport_audit.py` **189 checks, 0 failed** (390×844 + 844×390 + 1280×800, light+dark, EN/FR/ZH).
**Zero-TTS proof**: sha256 of all 144 files under `docs/{,fr/,zh/}lessons/` + all 15 media files
(`.m4a`/`.mp3`) byte-identical to the pre-upgrade baseline across every rebuild. Lab screenshots
(`site_src/img/lab-*.png`) recaptured with the v2 UI.

## lesson-animator v5.13.1 playback-regression fixes (2026-12-27, zero TTS)

Follows the v5.13.0 "Dark Silicon CAD" upgrade (full record: `HOW_IT_WAS_MADE.md` §7). Two
playback regressions on the v5.13.0 build, fixed in the skill and rebuilt here from cached
audio/timings — **no `.m4a` or timing file changed** (sha256 83/83 byte-identical), no other
repo touched. Skills commit `2b4a8544cc7f9d0d2690d2de038a7e6a1597e52b`.

1. **Smooth camera** (`engine/lesson-engine.js`): `easeSpring` (easeOutBack — measured 6.7
   viewBox units of overshoot + bounce per zoom) replaced by `cx.easeCam` smootherstep (zero
   bounce, 0 direction reversals after); the safe-zone clamp offset now **glides** during
   playback (worst per-frame snap at headline window edges **78.4 → 12.0 units**) with a safety
   override keeping the §3b headline-vs-figure gate at 0/0; seeks/scrubs/API renders snap
   instantly.
2. **Audio seek/scrub stutter eliminated**: scrub drag now pauses the audio and moves visuals
   only, with ONE guarded commit seek on release that resumes only if it was playing (was:
   6 `currentTime` sets all while playing on a drag, 2 to the same value on a single click);
   monotonic `seekToken` + `au.seeking` guards; one audio element ever plays at a time.
   New `check_lesson.py` **§6** real-mouse regression gate — validated to FAIL on v5.13.0
   (6 errors) before passing.

**Verification (all exit 0, final build):** `check_lesson.py` **15/15 pages 0 errors 0 warnings**
(incl. §3b 0/0 + §6 on every page); `tools/test_site.py` **140 checks, 0 failed**;
`tools/test_lab_site.py` **333 ok, 0 FAIL**; `check_section_parity.py docs` exit 0;
`viewport_audit.py` **189 checks, 0 failed**; desktop + mobile (390×844) light+dark screenshots
of the lesson frames and the lab visually inspected — headline safe-zone clean, no overlap.
Full record: `HOW_IT_WAS_MADE.md` §8.

## lesson-animator v5.13.2 horizontal camera slide fix (2026-12-27, zero TTS)

Follows v5.13.1 (record: `HOW_IT_WAS_MADE.md` §8). The v5.13.1 build slid the centered chip
**flush-left** on the "The whole deck in one pass" zoom and drifted back right when the headline
left — measured: chip centerX 0.5000 → 0.3955 during the zoom (viewBox vx +78.4 vs the natural
target), 0.3955 → 0.5000 at the headline gap; 773/1043 samples rested de-centered. Root cause: the
safe-zone clamp's horizontal "dodge" fired on a **zero-area boundary touch** (the chip's left border
strip top edge lands exactly on the headline band edge after the vertical push, and the old `hits()`
counted boundary contact as a hit). Fixed in the skill (commit
`ca759230ba164ef57a69e3fbd5e4308f92b1242e`), rebuilt here from cached audio/timings — **no `.m4a`
or timing file changed** (sha256 83/83 byte-identical), no other repo touched.

1. **Center-locked camera interpolation** (`cx.mixCam`): cameras interpolate in (cx, cy, scale)
   with a fixed 16:9 viewBox — with both endpoints centering the chip, its screen centerX is
   exactly 0.5 at every frame of the zoom.
2. **Vertical/scale-only safe-zone clamp**: the horizontal dodge is removed and `hits()` is strict
   positive-area overlap; the offset is computed from the segment **destination** (pre-clamped
   before the ease) — zero mid-flight snap, zero release drift. After: centerX **0.5000 at all
   1043 samples**; vx eases 0 → 6.6 → 69.9 → 104.9 (natural target exactly); only vy moves.
3. **A/V label overlap fixed**: a shape containing another (M1 A holding VIA V) draws its label at
   its top-left inside corner.
4. **New `check_lesson.py` §7 chip-centerX gate** (no horizontal clamp shift > 2%, no reversal
   within transitions, holds static ≤ 2%, margin sum vs natural ≤ 6%) — **validated to FAIL on
   v5.13.1 first** (legacy mode 3 errors; full mode via a chipProbe shim on the git-archived
   v5.13.1 docs: 9 errors incl. 11.5%/10.4% horizontal shifts).

**Verification (all exit 0, final build):** `check_lesson.py` **15/15 pages 0 errors 0 warnings**
(incl. §3b 0/0 + §6 + §7 full mode on every page); `tools/test_site.py` **140 checks, 0 failed**;
`tools/test_lab_site.py` **333 ok, 0 FAIL**; `check_section_parity.py docs` exit 0;
`viewport_audit.py` **189 checks, 0 failed**; before/after screenshots (git-archived v5.13.1 docs
vs rebuilt, desktop + mobile) visually inspected — chip centered, labels separated. Full record:
`HOW_IT_WAS_MADE.md` §9.
