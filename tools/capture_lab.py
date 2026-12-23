#!/usr/bin/env python3
"""Screenshot of the built lab (after a Collect on the tiny chip) for the landing page: site_src/img/lab-<lang>.png.

    python3 /home/capeur/.vibe/skills/lesson-animator/scripts/serve.py docs 8090   # in another shell
    python3 tools/capture_lab.py [--base http://127.0.0.1:8090]                    # then rebuild the site

Shows the chip board, the marker table with its rule id column and the count badge (the Lab 06 owned widgets).
"""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser()
ap.add_argument("--base", default="http://127.0.0.1:8090")
args = ap.parse_args()

with sync_playwright() as p:
    b = p.chromium.launch()
    for lang, prefix in (("en", ""), ("fr", "fr/"), ("zh", "zh/")):
        pg = b.new_page(viewport={"width": 1280, "height": 1400}, device_scale_factor=1)
        pg.goto(f"{args.base.rstrip('/')}/{prefix}tools/violation-markers/index.html", wait_until="networkidle")
        pg.add_style_tag(content="html{scroll-behavior:auto!important} .site-header{display:none!important} .skip-link{display:none!important}")
        pg.wait_for_selector("#board")
        pg.click("#btn-collect")
        pg.wait_for_selector("#marker-table tbody tr")
        pg.wait_for_timeout(600)   # the board redraws when its size settles (ResizeObserver)
        out = HERE / "site_src/img" / f"lab-{lang}.png"
        pg.locator("#lab-root").screenshot(path=str(out))
        print("wrote", out)
        pg.close()
    b.close()
