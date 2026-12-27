/**
 * violation-markers.js — UI for the Lab 06 "DRC violations" browser lab, UX v2 (2026-12-27),
 * restyled on the shared "Dark Silicon CAD" design system (Option A, lesson-animator v5.13.0 palette).
 * This file only renders and wires events: every rule, state and challenge check lives in the
 * pure model violation-markers-lab-model.js, every label in violation-markers-strings.js.
 * Hit-testing (hitShape) is imported read-only from platform/assets/drc-core.js; the board itself
 * is drawn by the LAB-OWNED renderer drawChipBoard below (the shared drawPatternMatching hardcodes
 * the old palette, so it is no longer used). The HiDPI backing store comes from the shared
 * canvas-hires.js helper. The lab is SELF-CONTAINED: it does not inherit the shared
 * interactive-drc-lab.js action bar (Gate 0 §4 — that bar leaks the Lab 07/08/09 widgets and
 * the Labs 02–05 single-type buttons into every DRC tool).
 *
 * UX v2 ("Interactive Lab UX v2" standing rule):
 *  - Direct canvas manipulation: click/tap a shape to select, pointer-drag to move (integer
 *    grid snap, clamped to the chip), drag the 8 edge/corner handles to resize, Arrow keys
 *    nudge the selection, Shift+Arrow resizes it. The old 13 SELECT/MOVE/RESIZE buttons are gone.
 *  - A clickable 5-step difficulty bar (1 Warm-up -> 5 Sign-off) + a Sandbox toggle replaces
 *    the 9-item dropdown and the Start/Check/Next ceremony. Clicking a step loads its starting
 *    chip immediately; pressing Collect both runs the collect pipeline and evaluates the
 *    active challenge.
 *  - Minimal chrome: Collect / Reset / Hint are the only visible action controls; the presets
 *    dropdown and the Study reveal live inside Sandbox mode only. One short goal line per
 *    challenge replaces the old meta-rule text walls.
 *  - The canvas element is NEVER re-created (the skeleton is built once and render() updates
 *    only the dynamic regions), so pointer capture survives mid-drag renders.
 *
 * Dark Silicon CAD (Option A): the canvas reads the --ds-* custom properties declared in
 * violation-markers.css (:root + html[data-theme="dark"], matching lesson-animator's
 * engine/lesson.css exactly) via getComputedStyle, and re-reads them on every theme change
 * (MutationObserver on <html data-theme>). The renderer draws: slate board, 1-unit grid with
 * coordinate ticks, chip border, M1 cyan fill+stroke, M2 coral with a diagonal hatch, VIA amber
 * with a crosshair, crimson violation pills (rule_id) anchored on the offending shapes, floating
 * WxH dimension pills above the selected/small shapes, and a highlight ring on the hovered badge
 * (linked both ways with the marker-table rows).
 *
 * Anti-gaming wiring (Gate 0 §Constraints-e):
 *  - step clicks / reset / preset loads only call M.resetState — they never run the collect.
 *  - the collect run exists only behind the Collect button's DOM handler (M.learnerCollect);
 *    in Sandbox mode Collect runs the pipeline but evaluates NO challenge.
 *  - every check is a pure, null-guarded reader wrapped in try/catch.
 *  - the pedagogy widgets (pipeline stepper, record inspector, type tally) keep their state in
 *    `ui` only and never write the model state — they are pure views.
 */

import { hitShape } from "../../assets/drc-core.js";
import { fitHiDpiCanvas } from "../../assets/canvas-hires.js";

import * as M from "./violation-markers-lab-model.js";
import { STRINGS, DEFAULT_LANG } from "./violation-markers-strings.js";

const params = new URLSearchParams(location.search);
const LANG = params.get("lang") && STRINGS[params.get("lang")] ? params.get("lang") : DEFAULT_LANG;
const S = STRINGS[LANG];

/** Fill a "{placeholder}" template from a map (values come from the model, not the strings). */
const fill = (tpl, map) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (map[k] != null ? map[k] : ""));

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const root = document.getElementById("lab-root");
const state = M.createState("canonical");

// UI-only view state (never part of the challenge state; changes nothing there)
const ui = {
  challengeId: M.CHALLENGES[0].id,
  sandbox: false,
  hint: false,
  cleared: [],
  statusKind: "idle",
  statusText: "",
  stepperStep: 0,
  inspected: null, // { where: "stepper" | "table", index: number }
  hoveredMarkerIndex: null, // marker-table row <-> on-chip badge hover linkage
  hoverSource: null, // "row" | "canvas" | null
  replayTimer: 0,
  drag: null, // { mode: "move"|"resize", id, handle, startChip, orig }
};

// Handle geometry (CSS px): drawn squares + the larger hit radius (touch-friendly).
const HANDLE_R = 5;
const HANDLE_HIT = 14;
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
const HANDLE_EDGES = {
  n: ["top"], s: ["bottom"], e: ["right"], w: ["left"],
  ne: ["right", "top"], nw: ["left", "top"], se: ["right", "bottom"], sw: ["left", "bottom"],
};

// ---------------------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------------------

function challengeById(id) {
  return M.CHALLENGES.find((c) => c.id === id) || M.CHALLENGES[0];
}

function setStatus(kind, text) {
  ui.statusKind = kind;
  ui.statusText = text;
}

function instanceName(id) {
  return S.buttons.examples[id] || id;
}

/** The records currently shown in the marker table (your run, or the study reference). */
function viewRecords() {
  if (state.revealed) return M.collectViolations(state.design).violations;
  if (state.collected) return state.collected.violations;
  return null;
}

function viewLine() {
  if (state.revealed) return S.view.revealed;
  if (state.collected) return S.view.yours;
  if (state.runsCancelled > 0 && !state.collected) return S.view.cancelled;
  return S.view.idle;
}

/** Resolve ui.inspected to an actual record (or null when the list changed). */
function inspectedRecord() {
  if (!ui.inspected) return null;
  if (ui.inspected.where === "table") {
    const recs = viewRecords();
    return recs && recs[ui.inspected.index] ? recs[ui.inspected.index] : null;
  }
  const steps = M.collectPrefixes(state.design);
  const st = steps[Math.min(ui.stepperStep, steps.length - 1)];
  return st.records[ui.inspected.index] || null;
}

function inspectedShapeIds() {
  const rec = inspectedRecord();
  return rec ? M.recordShapeIds(rec) : [];
}

function fmtDetail(d) {
  if (d === null || d === undefined) return S.table.detailNull;
  if (typeof d === "object" && d.margins) {
    return fill(S.table.detailOuter, {
      outer: d.outer,
      left: d.margins.left,
      right: d.margins.right,
      bottom: d.margins.bottom,
      top: d.margins.top,
    });
  }
  return String(d);
}

function fmtValue(v) {
  return v === null || v === undefined ? S.table.absent : String(v);
}

// ---------------------------------------------------------------------------
// Dark Silicon CAD palette — read from the --ds-* CSS custom properties so the
// canvas follows the theme (light/dark) exactly like lesson-animator's lessons.
// ---------------------------------------------------------------------------

let paletteCache = null;

function palette() {
  if (paletteCache) return paletteCache;
  const cs = getComputedStyle(document.documentElement);
  const v = (name, fallback) => {
    const val = (cs.getPropertyValue(name) || "").trim();
    return val || fallback;
  };
  paletteCache = {
    board: v("--ds-board", "#f6f8fb"),
    boardInk: v("--ds-board-ink", "#0f172a"),
    grid: v("--ds-grid", "#dbe3ee"),
    gridStrong: v("--ds-grid-strong", "#b6c2d4"),
    m1: v("--ds-m1", "#0891b2"),
    m2: v("--ds-m2", "#e11d48"),
    via: v("--ds-via", "#d97706"),
    violation: v("--ds-violation", "#dc2626"),
    violationInk: v("--ds-violation-ink", "#ffffff"),
  };
  return paletteCache;
}

/** Relative luminance of a #rrggbb color (WCAG), for picking a readable label ink. */
function relLum(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}

/** The better-contrasting ink ("#ffffff" or "#0f172a") on a filled layer color. */
function contrastInk(bgHex, fallback) {
  const L = relLum(bgHex);
  if (L === null) return fallback;
  const dark = relLum("#0f172a");
  const cWhite = 1.05 / (L + 0.05);
  const cDark = (L + 0.05) / (dark + 0.05);
  return cWhite >= cDark ? "#ffffff" : "#0f172a";
}

function layerColor(layer, pal) {
  if (layer === "M1") return pal.m1;
  if (layer === "M2") return pal.m2;
  if (layer === "VIA") return pal.via;
  return pal.gridStrong;
}

// ---------------------------------------------------------------------------
// board: the LAB-OWNED Dark Silicon CAD renderer + the selection-handle overlay
// (hit-testing stays on the shared hitShape; the coordinate mapping stays
//  M.worldToScreen — CANVAS_PAD 28, uniform min scale, centered — unchanged).
// ---------------------------------------------------------------------------

/** Screen positions (CSS px) of the selected shape's 8 handles, or null. */
function handlePoints(canvas) {
  const sel = state.selected ? state.design.shapes.find((s) => s.id === state.selected) : null;
  if (!sel) return null;
  const t = M.worldToScreen(state.design.chip, canvas.clientWidth, canvas.clientHeight);
  const p0 = t.map(sel.x0, sel.y0);
  const p1 = t.map(sel.x1, sel.y1);
  const x0 = Math.min(p0.x, p1.x);
  const x1 = Math.max(p0.x, p1.x);
  const yT = Math.min(p0.y, p1.y);
  const yB = Math.max(p0.y, p1.y);
  const mx = (x0 + x1) / 2;
  const my = (yT + yB) / 2;
  return {
    nw: [x0, yT], n: [mx, yT], ne: [x1, yT], e: [x1, my],
    se: [x1, yB], s: [mx, yB], sw: [x0, yB], w: [x0, my],
  };
}

function drawHandles(canvas, pal) {
  const pts = handlePoints(canvas);
  if (!pts) return;
  // fitHiDpiCanvas already set the dpr transform on this context, so drawing in CSS
  // pixels lands exactly on the model's mapping.
  const ctx = canvas.getContext("2d");
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = pal.boardInk;
  ctx.fillStyle = pal.board;
  for (const k of HANDLES) {
    const [x, y] = pts[k];
    ctx.beginPath();
    ctx.rect(x - HANDLE_R, y - HANDLE_R, HANDLE_R * 2, HANDLE_R * 2);
    ctx.fill();
    ctx.stroke();
  }
}

// --- pill primitives (dimension pills + violation badges) ---

function roundRectPath(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Pill rect (top-left + size) for `text` centered on (cx, cy). */
function pillRect(ctx, cx, cy, text, font, h) {
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 12;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

const rectsIntersect = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Shift a pill up until it clears every already-placed pill (max 8 tries). */
function avoidCollisions(rect, placed) {
  let r = { ...rect };
  for (let k = 0; k < 8; k++) {
    const hit = placed.find((p) => rectsIntersect(r, p));
    if (!hit) break;
    r = { ...r, y: hit.y - r.h - 4 };
  }
  return r;
}

/** Chip-coordinate anchor of a marker record (width: shape centre; space: gap midpoint;
 *  enclosure: inner shape centre). */
function markerAnchorChip(m, shapes) {
  const ids = m.shapes || (m.inner ? [m.inner] : m.shape ? [m.shape] : []);
  const found = ids.map((id) => shapes.find((s) => s.id === id)).filter(Boolean);
  if (!found.length) return null;
  if (m.type === "space" && found.length >= 2) {
    const [a, b] = found;
    const left = a.x0 <= b.x0 ? a : b;
    const right = a.x0 <= b.x0 ? b : a;
    const yTop = Math.min(a.y1, b.y1);
    const yBot = Math.max(a.y0, b.y0);
    return { x: (left.x1 + right.x0) / 2, y: (yTop + yBot) / 2 };
  }
  const s = found[0];
  return { x: (s.x0 + s.x1) / 2, y: (s.y0 + s.y1) / 2 };
}

/** Screen rect of a shape (CSS px, canvas-relative). */
function shapeRect(t, s) {
  const p0 = t.map(s.x0, s.y0);
  const p1 = t.map(s.x1, s.y1);
  const x = Math.min(p0.x, p1.x);
  const y = Math.min(p0.y, p1.y);
  return { x, y, w: Math.abs(p1.x - p0.x), h: Math.abs(p0.y - p1.y) };
}

function drawShape(ctx, t, s, isSelected, isHighlighted, pal) {
  const r = shapeRect(t, s);
  const col = layerColor(s.layer, pal);
  // solid layer fill (opaque: the pixel probe and the theme both read it exactly)
  ctx.fillStyle = col;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  if (s.layer === "M2") {
    // diagonal hatch, clipped to the rect
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    ctx.strokeStyle = pal.board;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let d = -r.h; d < r.w; d += 8) {
      ctx.moveTo(r.x + d, r.y + r.h);
      ctx.lineTo(r.x + d + r.h, r.y);
    }
    ctx.stroke();
    ctx.restore();
  } else if (s.layer === "VIA") {
    // crosshair, clipped to the rect
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    ctx.strokeStyle = pal.board;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x + r.w, r.y + r.h);
    ctx.moveTo(r.x + r.w, r.y);
    ctx.lineTo(r.x, r.y + r.h);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = isSelected ? 3 : 1.5;
  ctx.strokeStyle = isSelected ? pal.boardInk : col;
  ctx.strokeRect(r.x, r.y, r.w, r.h);
  if (isHighlighted && !isSelected) {
    ctx.save();
    ctx.setLineDash([5, 3]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = pal.violation;
    ctx.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6);
    ctx.restore();
  }
}

/** The shape id label inside the top-left corner, offset past the corner handles.
 *  Returns false when the shape is too small — the id then rides in the dimension pill
 *  above the shape, so the 8 selection handles never cover it. */
function drawShapeId(ctx, t, s, pal) {
  const r = shapeRect(t, s);
  const label = `${s.id}/${s.layer}`;
  const font = "600 10px ui-monospace, monospace";
  ctx.font = font;
  const tw = ctx.measureText(label).width;
  if (r.w < tw + 16 || r.h < 26) return false;
  ctx.fillStyle = contrastInk(layerColor(s.layer, pal), pal.boardInk);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(label, r.x + 8, r.y + 18);
  return true;
}

/** Floating WxH pill above the selected shape and above any shape whose on-screen
 *  width or height is below ~70 px. */
function drawDimensionPills(ctx, t, shapes, selectedId, idFit, pal, W, placed) {
  const font = "600 10px ui-monospace, monospace";
  for (const s of shapes) {
    const r = shapeRect(t, s);
    const small = r.w < 70 || r.h < 70;
    if (s.id !== selectedId && !small) continue;
    const dims = `${s.x1 - s.x0}×${s.y1 - s.y0}`;
    const text = idFit.get(s.id) ? dims : `${s.id} ${dims}`;
    let pill = pillRect(ctx, r.x + r.w / 2, r.y - 8 - 9, text, font, 18);
    pill.x = Math.max(2, Math.min(W - pill.w - 2, pill.x));
    pill.y = Math.max(2, pill.y);
    pill = avoidCollisions(pill, placed);
    placed.push(pill);
    roundRectPath(ctx, pill.x, pill.y, pill.w, pill.h, 9);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = pal.board;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal.gridStrong;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = pal.boardInk;
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, pill.x + pill.w / 2, pill.y + pill.h / 2 + 0.5);
  }
}

/** Crimson violation pills (rounded rect + rule_id) anchored on the offending shapes.
 *  Records the badge rects in lastBadgeRects for the canvas hover hit-test. */
function drawViolationPills(ctx, t, shapes, markers, hoveredMarker, pal, placed) {
  const font = "700 11px ui-monospace, monospace";
  lastBadgeRects = [];
  (markers || []).forEach((m, i) => {
    const a = markerAnchorChip(m, shapes);
    if (!a) return;
    const p = t.map(a.x, a.y);
    let pill = pillRect(ctx, p.x, p.y, m.rule_id, font, 19);
    pill = avoidCollisions(pill, placed);
    placed.push(pill);
    if (hoveredMarker === i) {
      // highlight ring: ink ring + soft violation glow
      roundRectPath(ctx, pill.x - 4, pill.y - 4, pill.w + 8, pill.h + 8, 12);
      ctx.strokeStyle = pal.boardInk;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      roundRectPath(ctx, pill.x - 7, pill.y - 7, pill.w + 14, pill.h + 14, 14);
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = pal.violation;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    roundRectPath(ctx, pill.x, pill.y, pill.w, pill.h, 9);
    ctx.fillStyle = pal.violation;
    ctx.fill();
    ctx.strokeStyle = pal.violation;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = pal.violationInk;
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(m.rule_id, pill.x + pill.w / 2, pill.y + pill.h / 2 + 0.5);
    lastBadgeRects.push({ index: i, x: pill.x, y: pill.y, w: pill.w, h: pill.h });
  });
}

/** 1-unit coordinate ticks + labels along the chip's bottom and left edges. */
function drawTicks(ctx, t, chip, pal) {
  const s = t.scale;
  const step = s >= 26 ? 1 : s >= 13 ? 2 : 5;
  const c0 = t.map(chip.x0, chip.y0);
  const c1 = t.map(chip.x1, chip.y1);
  const left = c0.x;
  const bottom = c0.y;
  ctx.strokeStyle = pal.gridStrong;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = Math.ceil(chip.x0); x <= chip.x1; x += step) {
    const p = t.map(x, chip.y0);
    ctx.moveTo(p.x, bottom + 1);
    ctx.lineTo(p.x, bottom + 5);
  }
  for (let y = Math.ceil(chip.y0); y <= chip.y1; y += step) {
    const p = t.map(chip.x0, y);
    ctx.moveTo(left - 5, p.y);
    ctx.lineTo(left - 1, p.y);
  }
  ctx.stroke();
  ctx.fillStyle = pal.boardInk;
  ctx.globalAlpha = 0.75;
  ctx.font = "9px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let x = Math.ceil(chip.x0); x <= chip.x1; x += step) {
    const p = t.map(x, chip.y0);
    ctx.fillText(String(x), p.x, bottom + 7);
  }
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let y = Math.ceil(chip.y0); y <= chip.y1; y += step) {
    const p = t.map(chip.x0, y);
    ctx.fillText(String(y), left - 7, p.y);
  }
  ctx.globalAlpha = 1;
}

/** Screen rects of the currently drawn violation badges (canvas hover hit-test). */
let lastBadgeRects = [];

function drawChipBoard(canvas, opts) {
  const { shapes, chip, selected, highlight, markers, hoveredMarker, metricText, pal } = opts;
  const { ctx } = fitHiDpiCanvas(canvas);
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  ctx.clearRect(0, 0, W, H);
  // slate board
  ctx.fillStyle = pal.board;
  ctx.fillRect(0, 0, W, H);
  const t = M.worldToScreen(chip, W, H);
  const c0 = t.map(chip.x0, chip.y0);
  const c1 = t.map(chip.x1, chip.y1);
  const chipX = c0.x;
  const chipY = c1.y;
  const chipW = c1.x - c0.x;
  const chipH = c0.y - c1.y;

  // 1-unit grid, clipped to the chip
  ctx.save();
  ctx.beginPath();
  ctx.rect(chipX, chipY, chipW, chipH);
  ctx.clip();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = Math.ceil(chip.x0); x <= chip.x1; x++) {
    const p = t.map(x, chip.y0);
    ctx.moveTo(p.x + 0.5, chipY);
    ctx.lineTo(p.x + 0.5, chipY + chipH);
  }
  for (let y = Math.ceil(chip.y0); y <= chip.y1; y++) {
    const p = t.map(chip.x0, y);
    ctx.moveTo(chipX, p.y + 0.5);
    ctx.lineTo(chipX + chipW, p.y + 0.5);
  }
  ctx.stroke();
  ctx.restore();

  // chip border
  ctx.strokeStyle = pal.gridStrong;
  ctx.lineWidth = 2;
  ctx.strokeRect(chipX - 1, chipY - 1, chipW + 2, chipH + 2);

  // coordinate ticks
  drawTicks(ctx, t, chip, pal);

  // shapes (solid layer fills + patterns), each followed by its id label
  const highlightSet = new Set(highlight || []);
  const idFit = new Map();
  for (const s of shapes) {
    drawShape(ctx, t, s, selected === s.id, highlightSet.has(s.id), pal);
    idFit.set(s.id, drawShapeId(ctx, t, s, pal));
  }

  // floating dimension pills, then the violation badges (with the hover ring)
  const placed = [];
  drawDimensionPills(ctx, t, shapes, selected, idFit, pal, W, placed);
  drawViolationPills(ctx, t, shapes, markers, hoveredMarker, pal, placed);

  // metric line, top-left corner (in the pad, never over the chip)
  if (metricText) {
    ctx.fillStyle = pal.boardInk;
    ctx.globalAlpha = 0.8;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(metricText, 10, 16);
    ctx.globalAlpha = 1;
  }
}

function drawBoard() {
  const canvas = root.querySelector("#board");
  if (!canvas) return;
  const pal = palette();
  const recs = viewRecords() || [];
  drawChipBoard(canvas, {
    shapes: state.design.shapes,
    chip: state.design.chip,
    selected: state.selected,
    highlight: inspectedShapeIds(),
    markers: recs,
    hoveredMarker: ui.hoveredMarkerIndex,
    metricText: fill(S.metricText, {
      chipW: state.design.chip.x1 - state.design.chip.x0,
      chipH: state.design.chip.y1 - state.design.chip.y0,
      nShapes: state.design.shapes.length,
      nRules: state.design.deck.length,
    }),
    pal,
  });
  drawHandles(canvas, pal);
}

// ---------------------------------------------------------------------------
// skeleton (built ONCE — the canvas is never re-created, so drags keep pointer capture)
// ---------------------------------------------------------------------------

function buildSkeleton() {
  root.innerHTML = `
    <div class="step-bar" id="step-bar" role="tablist" aria-label="${esc(S.steps.label)}"></div>
    <div class="goal-row">
      <p class="goal-line" id="goal-line"></p>
      <span class="chal-progress" id="chal-progress"></span>
      <span class="challenge-status idle" id="chal-status"></span>
    </div>
    <p class="chal-hint" id="chal-hint" hidden></p>
    <div class="tool-actions action-row" id="action-row">
      <button type="button" class="btn btn-primary" id="btn-collect">${esc(S.buttons.collect)}</button>
      <kbd class="kbd-hint" id="collect-kbd" title="${esc(S.buttons.spaceHint)}">${esc(S.buttons.spaceKey)}</kbd>
      <button type="button" class="btn btn-secondary" id="btn-reset">${esc(S.buttons.reset)}</button>
      <button type="button" class="btn btn-ghost" id="btn-hint">${esc(S.buttons.hint)}</button>
      <span class="sandbox-extras" id="sandbox-extras" hidden>
        <label class="action-label" for="preset-select" id="preset-label">${esc(S.buttons.presetsLabel)}</label>
        <select id="preset-select"></select>
        <button type="button" class="btn btn-ghost" id="btn-reveal">${esc(S.buttons.reveal)}</button>
      </span>
    </div>
    <div class="tool-layout split-wide board-row">
      <div class="panel board-panel">
        <div class="panel-head"><h2>${esc(S.chrome.board)}</h2></div>
        <div class="panel-body">
          <div class="board-stage">
            <canvas id="board" tabindex="0" aria-label="${esc(S.chrome.board)}"></canvas>
            <div class="scanline" id="scanline" aria-hidden="true"></div>
          </div>
          <p class="board-hint" id="board-hint">${esc(S.boardHint)}</p>
        </div>
      </div>
      <div class="panel marker-panel">
        <div class="panel-head">
          <h2>${esc(S.chrome.markerList)}</h2>
          <span class="count-badge" id="count-badge"></span>
        </div>
        <div class="panel-body" id="marker-table-wrap"></div>
      </div>
    </div>
    <div class="panel rule-deck-panel">
      <div class="panel-head"><h2>${esc(S.chrome.ruleDeck)}</h2></div>
      <div class="panel-body" id="rule-deck"></div>
    </div>
    <details class="panel metrics-panel" id="metrics-details" hidden>
      <summary class="panel-head metrics-summary"><span class="metrics-summary-title">${esc(S.chrome.metrics)}</span></summary>
      <div class="panel-body"><pre class="metrics-pre" id="metrics-lines"></pre></div>
    </details>
    <h2 class="widgets-title">${esc(S.chrome.widgets)}</h2>
    <div class="lab-widgets" id="lab-widgets"></div>
  `;
}

// ---------------------------------------------------------------------------
// render — updates the dynamic regions only (the canvas node stays put)
// ---------------------------------------------------------------------------

function render() {
  const ch = challengeById(ui.challengeId);
  const cleared = ui.cleared.filter((id) => M.CHALLENGE_IDS.includes(id)).length;

  // an edit after a passing run cancelled that run — the status must not keep showing PASS
  if (ui.statusKind === "pass" && !state.collected) setStatus("idle", S.status.idle);

  // --- step bar: 5 difficulty steps + the Sandbox toggle ---
  const stepBtns = M.CHALLENGES.map((c) => {
    const done = ui.cleared.includes(c.id);
    const on = !ui.sandbox && c.id === ui.challengeId;
    const cls = `step${on ? " on" : ""}${done ? " done" : ""}`;
    const label = `${c.level} · ${S.steps.names[c.id]}${done ? " ✓" : ""}`;
    return `<button type="button" class="${cls}" data-step="${esc(c.id)}" role="tab" aria-selected="${on}" title="${esc(S.challenges[c.id].title)}">${esc(label)}</button>`;
  }).join("");
  const sbCls = `step sandbox-toggle${ui.sandbox ? " on" : ""}`;
  root.querySelector("#step-bar").innerHTML =
    stepBtns + `<button type="button" class="${sbCls}" id="sandbox-toggle" aria-pressed="${ui.sandbox}">${esc(S.steps.sandbox)}</button>`;

  // --- goal line + progress + status ---
  root.querySelector("#goal-line").textContent = ui.sandbox ? S.goal.sandbox : S.challenges[ch.id].goal;
  root.querySelector("#chal-progress").textContent = fill(S.status.cleared, { n: cleared, total: M.CHALLENGES.length });
  const statusEl = root.querySelector("#chal-status");
  statusEl.className = `challenge-status ${ui.statusKind}`;
  statusEl.textContent = ui.statusText;

  // --- hint line ---
  const hintEl = root.querySelector("#chal-hint");
  if (!ui.sandbox && ui.hint) {
    hintEl.hidden = false;
    hintEl.innerHTML = `<strong>${esc(S.buttons.hint)}:</strong> ${esc(S.challenges[ch.id].hint)}`;
  } else {
    hintEl.hidden = true;
    hintEl.textContent = "";
  }

  // --- action row: Hint hidden in Sandbox; presets + Study reveal only in Sandbox ---
  root.querySelector("#btn-hint").hidden = ui.sandbox;
  root.querySelector("#btn-hint").textContent = ui.hint ? S.buttons.hideHint : S.buttons.hint;
  const extras = root.querySelector("#sandbox-extras");
  extras.hidden = !ui.sandbox;
  if (ui.sandbox) {
    const sel = root.querySelector("#preset-select");
    sel.innerHTML = M.INSTANCE_IDS.map(
      (id) => `<option value="${esc(id)}"${id === state.instanceId ? " selected" : ""}>${esc(instanceName(id))}</option>`
    ).join("");
  }

  // --- marker table + count badge ---
  const recs = viewRecords();
  const inspected = inspectedRecord();
  let tableHtml;
  if (state.revealed) {
    tableHtml = `<p class="study-banner">${esc(S.table.studyBanner)}</p>` + markerTableHtml(recs, inspected);
  } else if (state.collected) {
    tableHtml = markerTableHtml(recs, inspected);
  } else {
    tableHtml = `<p class="table-empty">${esc(S.table.noRun)}</p>`;
  }
  root.querySelector("#marker-table-wrap").innerHTML = tableHtml;
  root.querySelector("#count-badge").textContent = state.revealed
    ? fill(S.table.countBadge, { n: recs.length })
    : state.collected
      ? fill(S.table.countBadge, { n: state.collected.count })
      : S.table.countNone;

  // --- rule deck cheat sheet (pure view of the current design's deck) ---
  root.querySelector("#rule-deck").innerHTML = ruleDeckHtml();

  // --- compact metrics: the raw run output lives in a Sandbox-only <details> ---
  root.querySelector("#metrics-details").hidden = !ui.sandbox;
  const metricsLines = [
    fill(S.metrics.instance, { name: instanceName(state.instanceId) }),
    state.selected ? fill(S.metrics.selected, { id: state.selected }) : S.metrics.selectedNone,
    fill(S.metrics.touched, { list: state.touched.length ? state.touched.join(", ") : S.metrics.touchedNone }),
    viewLine(),
    state.collected ? fill(S.metrics.collected, { n: state.collected.count }) : S.metrics.notCollected,
  ];
  root.querySelector("#metrics-lines").textContent = metricsLines.join("\n");

  // --- pedagogy widgets (pure views) ---
  root.querySelector("#lab-widgets").innerHTML =
    pipelineWidgetHtml() + inspectorWidgetHtml(inspected) + tallyWidgetHtml();

  drawBoard();
}

function markerTableHtml(recs, inspected) {
  if (!recs || recs.length === 0) {
    return `<p class="table-empty">${esc(S.table.empty)}</p>`;
  }
  const rows = recs
    .map((v, i) => {
      const classes = [];
      if (inspected && recs[i] === inspected) classes.push("inspected");
      if (ui.hoveredMarkerIndex === i) classes.push("badge-hover");
      const clsAttr = classes.length ? ` class="${classes.join(" ")}"` : "";
      const shapes = (v.shapes || []).join("–");
      const isEnc = v.type === "enclosure";
      return `<tr data-row="${i}"${clsAttr} title="${esc(S.table.rowTitle)}">
        <td>${i + 1}</td>
        <td class="mono">${esc(v.rule_id)}</td>
        <td class="mono">${esc(v.type)}</td>
        <td class="mono">${esc(shapes)}</td>
        <td class="mono">${isEnc ? esc(S.table.absent) : esc(fmtValue(v.value))}</td>
        <td class="mono">${isEnc ? esc(fmtDetail(v.detail)) : esc(S.table.absent)}</td>
        <td class="mono">${esc(fmtValue(v.limit))}</td>
      </tr>`;
    })
    .join("");
  return `<table class="marker-table" id="marker-table">
    <thead><tr>
      <th>${esc(S.table.colNum)}</th>
      <th>${esc(S.table.colRuleId)}</th>
      <th>${esc(S.table.colType)}</th>
      <th>${esc(S.table.colShapes)}</th>
      <th>${esc(S.table.colValue)}</th>
      <th>${esc(S.table.colDetail)}</th>
      <th>${esc(S.table.colLimit)}</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

/** The rule deck cheat sheet: every rule of the current design (id, type, layer, limit).
 *  Pure view of state.design.deck — rule ids and layer names stay untranslated. */
function ruleDeckHtml() {
  const deck = state.design.deck || [];
  const rows = deck
    .map((r) => {
      let layer;
      if (r.type === "enclosure") layer = `${r.inner}→${r.outer}`;
      else if (r.type === "boolean") layer = `${r.must} & !${r.must_not}`;
      else layer = r.layer || S.table.absent;
      const limit = r.limit === undefined || r.limit === null ? S.table.absent : String(r.limit);
      return `<tr><td class="mono">${esc(r.id)}</td><td class="mono">${esc(r.type)}</td><td class="mono">${esc(layer)}</td><td class="mono">${esc(limit)}</td></tr>`;
    })
    .join("");
  return `<table class="rule-deck-table">
    <thead><tr>
      <th>${esc(S.table.colRuleId)}</th>
      <th>${esc(S.table.colType)}</th>
      <th>${esc(S.table.colLayer)}</th>
      <th>${esc(S.table.colLimit)}</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

// ---------------------------------------------------------------------------
// pedagogy widgets — pure views of the model; their state lives in `ui` only
// ---------------------------------------------------------------------------

function pipelineWidgetHtml() {
  const w = S.widgets.pipeline;
  const steps = M.collectPrefixes(state.design);
  ui.stepperStep = Math.max(0, Math.min(steps.length - 1, ui.stepperStep));
  const st = steps[ui.stepperStep];
  const label =
    st.step === 0
      ? w.step0
      : fill(w.stepN, {
          k: st.step,
          type: w.types[st.type],
          added: st.added.length,
          total: st.records.length,
        });
  const chips = st.records.length
    ? st.records
        .map((v, i) => {
          const isInsp = ui.inspected && ui.inspected.where === "stepper" && ui.inspected.index === i ? " chip-inspected" : "";
          return `<button type="button" class="chip mono${isInsp}" data-chip="${i}" title="${esc(w.chipTitle)}">${esc(v.rule_id)} · ${esc((v.shapes || []).join("–"))}</button>`;
        })
        .join(" ")
    : `<span class="chip-empty">${esc(w.empty)}</span>`;
  return `<div class="panel widget" id="wf-stepper">
    <div class="panel-head"><h2>${esc(w.title)}</h2></div>
    <div class="panel-body">
      <p class="wline" id="wf-step-label">${esc(label)}</p>
      <p class="wline"><span class="action-label">${esc(w.listLabel)}</span> <span id="wf-step-chips">${chips}</span></p>
      <div class="tool-actions">
        <button type="button" class="btn btn-ghost" id="wf-prev">${esc(w.prev)}</button>
        <button type="button" class="btn btn-ghost" id="wf-next">${esc(w.next)}</button>
        <button type="button" class="btn btn-secondary" id="wf-replay">${esc(w.replay)}</button>
      </div>
    </div>
  </div>`;
}

function inspectorWidgetHtml(inspected) {
  const w = S.widgets.inspector;
  let body;
  if (!inspected) {
    body = `<p class="wline" id="wf-inspector-body">${esc(w.none)}</p><p class="wline dim">${esc(w.hint)}</p>`;
  } else {
    const keys = M.SCHEMA_KEYS[inspected.type] || Object.keys(inspected);
    const rows = keys
      .map((k) => {
        const present = k in inspected;
        let val;
        if (!present) val = `<span class="dim">${esc(w.absent)}</span>`;
        else if (k === "detail") val = `<span class="mono">${esc(fmtDetail(inspected.detail))}</span>`;
        else if (Array.isArray(inspected[k])) val = `<span class="mono">${esc(inspected[k].join("–"))}</span>`;
        else val = `<span class="mono">${esc(String(inspected[k]))}</span>`;
        return `<tr><td class="mono">${esc(k)}</td><td>${val}</td></tr>`;
      })
      .join("");
    const notes = [];
    if (inspected.type === "enclosure" && !("value" in inspected)) notes.push(w.noValueNote);
    if (inspected.type === "enclosure" && inspected.detail === null) notes.push(w.detailNullNote);
    body = `
      <p class="wline" id="wf-inspector-title">${esc(fill(w.fieldsTitle, { rule_id: inspected.rule_id, type: inspected.type }))}</p>
      <table class="inspector-table" id="wf-inspector-body"><tbody>${rows}</tbody></table>
      ${notes.map((n) => `<p class="wline note">${esc(n)}</p>`).join("")}
      <p class="wline">${esc(fill(w.shapesNote, { list: M.recordShapeIds(inspected).join(", ") }))}</p>`;
  }
  return `<div class="panel widget" id="wf-inspector">
    <div class="panel-head"><h2>${esc(w.title)}</h2></div>
    <div class="panel-body">${body}</div>
  </div>`;
}

function tallyWidgetHtml() {
  const w = S.widgets.tally;
  const t = M.typeTally(state.design);
  const badge = (label, n, cls) =>
    `<span class="tally-badge ${cls}" title="${esc(fill(w.records, { n }))}">${esc(label)} <b>${n}</b></span>`;
  return `<div class="panel widget" id="wf-tally">
    <div class="panel-head"><h2>${esc(w.title)}</h2></div>
    <div class="panel-body">
      <div class="tally-bar" id="wf-tally-bar">
        ${badge(w.width, t.width, "t-width")}
        ${badge(w.space, t.space, "t-space")}
        ${badge(w.enclosure, t.enclosure, "t-enclosure")}
        ${badge(w.total, t.total, "t-total")}
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// challenge / sandbox actions
// ---------------------------------------------------------------------------

function selectStep(id) {
  const ch = challengeById(id);
  ui.challengeId = ch.id;
  ui.sandbox = false;
  ui.hint = false;
  ui.inspected = null;
  ui.hoveredMarkerIndex = null;
  ui.hoverSource = null;
  ui.drag = null;
  setStatus("idle", S.status.idle);
  M.resetState(state, ch.instance); // a step click ONLY loads the starting chip — never runs the collect
  render();
}

function toggleSandbox() {
  ui.sandbox = !ui.sandbox;
  ui.hint = false;
  ui.inspected = null;
  ui.hoveredMarkerIndex = null;
  ui.hoverSource = null;
  ui.drag = null;
  if (ui.sandbox) {
    M.resetState(state, state.instanceId); // entering the Sandbox always starts from a fresh chip
    setStatus("idle", S.status.sandbox);
  } else {
    M.resetState(state, challengeById(ui.challengeId).instance);
    setStatus("idle", S.status.idle);
  }
  render();
}

/** Restart the 250 ms scanline sweep over the board (skipped under prefers-reduced-motion). */
function sweepScanline() {
  const el = root.querySelector("#scanline");
  if (!el) return;
  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.classList.remove("run");
  void el.offsetWidth; // reflow, so re-adding the class restarts the animation
  el.classList.add("run");
}

function onCollect() {
  sweepScanline(); // one sweep per Collect press
  M.learnerCollect(state); // the collect run exists only behind this DOM action
  if (ui.sandbox) {
    setStatus("idle", S.status.sandboxRun); // Sandbox collects never evaluate a challenge
    render();
    return;
  }
  const ch = challengeById(ui.challengeId);
  let ok = false;
  try {
    ok = !!ch.check(state); // pure read-only verifier, guarded against empty state
  } catch (err) {
    ok = false; // a crashing check is a fail, never a pageerror
  }
  if (ok) {
    if (!ui.cleared.includes(ch.id)) ui.cleared.push(ch.id);
    setStatus("pass", S.status.pass);
  } else {
    setStatus("fail", S.status.fail);
  }
  render();
}

// ---------------------------------------------------------------------------
// marker-table row <-> on-chip badge hover linkage
// ---------------------------------------------------------------------------

function setHoveredMarker(index, source) {
  const changed = ui.hoveredMarkerIndex !== index;
  ui.hoveredMarkerIndex = index;
  ui.hoverSource = index === null ? null : source || null;
  // toggle the row class in place (no full re-render: the hover must survive)
  root.querySelectorAll("#marker-table tbody tr").forEach((tr) => {
    tr.classList.toggle("badge-hover", index !== null && Number(tr.dataset.row) === index);
  });
  if (changed) drawBoard();
}

// ---------------------------------------------------------------------------
// canvas direct manipulation: click select · pointer-drag move · handle resize · keys
// ---------------------------------------------------------------------------

/** Canvas-relative CSS-pixel point -> chip coordinates. */
function eventChip(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return M.canvasToChip(state.design.chip, ev.clientX - rect.left, ev.clientY - rect.top, canvas.clientWidth, canvas.clientHeight);
}

/** The handle under the pointer (within an adaptive hit radius), or null. The radius shrinks
 *  on small shapes / small canvases so a tiny shape's centre never falls inside a handle. */
function hitHandle(canvas, ev) {
  const pts = handlePoints(canvas);
  if (!pts) return null;
  const sel = state.design.shapes.find((s) => s.id === state.selected);
  const rect = canvas.getBoundingClientRect();
  const mx = ev.clientX - rect.left;
  const my = ev.clientY - rect.top;
  let hit = HANDLE_HIT;
  if (sel) {
    const t = M.worldToScreen(state.design.chip, canvas.clientWidth, canvas.clientHeight);
    const p0 = t.map(sel.x0, sel.y0);
    const p1 = t.map(sel.x1, sel.y1);
    const minDim = Math.min(Math.abs(p1.x - p0.x), Math.abs(p1.y - p0.y));
    hit = Math.max(8, Math.min(HANDLE_HIT, 0.3 * minDim));
  }
  for (const k of HANDLES) {
    const [x, y] = pts[k];
    if (Math.abs(mx - x) <= hit && Math.abs(my - y) <= hit) return k;
  }
  return null;
}

/** The violation badge under the pointer (canvas CSS px), or null. */
function hitBadge(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const mx = ev.clientX - rect.left;
  const my = ev.clientY - rect.top;
  return (
    lastBadgeRects.find(
      (b) => mx >= b.x - 3 && mx <= b.x + b.w + 3 && my >= b.y - 3 && my <= b.y + b.h + 3
    ) || null
  );
}

function bindCanvas() {
  const canvas = root.querySelector("#board");

  canvas.addEventListener("pointerdown", (ev) => {
    canvas.focus();
    const handle = hitHandle(canvas, ev);
    const startChip = eventChip(canvas, ev);
    if (handle && state.selected) {
      const shape = state.design.shapes.find((s) => s.id === state.selected);
      ui.drag = { mode: "resize", id: state.selected, handle, startChip, orig: { ...shape } };
    } else {
      const hit = hitShape(state.design.shapes, canvas, ev.clientX, ev.clientY, state.design.chip);
      if (!hit) return;
      M.selectShape(state, hit);
      const shape = state.design.shapes.find((s) => s.id === hit);
      ui.drag = { mode: "move", id: hit, handle: null, startChip, orig: { ...shape } };
      render(); // selection changed -> refresh chrome (canvas node itself is stable)
    }
    if (ui.drag) {
      ev.preventDefault();
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    }
  });

  canvas.addEventListener("pointermove", (ev) => {
    const d = ui.drag;
    if (!d) return;
    const cur = eventChip(canvas, ev);
    const dx = cur.x - d.startChip.x;
    const dy = cur.y - d.startChip.y;
    if (d.mode === "move") {
      M.moveShapeTo(state, d.id, d.orig.x0 + dx, d.orig.y0 + dy);
    } else {
      const edges = {};
      for (const edge of HANDLE_EDGES[d.handle]) {
        if (edge === "left") edges.left = d.orig.x0 + dx;
        else if (edge === "right") edges.right = d.orig.x1 + dx;
        else if (edge === "bottom") edges.bottom = d.orig.y0 + dy;
        else if (edge === "top") edges.top = d.orig.y1 + dy;
      }
      M.resizeShapeTo(state, d.id, edges);
    }
    drawBoard(); // redraw only — no DOM rebuild mid-drag (pointer capture survives)
  });

  const endDrag = (ev) => {
    if (!ui.drag) return;
    ui.drag = null;
    try { canvas.releasePointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    render(); // full refresh on release: metrics, table, status
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  // hover: badge linkage + cursors (desktop ergonomics; harmless on touch)
  canvas.addEventListener("pointermove", (ev) => {
    if (ui.drag || ev.pointerType === "touch") return;
    const badge = hitBadge(canvas, ev);
    if (badge) {
      if (ui.hoveredMarkerIndex !== badge.index || ui.hoverSource !== "canvas") {
        setHoveredMarker(badge.index, "canvas");
      }
      canvas.style.cursor = "pointer";
      return;
    }
    if (ui.hoverSource === "canvas") setHoveredMarker(null, null);
    const handle = hitHandle(canvas, ev);
    if (handle) {
      canvas.style.cursor = { n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize",
        ne: "nesw-resize", sw: "nesw-resize", nw: "nwse-resize", se: "nwse-resize" }[handle];
      return;
    }
    const hit = hitShape(state.design.shapes, canvas, ev.clientX, ev.clientY, state.design.chip);
    canvas.style.cursor = hit ? "grab" : "default";
  });

  // keyboard nudging: Arrows move the selection, Shift+Arrows resize it (integer grid)
  canvas.addEventListener("keydown", (ev) => {
    const sel = state.selected;
    if (!sel) return;
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    const d = dirs[ev.key];
    if (!d) return;
    ev.preventDefault();
    if (ev.shiftKey) {
      if (ev.key === "ArrowRight") M.resizeShape(state, sel, "right", 1);
      else if (ev.key === "ArrowLeft") M.resizeShape(state, sel, "right", -1);
      else if (ev.key === "ArrowUp") M.resizeShape(state, sel, "top", 1);
      else M.resizeShape(state, sel, "top", -1);
    } else {
      M.moveShape(state, sel, d[0], d[1]);
    }
    render();
  });
}

// ---------------------------------------------------------------------------
// events (delegated on root — robust across the dynamic re-renders)
// ---------------------------------------------------------------------------

function bindEvents() {
  root.addEventListener("click", (ev) => {
    const step = ev.target.closest("[data-step]");
    if (step) { selectStep(step.dataset.step); return; }
    if (ev.target.closest("#sandbox-toggle")) { toggleSandbox(); return; }
    if (ev.target.closest("#btn-collect")) { onCollect(); return; }
    if (ev.target.closest("#btn-reset")) {
      M.resetState(state, state.instanceId);
      ui.inspected = null;
      ui.hoveredMarkerIndex = null;
      ui.hoverSource = null;
      ui.drag = null;
      setStatus("idle", ui.sandbox ? S.status.sandbox : S.status.idle);
      render();
      return;
    }
    if (ev.target.closest("#btn-hint")) { ui.hint = !ui.hint; render(); return; }
    if (ev.target.closest("#btn-reveal")) { M.applyReveal(state); render(); return; }
    const row = ev.target.closest("#marker-table tbody tr");
    if (row) { ui.inspected = { where: "table", index: Number(row.dataset.row) }; render(); return; }
    const chip = ev.target.closest("[data-chip]");
    if (chip) { ui.inspected = { where: "stepper", index: Number(chip.dataset.chip) }; render(); return; }
    if (ev.target.closest("#wf-prev")) { ui.stepperStep = Math.max(0, ui.stepperStep - 1); render(); return; }
    if (ev.target.closest("#wf-next")) {
      const steps = M.collectPrefixes(state.design);
      ui.stepperStep = Math.min(steps.length - 1, ui.stepperStep + 1);
      render();
      return;
    }
    if (ev.target.closest("#wf-replay")) {
      clearInterval(ui.replayTimer);
      const steps = M.collectPrefixes(state.design);
      ui.stepperStep = 0;
      render();
      ui.replayTimer = setInterval(() => {
        ui.stepperStep += 1;
        if (ui.stepperStep >= steps.length - 1) {
          ui.stepperStep = steps.length - 1;
          clearInterval(ui.replayTimer);
        }
        render();
      }, 700);
    }
  });

  root.addEventListener("change", (ev) => {
    if (ev.target.id === "preset-select") {
      M.loadInstance(state, ev.target.value); // a preset load is a fresh workspace, never a build
      ui.inspected = null;
      ui.hoveredMarkerIndex = null;
      ui.hoverSource = null;
      render();
    }
  });

  // marker-table row hover -> highlight the matching on-chip badge (and back)
  root.addEventListener("pointerover", (ev) => {
    const row = ev.target.closest && ev.target.closest("#marker-table tbody tr");
    if (!row) return;
    if (ev.relatedTarget && row.contains(ev.relatedTarget)) return;
    setHoveredMarker(Number(row.dataset.row), "row");
  });
  root.addEventListener("pointerout", (ev) => {
    const row = ev.target.closest && ev.target.closest("#marker-table tbody tr");
    if (!row) return;
    if (ev.relatedTarget && row.contains(ev.relatedTarget)) return;
    if (ui.hoverSource === "row") setHoveredMarker(null, null);
  });
}

// ---------------------------------------------------------------------------
// boot
// ---------------------------------------------------------------------------

document.getElementById("lab-title").textContent = S.hero.title;
document.getElementById("lab-lead").textContent = S.hero.lead;
document.title = `${S.hero.title} — EDA Algorithms Platform`;
setStatus("idle", S.status.idle);
buildSkeleton();
bindEvents();
bindCanvas();
render();

// Space anywhere (not while typing in an input/select, no modifier, not on a button —
// buttons already activate natively on Space) triggers the same handler as #btn-collect.
window.addEventListener("keydown", (ev) => {
  if (ev.key !== " " && ev.code !== "Space") return;
  if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
  const t = ev.target;
  const tag = (t && t.tagName ? t.tagName : "").toLowerCase();
  if (tag === "input" || tag === "select" || tag === "textarea" || tag === "button") return;
  if (t && t.isContentEditable) return;
  ev.preventDefault();
  onCollect();
});

// redraw the board when the layout changes size (HiDPI backing store follows CSS size)
if (typeof ResizeObserver !== "undefined") {
  let raf = 0;
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(drawBoard);
  });
  ro.observe(root);
} else {
  window.addEventListener("resize", drawBoard);
}

// re-read the --ds-* palette and redraw when the theme flips (<html data-theme>, set by the
// injected Light/Dark toggle; the storage event syncs other tabs through the same attribute)
if (typeof MutationObserver !== "undefined") {
  new MutationObserver(() => {
    paletteCache = null;
    drawBoard();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

// Theme-toggle workaround (pre-existing build_site.py placement bug, fixed here in the lab
// only): the injected <head> script runs before #theme-toggle is parsed, so its click
// listener never attaches on this page and the label never syncs. Module scripts run after
// the DOM exists, so wire it here. The setTimeout guard makes this a no-op if the injected
// handler ever does attach (no double flip).
(function wireThemeToggle() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const root = document.documentElement;
  const syncLabel = () => {
    const t = root.dataset.theme === "dark" ? "dark" : "light";
    btn.textContent = t === "dark" ? btn.dataset.light : btn.dataset.dark;
  };
  syncLabel();
  btn.addEventListener("click", () => {
    const before = root.dataset.theme;
    setTimeout(() => {
      if (root.dataset.theme !== before) return; // the injected handler already flipped it
      const next = before === "dark" ? "light" : "dark";
      try { localStorage.setItem("site-theme", next); } catch (e) { /* ignore */ }
      root.dataset.theme = next; // -> MutationObserver re-reads the palette and redraws
      syncLabel();
    }, 0);
  });
})();

// Debug handle for the automated tests (read-only view of the state).
window.__lab = {
  state: () => ({
    instanceId: state.instanceId,
    design: JSON.parse(JSON.stringify(state.design)),
    selected: state.selected,
    collected: state.collected ? JSON.parse(JSON.stringify(state.collected)) : null,
    touched: [...state.touched],
    edited: state.edited,
    revealed: state.revealed,
    userActed: state.userActed,
    runsCancelled: state.runsCancelled,
    collectCount: state.collectCount,
    seenRules: [...state.seenRules],
  }),
  model: M,
  strings: S,
  lang: LANG,
  ui: {
    get challengeOn() {
      return !ui.sandbox;
    },
    get challengeId() {
      return ui.challengeId;
    },
    get sandbox() {
      return ui.sandbox;
    },
    get cleared() {
      return [...ui.cleared];
    },
    get stepperStep() {
      return ui.stepperStep;
    },
    get inspected() {
      return ui.inspected ? { ...ui.inspected } : null;
    },
    get hoveredMarkerIndex() {
      return ui.hoveredMarkerIndex;
    },
    get dragging() {
      return ui.drag ? { mode: ui.drag.mode, id: ui.drag.id, handle: ui.drag.handle } : null;
    },
  },
  viewRecords: () => {
    const r = viewRecords();
    return r ? JSON.parse(JSON.stringify(r)) : null;
  },
  // test helper: CSS-pixel point of a chip coordinate inside the board canvas
  chipToClient: (x, y) => {
    const canvas = root.querySelector("#board");
    const rect = canvas.getBoundingClientRect();
    const p = M.chipToCanvas(state.design.chip, x, y, canvas.clientWidth, canvas.clientHeight);
    return { x: rect.left + p.x, y: rect.top + p.y };
  },
  // test helper: CSS-pixel point of a selection handle ("n"…"w") inside the board canvas
  handleToClient: (handle) => {
    const canvas = root.querySelector("#board");
    const rect = canvas.getBoundingClientRect();
    const pts = handlePoints(canvas);
    if (!pts || !pts[handle]) return null;
    return { x: rect.left + pts[handle][0], y: rect.top + pts[handle][1] };
  },
};
