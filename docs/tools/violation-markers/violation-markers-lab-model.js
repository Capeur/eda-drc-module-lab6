/**
 * violation-markers-lab-model.js — PURE MODEL for the Lab 06 "DRC violations" browser lab
 * (learn_drc / module02-03-violation-markers). No DOM and no UI text: importable from Node
 * (tests drive it with node) and from the UI (violation-markers.js), which takes all labels
 * from violation-markers-strings.js.
 *
 * Scope (CURRICULUM_MAP.md, Lab 06 row — binding): this lab is the ORCHESTRATION layer. It owns
 * the collect pipeline (width ++ space ++ enclosure, in that fixed order), the unified marker
 * list with rule_id on every record, the count golden 3 on the canonical instance, and the
 * boolean-exclusion pitfall. Labs 02–05 own the deck load and the single-type checkers; their
 * semantics are imported read-only from the shared core and never re-implemented or re-taught
 * here. The N+1 ban is respected: no boolean run/hit list (Lab 08), no cross-layer classifier
 * (Lab 07), no engine run / ok flag / goldens tally (Lab 09), no offline compare (Lab 10).
 *
 * The rule engine itself is NOT re-implemented: the pure checkers are imported read-only from
 * platform/assets/drc-core.js, which Gate 0 verified equal to the Stage 2 checker
 * (courses/learn_drc/module02-03-violation-markers/examples/violation_markers_check.py) on every
 * integer probe (0 unexpected DELTAs; the checker's --vs-node reports 0 DELTA). This model adds
 * only what drc-core does not have: the lab instances, the lab state machine, the learner
 * actions, the challenge CHECKS (pure functions of the state) and the widget views.
 *
 * UX v2 (2026-12-27, "Interactive Lab UX v2" standing rule): FIVE progressive video-aligned
 * challenges on a clickable difficulty step bar (1 Warm-up -> 5 Sign-off) plus a Sandbox toggle;
 * direct canvas manipulation (click select, pointer-drag move, edge/corner handles resize,
 * Arrow / Shift+Arrow keyboard nudging) replaces the old SELECT/MOVE/RESIZE button rows;
 * pressing Collect both runs the pipeline and evaluates the active challenge (no Start/Check
 * ceremony). The 5 challenges align to the lesson parts: part 1 (one run, one list) -> warm-up,
 * part 4 (record one/two/three) -> guided + multi-rule, the equal-limit example -> edge case,
 * and the signoff reading of the whole list -> sign-off.
 *
 * Anti-gaming invariants (Gate 0 §3 / §Constraints-e, closed structurally here):
 *  - collected is null until the learner presses Collect (learnerCollect is only called from the
 *    Collect button's DOM handler); step clicks / reset / preset loads only ever call resetState.
 *  - every challenge check requires clean(state) = userActed && !revealed && collected !== null;
 *    userActed is set only by learner action functions and cleared by every reset.
 *  - an edit after a collect CANCELS the run (collected -> null, runsCancelled++).
 *  - the study reveal (applyReveal, Sandbox only) never sets collected; it only taints
 *    (revealed = true). Sandbox collects never evaluate a challenge (UI wiring).
 *  - checks are pure readers: they never mutate the state (tests assert this).
 *  - no check reads a framework mode flag or a GOLDENS constant; every expectation below is
 *    computed by RUNNING the pipeline on the instances (GOLDEN), and tests pin those runs
 *    against the Python checker.
 *
 * Instance data mirrors courses/learn_drc/module02-03-violation-markers/examples/*.json
 * (canonical = tiny_drc.json). tests pin every instance against its JSON file and pin drc-core's
 * hardcoded STARTER/DECK/CHIP against tiny_drc.json.
 */

import {
  collectViolations,
  checkWidth,
  checkSpacing,
  checkEnclosure,
  cloneDesign,
} from "../../assets/drc-core.js";

export { collectViolations, checkWidth, checkSpacing, checkEnclosure };

// ---------------------------------------------------------------------------
// Instances (mirror the module's examples/*.json — pinned by the tests)
// ---------------------------------------------------------------------------

export const INSTANCES = {
  canonical: {
    chip: { x0: 0, y0: 0, x1: 24, y1: 16 },
    layers: ["M1", "M2", "VIA"],
    shapes: [
      { id: "A", layer: "M1", x0: 2, y0: 2, x1: 10, y1: 6 },
      { id: "B", layer: "M1", x0: 11, y0: 2, x1: 15, y1: 5 },
      { id: "D", layer: "M1", x0: 18, y0: 2, x1: 19, y1: 8 },
      { id: "C", layer: "M2", x0: 4, y0: 8, x1: 14, y1: 12 },
      { id: "V", layer: "VIA", x0: 5, y0: 3, x1: 7, y1: 5 },
    ],
    deck: [
      { id: "W.M1", type: "width", layer: "M1", limit: 3 },
      { id: "W.M2", type: "width", layer: "M2", limit: 3 },
      { id: "W.VIA", type: "width", layer: "VIA", limit: 2 },
      { id: "S.M1", type: "space", layer: "M1", limit: 2 },
      { id: "S.M2", type: "space", layer: "M2", limit: 2 },
      { id: "E.VIA_M1", type: "enclosure", inner: "VIA", outer: "M1", limit: 1 },
      { id: "E.VIA_M2", type: "enclosure", inner: "VIA", outer: "M2", limit: 1 },
      { id: "B.VIA_M1_not_M2", type: "boolean", mode: "and_not", inner: "VIA", must: "M1", must_not: "M2" },
    ],
  },
  ex_collect_order: {
    chip: { x0: 0, y0: 0, x1: 24, y1: 16 },
    layers: ["M1", "M2", "VIA"],
    shapes: [
      { id: "P", layer: "M1", x0: 2, y0: 2, x1: 8, y1: 6 },
      { id: "Q", layer: "M1", x0: 9, y0: 2, x1: 10, y1: 8 },
      { id: "R", layer: "VIA", x0: 3, y0: 3, x1: 4, y1: 4 },
    ],
    deck: [
      { id: "S.M1", type: "space", layer: "M1", limit: 2 },
      { id: "W.M1", type: "width", layer: "M1", limit: 3 },
      { id: "E.VIA_M2", type: "enclosure", inner: "VIA", outer: "M2", limit: 1 },
      { id: "B.VIA_M1_not_M2", type: "boolean", mode: "and_not", inner: "VIA", must: "M1", must_not: "M2" },
    ],
  },
  ex_boolean_excluded: {
    chip: { x0: 0, y0: 0, x1: 16, y1: 12 },
    layers: ["M1", "M2", "VIA"],
    shapes: [
      { id: "A", layer: "M1", x0: 1, y0: 1, x1: 9, y1: 9 },
      { id: "V", layer: "VIA", x0: 3, y0: 3, x1: 5, y1: 5 },
    ],
    deck: [
      { id: "W.M1", type: "width", layer: "M1", limit: 3 },
      { id: "S.M1", type: "space", layer: "M1", limit: 2 },
      { id: "E.VIA_M1", type: "enclosure", inner: "VIA", outer: "M1", limit: 1 },
      { id: "B.VIA_M1_not_M2", type: "boolean", mode: "and_not", inner: "VIA", must: "M1", must_not: "M2" },
    ],
  },
  ex_equal_limit: {
    chip: { x0: 0, y0: 0, x1: 20, y1: 12 },
    layers: ["M1", "M2", "VIA"],
    shapes: [
      { id: "E", layer: "M2", x0: 1, y0: 1, x1: 4, y1: 6 },
      { id: "F", layer: "M2", x0: 6, y0: 1, x1: 9, y1: 6 },
      { id: "G", layer: "VIA", x0: 2, y0: 2, x1: 3, y1: 3 },
    ],
    deck: [
      { id: "W.M2", type: "width", layer: "M2", limit: 3 },
      { id: "S.M2", type: "space", layer: "M2", limit: 2 },
      { id: "E.VIA_M2", type: "enclosure", inner: "VIA", outer: "M2", limit: 1 },
    ],
  },
  ex_touching: {
    chip: { x0: 0, y0: 0, x1: 16, y1: 12 },
    layers: ["M1", "M2", "VIA"],
    shapes: [
      { id: "T1", layer: "M1", x0: 1, y0: 1, x1: 5, y1: 5 },
      { id: "T2", layer: "M1", x0: 5, y0: 1, x1: 9, y1: 5 },
      { id: "T3", layer: "M1", x0: 1, y0: 5, x1: 5, y1: 9 },
    ],
    deck: [
      { id: "W.M1", type: "width", layer: "M1", limit: 3 },
      { id: "S.M1", type: "space", layer: "M1", limit: 2 },
    ],
  },
  ex_enclosure_detail: {
    chip: { x0: 0, y0: 0, x1: 40, y1: 40 },
    layers: ["M1", "M2", "VIA"],
    shapes: [
      { id: "Oa", layer: "M1", x0: 1, y0: 1, x1: 7, y1: 7 },
      { id: "Ob", layer: "M1", x0: 0, y0: 0, x1: 20, y1: 20 },
      { id: "V1", layer: "VIA", x0: 5, y0: 5, x1: 6, y1: 6 },
      { id: "V2", layer: "VIA", x0: 1, y0: 1, x1: 2, y1: 2 },
      { id: "V3", layer: "VIA", x0: 30, y0: 30, x1: 31, y1: 31 },
    ],
    deck: [
      { id: "E.VIA_M1", type: "enclosure", inner: "VIA", outer: "M1", limit: 2 },
    ],
  },
};

export const INSTANCE_IDS = Object.keys(INSTANCES);

// ---------------------------------------------------------------------------
// Golden runs — computed by RUNNING the pipeline, never hardcoded
// ---------------------------------------------------------------------------

export const GOLDEN = Object.fromEntries(
  INSTANCE_IDS.map((id) => [id, collectViolations(cloneDesign(INSTANCES[id]))])
);

// ---------------------------------------------------------------------------
// Widget views (pure functions of a design — they never touch the lab state)
// ---------------------------------------------------------------------------

/**
 * The collect pipeline step by step on a design: step k holds the running list after the
 * first k type steps (0 = nothing, 1 = width, 2 = width+space, 3 = width+space+enclosure),
 * plus the records that step added. The final step equals collectViolations(design).
 */
export function collectPrefixes(design) {
  const w = checkWidth(design).violations;
  const s = checkSpacing(design).violations;
  const e = checkEnclosure(design).violations;
  return [
    { step: 0, type: null, added: [], records: [] },
    { step: 1, type: "width", added: w, records: [...w] },
    { step: 2, type: "space", added: s, records: [...w, ...s] },
    { step: 3, type: "enclosure", added: e, records: [...w, ...s, ...e] },
  ];
}

/** Live per-type record counts on a design (the tally widget). */
export function typeTally(design) {
  const width = checkWidth(design).count;
  const space = checkSpacing(design).count;
  const enclosure = checkEnclosure(design).count;
  return { width, space, enclosure, total: width + space + enclosure };
}

/** Per-type marker schema key lists, in display order (the inspector widget). */
export const SCHEMA_KEYS = {
  width: ["rule_id", "type", "layer", "shapes", "value", "limit"],
  space: ["rule_id", "type", "layer", "shapes", "value", "limit"],
  enclosure: ["rule_id", "type", "shapes", "inner", "outer_layer", "inner_layer", "limit", "detail"],
};

/** Shape ids a record points at (for the canvas highlight). */
export function recordShapeIds(rec) {
  if (!rec) return [];
  if (Array.isArray(rec.shapes)) return rec.shapes;
  if (rec.inner) return [rec.inner];
  return [];
}

// ---------------------------------------------------------------------------
// Canvas mapping (pure; mirrors worldToScreen in pattern-matching-core.js, which is
// read-only and does not export it — pad 28, uniform min scale, centered)
// ---------------------------------------------------------------------------

export const CANVAS_PAD = 28;

export function worldToScreen(chip, W, H) {
  const sx = (W - 2 * CANVAS_PAD) / (chip.x1 - chip.x0);
  const sy = (H - 2 * CANVAS_PAD) / (chip.y1 - chip.y0);
  const s = Math.min(sx, sy);
  const ox = CANVAS_PAD + ((W - 2 * CANVAS_PAD) - s * (chip.x1 - chip.x0)) / 2;
  const oy = CANVAS_PAD + ((H - 2 * CANVAS_PAD) - s * (chip.y1 - chip.y0)) / 2;
  return {
    scale: s,
    map(x, y) {
      return { x: ox + (x - chip.x0) * s, y: oy + (chip.y1 - y) * s };
    },
  };
}

/** chip coords -> CSS-pixel point inside the canvas. */
export function chipToCanvas(chip, x, y, W, H) {
  return worldToScreen(chip, W, H).map(x, y);
}

/** CSS-pixel point inside the canvas -> chip coords (inverse of chipToCanvas). */
export function canvasToChip(chip, px, py, W, H) {
  const t = worldToScreen(chip, W, H);
  return { x: chip.x0 + (px - (t.map(chip.x0, chip.y1).x)) / t.scale, y: chip.y1 - (py - t.map(chip.x0, chip.y1).y) / t.scale };
}

// ---------------------------------------------------------------------------
// Lab state and learner actions
// ---------------------------------------------------------------------------

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Lab state. collected is the ONLY challenge-relevant product and it is null until the
 * learner presses Collect; every reset clears it together with userActed, so no challenge
 * can pass on load, on a step click, from a preset or from the study reveal.
 * seenRules unions the rule_ids of every collect run since the last reset — the edge-case
 * challenge uses it to prove the learner actually crossed the limit and came back.
 */
export function createState(instanceId = "canonical") {
  const s = {};
  resetState(s, instanceId);
  return s;
}

export function resetState(s, instanceId = "canonical") {
  if (!INSTANCES[instanceId]) instanceId = "canonical";
  s.instanceId = instanceId;
  s.design = cloneDesign(INSTANCES[instanceId]);
  s.selected = s.design.shapes.length ? s.design.shapes[0].id : null;
  s.collected = null; // only learnerCollect ever sets this
  s.touched = [];
  s.edited = false;
  s.revealed = false;
  s.userActed = false;
  s.runsCancelled = 0;
  s.collectCount = 0;
  s.seenRules = [];
  return s;
}

function markActed(s) {
  s.userActed = true;
}

/** Learner selects a shape (canvas click/tap). Not an edit by itself. */
export function selectShape(s, id) {
  if (!s.design.shapes.some((x) => x.id === id)) return false;
  s.selected = id;
  markActed(s);
  return true;
}

function shapeById(s, id) {
  return s.design.shapes.find((x) => x.id === id) || null;
}

/**
 * Learner edit (move / resize). Any edit after a collect CANCELS the run: the collected
 * list is stale, so it is dropped and runsCancelled counts the cancellation. A clamped
 * no-op (the shape cannot move further) is not an edit.
 */
function learnerEdit(s, id, mutate) {
  const shape = shapeById(s, id);
  if (!shape) return false;
  const before = { x0: shape.x0, y0: shape.y0, x1: shape.x1, y1: shape.y1 };
  mutate(shape, s.design.chip);
  if (shape.x0 === before.x0 && shape.y0 === before.y0 && shape.x1 === before.x1 && shape.y1 === before.y1) {
    return false;
  }
  if (s.collected) {
    s.collected = null;
    s.runsCancelled += 1;
  }
  s.edited = true;
  if (!s.touched.includes(id)) s.touched.push(id);
  markActed(s);
  return true;
}

/** Move a shape by (dx, dy), clamped inside the chip (integer steps). Keyboard nudge. */
export function moveShape(s, id, dx, dy) {
  return learnerEdit(s, id, (sh, chip) => {
    const w = sh.x1 - sh.x0;
    const h = sh.y1 - sh.y0;
    const nx0 = clamp(sh.x0 + dx, chip.x0, chip.x1 - w);
    const ny0 = clamp(sh.y0 + dy, chip.y0, chip.y1 - h);
    sh.x0 = nx0;
    sh.x1 = nx0 + w;
    sh.y0 = ny0;
    sh.y1 = ny0 + h;
  });
}

/**
 * Move a shape so its origin lands on (nx0, ny0) — the pointer-drag path. Coordinates are
 * rounded to the integer grid and clamped inside the chip; a clamped no-op is not an edit.
 */
export function moveShapeTo(s, id, nx0, ny0) {
  return learnerEdit(s, id, (sh, chip) => {
    const w = sh.x1 - sh.x0;
    const h = sh.y1 - sh.y0;
    const cx0 = clamp(Math.round(nx0), chip.x0, chip.x1 - w);
    const cy0 = clamp(Math.round(ny0), chip.y0, chip.y1 - h);
    sh.x0 = cx0;
    sh.x1 = cx0 + w;
    sh.y0 = cy0;
    sh.y1 = cy0 + h;
  });
}

/** Resize one edge by delta (edge: "left"|"right"|"bottom"|"top"), min size 1, inside chip. */
export function resizeShape(s, id, edge, delta) {
  return learnerEdit(s, id, (sh, chip) => {
    if (edge === "right") sh.x1 = clamp(sh.x1 + delta, sh.x0 + 1, chip.x1);
    else if (edge === "left") sh.x0 = clamp(sh.x0 + delta, chip.x0, sh.x1 - 1);
    else if (edge === "top") sh.y1 = clamp(sh.y1 + delta, sh.y0 + 1, chip.y1);
    else if (edge === "bottom") sh.y0 = clamp(sh.y0 + delta, chip.y0, sh.y1 - 1);
  });
}

/**
 * Resize by absolute edge positions — the handle-drag path. `edges` may carry any of
 * {left, right, bottom, top} as absolute chip coordinates (rounded to the integer grid,
 * clamped inside the chip, min size 1). A clamped no-op is not an edit.
 */
export function resizeShapeTo(s, id, edges) {
  return learnerEdit(s, id, (sh, chip) => {
    if (edges.left != null) sh.x0 = clamp(Math.round(edges.left), chip.x0, sh.x1 - 1);
    if (edges.bottom != null) sh.y0 = clamp(Math.round(edges.bottom), chip.y0, sh.y1 - 1);
    if (edges.right != null) sh.x1 = clamp(Math.round(edges.right), sh.x0 + 1, chip.x1);
    if (edges.top != null) sh.y1 = clamp(Math.round(edges.top), sh.y0 + 1, chip.y1);
  });
}

/** Preset load (Sandbox presets dropdown): a fresh workspace on another instance. Never counts as a build. */
export function loadInstance(s, instanceId) {
  if (!INSTANCES[instanceId]) return false;
  resetState(s, instanceId);
  return true;
}

/**
 * THE collect run — only ever called from the Collect button's DOM handler. Runs the whole
 * deck on the current design and stores the unified marker list (width ++ space ++
 * enclosure, rule_id on every record, boolean hits never collected). Every rule id seen in
 * any run since the last reset is unioned into seenRules (the edge-case check reads it).
 */
export function learnerCollect(s) {
  s.collected = collectViolations(s.design);
  s.collectCount += 1;
  for (const v of s.collected.violations) {
    if (!s.seenRules.includes(v.rule_id)) s.seenRules.push(v.rule_id);
  }
  markActed(s);
  return s.collected;
}

/** Study reveal (Sandbox only): shows the reference list for the current design; taints the attempt. */
export function applyReveal(s) {
  s.revealed = true;
  markActed(s);
}

// ---------------------------------------------------------------------------
// Challenges (pure checks; texts live in violation-markers-strings.js)
// ---------------------------------------------------------------------------

/** Key-order-insensitive deep equality for record lists. */
export function deepEq(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => deepEq(v, b[i]));
  }
  if (typeof a === "object") {
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    if (!deepEq(ka, kb)) return false;
    return ka.every((k) => deepEq(a[k], b[k]));
  }
  return false;
}

/** The anti-gaming gate every check starts from. */
const hasRun = (s) => s.userActed === true && s.revealed === false && s.collected !== null;

const G = GOLDEN.canonical.violations;

/** rule_ids of the width/space rules of a design's deck (the strict-< rules). */
function widthSpaceRuleIds(design) {
  return design.deck.filter((r) => r.type === "width" || r.type === "space").map((r) => r.id);
}

/** The enclosure rule id that encloses VIA in M2 on the canonical deck (E.VIA_M2). */
const E_VIA_M2 = INSTANCES.canonical.deck.find((r) => r.type === "enclosure" && r.outer === "M2").id;

/**
 * True when the design still sits EXACTLY on a width limit and on a space limit (the
 * equal-to-limit edge case): some shape's thin side equals its width rule's limit, and some
 * same-layer pair's gap equals its space rule's limit. Data-driven from the deck, so it
 * stays correct if the instance data changes.
 */
export function atLimit(design) {
  const widthAtLimit = design.deck
    .filter((r) => r.type === "width")
    .some((rule) =>
      design.shapes
        .filter((s) => s.layer === rule.layer)
        .some((s) => Math.min(s.x1 - s.x0, s.y1 - s.y0) === rule.limit)
    );
  const spaceAtLimit = design.deck.filter((r) => r.type === "space").some((rule) => {
    const sh = design.shapes.filter((s) => s.layer === rule.layer);
    for (let i = 0; i < sh.length; i++) {
      for (let j = i + 1; j < sh.length; j++) {
        const a = sh[i];
        const b = sh[j];
        if (!(a.y0 < b.y1 && b.y0 < a.y1)) continue; // no y projection overlap -> no gap
        const gap = a.x1 <= b.x0 ? b.x0 - a.x1 : b.x1 <= a.x0 ? a.x0 - b.x1 : 0;
        if (gap === rule.limit) return true;
      }
    }
    return false;
  });
  return widthAtLimit && spaceAtLimit;
}

/** Every collected record is one of the canonical golden records (no new marker introduced). */
const onlyGoldenRecords = (s) => s.collected.violations.every((v) => G.some((g) => deepEq(v, g)));

/**
 * 5 progressive challenges (UX v2 step bar: 1 Warm-up -> 5 Sign-off), aligned to the lesson
 * parts and to Lab 06's violation-marker collection scope. Nothing passes on load, on a step
 * click, on Reset, from a Sandbox preset or from the study reveal: every check requires a
 * learner-collected run (hasRun) on the pinned instance, and the edit challenges additionally
 * require the learner's own edits (touched / edited). All expectations are computed from
 * GOLDEN (running code), and tests pin every one against the Python checker.
 */
export const CHALLENGES = [
  {
    // Lesson part 1 "One run, one list": press Collect on the tiny chip -> exactly the 3
    // canonical markers, in pipeline order (W.M1, S.M1, E.VIA_M2).
    id: "warm-up",
    level: 1,
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      s.collected.count === 3 &&
      deepEq(s.collected.violations, G),
  },
  {
    // Lesson part 4 "Record one / record two": clear exactly ONE canonical violation by hand
    // (widen D to kill W.M1, or nudge B/A apart to kill S.M1) without introducing another:
    // the count drops to 2 and every remaining record is still a canonical golden record.
    id: "guided",
    level: 2,
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      s.touched.length > 0 &&
      s.collected.count === 2 &&
      onlyGoldenRecords(s),
  },
  {
    // The equal-limit example (strict < vs <=): everything starts exactly AT its limit, so the
    // pristine collect reports 0. The learner must push a width/space rule past its limit
    // (a width/space rule id appears in seenRules), then bring the design back to exactly the
    // limit and collect 0 again — equal is legal.
    id: "edge-case",
    level: 3,
    instance: "ex_equal_limit",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "ex_equal_limit" &&
      s.collected.count === 0 &&
      widthSpaceRuleIds(s.design).some((id) => s.seenRules.includes(id)) &&
      atLimit(s.design),
  },
  {
    // Lesson part 4 "Record three" + the cross-layer enclosure interplay: clear the E.VIA_M2
    // enclosure marker CLEANLY — V must stay enclosed by M1 (E.VIA_M1 must not appear) and no
    // other new marker may appear; every remaining record is a canonical golden record.
    id: "multi-rule",
    level: 4,
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      s.touched.length > 0 &&
      !s.collected.violations.some((v) => v.rule_id === E_VIA_M2) &&
      onlyGoldenRecords(s),
  },
  {
    // Sign-off reading of the whole list: resolve EVERY violation on the canonical chip by
    // hand until Collect reports 0 markers (width, space and enclosure all clear, no new ones).
    id: "sign-off",
    level: 5,
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      s.edited === true &&
      s.collected.count === 0,
  },
];

export const CHALLENGE_IDS = CHALLENGES.map((c) => c.id);
