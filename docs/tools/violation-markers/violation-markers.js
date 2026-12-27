/**
 * violation-markers.js — UI for the Lab 06 "DRC violations" browser lab, UX v2 (2026-12-27).
 * This file only renders and wires events: every rule, state and challenge check lives in the
 * pure model violation-markers-lab-model.js, every label in violation-markers-strings.js.
 * The board drawing (drawPatternMatching) and hit-testing (hitShape) are imported read-only
 * from platform/assets/drc-core.js. The lab is SELF-CONTAINED: it does not inherit the shared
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
 * Anti-gaming wiring (Gate 0 §Constraints-e):
 *  - step clicks / reset / preset loads only call M.resetState — they never run the collect.
 *  - the collect run exists only behind the Collect button's DOM handler (M.learnerCollect);
 *    in Sandbox mode Collect runs the pipeline but evaluates NO challenge.
 *  - every check is a pure, null-guarded reader wrapped in try/catch.
 *  - the pedagogy widgets (pipeline stepper, record inspector, type tally) keep their state in
 *    `ui` only and never write the model state — they are pure views.
 */

import { drawPatternMatching, hitShape } from "../../assets/drc-core.js";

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
// board: base drawing (shared core, read-only) + the selection-handle overlay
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

function drawHandles(canvas) {
  const pts = handlePoints(canvas);
  if (!pts) return;
  // drawPatternMatching -> fitHiDpiCanvas already set the dpr transform on this context,
  // so drawing in CSS pixels lands exactly on the core's mapping.
  const ctx = canvas.getContext("2d");
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#111827";
  ctx.fillStyle = "#ffffff";
  for (const k of HANDLES) {
    const [x, y] = pts[k];
    ctx.beginPath();
    ctx.rect(x - HANDLE_R, y - HANDLE_R, HANDLE_R * 2, HANDLE_R * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawBoard() {
  const canvas = root.querySelector("#board");
  if (!canvas) return;
  const recs = viewRecords() || [];
  drawPatternMatching(canvas, {
    shapes: state.design.shapes,
    chip: state.design.chip,
    selected: state.selected,
    highlight: inspectedShapeIds(),
    markers: recs,
    metricText: fill(S.metricText, {
      chipW: state.design.chip.x1 - state.design.chip.x0,
      chipH: state.design.chip.y1 - state.design.chip.y0,
      nShapes: state.design.shapes.length,
      nRules: state.design.deck.length,
    }),
  });
  drawHandles(canvas);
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
          <canvas id="board" tabindex="0" aria-label="${esc(S.chrome.board)}"></canvas>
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
    <div class="panel metrics-panel">
      <div class="panel-head"><h2>${esc(S.chrome.metrics)}</h2></div>
      <div class="panel-body"><pre class="metrics-pre" id="metrics-lines"></pre></div>
    </div>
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

  // --- compact metrics ---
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
      const isInsp = inspected && recs[i] === inspected ? " class=\"inspected\"" : "";
      const shapes = (v.shapes || []).join("–");
      const isEnc = v.type === "enclosure";
      return `<tr data-row="${i}"${isInsp} title="${esc(S.table.rowTitle)}">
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
  ui.drag = null;
  setStatus("idle", S.status.idle);
  M.resetState(state, ch.instance); // a step click ONLY loads the starting chip — never runs the collect
  render();
}

function toggleSandbox() {
  ui.sandbox = !ui.sandbox;
  ui.hint = false;
  ui.inspected = null;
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

function onCollect() {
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

  // hover cursors (desktop ergonomics; harmless on touch)
  canvas.addEventListener("pointermove", (ev) => {
    if (ui.drag || ev.pointerType === "touch") return;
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
      render();
    }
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
