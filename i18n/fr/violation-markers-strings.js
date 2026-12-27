/**
 * violation-markers-strings.js — ALL user-facing text of the Lab 06 "DRC violations" lab (UX v2).
 * Pure data (no DOM, no logic): violation-markers.js composes the UI from these templates and
 * fills the {placeholders} with values taken from violation-markers-lab-model.js, so every
 * number on screen comes from running code, never from a string. tests read this file too
 * (node dump) to click the exact button labels and to check that the language blocks have the
 * same shape (same keys, same {placeholders} per key). The UI picks the language with ?lang=…,
 * falling back to DEFAULT_LANG (each built copy — EN, FR, ZH — carries its own DEFAULT_LANG).
 * Rule ids, field names, layer names and shape ids are API identifiers and stay untranslated.
 *
 * UX v2 (2026-12-27): 5 progressive challenges on a clickable step bar + Sandbox toggle;
 * one short goal line per challenge; Collect / Reset / Hint as the only visible actions
 * (presets + Study reveal inside Sandbox only); direct canvas manipulation hint line.
 */

export const DEFAULT_LANG = "fr";

export const STRINGS = {
  en: {
    hero: {
      title: "DRC violations",
      lead: "Five progressive challenges on the tiny chip: collect the marker list, then clear the violations by hand.",
    },
    chrome: {
      board: "Layout board",
      markerList: "Marker list",
      metrics: "Run / metrics",
      widgets: "Explore the pipeline",
      ruleDeck: "Rule deck cheat sheet",
    },
    steps: {
      label: "Challenges",
      sandbox: "Sandbox",
      names: {
        "warm-up": "Warm-up",
        "guided": "Guided",
        "edge-case": "Edge case",
        "multi-rule": "Multi-rule",
        "sign-off": "Sign-off",
      },
    },
    goal: {
      sandbox: "Sandbox: free play — pick a preset, drag shapes, press Collect to see the marker list. No challenge is evaluated here.",
    },
    status: {
      idle: "Press Collect to run and check",
      pass: "PASS",
      fail: "Not yet — edit the shapes and Collect again",
      sandbox: "Sandbox — no challenge evaluated",
      sandboxRun: "Sandbox run recorded — pick a step to be checked",
      cleared: "{n} / {total} cleared",
    },
    buttons: {
      collect: "Collect",
      reset: "Reset",
      hint: "Hint",
      hideHint: "Hide hint",
      reveal: "Study reveal",
      presetsLabel: "Preset",
      spaceKey: "Space",
      spaceHint: "Press Space anywhere to Collect",
      examples: {
        canonical: "Tiny chip (canonical)",
        ex_collect_order: "Collect-order example",
        ex_boolean_excluded: "Boolean-excluded example",
        ex_equal_limit: "Equal-limit example",
        ex_touching: "Touching example",
        ex_enclosure_detail: "Enclosure-detail example",
      },
    },
    boardHint: "Click a shape to select · drag it to move · drag a square handle to resize · Arrow keys nudge · Shift+Arrow resizes",
    view: {
      idle: "view: no run yet — press Collect",
      yours: "view: your collected run",
      revealed: "view: reference list (study) — Reset to clear",
      cancelled: "view: run cancelled by an edit — press Collect again",
    },
    metrics: {
      instance: "layout: {name}",
      selected: "selected: {id}",
      selectedNone: "selected: none",
      touched: "edited by you: {list}",
      touchedNone: "(none yet)",
      collected: "collected: {n} record(s)",
      notCollected: "collected: not yet — press Collect",
    },
    metricText: "chip {chipW}×{chipH} · {nShapes} shapes · deck {nRules} rules",
    table: {
      colNum: "#",
      colRuleId: "rule_id",
      colType: "type",
      colShapes: "shapes",
      colValue: "value",
      colDetail: "detail",
      colLimit: "limit",
      colLayer: "layer",
      empty: "No records — the list is empty.",
      noRun: "Press Collect to fill the marker table.",
      countBadge: "count: {n}",
      countNone: "count: —",
      absent: "—",
      detailNull: "null",
      detailOuter: "{outer} (margins {left}/{right}/{bottom}/{top})",
      studyBanner: "study view — reference list, not your run",
      rowTitle: "Click a row to inspect the record",
    },
    widgets: {
      pipeline: {
        title: "The collect pipeline, step by step (live on the current layout)",
        prev: "← Prev",
        next: "Next →",
        replay: "Replay",
        step0: "step 0/3: nothing collected yet",
        stepN: "step {k}/3: after the {type} step — {added} new record(s), {total} in the list",
        types: { width: "width", space: "space", enclosure: "enclosure" },
        listLabel: "list so far:",
        empty: "(empty)",
        chipTitle: "Click a record to inspect it",
      },
      inspector: {
        title: "Record inspector",
        hint: "Click a record chip or a marker-table row to see its fields — its shapes light up on the board.",
        none: "No record selected.",
        fieldsTitle: "fields of {rule_id} ({type})",
        absent: "— (not on this record kind)",
        noValueNote: "enclosure records carry no value field — they carry inner / outer_layer / inner_layer / detail instead",
        detailNullNote: "detail is null: no outer-layer shape contains the inner shape",
        shapesNote: "shapes on the board: {list}",
      },
      tally: {
        title: "What each collect step finds (live on the current layout)",
        width: "WIDTH",
        space: "SPACE",
        enclosure: "ENCLOSURE",
        total: "TOTAL",
        records: "{n} record(s)",
      },
    },
    challenges: {
      "warm-up": {
        title: "Collect the tiny chip",
        goal: "Press Collect on the tiny chip: your run must list exactly 3 markers — W.M1, S.M1, E.VIA_M2, in that order.",
        hint: "The Collect button sits right under the goal line. Nothing else to do for this warm-up.",
      },
      "guided": {
        title: "Clear one violation cleanly",
        goal: "Clear exactly one violation without creating another: widen D or nudge B, then Collect — the count drops to 2.",
        hint: "D is the thin M1 shape on the right (W.M1): drag its right handle two units out. Or select B and press ArrowRight once (S.M1).",
      },
      "edge-case": {
        title: "Exactly at the limit",
        goal: "Every measurement here equals its limit exactly. Push one shape past the limit, Collect, then bring it back to exactly the limit and Collect again — equal is legal (strict <).",
        hint: "Select E and press Shift+ArrowLeft once (width 2 < 3 fires W.M2), Collect, then Shift+ArrowRight to return to exactly 3 and Collect again.",
      },
      "multi-rule": {
        title: "Clear the enclosure marker cleanly",
        goal: "Clear the E.VIA_M2 marker without new ones: bring an M2 shape around V while V stays inside its M1 enclosure.",
        hint: "V must stay inside A. Select C and press ArrowDown six times — C wraps V with margin at least 1 on every side — then Collect.",
      },
      "sign-off": {
        title: "Sign-off: zero markers",
        goal: "Resolve every violation on the tiny chip by hand until Collect reports 0 markers.",
        hint: "Widen D to 3, move B one unit right, and move C down around V — then Collect.",
      },
    },
  },

  fr: {
    hero: {
      title: "Violations DRC",
      lead: "Cinq défis progressifs sur la petite puce : collectez la liste de marqueurs, puis effacez les violations à la main.",
    },
    chrome: {
      board: "Plateau du layout",
      markerList: "Liste de marqueurs",
      metrics: "Run / mesures",
      widgets: "Explorer le pipeline",
      ruleDeck: "Aide-mémoire du deck de règles",
    },
    steps: {
      label: "Défis",
      sandbox: "Bac à sable",
      names: {
        "warm-up": "Échauffement",
        "guided": "Guidé",
        "edge-case": "Cas limite",
        "multi-rule": "Multi-règles",
        "sign-off": "Sign-off",
      },
    },
    goal: {
      sandbox: "Bac à sable : jeu libre — choisissez un préréglage, faites glisser des formes, appuyez sur Collect pour voir la liste de marqueurs. Aucun défi n'est évalué ici.",
    },
    status: {
      idle: "Appuyez sur Collect pour exécuter et vérifier",
      pass: "PASS",
      fail: "Pas encore — modifiez les formes et collectez à nouveau",
      sandbox: "Bac à sable — aucun défi évalué",
      sandboxRun: "Run bac à sable enregistré — choisissez une étape pour être vérifié",
      cleared: "{n} / {total} réussis",
    },
    buttons: {
      collect: "Collect",
      reset: "Réinitialiser",
      hint: "Afficher l'indice",
      hideHint: "Masquer l'indice",
      reveal: "Révélation d'étude",
      presetsLabel: "Préréglage",
      spaceKey: "Espace",
      spaceHint: "Appuyez sur Espace pour collecter",
      examples: {
        canonical: "Petite puce (canonique)",
        ex_collect_order: "Exemple ordre de collecte",
        ex_boolean_excluded: "Exemple booléen exclu",
        ex_equal_limit: "Exemple limite égale",
        ex_touching: "Exemple contact",
        ex_enclosure_detail: "Exemple détail d'encadrement",
      },
    },
    boardHint: "Cliquez une forme pour la sélectionner · faites-la glisser pour la déplacer · faites glisser une poignée carrée pour la redimensionner · les flèches la déplacent · Maj+Flèche la redimensionne",
    view: {
      idle: "vue : aucun run — appuyez sur Collect",
      yours: "vue : votre run collecté",
      revealed: "vue : liste de référence (étude) — Réinitialiser pour effacer",
      cancelled: "vue : run annulé par une modification — appuyez à nouveau sur Collect",
    },
    metrics: {
      instance: "layout : {name}",
      selected: "sélection : {id}",
      selectedNone: "sélection : aucune",
      touched: "modifié par vous : {list}",
      touchedNone: "(rien pour l'instant)",
      collected: "collecté : {n} enregistrement(s)",
      notCollected: "collecté : pas encore — appuyez sur Collect",
    },
    metricText: "puce {chipW}×{chipH} · {nShapes} formes · deck {nRules} règles",
    table: {
      colNum: "#",
      colRuleId: "rule_id",
      colType: "type",
      colShapes: "formes",
      colValue: "value",
      colDetail: "detail",
      colLimit: "limit",
      colLayer: "couche",
      empty: "Aucun enregistrement — la liste est vide.",
      noRun: "Appuyez sur Collect pour remplir la table des marqueurs.",
      countBadge: "compte : {n}",
      countNone: "compte : —",
      absent: "—",
      detailNull: "null",
      detailOuter: "{outer} (marges {left}/{right}/{bottom}/{top})",
      studyBanner: "vue étude — liste de référence, pas votre run",
      rowTitle: "Cliquez une ligne pour inspecter l'enregistrement",
    },
    widgets: {
      pipeline: {
        title: "Le pipeline de collecte, étape par étape (en direct sur le layout courant)",
        prev: "← Préc.",
        next: "Suiv. →",
        replay: "Rejouer",
        step0: "étape 0/3 : rien de collecté pour l'instant",
        stepN: "étape {k}/3 : après l'étape {type} — {added} nouvel(aux) enregistrement(s), {total} dans la liste",
        types: { width: "width", space: "space", enclosure: "enclosure" },
        listLabel: "liste jusqu'ici :",
        empty: "(vide)",
        chipTitle: "Cliquez un enregistrement pour l'inspecter",
      },
      inspector: {
        title: "Inspecteur d'enregistrement",
        hint: "Cliquez une puce d'enregistrement ou une ligne de la table pour voir ses champs — ses formes s'illuminent sur le plateau.",
        none: "Aucun enregistrement sélectionné.",
        fieldsTitle: "champs de {rule_id} ({type})",
        absent: "— (absent de ce type d'enregistrement)",
        noValueNote: "les enregistrements enclosure n'ont pas de champ value — ils portent inner / outer_layer / inner_layer / detail à la place",
        detailNullNote: "detail est null : aucune forme de la couche externe ne contient la forme interne",
        shapesNote: "formes sur le plateau : {list}",
      },
      tally: {
        title: "Ce que chaque étape de collecte trouve (en direct sur le layout courant)",
        width: "WIDTH",
        space: "SPACE",
        enclosure: "ENCLOSURE",
        total: "TOTAL",
        records: "{n} enregistrement(s)",
      },
    },
    challenges: {
      "warm-up": {
        title: "Collecter la petite puce",
        goal: "Appuyez sur Collect sur la petite puce : votre run doit lister exactement 3 marqueurs — W.M1, S.M1, E.VIA_M2, dans cet ordre.",
        hint: "Le bouton Collect se trouve juste sous la ligne d'objectif. Rien d'autre à faire pour cet échauffement.",
      },
      "guided": {
        title: "Effacer une violation proprement",
        goal: "Effacez exactement une violation sans en créer une autre : élargissez D ou poussez B, puis Collect — le compte descend à 2.",
        hint: "D est la forme M1 fine à droite (W.M1) : faites glisser sa poignée droite de deux unités vers l'extérieur. Ou sélectionnez B et appuyez une fois sur Flèche droite (S.M1).",
      },
      "edge-case": {
        title: "Exactement à la limite",
        goal: "Chaque mesure ici est exactement égale à sa limite. Poussez une forme au-delà de la limite, Collect, puis ramenez-la exactement à la limite et Collect à nouveau — l'égalité est légale (strict <).",
        hint: "Sélectionnez E et appuyez une fois sur Maj+Flèche gauche (largeur 2 < 3 déclenche W.M2), Collect, puis Maj+Flèche droite pour revenir exactement à 3 et Collect à nouveau.",
      },
      "multi-rule": {
        title: "Effacer le marqueur enclosure proprement",
        goal: "Effacez le marqueur E.VIA_M2 sans en créer de nouveaux : amenez une forme M2 autour de V pendant que V reste dans son enclosure M1.",
        hint: "V doit rester dans A. Sélectionnez C et appuyez six fois sur Flèche bas — C entoure V avec une marge d'au moins 1 de chaque côté — puis Collect.",
      },
      "sign-off": {
        title: "Sign-off : zéro marqueur",
        goal: "Résolvez chaque violation de la petite puce à la main jusqu'à ce que Collect rapporte 0 marqueur.",
        hint: "Élargissez D à 3, déplacez B d'une unité à droite et descendez C autour de V — puis Collect.",
      },
    },
  },
};
