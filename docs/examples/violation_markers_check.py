#!/usr/bin/env python3
"""Lab 06 (learn_drc / module02-03-violation-markers) golden self-check.

Reference implementation of the COLLECT pipeline — one signoff DRC run executes the whole
rule deck and concatenates the per-type violations into ONE marker list — with the exact
written rules (the Gate 0 verified parity semantics, locked here as unit tests):

1. ORDERED CONCATENATION, not a set union.  collect_violations(data) = width violations
   ++ space violations ++ enclosure violations, in that FIXED order (width first, then
   space, then enclosure — both twins).  No dedup, no re-sorting: the list order is part
   of the golden.  (Labs 03/04/05 own the per-type semantics — thin, gap, margins —
   referenced here in one line each, never re-taught; this lab owns the orchestration.)
2. Every record carries rule_id — the id of the deck rule that produced it (W.M1, S.M1,
   E.VIA_M2, ...).  The collected list is HETEROGENEOUS, keyed by rule_id: width/space
   records have {rule_id, type, layer, shapes, value, limit}; enclosure records have
   {rule_id, type, shapes, inner, outer_layer, inner_layer, limit, detail} instead
   (no value/layer keys).  The schema difference SURVIVES collection.
3. Width sub-order (Lab 03, one line): per width rule in DECK order, per shape on the
   rule's layer in INPUT order; marker when thin = min(w, h) < limit (strict — equality
   passes).  Schema {rule_id, type:"width", layer, shapes:[id], value:thin, limit}.
4. Space sub-order (Lab 04, one line): per space rule in deck order, unordered same-layer
   pairs in INPUT order (i<j); the y-projections must overlap STRICTLY (y-touching is not
   a pair); gap < limit (strict — equality passes; x-touching or x-overlapping gives
   gap 0, which VIOLATES when limit > 0); marker shapes ordered [left, right] by x0
   (equal x0: the FIRST input shape is "left", both twins use <=).
   Schema {rule_id, type:"space", layer, shapes:[left,right], value:gap, limit}.
5. Enclosure sub-order (Lab 05, one line): per enclosure rule in deck order, per
   inner-layer shape in input order; the inner PASSES when ANY containing outer has all
   four margins >= limit (equality passes); otherwise ONE violation per inner with
   detail = the FIRST containing outer (input order) whose margins fail — null when no
   outer contains the inner at all.  Schema {rule_id, type:"enclosure", shapes:[inner],
   inner, outer_layer, inner_layer, limit, detail:{outer, margins:{left,right,bottom,top}}}.
6. BOOLEAN EXCLUSION (this lab's pitfall): boolean hits (the deck's and_not rules —
   Lab 08 owns that rule type) are NOT geometry violations and are NEVER collected.
   On tiny_drc the boolean rule hits V, yet violation_count stays 3, not 4.
7. Count golden: on examples/tiny_drc.json the collected list is exactly 3 records, in
   order [W.M1 on D (thin 1 < 3), S.M1 on [A,B] (gap 1 < 2), E.VIA_M2 on V (detail null —
   no M2 shape contains V)], every one with a non-empty rule_id.
8. Integer coordinates.  Float policy (Gate 0 §2): non-integer input is rejected up
   front; the canonical instance is integer-only, which keeps the Python and JS twins
   value-equal (Gate 0 found value DELTAs only on non-integer coordinates, verdicts
   never flipping).  Note: common/drcutil.py int()-truncates; with integer input that is
   the identity, so this checker uses plain subtraction.

Usage (standard library only, run with python3 from anywhere):
  python3 examples/violation_markers_check.py                   # every golden table, PASS/FAIL
  python3 examples/violation_markers_check.py --show            # + full actual-vs-expected detail
  python3 examples/violation_markers_check.py --impl my_impl.py # also check a learner file
  python3 examples/violation_markers_check.py --vs-node         # + 0-DELTA parity vs the JS core
  python3 examples/violation_markers_check.py --json            # pattern-scene lesson data (stdout)
  python3 examples/violation_markers_check.py --json --data examples/ex_collect_order.json

Learner API (--impl): a file defining
  collect_violations(data) -> {"violations": [...], "count": int}   (the Lab 06 function)
and optionally (Labs 03-05 functions, checked when present, SKIP otherwise)
  check_width(data) / check_spacing(data) / check_enclosure(data) -> {"violations": [...], "count": int}
  check_boolean(data) -> {"hits": [...], "count": int}
where data is the instance dict {"chip", "layers", "shapes", "deck"} (shapes are
{"id","layer","x0","y0","x1","y1"} with integer coordinates; deck rules carry "id").
Missing functions are reported SKIP.  Anti-gaming (the Gate 0 loophole classes, closed
here): an implementation that returns memorized answers fails the synthetic probes, the
reversed-input checks and the extra example files (none of those inputs appear in the
module texts); an implementation that mutates its input data fails the input-integrity
check; an implementation that raises fails its table (FAIL, not a crash); an
implementation that collects boolean hits fails the canonical count and the
ex_boolean_excluded table; the quiz answers are recomputed from the implementation
itself, so a constant-returning collect_violations fails the quiz tables too.

--json emits EXACTLY the lesson-animator pattern-scene data shape (reference/storyboard.md,
"Pattern scene"; build_lesson.py add_pattern_data copies exactly these keys): chip,
layers, colors, shapes, rules, markers, measurements.  rules is DERIVED FROM THE DECK:
min_width {layer: limit} and min_space {layer: limit} (last deck rule wins per layer) and
min_enclosure {"<inner>_in_<outer>": limit} — on tiny_drc {M1:3, M2:3, VIA:2} /
{M1:2, M2:2} / {VIA_in_M1:1, VIA_in_M2:1}, identical to pattern-matching-core.js RULES.
Boolean deck rules have no scene-rules representation (Lab 08 owns them) and are omitted.
markers lists the collected width+space records in COLLECT order, mapped to the scene
schema {type, layer, shapes, value, limit} — NO rule_id (the scene marker schema has no
rule_id field; the engine drops extra fields) and NO enclosure marker (the scene has no
enclosure overlay: the engine rejects any file marker that is not width/space-implied by
the shapes+rules, both ways).  Consequence for Stage 3/5b storyboards: the engine-verifiable
marker count on tiny_drc is 2 (claims {"markers": 2}, {"width": "D", ...}, {"space":
["A","B"], ...}); the third collected violation (E.VIA_M2 on V) and every rule_id ride in
overlay text and the lab UI marker table, never in scene marker objects.  measurements
lists every shape's width measurement and every same-layer pair's space measurement
(only pairs whose y-projections overlap — the engine errors on a null gap), each
re-verified by the engine against the shapes.

Exit code: 0 = no FAIL and no DELTA, 1 = any FAIL or DELTA.  SKIP never fails the run.
"""
from __future__ import annotations

import argparse
import copy
import importlib.util
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True  # keep the read-only common/ tree free of __pycache__

HERE = Path(__file__).resolve().parent                      # examples/
MODULE = HERE.parent                                        # module02-03-violation-markers
COURSE = MODULE.parent                                      # learn_drc
ROOT = COURSE.parent.parent                                 # clone root
DEFAULT_DATA = HERE / "tiny_drc.json"
DEFAULT_CORE_JS = ROOT / "platform" / "assets" / "drc-core.js"
COMMON_DIR = COURSE / "common"
QUIZ_PATH = MODULE / "quiz.json"

LAYER_COLORS = {"M1": "#2a6f97", "M2": "#bc4749", "VIA": "#6a994e"}  # course core palette
FALLBACK_COLOR = "#555"  # draw fallback for unlisted layers

# --------------------------------------------------------------------------------------
# Reference implementation (the exact rules of the docstring)
# --------------------------------------------------------------------------------------

def width(s: dict) -> int:
    """w = x1 - x0 (integer coordinates are validated up front — rule 8)."""
    return s["x1"] - s["x0"]


def height(s: dict) -> int:
    """h = y1 - y0."""
    return s["y1"] - s["y0"]


def on_layer(data: dict, layer: str) -> list:
    return [s for s in data["shapes"] if s["layer"] == layer]


def deck_by_type(data: dict, rtype: str) -> list:
    """Deck rules of one type, in DECK order."""
    return [r for r in data["deck"] if r["type"] == rtype]


def projects_overlap_y(a: dict, b: dict) -> bool:
    """STRICT y-interval overlap.  (common/drcutil.py names this projects_overlap_x —
    misleading: it tests the Y projections; y-touching does NOT count.)"""
    return a["y0"] < b["y1"] and b["y0"] < a["y1"]


def horiz_gap(a: dict, b: dict):
    """Facing-edge gap: None when the y-projections miss; b.x0 - a.x1 (or mirror) when
    separated in x; 0 when x-touching or x-overlapping (0 < limit ⇒ touching VIOLATES)."""
    if not projects_overlap_y(a, b):
        return None
    if a["x1"] <= b["x0"]:
        return b["x0"] - a["x1"]
    if b["x1"] <= a["x0"]:
        return a["x0"] - b["x1"]
    return 0


def contains(outer: dict, inner: dict) -> bool:
    return (outer["x0"] <= inner["x0"] and outer["y0"] <= inner["y0"]
            and outer["x1"] >= inner["x1"] and outer["y1"] >= inner["y1"])


def enclosure_margin(outer: dict, inner: dict):
    """{left, right, bottom, top} when outer contains inner, else None."""
    if not contains(outer, inner):
        return None
    return {
        "left": inner["x0"] - outer["x0"],
        "right": outer["x1"] - inner["x1"],
        "bottom": inner["y0"] - outer["y0"],
        "top": outer["y1"] - inner["y1"],
    }


def rects_overlap(a: dict, b: dict) -> bool:
    """STRICT rectangle overlap (touching does not overlap)."""
    return a["x0"] < b["x1"] and b["x0"] < a["x1"] and a["y0"] < b["y1"] and b["y0"] < a["y1"]


def check_width(data: dict) -> dict:
    """Lab 03 semantics, one line: per width rule in deck order, per shape on the rule's
    layer in input order; violation when thin = min(w, h) < limit (equality passes)."""
    violations = []
    for rule in deck_by_type(data, "width"):
        for s in on_layer(data, rule["layer"]):
            thin = min(width(s), height(s))
            if thin < rule["limit"]:
                violations.append({
                    "rule_id": rule["id"], "type": "width", "layer": rule["layer"],
                    "shapes": [s["id"]], "value": thin, "limit": rule["limit"],
                })
    return {"violations": violations, "count": len(violations)}


def check_spacing(data: dict) -> dict:
    """Lab 04 semantics, one line: per space rule in deck order, same-layer pairs in
    input order (i<j); strict y-overlap required; violation when gap < limit (equality
    passes; gap 0 for x-touching/overlapping); shapes ordered [left, right] by x0
    (equal x0: first input shape is left)."""
    violations = []
    for rule in deck_by_type(data, "space"):
        shapes = on_layer(data, rule["layer"])
        for i, a in enumerate(shapes):
            for b in shapes[i + 1:]:
                gap = horiz_gap(a, b)
                if gap is None:
                    continue
                if gap < rule["limit"]:
                    left, right = (a, b) if a["x0"] <= b["x0"] else (b, a)
                    violations.append({
                        "rule_id": rule["id"], "type": "space", "layer": rule["layer"],
                        "shapes": [left["id"], right["id"]], "value": gap, "limit": rule["limit"],
                    })
    return {"violations": violations, "count": len(violations)}


def check_enclosure(data: dict) -> dict:
    """Lab 05 semantics, one line: per enclosure rule in deck order, per inner shape in
    input order; PASS when ANY containing outer has all margins >= limit (equality
    passes); else ONE violation with detail = FIRST containing outer whose margins fail
    (null when no outer contains the inner)."""
    violations = []
    for rule in deck_by_type(data, "enclosure"):
        for inn in on_layer(data, rule["inner"]):
            best_ok = False
            best = None
            for out in on_layer(data, rule["outer"]):
                m = enclosure_margin(out, inn)
                if m is None:
                    continue
                if all(v >= rule["limit"] for v in m.values()):
                    best_ok = True
                    break
                if best is None:
                    best = {"outer": out["id"], "margins": m}
            if not best_ok:
                violations.append({
                    "rule_id": rule["id"], "type": "enclosure", "shapes": [inn["id"]],
                    "inner": inn["id"], "outer_layer": rule["outer"],
                    "inner_layer": rule["inner"], "limit": rule["limit"], "detail": best,
                })
    return {"violations": violations, "count": len(violations)}


def check_boolean(data: dict) -> dict:
    """Lab 08's rule type, referenced only to prove EXCLUSION (rule 6): and_not hits
    (inner strictly overlaps a must-layer shape and no must_not-layer shape) are NOT
    geometry violations and are never collected."""
    hits = []
    for rule in deck_by_type(data, "boolean"):
        if rule.get("mode") != "and_not":
            continue
        must = on_layer(data, rule["must"])
        must_not = on_layer(data, rule["must_not"])
        for inn in on_layer(data, rule["inner"]):
            in_must = any(rects_overlap(o, inn) for o in must)
            in_not = any(rects_overlap(o, inn) for o in must_not)
            if in_must and not in_not:
                hits.append({
                    "rule_id": rule["id"], "type": "boolean",
                    "shapes": [inn["id"]], "mode": "and_not",
                })
    return {"hits": hits, "count": len(hits)}


def collect_violations(data: dict) -> dict:
    """THE Lab 06 function (rules 1, 2, 6, 7): width ++ space ++ enclosure, in that fixed
    order, every record carrying its rule_id; boolean hits are NEVER collected."""
    viols = (check_width(data)["violations"]
             + check_spacing(data)["violations"]
             + check_enclosure(data)["violations"])
    return {"violations": viols, "count": len(viols)}


def derive_scene_rules(deck: list) -> dict:
    """Deck -> pattern-scene rules maps (storyboard.md "Pattern scene").  min_width and
    min_space keyed by layer (last deck rule wins per layer); min_enclosure keyed
    "<inner>_in_<outer>".  Boolean rules have no scene representation (Lab 08)."""
    min_width, min_space, min_enclosure = {}, {}, {}
    for r in deck:
        t = r.get("type")
        if t == "width":
            min_width[r["layer"]] = r["limit"]
        elif t == "space":
            min_space[r["layer"]] = r["limit"]
        elif t == "enclosure":
            min_enclosure[f"{r['inner']}_in_{r['outer']}"] = r["limit"]
    return {"min_width": min_width, "min_space": min_space, "min_enclosure": min_enclosure}


# --------------------------------------------------------------------------------------
# Instance loading and validation (rule 8: integer coordinates, rejected up front)
# --------------------------------------------------------------------------------------

def validate_instance(data: dict) -> None:
    for s in data["shapes"]:
        for k in ("x0", "y0", "x1", "y1"):
            v = s[k]
            if isinstance(v, bool) or not isinstance(v, int):
                raise ValueError(f"shape {s.get('id')!r}: {k}={v!r} is not an integer")
        if not (s["x1"] > s["x0"] and s["y1"] > s["y0"]):
            raise ValueError(f"shape {s.get('id')!r}: degenerate rectangle")
    for k in ("x0", "y0", "x1", "y1"):
        v = data["chip"][k]
        if isinstance(v, bool) or not isinstance(v, int):
            raise ValueError(f"chip: {k}={v!r} is not an integer")
    for r in data["deck"]:
        if not r.get("id"):
            raise ValueError(f"deck rule without id: {r!r}")
        if isinstance(r.get("limit"), bool) or not isinstance(r.get("limit"), int) and r.get("type") != "boolean":
            raise ValueError(f"deck rule {r.get('id')!r}: limit is not an integer")


def load_instance(path: Path) -> dict:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    validate_instance(data)
    return data


def S(sid, layer, x0, y0, x1, y1):
    return {"id": sid, "layer": layer, "x0": x0, "y0": y0, "x1": x1, "y1": y1}


def W(rid, layer, limit):
    return {"id": rid, "type": "width", "layer": layer, "limit": limit}


def SP(rid, layer, limit):
    return {"id": rid, "type": "space", "layer": layer, "limit": limit}


def E(rid, inner, outer, limit):
    return {"id": rid, "type": "enclosure", "inner": inner, "outer": outer, "limit": limit}


def B(rid, inner, must, must_not):
    return {"id": rid, "type": "boolean", "mode": "and_not",
            "inner": inner, "must": must, "must_not": must_not}


def INST(shapes, deck, chip=(0, 0, 40, 40), layers=("M1", "M2", "VIA")):
    return {"chip": {"x0": chip[0], "y0": chip[1], "x1": chip[2], "y1": chip[3]},
            "layers": list(layers), "shapes": shapes, "deck": deck}


# --------------------------------------------------------------------------------------
# Synthetic probes — inputs that appear in NO module text (anti-memorization)
# --------------------------------------------------------------------------------------

PROBES = {
    # Deck lists the SPACE rule first; all three geometry types fire once and the boolean
    # rule hits R.  The collected list must still be width, space, enclosure (rule 1) and
    # must NOT contain the boolean hit (rule 6).
    "p1_collect_order": INST(
        [S("P", "M1", 0, 0, 4, 4), S("Q", "M1", 5, 0, 6, 8), S("R", "VIA", 1, 1, 2, 2)],
        [SP("S.M1", "M1", 2), W("W.M1", "M1", 3),
         E("E.VIA_M2", "VIA", "M2", 1), B("B.VIA_M1_not_M2", "VIA", "M1", "M2")],
        chip=(0, 0, 20, 12)),
    # Boolean hit present, ZERO geometry violations: collect must report 0, not 1.
    "p2_boolean_excluded": INST(
        [S("A", "M1", 0, 0, 10, 10), S("V", "VIA", 2, 2, 4, 4)],
        [W("W.M1", "M1", 3), SP("S.M1", "M1", 2),
         E("E.VIA_M1", "VIA", "M1", 1), B("B.VIA_M1_not_M2", "VIA", "M1", "M2")],
        chip=(0, 0, 16, 12)),
    # All three types exactly AT their limit: equality passes everywhere -> 0 violations.
    "p3_equal_limit": INST(
        [S("E", "M1", 0, 0, 3, 5), S("F", "M1", 5, 0, 8, 5), S("G", "VIA", 1, 1, 2, 2)],
        [W("W.M1", "M1", 3), SP("S.M1", "M1", 2), E("E.VIA_M1", "VIA", "M1", 1)],
        chip=(0, 0, 20, 12)),
    # x-touching gives gap 0 and VIOLATES; y-touching forms no pair at all.
    "p4_touching": INST(
        [S("T1", "M1", 0, 0, 4, 4), S("T2", "M1", 4, 0, 8, 4), S("T3", "M1", 0, 4, 4, 8)],
        [W("W.M1", "M1", 3), SP("S.M1", "M1", 2)],
        chip=(0, 0, 16, 12)),
    # V1: first outer fails, second passes -> NO violation (any-pass-wins).  V2: both
    # containing outers fail -> detail = the FIRST (Oa).  V3: no outer contains -> null.
    "p5_enclosure_detail": INST(
        [S("Oa", "M1", 0, 0, 6, 6), S("Ob", "M1", 0, 0, 20, 20),
         S("V1", "VIA", 4, 4, 5, 5), S("V2", "VIA", 1, 1, 2, 2), S("V3", "VIA", 30, 30, 31, 31)],
        [E("E.VIA_M1", "VIA", "M1", 2)]),
    # Two space violations: pair order follows INPUT order (i<j); [left,right] by x0.
    "p6_pair_order": INST(
        [S("A", "M1", 0, 0, 2, 2), S("B", "M1", 3, 0, 5, 2), S("C", "M1", 6, 0, 8, 2)],
        [SP("S.M1", "M1", 2)],
        chip=(0, 0, 16, 8)),
    # Equal x0 tie: the FIRST input shape is "left" (<=), so reversing input flips it.
    "p7_equal_x0_tie": INST(
        [S("T1", "M1", 0, 0, 2, 4), S("T2", "M1", 0, 2, 2, 6)],
        [SP("S.M1", "M1", 2)],
        chip=(0, 0, 16, 8)),
}

# Extra example instances (files in examples/), each flipping exactly one idea.
EXAMPLE_FILES = [
    "ex_boolean_excluded.json",  # boolean hit present, zero geometry violations -> count 0
    "ex_collect_order.json",     # deck lists space first; collect order is still width,space,enclosure
    "ex_equal_limit.json",       # all three types exactly at limit -> 0 violations
    "ex_enclosure_detail.json",  # any-pass-wins, first-failing-outer detail, detail null
    "ex_touching.json",          # x-touching gap 0 violates; y-touching forms no pair
]


# --------------------------------------------------------------------------------------
# Normalization for comparison (rule_id is part of the compared form — rule 2)
# --------------------------------------------------------------------------------------

def norm_violation(v) -> tuple:
    """Canonical comparable form of one record.  Missing keys normalize to None, so an
    implementation that drops rule_id (or any schema field) mismatches the golden."""
    if not isinstance(v, dict):
        return ("NOT-A-DICT", repr(v))
    t = v.get("type")
    base = (v.get("rule_id"), t)
    if t in ("width", "space"):
        return base + (v.get("layer"), tuple(v.get("shapes") or []),
                       v.get("value"), v.get("limit"))
    if t == "enclosure":
        d = v.get("detail")
        if isinstance(d, dict):
            m = d.get("margins") or {}
            dn = (d.get("outer"), m.get("left"), m.get("right"), m.get("bottom"), m.get("top"))
        elif d is None:
            dn = None
        else:
            dn = ("BAD-DETAIL", repr(d))
        return base + (tuple(v.get("shapes") or []), v.get("inner"), v.get("outer_layer"),
                       v.get("inner_layer"), v.get("limit"), dn)
    if t == "boolean":
        return base + (tuple(v.get("shapes") or []), v.get("mode"))
    return base + ("UNKNOWN-TYPE", repr(v))


def norm_list(records) -> list:
    if not isinstance(records, list):
        return [("NOT-A-LIST", type(records).__name__)]
    return [norm_violation(v) for v in records]


def VW(rid, layer, shapes, value, limit):
    return {"rule_id": rid, "type": "width", "layer": layer, "shapes": shapes,
            "value": value, "limit": limit}


def VS(rid, layer, shapes, value, limit):
    return {"rule_id": rid, "type": "space", "layer": layer, "shapes": shapes,
            "value": value, "limit": limit}


def VE(rid, inner, outer_layer, inner_layer, limit, detail):
    return {"rule_id": rid, "type": "enclosure", "shapes": [inner], "inner": inner,
            "outer_layer": outer_layer, "inner_layer": inner_layer, "limit": limit,
            "detail": detail}


def DET(outer, left, right, bottom, top):
    return {"outer": outer, "margins": {"left": left, "right": right,
                                        "bottom": bottom, "top": top}}


# --------------------------------------------------------------------------------------
# Golden tables (every expected value below is recomputed at runtime and compared)
# --------------------------------------------------------------------------------------

def build_collect_tables(canonical: dict, examples: dict) -> list:
    """Every collect_violations golden table: {id, title, why, data, expected}."""
    rev = copy.deepcopy(canonical)
    rev["shapes"] = list(reversed(rev["shapes"]))
    p6r = copy.deepcopy(PROBES["p6_pair_order"])
    p6r["shapes"] = list(reversed(p6r["shapes"]))
    p7r = copy.deepcopy(PROBES["p7_equal_x0_tie"])
    p7r["shapes"] = list(reversed(p7r["shapes"]))
    ex = lambda name: examples[name]  # noqa: E731
    tables = [
        # --- canonical instance (rule 7) ---
        {"id": "canonical", "title": "Canonical tiny_drc.json",
         "why": "exactly 3 records in order width, space, enclosure: W.M1 on D (thin 1 < 3), "
                "S.M1 on [A,B] (gap 1 < 2), E.VIA_M2 on V (detail null); boolean hit on V excluded",
         "data": canonical,
         "expected": [VW("W.M1", "M1", ["D"], 1, 3),
                      VS("S.M1", "M1", ["A", "B"], 1, 2),
                      VE("E.VIA_M2", "V", "M2", "VIA", 1, None)]},
        {"id": "canonical_reversed", "title": "Canonical tiny_drc.json, shapes reversed",
         "why": "reversed input gives the SAME list: per-shape rules are order-invariant here and "
                "the one space pair is still ordered [A,B] by x0",
         "data": rev,
         "expected": [VW("W.M1", "M1", ["D"], 1, 3),
                      VS("S.M1", "M1", ["A", "B"], 1, 2),
                      VE("E.VIA_M2", "V", "M2", "VIA", 1, None)]},
        # --- synthetic probes ---
        {"id": "p1_collect_order", "title": "Probe: deck lists the space rule first",
         "why": "collect order is by TYPE (width, space, enclosure), not deck order; the boolean "
                "hit on R is not collected",
         "data": PROBES["p1_collect_order"],
         "expected": [VW("W.M1", "M1", ["Q"], 1, 3),
                      VS("S.M1", "M1", ["P", "Q"], 1, 2),
                      VE("E.VIA_M2", "R", "M2", "VIA", 1, None)]},
        {"id": "p2_boolean_excluded", "title": "Probe: boolean hit, zero geometry violations",
         "why": "the boolean rule hits V, but collect reports 0 records — hits are not violations",
         "data": PROBES["p2_boolean_excluded"], "expected": []},
        {"id": "p3_equal_limit", "title": "Probe: all three types exactly at their limit",
         "why": "thin 3 == 3, gap 2 == 2, margins 1 == 1: equality passes everywhere -> 0 records",
         "data": PROBES["p3_equal_limit"], "expected": []},
        {"id": "p4_touching", "title": "Probe: x-touching violates, y-touching is no pair",
         "why": "T1-T2 touch in x -> gap 0 < 2 VIOLATES; T1-T3 touch in y -> no pair formed",
         "data": PROBES["p4_touching"],
         "expected": [VS("S.M1", "M1", ["T1", "T2"], 0, 2)]},
        {"id": "p5_enclosure_detail", "title": "Probe: any-pass-wins, first-failing detail, null",
         "why": "V1 passes via the second outer; V2 fails on both outers -> detail = first (Oa); "
                "V3 has no containing outer -> detail null",
         "data": PROBES["p5_enclosure_detail"],
         "expected": [VE("E.VIA_M1", "V2", "M1", "VIA", 2, DET("Oa", 1, 4, 1, 4)),
                      VE("E.VIA_M1", "V3", "M1", "VIA", 2, None)]},
        {"id": "p6_pair_order", "title": "Probe: two space violations, input order [A,B,C]",
         "why": "pairs form in input order (i<j): [A,B] then [B,C]; each marker is [left,right] by x0",
         "data": PROBES["p6_pair_order"],
         "expected": [VS("S.M1", "M1", ["A", "B"], 1, 2),
                      VS("S.M1", "M1", ["B", "C"], 1, 2)]},
        {"id": "p6_pair_order_reversed", "title": "Probe: same shapes, input order [C,B,A]",
         "why": "reversed input reverses the pair order: [B,C] then [A,B] — the list order is "
                "part of the golden",
         "data": p6r,
         "expected": [VS("S.M1", "M1", ["B", "C"], 1, 2),
                      VS("S.M1", "M1", ["A", "B"], 1, 2)]},
        {"id": "p7_equal_x0_tie", "title": "Probe: equal x0 tie, input order [T1,T2]",
         "why": "x-overlapping gives gap 0; equal x0 -> the FIRST input shape is left: [T1,T2]",
         "data": PROBES["p7_equal_x0_tie"],
         "expected": [VS("S.M1", "M1", ["T1", "T2"], 0, 2)]},
        {"id": "p7_equal_x0_tie_reversed", "title": "Probe: equal x0 tie, input order [T2,T1]",
         "why": "reversed input flips the tie: [T2,T1] — pins the <= rule",
         "data": p7r,
         "expected": [VS("S.M1", "M1", ["T2", "T1"], 0, 2)]},
        # --- extra example files ---
        {"id": "ex_boolean_excluded", "title": "ex_boolean_excluded.json",
         "why": "boolean rule hits V (overlaps M1 A, no M2 shape), zero geometry violations -> "
                "collect reports 0, not 1",
         "data": ex("ex_boolean_excluded.json"), "expected": []},
        {"id": "ex_collect_order", "title": "ex_collect_order.json",
         "why": "deck order is S.M1, W.M1, E.VIA_M2, B.*; the collected list is still width "
                "(Q), space ([P,Q]), enclosure (R) — and the boolean hit on R is excluded",
         "data": ex("ex_collect_order.json"),
         "expected": [VW("W.M1", "M1", ["Q"], 1, 3),
                      VS("S.M1", "M1", ["P", "Q"], 1, 2),
                      VE("E.VIA_M2", "R", "M2", "VIA", 1, None)]},
        {"id": "ex_equal_limit", "title": "ex_equal_limit.json",
         "why": "M2 shapes at thin 3 == 3 and gap 2 == 2, VIA margins 1 == 1: equality passes "
                "on all three types -> 0 records",
         "data": ex("ex_equal_limit.json"), "expected": []},
        {"id": "ex_enclosure_detail", "title": "ex_enclosure_detail.json",
         "why": "V1 passes via Ob although Oa fails it; V2 fails on both -> detail = Oa "
                "(margins 0/5/0/5); V3 is contained by none -> detail null",
         "data": ex("ex_enclosure_detail.json"),
         "expected": [VE("E.VIA_M1", "V2", "M1", "VIA", 2, DET("Oa", 0, 5, 0, 5)),
                      VE("E.VIA_M1", "V3", "M1", "VIA", 2, None)]},
        {"id": "ex_touching", "title": "ex_touching.json",
         "why": "T1-T2 x-touching -> gap 0 < 2 violates; T1-T3 y-touching -> no pair",
         "data": ex("ex_touching.json"),
         "expected": [VS("S.M1", "M1", ["T1", "T2"], 0, 2)]},
    ]
    return tables


def build_func_tables(canonical: dict) -> list:
    """Per-type function tables (Labs 03-05 functions, optional in --impl): the inputs the
    collect pipeline consumes, pinned so a broken sub-checker cannot hide inside collect."""
    return [
        {"id": "canonical_width", "fn": "check_width", "data": canonical,
         "key": "violations",
         "expected": [VW("W.M1", "M1", ["D"], 1, 3)],
         "why": "Lab 03 input: exactly one width violation (D, W.M1, thin 1 < 3)"},
        {"id": "canonical_space", "fn": "check_spacing", "data": canonical,
         "key": "violations",
         "expected": [VS("S.M1", "M1", ["A", "B"], 1, 2)],
         "why": "Lab 04 input: exactly one space violation ([A,B], S.M1, gap 1 < 2)"},
        {"id": "canonical_enclosure", "fn": "check_enclosure", "data": canonical,
         "key": "violations",
         "expected": [VE("E.VIA_M2", "V", "M2", "VIA", 1, None)],
         "why": "Lab 05 input: exactly one enclosure violation (V, E.VIA_M2, detail null); "
                "E.VIA_M1 passes (margins 3/3/1/1 >= 1)"},
        {"id": "canonical_boolean", "fn": "check_boolean", "data": canonical,
         "key": "hits",
         "expected": [{"rule_id": "B.VIA_M1_not_M2", "type": "boolean",
                       "shapes": ["V"], "mode": "and_not"}],
         "why": "the boolean hit on V exists (1 hit) yet is NOT in the collected list (rule 6)"},
        {"id": "p2_boolean", "fn": "check_boolean", "data": PROBES["p2_boolean_excluded"],
         "key": "hits",
         "expected": [{"rule_id": "B.VIA_M1_not_M2", "type": "boolean",
                       "shapes": ["V"], "mode": "and_not"}],
         "why": "1 boolean hit while collect reports 0 records — the exclusion, proven"},
        {"id": "p5_enclosure", "fn": "check_enclosure", "data": PROBES["p5_enclosure_detail"],
         "key": "violations",
         "expected": [VE("E.VIA_M1", "V2", "M1", "VIA", 2, DET("Oa", 1, 4, 1, 4)),
                      VE("E.VIA_M1", "V3", "M1", "VIA", 2, None)],
         "why": "any-pass-wins (V1 absent), first-failing-outer detail (V2 -> Oa), null (V3)"},
    ]


# --------------------------------------------------------------------------------------
# Quiz verification: every quiz answer is recomputed from the backend (reference or --impl)
# --------------------------------------------------------------------------------------

class _Skip(Exception):
    """Raised by a quiz spec when the backend lacks the function it needs."""


def need(backend, name):
    fn = getattr(backend, name, None)
    if fn is None:
        raise _Skip(name)
    return fn


def quiz_specs() -> dict:
    """qid -> fn(ctx) -> the exact text of the correct choice, computed from the backend."""
    def collect(ctx, data):
        return need(ctx["backend"], "collect_violations")(copy.deepcopy(data))

    def q1(ctx):
        got = collect(ctx, ctx["canonical"])
        return str(got["count"]) if isinstance(got, dict) else "not a dict"

    def q2(ctx):
        got = collect(ctx, ctx["canonical"])
        types = [v.get("type") for v in got["violations"]]
        if types == ["width", "space", "enclosure"]:
            return "width, then space, then enclosure"
        return f"got order {types}"

    def q3(ctx):
        got = collect(ctx, ctx["canonical"])
        sp = next((v for v in got["violations"] if v.get("type") == "space"), None)
        return str(sp.get("rule_id")) if sp else "no space record"

    def q4(ctx):
        got = collect(ctx, ctx["canonical"])
        hit = any(v.get("rule_id") == "B.VIA_M1_not_M2" for v in got["violations"])
        return "Yes, as a fourth record" if hit else "No — boolean hits are not geometry violations"

    def q5(ctx):
        got = collect(ctx, ctx["canonical"])
        enc = next((v for v in got["violations"] if v.get("type") == "enclosure"), None)
        if not enc:
            return "no enclosure record"
        return ("null — no M2 shape contains V" if enc.get("detail") is None
                else f"detail {enc.get('detail')}")

    def q6(ctx):
        got = collect(ctx, ctx["examples"]["ex_boolean_excluded.json"])
        return str(got["count"]) if isinstance(got, dict) else "not a dict"

    def q7(ctx):
        got = collect(ctx, ctx["examples"]["ex_collect_order.json"])
        first = got["violations"][0].get("type") if got["violations"] else None
        return {"width": "the width violation on Q", "space": "the space violation on [P,Q]",
                "enclosure": "the enclosure violation on R",
                "boolean": "the boolean hit on R"}.get(first, f"got {first}")

    def q8(ctx):
        got = collect(ctx, ctx["canonical"])
        ok = all(isinstance(v.get("rule_id"), str) and v["rule_id"] for v in got["violations"])
        return ("Yes — every record carries the id of the deck rule that produced it" if ok
                else "No — rule_id is optional")

    return {"q1": q1, "q2": q2, "q3": q3, "q4": q4, "q5": q5, "q6": q6, "q7": q7, "q8": q8}


# --------------------------------------------------------------------------------------
# Backends: the reference, or a learner --impl module
# --------------------------------------------------------------------------------------

class ReferenceBackend:
    name = "reference"
    collect_violations = staticmethod(collect_violations)
    check_width = staticmethod(check_width)
    check_spacing = staticmethod(check_spacing)
    check_enclosure = staticmethod(check_enclosure)
    check_boolean = staticmethod(check_boolean)


class ImplBackend:
    """Wraps a learner module; missing functions stay missing (reported SKIP)."""

    def __init__(self, module, path):
        self.name = f"impl:{Path(path).name}"
        self.collect_violations = getattr(module, "collect_violations", None)
        self.check_width = getattr(module, "check_width", None)
        self.check_spacing = getattr(module, "check_spacing", None)
        self.check_enclosure = getattr(module, "check_enclosure", None)
        self.check_boolean = getattr(module, "check_boolean", None)


def load_impl(path: Path):
    spec = importlib.util.spec_from_file_location("learner_impl_under_test", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# --------------------------------------------------------------------------------------
# Result collection and reporting
# --------------------------------------------------------------------------------------

class Results:
    def __init__(self, show: bool):
        self.show = show
        self.counts = {"PASS": 0, "FAIL": 0, "SKIP": 0, "DELTA": 0}
        self.failures = []

    def report(self, status: str, group: str, tid: str, title: str, detail: str = ""):
        self.counts[status] = self.counts.get(status, 0) + 1
        print(f"[{status}] {group}/{tid} — {title}")
        if self.show and detail:
            for ln in detail.rstrip().splitlines():
                print(f"         {ln}")
        if status in ("FAIL", "DELTA"):
            self.failures.append(f"{group}/{tid}: {title}")

    def summary(self) -> int:
        c = self.counts
        print(f"\nRESULT: {c['PASS']} PASS, {c['FAIL']} FAIL, {c['DELTA']} DELTA, {c['SKIP']} SKIP")
        if self.failures:
            print("Failures:")
            for f in self.failures:
                print(f"  - {f}")
        return 1 if (c["FAIL"] or c["DELTA"]) else 0


def pretty(obj) -> str:
    return json.dumps(obj, indent=2, default=str)


# --------------------------------------------------------------------------------------
# Table runners
# --------------------------------------------------------------------------------------

def run_collect_tables(res: Results, tables: list, backend, impl_mode: bool):
    for t in tables:
        fn = backend.collect_violations
        if fn is None:
            res.report("SKIP", "collect", t["id"], t["title"] + " (no collect_violations in impl)")
            continue
        data = copy.deepcopy(t["data"])
        snapshot = copy.deepcopy(data)
        try:
            got = fn(data)
        except Exception as e:  # learner code may raise; that is a FAIL, not a crash
            res.report("FAIL", "collect", t["id"], t["title"], f"raised {type(e).__name__}: {e}")
            continue
        if impl_mode and data != snapshot:
            res.report("FAIL", "collect", t["id"],
                       t["title"] + " — impl MUTATED its input data (a check that changes state is not a check)")
            continue
        viols = got.get("violations") if isinstance(got, dict) else None
        count = got.get("count") if isinstance(got, dict) else None
        deck_ids = {r["id"] for r in t["data"]["deck"]}
        rid_ok = (isinstance(viols, list)
                  and all(isinstance(v, dict) and isinstance(v.get("rule_id"), str)
                          and v["rule_id"] and v["rule_id"] in deck_ids for v in viols))
        ok = (isinstance(viols, list)
              and norm_list(viols) == norm_list(t["expected"])
              and count == len(t["expected"])
              and rid_ok)
        detail = ""
        if res.show or not ok:
            detail = (f"expected ({len(t['expected'])}): {pretty(t['expected'])}\n"
                      f"actual:   {pretty(got)}\n"
                      f"rule_id check: {'ok' if rid_ok else 'MISSING/UNKNOWN rule_id on some record'}\n"
                      f"why: {t['why']}")
        res.report("PASS" if ok else "FAIL", "collect", t["id"],
                   t["title"] + ("" if ok else f" — why: {t['why']}"), detail)


def run_func_tables(res: Results, tables: list, backend, impl_mode: bool):
    for t in tables:
        fn = getattr(backend, t["fn"], None)
        if fn is None:
            res.report("SKIP", "func", t["id"], f"{t['fn']} (no {t['fn']} in impl)")
            continue
        data = copy.deepcopy(t["data"])
        snapshot = copy.deepcopy(data)
        try:
            got = fn(data)
        except Exception as e:
            res.report("FAIL", "func", t["id"], f"{t['fn']} raised {type(e).__name__}: {e}")
            continue
        if impl_mode and data != snapshot:
            res.report("FAIL", "func", t["id"], f"{t['fn']} MUTATED its input data")
            continue
        records = got.get(t["key"]) if isinstance(got, dict) else None
        count = got.get("count") if isinstance(got, dict) else None
        ok = (isinstance(records, list)
              and norm_list(records) == norm_list(t["expected"])
              and count == len(t["expected"]))
        detail = ""
        if res.show or not ok:
            detail = (f"expected: {pretty(t['expected'])}\nactual:   {pretty(got)}\nwhy: {t['why']}")
        res.report("PASS" if ok else "FAIL", "func", t["id"],
                   f"{t['fn']} on {t['id'].split('_', 1)[0]} — {t['why']}",
                   detail)


def run_quiz(res: Results, ctx: dict, backend, impl_mode: bool):
    if not QUIZ_PATH.exists():
        res.report("SKIP", "quiz", "quiz_json", "quiz.json not found")
        return
    quiz = json.loads(QUIZ_PATH.read_text(encoding="utf-8"))
    specs = quiz_specs()
    for q in quiz.get("questions", []):
        qid = q.get("id")
        spec = specs.get(qid)
        if spec is None:
            res.report("SKIP", "quiz", qid, "no checker spec for this question")
            continue
        try:
            expected_text = spec(ctx)
        except _Skip as e:
            res.report("SKIP", "quiz", qid, f"needs backend function {e} (not in impl)")
            continue
        except Exception as e:
            res.report("FAIL", "quiz", qid, f"spec raised {type(e).__name__}: {e}")
            continue
        choices = q.get("choices") or []
        answer = q.get("answer")
        ok = (isinstance(answer, int) and 0 <= answer < len(choices)
              and choices[answer] == expected_text)
        detail = (f"choices[answer={answer}]: "
                  f"{choices[answer] if isinstance(answer, int) and 0 <= answer < len(choices) else answer!r}\n"
                  f"recomputed:  {expected_text}")
        res.report("PASS" if ok else "FAIL", "quiz", qid,
                   f"quiz answer recomputed from the {'impl' if impl_mode else 'reference'}",
                   detail if (res.show or not ok) else "")


# --------------------------------------------------------------------------------------
# common/ cross-check (read-only import): the reference must agree with the course twin
# --------------------------------------------------------------------------------------

def run_common_parity(res: Results, canonical: dict, examples: dict):
    try:
        sys.path.insert(0, str(COMMON_DIR))
        import solvers  # noqa: F401
    except Exception as e:
        res.report("SKIP", "common", "import", f"common/ not importable ({type(e).__name__}: {e})")
        return
    finally:
        if str(COMMON_DIR) in sys.path:
            sys.path.remove(str(COMMON_DIR))

    instances = [("canonical", canonical), ("canonical_reversed", None)]
    rev = copy.deepcopy(canonical)
    rev["shapes"] = list(reversed(rev["shapes"]))
    instances[1] = ("canonical_reversed", rev)
    for name, data in PROBES.items():
        instances.append((name, data))
    p6r = copy.deepcopy(PROBES["p6_pair_order"])
    p6r["shapes"] = list(reversed(p6r["shapes"]))
    instances.append(("p6_pair_order_reversed", p6r))
    p7r = copy.deepcopy(PROBES["p7_equal_x0_tie"])
    p7r["shapes"] = list(reversed(p7r["shapes"]))
    instances.append(("p7_equal_x0_tie_reversed", p7r))
    for name in EXAMPLE_FILES:
        instances.append((name, examples[name]))

    for name, data in instances:
        ref = collect_violations(copy.deepcopy(data))
        try:
            com = solvers.collect_violations(copy.deepcopy(data))
        except Exception as e:
            res.report("FAIL", "common", name,
                       f"common solvers.collect_violations raised {type(e).__name__}: {e}")
            continue
        ok = norm_list(ref["violations"]) == norm_list(com["violations"]) and ref["count"] == com["count"]
        res.report("PASS" if ok else "FAIL", "common", name,
                   "reference == common/solvers.py collect_violations",
                   f"reference: {pretty(ref)}\ncommon:    {pretty(com)}" if (res.show or not ok) else "")

    for fname, key in (("check_width", "violations"), ("check_spacing", "violations"),
                       ("check_enclosure", "violations"), ("check_boolean", "hits")):
        ref = getattr(sys.modules[__name__], fname)(copy.deepcopy(canonical))
        try:
            com = getattr(solvers, fname)(copy.deepcopy(canonical))
        except Exception as e:
            res.report("FAIL", "common", fname,
                       f"common solvers.{fname} raised {type(e).__name__}: {e}")
            continue
        ok = norm_list(ref[key]) == norm_list(com[key]) and ref["count"] == com["count"]
        res.report("PASS" if ok else "FAIL", "common", fname,
                   f"reference == common/solvers.py {fname} (canonical)",
                   f"reference: {pretty(ref)}\ncommon:    {pretty(com)}" if (res.show or not ok) else "")


# --------------------------------------------------------------------------------------
# --vs-node: 0-DELTA parity against the browser lab's JS core (platform/assets/drc-core.js)
# --------------------------------------------------------------------------------------

NODE_PROBE_MJS = """\
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const [corePath, probesPath, outPath] = process.argv.slice(2);
const core = await import(pathToFileURL(corePath).href);
const probes = JSON.parse(fs.readFileSync(probesPath, "utf8"));
const results = {};
for (const [name, d] of Object.entries(probes)) {
  results[name] = {
    collect: core.collectViolations(d),
    width: core.checkWidth(d),
    space: core.checkSpacing(d),
    enclosure: core.checkEnclosure(d),
    boolean: core.checkBoolean(d),
  };
}
fs.writeFileSync(outPath, JSON.stringify({
  starter: core.STARTER, deck: core.DECK, chip: core.CHIP, goldens: core.GOLDENS, results,
}));
"""


def run_vs_node(res: Results, canonical: dict, examples: dict, core_js: Path):
    node = shutil.which("node")
    if node is None:
        res.report("SKIP", "vs-node", "node", "node not found on PATH")
        return
    if not core_js.exists():
        res.report("SKIP", "vs-node", "core", f"JS core not found: {core_js}")
        return

    probes = {"canonical": canonical}
    rev = copy.deepcopy(canonical)
    rev["shapes"] = list(reversed(rev["shapes"]))
    probes["canonical_reversed"] = rev
    for name, data in PROBES.items():
        probes[name] = data
    p6r = copy.deepcopy(PROBES["p6_pair_order"])
    p6r["shapes"] = list(reversed(p6r["shapes"]))
    probes["p6_pair_order_reversed"] = p6r
    p7r = copy.deepcopy(PROBES["p7_equal_x0_tie"])
    p7r["shapes"] = list(reversed(p7r["shapes"]))
    probes["p7_equal_x0_tie_reversed"] = p7r
    for name in EXAMPLE_FILES:
        probes[name] = examples[name]

    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        (td / "probe.mjs").write_text(NODE_PROBE_MJS, encoding="utf-8")
        (td / "probes.json").write_text(json.dumps(probes), encoding="utf-8")
        proc = subprocess.run(
            [node, str(td / "probe.mjs"), str(core_js), str(td / "probes.json"), str(td / "out.json")],
            capture_output=True, text=True, timeout=120)
        if proc.returncode != 0 or not (td / "out.json").exists():
            res.report("FAIL", "vs-node", "probe", "node probe failed",
                       (proc.stdout + proc.stderr).strip()[:2000])
            return
        out = json.loads((td / "out.json").read_text(encoding="utf-8"))

    # 1) hardcoded-copy guard: the JS twin's STARTER/DECK/CHIP must equal tiny_drc.json
    starter = out.get("starter") or {}
    js_shapes = starter.get("shapes") or []
    cshapes = canonical["shapes"]
    shape_diffs = []
    if [s.get("id") for s in js_shapes] != [s["id"] for s in cshapes]:
        shape_diffs.append(f"input order: JS {[s.get('id') for s in js_shapes]} vs JSON {[s['id'] for s in cshapes]}")
    for js_s in js_shapes:
        j = next((s for s in cshapes if s["id"] == js_s.get("id")), None)
        if j is None:
            shape_diffs.append(f"{js_s.get('id')}: missing in JSON")
            continue
        for k in ("layer", "x0", "y0", "x1", "y1"):
            if js_s.get(k) != j[k]:
                shape_diffs.append(f"{js_s.get('id')}.{k}: JS {js_s.get(k)!r} vs JSON {j[k]!r}")
    ok = not shape_diffs
    res.report("PASS" if ok else "FAIL", "vs-node", "hardcoded_shapes",
               "JS core STARTER.shapes == tiny_drc.json shapes (incl. input order)",
               "\n".join(shape_diffs) if (res.show or not ok) else "")

    js_deck = out.get("deck") or []
    deck_diffs = []
    if [r.get("id") for r in js_deck] != [r["id"] for r in canonical["deck"]]:
        deck_diffs.append(f"rule order: JS {[r.get('id') for r in js_deck]} vs JSON {[r['id'] for r in canonical['deck']]}")
    for js_r in js_deck:
        j = next((r for r in canonical["deck"] if r["id"] == js_r.get("id")), None)
        if j is None:
            deck_diffs.append(f"{js_r.get('id')}: missing in JSON")
            continue
        for k in set(j) | set(js_r):
            if js_r.get(k) != j.get(k):
                deck_diffs.append(f"{js_r.get('id')}.{k}: JS {js_r.get(k)!r} vs JSON {j.get(k)!r}")
    ok = not deck_diffs
    res.report("PASS" if ok else "FAIL", "vs-node", "hardcoded_deck",
               "JS core DECK == tiny_drc.json deck (all 8 rules, all fields, order)",
               "\n".join(deck_diffs) if (res.show or not ok) else "")

    js_chip = out.get("chip") or {}
    chip_diffs = [f"{k}: JS {js_chip.get(k)!r} vs JSON {canonical['chip'].get(k)!r}"
                  for k in ("x0", "y0", "x1", "y1") if js_chip.get(k) != canonical["chip"].get(k)]
    ok = not chip_diffs
    res.report("PASS" if ok else "FAIL", "vs-node", "hardcoded_chip",
               "JS core CHIP == tiny_drc.json chip",
               "\n".join(chip_diffs) if (res.show or not ok) else "")

    # 2) output parity: JS collectViolations/check* vs the Python reference, deep-diff.
    deltas = 0
    for name, data in probes.items():
        py = collect_violations(copy.deepcopy(data))
        js = (out.get("results") or {}).get(name, {}).get("collect")
        ok = (isinstance(js, dict)
              and norm_list(py["violations"]) == norm_list(js.get("violations"))
              and py["count"] == js.get("count"))
        if not ok:
            deltas += 1
        res.report("PASS" if ok else "DELTA", "vs-node", name,
                   "JS collectViolations == Python reference collect_violations",
                   f"python: {pretty(py)}\njs:     {pretty(js)}" if (res.show or not ok) else "")

    for fname, jskey, key in (("check_width", "width", "violations"),
                              ("check_spacing", "space", "violations"),
                              ("check_enclosure", "enclosure", "violations"),
                              ("check_boolean", "boolean", "hits")):
        py = globals()[fname](copy.deepcopy(canonical))
        js = (out.get("results") or {}).get("canonical", {}).get(jskey)
        ok = (isinstance(js, dict)
              and norm_list(py[key]) == norm_list(js.get(key))
              and py["count"] == js.get("count"))
        if not ok:
            deltas += 1
        res.report("PASS" if ok else "DELTA", "vs-node", f"canonical_{jskey}",
                   f"JS {jskey} == Python {fname} (canonical)",
                   f"python: {pretty(py)}\njs:     {pretty(js)}" if (res.show or not ok) else "")

    print(f"vs-node: {len(probes)} collect probe(s) + 4 per-type canonical probe(s), "
          f"{deltas} DELTA (integer-coordinate scope; float input is rejected by rule 8)")


# --------------------------------------------------------------------------------------
# --json: EXACTLY the lesson-animator pattern-scene data shape (storyboard.md "Pattern
# scene"; build_lesson.py add_pattern_data copies exactly these seven keys)
# --------------------------------------------------------------------------------------

def pattern_scene_json(instance: dict) -> dict:
    shapes = instance["shapes"]
    rules = derive_scene_rules(instance["deck"])
    collected = collect_violations(instance)["violations"]
    # Scene markers: the collected width+space records in COLLECT order, mapped to the
    # scene schema {type, layer, shapes, value, limit}.  NO rule_id (the scene marker
    # schema has none) and NO enclosure marker (the scene has no enclosure overlay; the
    # engine rejects any file marker not width/space-implied by shapes+rules, both ways).
    markers = [{"type": v["type"], "layer": v["layer"], "shapes": list(v["shapes"]),
                "value": v["value"], "limit": v["limit"]}
               for v in collected if v["type"] in ("width", "space")]
    # Measurements the engine re-verifies against the shapes: every shape's width, and
    # every same-layer pair's space gap on ruled layers — only pairs whose y-projections
    # overlap (the engine errors on a null gap).
    measurements = []
    for s in shapes:
        m = {"type": "width", "shapes": [s["id"]], "value": min(width(s), height(s))}
        lim = rules["min_width"].get(s["layer"])
        if lim is not None:
            m["limit"] = lim
        measurements.append(m)
    for layer, ms in rules["min_space"].items():
        ls = [s for s in shapes if s["layer"] == layer]
        for i, a in enumerate(ls):
            for b in ls[i + 1:]:
                g = horiz_gap(a, b)
                if g is None:
                    continue
                measurements.append({"type": "space", "shapes": [a["id"], b["id"]],
                                     "value": g, "limit": ms})
    colors = dict(LAYER_COLORS)
    for s in shapes:
        colors.setdefault(s["layer"], FALLBACK_COLOR)
    return {
        "chip": instance["chip"],
        "layers": instance.get("layers") or sorted({s["layer"] for s in shapes}),
        "colors": colors,
        "shapes": shapes,
        "rules": rules,
        "markers": markers,
        "measurements": measurements,
    }


# --------------------------------------------------------------------------------------
# main
# --------------------------------------------------------------------------------------

def resolve_path(arg: str) -> Path:
    """Resolve a user-given path: as given (CWD/absolute), then relative to examples/, then to the module dir."""
    p = Path(arg)
    if p.is_absolute() or p.exists():
        return p
    for base in (HERE, MODULE):
        alt = base / arg
        if alt.exists():
            return alt
    return p


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--show", action="store_true", help="print full actual-vs-expected detail")
    ap.add_argument("--impl", metavar="FILE", help="also check a learner implementation file")
    ap.add_argument("--vs-node", action="store_true", help="also diff against the JS core (0 DELTA)")
    ap.add_argument("--json", action="store_true", help="emit the pattern-scene lesson data (stdout)")
    ap.add_argument("--data", metavar="FILE", help="instance file (default: examples/tiny_drc.json)")
    ap.add_argument("--core-js", metavar="FILE", default=str(DEFAULT_CORE_JS),
                    help="path to drc-core.js for --vs-node")
    args = ap.parse_args()

    data_path = resolve_path(args.data) if args.data else DEFAULT_DATA
    try:
        canonical = load_instance(data_path)
    except (ValueError, KeyError, json.JSONDecodeError) as e:
        print(f"FAIL: {data_path}: {e}")
        print("(rule 8: coordinates must be integers — the float policy rejects non-integer input)")
        return 1

    examples = {}
    for name in EXAMPLE_FILES:
        p = HERE / name
        if p.exists():
            try:
                examples[name] = load_instance(p)
            except (ValueError, KeyError, json.JSONDecodeError) as e:
                print(f"FAIL: {p}: {e}")
                return 1

    if args.json:
        print(json.dumps(pattern_scene_json(canonical), indent=2))
        return 0

    res = Results(show=args.show)
    backend = ReferenceBackend()
    impl_mode = False
    if args.impl:
        impl_path = resolve_path(args.impl)
        if not impl_path.exists():
            print(f"FAIL: --impl file not found: {impl_path}")
            return 1
        try:
            module = load_impl(impl_path)
        except Exception as e:
            print(f"FAIL: cannot import --impl {impl_path}: {type(e).__name__}: {e}")
            return 1
        backend = ImplBackend(module, impl_path)
        impl_mode = True
        print(f"Checking implementation: {impl_path}\n")

    run_collect_tables(res, build_collect_tables(canonical, examples), backend, impl_mode)
    run_func_tables(res, build_func_tables(canonical), backend, impl_mode)

    ctx = {"canonical": canonical, "examples": examples, "backend": backend}
    run_quiz(res, ctx, backend, impl_mode)

    if not impl_mode:
        run_common_parity(res, canonical, examples)
    if args.vs_node:
        run_vs_node(res, canonical, examples, Path(args.core_js))

    return res.summary()


if __name__ == "__main__":
    sys.exit(main())
