#!/usr/bin/env python3
"""Browser test of the BUILT site's lab (DRC violations, Lab 06), in English, French and Chinese — UX v2.

UX v2 (2026-12-27, "Interactive Lab UX v2" standing rule): direct canvas manipulation (click/tap
select, pointer-drag move with integer grid snap, edge/corner handle resize, Arrow / Shift+Arrow
keyboard nudging) replaces the old SELECT/MOVE/RESIZE button rows; a clickable 5-step difficulty
bar (1 Warm-up -> 5 Sign-off) + a Sandbox toggle replaces the 9-item dropdown and the
Start/Check/Next ceremony; pressing Collect both runs the collect pipeline and evaluates the
active challenge; Collect / Reset / Hint are the only visible action controls (presets dropdown +
Study reveal live inside Sandbox mode only).

Cases per language: every challenge passes when solved with the real controls (drag, handle-drag,
keyboard) and never on page load, from a step click, from Reset, from the Sandbox (preset or
Study reveal), from a wrong or partial or overshooting edit, or after an edit made on a run's
result (edit-after-collect cancels the run and downgrades the status); the script's numbers —
count 3 with rule_id column [W.M1, S.M1, E.VIA_M2] on the canonical chip, count 2 after one clean
fix, the equal-limit boundary (strict <), E.VIA_M2 cleared cleanly, count 0 at sign-off; the
pipeline stepper, record inspector and live type tally widgets as pure views; the N+1/N-1 ban
scan; the no-GOLDENS-import scan; the M1 layer colour; the mobile 390x844 touch pass. The actions
use element ids and the window.__lab helpers, so they are identical in all languages; every
expected word comes from the BUILT lab's own strings module (dumped via node), so each language
run clicks and asserts exactly what its own copy declares.

    python3 /home/capeur/.vibe/skills/lesson-animator/scripts/serve.py docs 8090      # from this repo's root, in another shell
    python3 tools/test_lab_site.py [--base http://127.0.0.1:8090] [--lang en|fr|zh|all] [--headed]

Also per language: html lang, window.__lab.lang, no console error, failed request, HTTP error or request outside the
site. Needs: pip install playwright pillow && python3 -m playwright install chromium
"""
from __future__ import annotations

import argparse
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
ap.add_argument("--lang", choices=["en", "fr", "zh", "all"], default="all")
ap.add_argument("--docs", default=HERE / "docs", type=Path)
ap.add_argument("--headed", action="store_true")
args = ap.parse_args()
BASE = args.base.rstrip("/")
DOCS = args.docs.resolve()
TOOL = "violation-markers"

LANGS = {
    "en": {"prefix": "", "html_lang": "en"},
    "fr": {"prefix": "fr/", "html_lang": "fr"},
    "zh": {"prefix": "zh/", "html_lang": "zh"},
}


def fill(tpl: str, mapping: dict) -> str:
    return re.sub(r"\{(\w+)\}", lambda m: str(mapping.get(m.group(1), "")), tpl)


def dump_built(lang: str) -> dict:
    """The built lab's model ids and the strings of its own language block (via node)."""
    d = DOCS / LANGS[lang]["prefix"] / "tools" / TOOL
    code = (
        "const M = await import(process.argv[1]);"
        "const S = await import(process.argv[2]);"
        "console.log(JSON.stringify({ids: M.CHALLENGE_IDS, instances: M.INSTANCE_IDS,"
        " levels: Object.fromEntries(M.CHALLENGES.map(c => [c.id, c.level])),"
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
    LEVELS = meta["levels"]
    S = meta["S"]
    BTN = S["buttons"]
    T = LANGS[lang]
    url = f"{BASE}/{T['prefix']}tools/{TOOL}/index.html"
    N = len(CHALLENGES)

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

    def state() -> dict:
        return pg.evaluate("() => window.__lab.state()")

    def count_badge() -> str:
        return pg.inner_text("#count-badge")

    def progress() -> str:
        return pg.inner_text("#chal-progress")

    def table_rows() -> list:
        return pg.eval_on_selector_all(
            "#marker-table tbody tr",
            "els => els.map(e => [...e.querySelectorAll('td')].map(td => td.textContent.trim()))")

    def shape(id_: str) -> dict:
        return next(s for s in state()["design"]["shapes"] if s["id"] == id_)

    def chip_pt(cx: float, cy: float) -> dict:
        return pg.evaluate("([x, y]) => window.__lab.chipToClient(x, y)", [cx, cy])

    def click_chip(cx: float, cy: float):
        pt = chip_pt(cx, cy)
        pg.mouse.click(pt["x"], pt["y"])

    def drag_chip(x0: float, y0: float, x1: float, y1: float):
        a, c = chip_pt(x0, y0), chip_pt(x1, y1)
        pg.mouse.move(a["x"], a["y"])
        pg.mouse.down()
        pg.mouse.move(c["x"], c["y"], steps=8)
        pg.mouse.up()

    def handle_pt(handle: str) -> dict:
        return pg.evaluate("h => window.__lab.handleToClient(h)", handle)

    def drag_handle(handle: str, tx: float, ty: float):
        """Drag a selection handle so the pointer ends over chip point (tx, ty)."""
        a = handle_pt(handle)
        c = chip_pt(tx, ty)
        pg.mouse.move(a["x"], a["y"])
        pg.mouse.down()
        pg.mouse.move(c["x"], c["y"], steps=8)
        pg.mouse.up()

    def key(k: str, times: int = 1):
        pg.locator("#board").focus()
        for _ in range(times):
            pg.keyboard.press(k)

    def step(cid: str):
        pg.click(f'[data-step="{cid}"]')

    def collect() -> str:
        pg.click("#btn-collect")
        return status()

    def fresh_page():
        pg.goto(url, wait_until="load")
        pg.wait_for_function("() => window.__lab !== undefined", timeout=10000)

    # ---------- 0. page structure (UX v2 chrome) ----------
    record(lang, "page", "html lang attribute", pg.get_attribute("html", "lang") == T["html_lang"])
    record(lang, "page", "window.__lab.lang is the page language", pg.evaluate("() => window.__lab.lang") == lang,
           pg.evaluate("() => window.__lab.lang"))
    step_ids = pg.eval_on_selector_all("#step-bar .step[data-step]", "els => els.map(e => e.dataset.step)")
    record(lang, "page", "step bar lists the 5 model challenges in order", step_ids == CHALLENGES, str(step_ids))
    record(lang, "page", "Sandbox toggle exists", pg.locator("#sandbox-toggle").count() == 1)
    record(lang, "page", "old ceremony controls are gone (no chal-sel/btn-start/btn-check/btn-next)",
           pg.locator("#chal-sel").count() == 0 and pg.locator("#btn-start").count() == 0
           and pg.locator("#btn-check").count() == 0 and pg.locator("#btn-next").count() == 0)
    record(lang, "page", "old SELECT/MOVE/RESIZE button rows are gone (no data-shape/data-move/data-resize)",
           pg.locator("[data-shape]").count() == 0 and pg.locator("[data-move]").count() == 0
           and pg.locator("[data-resize]").count() == 0 and pg.locator("[data-instance]").count() == 0)
    record(lang, "page", "count badge idle on load", count_badge() == S["table"]["countNone"], count_badge())
    record(lang, "page", "marker table shows the no-run message on load",
           S["table"]["noRun"] in pg.inner_text("#marker-table-wrap"))
    record(lang, "page", "collected is null on load (setup never ran the task)", state()["collected"] is None)
    record(lang, "page", "hero title and Collect/Reset labels come from the strings module",
           pg.inner_text("#lab-title") == S["hero"]["title"]
           and pg.inner_text("#btn-collect") == BTN["collect"] and pg.inner_text("#btn-reset") == BTN["reset"])
    record(lang, "page", "warm-up is the active step on load and its goal line shows",
           pg.inner_text("#goal-line") == S["challenges"]["warm-up"]["goal"]
           and "on" in (pg.get_attribute('[data-step="warm-up"]', "class") or ""))
    record(lang, "page", "status idle on load", status() == S["status"]["idle"], status())
    record(lang, "page", "progress 0/N on load",
           progress() == fill(S["status"]["cleared"], {"n": 0, "total": N}), progress())
    record(lang, "page", "Sandbox extras (presets + Study reveal) hidden on load",
           pg.eval_on_selector("#sandbox-extras", "e => e.hidden") is True)
    record(lang, "page", "board hint line rendered from the strings module",
           pg.inner_text("#board-hint") == S["boardHint"])

    # ---------- 1. anti-gaming: nothing passes without genuine work ----------
    for cid in CHALLENGES:
        step(cid)
        st = state()
        record(lang, cid, "step-click-no-pass (chip loaded, no run)",
               status() != S["status"]["pass"] and st["collected"] is None, f'status="{status()}"')
    record(lang, "page", "progress still 0 after the step loop",
           progress() == fill(S["status"]["cleared"], {"n": 0, "total": N}), progress())
    for cid in CHALLENGES:
        step(cid)
        pg.click("#btn-reset")
        record(lang, cid, "reset-no-pass", status() != S["status"]["pass"] and state()["collected"] is None,
               f'status="{status()}"')
    # Sandbox: collects never evaluate a challenge; presets and the Study reveal never pass anything
    pg.click("#sandbox-toggle")
    record(lang, "sandbox", "sandbox toggle on: status + extras visible",
           status() == S["status"]["sandbox"] and pg.eval_on_selector("#sandbox-extras", "e => e.hidden") is False
           and pg.locator("#preset-select").count() == 1 and pg.locator("#btn-reveal").count() == 1,
           status())
    record(lang, "sandbox", "Hint hidden in Sandbox", pg.eval_on_selector("#btn-hint", "e => e.hidden") is True)
    s = collect()
    record(lang, "sandbox", "sandbox Collect runs the pipeline but evaluates NO challenge",
           s == S["status"]["sandboxRun"] and state()["collected"] is not None
           and progress() == fill(S["status"]["cleared"], {"n": 0, "total": N}), s)
    pg.select_option("#preset-select", "ex_touching")
    record(lang, "sandbox", "preset dropdown loads another instance (fresh workspace)",
           state()["instanceId"] == "ex_touching" and state()["collected"] is None)
    s = collect()
    record(lang, "sandbox", "preset collect still passes nothing",
           s != S["status"]["pass"] and progress() == fill(S["status"]["cleared"], {"n": 0, "total": N}), s)
    record(lang, "sandbox", "touching example collects 1 space record (T1–T2 gap 0)",
           len(table_rows()) == 1 and table_rows()[0][1] == "S.M1", str(table_rows()))
    pg.select_option("#preset-select", "canonical")
    pg.click("#btn-reveal")
    st = state()
    record(lang, "sandbox", "Study reveal shows the reference list and taints the attempt",
           st["revealed"] is True and S["table"]["studyBanner"] in pg.inner_text("#marker-table-wrap")
           and len(table_rows()) == 3)
    s = collect()
    record(lang, "sandbox", "reveal + collect passes nothing",
           s != S["status"]["pass"] and progress() == fill(S["status"]["cleared"], {"n": 0, "total": N}), s)
    pg.click("#sandbox-toggle")
    record(lang, "sandbox", "sandbox toggle off: extras hidden, challenge status back",
           pg.eval_on_selector("#sandbox-extras", "e => e.hidden") is True and status() == S["status"]["idle"])

    # ---------- 2. positives through real DOM actions (drag / handle / keyboard) ----------
    # -- 1 Warm-up: press Collect on the canonical chip
    step("warm-up")
    s = collect()
    rows_ = table_rows()
    record(lang, "warm-up", "positive (Collect on the tiny chip)", s == S["status"]["pass"], s)
    record(lang, "warm-up", "count badge shows 3 after Collect",
           count_badge() == fill(S["table"]["countBadge"], {"n": 3}), count_badge())
    record(lang, "warm-up", "marker table rule_id column reads [W.M1, S.M1, E.VIA_M2]",
           [r[1] for r in rows_] == ["W.M1", "S.M1", "E.VIA_M2"], str([r[1] for r in rows_]))
    record(lang, "warm-up", "type column reads [width, space, enclosure]",
           [r[2] for r in rows_] == ["width", "space", "enclosure"], str([r[2] for r in rows_]))
    record(lang, "warm-up", "step marked done + progress 1/N",
           "done" in (pg.get_attribute('[data-step="warm-up"]', "class") or "")
           and progress() == fill(S["status"]["cleared"], {"n": 1, "total": N}), progress())

    # -- 2 Guided: pointer-drag move (integer grid snap) clears S.M1 by moving B one unit right
    step("guided")
    click_chip(13, 3.5)  # select B
    record(lang, "guided", "canvas click selects shape B", state()["selected"] == "B", state()["selected"])
    drag_chip(13, 3.5, 14, 3.5)  # drag B +1 unit in x
    record(lang, "guided", "pointer-drag moves B by exactly one integer grid unit",
           shape("B")["x0"] == 12 and shape("B")["y0"] == 2, str(shape("B")))
    record(lang, "guided", "drag marks the shape as edited by the learner",
           state()["edited"] is True and "B" in state()["touched"], str(state()["touched"]))
    s = collect()
    rows_ = table_rows()
    record(lang, "guided", "positive (one clean fix via drag)", s == S["status"]["pass"], s)
    record(lang, "guided", "count drops to 2 with rows [W.M1, E.VIA_M2]",
           count_badge() == fill(S["table"]["countBadge"], {"n": 2}) and [r[1] for r in rows_] == ["W.M1", "E.VIA_M2"],
           f"{count_badge()} {[r[1] for r in rows_]}")

    # -- 3 Edge case: handle-drag past the limit, keyboard back to exactly the limit
    step("edge-case")
    record(lang, "edge-case", "step loads the equal-limit example",
           state()["instanceId"] == "ex_equal_limit", state()["instanceId"])
    s = collect()
    record(lang, "edge-case", "pristine collect (0 markers) does NOT pass — no boundary crossed yet",
           s != S["status"]["pass"] and state()["collected"]["count"] == 0, s)
    click_chip(2.5, 3.5)  # select E (already the initial selection; click keeps it)
    drag_handle("e", 3, 3.5)  # drag E's east handle one unit left -> width 2 < 3
    record(lang, "edge-case", "handle-drag resizes E's right edge to exactly 3",
           shape("E")["x1"] == 3, str(shape("E")))
    s = collect()
    record(lang, "edge-case", "past-the-limit collect fires W.M2 and does NOT pass",
           s != S["status"]["pass"] and "W.M2" in state()["seenRules"], f'{s} seen={state()["seenRules"]}')
    key("Shift+ArrowRight")  # back to exactly width 3
    record(lang, "edge-case", "Shift+Arrow resizes back to exactly the limit",
           shape("E")["x1"] == 4, str(shape("E")))
    s = collect()
    record(lang, "edge-case", "positive (back at exactly the limit, boundary was crossed)",
           s == S["status"]["pass"], s)

    # -- 4 Multi-rule: keyboard move clears E.VIA_M2 cleanly (V stays inside A)
    step("multi-rule")
    click_chip(9, 10)  # select C
    record(lang, "multi-rule", "canvas click selects shape C", state()["selected"] == "C", state()["selected"])
    key("ArrowDown", 6)  # move C down 6 units -> C wraps V with margin >= 1
    record(lang, "multi-rule", "Arrow keys nudge C down by six integer units",
           shape("C")["y0"] == 2 and shape("C")["y1"] == 6, str(shape("C")))
    s = collect()
    rows_ = table_rows()
    record(lang, "multi-rule", "positive (E.VIA_M2 cleared cleanly)", s == S["status"]["pass"], s)
    record(lang, "multi-rule", "E.VIA_M2 gone, no new marker (rows [W.M1, S.M1])",
           [r[1] for r in rows_] == ["W.M1", "S.M1"], str([r[1] for r in rows_]))

    # -- 5 Sign-off: keyboard-only full resolve to 0 markers
    step("sign-off")
    click_chip(18.5, 5)  # select D
    key("Shift+ArrowRight", 2)  # widen D to 3
    click_chip(13, 3.5)  # select B
    key("ArrowRight")  # B one unit right
    click_chip(9, 10)  # select C
    key("ArrowDown", 6)  # C down around V
    record(lang, "sign-off", "edits applied: D width 3, B moved, C around V",
           shape("D")["x1"] - shape("D")["x0"] == 3 and shape("B")["x0"] == 12 and shape("C")["y0"] == 2,
           f"D={shape('D')} B={shape('B')} C={shape('C')}")
    s = collect()
    record(lang, "sign-off", "positive (0 markers at sign-off)", s == S["status"]["pass"], s)
    record(lang, "sign-off", "count badge shows 0 and the table is empty",
           count_badge() == fill(S["table"]["countBadge"], {"n": 0})
           and S["table"]["empty"] in pg.inner_text("#marker-table-wrap"), count_badge())
    record(lang, "sign-off", "progress N/N after all five",
           progress() == fill(S["status"]["cleared"], {"n": N, "total": N}), progress())

    # ---------- 3. negatives through the DOM ----------
    step("warm-up")
    click_chip(8, 3)  # select A (a point inside A but outside V)
    key("ArrowLeft")  # A one unit left -> S.M1 clears, count 2 != 3
    s = collect()
    record(lang, "warm-up", "negative: edited chip collects != 3", s != S["status"]["pass"], s)

    step("guided")
    s = collect()
    record(lang, "guided", "negative: no edit", s != S["status"]["pass"], s)
    step("guided")
    click_chip(18.5, 5)  # select D
    key("Shift+ArrowRight")  # only +1: width 2 still < 3
    s = collect()
    record(lang, "guided", "negative: partial edit (D still too thin)", s != S["status"]["pass"], s)
    step("guided")
    click_chip(13, 3.5)  # select B
    key("ArrowRight", 2)  # overshoot: B+2 re-violates B–D
    s = collect()
    record(lang, "guided", "negative: overshoot introduces a new marker", s != S["status"]["pass"], s)

    step("edge-case")
    key("Shift+ArrowLeft")  # E past the limit (W.M2 fires)
    collect()
    key("Shift+ArrowRight")  # E back to exactly 3
    click_chip(7.5, 3.5)  # select F
    key("ArrowRight", 5)  # F far right: gap 7 != limit 2 -> atLimit broken
    s = collect()
    record(lang, "edge-case", "negative: 0 markers but no longer exactly at the limit",
           s != S["status"]["pass"] and state()["collected"]["count"] == 0, s)

    step("multi-rule")
    s = collect()
    record(lang, "multi-rule", "negative: no edit (E.VIA_M2 still there)", s != S["status"]["pass"], s)
    step("multi-rule")
    click_chip(6, 4)  # select V
    drag_chip(6, 4, 6, 10)  # drag V up into C -> V leaves A -> E.VIA_M1 appears (not clean)
    s = collect()
    record(lang, "multi-rule", "negative: moving V into C drops the M1 enclosure (new marker)",
           s != S["status"]["pass"] and any(r[1] == "E.VIA_M1" for r in table_rows()), s)

    step("sign-off")
    s = collect()
    record(lang, "sign-off", "negative: no edit", s != S["status"]["pass"], s)
    step("sign-off")
    click_chip(18.5, 5)  # select D
    key("Shift+ArrowRight", 2)  # only D fixed
    s = collect()
    record(lang, "sign-off", "negative: partial resolve (count 2)", s != S["status"]["pass"], s)

    # ---------- 4. edit-after-collect cancels the run + status downgrade ----------
    step("warm-up")
    collect()
    record(lang, "warm-up", "passed before the edit", status() == S["status"]["pass"], status())
    click_chip(8, 3)  # select A
    key("ArrowLeft")  # an edit cancels the run
    st = state()
    record(lang, "warm-up", "edit after Collect cancels the run (badge cleared, table cleared)",
           count_badge() == S["table"]["countNone"] and st["collected"] is None and st["runsCancelled"] >= 1
           and S["table"]["noRun"] in pg.inner_text("#marker-table-wrap"),
           f"{count_badge()} runsCancelled={st['runsCancelled']}")
    record(lang, "warm-up", "status downgrades from PASS once the run is cancelled",
           status() == S["status"]["idle"], status())
    s = collect()
    record(lang, "warm-up", "re-collect after the edit re-evaluates (and fails here)",
           s != S["status"]["pass"], s)

    # ---------- 5. check() purity ----------
    step("warm-up")
    collect()
    purity = pg.evaluate(
        """() => {
            const out = [];
            for (const c of window.__lab.model.CHALLENGES) {
                const s = window.__lab.state();
                const before = JSON.stringify(s);
                let r;
                try { r = !!c.check(s); } catch (e) { r = "threw"; }
                out.push({ id: c.id, r, pure: JSON.stringify(s) === before });
            }
            return out;
        }""")
    record(lang, "purity", "every check is a pure reader (state copy unchanged, boolean result)",
           all(p["pure"] and isinstance(p["r"], bool) for p in purity), str(purity))
    before_state = state()
    collect()
    after_state = state()
    record(lang, "purity", "re-Collect only re-runs the pipeline (design/touched/edited unchanged)",
           before_state["design"] == after_state["design"] and before_state["touched"] == after_state["touched"]
           and before_state["edited"] == after_state["edited"]
           and after_state["collectCount"] == before_state["collectCount"] + 1)

    # ---------- 6. pedagogy widgets (pure views) ----------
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
    pg.click("#sandbox-toggle")
    pg.select_option("#preset-select", "ex_boolean_excluded")
    tally_txt = pg.inner_text("#wf-tally-bar")
    record(lang, "widgets", "tally goes all-zero on the boolean-excluded example",
           tally_txt.count("0") >= 4 and "1" not in tally_txt.replace(W["tally"]["total"], ""), tally_txt.replace("\n", " "))
    pg.select_option("#preset-select", "canonical")
    pg.click("#sandbox-toggle")  # back to challenge mode (warm-up, canonical)
    click_chip(18.5, 5)  # select D
    key("Shift+ArrowRight", 2)
    tally_txt = pg.inner_text("#wf-tally-bar")
    record(lang, "widgets", "tally follows the edit (WIDTH 0, TOTAL 2 after widening D)",
           "0" in tally_txt and "2" in tally_txt, tally_txt.replace("\n", " "))
    record(lang, "widgets", "titles rendered from the strings module",
           W["pipeline"]["title"] in pg.inner_text("#wf-stepper")
           and W["inspector"]["title"] in pg.inner_text("#wf-inspector")
           and W["tally"]["title"] in pg.inner_text("#wf-tally"))

    # ---------- 7. N+1 / N-1 ban scan + no-GOLDENS-import scan ----------
    fresh_page()
    btn_texts = pg.eval_on_selector_all("button", "els => els.map(e => e.textContent.trim())")
    upstream_bar = {"Deck", "Width", "Space", "Enclosure", "Boolean", "Markers", "Multi-layer", "Engine"}
    leaked = [t for t in btn_texts if t in upstream_bar]
    record(lang, "ban", "no upstream action-bar buttons (Deck/Width/Space/Enclosure/Boolean/Markers/Multi-layer/Engine)",
           not leaked, str(leaked))
    body = pg.inner_text("body")
    record(lang, "ban", "no ok= engine line and no GOLDENS tally anywhere", "ok=" not in body and "GOLDENS" not in body)
    expected_labels = set()
    for cid in CHALLENGES:
        base = f"{LEVELS[cid]} · {S['steps']['names'][cid]}"
        expected_labels |= {base, base + " ✓"}
    expected_labels |= {
        S["steps"]["sandbox"], BTN["collect"], BTN["reset"], BTN["hint"], BTN["hideHint"], BTN["reveal"],
        W["pipeline"]["prev"], W["pipeline"]["next"], W["pipeline"]["replay"],
    }
    # the Light/Dark toggle injected in the lab header by build_site.py is part of the Lab 06 page too
    expected_labels |= set(pg.eval_on_selector("#theme-toggle", "e => [e.dataset.dark, e.dataset.light, e.textContent.trim()]"))
    extra = [t for t in btn_texts if t and t not in expected_labels]
    record(lang, "ban", "action button labels are exactly the Lab 06 UX v2 set (no foreign widgets)", not extra, str(extra))
    # static: no GOLDENS import in the built lab JS (anti-gaming invariant)
    d = DOCS / T["prefix"] / "tools" / TOOL
    bad_imports = []
    for f in ("violation-markers.js", "violation-markers-lab-model.js", "violation-markers-strings.js"):
        src = (d / f).read_text(encoding="utf-8")
        for m in re.finditer(r"import\s*\{([^}]*)\}\s*from\s*\"([^\"]+)\"", src):
            if "GOLDENS" in m.group(1):
                bad_imports.append(f"{f}: {m.group(0)[:80]}")
    record(lang, "ban", "no GOLDENS import in the built lab JS", not bad_imports, str(bad_imports))

    # ---------- 8. canvas: click select, drag snap, handle resize, M1 layer colour ----------
    fresh_page()
    click_chip(18.5, 5)
    record(lang, "canvas", "canvas click selects shape D", state()["selected"] == "D", state()["selected"])
    # fractional drag snaps to the integer grid (0.4 unit -> no move, not an edit)
    st_before = state()
    drag_chip(18.5, 5, 18.9, 5)
    record(lang, "canvas", "sub-grid drag snaps to the integer grid (no-op, not an edit)",
           shape("D")["x0"] == st_before["design"]["shapes"][2]["x0"] and state()["edited"] is False,
           str(shape("D")))
    # handle resize via pointer drag: D's east handle +2 units
    drag_handle("e", 21, 5)
    record(lang, "canvas", "handle-drag resizes D's right edge by +2 (19 -> 21)",
           shape("D")["x1"] == 21, str(shape("D")))
    px = pg.evaluate(
        """() => {
            const c = document.querySelector('#board');
            const r = c.getBoundingClientRect();
            const dpr = c.width / r.width;
            const st = window.__lab.state();
            const p = window.__lab.model.chipToCanvas(st.design.chip, 4, 3, c.clientWidth, c.clientHeight);
            const d = c.getContext('2d').getImageData(Math.round(p.x * dpr), Math.round(p.y * dpr), 1, 1).data;
            return { px: [d[0], d[1], d[2]], theme: document.documentElement.dataset.theme || 'light' };
        }""")
    # Dark Silicon CAD: M1 is drawn as a solid fill of the --ds-m1 token (light #0891b2 / dark #22d3ee)
    exp = [34, 211, 238] if px["theme"] == "dark" else [8, 145, 178]
    ok = all(abs(a - b) <= 14 for a, b in zip(px["px"], exp)) and px["px"][2] > px["px"][0]
    record(lang, "canvas", "colour: M1 shape A drawn in the layer cyan (--ds-m1)", ok, f"pixel={px['px']} expected~{exp} theme={px['theme']}")

    # ---------- 8b. WCAG contrast probes (light + dark, static + state-driven badges) ----------
    # Standing rule (auto-lab SKILL.md, unified UI + dark-semantic-colors): >= 4.5:1 on the lab's
    # chrome, probing STATE-DRIVEN badges (pass AND fail) — static-only probes miss the dark-theme
    # semantic-color bug class (proven: .panel-head h2 was white-on-light-gray in dark mode).
    CONTRAST_JS = """(probes) => {
        const lum = (c) => {
            const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const parse = (s) => (s.match(/[\\d.]+/g) || []).slice(0, 3).map(Number);
        const bgOf = (el) => {
            let e = el;
            while (e) {
                const m = getComputedStyle(e).backgroundColor.match(/rgba?\\(([^)]+)\\)/);
                if (m) {
                    const parts = m[1].split(',').map(x => parseFloat(x));
                    if (parts.length < 4 || parts[3] > 0.5) return parts.slice(0, 3);
                }
                e = e.parentElement;
            }
            return [255, 255, 255];
        };
        const out = {};
        for (const [name, sel] of Object.entries(probes)) {
            const el = document.querySelector(sel);
            if (!el) { out[name] = null; continue; }
            const fg = parse(getComputedStyle(el).color);
            const bg = bgOf(el);
            const l1 = lum(fg), l2 = lum(bg);
            out[name] = Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
        }
        return out;
    }"""
    PROBES = {
        "step-on": ".step.on",
        "btn-collect": "#btn-collect",
        "goal-line": "#goal-line",
        "chal-progress": "#chal-progress",
        "count-badge": "#count-badge",
        "panel-head-h2": ".panel-head h2",
        "board-hint": "#board-hint",
        "marker-th": ".marker-table thead th",
        "status-pass": "#chal-status.pass",
        "status-fail": "#chal-status.fail",
    }

    def contrast_round(theme: str):
        pg.evaluate(f"localStorage.setItem('site-theme', '{theme}')")
        pg.reload(wait_until="load")
        pg.wait_for_function("() => window.__lab !== undefined", timeout=10000)
        step("warm-up")
        collect()  # -> pass state
        step("guided")
        collect()  # -> fail state (no edit)
        step("warm-up")
        collect()  # back to pass so both badges exist in the DOM at probe time
        step("guided")
        collect()  # fail state active; pass badge probed via a second pass below
        ratios = pg.evaluate(CONTRAST_JS, PROBES)
        # probe the pass badge too (re-trigger a pass, keep the fail ratio already captured)
        step("warm-up")
        collect()
        ratios_pass = pg.evaluate(CONTRAST_JS, {"status-pass": "#chal-status.pass"})
        ratios["status-pass"] = ratios_pass["status-pass"]
        pg.evaluate("localStorage.removeItem('site-theme')")
        return ratios

    fresh_page()
    for theme in ("light", "dark"):
        ratios = contrast_round(theme)
        bad = {k: v for k, v in ratios.items() if v is None or v < 4.5}
        record(lang, "contrast", f"WCAG >= 4.5:1 on lab chrome incl. state-driven badges ({theme})",
               not bad, str(bad) if bad else str({k: ratios[k] for k in list(ratios)[:4]}))

    # ---------- 9. mobile 390x844 touch pass ----------
    mob = b.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    mob_errs: list[str] = []
    mob.on("pageerror", lambda e: mob_errs.append(str(e)))
    mob.goto(url, wait_until="load")
    mob.wait_for_function("() => window.__lab !== undefined", timeout=10000)
    overflow = mob.evaluate("() => document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth")
    record(lang, "mobile", "no horizontal overflow at 390x844", overflow <= 1, f"overflow={overflow}px")
    box = mob.locator("#btn-collect").bounding_box()
    record(lang, "mobile", "Collect button has a >=44px touch target", box and box["height"] >= 44, str(box))
    sbox = mob.locator("#step-bar .step").first.bounding_box()
    record(lang, "mobile", "step buttons have >=44px touch targets", sbox and sbox["height"] >= 44, str(sbox))
    cbox = mob.locator("#board").bounding_box()
    record(lang, "mobile", "board canvas fully visible (width >= 280)", cbox and cbox["width"] >= 280, str(cbox))
    mob.locator('[data-step="warm-up"]').tap()
    mob.locator("#board").scroll_into_view_if_needed()
    pt = mob.evaluate("() => window.__lab.chipToClient(18.5, 5)")
    mob.touchscreen.tap(pt["x"], pt["y"])
    record(lang, "mobile", "tap on the canvas selects a shape (tap-to-select parity)",
           mob.evaluate("() => window.__lab.state().selected") == "D",
           mob.evaluate("() => window.__lab.state().selected"))
    mob.tap("#btn-collect")
    record(lang, "mobile", "tap Collect works",
           mob.inner_text("#count-badge") == fill(S["table"]["countBadge"], {"n": 3}), mob.inner_text("#count-badge"))
    record(lang, "mobile", "challenge passes by touch", mob.inner_text("#chal-status") == S["status"]["pass"],
           mob.inner_text("#chal-status"))
    mob.tap("#sandbox-toggle")
    record(lang, "mobile", "tap Sandbox toggle shows the presets + Study reveal",
           mob.eval_on_selector("#sandbox-extras", "e => e.hidden") is False)
    # pointer-drag still works on the touch page (mouse pointer events)
    mob.tap("#sandbox-toggle")
    mob.locator('[data-step="guided"]').tap()
    mob.locator("#board").scroll_into_view_if_needed()
    a = mob.evaluate("() => window.__lab.chipToClient(13, 3.5)")
    c = mob.evaluate("() => window.__lab.chipToClient(14, 3.5)")
    mob.mouse.move(a["x"], a["y"])
    mob.mouse.down()
    mob.mouse.move(c["x"], c["y"], steps=8)
    mob.mouse.up()
    record(lang, "mobile", "pointer-drag moves a shape on the touch viewport",
           mob.evaluate("() => window.__lab.state().design.shapes.find(s => s.id === 'B').x0") == 12,
           str(mob.evaluate("() => window.__lab.state().design.shapes.find(s => s.id === 'B')")))
    record(lang, "mobile", "no pageerrors", not mob_errs, "; ".join(mob_errs[:3]))
    mob.close()

    # ---------- 10. no console / network errors on the desktop session ----------
    record(lang, "page", "no console/page/request errors", not errors, "; ".join(errors[:5]))
    pg.close()


with sync_playwright() as p:
    b = p.chromium.launch(headless=not args.headed)
    langs = ["en", "fr", "zh"] if args.lang == "all" else [args.lang]
    for lang in langs:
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
