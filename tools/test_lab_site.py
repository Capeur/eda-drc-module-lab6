#!/usr/bin/env python3
"""Browser test of the BUILT site's lab (DRC violations, Lab 06), in English and French.

It is the course's own platform/tools/violation-markers/tests/test_lab_playwright.py (same learner actions, same
cases: every challenge passes when solved with the real controls, and never on page load, from Start, from Reset,
from the study reveal, from a wrong instance, from a partial or overshooting edit, or after an edit made on a run's
result; the script's numbers — count 3 with rule_id column [W.M1, S.M1, E.VIA_M2], types [width, space, enclosure],
count 2 after widening D, count 1 after widening D and moving B, count 0 on the boolean-excluded example; the
pipeline stepper, record inspector and live type tally widgets as pure views; the N+1/N-1 ban scan; the M1 layer
colour; the mobile 390x844 touch pass) run against docs/ and docs/fr/. The actions use element ids, so they are
identical in both languages; every expected word comes from the BUILT lab's own strings module (dumped via node),
so the French run clicks and asserts exactly what the French copy declares. The French lab keeps the decimal point
and the identifiers (rule ids, field names, layer names).

    python3 /home/capeur/.vibe/skills/lesson-animator/scripts/serve.py docs 8090      # from this repo's root, in another shell
    python3 tools/test_lab_site.py [--base http://127.0.0.1:8090] [--lang en|fr|both] [--headed]

Also per language: html lang, window.__lab.lang, no console error, failed request, HTTP error or request outside the
site. Needs: pip install playwright pillow && python3 -m playwright install chromium
"""
from __future__ import annotations

import argparse
import io
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser()
ap.add_argument("--base", default="http://127.0.0.1:8090")
ap.add_argument("--lang", choices=["en", "fr", "both"], default="both")
ap.add_argument("--docs", default=HERE / "docs", type=Path)
ap.add_argument("--headed", action="store_true")
args = ap.parse_args()
BASE = args.base.rstrip("/")
DOCS = args.docs.resolve()
TOOL = "violation-markers"

LANGS = {"en": {"prefix": "", "html_lang": "en"}, "fr": {"prefix": "fr/", "html_lang": "fr"}}


def fill(tpl: str, mapping: dict) -> str:
    return re.sub(r"\{(\w+)\}", lambda m: str(mapping.get(m.group(1), "")), tpl)


def dump_built(lang: str) -> dict:
    """The built lab's model ids and the strings of its own language block (via node)."""
    d = DOCS / LANGS[lang]["prefix"] / "tools" / TOOL
    code = (
        "const M = await import(process.argv[1]);"
        "const S = await import(process.argv[2]);"
        "console.log(JSON.stringify({ids: M.CHALLENGE_IDS, instances: M.INSTANCE_IDS,"
        " defaultLang: S.DEFAULT_LANG, strings: S.STRINGS}));"
    )
    proc = subprocess.run(["node", "--input-type=module", "-e", code,
                           (d / "violation-markers-lab-model.js").as_uri(),
                           (d / "violation-markers-strings.js").as_uri()],
                          capture_output=True, text=True, timeout=60)
    if proc.returncode != 0:
        raise RuntimeError(f"node dump failed for {d}: {proc.stderr[:800]}")
    meta = json.loads(proc.stdout)
    meta["S"] = meta["strings"][lang]
    return meta


rows: list[tuple[str, str, str, bool]] = []


def record(lang: str, cid: str, name: str, ok: bool, detail: str = ""):
    rows.append((lang, cid, name + (f" ({detail})" if detail and not ok else ""), bool(ok)))


def run_lang(b, lang: str) -> None:
    meta = dump_built(lang)
    CHALLENGES = meta["ids"]
    S = meta["S"]
    BTN = S["buttons"]
    T = LANGS[lang]
    url = f"{BASE}/{T['prefix']}tools/{TOOL}/index.html"

    pg = b.new_page(viewport={"width": 1400, "height": 3000})
    errors: list[str] = []
    pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    pg.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
    pg.on("requestfailed", lambda r: errors.append(f"requestfailed: {r.url}"))
    pg.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)
    pg.on("request", lambda r: errors.append(f"external: {r.url}") if not r.url.startswith((BASE, "data:", "blob:")) else None)
    pg.goto(url, wait_until="load")
    pg.wait_for_function("() => window.__lab !== undefined", timeout=10000)

    def status() -> str:
        return pg.inner_text("#chal-status")

    def start(cid: str):
        pg.select_option("#chal-sel", cid)
        pg.click("#btn-start")

    def check() -> str:
        pg.click("#btn-check")
        return status()

    def state() -> dict:
        return pg.evaluate("() => window.__lab.state()")

    def count_badge() -> str:
        return pg.inner_text("#count-badge")

    def table_rows() -> list:
        return pg.eval_on_selector_all(
            "#marker-table tbody tr",
            "els => els.map(e => [...e.querySelectorAll('td')].map(td => td.textContent.trim()))")

    def click_chip(cx: float, cy: float):
        pt = pg.evaluate(
            """([cx, cy]) => {
                const c = document.querySelector('#board');
                const r = c.getBoundingClientRect();
                const st = window.__lab.state();
                const p = window.__lab.model.chipToCanvas(st.design.chip, cx, cy, c.clientWidth, c.clientHeight);
                return { x: r.left + p.x, y: r.top + p.y };
            }""", [cx, cy])
        pg.mouse.click(pt["x"], pt["y"])

    def fresh_page():
        pg.goto(url, wait_until="load")
        pg.wait_for_function("() => window.__lab !== undefined", timeout=10000)

    # ---------- 0. page structure ----------
    record(lang, "page", "html lang attribute", pg.get_attribute("html", "lang") == T["html_lang"])
    record(lang, "page", "window.__lab.lang is the page language", pg.evaluate("() => window.__lab.lang") == lang,
           pg.evaluate("() => window.__lab.lang"))
    opts = pg.eval_on_selector_all("#chal-sel option", "els => els.map(e => e.value)")
    record(lang, "page", "page has the 9 model challenges", opts == CHALLENGES, f"options={opts}")
    record(lang, "page", "count badge idle on load", count_badge() == S["table"]["countNone"], count_badge())
    record(lang, "page", "Check disabled on load", pg.eval_on_selector("#btn-check", "e => e.disabled") is True)
    record(lang, "page", "marker table shows the no-run message on load",
           S["table"]["noRun"] in pg.inner_text("#marker-table-wrap"))
    record(lang, "page", "collected is null on load (setup never ran the task)", state()["collected"] is None)
    record(lang, "page", "hero title and reset button come from the strings module",
           pg.inner_text("#lab-title") == S["hero"]["title"] and pg.inner_text("#btn-reset") == BTN["reset"],
           f"{pg.inner_text('#lab-title')} / {pg.inner_text('#btn-reset')}")

    # ---------- 1. nothing passes on load / Start / Reset / reveal ----------
    for cid in CHALLENGES:
        pg.select_option("#chal-sel", cid)
        record(lang, cid, "load-no-pass (Check disabled)", pg.eval_on_selector("#btn-check", "e => e.disabled") is True)
    for cid in CHALLENGES:
        start(cid)
        st = state()
        s = check()
        record(lang, cid, "start-no-pass", s != S["status"]["pass"] and st["collected"] is None, f'status="{s}"')
    record(lang, "page", "progress still 0 after the Start loop",
           fill(S["status"]["cleared"], {"n": 0, "total": 9}) in pg.inner_text("#chal-progress"),
           pg.inner_text("#chal-progress"))
    for cid in CHALLENGES:
        start(cid)
        pg.click("#btn-reset")
        s = check()
        record(lang, cid, "preset-no-pass (Reset)", s != S["status"]["pass"] and state()["collected"] is None, f'status="{s}"')
    for cid in CHALLENGES:
        start(cid)
        pg.click("#btn-reveal")
        st = state()
        s = check()
        record(lang, cid, "reveal-no-pass",
               s != S["status"]["pass"] and st["revealed"] is True and st["collected"] is None, f'status="{s}"')
    record(lang, "page", "reveal shows the study banner + reference rows",
           S["table"]["studyBanner"] in pg.inner_text("#marker-table-wrap") and len(table_rows()) == 3)
    start("collect-run")
    pg.click("#btn-reveal")
    pg.click('[data-move="1,0"]')
    st = state()
    s = check()
    record(lang, "collect-run", "reveal-plus-edit-no-pass", s != S["status"]["pass"] and st["revealed"] is True, f'status="{s}"')

    # ---------- 2. positives through real DOM actions ----------
    start("collect-run")
    pg.click("#btn-collect")
    s = check()
    rows_ = table_rows()
    record(lang, "collect-run", "positive", s == S["status"]["pass"], s)
    record(lang, "collect-run", "count badge shows 3 after Collect",
           count_badge() == fill(S["table"]["countBadge"], {"n": 3}), count_badge())
    record(lang, "collect-run", "marker table has 3 rows with rule_id column [W.M1, S.M1, E.VIA_M2]",
           [r[1] for r in rows_] == ["W.M1", "S.M1", "E.VIA_M2"], str([r[1] for r in rows_]))
    record(lang, "collect-run", "type column reads [width, space, enclosure]",
           [r[2] for r in rows_] == ["width", "space", "enclosure"], str([r[2] for r in rows_]))

    start("marker-order")
    pg.click("#btn-collect")
    record(lang, "marker-order", "positive", check() == S["status"]["pass"], status())

    start("marker-schemas")
    pg.click("#btn-collect")
    s = check()
    rows_ = table_rows()
    record(lang, "marker-schemas", "positive", s == S["status"]["pass"], s)
    record(lang, "marker-schemas", "width row carries value 1 / limit 3, detail absent",
           rows_[0][4] == "1" and rows_[0][5] == S["table"]["absent"] and rows_[0][6] == "3", str(rows_[0]))
    record(lang, "marker-schemas", "space row carries value 1 / limit 2",
           rows_[1][4] == "1" and rows_[1][6] == "2", str(rows_[1]))
    record(lang, "marker-schemas", "enclosure row carries no value, detail null, limit 1",
           rows_[2][4] == S["table"]["absent"] and rows_[2][5] == S["table"]["detailNull"] and rows_[2][6] == "1",
           str(rows_[2]))

    start("boolean-stays-out")
    pg.click("#btn-collect")
    s = check()
    rows_ = table_rows()
    record(lang, "boolean-stays-out", "positive", s == S["status"]["pass"], s)
    record(lang, "boolean-stays-out", "no row has type boolean (count stays 3)",
           all(r[2] != "boolean" for r in rows_) and len(rows_) == 3, str([r[2] for r in rows_]))

    start("deck-order-trap")
    pg.click('[data-instance="ex_collect_order"]')
    record(lang, "deck-order-trap", "example load switches the layout", state()["instanceId"] == "ex_collect_order")
    pg.click("#btn-collect")
    s = check()
    rows_ = table_rows()
    record(lang, "deck-order-trap", "positive", s == S["status"]["pass"], s)
    record(lang, "deck-order-trap", "first row is still the width record on the collect-order example",
           rows_[0][2] == "width" and rows_[0][1] == "W.M1", str(rows_[0]))

    start("boolean-excluded")
    pg.click('[data-instance="ex_boolean_excluded"]')
    pg.click("#btn-collect")
    s = check()
    record(lang, "boolean-excluded", "positive", s == S["status"]["pass"], s)
    record(lang, "boolean-excluded", "count badge shows 0 and the table is empty",
           count_badge() == fill(S["table"]["countBadge"], {"n": 0}) and S["table"]["empty"] in pg.inner_text("#marker-table-wrap"),
           count_badge())

    start("fix-width-by-hand")
    pg.click('[data-shape="D"]')
    pg.click('[data-resize="right,1"]')
    pg.click('[data-resize="right,1"]')
    pg.click("#btn-collect")
    s = check()
    rows_ = table_rows()
    record(lang, "fix-width-by-hand", "positive", s == S["status"]["pass"], s)
    record(lang, "fix-width-by-hand", "count drops to 2 with rows [S.M1, E.VIA_M2]",
           count_badge() == fill(S["table"]["countBadge"], {"n": 2}) and [r[1] for r in rows_] == ["S.M1", "E.VIA_M2"],
           f"{count_badge()} {[r[1] for r in rows_]}")

    start("fix-two-by-hand")
    pg.click('[data-shape="D"]')
    pg.click('[data-resize="right,1"]')
    pg.click('[data-resize="right,1"]')
    pg.click('[data-shape="B"]')
    pg.click('[data-move="1,0"]')
    pg.click("#btn-collect")
    s = check()
    rows_ = table_rows()
    record(lang, "fix-two-by-hand", "positive", s == S["status"]["pass"], s)
    record(lang, "fix-two-by-hand", "count drops to 1 with the single E.VIA_M2 row",
           count_badge() == fill(S["table"]["countBadge"], {"n": 1}) and [r[1] for r in rows_] == ["E.VIA_M2"],
           f"{count_badge()} {[r[1] for r in rows_]}")

    start("recollect-after-edit")
    pg.click("#btn-collect")
    record(lang, "recollect-after-edit", "table filled after first Collect", len(table_rows()) == 3)
    pg.click('[data-move="1,0"]')
    st = state()
    record(lang, "recollect-after-edit", "edit after Collect cancels the run (badge cleared, table cleared)",
           count_badge() == S["table"]["countNone"] and st["collected"] is None and st["runsCancelled"] == 1
           and S["table"]["noRun"] in pg.inner_text("#marker-table-wrap"),
           f"{count_badge()} runsCancelled={st['runsCancelled']}")
    s0 = check()
    record(lang, "recollect-after-edit", "check between edit and re-collect fails", s0 != S["status"]["pass"], s0)
    pg.click("#btn-collect")
    record(lang, "recollect-after-edit", "positive", check() == S["status"]["pass"], status())

    # ---------- 3. negatives through the DOM ----------
    start("deck-order-trap")
    pg.click("#btn-collect")
    record(lang, "deck-order-trap", "negative: wrong instance", check() != S["status"]["pass"], status())
    start("boolean-excluded")
    pg.click("#btn-collect")
    record(lang, "boolean-excluded", "negative: wrong instance", check() != S["status"]["pass"], status())
    start("collect-run")
    pg.click('[data-instance="ex_equal_limit"]')
    pg.click("#btn-collect")
    record(lang, "collect-run", "negative: wrong count (equal-limit counts 0)", check() != S["status"]["pass"], status())
    start("fix-width-by-hand")
    pg.click('[data-shape="D"]')
    pg.click('[data-resize="right,1"]')
    pg.click("#btn-collect")
    record(lang, "fix-width-by-hand", "negative: partial edit", check() != S["status"]["pass"], status())
    start("fix-width-by-hand")
    pg.click("#btn-collect")
    record(lang, "fix-width-by-hand", "negative: no edit", check() != S["status"]["pass"], status())
    start("fix-two-by-hand")
    pg.click('[data-shape="D"]')
    pg.click('[data-resize="right,1"]')
    pg.click('[data-resize="right,1"]')
    pg.click("#btn-collect")
    record(lang, "fix-two-by-hand", "negative: half edit", check() != S["status"]["pass"], status())
    start("fix-two-by-hand")
    pg.click('[data-shape="D"]')
    pg.click('[data-resize="right,1"]')
    pg.click('[data-resize="right,1"]')
    pg.click('[data-shape="B"]')
    pg.click('[data-move="1,0"]')
    pg.click('[data-move="1,0"]')
    pg.click("#btn-collect")
    record(lang, "fix-two-by-hand", "negative: overshoot (B+2 re-violates)", check() != S["status"]["pass"], status())
    start("recollect-after-edit")
    pg.click('[data-move="1,0"]')
    pg.click("#btn-collect")
    record(lang, "recollect-after-edit", "negative: no cancel", check() != S["status"]["pass"], status())

    # ---------- 4. check() purity ----------
    start("collect-run")
    pg.click("#btn-collect")
    before_state = state()
    before_metrics = pg.inner_text("#metrics-lines")
    check()
    record(lang, "collect-run", "check() is pure: state identical before/after", state() == before_state)
    record(lang, "collect-run", "check() is pure: metrics identical before/after",
           pg.inner_text("#metrics-lines") == before_metrics)

    # ---------- 5. pedagogy widgets (pure views) ----------
    fresh_page()
    W = S["widgets"]
    st0 = state()
    record(lang, "widgets", "stepper starts at step 0", W["pipeline"]["step0"] in pg.inner_text("#wf-step-label"),
           pg.inner_text("#wf-step-label"))
    tally0 = pg.inner_text("#wf-tally-bar")
    record(lang, "widgets", "tally on the canonical chip is WIDTH 1 / SPACE 1 / ENCLOSURE 1 / TOTAL 3",
           all(W["tally"][k] in tally0 for k in ("width", "space", "enclosure", "total"))
           and tally0.count("1") >= 3 and "3" in tally0, tally0.replace("\n", " "))
    pg.click("#wf-next")
    lab1 = pg.inner_text("#wf-step-label")
    pg.click("#wf-next")
    lab2 = pg.inner_text("#wf-step-label")
    pg.click("#wf-next")
    lab3 = pg.inner_text("#wf-step-label")
    chips = pg.eval_on_selector_all("#wf-step-chips .chip", "els => els.map(e => e.textContent.trim())")
    record(lang, "widgets", "stepper step 1 shows the width record",
           W["pipeline"]["types"]["width"] in lab1 and "W.M1" in pg.inner_text("#wf-step-chips"), lab1)
    record(lang, "widgets", "stepper step 2 adds the space record",
           W["pipeline"]["types"]["space"] in lab2 and "S.M1" in pg.inner_text("#wf-step-chips"), lab2)
    record(lang, "widgets", "stepper step 3 shows all three records",
           [c.split(" ")[0] for c in chips] == ["W.M1", "S.M1", "E.VIA_M2"], str(chips))
    record(lang, "widgets", "stepper state is UI-only (model state untouched)",
           state() == st0 and pg.evaluate("() => window.__lab.ui.stepperStep") == 3)
    pg.click("#wf-prev")
    record(lang, "widgets", "stepper Prev goes back to step 2",
           pg.evaluate("() => window.__lab.ui.stepperStep") == 2
           and "S.M1" in pg.inner_text("#wf-step-chips") and "E.VIA_M2" not in pg.inner_text("#wf-step-chips"))
    pg.click("#wf-replay")
    pg.wait_for_timeout(2600)
    record(lang, "widgets", "stepper Replay walks to step 3", pg.evaluate("() => window.__lab.ui.stepperStep") == 3)
    pg.click("#wf-step-chips .chip:nth-child(3)")
    insp = pg.inner_text("#wf-inspector")
    record(lang, "widgets", "inspector shows the enclosure record's own fields",
           "E.VIA_M2" in insp and "inner" in insp and "outer_layer" in insp and "inner_layer" in insp and "detail" in insp,
           insp.replace("\n", " | ")[:300])
    record(lang, "widgets", "inspector notes the missing value field and the null detail",
           W["inspector"]["noValueNote"] in insp and W["inspector"]["detailNullNote"] in insp)
    record(lang, "widgets", "inspector highlights the record's shapes (ui.inspected set)",
           pg.evaluate("() => window.__lab.ui.inspected") == {"where": "stepper", "index": 2})
    record(lang, "widgets", "inspector interactions leave the model state untouched", state() == st0)
    pg.click("#btn-collect")
    pg.click("#marker-table tbody tr:nth-child(1)")
    insp1 = pg.inner_text("#wf-inspector")
    record(lang, "widgets", "inspector on a table row shows the width record's fields",
           "W.M1" in insp1 and "value" in insp1 and "limit" in insp1
           and pg.evaluate("() => window.__lab.ui.inspected") == {"where": "table", "index": 0},
           insp1.replace("\n", " | ")[:200])
    pg.click('[data-instance="ex_boolean_excluded"]')
    tally_txt = pg.inner_text("#wf-tally-bar")
    record(lang, "widgets", "tally goes all-zero on the boolean-excluded example",
           tally_txt.count("0") >= 4 and "1" not in tally_txt.replace(W["tally"]["total"], ""), tally_txt.replace("\n", " "))
    pg.click('[data-instance="canonical"]')
    pg.click('[data-shape="D"]')
    pg.click('[data-resize="right,1"]')
    pg.click('[data-resize="right,1"]')
    tally_txt = pg.inner_text("#wf-tally-bar")
    record(lang, "widgets", "tally follows the edit (WIDTH 0, TOTAL 2 after widening D)",
           "0" in tally_txt and "2" in tally_txt, tally_txt.replace("\n", " "))
    record(lang, "widgets", "titles rendered from the strings module",
           W["pipeline"]["title"] in pg.inner_text("#wf-stepper")
           and W["inspector"]["title"] in pg.inner_text("#wf-inspector")
           and W["tally"]["title"] in pg.inner_text("#wf-tally"))

    # ---------- 6. N+1 / N-1 ban scan ----------
    fresh_page()
    btn_texts = pg.eval_on_selector_all("button", "els => els.map(e => e.textContent.trim())")
    upstream_bar = {"Deck", "Width", "Space", "Enclosure", "Boolean", "Markers", "Multi-layer", "Engine", "Reset"}
    leaked = [t for t in btn_texts if t in upstream_bar]
    record(lang, "ban", "no upstream action-bar buttons (Deck/Width/Space/Enclosure/Boolean/Markers/Multi-layer/Engine)",
           not leaked, str(leaked))
    body = pg.inner_text("body")
    record(lang, "ban", "no ok= engine line and no GOLDENS tally anywhere", "ok=" not in body and "GOLDENS" not in body)
    expected_labels = set(BTN["resize"].values()) | set(BTN["move"].values()) | {
        BTN["collect"], BTN["reset"], BTN["reveal"], BTN["start"], BTN["restart"], BTN["check"],
        BTN["hint"], BTN["hideHint"], BTN["next"],
    } | set(BTN["examples"].values()) | {"A", "B", "D", "C", "V"} | {
        W["pipeline"]["prev"], W["pipeline"]["next"], W["pipeline"]["replay"],
    }
    # the Light/Dark toggle injected in the lab header by build_site.py is part of the Lab 06 page too
    expected_labels |= set(pg.eval_on_selector("#theme-toggle", "e => [e.dataset.dark, e.dataset.light, e.textContent.trim()]"))
    extra = [t for t in btn_texts if t and t not in expected_labels and not t.startswith("✓")]
    record(lang, "ban", "action button labels are exactly the Lab 06 set (no foreign widgets)", not extra, str(extra))

    # ---------- 7. canvas: click selects a shape; M1 layer colour ----------
    fresh_page()
    click_chip(18.5, 5)
    record(lang, "canvas", "canvas click selects shape D", state()["selected"] == "D", state()["selected"])
    px = pg.evaluate(
        """() => {
            const c = document.querySelector('#board');
            const r = c.getBoundingClientRect();
            const dpr = c.width / r.width;
            const st = window.__lab.state();
            const p = window.__lab.model.chipToCanvas(st.design.chip, 4, 3, c.clientWidth, c.clientHeight);
            const d = c.getContext('2d').getImageData(Math.round(p.x * dpr), Math.round(p.y * dpr), 1, 1).data;
            return [d[0], d[1], d[2]];
        }""")
    exp = [round(0.35 * c + 0.65 * bg) for c, bg in zip((42, 111, 151), (247, 245, 240))]
    ok = all(abs(a - b) <= 14 for a, b in zip(px, exp)) and px[2] > px[0]
    record(lang, "canvas", "colour: M1 shape A drawn in the layer blue", ok, f"pixel={px} expected~{exp}")

    # ---------- 8. mobile 390x844 touch pass ----------
    mob = b.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    mob_errs: list[str] = []
    mob.on("pageerror", lambda e: mob_errs.append(str(e)))
    mob.goto(url, wait_until="load")
    mob.wait_for_function("() => window.__lab !== undefined", timeout=10000)
    overflow = mob.evaluate("() => document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth")
    record(lang, "mobile", "no horizontal overflow at 390x844", overflow <= 1, f"overflow={overflow}px")
    box = mob.locator("#btn-collect").bounding_box()
    record(lang, "mobile", "Collect button has a >=44px touch target", box and box["height"] >= 44, str(box))
    cbox = mob.locator("#board").bounding_box()
    record(lang, "mobile", "board canvas fully visible (width >= 280)", cbox and cbox["width"] >= 280, str(cbox))
    mob.select_option("#chal-sel", "collect-run")
    mob.tap("#btn-start")
    mob.tap("#btn-collect")
    record(lang, "mobile", "tap Collect works",
           mob.inner_text("#count-badge") == fill(S["table"]["countBadge"], {"n": 3}), mob.inner_text("#count-badge"))
    mob.tap("#btn-check")
    record(lang, "mobile", "challenge passes by touch", mob.inner_text("#chal-status") == S["status"]["pass"],
           mob.inner_text("#chal-status"))
    record(lang, "mobile", "no pageerrors", not mob_errs, "; ".join(mob_errs[:3]))
    mob.close()

    # ---------- 9. no console / network errors on the desktop session ----------
    record(lang, "page", "no console/page/request errors", not errors, "; ".join(errors[:5]))
    pg.close()


with sync_playwright() as p:
    b = p.chromium.launch(headless=not args.headed)
    for lang in (["en", "fr"] if args.lang == "both" else [args.lang]):
        run_lang(b, lang)
    b.close()

fails = sum(1 for r in rows if not r[3])
for lang, cid, name, good in rows:
    print(f"{lang:3} {'ok  ' if good else 'FAIL'}  {cid:<22} {name}")
for lang in sorted({r[0] for r in rows}):
    mine = [r for r in rows if r[0] == lang]
    bad = sum(1 for r in mine if not r[3])
    print(f"\n[{lang}] {len(mine) - bad} ok, {bad} FAIL")
print(f"\n{len(rows) - fails} ok, {fails} FAIL in all")
sys.exit(1 if fails else 0)
