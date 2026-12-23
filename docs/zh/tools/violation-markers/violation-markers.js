/**
 * violation-markers.js — UI for the Lab 06 "DRC violations" browser lab.
 * This file only renders and wires events: every rule, state and challenge check lives in the
 * pure model violation-markers-lab-model.js, every label in violation-markers-strings.js.
 * The board drawing (drawPatternMatching) and hit-testing (hitShape) are imported read-only
 * from platform/assets/drc-core.js. The lab is SELF-CONTAINED: it does not inherit the shared
 * interactive-drc-lab.js action bar (Gate 0 §4 — that bar leaks the Lab 07/08/09 widgets and
 * the Labs 02–05 single-type buttons into every DRC tool). Its own toolbar is exactly the
 * Lab 06 owned widget set: collect run + unified marker-list table (rule_id column) + count
 * badge, plus shape editing and the example presets.
 *
 * Anti-gaming wiring (Gate 0 §Constraints-e):
 *  - Start/setup only calls M.resetState — it never runs the collect.
 *  - the collect run exists only behind the Collect button's DOM handler (M.learnerCollect).
 *  - the Check handler is wrapped in try/catch; every check is a pure, null-guarded reader.
 *  - the pedagogy widgets (pipeline stepper, record inspector, type tally) keep their state in
 *    `ui` only and never write the model state — they are pure views.
 */

import { drawPatternMatching, hitShape } from "../../assets/drc-core.js";

import * as M from "./violation-markers-lab-model.js";
import { STRINGS, DEFAULT_LANG } from "./violation-markers-strings.js";

const params = new URLSearchParams(location.search);
const LANG = params.get("lang") === "fr" ? "fr" : DEFAULT_LANG;
const S = STRINGS[LANG];

/** Fill a "{placeholder}" template from a map (values come from the model, not the strings). */
const fill = (tpl, map) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (map[k] != null ? map[k] : ""));

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const root = document.getElementById("lab-root");
const state = M.createState("canonical");

// UI-only view state (never part of the challenge state; changes nothing there)
const ui = {
  challengeOn: false,
  challengeId: M.CHALLENGES[0].id,
  hint: false,
  cleared: [],
  statusKind: "idle",
  statusText: S.status.idle,
  stepperStep: 0,
  inspected: null, // { where: "stepper" | "table", index: number }
  replayTimer: 0,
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
// board
// ---------------------------------------------------------------------------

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
}

// ---------------------------------------------------------------------------
// render
// ---------------------------------------------------------------------------

function render() {
  const ch = challengeById(ui.challengeId);
  const cleared = ui.cleared.filter((id) => M.CHALLENGE_IDS.includes(id)).length;
  const recs = viewRecords();
  const inspected = inspectedRecord();

  const options = M.CHALLENGES.map((c) => {
    const mark = ui.cleared.includes(c.id) ? "✓ " : "";
    const sel = c.id === ui.challengeId ? " selected" : "";
    const t = S.challenges[c.id];
    return `<option value="${c.id}"${sel}>${mark}[${c.level}] ${esc(t.title)}</option>`;
  }).join("");

  // --- action row: shapes | move | resize | collect | examples ---
  const shapeBtns = state.design.shapes
    .map((sh) => {
      const sel = state.selected === sh.id ? " btn-sel" : "";
      return `<button type="button" class="btn btn-secondary${sel}" data-shape="${esc(sh.id)}" title="${esc(sh.layer)}">${esc(sh.id)}</button>`;
    })
    .join("");
  const noSel = state.selected ? "" : " disabled";
  const exampleBtns = M.INSTANCE_IDS.map((id) => {
    const sel = state.instanceId === id ? " btn-sel" : "";
    return `<button type="button" class="btn btn-ghost${sel}" data-instance="${esc(id)}">${esc(instanceName(id))}</button>`;
  }).join("");

  // --- marker table ---
  let tableHtml;
  if (state.revealed) {
    tableHtml = `<p class="study-banner">${esc(S.table.studyBanner)}</p>` + markerTableHtml(recs, inspected);
  } else if (state.collected) {
    tableHtml = markerTableHtml(recs, inspected);
  } else {
    tableHtml = `<p class="table-empty">${esc(S.table.noRun)}</p>`;
  }
  const countText = state.revealed
    ? fill(S.table.countBadge, { n: recs.length })
    : state.collected
      ? fill(S.table.countBadge, { n: state.collected.count })
      : S.table.countNone;

  // --- metrics ---
  const metricsLines = [
    fill(S.metrics.instance, { name: instanceName(state.instanceId) }),
    state.selected
      ? fill(S.metrics.selected, { id: state.selected })
      : S.metrics.selectedNone,
    fill(S.metrics.touched, {
      list: state.touched.length ? state.touched.join(", ") : S.metrics.touchedNone,
    }),
    viewLine(),
    state.collected
      ? fill(S.metrics.collected, { n: state.collected.count })
      : S.metrics.notCollected,
    S.metrics.tip,
  ];

  root.innerHTML = `
    <div class="starter-note">
      ${fill(S.starterNote, {
        chipW: M.INSTANCES.canonical.chip.x1,
        chipH: M.INSTANCES.canonical.chip.y1,
        nShapes: M.INSTANCES.canonical.shapes.length,
        nLayers: M.INSTANCES.canonical.layers.length,
        nRules: M.INSTANCES.canonical.deck.length,
      })}
      <p class="starter-btns">
        <button type="button" class="btn btn-secondary" id="btn-reset">${esc(S.buttons.reset)}</button>
        <button type="button" class="btn btn-ghost" id="btn-reveal">${esc(S.buttons.reveal)}</button>
      </p>
    </div>
    <div class="challenge">
      <div class="chal-head">
        <h2>${esc(S.chrome.challenges)}</h2>
        <span class="chal-progress" id="chal-progress">${esc(fill(S.status.cleared, { n: cleared, total: M.CHALLENGES.length }))}</span>
      </div>
      <div class="chal-pick">
        <label for="chal-sel">${esc(S.chrome.pickOne)}</label>
        <select id="chal-sel">${options}</select>
      </div>
      <p class="chal-prompt" id="chal-prompt">${
        ui.challengeOn ? esc(S.challenges[ch.id].prompt) : S.idlePrompt
      }</p>
      ${
        ui.challengeOn && ui.hint
          ? `<p class="chal-hint" id="chal-hint"><strong>${esc(S.buttons.hint)}:</strong> ${esc(S.challenges[ch.id].hint)}</p>`
          : ""
      }
      <div class="tool-actions">
        <button type="button" class="btn btn-secondary" id="btn-start">${esc(ui.challengeOn ? S.buttons.restart : S.buttons.start)}</button>
        <button type="button" class="btn btn-ghost" id="btn-hint" ${ui.challengeOn ? "" : "disabled"}>${esc(ui.hint ? S.buttons.hideHint : S.buttons.hint)}</button>
        <button type="button" class="btn btn-primary" id="btn-check" ${ui.challengeOn ? "" : "disabled"}>${esc(S.buttons.check)}</button>
        <button type="button" class="btn btn-ghost" id="btn-next" ${ui.cleared.includes(ui.challengeId) ? "" : "disabled"}>${esc(S.buttons.next)}</button>
        <span class="challenge-status ${ui.statusKind}" id="chal-status">${esc(ui.statusText)}</span>
      </div>
    </div>
    <div class="tool-actions lab-actions" id="lab-actions">
      <span class="action-group"><span class="action-label">${esc(S.buttons.selectShape)}</span>${shapeBtns}</span>
      <span class="action-group"><span class="action-label">${esc(S.buttons.moveLabel)}</span>
        <button type="button" class="btn btn-ghost" data-move="-1,0"${noSel}>${esc(S.buttons.move.left)}</button>
        <button type="button" class="btn btn-ghost" data-move="1,0"${noSel}>${esc(S.buttons.move.right)}</button>
        <button type="button" class="btn btn-ghost" data-move="0,1"${noSel}>${esc(S.buttons.move.up)}</button>
        <button type="button" class="btn btn-ghost" data-move="0,-1"${noSel}>${esc(S.buttons.move.down)}</button>
      </span>
      <span class="action-group"><span class="action-label">${esc(S.buttons.resizeLabel)}</span>
        <button type="button" class="btn btn-ghost" data-resize="right,1"${noSel}>${esc(S.buttons.resize.wider)}</button>
        <button type="button" class="btn btn-ghost" data-resize="right,-1"${noSel}>${esc(S.buttons.resize.narrower)}</button>
        <button type="button" class="btn btn-ghost" data-resize="top,1"${noSel}>${esc(S.buttons.resize.taller)}</button>
        <button type="button" class="btn btn-ghost" data-resize="top,-1"${noSel}>${esc(S.buttons.resize.shorter)}</button>
      </span>
      <span class="action-group"><button type="button" class="btn btn-primary" id="btn-collect">${esc(S.buttons.collect)}</button></span>
      <span class="action-group"><span class="action-label">${esc(S.buttons.examplesLabel)}</span>${exampleBtns}</span>
    </div>
    <div class="tool-layout split-wide">
      <div class="panel">
        <div class="panel-head"><h2>${esc(S.chrome.board)}</h2></div>
        <div class="panel-body"><canvas id="board"></canvas></div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>${esc(S.chrome.runMetrics)}</h2></div>
        <div class="panel-body"><pre class="metrics-pre" id="metrics-lines">${esc(metricsLines.join("\n"))}</pre></div>
      </div>
    </div>
    <div class="panel marker-panel">
      <div class="panel-head">
        <h2>${esc(S.chrome.markerList)}</h2>
        <span class="count-badge" id="count-badge">${esc(countText)}</span>
      </div>
      <div class="panel-body" id="marker-table-wrap">${tableHtml}</div>
    </div>
    <h2 class="widgets-title">${esc(S.chrome.widgets)}</h2>
    <div class="lab-widgets" id="lab-widgets">
      ${pipelineWidgetHtml()}
      ${inspectorWidgetHtml(inspected)}
      ${tallyWidgetHtml()}
    </div>
  `;

  bindEvents();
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
// events
// ---------------------------------------------------------------------------

function startChallenge(id) {
  const ch = challengeById(id || ui.challengeId);
  ui.challengeId = ch.id;
  ui.challengeOn = true;
  ui.hint = false;
  ui.inspected = null;
  setStatus("idle", S.status.armed);
  M.resetState(state, ch.instance); // setup ONLY resets — it never runs the collect
  render();
}

function bindEvents() {
  root.querySelector("#chal-sel").onchange = (e) => {
    ui.challengeId = e.target.value;
    if (ui.challengeOn) startChallenge(ui.challengeId);
    else render();
  };
  root.querySelector("#btn-start").onclick = () => startChallenge(ui.challengeId);
  root.querySelector("#btn-hint").onclick = () => {
    ui.hint = !ui.hint;
    render();
  };
  root.querySelector("#btn-check").onclick = () => {
    if (!ui.challengeOn) {
      setStatus("idle", S.status.needStart);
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
  };
  root.querySelector("#btn-next").onclick = () => {
    const i = M.CHALLENGES.findIndex((c) => c.id === ui.challengeId);
    startChallenge(M.CHALLENGES[(i + 1) % M.CHALLENGES.length].id);
  };
  root.querySelector("#btn-reset").onclick = () => {
    M.resetState(state, state.instanceId);
    ui.inspected = null;
    setStatus("idle", S.status.idle);
    render();
  };
  root.querySelector("#btn-reveal").onclick = () => {
    M.applyReveal(state);
    render();
  };
  root.querySelector("#btn-collect").onclick = () => {
    M.learnerCollect(state); // the collect run exists only behind this DOM action
    render();
  };
  root.querySelectorAll("[data-shape]").forEach((b) => {
    b.onclick = () => {
      M.selectShape(state, b.dataset.shape);
      render();
    };
  });
  root.querySelectorAll("[data-move]").forEach((b) => {
    b.onclick = () => {
      const [dx, dy] = b.dataset.move.split(",").map(Number);
      if (state.selected) M.moveShape(state, state.selected, dx, dy);
      render();
    };
  });
  root.querySelectorAll("[data-resize]").forEach((b) => {
    b.onclick = () => {
      const [edge, delta] = b.dataset.resize.split(",");
      if (state.selected) M.resizeShape(state, state.selected, edge, Number(delta));
      render();
    };
  });
  root.querySelectorAll("[data-instance]").forEach((b) => {
    b.onclick = () => {
      M.loadInstance(state, b.dataset.instance);
      ui.inspected = null;
      render();
    };
  });
  // board: click a shape to select it (tap-to-select parity with hover-less screens)
  const canvas = root.querySelector("#board");
  canvas.onclick = (ev) => {
    const hit = hitShape(state.design.shapes, canvas, ev.clientX, ev.clientY, state.design.chip);
    if (hit) M.selectShape(state, hit);
    render();
  };
  // marker table rows -> inspector (pure view action)
  root.querySelectorAll("#marker-table tbody tr").forEach((tr) => {
    tr.onclick = () => {
      ui.inspected = { where: "table", index: Number(tr.dataset.row) };
      render();
    };
  });
  // pipeline stepper
  const steps = M.collectPrefixes(state.design);
  root.querySelector("#wf-prev").onclick = () => {
    ui.stepperStep = Math.max(0, ui.stepperStep - 1);
    render();
  };
  root.querySelector("#wf-next").onclick = () => {
    ui.stepperStep = Math.min(steps.length - 1, ui.stepperStep + 1);
    render();
  };
  root.querySelector("#wf-replay").onclick = () => {
    clearInterval(ui.replayTimer);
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
  };
  root.querySelectorAll("[data-chip]").forEach((b) => {
    b.onclick = () => {
      ui.inspected = { where: "stepper", index: Number(b.dataset.chip) };
      render();
    };
  });
}

// ---------------------------------------------------------------------------
// boot
// ---------------------------------------------------------------------------

document.getElementById("lab-title").textContent = S.hero.title;
document.getElementById("lab-lead").textContent = S.hero.lead;
document.title = `${S.hero.title} — EDA Algorithms Platform`;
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
  }),
  model: M,
  strings: S,
  lang: LANG,
  ui: {
    get challengeOn() {
      return ui.challengeOn;
    },
    get challengeId() {
      return ui.challengeId;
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
  },
  viewRecords: () => {
    const r = viewRecords();
    return r ? JSON.parse(JSON.stringify(r)) : null;
  },
};
