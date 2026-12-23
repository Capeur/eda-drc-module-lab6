# How this lab was built with AI

Lab 06 (DRC violation markers, `learn_drc` course) was upgraded stage by stage with Mistral Vibe,
using the `lab-upgrade` skill, and the lessons are made with the `lesson-animator` skill. Every change
was reviewed and run by the student; nothing was pushed to the teacher's repository.

- The stage-by-stage record (`UPGRADE_NOTES.md`: decisions, numbers, commands) lives in the shared
  workspace notes dir `../../tools/lab06-notes/UPGRADE_NOTES.md` (outside this repo, next to
  `LESSON_PLANS.md` and `stage3_facts.py`).
- What the site is: **lessons only** (no slide video): five animated `pattern`-scene lessons,
  EN / FR / ZH voices with EN / FR / ZH subtitles, the self-contained 9-challenge browser lab
  (pipeline stepper, record inspector, live type tally), Track A (the golden checker and the example
  files), an 8-item quiz, the full trilingual transcript. See `../README.md`.

Stage 6 (hand-off, 2026-12-24) completed this page. What was built: a **lessons-only trilingual
site** — five animated lessons (EN `en-US-AndrewMultilingualNeural`, FR `fr-FR-RemyMultilingualNeural`,
ZH `zh-CN-YunxiNeural`, all at -4% rate; each language carries the other two as subtitles), the
9-challenge browser lab, Track A, an 8-item quiz, the full EN/FR/ZH transcript — plus this record
and `../WHAT_CHANGED.md`.

Timeline:

- Stages 1–4 (audit, content and goldens, script, browser lab) done 2026-12-24 in the teacher clone
  `eda-learning-lab06-drc`, recorded in `UPGRADE_NOTES.md` (sections 1–31); clone left uncommitted
  on `main` for the student's review.
- Stage 5 (trilingual lessons-only site) done 2026-12-24: site created from the newest lessons-only
  template, EN/FR/ZH sentence-matched transcripts (132 sentences per language), build-time
  strings-module swap for the lab (zero clone edits).
- Stage 5b (lessons) done 2026-12-24: one storyboard per part, `pattern` scene engine 5.11.0,
  voices built per language before the final build so each page carries the other two languages as
  subtitles; `check_lesson.py` 0 errors / 0 warnings on all 15 pages.
- Stage 6 (2026-12-24): site rebuilt, both test suites green — `tools/test_site.py` 127 checks
  0 failed (EN 41, FR 41, ZH 29, static 16), `tools/test_lab_site.py` 218 ok 0 FAIL (EN 109,
  FR 109) — this hand-off, `WHAT_CHANGED.md` with the findings for the teacher.

The problems met (shared action-bar N+1 leak in `interactive-drc-lab.js`, gameable upstream
challenges, the `{"markers": 3}` claim that the engine rejects, scene limits with no enclosure
overlay and no scene-level `rule_id`, the JS-vs-Python float truncation class, machine-translated
ZH pending a native reader) and their fixes are in `../WHAT_CHANGED.md`.
