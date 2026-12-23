# eda-drc-module-lab6

Trilingual (EN / FR / 中文) lessons-only GitHub Pages site for **Lab 06 — DRC violations**
(`learn_drc/module02-03-violation-markers`) of the
[eda-learning](https://github.com/yongfu-li/eda-learning) course.

One signoff DRC run executes the whole rule deck and collects every violation into a single marker
list — width records first, then space, then enclosure, each carrying its `rule_id`; the deck's
boolean hits stay out. Five short animated lessons (lesson-animator, built in Stage 5b) tell the
story next to a self-contained interactive browser lab (nine challenges, pipeline stepper, record
inspector, live type tally).

## Layout

| Path | What |
|---|---|
| `build_site.py` | builds `docs/` (EN), `docs/fr/`, `docs/zh/` from the teacher clone + `i18n/` |
| `i18n/strings.py` | page text: EN authored here, FR/ZH in `i18n/{fr,zh}/page_strings.py` |
| `i18n/fr/`, `i18n/zh/` | FR/ZH transcripts, lab strings copies, lab page chrome, page strings |
| `site_src/` | page template, CSS (light/dark tokens), quiz renderer, self-hosted fonts |
| `tools/check_sentences.py` | EN = FR = ZH sentence count per slide (runs first in the build) |
| `tools/test_site.py` | Playwright test of the built site, all three languages |
| `tools/test_lab_site.py` | Playwright test of the built lab, EN and FR |
| `tools/capture_lab.py` | lab screenshots for the landing page |

## Build and test

```bash
~/eda-venv/bin/python build_site.py --repo ../eda-learning-lab06-drc
python3 /home/capeur/.vibe/skills/lesson-animator/scripts/serve.py docs 8090   # another shell
~/eda-venv/bin/python tools/test_site.py
~/eda-venv/bin/python tools/test_lab_site.py
```

Serve `docs/` with lesson-animator's `serve.py`, not `python3 -m http.server`: only `serve.py`
answers Range requests, so lesson audio can seek. The lesson player section appears on each page
only once `docs/<lang>/lessons/index.html` exists (Stage 5b); the built lessons survive rebuilds.

Publish: commit on `main`, push, then GitHub Pages on `main` / `/docs`.
