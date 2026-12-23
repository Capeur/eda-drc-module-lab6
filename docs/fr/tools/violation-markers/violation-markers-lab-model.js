/**
 * violation-markers-lab-model.js — PURE MODEL for the Lab 06 "DRC violations" browser lab
 * (learn_drc / module02-03-violation-markers). No DOM and no UI text: importable from Node
 * (tests/test_model_vs_checker.py drives it with node) and from the UI (violation-markers.js),
 * which takes all labels from violation-markers-strings.js.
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
 * Anti-gaming invariants (Gate 0 §3 / §Constraints-e, closed structurally here):
 *  - collected is null until the learner presses Collect (learnerCollect is only called from the
 *    Collect button's DOM handler); setup/reset only ever call resetState.
 *  - every challenge check requires clean(state) = userActed && !revealed && collected !== null;
 *    userActed is set only by learner action functions and cleared by every reset.
 *  - an edit after a collect CANCELS the run (collected -> null, runsCancelled++).
 *  - the study reveal (applyReveal) never sets collected; it only taints (revealed = true).
 *  - checks are pure readers: they never mutate the state (tests assert this).
 *  - no check reads a framework mode flag or a GOLDENS constant; every expectation below is
 *    computed by RUNNING the pipeline on the instances (GOLDEN), and tests pin those runs
 *    against the Python checker.
 *
 * Instance data mirrors courses/learn_drc/module02-03-violation-markers/examples/*.json
 * (canonical = tiny_drc.json). tests/test_model_vs_checker.py pins every instance against its
 * JSON file and pins drc-core's hardcoded STARTER/DECK/CHIP against tiny_drc.json.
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
 * can pass on load, on Start, from a preset or from the study reveal.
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
  return s;
}

function markActed(s) {
  s.userActed = true;
}

/** Learner selects a shape (canvas click or shape button). Not an edit by itself. */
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

/** Move a shape by (dx, dy), clamped inside the chip (integer steps). */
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

/** Resize one edge by delta (edge: "left"|"right"|"bottom"|"top"), min size 1, inside chip. */
export function resizeShape(s, id, edge, delta) {
  return learnerEdit(s, id, (sh, chip) => {
    if (edge === "right") sh.x1 = clamp(sh.x1 + delta, sh.x0 + 1, chip.x1);
    else if (edge === "left") sh.x0 = clamp(sh.x0 + delta, chip.x0, sh.x1 - 1);
    else if (edge === "top") sh.y1 = clamp(sh.y1 + delta, sh.y0 + 1, chip.y1);
    else if (edge === "bottom") sh.y0 = clamp(sh.y0 + delta, chip.y0, sh.y1 - 1);
  });
}

/** Preset load: a fresh workspace on another instance. Never counts as a build. */
export function loadInstance(s, instanceId) {
  if (!INSTANCES[instanceId]) return false;
  resetState(s, instanceId);
  return true;
}

/**
 * THE collect run — only ever called from the Collect button's DOM handler. Runs the whole
 * deck on the current design and stores the unified marker list (width ++ space ++
 * enclosure, rule_id on every record, boolean hits never collected).
 */
export function learnerCollect(s) {
  s.collected = collectViolations(s.design);
  s.collectCount += 1;
  markActed(s);
  return s.collected;
}

/** Study reveal: shows the reference list for the current design; taints the attempt. */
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

const ruleIds = (list) => list.map((v) => v.rule_id);
const types = (list) => list.map((v) => v.type);

/** The anti-gaming gate every check starts from. */
const hasRun = (s) => s.userActed === true && s.revealed === false && s.collected !== null;

const G = GOLDEN.canonical.violations;
const G_NO_WIDTH = G.filter((v) => v.type !== "width");
const G_ONLY_ENCLOSURE = G.filter((v) => v.type === "enclosure");

/**
 * 9 challenges (2 Intro / 5 Practice / 2 Stretch). Nothing passes on page load, on Start
 * (preset), on Reset or from the study reveal: every check requires a learner-collected run
 * (hasRun) on the pinned instance, and the edit challenges additionally require the learner's
 * own edits (touched). All expectations are computed from GOLDEN (running code), and
 * tests/test_model_vs_checker.py pins every one against the Python checker.
 */
export const CHALLENGES = [
  {
    id: "collect-run",
    level: "Intro",
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      s.collected.count === 3 &&
      s.collected.violations.length === 3 &&
      s.collected.violations.every((v) => typeof v.rule_id === "string" && v.rule_id.length > 0),
  },
  {
    id: "marker-order",
    level: "Intro",
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      deepEq(ruleIds(s.collected.violations), ruleIds(G)) &&
      deepEq(types(s.collected.violations), ["width", "space", "enclosure"]),
  },
  {
    id: "marker-schemas",
    level: "Practice",
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      deepEq(s.collected.violations, G) &&
      s.collected.violations.every((v) =>
        v.type === "enclosure"
          ? "inner" in v && "outer_layer" in v && "inner_layer" in v && "detail" in v && !("value" in v) && !("layer" in v)
          : "value" in v && "limit" in v && "layer" in v
      ),
  },
  {
    id: "boolean-stays-out",
    level: "Practice",
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      s.collected.count === 3 &&
      s.collected.violations.every((v) => v.type !== "boolean") &&
      deepEq(ruleIds(s.collected.violations), ruleIds(G)),
  },
  {
    id: "deck-order-trap",
    level: "Practice",
    instance: "canonical", // the learner loads ex_collect_order themselves (prompt says so)
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "ex_collect_order" &&
      deepEq(s.collected.violations, GOLDEN.ex_collect_order.violations) &&
      s.collected.violations.length > 0 &&
      s.collected.violations[0].type === "width",
  },
  {
    id: "boolean-excluded",
    level: "Practice",
    instance: "canonical", // the learner loads ex_boolean_excluded themselves
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "ex_boolean_excluded" &&
      s.collected.count === 0 &&
      s.collected.violations.length === 0,
  },
  {
    id: "fix-width-by-hand",
    level: "Practice",
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      s.touched.includes("D") &&
      s.collected.count === 2 &&
      deepEq(s.collected.violations, G_NO_WIDTH),
  },
  {
    id: "fix-two-by-hand",
    level: "Stretch",
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      s.touched.includes("D") &&
      s.touched.includes("B") &&
      s.collected.count === 1 &&
      deepEq(s.collected.violations, G_ONLY_ENCLOSURE),
  },
  {
    id: "recollect-after-edit",
    level: "Stretch",
    instance: "canonical",
    check: (s) =>
      hasRun(s) &&
      s.instanceId === "canonical" &&
      s.runsCancelled >= 1 &&
      deepEq(s.collected.violations, collectViolations(s.design).violations),
  },
];

export const CHALLENGE_IDS = CHALLENGES.map((c) => c.id);
