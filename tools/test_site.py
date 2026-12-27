#!/usr/bin/env python3
"""Playwright test of the built site (docs/), English, French and Chinese pages. Lessons-only site: no video, no slides.

    python3 /home/capeur/.vibe/skills/lesson-animator/scripts/serve.py docs 8090     # from this repo's root, in another shell
    python3 tools/test_site.py [--base http://127.0.0.1:8090] [--docs docs] [--teacher ../eda-learning-lab06-drc]

(Serve docs/ with lesson-animator's serve.py, not `python3 -m http.server`: only serve.py answers Range requests,
so the audio can jump.) Per language (EN, FR, ZH): no console error, no 404, no request outside the site (0 external
requests, fonts included); every image loads; one transcript section per slide; the quiz scores n/n when answered
right and 0/n when answered wrong (EN, FR and ZH — all three carry the Track A guide and the quiz); the EN | FR | 中文
switcher rewrites the URL language segment and keeps #hash (page and lab); the lab opens in the same language with
no leftover text of the other languages; downloads (transcript, quiz, the example files the page lists; examples/wrong
is not offered); the EN, FR and ZH transcripts have the same number of sentences in every slide
(to tools/check_sentences.py); the EN, FR and ZH shells carry the same major sections including Track A and the
quiz (tools/check_section_parity.py); the page has no video, subtitles file, slide deck or PDF; the lab's model and strings
files are there in all three languages, the FR/ZH strings modules are the i18n copies, and the lab has no tests/
folder.

Standing UI gates (auto-lab SKILL.md, "Standing UI requirements" item 2): the header carries a Light/Dark toggle
persisted in localStorage["site-theme"], labelled per language, that flips <html data-theme>, survives a reload and
reaches the lab page; the lesson player section sits in a wide wrap with a padded title block and a rounded card;
and once the player exists (Stage 5b), Part 1 auto-loads on the first visit with no click and the theme syncs live
into the player iframe via the storage event. Both directions of the player-presence gate are checked.

The lab's own challenges and widgets are tested by tools/test_lab_site.py.
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import re
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser()
ap.add_argument("--base", default="http://127.0.0.1:8090")
ap.add_argument("--docs", default=HERE / "docs", type=Path)
ap.add_argument("--teacher", default=HERE.parent / "eda-learning-lab06-drc", type=Path)
args = ap.parse_args()
BASE = args.base.rstrip("/")
DOCS = args.docs.resolve()
MODULE = args.teacher / "courses/learn_drc/module02-03-violation-markers"
FR_MODULE = HERE / "i18n/fr/module02-03-violation-markers"
ZH_MODULE = HERE / "i18n/zh/module02-03-violation-markers"
TOOL = "violation-markers"

sys.path.insert(0, str(HERE))
spec = importlib.util.spec_from_file_location("build_site", HERE / "build_site.py")
build_site = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build_site)  # PARTS, LANGS (the same constants the build uses)
N_PARTS = len(build_site.PARTS)

N_SECTIONS = {lang: len(re.findall(r"^## Slide ", p.read_text(encoding="utf-8"), flags=re.M))
              for lang, p in (("en", MODULE / "transcript.md"), ("fr", FR_MODULE / "transcript.md"),
                              ("zh", ZH_MODULE / "transcript.md"))}
QUIZ = {lang: json.loads(p.read_text(encoding="utf-8"))
        for lang, p in (("en", MODULE / "quiz.json"), ("fr", HERE / "i18n/fr/quiz.json"),
                        ("zh", HERE / "i18n/zh/quiz.json"))}
TXT = {  # words the page shows per language
    "en": {"prefix": "", "pass": "passed", "fail": "try again", "lab_btn": "Open the lab",
           "theme_btn": "Dark", "theme_btn_other": "Light", "has_quiz": True,
           "title_word": "DRC violations"},
    "fr": {"prefix": "fr/", "pass": "réussi", "fail": "réessayez", "lab_btn": None,  # filled from LANGS below
           "theme_btn": "Sombre", "theme_btn_other": "Clair", "has_quiz": True,
           "title_word": None},
    "zh": {"prefix": "zh/", "pass": None, "fail": None, "lab_btn": None,
           "theme_btn": "深色", "theme_btn_other": "浅色", "has_quiz": True,
           "title_word": None},
}
for lang in TXT:  # the authoritative words come from the same strings the build used
    TXT[lang]["lab_btn"] = build_site.LANGS[lang]["lab_btn"]
    TXT[lang]["title_word"] = build_site.LANGS[lang]["h1"]
    TXT[lang]["theme_btn"] = build_site.LANGS[lang]["theme_dark"]
    TXT[lang]["theme_btn_other"] = build_site.LANGS[lang]["theme_light"]
    if lang != "en":
        TXT[lang]["pass"] = build_site.LANGS[lang]["quiz_pass"]
        TXT[lang]["fail"] = build_site.LANGS[lang]["quiz_fail"]
EXAMPLE_FILES = sorted(Path(f).name for f, _ in build_site.LANGS["en"]["files"])  # examples/wrong/ is not offered
HAS_SHOT = {lang: (HERE / "site_src/img" / f"lab-{lang}.png").is_file() for lang in ("en", "fr", "zh")}

rows: list[tuple[str, str, bool]] = []


def check(lang: str, what: str, ok: bool, detail: str = "") -> None:
    rows.append((lang, what + (f" ({detail})" if detail and not ok else ""), bool(ok)))


def watch(pg, problems: list[str]) -> None:
    pg.on("console", lambda m: m.type == "error" and problems.append(f"console: {m.text}"))
    pg.on("pageerror", lambda e: problems.append(f"page error: {e}"))
    pg.on("requestfailed", lambda r: problems.append(f"request failed: {r.url} {r.failure}")
          if not (r.url.endswith((".m4a", ".mp3", ".wav")) and r.failure and "ERR_ABORTED" in r.failure) else None)
    pg.on("response", lambda r: r.status >= 400 and problems.append(f"HTTP {r.status}: {r.url}"))
    pg.on("request", lambda r: not r.url.startswith((BASE, "data:", "blob:")) and problems.append(f"external: {r.url}"))


def lab_string_dump() -> dict:
    """Flatten the string values of each built lab's strings module (via node), per language block."""
    code = (
        "const m = await import(process.argv[1]);"
        "const flat = (o, out = []) => { for (const v of Object.values(o)) {" 
        "  if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') flat(v, out); } return out; };"
        "console.log(JSON.stringify({ defaultLang: m.DEFAULT_LANG," 
        "  en: flat(m.STRINGS.en || {}), fr: flat(m.STRINGS.fr || {}), zh: flat(m.STRINGS.zh || {})," 
        "  hero: Object.fromEntries(['en','fr','zh'].map(l => [l, (m.STRINGS[l]||{}).hero?.title || ''])) }));"
    )
    out = {}
    for lang, prefix in (("en", ""), ("fr", "fr/"), ("zh", "zh/")):
        f = DOCS / prefix / "tools" / TOOL / "violation-markers-strings.js"
        proc = subprocess.run(["node", "--input-type=module", "-e", code, f.as_uri()],
                              capture_output=True, text=True, timeout=60)
        if proc.returncode != 0:
            raise RuntimeError(f"node dump failed for {f}: {proc.stderr[:500]}")
        out[lang] = json.loads(proc.stdout)
    return out


def multiword(vals: list[str]) -> list[str]:
    """Multi-word plain-text values (no placeholders, no HTML): leftover-language probes."""
    return [v for v in vals if len(v.split()) >= 3 and "{" not in v and "<" not in v and len(v) >= 12]


def built_parts(docs_lang: Path) -> list[int]:
    return sorted(k for k in range(1, N_PARTS + 1) if (docs_lang / f"lessons/part-{k}/index.html").is_file())


def lesson_frame(pg, k: int):
    for f in pg.frames:
        if f.url.split("?")[0].rstrip("/").endswith(f"part-{k}/index.html"):
            return f
    return None


def wait_part(pg, k: int, timeout: float = 15000):
    pg.wait_for_function("k => document.querySelector('.pl-frame').src.includes('part-' + k + '/index.html')", arg=k, timeout=timeout)
    for _ in range(int(timeout / 100)):
        f = lesson_frame(pg, k)
        if f is not None:
            try:
                if f.evaluate("window.__lesson !== undefined"):
                    return f
            except Exception:
                pass
        pg.wait_for_timeout(100)
    raise AssertionError(f"part {k} did not load in the player")


def check_lessons(b, lang: str, t: dict, docs_lang: Path) -> None:
    """The lesson player gate. Nothing to check (and nothing on the page) before the player exists; once it exists
    (Stage 5b): Part 1 auto-loads on the first visit with no click, and the theme syncs into the player iframe."""
    pre = t["prefix"]
    player_there = (docs_lang / "lessons/index.html").is_file()
    parts = built_parts(docs_lang)
    page = b.new_page(viewport={"width": 1280, "height": 2000})
    problems: list[str] = []
    watch(page, problems)
    page.goto(f"{BASE}/{pre}index.html", wait_until="networkidle")
    frame_el = page.locator("iframe.lesson-player")
    nav = page.locator(".toc a[href='#lessons']")
    check(lang, "the page shows the lesson player (iframe, nav link, wide wrap) only when lessons/index.html exists"
          if player_there else "no lesson player, nav link or section on the page while lessons/index.html is missing",
          (frame_el.count() == 1 and nav.count() == 1 and page.locator("#lessons").count() == 1
           and page.locator("#lessons .wrap-wide").count() == 1
           and page.locator("#lessons .lessons-head").count() == 1
           and page.locator("#lessons .lessons-card").count() == 1) if player_there
          else (frame_el.count() == 0 and nav.count() == 0 and page.locator("#lessons").count() == 0
                and "lessons/" not in page.content()))
    if not player_there:
        check(lang, f"lessons: no player yet, nothing more to check (0 of {N_PARTS} parts built)", True)
        page.close()
        return
    src = frame_el.get_attribute("src")
    allow = frame_el.get_attribute("allow") or ""
    check(lang, "the iframe points at lessons/index.html and allows autoplay + fullscreen (v5.11.0 allow chain)",
          src == "lessons/index.html" and "autoplay" in allow and "fullscreen" in allow)
    check(lang, "the page with the player: no console error, no failed request, 0 external requests",
          not problems, "; ".join(problems[:3]))
    page.close()

    # ---- the player itself: Part 1 auto-loads on the first visit, no click (standing UI gate)
    pg = b.new_page(viewport={"width": 1280, "height": 1800})
    problems = []
    watch(pg, problems)
    pg.goto(f"{BASE}/{pre}lessons/index.html", wait_until="networkidle")
    pg.evaluate("localStorage.clear()")
    pg.reload(wait_until="networkidle")
    first = parts[0] if parts else 1
    try:
        f = wait_part(pg, first, timeout=12000)
        auto = pg.evaluate("window.__player ? window.__player.current() : -1") == 0
        check(lang, f"part {first} auto-loads on the first visit, no click (standing UI gate)", auto)
        # the theme syncs live into the player iframe via the storage event
        pg.evaluate("localStorage.setItem('site-theme', 'dark')")
        pg.wait_for_timeout(400)
        them = f.evaluate("document.documentElement.dataset.theme || ''")
        check(lang, "the theme reaches the lesson player iframe (storage event)", them == "dark", them)
        pg.evaluate("localStorage.removeItem('site-theme')")
    except Exception as exc:
        check(lang, f"part {first} auto-loads on the first visit, no click (standing UI gate)", False, str(exc)[:200])
    check(lang, "the player: no console error, no failed request, 0 external requests", not problems, "; ".join(problems[:3]))
    pg.close()


def run_lang(b, lang: str, t: dict, dump: dict) -> None:
    print(f"--- running {lang} ---", file=sys.stderr, flush=True)
    docs_lang = DOCS / t["prefix"]
    pg = b.new_page(viewport={"width": 1280, "height": 2000})
    problems: list[str] = []
    watch(pg, problems)
    url = f"{BASE}/{t['prefix']}index.html"
    pg.goto(url, wait_until="networkidle")
    pg.evaluate("document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; })")
    pg.wait_for_load_state("networkidle")
    pg.wait_for_timeout(300)

    # --- page structure
    check(lang, "html lang attribute", pg.get_attribute("html", "lang") == lang)
    broken = pg.evaluate("[...document.images].filter(i => !i.naturalWidth).map(i => i.src)")
    if HAS_SHOT[lang]:
        check(lang, "every image loads (the lab screenshot)", not broken and pg.locator("#lab img").count() == 1, str(broken))
    else:
        check(lang, "no broken image (no lab screenshot captured yet)", not broken and pg.locator("#lab img").count() == 0, str(broken))
    fonts = pg.evaluate("document.fonts.check('16px \"Source Sans 3\"') && document.fonts.check('700 16px Fraunces')")
    check(lang, "self-hosted fonts load", fonts)
    check(lang, f"{N_SECTIONS[lang]} transcript sections", pg.locator("#transcript h3").count() == N_SECTIONS[lang],
          str(pg.locator("#transcript h3").count()))
    check(lang, "no video, no slides, no walkthrough, no speed buttons on the page",
          pg.locator("video, .player, .parts, .speed, .slides, .walk, #slides, #walkthrough, #video").count() == 0)
    check(lang, "page title and h1 are in the page language",
          TXT[lang]["title_word"] in pg.title() and TXT[lang]["title_word"] in pg.inner_text("h1"))

    # --- the EN | FR | 中文 switcher on the shell
    links = pg.locator("nav.langs a")
    labels = links.evaluate_all("els => els.map(e => e.textContent.trim())")
    langs_attr = links.evaluate_all("els => els.map(e => e.dataset.lang)")
    on = pg.locator("nav.langs a.on").evaluate_all("els => els.map(e => e.dataset.lang)")
    check(lang, "the header has the EN | FR | 中文 pill with the current language active",
          labels == ["EN", "FR", "中文"] and langs_attr == ["en", "fr", "zh"] and on == [lang], f"{labels} {langs_attr} {on}")

    # --- downloads: transcript (+ quiz and the example files the page lists, EN/FR/ZH)
    check(lang, "download transcript.md", pg.request.get(f"{BASE}/{t['prefix']}transcript.md").status == 200)
    if t["has_quiz"]:
        check(lang, "download quiz.json", pg.request.get(f"{BASE}/{t['prefix']}quiz.json").status == 200)
        links_href = pg.eval_on_selector_all(".files a", "as => as.map(a => a.href)")
        names = sorted(Path(l).name for l in links_href)
        check(lang, f"{len(EXAMPLE_FILES)} example files listed (no examples/wrong)", names == EXAMPLE_FILES, str(names))
        for l in links_href:
            check(lang, f"download {Path(l).name} (page link)", pg.request.get(l).status == 200, l)
        check(lang, "the Track A guide is rendered (identifiers stay untranslated)",
              pg.locator("#implement .md h2").count() >= 8 and "W.M1" in pg.inner_text("#implement"))

    # --- quiz: right answers give n/n, wrong ones 0/n (EN/FR/ZH)
    if t["has_quiz"]:
        quiz = QUIZ[lang]
        items = quiz.get("items") or quiz.get("questions")
        n = len(items)
        for label, pick in (("right", lambda it: it["answer"]),
                            ("wrong", lambda it: (it["answer"] + 1) % len(it["choices"]))):
            pg.locator("#quiz-root button", has_text=build_site.LANGS[lang]["quiz_reset"]).first.click()
            for i, item in enumerate(items):
                pg.locator(f"#quiz-root input[name=q{i}]").nth(pick(item)).check()
            pg.locator("#quiz-root button.primary").click()
            score = pg.inner_text("#quiz-root .score")
            want = f"{n} / {n}" if label == "right" else f"0 / {n}"
            word = t["pass"] if label == "right" else t["fail"]
            check(lang, f"quiz {label} answers -> {want}", score.startswith(want) and word in score, score)
        stem = (items[0].get("prompt") or items[0].get("question"))[:30]
        check(lang, "quiz text is in the page language", stem in pg.inner_text("#quiz-root"))

    # --- language switch keeps the hash and lands on the right language (round trip EN->FR->ZH->EN)
    pg.goto(f"{url}#lab", wait_until="networkidle")
    order = ["en", "fr", "zh", "en"]
    start = order.index(lang)
    ok_round = True
    detail = ""
    for nxt in order[start + 1:]:
        pg.locator(f"nav.langs a[data-lang={nxt}]").click()
        pg.wait_for_load_state("networkidle")
        want_prefix = "" if nxt == "en" else f"{nxt}/"
        want_url = f"{BASE}/{want_prefix}index.html#lab"
        if pg.url != want_url or pg.get_attribute("html", "lang") != nxt:
            ok_round = False
            detail = f"->{nxt}: {pg.url} lang={pg.get_attribute('html', 'lang')}"
            break
    check(lang, "the switcher round trip rewrites the URL language segment and keeps #hash", ok_round, detail)

    # --- Light/Dark theme toggle (standing UI gate): labelled per language, persisted, reaches the lab
    pg.goto(url, wait_until="networkidle")
    pg.evaluate("localStorage.removeItem('site-theme')")
    pg.reload(wait_until="networkidle")
    tg = pg.locator("#theme-toggle")
    check(lang, f"the header has a Light/Dark toggle labelled {TXT[lang]['theme_btn']!r} in light mode",
          tg.count() == 1 and tg.inner_text().strip() == TXT[lang]["theme_btn"])
    before = pg.get_attribute("html", "data-theme")
    tg.click()
    after = pg.get_attribute("html", "data-theme")
    saved = pg.evaluate("localStorage.getItem('site-theme')")
    check(lang, f"clicking the toggle flips data-theme ({before!r} -> {after!r}) and persists it in localStorage",
          before != after and saved == after, f"{before}->{after} saved={saved}")
    check(lang, f"the toggle label now offers the other theme ({TXT[lang]['theme_btn_other']!r})",
          tg.inner_text().strip() == TXT[lang]["theme_btn_other"])
    pg.reload(wait_until="networkidle")
    check(lang, f"the theme choice survives a reload (data-theme={after!r} still set)",
          pg.get_attribute("html", "data-theme") == after and pg.evaluate("localStorage.getItem('site-theme')") == after)
    # the theme reaches the lab page (same localStorage key, read on load; same page, so same storage)
    pg.goto(f"{BASE}/{t['prefix']}tools/{TOOL}/index.html", wait_until="networkidle")
    check(lang, "the lab page follows the stored theme (data-theme on its <html>)",
          pg.get_attribute("html", "data-theme") == after, pg.get_attribute("html", "data-theme"))
    pg.evaluate("localStorage.removeItem('site-theme')")
    pg.goto(url, wait_until="networkidle")

    # --- lab: opens in the same language; its switcher reaches the other labs; no leftover text
    pg.goto(url, wait_until="networkidle")
    pg.locator(f"a.btn.primary:has-text('{t['lab_btn']}')").click()
    pg.wait_for_selector("#board")
    pg.wait_for_function("() => window.__lab !== undefined", timeout=10000)
    check(lang, "lab opens in the same language", pg.get_attribute("html", "lang") == lang
          and pg.evaluate("() => window.__lab.lang") == lang,
          f"html={pg.get_attribute('html', 'lang')} lab={pg.evaluate('() => window.__lab.lang')}")
    check(lang, "the lab hero title comes from its own strings module",
          pg.inner_text("#lab-title") == dump[lang]["hero"][lang], pg.inner_text("#lab-title"))
    n_steps = pg.locator("#step-bar .step[data-step]").count()
    check(lang, "5 challenge steps on the difficulty bar + the Sandbox toggle (UX v2)",
          n_steps == 5 and pg.locator("#sandbox-toggle").count() == 1, str(n_steps))
    # leftover-language scan: multi-word EN phrases that the target language does not use must not appear
    text = pg.inner_text("body")
    own_vals = set(dump[lang][lang])
    leftover = [v for v in multiword(dump["en"]["en"]) if v not in own_vals and v in text]
    check(lang, "no leftover English text in the lab" if lang != "en" else "the English lab shows its English text",
          (not leftover) if lang != "en" else ("Challenges" in text or dump["en"]["hero"]["en"] in text),
          str(leftover[:3]))
    # the lab's own EN | FR | 中文 switcher
    lab_links = pg.locator("nav.langs a")
    check(lang, "the lab header has the EN | FR | 中文 pill",
          lab_links.count() == 3 and pg.locator("nav.langs a.on").evaluate_all("els => els.map(e => e.dataset.lang)") == [lang])
    ok_lab = True
    detail = ""
    for nxt in (["fr", "zh", "en"] if lang == "en" else (["zh", "en", "fr"] if lang == "fr" else ["en", "fr", "zh"])):
        pg.locator(f"nav.langs a[data-lang={nxt}]").click()
        pg.wait_for_selector("#board")
        pg.wait_for_function("() => window.__lab !== undefined", timeout=10000)
        if pg.get_attribute("html", "lang") != nxt or pg.evaluate("() => window.__lab.lang") != nxt:
            ok_lab = False
            detail = f"->{nxt}: html={pg.get_attribute('html', 'lang')} lab={pg.evaluate('() => window.__lab.lang')}"
            break
    check(lang, "the lab switcher reaches the other language labs (and back)", ok_lab, detail)
    pg.locator(".site-nav a", has_text=re.compile(re.escape(build_site.LANGS[lang]["lab_nav_home"]))).first.click()
    pg.wait_for_load_state("networkidle")
    check(lang, "lab header links back to the page", pg.locator("#lab").count() == 1)
    check(lang, "0 console errors, 404s or external requests", not problems, "; ".join(problems[:4]))
    pg.close()
    check_lessons(b, lang, t, docs_lang)


with sync_playwright() as p:
    b = p.chromium.launch()
    dump = lab_string_dump()
    for lang in ("en", "fr", "zh"):
        run_lang(b, lang, TXT[lang], dump)
    b.close()

# --- static checks on the built files
docs = DOCS
for prefix in ("", "fr/", "zh/"):
    d = docs / prefix / "tools" / TOOL
    check("static", f"{prefix}tools/{TOOL} has no tests/ folder",
          d.is_dir() and not (d / "tests").exists() and not list(d.glob("test_*")))
    check("static", f"{prefix}tools/{TOOL} has the model, UI, strings and css files",
          all((d / f).is_file() for f in ("violation-markers-lab-model.js", "violation-markers.js",
                                           "violation-markers-strings.js", "violation-markers.css", "index.html")))
en_js = (docs / f"tools/{TOOL}/violation-markers-strings.js").read_text(encoding="utf-8")
fr_js = (docs / f"fr/tools/{TOOL}/violation-markers-strings.js").read_text(encoding="utf-8")
zh_js = (docs / f"zh/tools/{TOOL}/violation-markers-strings.js").read_text(encoding="utf-8")
# UX v2 (2026-12-27): the lab source of truth is lab-src/ in this repo (vendored from the clone,
# which stays read-only); build_site.py prefers it over the clone's tool directory.
lab_src_js = (HERE / "lab-src/violation-markers-strings.js").read_text(encoding="utf-8")
check("static", "the EN lab uses the lab-src strings module (DEFAULT_LANG=en)",
      en_js == lab_src_js and 'DEFAULT_LANG = "en"' in en_js)
check("static", "the FR lab uses the i18n/fr strings copy (DEFAULT_LANG=fr)",
      fr_js == (HERE / "i18n/fr/violation-markers-strings.js").read_text(encoding="utf-8") and 'DEFAULT_LANG = "fr"' in fr_js)
check("static", "the ZH lab uses the i18n/zh strings copy (DEFAULT_LANG=zh, STRINGS.zh present)",
      zh_js == (HERE / "i18n/zh/violation-markers-strings.js").read_text(encoding="utf-8")
      and 'DEFAULT_LANG = "zh"' in zh_js and "zh:" in zh_js)
check("static", "examples/wrong/ is not published", not (docs / "examples/wrong").exists())
check("static", "no video, subtitles file, deck or PDF in docs/ (parts/, video.mp4, *.vtt, *.srt, slides*, steps)",
      not [f for f in docs.rglob("*") if f.is_file() and (f.suffix in {".mp4", ".vtt", ".srt", ".pdf", ".pptx"}
           or f.name.startswith("slides") or "parts" in f.relative_to(docs).parts or "steps" in f.relative_to(docs).parts)])
for prefix in ("", "fr/", "zh/"):
    page = (docs / prefix / "index.html").read_text(encoding="utf-8")
    check("static", f"{prefix or 'en/'}index.html has the langs pill, the theme toggle and no root-absolute switcher href",
          'class="langs"' in page and 'id="theme-toggle"' in page
          and not re.search(r'class="lang-switch[^"]*" href="/', page))
cs = importlib.util.spec_from_file_location("check_sentences", HERE / "tools/check_sentences.py")
cs_mod = importlib.util.module_from_spec(cs)
cs.loader.exec_module(cs_mod)
check("static", "EN, FR and ZH have the same number of sentences in every slide (tools/check_sentences.py)",
      cs_mod.main(["--teacher", str(args.teacher)]) == 0)
parity = subprocess.run([sys.executable, str(HERE / "tools/check_section_parity.py"), str(DOCS)],
                        capture_output=True, text=True)
check("static", "EN, FR and ZH shells carry the same major sections incl. Track A and quiz (tools/check_section_parity.py)",
      parity.returncode == 0,
      " | ".join((parity.stdout + parity.stderr).strip().splitlines()[-2:]) if parity.returncode else "")

ext = []
for f in list(docs.rglob("*.css")) + list(docs.rglob("*.js")) + list(docs.rglob("*.html")):
    s = f.read_text(encoding="utf-8", errors="ignore")
    ext += [f"{f.relative_to(docs)}: {m}" for m in re.findall(r"@import\s+url\(\s*[\"']?https?://[^)\s]+|<(?:script|link|img)[^>]+(?:src|href)=[\"']https?://[^\"']+|fonts\.(?:googleapis|gstatic)\.com", s)
            if "rel=\"alternate\"" not in m]
check("static", "no external stylesheet, script, image or font reference in docs/", not ext, "; ".join(ext[:3]))

w = max(len(r[1]) for r in rows)
bad = [r for r in rows if not r[2]]
for lang, what, ok in rows:
    print(f"{lang:6} {what.ljust(w)}  {'ok' if ok else 'FAIL'}")
for lang in ("en", "fr", "zh", "static"):
    mine = [r for r in rows if r[0] == lang]
    print(f"[{lang}] {len(mine)} checks, {sum(1 for r in mine if not r[2])} failed")
print(f"\n{len(rows)} checks, {len(bad)} failed")
sys.exit(1 if bad else 0)
