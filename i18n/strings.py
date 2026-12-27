"""Visible text of the landing page, per language. Keys are used as {{key}} in site_src/index.html.tmpl.

EN is authored here. FR and ZH live in i18n/fr/page_strings.py and i18n/zh/page_strings.py (same keys,
same shapes — the mechanical translations), loaded below. LANGS maps "en"/"fr"/"zh" to their dict.
"""
from __future__ import annotations

import importlib.util
from pathlib import Path

HERE = Path(__file__).resolve().parent
COURSE_URL = "https://github.com/yongfu-li/eda-learning"

EN = {
    "lang": "en",
    "title": "Lab 06 — DRC violations · DRC for EDA",
    "description": "Lab 06 of the DRC for EDA course: one signoff run collects the whole rule deck into a single marker list, told in five short animated lessons, with an interactive browser lab, a Python checker and a quiz.",
    "crumb": "DRC for EDA · <strong>Lab 06</strong>",
    "toc_label": "On this page",
    "langs_aria": "Language",
    "nav_lessons": "Lessons",
    "nav_lab": "Interactive lab",
    "nav_implement": "Implement",
    "nav_quiz": "Quiz",
    "nav_transcript": "Transcript",
    "theme_dark": "Dark",
    "theme_light": "Light",
    "theme_label": "Switch the light / dark theme",
    "theme_toggle_title": "Light / dark theme (remembered; also applies to the lessons and the lab)",
    "eyebrow": "Lab 06 · Violation markers",
    "h1": "DRC violations",
    "lead": "A real signoff run executes the whole rule deck in one pass and reports every violation in a single list. This lab builds that list: width records first, then space, then enclosure, each carrying the rule id of the deck rule that produced it — and the deck's boolean hits stay out. Five short lessons tell the story, then the browser lab lets you run the collect yourself.",
    "lessons_h2": "Animated lessons",
    "lessons_intro": "Five short lessons, drawn live in the browser and told by a voice. The next one starts by itself; pause and guess when a question appears. The voice follows the language of this page, and the subtitles menu under each lesson also offers the other languages.",
    "lessons_title": "Animated lesson",
    "part_titles": ["One run, one list", "The collect pipeline", "The rule id", "One list, three records", "The boolean trap, and next"],
    "lab_h2": "Interactive lab",
    "lab_img_alt": "The DRC violations browser lab: the tiny chip with its five shapes, the marker table with its rule id column and the count badge",
    "lab_intro": "Run it and play with it, right in the browser:",
    "lab_items": [
        "Pick a step on the difficulty bar (1 Warm-up → 5 Sign-off): its starting chip loads immediately.",
        "Click a shape to select it, drag to move it, drag a square handle to resize it — or nudge with the Arrow keys (Shift+Arrow resizes).",
        "Press Collect: the pipeline runs and the active challenge is checked at once — the marker table fills and the count badge updates.",
        "Stuck? Hint shows one line. Sandbox mode unlocks the presets dropdown and the Study reveal for free play.",
    ],
    "lab_outro": "Five progressive challenges check what you built, not the button you pressed. Nothing passes on load, on Reset, from a Sandbox preset or from the Study reveal, and an edit after a run cancels that run.",
    "lab_btn": "Open the lab",
    "impl_h2": "Implement (Track A)",
    "impl_intro": f'Write <code>collect_violations</code> yourself, from the written rules, and check it against the goldens. The commands below run inside the <a href="{COURSE_URL}">course repository</a>, from <code>courses/learn_drc/module02-03-violation-markers/</code>.',
    "files": [
        ("examples/tiny_drc.json", "The five shapes, three layers and the eight-rule deck (canonical)"),
        ("examples/violation_markers_check.py", "Golden self-check; --impl checks your code, --vs-node compares with JavaScript, --json emits the lesson data"),
        ("examples/ex_boolean_excluded.json", "Boolean hit present, zero geometry violations: collect reports 0"),
        ("examples/ex_collect_order.json", "The deck lists the space rule first: the list still starts with width"),
        ("examples/ex_equal_limit.json", "All three types exactly at limit: 0 violations (equality passes)"),
        ("examples/ex_enclosure_detail.json", "Any-pass-wins, first-failing-outer detail, null detail"),
        ("examples/ex_touching.json", "x-touching violates (gap 0); y-touching forms no pair"),
    ],
    "quiz_h2": "Quiz",
    "quiz_intro": "{n} quick questions on this lab. Pick an answer for each, then check.",
    "quiz_check": "Check my answers",
    "quiz_reset": "Reset",
    "quiz_pass": "passed",
    "quiz_fail": "try again",
    "quiz_true": "True",
    "quiz_false": "False",
    "transcript_summary": "Full narration transcript",
    "footer": f'Lab 06 of the DRC for EDA course, from the <a href="{COURSE_URL}">EDA Algorithms Platform</a> (CC BY 4.0). Review build, not yet merged into the course repository.',
    # lab page header (the lab itself is translated with i18n/<lang>/lab_strings.py and i18n/<lang>/violation-markers-strings.js)
    "lab_brand": "DRC for EDA · Lab 06",
    "lab_nav_home": "Lab 06 home",
    "lab_nav_lessons": "Animated lessons",
    "lab_footer": f'Lab 06 · DRC violations — part of the <a href="{COURSE_URL}">EDA Algorithms Platform</a> DRC course (CC BY 4.0).',
}


def _load(path: Path, name: str) -> dict:
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


_FR = _load(HERE / "fr" / "page_strings.py", "fr_page_strings").FR
_ZH = _load(HERE / "zh" / "page_strings.py", "zh_page_strings").ZH

# Same-shape guard: every language dict carries exactly the EN keys, with the same value kinds.
def _shape_check(ref: dict, other: dict, lang: str) -> None:
    missing = [k for k in ref if k not in other]
    extra = [k for k in other if k not in ref]
    wrong = [k for k in ref if k in other and type(ref[k]) is not type(other[k])]
    wrong += [k for k in ref if isinstance(ref[k], list) and k in other and isinstance(other[k], list)
              and len(ref[k]) != len(other[k])]
    if missing or extra or wrong:
        raise SystemExit(f"i18n/{lang}/page_strings.py does not match the EN keys: "
                         f"missing={missing} extra={extra} wrong={wrong}")


_shape_check(EN, _FR, "fr")
_shape_check(EN, _ZH, "zh")

LANGS = {"en": EN, "fr": _FR, "zh": _ZH}
