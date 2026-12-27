# HOW_IT_WAS_MADE — eda-drc-module-lab6 (learn_drc Lab 06, DRC violation markers)

Built 2026-12-24 by the auto-lab pipeline (Full-Auto, no approval pauses) for course `learn_drc`
("DRC for EDA"), module `module02-03-violation-markers`, tool `violation-markers`, **Lab 06**
(website crumb `data-lab-crumb` = "Lab 06" verified in
`platform/courses/learn_drc/labs/violation-markers/index.html`; course title on the page:
"DRC violations — DRC for EDA"), scene `pattern` (lesson-animator v5.11.0). Teacher clone
`eda-learning-lab06-drc` (sparse, `main` @ `003bcd4`) was never committed, branched, or pushed
(read-only source repo rule; `git status --porcelain` empty before and after the Gate 0 audit,
changes confined to the two allowed folders at every stage gate). Pipeline runner:
`tools/run_lab.sh` with `MAX_TURNS=120`, default model routing (stages 1–5b `mistral-5-0-flash`,
stage 6 `mistral-5-0-nano`; Stage 5/5b Flash sessions delegated FR/ZH localization to the
`lab-localizer` subagent on `mistral-5-0-nano`). Total wall time ≈ 3 h 35 min
(02:07:53 → 05:42 local), all 12 stage gates green on the first pass, zero retries.

## 1. Skill & Engine Provenance

- `~/.vibe/skills` git commit at publish time: **`474e463f09dc2d521df5e6123a7a6b2f16d1fa5f`**
  (`474e463` lesson-animator v5.11.0 Hybrid Adaptive Mobile Video; parent `5d84aa5` Model Routing
  2026-12-22 Flash-primary/Nano-mechanical split). No skill commits were made during this build
  (Step 7 deferred — see §5). **Post-publish Step 7 commit (2026-12-24, user-approved):
  `ecb1e087420ac8a76cc49b74197e9dbab31048ea`** — lesson-animator v5.12.0 + the auto-lab upgrades
  listed in §5.
- auto-lab gate version: standing gates 2026-12-15 + 2026-12-21/22 pre-flight checks +
  ZH-native runner + shared `tools/lab<NN>-notes/` convention + Model Routing (all in
  `~/.vibe/skills/auto-lab/SKILL.md` @ `474e463`).
- lesson-animator **`VERSION = "5.11.0"`** (`scripts/build_lesson.py`), scene `pattern`
  (v5.9 scene; v5.11.0 player engine with hybrid adaptive mobile video).
  **Currency note (2026-12-27):** the lessons and lab were since rebuilt on **lesson-animator
  v5.13.0** ("Dark Silicon CAD" design system + headline safe-zone gate) under skills commit
  **`acfd91ecaa8af2282180250619f9e87aa3a04daa`** — see **§7** for the full upgrade record
  (zero TTS; all 83 media/timing files sha256-identical). **Currency note 2 (2026-12-27):**
  rebuilt again on **lesson-animator v5.13.1** (zero-bounce camera + gliding safe-zone clamp +
  audio seek/scrub stutter fix + `check_lesson.py` §6 regression gate) under skills commit
  **`2b4a8544cc7f9d0d2690d2de038a7e6a1597e52b`** — see **§8** (zero TTS; 83/83 files identical). **Currency note 3
  (2026-12-27):** rebuilt on **lesson-animator v5.13.2** (horizontal camera slide fix — center-locked
  (cx,cy,scale) interpolation + vertical/scale-only safe-zone clamp + destination pre-clamp + A/V label
  fix + `check_lesson.py` §7 chip-centerX gate) under skills commit
  **`ca759230ba164ef57a69e3fbd5e4308f92b1242e`** — see **§9** (zero TTS; 83/83 files identical).
- Voices: Edge TTS `en-US-AndrewMultilingualNeural` / `fr-FR-RemyMultilingualNeural` /
  `zh-CN-YunxiNeural`, all at `--rate=-4%`, word-exact WordBoundary timings (`words=exact`
  verified for all three languages on all five parts), resumable per-sentence cache in the site
  repo `.cache/voice/`. Part durations (EN / FR / ZH): P1 104.3 / 118.2 / 121.8 s ·
  P2 123.9 / 141.5 / — s · P3 102.6 / 117.9 / 114.5 s · P4 128.4 / 138.4 / 142.9 s ·
  P5 115.5 / 128.9 / 130.2 s.
- Curriculum boundaries: `tools/drc-synthesis/CURRICULUM_MAP.md` (course-level map for
  learn_drc Labs 01–11, drafted for this run from all 11 module READMEs + crumbs + both core
  twins; Lab 06 row: owns the collect pipeline width++space++enclosure in fixed order, the
  unified rule_id-keyed marker list, the count-3 golden, the boolean-exclusion pitfall;
  N−1 bridge from Lab 05 enclosure checker; handoff hook to Lab 07 multi-layer deck;
  N+1 ban: no boolean run/hit list (Lab 08), no cross-layer classifier (Lab 07), no engine
  ok/goldens (Lab 09), no offline compare (Lab 10)).

## 2. Phase-1 Audit Findings (Gate 0 — read-only, 2026-12-24, lab-engineer subagent)

Full report + evidence: `tools/lab06-notes/GATE0_AUDIT.md` (identical copy `drc_GATE0_AUDIT.md`;
probes `drc_probe_core.{mjs,py}`, `drc_diff_dumps.py`, `drc_verify_expectations.py`,
`drc_dump_{js,py}.json`, `drc_diff.txt`, `drc_antigame.py`, `drc_antigame.json`, `drc_shots/`).
Harness: `~/.vibe/skills/auto-lab/scripts/gate0-harness/` (adapted from `examples/compaction/`).

1. **JS-vs-Python parity: 0 unexpected DELTAs.** All 8 core outputs identical on the canonical
   `tiny_drc.json` (load_deck, check_width 1×D/`W.M1`, check_spacing 1×[A,B]/`S.M1`,
   check_enclosure 1×V/`E.VIA_M2` detail null, check_boolean 1×V, collect_violations count 3 in
   order `[W.M1, S.M1, E.VIA_M2]`, multi_layer_rules, drc_engine ok=true) + GOLDENS identical on
   all 13 keys. 17/17 edge probes passed with verdict parity (x-touch gap 0 violates; y-touch
   forms no pair; equality-at-limit passes for width/space/margins; `[left,right]` x0 ordering
   incl. equal-x0 tie; enclosure detail=null + first-failing-outer; any-pass-wins; collect order;
   strict-overlap boolean). The only DELTAs: **14 float-value lines, all the expected class**
   (JS raw floats vs Python `int()` truncation — verdicts identical everywhere). Closing policy
   pinned in the rebuild: integer coordinates + float input rejected (checker rule 8), tested in
   `--vs-node` (0 DELTA).
2. **Hardcoded divergence: 0.** JS `CHIP`/`STARTER.shapes`/`layers`/`DECK` byte-identical to
   `tiny_drc.json`; deck-derived scene rules maps identical to `pattern-matching-core.js` RULES;
   no stale golden constants (one asymmetry noted: JS GOLDENS lacks `engineOk`).
3. **Anti-gaming: 8/8 upstream challenges auto-pass** on Start→Check with zero learner edits
   (click-through also 8/8). Confirmed loopholes: 7/8 `setup()` calls `api.collect()` (setup runs
   the task); `defaultMode:"markers"` pre-runs collect on page load; the "run" challenge checks
   `getMode()==="markers"` set by setup itself; the "golden" challenge constant-checks
   `GOLDENS.violationCount===3` (passes even after full Reset); the "seld" challenge's setup does
   collect+selectShape("D") itself; unguarded `getLast()` crashes (5 pageerrors on
   Start→Reset→Check). State-mutating `check()` **refuted** (pure readers). All closed in the
   Stage 4 rebuild (0/N on load/Start/Reset asserted in EN+FR; 5/5 tampers caught).
4. **N+1 / N−1 leak inventory (empirically clicked):** the shared
   `platform/assets/interactive-drc-lab.js` action bar exposes **Boolean (Lab 08), Multi-layer
   (Lab 07), Engine + ok= readout + GOLDENS tally (Lab 09)** inside Lab 06's tool, plus N−1
   Deck/Width/Space/Enclosure duplicates (Labs 02–05). Narration was clean (slide 10 boolean
   pitfall = Lab 06-owned; slide 11 = required Lab 07 handoff). Closing constraint (in the audit
   file, consumed by stages 1/2/4): `platform/assets/` is read-only for the runner's clone
   boundary gate, so the rebuild must be self-contained under `platform/tools/violation-markers/`
   and must not inherit the shared action bar.

## 3. Build Pipeline (exact commands)

Orchestration: Gate 0 harness run (lab-engineer) → `tools/drc-synthesis/CURRICULUM_MAP.md` +
`tools/lab06-notes/GATE0_AUDIT.md` written → pre-flight
(`check_runner_prompts.py`, `check_skill_descriptions.py`, both exit 0) →

```
cd ~/Documents/3A/SJTU/VLSI_Mort/test2/tools
MAX_TURNS=120 ./run_lab.sh --course learn_drc --module module02-03-violation-markers \
  --tool violation-markers --lab 06 --scene pattern --clone eda-learning-lab06-drc
```

- **Stage 1 (Flash, 02:07–02:10):** `lab-upgrade/scripts/audit_lab.py` + `lint_transcript.py`,
  golden cross-check vs `platform/assets/*.js` with node → module `UPGRADE_NOTES.md` (sections
  0–11: decisions, gaps, 4 concepts, plan, open questions).
- **Stage 2 (Flash, 02:10–02:19):** `examples/violation_markers_check.py` (golden checker with
  `--show`/`--impl`/`--vs-node`/`--json`/`--data`), 5 extra `ex_*.json` instances, 6 `wrong/`
  negative impls, `EXAMPLES.md`, `quiz.json` (8 items, varied answer positions), `CHECKLIST.md`,
  `README.md`, `assets/_demo.sh`. `--json` emits exactly the storyboard.md "Pattern scene" shape
  (deck-derived `rules` maps; scene-schema `markers` — no rule_id, no enclosure marker; see §14
  of UPGRADE_NOTES for the measured `{"markers": 3}` claim correction).
- **Stage 3 (Flash, 02:19–02:28):** rewritten `transcript.md` (48 slides, 1,116 spoken words,
  5 parts, lint 0 problems), `tools/lab06-notes/LESSON_PLANS.md` (pattern-scene features +
  Wishes list), `tools/lab06-notes/stage3_facts.py` (every spoken number vs checker JSON).
- **Stage 4 (Flash, 02:28–02:40):** self-contained rebuild under `platform/tools/violation-markers/`
  (`violation-markers-lab-model.js` pure model, `violation-markers-strings.js` EN/FR/ZH,
  `violation-markers.js` own minimal chrome — does NOT import the shared
  `interactive-drc-lab.js`, `violation-markers.css`, rewritten `index.html`), 9 challenges with
  pure read-only `check()` behind a `userActed` gate, pedagogy widgets (collect stepper, tally,
  record inspector) as pure views, `tests/test_model_vs_checker.py`, `tests/test_lab_playwright.py`.
- **Stage 5 (Flash, 02:40–03:00):** site repo `eda-drc-module-lab6` from template
  `eda-placement-module-lab7` (fresh `git init -b main`), trilingual `build_site.py`,
  `docs/{,fr/,zh/}` shells with EN|FR|中文 switcher + Light/Dark toggle (`localStorage
  ["site-theme"]`, storage-event sync into iframes), Part-1 auto-load, ZH lab strings,
  `tools/check_sentences.py` (EN=FR=ZH), `tools/test_site.py` + `tools/test_lab_site.py`.
  FR/ZH transcript + UI strings delegated to lab-localizer (Nano), integrated and verified by
  the Flash session.
- **Stage 5b (Flash × 5 part sessions, 03:00–05:40):** per part `lessons/part-N/storyboard.json`
  + README (pattern scene, 2 mid-part Pause & Predict checkpoints + closing question, all
  non-trivial pre-reveal per standing UI rules 3–4), silent drafts → `voice_build.py` (3 voices,
  `--rate=-4%`, resumable cache; `NoAudioReceived` bursts ridden out with parallel
  `prefetch_loop.sh` cache warming, keys re-verified by recomputed sha1) → `subs_build.py` (ZH) →
  final `docs/{,fr/,zh/}lessons/part-N` → `build_player.py` ×3 → `build_site.py` →
  `tools/test_site.py`. FR/ZH free text delegated to lab-localizer (Nano) each part, reviewed and
  corrected by the Flash session before merging (18 corrections in P3, 15 in P5, 1 in P4).
- **Stage 6 (Nano, 05:39–05:42):** clone boundary re-verify, site rebuild, `test_site.py` +
  `test_lab_site.py` rerun, `WHAT_CHANGED.md` + `ai-workflow/README.md` written,
  `UPGRADE_NOTES.md` copied to `tools/lab06-notes/UPGRADE_NOTES.md` (preserved as
  `drc_UPGRADE_NOTES.md`) and removed from the module dir. No commit/push (runner design).
- **Gate 6 (orchestrator, this publish):** independent re-verification (§4), this
  `HOW_IT_WAS_MADE.md`, commit on `main`, `gh repo create Capeur/eda-drc-module-lab6`, push,
  Pages on `main`/`/docs`.

## 4. Verification Evidence (exact commands and recorded counts)

Independently re-run by the orchestrator immediately before publish (all exit 0):

| Check | Command | Result |
|---|---|---|
| Lesson pages | `check_lesson.py docs/{,fr/,zh/}lessons/part-*/index.html` (15 pages) | **0 errors, 0 warnings** (all three languages; CJK anchors resolve; "pattern: 12 markers/measurements recomputed all equal" per page) |
| Golden checker | `python3 examples/violation_markers_check.py` (module dir) | **50 PASS, 0 FAIL, 0 DELTA** |
| JS-vs-Python parity | `python3 examples/violation_markers_check.py --vs-node` | **73 PASS, 0 FAIL, 0 DELTA** (16 collect + 4 per-type probes; integer-coordinate scope, float input rejected by rule 8) |
| Lab model vs checker | `python3 platform/tools/violation-markers/tests/test_model_vs_checker.py` (clone) | **302 PASS, 0 FAIL** (5/5 tampers caught) |
| Lab Playwright | `python3 platform/tools/violation-markers/tests/test_lab_playwright.py` (clone) | **110 PASS, 0 FAIL** (incl. 390×844 mobile, anti-gaming bans, widget checks, EN+FR) |
| Sentence parity | `python3 tools/check_sentences.py` (site) | **48 slides; EN 132 = FR 132 = ZH 132 sentences, clean** |
| Site Playwright | `serve.py docs 8090` + `python3 tools/test_site.py` | **127 checks, 0 failed** (EN 41 · FR 41 · ZH 29 · static 16; Part-1 auto-load, theme sync, ZH checks) |
| Lab site Playwright | `python3 tools/test_lab_site.py` | **218 ok, 0 FAIL** (EN 109 · FR 109) |
| Section parity (post-patch, 2026-12-24) | `python3 tools/check_section_parity.py docs` | **exit 0** — EN/FR/ZH all carry implement, lab, lessons, quiz, transcript (was exit 1 pre-patch: ZH missing implement+quiz) |
| Site Playwright (post-patch re-run) | `serve.py docs 8090` + `python3 tools/test_site.py` | **140 checks, 0 failed** (EN 41 · FR 41 · ZH 41 · static 17; ZH quiz 8/8 right / 0/8 wrong, Track A rendered, parity gate wired in) |
| Zero-TTS proof (post-patch) | sha256 of all 208 `docs/` files vs pre-patch baseline | **only `docs/zh/index.html` modified + `docs/zh/quiz.json` added; 0 `.m4a`/lesson/part-HTML files changed** |
| Viewport/fullscreen audit (v5.11.0 shell plumbing patch, 2026-12-24) | `python3 ~/.vibe/skills/auto-lab/scripts/viewport_audit.py <repo> --out <dir>` | **189 checks, 0 failed, exit 0** (was 180/189 pre-patch: the 9 shell-plumbing failures — allow chain, landscape viewport-lock, pseudo-fs shell relay, ×3 languages — all fixed; part iframe viewport-locked at 308px via the shell path) |
| Site Playwright (post-plumbing re-run) | `serve.py docs 8090` + `python3 tools/test_site.py` | **140 checks, 0 failed** (EN 41 · FR 41 · ZH 41 · static 17; iframe allow-chain assertion passes in all three languages) |
| Lab site Playwright (post-plumbing re-run) | `python3 tools/test_lab_site.py` | **218 ok, 0 FAIL** |
| Zero-TTS proof (plumbing patch) | sha256 of all 209 `docs/` files vs pre-rebuild baseline | **only `docs/{,fr/,zh/}index.html` + `docs/page.css` changed; 0 `.m4a`/lesson/timing files touched** |

Stage-gate record (runner console log `tools/lab06-notes/logs/20261224_runner_console_drc.log` +
per-stage logs `logs/20261224-*.log`): 12/12 gates `[OK]`, 0 `GATE FAILED`, 0 `[WARN]`
(no turn-limit stops; MAX_TURNS=120 never hit). Stage 6 (Nano) re-ran test_site (127/0) and
test_lab_site (218/0) before hand-off.

## 5. Skill Feedback Loop (Step 7)

**Applied 2026-12-24 after the read-only post-mortem, on user approval.** Skills commit:
**`ecb1e087420ac8a76cc49b74197e9dbab31048ea`** (`git -C ~/.vibe/skills rev-parse HEAD`; parent
`474e463…` = the hash this build ran on, recorded in §1). What was folded back:

1. **lesson-animator v5.12.0** — pattern scene: enclosure measurement/marker + marker `rule_id`
   (opt-in via `"enclosure": true` or enclosure entries in the data; strictly additive — data without
   the opt-in implies exactly the v5.11.0 width+space markers). Files: `engine/lesson-engine.js`,
   `scripts/build_lesson.py` (VERSION 5.12.0, `add_pattern_data`, `check_pattern`), `scripts/check_lesson.py`,
   `reference/storyboard.md`, `CHANGELOG.md` (measured before/after: same fixture 3 errors → 0/0,
   claims 4/5 → 5/5, 2 implied → 3 implied/3 shown; enclosure timeline key build-rejected on 5.11.0 →
   builds clean on 5.12.0; visual 2 plain badges/0 arrows → 3 rule_id badges + 4 margin arrows + 8 heads;
   backward compat measured on pattern-demo + this repo's 15 pages + lab3/lab4, all 0/0, 0 files modified).
   This closes the 4 engine Wishes from `tools/lab06-notes/drc_LESSON_PLANS.md`.
2. **auto-lab provenance owner** — new `auto-lab/scripts/write_provenance.py` (assembles the 5-section
   `HOW_IT_WAS_MADE.md` skeleton, auto-filling hashes/versions/audit pointer/stage logs); SKILL.md Gate 5/6
   updated; `tools/run_lab.sh` Stage 6 prompt now instructs it and the Stage 6 gate fails if the doc is
   missing (item 3 of the post-mortem list).
3. **auto-lab SKILL.md standing section "DRC-course (pattern-scene) lab rules"** — claims cap (measured
   `{"markers":3} -> {"markers":2}` on v5.11.0), float-parity closing policy, curriculum-map authoring
   rule, clone-boundary-aware self-contained rebuilds; pre-flight item 4 gained the EN voice-cache
   pre-warm before Stage 5b Part 1; `storyboard.md` claims note updated; `tools/drc-synthesis/CURRICULUM_MAP.md`
   scene-fit note + boolean-pitfall ban row corrected (the two map errors stages flagged).
4. **Trilingual section-parity gate** — new `auto-lab/scripts/check_section_parity.py` + wiring in
   `lab-upgrade/reference/site-template.md` + the SKILL.md Gate 5 list; validated to FAIL on this repo's
   pre-patch `docs/zh/` shell (missing `implement` + `quiz`, exit 1) per the gate-validation rule.
   **ZH Track A/quiz patch applied 2026-12-24 on user go-ahead** (zero TTS): `i18n/zh/EXAMPLES.md` +
   `i18n/zh/quiz.json` translated by the lab-localizer subagent (now `mistral-5-0-flash-fast`; structure
   verified 1:1 vs EN — 15 heading levels identical, 8/8 code fences, 44/44 table lines, quiz ids/answers/
   choice order preserved, rule ids and identifiers untranslated), `build_site.py` gained the `zh` mappings
   for `examples_md`/`quiz_path`, `docs/zh/` rebuilt. Evidence: `check_section_parity.py docs` exit 1 → 0
   (EN/FR/ZH all 5 sections: implement, lab, lessons, quiz, transcript); sha256 diff of all 208 `docs/`
   files vs the pre-patch baseline shows **only `docs/zh/index.html` modified + `docs/zh/quiz.json` added —
   0 media/lesson files touched**; `tools/test_site.py` re-run **140 checks, 0 failed** (EN 41 · FR 41 ·
   ZH 41 · static 17 — ZH now runs the same quiz 8/8-right/0/8-wrong, Track A render and download checks
   as EN/FR) with the parity gate wired in as a static check (vendored `tools/check_section_parity.py`);
   `tools/test_lab_site.py` 218 ok, 0 FAIL; `viewport_audit.py` 180/189 with the 9 failures proven
   **pre-existing and identical on the pre-patch build** (same failure set, same pixel values, via a
   `git worktree` audit at HEAD~: shell-iframe allow-chain, landscape viewport-lock and pseudo-fs shell
   relay — v5.11.0 shell-template plumbing gaps, identical on EN/FR/ZH, untouched by this patch; zero
   overflow/clipping failures anywhere).
5. **lab-localizer model switch** — `~/.vibe/agents/lab-localizer.toml` now `mistral-5-0-flash-fast`
   (low thinking; was `mistral-5-0-nano`) after Nano localization needed 38+ Flash repair edits on this
   lab; documented in SKILL.md Model Routing (the agents dir is unversioned, so the SKILL.md entry is
   the versioned record). Stage 6 stays on `mistral-5-0-nano`.
6. **v5.11.0 shell plumbing root-cause fix (2026-12-24, second skills commit
   `0e67186c861472d04a223079418f7f6ff09894a5`)** — this repo's shell had been scaffolded from the
   pre-v5.11.0 snippet and failed 9/189 `viewport_audit.py` assertions (iframe allow chain, landscape
   viewport-lock, pseudo-fs shell relay — identical on EN/FR/ZH, proven pre-existing via a pre-patch
   `git worktree` audit). Folded back: new canonical `auto-lab/scripts/patch_shell_v5110.py`
   (idempotent, generalized to both shell lineages — tmpl-sizeFrame and inline-script); the
   lessons-only snippet in `lesson-animator/reference/site-integration.md` and the Lessons-only Add
   list in `lab-upgrade/reference/site-template.md` now carry the plumbing by default; the Stage 5
   template site `eda-placement-module-lab7` was patched in its sources (local commit `481f93a`, not
   pushed); `auto-lab/SKILL.md` gained the standing scaffold-default bullet; and `tools/run_lab.sh`
   now runs `viewport_audit.py` as a **hard gate** after the Stage 5b part loop (full-part runs) and
   at Stage 6, with prompt instructions in Stages 5/5b/6 (`bash -n` + `check_runner_prompts.py`
   exit 0). This repo was patched with the script + rebuilt (zero TTS, sha256-proven) and now passes
   189/189. `lesson-animator/CHANGELOG.md` tooling note added (engine VERSION stays 5.12.0).

Verification before the skills commit: ast.parse (4 py files), `node --check` (engine),
`check_skill_descriptions.py` exit 0, `bash -n` + `check_runner_prompts.py` exit 0 on `tools/run_lab.sh`,
end-to-end fixture rebuild 0 errors / 0 warnings. Second commit (item 6): patch script tested on
scratch copies of both lineages (exit 0, ast.parse OK, idempotent re-run), `check_skill_descriptions.py`
exit 0, runner dry-run verified (audit note only on the last part, variables expand).

---

## 6. Interactive Lab UX v2 upgrade (2026-12-27, zero TTS — orchestrator session)

The browser lab was redesigned to **UX v2** and the pattern was codified as the new Stage 4 standard
("Interactive Lab UX v2" standing rule in `~/.vibe/skills/auto-lab/SKILL.md`). The teacher clone
(`eda-learning-lab06-drc`) stayed read-only throughout: the lab source of truth is vendored at
**`lab-src/`** in this repo (5 files), `build_site.py` prefers it over the clone's tool directory, and
`tools/test_site.py`'s static strings-module equality check now points at `lab-src/`.

**What changed (lab)**: direct canvas manipulation (click/tap select, pointer-drag move with integer grid
snap, 8 edge/corner resize handles with adaptive hit radius, Arrow/Shift+Arrow keyboard nudging) replaces
the 13 SELECT/MOVE/RESIZE buttons; a clickable 5-step difficulty bar (1 Warm-up → 5 Sign-off) + Sandbox
toggle replaces the 9-item dropdown + Start/Check/Next ceremony — clicking a step loads its starting chip,
pressing Collect runs the pipeline AND evaluates the active challenge; Collect/Reset/Hint are the only
visible actions (presets dropdown + Study reveal inside Sandbox only); one short goal line per challenge.
The 5 challenges align to the lesson parts (warm-up = part 1's one-run-one-list; guided/multi-rule = part
4's records; edge-case = the equal-limit example's strict `<`; sign-off = the whole-list reading). Model
additions: `moveShapeTo`/`resizeShapeTo` (absolute drag edits through the same `learnerEdit` gate),
`seenRules` (union of rule ids across collects — proves the edge-case boundary was crossed), `atLimit`
(data-driven exact-equal-limit check). Anti-gaming invariants preserved and re-asserted: 0/5 on load /
step click / Reset / Sandbox / preset / Study reveal; edit-after-collect cancels the run and downgrades a
shown PASS to idle; no GOLDENS import; pure checks; N+1/N-1 label scan updated to the v2 set + new
no-GOLDENS-import static scan. FR/ZH localization via the lab-localizer subagent (mistral-5-0-flash-fast),
same-shape checked, en/fr blocks byte-identical across the three strings modules; landing-page
`lab_items`/`lab_outro` updated in EN/FR/ZH.

**Bugs found and fixed during the upgrade**: (a) dark-mode `.panel-head` kept the shared stylesheet's light
`rgba(255,255,255,.55)` background — measured **1.23:1** white-on-light-gray (found by visual inspection of
the dark screenshot); fixed in `build_site.py` LAB_THEME → **12.7:1**; (b) `[hidden]` lost to
`.btn{display:inline-flex}` — added `[hidden]{display:none!important}`; (c) the canonical 7-column marker
table overflowed its panel by 46px — grid rebalanced + cell padding tightened (fits exactly now);
(d) one flaky FR mobile drag — test now scrolls the canvas into view before computing points (language
text lengths shift scroll positions).

**Verification evidence (final build, all exit 0)**:

| Check | Command | Result |
|---|---|---|
| Lab Playwright (UX v2 suite) | `serve.py docs 8090` + `python3 tools/test_lab_site.py --lang all` | **333 ok, 0 FAIL** (111 × EN/FR/ZH: drag/handle/keyboard positives, negatives, anti-gaming, edit-cancel + status downgrade, check purity, widgets, ban scans, no-GOLDENS-import scan, WCAG contrast both themes, 390×844 touch) |
| Contrast gate validation | simulated pre-fix `.panel-head` pattern vs fixed build | **1.23:1 (fails) vs 12.7:1 (passes)** — gate observed failing on the known-bad pattern first |
| Site Playwright | `python3 tools/test_site.py` | **140 checks, 0 failed** (EN 41 · FR 41 · ZH 41 · static 17; step-bar check + lab-src static check updated) |
| Section parity | `python3 tools/check_section_parity.py docs` | **exit 0** |
| Viewport audit | `python3 ~/.vibe/skills/auto-lab/scripts/viewport_audit.py <repo> --out <dir>` | **189 checks, 0 failed** (390×844 + 844×390 + 1280×800, light+dark, EN/FR/ZH; lab surfaces 0 h-overflow everywhere) |
| Strings shape | `node tools/strings_shape.mjs i18n/{fr,zh}/violation-markers-strings.js …` | **exit 0 both** (en==fr, en==zh; DEFAULT_LANG fr/zh) |
| Zero-TTS proof | sha256 of all 144 `docs/{,fr/,zh/}lessons/` files + all 15 media files vs pre-upgrade baseline, after every rebuild | **byte-identical** (0 `.m4a`/timing/lesson-HTML files changed) |
| Visual inspection | Playwright screenshots desktop 1280×800 light+dark, mobile 390×844 light, EN/FR/ZH | minimal chrome confirmed, handles visible, full 7-column table fits, dark panel-heads readable, FR/ZH fully localized |

**Skill feedback loop (Step 7) — skills commit `ee97caf23fe9d26a794ba589176ab6d75a84a590`**
(`git -C ~/.vibe/skills rev-parse HEAD`): new standing section **"Interactive Lab UX v2"** in
`auto-lab/SKILL.md` (8 binding rules: direct manipulation first, ≤5 video-aligned challenges, clickable
step bar, minimal chrome, re-asserted anti-gaming invariants, the verification set incl. both-theme
state-driven WCAG contrast probes validated to fail first, zero-TTS sha256 proof, vendored lab-src
pattern); pointer added to standing UI requirements item 1 and Gate 2; `lab-upgrade/SKILL.md` Stage 4
updated; `lesson-animator/CHANGELOG.md` tooling note (engine VERSION stays 5.12.0). Pre-flight:
`check_skill_descriptions.py` exit 0, `check_runner_prompts.py` exit 0.

## 7. "Dark Silicon CAD" design system + lesson-animator v5.13.0 + headline safe-zone gate (2026-12-27, zero TTS)

Unified the visual language of the animated lessons and the interactive lab under one shared **"Dark
Silicon CAD"** design system, upgraded lesson-animator to **v5.13.0**, and fixed the headline-vs-figure
overlap permanently with an automated gate. Teacher clone and all other repos stayed read-only; **zero
TTS** (no `.m4a` / timing / subs file was regenerated).

**Shared design tokens** (`--ds-*` on `:root` + `html[data-theme="dark"]`, identical values in
`lesson-animator/engine/lesson.css` and `lab-src/violation-markers.css`): deep silicon-slate board
(`--ds-board` `#0d1117` dark / `#f6f8fb` drafting-paper light), 1-unit grid (`--ds-grid`) + coordinate
ticks + chip border (`--ds-grid-strong`), **cyan M1** (`--ds-m1`), **diagonally hatched coral M2**
(`--ds-m2`, SVG `#pt-hatch-m2` in lessons / CanvasPattern in the lab), **amber-gold VIA with crosshair**
(`--ds-via`, `#pt-cross-via`), **crimson-red violation pills** (`--ds-violation`: W.M1, S.M1, E.VIA_M2).
The lesson engine re-skins the pattern scene automatically on rebuild (CSS `fill`/`stroke` override the JS
hex attributes); the lab reads the tokens via `getComputedStyle` for its own canvas renderer
(`drawChipBoard`, replacing the read-only shared core's hardcoded palette) and adds a compact top HUD +
5 level pills with checkmarks, single-line goal bar + Collect `[Space]`/Reset/Hint, floating dimension
pills above small shapes, a 250 ms CSS scanline on Collect, on-chip violation badges linked by hover to
the Marker list, a bottom Rule Deck cheat sheet, and the raw Run/metrics output tucked into a collapsed
`<details>` inside Sandbox only.

**Headline safe-zone (the "Our chip: five shapes, eight rules" overlap, fixed permanently).** Headline /
subtitle overlays are HTML and never move with the SVG camera, so a zoomed camera pushed the chip border
into the title band. v5.13.0 adds a scene `clampCamera(cam, headRect)` hook: the core measures each
visible headline's layout rect every frame, **auto-fits** any that would exceed 20 % of the stage height
(transform `scale()` toward the top-left anchor, so long FR/ZH titles shrink instead of overlapping), and
the pattern scene's `safeCam` nudges the viewBox until no figure (chip border + shape bodies) intersects
the title rect — horizontal borders/shapes cleared vertically, the chip's full-height left/right borders
cleared horizontally. When no title is on screen the clamp is a no-op (figures never shoved into bottom
widgets). `.cam-zoomed` auto-compacts titles. **No storyboard change was required.**

**Overlap gate (`check_lesson.py` §3b).** `window.__lesson.boxes()` now tags each text overlay with its
`type` and measures the whole headline container (incl. `.sub`); the pattern scene emits the chip frame as
four thin `kind:"figure"` border strips + shapes as `kind:"node"`. §3b warns on any headline/subtitle vs
figure/node overlap beyond a 2 % tolerance, sampled across every keyframe. **Gate validated to FAIL on the
pre-fix build first** (clamp disabled → part-1 EN 7 warnings, FR 8, incl. the named overlap), then **0
warnings on all 15 lessons** post-fix.

**Motion polish (v5.13.0):** spring camera easing (`easeSpring`, mild easeOutBack, bounds-clamped),
3D-lift/focus dim (highlighted shapes lift + cast shadow, unfocused layers dim), kinetic micro-animations
(dimension arrows draw in via `stroke-dashoffset`, violation pills spring-pop on reveal) — all GPU-only and
`prefers-reduced-motion` safe.

**Verification evidence (final build, all exit 0):**

| Check | Command | Result |
|---|---|---|
| Lesson checker (15 = 5 parts × EN/FR/ZH) | `check_lesson.py docs/{,fr/,zh/}lessons/part-N/index.html` | **0 errors, 0 warnings ×15** (incl. §3b safe-zone gate) |
| Overlap-gate validation | pre-fix build (clamp disabled) vs fixed | **7–8 warnings (fails) vs 0 (passes)** — observed failing first |
| Site Playwright | `serve.py docs 8090` + `python3 tools/test_site.py` | **140 checks, 0 failed** |
| Lab Playwright | `python3 tools/test_lab_site.py --lang all` | **333 ok, 0 FAIL** (111 × EN/FR/ZH; WCAG ≥ 4.5:1 both themes, mobile touch) |
| Section parity | `python3 tools/check_section_parity.py docs` | **exit 0** |
| Viewport audit | `viewport_audit.py <repo> --out <dir>` | **189 checks, 0 failed** (390×844 + 844×390 + 1280×800, light+dark, EN/FR/ZH) |
| Zero-TTS proof | sha256 of all 83 `.m4a`/`timing-*`/`subs-*` files vs pre-upgrade baseline | **byte-identical** (0 changed) |
| Visual inspection | Playwright screenshots: lesson frames (light+dark, the fixed "Our chip" frame), lab desktop light+dark + mobile 390×844 | Dark Silicon palette confirmed both surfaces; headline clear of chip; lab HUD/pills/scanline/rule-deck render correctly |

**Skill feedback loop (Step 7) — skills commit `acfd91ecaa8af2282180250619f9e87aa3a04daa`**
(`git -C ~/.vibe/skills rev-parse HEAD`): lesson-animator **v5.13.0** (`VERSION` in
`scripts/build_lesson.py`) — engine `lesson-engine.js` (Dark Silicon re-skin, `clampCamera`/`safeCam`,
`easeSpring`, 3D-lift, kinetic `mline`/spring-pop, `boxes()` figure strips + overlay types), `lesson.css`
(`--ds-*` tokens + safe-zone + kinetic blocks), `scripts/check_lesson.py` (§3b gate),
`CHANGELOG.md` + `reference/storyboard.md` (v5.13.0 docs); `auto-lab/SKILL.md` new standing rule **5**
("Dark Silicon CAD" shared design system + headline safe-zone, binding on pattern-scene/DRC labs).
Pre-flight: `check_skill_descriptions.py` exit 0.

## 8. lesson-animator v5.13.1 — playback-regression fixes (2026-12-27, zero TTS — orchestrator session)

Two regressions reported on the v5.13.0 build, both fixed in `~/.vibe/skills/lesson-animator/`
(skills commit **`2b4a8544cc7f9d0d2690d2de038a7e6a1597e52b`**, `VERSION = "5.13.1"`) and verified
on this repo with **zero TTS** (all 83 `.m4a`/`timing-*`/`subs-*` files sha256-identical to the
pre-rebuild baseline `/tmp/drc_v5131_baseline.sha256`; no other repo touched).

**1. Smooth, natural camera zoom** (`engine/lesson-engine.js`):
- Root causes measured on the v5.13.0 build: (a) `easeSpring` = easeOutBack drove the camera
  **6.7 viewBox units past its target** (w 750.2 → 743.5) and bounced back (+1.2/+2.3/+2.2/+1.0
  per frame); (b) the render-time safe-zone clamp was applied instantly, so the camera **snapped
  78.4 units in ONE frame** at headline window edges (part-1 t=28.45/30.62; part-4 worst **87.0**).
- Fix: `cx.easeCam` = smootherstep (zero velocity+acceleration at both ends, strictly monotonic —
  after: w never leaves [750.2, 960], **0 direction reversals**); the clamp offset now **glides
  exponentially** during continuous playback (attack τ=0.10 s / release τ=0.30 s; worst per-frame
  delta at headline boundaries **78.4 → 12.0 units**, decaying smoothly over ~0.3–0.5 s), with a
  **safety override** that instantly snaps any component under-clearing a fully-shown
  (opacity > 0.9 — the exact `boxes()` population) headline, so §3b stays 0/0; seeks, scrub drags
  and API renders snap instantly (pure function of `t` — checker/MP4 unaffected); dt backstop
  snaps after tab-switches. Residual documented honestly: mid-zoom figure-into-visible-headline
  clearance emergencies still snap (55.3 vs 85.6 units before) — the alternative is a visible
  overlap, which §3b forbids.

**2. Audio repetition stutter on seek/scrub** (`engine/lesson-engine.js`):
- Root cause measured: the scrub `input` handler called `seek()` per drag event — **6
  `currentTime` sets, all 6 while playing** on one drag (every set flushes the audio pipeline),
  and a single track click set it **2× to the same value** (input + change — the second seek
  aborts the first mid-flight = the double-playback).
- Fix: `pointerdown` pauses (remembering was-playing), `input` moves **visuals only**, one
  guarded commit (`pointerup`/`change`/`blur`/`pointercancel`) performs **ONE** clean seek while
  paused and resumes only if it was playing; monotonic `seekToken` invalidates stale
  `loadedmetadata`/`armResume`/reaction-promise callbacks; the rAF `loop()` returns early while
  `au.seeking`; `playReaction()` pauses the main audio first and `play()`→`dismissAsk()`→
  `stopReaction()` unloads the reaction element first — one audio element ever plays at a time.
  After: drag **1 set, 0 while playing**, events exactly `pause → seeking → play → seeked →
  playing`; click **1 set**; max concurrent audio **1**.

**3. New gate + verification:** `check_lesson.py` **§6** instrumented real-mouse seek/scrub
regression gate (drag/click/paused-click/3 programmatic seeks; asserts zero sets-while-playing,
≤1 commit per gesture, ≤1 play/playing trigger per seek, never 2 concurrent audio elements,
resume-only-if-was-playing) — **validated to FAIL on the v5.13.0 build first** (6 errors on
part-1 EN) per the gate-validation rule. Final suite on the rebuilt site (all exit 0):

| Gate | Result |
|---|---|
| `check_lesson.py` 15 pages (5 parts × EN/FR/ZH) | **0 errors, 0 warnings** (incl. §3b safe-zone 0/0 and §6 on every page; perf p95 ≤ 2.2 ms @ 6× CPU, budget 8 ms) |
| `tools/test_site.py --base http://127.0.0.1:8090` | **140 checks, 0 failed** |
| `tools/test_lab_site.py --base http://127.0.0.1:8090` | **333 ok, 0 FAIL** |
| `check_section_parity.py docs` | **exit 0** (5/5 sections EN=FR=ZH) |
| `viewport_audit.py . --out /tmp/drc-viewport-audit-v5131 --port 8917` | **189 checks, 0 failed** |
| Zero-TTS proof | sha256 **83/83 byte-identical** (0 `.m4a`/timing files changed) |
| Visual inspection | Playwright screenshots desktop 1280×800 + mobile 390×844, light+dark: lesson frames (headline safe-zone clean at t=16.9/4.95/29.5, mid-zoom no overlap) + Dark Silicon lab (HUD/pills/dimension pills/rule deck) — all correct |

**Skill feedback loop (Step 7):** folded into `~/.vibe/skills/` commit
**`2b4a8544cc7f9d0d2690d2de038a7e6a1597e52b`** (engine + §6 gate + docs; skills HEAD at publish
time: **`098b7ae5167c2387fa071208a28afce6e60d7b1f`**, which adds the auto-lab SKILL.md v5.13.1
currency note) — engine `lesson-engine.js` (easeCam, gliding
clamp + safety override, snap-on-seek, scrub pause/visuals-only/commit, seekToken, au.seeking
guard, single-audio), `scripts/check_lesson.py` (§6 gate), `scripts/build_lesson.py` (VERSION
5.13.1), `CHANGELOG.md` (measured before/after entry), `reference/storyboard.md` + `SKILL.md`
(v5.13.1 docs). Pre-flight: `check_skill_descriptions.py` exit 0 (862 chars).

## 9. lesson-animator v5.13.2 — horizontal camera slide fix (2026-12-27, zero TTS — orchestrator session)

The v5.13.1 build slid the centered chip **flush-left** on the "The whole deck in one pass" zoom
(part-1, camera key `chip` at t=4.232) and drifted back right when the headline left. Fixed in
`~/.vibe/skills/lesson-animator/` (skills commit **`ca759230ba164ef57a69e3fbd5e4308f92b1242e`**,
`VERSION = "5.13.2"`) and verified here with **zero TTS** (83/83 `.m4a`/`timing-*`/`subs-*` files
sha256-identical to the baseline; no other repo touched).

**Diagnosis (measured, 1043 samples @ 0.1 s on the v5.13.1 build):** chip screen centerX
**0.5000 → 0.4148 → 0.3955** during the zoom (viewBox vx 0 → **183.3** vs the natural target
104.9 = **+78.4 horizontal nudge**), **0.3955 → 0.5000** at the headline gap (t≈28.4), back to
0.3955 at the next headline; 773/1043 samples rested de-centered at 0.396 (left margin 0.024 vs
right 0.233). Root cause: after the vertical safe-zone push the chip's left border strip top edge
lands *exactly* on the headline band edge, and the old `hits()` counted boundary contact as a hit →
the `dir:"h"` horizontal dodge fired for a **zero-area touch** on every headline-visible frame.

**Fixes (engine `lesson-engine.js`):**
1. `cx.mixCam` — cameras interpolate in **(cx, cy, scale) with a fixed 16:9 viewBox** (all scene
   camera tracks; closures because scenes mount before `cx.mixCam` is assigned). With both
   endpoints centering the chip, the chip's screen centerX is exactly 0.5 at every frame.
2. `safeCam` is **vertical/scale-only** — the `dir:"h"` dodge is removed and `hits()` is strict
   positive-area overlap (boundary touch ≠ hit), so the vertical push alone clears the vertical
   borders; a bounded top-anchored center-x-locked zoom fallback covers the vy=0 case (never
   triggered on this data).
3. The render-time offset is computed from the segment **destination** camera (`cx.seg`), so the
   ease runs straight to an already-safe target — zero mid-flight snap, zero release drift; the
   v5.13.1 glide + safety override still guard playback frames (§3b stays 0/0).
4. Contained-shape labels (M1 shape A holding VIA V) move to the **top-left inside corner** — the
   A/V label overlap is gone.
5. New exposes `cam`/`camNatural`/`chipProbe` feed the new gate.

**New gate — `check_lesson.py` §7 (chip centerX):** samples the chip's screen centerX every 0.1 s
via `chipProbe` (final vs pre-clamp natural camera) and asserts (A) no horizontal clamp shift > 2%
of stage width, (B) no direction reversal inside any camera transition, (C) holds horizontally
static (≤ 2% range), (D) margin sum vs natural ≤ 6% at rest; right-side-widget beats exempt from
A/D; legacy engines run B/C from the chip border figure strips. **Validated to FAIL on v5.13.1
first**: legacy mode 3 errors (part-1 + part-4 hold ranges 0.104); full mode via a `chipProbe` shim
on the git-archived v5.13.1 docs — **9 errors** (A: 11.5%/10.4% shifts over 785/643 samples; C:
0.104 hold ranges; D: 0.209/0.192 margin-sum shifts).

**After (same 1043-sample probe on the rebuilt v5.13.2 build):** chip centerX **0.5000 at ALL 1043
samples**; vx eases 0 → 6.6 → 69.9 → **104.9** (natural target exactly, no nudge); only vy moves
(61 ↔ 104 — the intended vertical safe-zone push/release). Before/after screenshots of the same
frames (git-archived v5.13.1 docs vs rebuilt docs, desktop 1280×800 + mobile 390×844, dark):
mid-zoom t=5.0 and rest t=16.9 — before: chip flush-left with A/V labels overlapping; after: chip
centered with symmetric margins, A label at A's top-left inside corner, V at its center, headline
clear of the chip border.

**Verification (all exit 0, final build):**

| Gate | Result |
|---|---|
| `check_lesson.py` 15 pages (5 parts × EN/FR/ZH) | **0 errors, 0 warnings** — incl. §3b safe-zone 0/0, §6 audio, §7 chip-center (full mode) on every page; perf p95 ≤ 3.2 ms @ 6× CPU (budget 8 ms) |
| `tools/test_site.py --base http://127.0.0.1:8090` | **140 checks, 0 failed** |
| `tools/test_lab_site.py --base http://127.0.0.1:8090` | **333 ok, 0 FAIL** |
| `check_section_parity.py docs` | **exit 0** (5/5 sections EN=FR=ZH) |
| `viewport_audit.py . --out /tmp/drc-viewport-audit-v5132 --port 8917` | **189 checks, 0 failed** |
| Zero-TTS proof | sha256 **83/83 byte-identical** (0 `.m4a`/timing files changed) |
| Visual inspection | before/after screenshots (above) + mobile frames — chip centered, labels separated, no overlap |

**Skill feedback loop (Step 7):** skills commit **`ca759230ba164ef57a69e3fbd5e4308f92b1242e`** —
engine `lesson-engine.js` (mixCam, vertical-only safeCam, destination pre-clamp, chipProbe exposes,
label fix), `scripts/check_lesson.py` (§7 gate), `scripts/build_lesson.py` (VERSION 5.13.2),
`CHANGELOG.md` (measured entry), `reference/storyboard.md` + `SKILL.md` (v5.13.2 docs).
Pre-flight: `check_skill_descriptions.py` exit 0.
