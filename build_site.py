#!/usr/bin/env python3
"""Build the trilingual (English / French / Chinese) Lab 06 GitHub Pages site (DRC violations) into docs/.

    docs/            English page + English lab
    docs/fr/         French page + French lab
    docs/zh/         Chinese page + Chinese lab (language switch on every page: EN | FR | 中文)

This is a lessons-only site: there is no slide video, no video parts, no subtitles file, no slide deck. The media are
the animated lessons of the lesson-animator (docs/lessons/, docs/fr/lessons/, docs/zh/lessons/, one player with all
five parts), built by that skill, not here. They survive a rebuild, and the page shows the player (an iframe) only
when docs/<lang>/lessons/index.html exists, so the site builds before the first lesson is made.

Sources
    English: your eda-learning clone (with the Lab 06 upgrade applied)
        courses/learn_drc/module02-03-violation-markers/   transcript, EXAMPLES.md, quiz.json, examples/
        platform/tools/violation-markers/                  interactive browser lab (tests/ is not copied)
    Lab source of truth: lab-src/ in THIS repo (vendored from platform/tools/violation-markers/ and upgraded
    to the Interactive Lab UX v2 — direct canvas manipulation + 5-step challenge bar). When lab-src/ exists
    it wins over the clone's tool directory; the clone stays read-only and still provides the shared assets
    (platform/assets/) and the English transcript/EXAMPLES/quiz.
    French: this repo
        i18n/fr/module02-03-violation-markers/transcript.md  French narration (same sentences as the English one)
        i18n/fr/EXAMPLES.md, quiz.json                       Track A guide and quiz
        i18n/fr/violation-markers-strings.js                 French copy of the lab's strings module (same shape,
                                                             DEFAULT_LANG="fr", checked at build time)
        i18n/fr/lab_strings.py                               French text for the lab page chrome
        i18n/fr/page_strings.py                              French page text (FR dict)
    Chinese: this repo
        i18n/zh/module02-03-violation-markers/transcript.md  Chinese narration (subtitles only, to be checked by a
                                                             native reader; same sentences as the English one)
        i18n/zh/violation-markers-strings.js                 Chinese copy of the lab's strings module (STRINGS.zh
                                                             added, same shape, DEFAULT_LANG="zh", checked)
        i18n/zh/lab_strings.py                               Chinese text for the lab page chrome
        i18n/zh/page_strings.py                              Chinese page text (ZH dict)
    Both: i18n/strings.py (assembles LANGS), site_src/img/lab-<lang>.png (the lab screenshot, tools/capture_lab.py)

The ZH page carries the hero, the lessons player, the lab, the ZH transcript, the Track A guide
(i18n/zh/EXAMPLES.md) and the quiz (i18n/zh/quiz.json) — full EN/FR/ZH section parity, enforced by
tools/test_site.py via check_section_parity.py.

The EN, FR and ZH transcripts must have the same number of sentences in every slide: tools/check_sentences.py runs
first and stops the build when they differ.

Usage (from this repo's root):
    python3 build_site.py --repo ../eda-learning-lab06-drc

Needs: python3, node (to check the FR/ZH strings modules), and `pip install markdown pillow`.
"""
from __future__ import annotations

import argparse
import html
import importlib.util
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / "site_src"
FR_ROOT = HERE / "i18n/fr"
ZH_ROOT = HERE / "i18n/zh"
FR_MODULE = FR_ROOT / "module02-03-violation-markers"
ZH_MODULE = ZH_ROOT / "module02-03-violation-markers"
MODULE_REL = Path("courses/learn_drc/module02-03-violation-markers")
TOOL_REL = Path("platform/tools/violation-markers")
TOOL = "violation-markers"
STRINGS_JS = "violation-markers-strings.js"   # every word of the lab; docs/<lang>/ gets i18n/<lang>/<same name>
ASSET_REL = Path("platform/assets")

# The five lessons, as (first slide, last slide) of transcript.md (slides = narration sections; no PDF in this lab).
# Titles: i18n/strings.py (part_titles); the lessons themselves are in lessons/part-N/storyboard.json (Stage 5b).
PARTS = [(1, 8), (9, 19), (20, 28), (29, 39), (40, 48)]

sys.path.insert(0, str(HERE / "i18n"))
from strings import LANGS  # noqa: E402

LANG_LABEL = {"en": "EN", "fr": "FR", "zh": "中文"}

FONTS = [  # self-hosted (fonts.googleapis.com is blocked or very slow in some regions)
    ("Source Sans 3", 400, "source-sans-3-latin-400-normal.woff2"),
    ("Source Sans 3", 600, "source-sans-3-latin-600-normal.woff2"),
    ("Source Sans 3", 700, "source-sans-3-latin-700-normal.woff2"),
    ("Fraunces", 500, "fraunces-latin-500-normal.woff2"),
    ("Fraunces", 700, "fraunces-latin-700-normal.woff2"),
    ("IBM Plex Mono", 400, "ibm-plex-mono-latin-400-normal.woff2"),
    ("IBM Plex Mono", 500, "ibm-plex-mono-latin-500-normal.woff2"),
]
GOOGLE_FONTS = re.compile(r'@import url\("https://fonts\.googleapis\.com[^)]*\);\s*')


def fontface_css(prefix: str) -> str:
    """@font-face rules pointing at docs/fonts/ (prefix = path from the CSS file)."""
    return "".join(
        f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{w};font-display:swap;'
        f'src:url("{prefix}{f}") format("woff2");}}\n'
        for fam, w, f in FONTS
    )


def webp(src: Path, dest: Path, width: int, quality: int = 82) -> None:
    """Resized WebP copy for fast page loads (the full PNG stays available)."""
    from PIL import Image

    im = Image.open(src).convert("RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, "WEBP", quality=quality, method=6)


def die(msg: str) -> None:
    print(f"ERROR: {msg}", file=sys.stderr)
    raise SystemExit(1)


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def load_module(path: Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# ---------------------------------------------------------------- language switcher

def lang_links(lang: str, kind: str) -> str:
    """The EN | FR | 中文 pill. `kind` is "page" (docs/[<lang>/]index.html) or "lab"
    (docs/[<lang>/]tools/<tool>/index.html). Every href is relative, rewrites only the URL language
    segment, and the theme survives the navigation because it lives in localStorage ("site-theme")."""
    if kind == "page":
        prefix = "" if lang == "en" else "../"
        target = {"en": "index.html", "fr": "fr/index.html", "zh": "zh/index.html"}
    else:
        prefix = "../../" if lang == "en" else "../../../"
        target = {l: (f"{l}/" if l != "en" else "") + f"tools/{TOOL}/index.html" for l in ("en", "fr", "zh")}
    out = []
    for l in ("en", "fr", "zh"):
        href = "index.html" if l == lang else prefix + target[l]
        cls = "lang-switch on" if l == lang else "lang-switch"
        out.append(f'<a class="{cls}" href="{href}" hreflang="{l}" lang="{l}" data-lang="{l}">{LANG_LABEL[l]}</a>')
    return "\n          ".join(out)


# ---------------------------------------------------------------- lessons (built by the lesson-animator)

def lessons_ready(out: Path) -> bool:
    """The player of the lessons (docs/<lang>/lessons/index.html) was built."""
    return (out / "lessons" / "index.html").is_file()


def lessons_html(t: dict, out: Path) -> tuple[str, str]:
    """(nav link, section) for the lesson player: both empty until the player exists. The section sits in a
    wide wrap (out of the narrow reading column) with a padded title block above the rounded player card."""
    if not lessons_ready(out):
        return "", ""
    nav = f'<a href="#lessons">{t["nav_lessons"]}</a>'
    section = (
        '<section id="lessons">\n'
        '    <div class="wrap wrap-wide">\n'
        '      <div class="card lessons-head">\n'
        f'        <h2>{t["lessons_h2"]}</h2>\n'
        f'        <p>{t["lessons_intro"]}</p>\n'
        '      </div>\n'
        '      <div class="card lessons-card">\n'
        f'        <iframe class="lesson-player" src="lessons/index.html" title="{esc(t["lessons_title"])}" allow="autoplay; fullscreen; screen-wake-lock" allowfullscreen '
        'style="width:100%;border:0;min-height:700px"></iframe>\n'
        '      </div>\n'
        '      <script>\n'
        'addEventListener("message", (e) => { const f = document.querySelector(".lesson-player");\n'
        '  if (f && e.source === f.contentWindow && e.data && e.data.lessonPlayer && e.data.ev === "height"\n'
        '      && !document.documentElement.classList.contains("pseudo-fs")\n'
        '      && !matchMedia("(orientation: landscape) and (max-height: 500px)").matches) f.style.height = e.data.h + 16 + "px"; });\n'
        '  addEventListener("message", (e) => { const f = document.querySelector(".lesson-player");\n'
        '    if (!f || e.source !== f.contentWindow || !e.data || e.data.type !== "lesson-pseudo-fs") return;\n'
        '    const on = !!e.data.active;\n'
        '    document.documentElement.classList.toggle("pseudo-fs", on);\n'
        '    f.classList.toggle("pseudo-fs", on); });\n'
        '      </script>\n'
        '    </div>\n'
        '  </section>')
    return nav, section


# ---------------------------------------------------------------- browser lab

LAB_THEME = """<style>
/* header controls (EN | FR | 中文 pill + Light/Dark toggle) and the dark theme, injected by build_site.py.
   The canvas stays the light "paper" the checker's colour test samples; the chrome follows site-theme. */
.site-header-inner .controls { display: inline-flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
.langs { display: inline-flex; border: 1px solid var(--line, #d5cdc0); border-radius: 999px; overflow: hidden; background: var(--surface, #fff); }
.langs a { padding: 0.25rem 0.7rem; text-decoration: none; color: var(--muted, #5c675f); font-size: 0.85rem; font-weight: 600; min-width: 2.6rem; text-align: center; }
.langs a.on { background: var(--ink, #1c2421); color: var(--bg, #f3efe6); }
.theme-toggle { font: inherit; font-size: 0.85rem; color: var(--muted, #5c675f); background: var(--surface, #fff); border: 1px solid var(--line, #d5cdc0); border-radius: 999px; padding: 0.25rem 0.7rem; cursor: pointer; min-height: 40px; }
:root[data-theme="dark"] { color-scheme: dark; --bg: #12100c; --bg-deep: #1b1915; --surface: #1b1915; --surface2: #26231d;
  --ink: #ece7dc; --muted: #a8a294; --accent: #4ec3ae; --accent-hover: #6fd4c1; --accent-soft: #1d3a34; --line: #37332b;
  --ok: #5fce93; --ok-bg: #16301f; --err: #ef8f8f; --err-bg: #3a1f1f; --warn-bg: #3a2f16; --signal: #f0b35e; --shadow: 0 10px 30px rgba(0,0,0,.35); }
:root[data-theme="dark"] body { background: var(--bg); color: var(--ink); }
:root[data-theme="dark"] .site-header, :root[data-theme="dark"] .panel, :root[data-theme="dark"] .starter-note,
:root[data-theme="dark"] .challenge, :root[data-theme="dark"] .metrics-pre, :root[data-theme="dark"] .site-footer,
:root[data-theme="dark"] .action-group, :root[data-theme="dark"] .chip, :root[data-theme="dark"] .tally-badge,
:root[data-theme="dark"] .step-bar, :root[data-theme="dark"] .goal-row, :root[data-theme="dark"] .board-hint {
  background: var(--surface); color: var(--ink); border-color: var(--line); }
:root[data-theme="dark"] .btn { background: var(--surface2); color: var(--ink); border-color: var(--line); }
:root[data-theme="dark"] .panel-head { background: var(--surface2); border-bottom-color: var(--line); }
:root[data-theme="dark"] .panel-head h2 { color: var(--ink); }
:root[data-theme="dark"] .btn-primary { background: var(--accent); border-color: var(--accent); color: #10201c; }
:root[data-theme="dark"] .step { background: var(--surface2); color: var(--muted); border-color: var(--line); }
:root[data-theme="dark"] .step.on { background: var(--accent); border-color: var(--accent); color: #10201c; }
:root[data-theme="dark"] .step.done { border-color: var(--ok); color: var(--ok); }
:root[data-theme="dark"] .step.done.on { background: var(--accent); color: #10201c; }
:root[data-theme="dark"] input, :root[data-theme="dark"] select { background: var(--surface2); color: var(--ink); border-color: var(--line); }
:root[data-theme="dark"] .challenge-status.pass { color: var(--ok); }
:root[data-theme="dark"] .challenge-status.fail { color: var(--err); }
:root[data-theme="dark"] .goal-line { color: var(--ink); }
:root[data-theme="dark"] .marker-table th, :root[data-theme="dark"] .marker-table td,
:root[data-theme="dark"] .inspector-table td { border-color: var(--line); color: var(--ink); }
:root[data-theme="dark"] .marker-table thead th, :root[data-theme="dark"] .table-empty,
:root[data-theme="dark"] .chal-progress, :root[data-theme="dark"] .action-label, :root[data-theme="dark"] .dim,
:root[data-theme="dark"] .board-hint { color: var(--muted); }
:root[data-theme="dark"] .marker-table tbody tr:hover { background: var(--surface2); }
:root[data-theme="dark"] .marker-table tbody tr.inspected, :root[data-theme="dark"] .chip-inspected { background: var(--warn-bg); outline-color: var(--signal); }
:root[data-theme="dark"] .study-banner, :root[data-theme="dark"] .wline.note { background: var(--warn-bg); border-color: var(--signal); color: var(--ink); }
:root[data-theme="dark"] .count-badge { background: var(--surface); }
:root[data-theme="dark"] .t-width { border-color: #7aa2ff; color: #7aa2ff; }
:root[data-theme="dark"] .t-space { border-color: var(--signal); color: var(--signal); }
:root[data-theme="dark"] .t-enclosure { border-color: var(--err); color: var(--err); }
:root[data-theme="dark"] .langs { background: var(--surface); border-color: var(--line); }
:root[data-theme="dark"] .langs a { color: var(--muted); }
:root[data-theme="dark"] .langs a.on { background: var(--ink); color: var(--bg); }
:root[data-theme="dark"] .theme-toggle { background: var(--surface); color: var(--muted); border-color: var(--line); }
</style>
<script>
// Light/Dark theme: the same localStorage key ("site-theme") as the site page and the lesson player;
// the storage event syncs this page live when the toggle is flipped in another tab or frame.
(function () {
  var KEY = "site-theme", root = document.documentElement;
  function sysDark() { return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches; }
  function apply(t) {
    root.dataset.theme = t;
    var btn = document.getElementById("theme-toggle");
    if (btn) btn.textContent = t === "dark" ? btn.dataset.light : btn.dataset.dark;
  }
  var t = null; try { t = localStorage.getItem(KEY); } catch (e) {}
  apply(t === "dark" || t === "light" ? t : (sysDark() ? "dark" : "light"));
  var btn = document.getElementById("theme-toggle");
  if (btn) btn.addEventListener("click", function () {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, next); } catch (e) {}
    apply(next);
  });
  window.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    var v = e.newValue;
    apply(v === "dark" || v === "light" ? v : (sysDark() ? "dark" : "light"));
  });
})();
</script>
"""


def copy_lab_files(repo: Path, out: Path, lang: str) -> None:
    """Copy the lab's files and the shared assets it imports into docs/<lang>/."""
    # UX v2 (2026-12-27): the lab source of truth is lab-src/ in this repo when present (the teacher
    # clone stays read-only); otherwise fall back to the clone's tool directory.
    tool = HERE / "lab-src" if (HERE / "lab-src" / "index.html").is_file() else repo / TOOL_REL
    assets = repo / ASSET_REL
    dest_tool, dest_assets = out / "tools" / TOOL, out / "assets"
    dest_tool.mkdir(parents=True, exist_ok=True)
    dest_assets.mkdir(parents=True, exist_ok=True)
    for f in tool.iterdir():  # files only: tests/ (Playwright + model checks) stays in the course repo
        if f.is_file():
            shutil.copy2(f, dest_tool / f.name)
    assert not (dest_tool / "tests").exists()

    # Shared course assets the lab imports (follow the import graph).
    needed, todo = {"site.css", "tools-shared.css", "clustering-lab.css"}, []
    for f in tool.glob("*.js"):
        todo += re.findall(r'from\s+"\.\./\.\./assets/([^"]+)"', f.read_text(encoding="utf-8"))
    while todo:
        name = todo.pop()
        if name in needed:
            continue
        needed.add(name)
        todo += re.findall(r'from\s+"\./([^"]+)"', (assets / name).read_text(encoding="utf-8"))
    for name in sorted(needed):
        shutil.copy2(assets / name, dest_assets / name)
        if name.endswith(".css"):
            css = (dest_assets / name).read_text(encoding="utf-8")
            if GOOGLE_FONTS.search(css):
                fonts_prefix = "../fonts/" if lang == "en" else "../../fonts/"
                css = fontface_css(fonts_prefix) + GOOGLE_FONTS.sub("", css)
                (dest_assets / name).write_text(css, encoding="utf-8")


def style_lab_page(out: Path, t: dict, lang: str) -> None:
    """Standalone header with the EN | FR | 中文 switch and the Light/Dark toggle, footer, and the theme
    bootstrap + dark overrides (platform nav/search are not deployed here). Runs AFTER translate_lab so the
    FR/ZH static-text replacements see the original page."""
    dest_tool = out / "tools" / TOOL
    prefix = "../../" if lang == "en" else "../../../"
    page = (dest_tool / "index.html").read_text(encoding="utf-8")
    page = re.sub(r'\s*<script src="\.\./\.\./assets/site\.js"></script>', "", page)
    header = (
        '<header class="site-header">\n    <div class="site-header-inner">\n'
        f'      <p class="brand"><a href="{prefix}index.html">{t["lab_brand"]}</a></p>\n'
        '      <nav class="site-nav" aria-label="Site">\n'
        f'        <a href="{prefix}index.html">{t["lab_nav_home"]}</a>\n'
        f'        <a href="{prefix}index.html#lessons">{t["lab_nav_lessons"]}</a>\n'
        '      </nav>\n'
        '      <div class="controls">\n'
        f'        <nav class="langs" aria-label="{t["langs_aria"]}">\n          {lang_links(lang, "lab")}\n        </nav>\n'
        f'        <button type="button" id="theme-toggle" class="theme-toggle" data-dark="{esc(t["theme_dark"])}" '
        f'data-light="{esc(t["theme_light"])}" aria-label="{esc(t["theme_label"])}" '
        f'title="{esc(t["theme_toggle_title"])}">{esc(t["theme_dark"])}</button>\n'
        '      </div>\n    </div>\n  </header>'
    )
    page = re.sub(r'<header class="site-header">.*?</header>', lambda _: header, page, flags=re.S)
    footer = f'<footer class="site-footer">{t["lab_footer"]}</footer>'
    if re.search(r'<footer class="site-footer">.*?</footer>', page, flags=re.S):
        page = re.sub(r'<footer class="site-footer">.*?</footer>', lambda _: footer, page, flags=re.S)
    else:
        page = page.replace("</body>", footer + "\n</body>")
    page = page.replace("</head>", LAB_THEME + "</head>")
    (dest_tool / "index.html").write_text(page, encoding="utf-8")


def translate_lab(out: Path, lang: str) -> None:
    """Apply i18n/<lang>/lab_strings.py to the <lang> copy, then swap in the <lang> strings module after a
    same-shape check (keys, {placeholders}, DEFAULT_LANG); fail if the lab drifted."""
    root = FR_ROOT if lang == "fr" else ZH_ROOT
    table = load_module(root / "lab_strings.py", f"lab_strings_{lang}").STRINGS
    missing = []
    files: dict[str, str] = {}
    for rel, en, tr in table:
        path = out / rel
        text = files.get(rel) or path.read_text(encoding="utf-8")
        if en not in text:
            missing.append(f"{rel}: {en[:70]}")
            continue
        files[rel] = text.replace(en, tr)
    if missing:
        die(f"{lang} lab strings not found (the lab changed in eda-learning?). Update "
            f"i18n/{lang}/lab_strings.py:\n  " + "\n  ".join(missing))
    for rel, text in files.items():
        (out / rel).write_text(text, encoding="utf-8")
    # The strings module: the <lang> copy replaces the English file, after a same-shape check.
    en_js, tr_js = out / "tools" / TOOL / STRINGS_JS, root / STRINGS_JS
    if not tr_js.is_file():
        die(f"i18n/{lang}/{STRINGS_JS} is missing (the {lang} copy of the lab's strings module)")
    if not shutil.which("node"):
        die("node is needed to check the strings module")
    check = subprocess.run(["node", str(HERE / "tools/strings_shape.mjs"), str(tr_js), "en", lang, lang],
                           capture_output=True, text=True)
    if check.returncode:
        die(f"i18n/{lang}/{STRINGS_JS} does not match the lab's {STRINGS_JS} (the lab changed in eda-learning?):\n"
            f"{check.stdout}{check.stderr}")
    shutil.copy2(tr_js, en_js)


# ---------------------------------------------------------------- page

def render_markdown(path: Path) -> str:
    import markdown

    return markdown.markdown(path.read_text(encoding="utf-8"), extensions=["tables", "fenced_code"])


def transcript_html(path: Path) -> str:
    text = path.read_text(encoding="utf-8")
    parts = []
    for title, body in re.findall(r"^## Slide \d+ — (.+?)\n(.*?)(?=^## Slide |\Z)", text, flags=re.S | re.M):
        body = re.sub(r"```.*?```", "", body, flags=re.S)
        body = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", body)
        body = re.sub(r"<!--.*?-->", "", body, flags=re.S)
        paras = [p.strip() for p in body.split("\n\n") if p.strip()]
        parts.append(f"<h3>{esc(title)}</h3>" + "".join(f"<p>{esc(p)}</p>" for p in paras))
    return "\n".join(parts)


def check_sentences(repo: Path) -> None:
    """EN, FR and ZH have the same number of sentences in every slide (the subtitles of one language sit over the
    voice of another, sentence by sentence). Stops the build when they differ."""
    cs = load_module(HERE / "tools/check_sentences.py", "check_sentences")
    if cs.main(["--teacher", str(repo)]):
        die("the EN, FR and ZH transcripts do not have the same sentences per slide (see above)")


def quiz_items(quiz: dict) -> list:
    return quiz.get("items") or quiz.get("questions") or []


def build_language(repo: Path, out: Path, lang: str, base: str) -> dict:
    """Build one language into `out`. `base` is the path from `out` to the shared docs/ root."""
    t = LANGS[lang]
    en_module = repo / MODULE_REL
    transcript = {"en": en_module / "transcript.md", "fr": FR_MODULE / "transcript.md",
                  "zh": ZH_MODULE / "transcript.md"}[lang]
    examples_md = {"en": en_module / "EXAMPLES.md", "fr": FR_ROOT / "EXAMPLES.md",
                   "zh": ZH_ROOT / "EXAMPLES.md"}.get(lang)
    quiz_path = {"en": en_module / "quiz.json", "fr": FR_ROOT / "quiz.json",
                 "zh": ZH_ROOT / "quiz.json"}.get(lang)

    out.mkdir(parents=True, exist_ok=True)
    shutil.copy2(transcript, out / "transcript.md")
    if quiz_path is not None:
        shutil.copy2(quiz_path, out / "quiz.json")

    # Lab screenshot (tools/capture_lab.py makes site_src/img/lab-<lang>.png from the built lab).
    lab_img = ""
    shot = SRC / "img" / f"lab-{lang}.png"
    if shot.is_file():
        (out / "img").mkdir(exist_ok=True)
        shutil.copy2(shot, out / "img" / "lab-starter.png")
        webp(shot, out / "img" / "lab-starter.webp", 1100)
        lab_img = (f'<a href="tools/{TOOL}/index.html"><img src="img/lab-starter.webp" loading="lazy" '
                   f'alt="{esc(t["lab_img_alt"])}"></a>')

    # Browser lab: files first, then the FR/ZH static-text translation (on the original page), then the
    # standalone header / footer / theme restyle.
    copy_lab_files(repo, out, lang)
    if lang in ("fr", "zh"):
        translate_lab(out, lang)
    style_lab_page(out, t, lang)

    nav_lessons, lessons = lessons_html(t, out)
    nav_impl_quiz = ""
    impl_quiz = ""
    if quiz_path is not None:
        quiz = json.loads(quiz_path.read_text(encoding="utf-8"))
        n = len(quiz_items(quiz))
        nav_impl_quiz = (f'<a href="#implement">{t["nav_implement"]}</a>\n        '
                         f'<a href="#quiz">{t["nav_quiz"]}</a>')
        files = "\n".join(f'<a href="{base}{f}" download><code>{Path(f).name}</code><small>{esc(d)}</small></a>'
                          for f, d in t["files"])
        impl_quiz = (
            '<section id="implement">\n'
            f'      <h2>{t["impl_h2"]}</h2>\n      <p>{t["impl_intro"]}</p>\n'
            f'      <div class="files">\n        {files}\n      </div>\n'
            f'      <div class="card md">\n        {render_markdown(examples_md)}\n      </div>\n    </section>\n\n'
            '    <section id="quiz">\n'
            f'      <h2>{t["quiz_h2"]}</h2>\n      <p>{t["quiz_intro"].format(n=n)}</p>\n'
            f'      <div class="card quiz" id="quiz-root"\n           data-check="{esc(t["quiz_check"])}" '
            f'data-reset="{esc(t["quiz_reset"])}" data-pass="{esc(t["quiz_pass"])}"\n'
            f'           data-fail="{esc(t["quiz_fail"])}" data-true="{esc(t["quiz_true"])}" '
            f'data-false="{esc(t["quiz_false"])}"></div>\n'
            f'      <script type="application/json" id="quiz-data">{json.dumps(quiz, ensure_ascii=False).replace("</", "<\\/")}</script>\n'
            '    </section>')

    fill = {k: v for k, v in t.items() if isinstance(v, str)}
    fill.update({
        "base": base,
        "TOOL": TOOL,
        "LANG_LINKS": lang_links(lang, "page"),
        "NAV_LESSONS": nav_lessons,
        "NAV_IMPL_QUIZ": nav_impl_quiz,
        "LESSONS": lessons,
        "IMPL_QUIZ": impl_quiz,
        "LAB_IMG": lab_img,
        "LAB_ITEMS": "\n".join(f"<li>{esc(x)}</li>" for x in t["lab_items"]),
        "TRANSCRIPT": transcript_html(transcript),
    })
    page = (SRC / "index.html.tmpl").read_text(encoding="utf-8")
    page = re.sub(r"\{\{(\w+)\}\}", lambda m: fill[m.group(1)] if m.group(1) in fill else die(f"no text for {{{{{m.group(1)}}}}}"), page)
    (out / "index.html").write_text(page, encoding="utf-8")
    return {"lessons": lessons_ready(out), "image": bool(lab_img)}


# ---------------------------------------------------------------- main

def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--repo", required=True, type=Path, help="path to your eda-learning clone")
    ap.add_argument("--out", default=HERE / "docs", type=Path, help="output folder (default: docs/)")
    args = ap.parse_args()
    repo = args.repo.expanduser().resolve()
    tool_src = HERE / "lab-src" if (HERE / "lab-src" / "index.html").is_file() else repo / TOOL_REL
    if not (repo / MODULE_REL / "transcript.md").is_file() or not (tool_src / "index.html").is_file():
        die(f"{repo} does not look like eda-learning with the Lab 06 upgrade applied")
    check_sentences(repo)

    out = args.out.resolve()
    # Built lessons (docs/lessons, docs/fr/lessons, docs/zh/lessons) are not made by this script: keep them
    # across the rebuild.
    keep = HERE / ".cache/lessons-keep"   # (a crashed run leaves them here: the next run puts them back)
    for rel in ("lessons", "fr/lessons", "zh/lessons"):
        if (out / rel).is_dir():
            shutil.rmtree(keep / rel, ignore_errors=True)
            (keep / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(out / rel), str(keep / rel))
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    (out / ".nojekyll").write_text("", encoding="utf-8")
    shutil.copytree(SRC / "fonts", out / "fonts")
    (out / "page.css").write_text(fontface_css("fonts/") + (SRC / "page.css").read_text(encoding="utf-8"), encoding="utf-8")
    shutil.copy2(SRC / "quiz.js", out / "quiz.js")
    (out / "examples").mkdir()
    for f, _ in LANGS["en"]["files"]:  # code files are shared by all languages
        shutil.copy2(repo / MODULE_REL / f, out / f)

    for rel in ("lessons", "fr/lessons", "zh/lessons"):  # back before the pages are built: they look for the lesson folders
        if (keep / rel).is_dir():
            (out / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(keep / rel), str(out / rel))
    report = {
        "en": build_language(repo, out, "en", ""),
        "fr": build_language(repo, out / "fr", "fr", "../"),
        "zh": build_language(repo, out / "zh", "zh", "../"),
    }
    size = sum(p.stat().st_size for p in out.rglob("*") if p.is_file()) / 1e6
    for lang, r in report.items():
        print(f"[{lang}] lesson player: {'yes' if r['lessons'] else 'not built yet (section hidden)'}, lab screenshot: {'yes' if r['image'] else 'no'}")
    print(f"Built {out} ({size:.1f} MB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
