/**
 * violation-markers-strings.js — ALL user-facing text of the Lab 06 "DRC violations" lab.
 * Pure data (no DOM, no logic): violation-markers.js composes the UI from these templates and
 * fills the {placeholders} with values taken from violation-markers-lab-model.js, so every
 * number on screen comes from running code, never from a string. tests read this file too
 * (node dump) to click the exact button labels and to check that "en" and "fr" have the same
 * shape (same keys, same {placeholders} per key). The UI picks the language with ?lang=fr.
 * Rule ids, field names, layer names and shape ids are API identifiers and stay untranslated.
 */

export const DEFAULT_LANG = "zh";

export const STRINGS = {
  en: {
    hero: {
      title: "DRC violations",
      lead: "Collect the whole deck into one marker list: press Collect, read the marker table row by row, and watch the count badge. Nine challenges — nothing passes on load, from a preset or from the study reveal until you build the run yourself.",
    },
    starterButton: "Reset workspace",
    idlePrompt:
      "Pick a challenge and click <strong>Start</strong>. Then build the run yourself: load an example, edit shapes, and press <strong>Collect</strong> — then <strong>Check</strong>. On load, on Start, from a preset or from the study reveal, no challenge passes.",
    starterNote:
      "<p><strong>Your job:</strong> run the collect pipeline on the tiny DRC layout — chip {chipW}×{chipH}, {nShapes} shapes on {nLayers} layers, an {nRules}-rule deck. Labs 02–05 built the deck and the single-type checkers; this lab only collects their records into one marker list, each carrying its rule id. Select a shape, move or resize it, or load an example, then press <strong>Collect</strong>: the marker table fills row by row and the count badge shows the list length. Challenges check <em>your</em> run — presets and the study reveal never count, and an edit after a run cancels it.</p>",
    chrome: {
      challenges: "Challenges",
      pickOne: "Pick one",
      board: "Layout board",
      runMetrics: "Run / metrics",
      markerList: "Marker list",
      actions: "Actions",
      widgets: "Explore the pipeline",
    },
    status: {
      idle: "Idle — pick a challenge and press Start",
      armed: "Challenge armed — build the run, then Check",
      pass: "PASS",
      fail: "Not yet — try again or show the hint",
      needStart: "Press Start first",
      cleared: "{n} / {total} cleared",
    },
    buttons: {
      collect: "Collect",
      reset: "Reset workspace",
      reveal: "Reveal reference list (study)",
      start: "Start",
      restart: "Restart",
      check: "Check",
      hint: "Show hint",
      hideHint: "Hide hint",
      next: "Next challenge",
      selectShape: "Select shape",
      moveLabel: "Move",
      move: { left: "←", right: "→", up: "↑", down: "↓" },
      resizeLabel: "Resize",
      resize: { wider: "Wider", narrower: "Narrower", taller: "Taller", shorter: "Shorter" },
      examplesLabel: "Load example",
      examples: {
        canonical: "Tiny chip (canonical)",
        ex_collect_order: "Collect-order example",
        ex_boolean_excluded: "Boolean-excluded example",
        ex_equal_limit: "Equal-limit example",
        ex_touching: "Touching example",
        ex_enclosure_detail: "Enclosure-detail example",
      },
    },
    view: {
      idle: "view: no run yet — press Collect",
      yours: "view: your collected run",
      revealed: "view: reference list (study) — Reset workspace to clear",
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
      tip: "tip: click a shape to select it · arrows move it · Wider/Narrower/Taller/Shorter resize it · Collect runs the whole deck",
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
      "collect-run": {
        title: "Run the collect",
        prompt:
          "Press <strong>Collect</strong> on the tiny chip, then Check. The run must be yours: on load, on Start and after a Reset the list is empty and nothing passes.",
        hint: "The Collect button sits in the action row under the challenge box.",
      },
      "marker-order": {
        title: "Width first, then space, then enclosure",
        prompt:
          "Press Collect, then read the rule_id column top to bottom: it must read W.M1, S.M1, E.VIA_M2 — width records first, then space, then enclosure.",
        hint: "The order is fixed by rule type, not by the order of the rules in the deck.",
      },
      "marker-schemas": {
        title: "One list, different record kinds",
        prompt:
          "Press Collect and inspect the three rows: the width and space rows carry value, limit and layer; the enclosure row carries inner, outer_layer, inner_layer and detail — and no value field. The difference survives collection.",
        hint: "Click a row to open the record inspector and compare the field lists.",
      },
      "boolean-stays-out": {
        title: "The count stays three",
        prompt:
          "The deck's boolean rule also hits shape V on this chip. Press Collect: the count must stay 3 — boolean hits are not geometry violations and never join the marker list.",
        hint: "Look at the type column: no row may say boolean.",
      },
      "deck-order-trap": {
        title: "Type order beats deck order",
        prompt:
          "Load the <strong>Collect-order example</strong> (its deck lists the space rule first), then press Collect. The first row must still be the width record.",
        hint: "Use the example buttons in the action row, then Collect.",
      },
      "boolean-excluded": {
        title: "A hit-only layout collects nothing",
        prompt:
          "Load the <strong>Boolean-excluded example</strong> — its only finding is a boolean hit — then press Collect. The marker list must stay empty: count 0.",
        hint: "An empty list is a valid result.",
      },
      "fix-width-by-hand": {
        title: "Edit, then re-collect",
        prompt:
          "On the tiny chip, select shape D and press <strong>Wider</strong> until the W.M1 row disappears, then press Collect: the count drops to 2 and the list holds only the S.M1 and E.VIA_M2 rows.",
        hint: "D is the thin M1 shape on the right. Two Wider clicks are enough. An edit after a run cancels it — collect again.",
      },
      "fix-two-by-hand": {
        title: "Drop the count to one",
        prompt:
          "Make the collected list hold exactly one row — E.VIA_M2 on V — by hand: widen D and move B (one step right is enough), then press Collect.",
        hint: "Select D, Wider twice; select B, arrow right once; then Collect.",
      },
      "recollect-after-edit": {
        title: "An edit cancels the run",
        prompt:
          "Press Collect, then move any shape: the run is cancelled and the table clears. Press Collect again — the table must show the new list for your edited layout.",
        hint: "Collect, nudge a shape with an arrow, Collect again, then Check.",
      },
    },
  },

  fr: {
    hero: {
      title: "Violations DRC",
      lead: "Collectez tout le deck en une seule liste de marqueurs : appuyez sur Collect, lisez la table des marqueurs ligne par ligne et surveillez le badge de compte. Neuf défis — rien ne passe au chargement, depuis un préréglage ou depuis la révélation d'étude tant que vous n'avez pas construit le run vous-même.",
    },
    starterButton: "Réinitialiser l'espace de travail",
    idlePrompt:
      "Choisissez un défi et cliquez sur <strong>Start</strong>. Construisez ensuite le run vous-même : chargez un exemple, modifiez des formes, puis appuyez sur <strong>Collect</strong> — et enfin sur <strong>Check</strong>. Au chargement, au Start, depuis un préréglage ou depuis la révélation d'étude, aucun défi ne passe.",
    starterNote:
      "<p><strong>Votre mission :</strong> exécuter le pipeline de collecte sur le petit layout DRC — puce {chipW}×{chipH}, {nShapes} formes sur {nLayers} couches, un deck de {nRules} règles. Les labs 02–05 ont construit le deck et les vérificateurs par type ; ce lab ne fait que collecter leurs enregistrements dans une seule liste de marqueurs, chacun portant son rule id. Sélectionnez une forme, déplacez-la ou redimensionnez-la, ou chargez un exemple, puis appuyez sur <strong>Collect</strong> : la table des marqueurs se remplit ligne par ligne et le badge de compte montre la longueur de la liste. Les défis vérifient <em>votre</em> run — les préréglages et la révélation d'étude ne comptent jamais, et une modification après un run l'annule.</p>",
    chrome: {
      challenges: "Défis",
      pickOne: "Choisissez",
      board: "Plateau du layout",
      runMetrics: "Run / mesures",
      markerList: "Liste de marqueurs",
      actions: "Actions",
      widgets: "Explorer le pipeline",
    },
    status: {
      idle: "Inactif — choisissez un défi et appuyez sur Start",
      armed: "Défi armé — construisez le run, puis Check",
      pass: "PASS",
      fail: "Pas encore — réessayez ou affichez l'indice",
      needStart: "Appuyez d'abord sur Start",
      cleared: "{n} / {total} réussis",
    },
    buttons: {
      collect: "Collect",
      reset: "Réinitialiser l'espace de travail",
      reveal: "Révéler la liste de référence (étude)",
      start: "Start",
      restart: "Recommencer",
      check: "Check",
      hint: "Afficher l'indice",
      hideHint: "Masquer l'indice",
      next: "Défi suivant",
      selectShape: "Sélectionner une forme",
      moveLabel: "Déplacer",
      move: { left: "←", right: "→", up: "↑", down: "↓" },
      resizeLabel: "Redimensionner",
      resize: { wider: "Plus large", narrower: "Plus étroit", taller: "Plus haut", shorter: "Plus bas" },
      examplesLabel: "Charger un exemple",
      examples: {
        canonical: "Petite puce (canonique)",
        ex_collect_order: "Exemple ordre de collecte",
        ex_boolean_excluded: "Exemple booléen exclu",
        ex_equal_limit: "Exemple limite égale",
        ex_touching: "Exemple contact",
        ex_enclosure_detail: "Exemple détail d'encadrement",
      },
    },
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
      tip: "astuce : cliquez une forme pour la sélectionner · les flèches la déplacent · Plus large/Plus étroit/Plus haut/Plus bas la redimensionnent · Collect exécute tout le deck",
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
      "collect-run": {
        title: "Lancer la collecte",
        prompt:
          "Appuyez sur <strong>Collect</strong> sur la petite puce, puis sur Check. Le run doit être le vôtre : au chargement, au Start et après une Réinitialisation, la liste est vide et rien ne passe.",
        hint: "Le bouton Collect se trouve dans la rangée d'actions sous la boîte de défi.",
      },
      "marker-order": {
        title: "Width d'abord, puis space, puis enclosure",
        prompt:
          "Appuyez sur Collect, puis lisez la colonne rule_id de haut en bas : elle doit lire W.M1, S.M1, E.VIA_M2 — les enregistrements width d'abord, puis space, puis enclosure.",
        hint: "L'ordre est fixé par le type de règle, pas par l'ordre des règles dans le deck.",
      },
      "marker-schemas": {
        title: "Une liste, des kinds d'enregistrements différents",
        prompt:
          "Appuyez sur Collect et inspectez les trois lignes : les lignes width et space portent value, limit et layer ; la ligne enclosure porte inner, outer_layer, inner_layer et detail — et aucun champ value. La différence survit à la collecte.",
        hint: "Cliquez une ligne pour ouvrir l'inspecteur et comparer les listes de champs.",
      },
      "boolean-stays-out": {
        title: "Le compte reste trois",
        prompt:
          "La règle booléenne du deck touche aussi la forme V sur cette puce. Appuyez sur Collect : le compte doit rester 3 — les hits booléens ne sont pas des violations géométriques et n'entrent jamais dans la liste de marqueurs.",
        hint: "Regardez la colonne type : aucune ligne ne doit dire boolean.",
      },
      "deck-order-trap": {
        title: "L'ordre des types bat l'ordre du deck",
        prompt:
          "Chargez l'<strong>Exemple ordre de collecte</strong> (son deck liste la règle space en premier), puis appuyez sur Collect. La première ligne doit encore être l'enregistrement width.",
        hint: "Utilisez les boutons d'exemples dans la rangée d'actions, puis Collect.",
      },
      "boolean-excluded": {
        title: "Un layout à hit seul ne collecte rien",
        prompt:
          "Chargez l'<strong>Exemple booléen exclu</strong> — sa seule découverte est un hit booléen — puis appuyez sur Collect. La liste de marqueurs doit rester vide : compte 0.",
        hint: "Une liste vide est un résultat valide.",
      },
      "fix-width-by-hand": {
        title: "Modifier, puis re-collecter",
        prompt:
          "Sur la petite puce, sélectionnez la forme D et appuyez sur <strong>Plus large</strong> jusqu'à ce que la ligne W.M1 disparaisse, puis appuyez sur Collect : le compte descend à 2 et la liste ne garde que les lignes S.M1 et E.VIA_M2.",
        hint: "D est la forme M1 fine à droite. Deux clics Plus large suffisent. Une modification après un run l'annule — collectez à nouveau.",
      },
      "fix-two-by-hand": {
        title: "Faire descendre le compte à un",
        prompt:
          "Faites en sorte que la liste collectée ne contienne qu'une seule ligne — E.VIA_M2 sur V — à la main : élargissez D et déplacez B (un pas à droite suffit), puis appuyez sur Collect.",
        hint: "Sélectionnez D, Plus large deux fois ; sélectionnez B, flèche droite une fois ; puis Collect.",
      },
      "recollect-after-edit": {
        title: "Une modification annule le run",
        prompt:
          "Appuyez sur Collect, puis déplacez une forme quelconque : le run est annulé et la table se vide. Appuyez à nouveau sur Collect — la table doit montrer la nouvelle liste de votre layout modifié.",
        hint: "Collect, poussez une forme avec une flèche, Collect à nouveau, puis Check.",
      },
    },
  },

  zh: {
    hero: {
      title: "DRC 违规",
      lead: "把整个规则 deck 收集成一个标记列表：按下收集，逐行读标记表，并观看计数徽章。九个挑战 —— 在你自己构建运行之前，加载时、从预设或从 study reveal 都不会通过。",
    },
    starterButton: "重置工作区",
    idlePrompt:
      "选择一个挑战并点击 <strong>开始</strong>。然后自己构建运行：加载一个示例，编辑图形，并按下 <strong>收集</strong> — 然后 <strong>检查</strong>。加载时、开始时、从预设或从 study reveal，没有任何挑战通过。",
    starterNote:
      "<p><strong>你的任务：</strong>在 tiny DRC 布局上运行收集流程 — 芯片 {chipW}×{chipH}，{nShapes} 个图形在 {nLayers} 层上，一个 {nRules} 规则的 deck。Labs 02–05 构建了 deck 和单类型检查器；这个 lab 只把他们的记录收集成一个标记列表，每条都携带其规则 id。选择一个图形，移动或调整其大小，或加载一个示例，然后按下 <strong>收集</strong>：标记表逐行填充，计数徽章显示列表长度。挑战检查 <em>你</em> 的运行 — 预设和 study reveal 从不计数，运行后的编辑会取消它。</p>",
    chrome: {
      challenges: "挑战",
      pickOne: "选择一个",
      board: "布局板",
      runMetrics: "运行 / 指标",
      markerList: "标记列表",
      actions: "操作",
      widgets: "探索流程",
    },
    status: {
      idle: "空闲 — 选择一个挑战并按下开始",
      armed: "挑战已就绪 — 构建运行，然后检查",
      pass: "PASS",
      fail: "尚未 — 再试一次或显示提示",
      needStart: "先按下开始",
      cleared: "{n} / {total} 已通过",
    },
    buttons: {
      collect: "收集",
      reset: "重置工作区",
      reveal: "显示参考列表（study）",
      start: "开始",
      restart: "重新开始",
      check: "检查",
      hint: "显示提示",
      hideHint: "隐藏提示",
      next: "下一个挑战",
      selectShape: "选择图形",
      moveLabel: "移动",
      move: { left: "←", right: "→", up: "↑", down: "↓" },
      resizeLabel: "调整大小",
      resize: { wider: "更宽", narrower: "更窄", taller: "更高", shorter: "更矮" },
      examplesLabel: "加载示例",
      examples: {
        canonical: "小芯片（canonical）",
        ex_collect_order: "收集顺序示例",
        ex_boolean_excluded: "布尔排除示例",
        ex_equal_limit: "等限值示例",
        ex_touching: "接触示例",
        ex_enclosure_detail: "包含详情示例",
      },
    },
    view: {
      idle: "视图：尚无运行 — 按下收集",
      yours: "视图：你收集的运行",
      revealed: "视图：参考列表（study） — 重置工作区以清除",
      cancelled: "视图：运行被编辑取消 — 再次按下收集",
    },
    metrics: {
      instance: "布局：{name}",
      selected: "已选：{id}",
      selectedNone: "已选：无",
      touched: "你编辑的：{list}",
      touchedNone: "（尚无）",
      collected: "已收集：{n} 条记录",
      notCollected: "已收集：尚未 — 按下收集",
      tip: "提示：点击一个图形选中它 · 箭头移动它 · 更宽/更窄/更高/更矮调整大小 · 收集运行整个 deck",
    },
    metricText: "芯片 {chipW}×{chipH} · {nShapes} 个图形 · deck {nRules} 条规则",
    table: {
      colNum: "#",
      colRuleId: "rule_id",
      colType: "type",
      colShapes: "图形",
      colValue: "value",
      colDetail: "detail",
      colLimit: "limit",
      empty: "无记录 — 列表为空。",
      noRun: "按下收集以填充标记表。",
      countBadge: "计数：{n}",
      countNone: "计数：—",
      absent: "—",
      detailNull: "null",
      detailOuter: "{outer}（边距 {left}/{right}/{bottom}/{top}）",
      studyBanner: "study 视图 — 参考列表，不是你的运行",
      rowTitle: "点击一行以检查该记录",
    },
    widgets: {
      pipeline: {
        title: "收集流程，逐步进行（实时显示当前布局）",
        prev: "← 上一个",
        next: "下一个 →",
        replay: "重放",
        step0: "第 0/3 步：尚未收集任何内容",
        stepN: "第 {k}/3 步：{type} 步骤之后 — 新增 {added} 条记录，列表中共 {total} 条",
        types: { width: "width", space: "space", enclosure: "enclosure" },
        listLabel: "至今列表：",
        empty: "（空）",
        chipTitle: "点击一条记录以检查它",
      },
      inspector: {
        title: "记录检查器",
        hint: "点击记录芯片或标记表的一行以查看其字段 — 其图形在板上高亮。",
        none: "未选择记录。",
        fieldsTitle: "{rule_id}（{type}）的字段",
        absent: "—（此记录种类没有）",
        noValueNote: "包含记录没有 value 字段 — 它们改携带 inner / outer_layer / inner_layer / detail",
        detailNullNote: "detail 为 null：没有外层图形包含内层图形",
        shapesNote: "板上的图形：{list}",
      },
      tally: {
        title: "每个收集步骤发现什么（实时显示当前布局）",
        width: "WIDTH",
        space: "SPACE",
        enclosure: "ENCLOSURE",
        total: "TOTAL",
        records: "{n} 条记录",
      },
    },
    challenges: {
      "collect-run": {
        title: "运行收集",
        prompt:
          "在小芯片上按下 <strong>收集</strong>，然后检查。运行必须是你的：加载时、开始时和重置后，列表为空且没有通过。",
        hint: "收集按钮位于挑战框下方的操作行中。",
      },
      "marker-order": {
        title: "先宽度，然后间距，最后包含",
        prompt:
          "按下收集，然后自上而下读 rule_id 列：它必须读作 W.M1、S.M1、E.VIA_M2 — 先宽度记录，然后间距，最后包含。",
        hint: "顺序由规则类型固定，而不是由 deck 中规则的顺序决定。",
      },
      "marker-schemas": {
        title: "一个列表，不同的记录种类",
        prompt:
          "按下收集并检查这三行：宽度和间距行携带 value、limit 和层；包含行携带 inner、outer_layer、inner_layer 和 detail — 并且没有 value 字段。差异在收集后保留。",
        hint: "点击一行打开记录检查器并比较字段列表。",
      },
      "boolean-stays-out": {
        title: "计数保持三",
        prompt:
          "该 deck 的布尔规则也击中此芯片上的图形 V。按下收集：计数必须保持 3 — 布尔命中不是几何违规，从不加入标记列表。",
        hint: "看 type 列：任何一行都不能写 boolean。",
      },
      "deck-order-trap": {
        title: "类型顺序胜过 deck 顺序",
        prompt:
          "加载 <strong>收集顺序示例</strong>（其 deck 把间距规则列在第一），然后按下收集。第一行仍必须是宽度记录。",
        hint: "使用操作行中的示例按钮，然后收集。",
      },
      "boolean-excluded": {
        title: "只有命中的布局不收集任何内容",
        prompt:
          "加载 <strong>布尔排除示例</strong> — 其唯一发现是布尔命中 — 然后按下收集。标记列表必须保持为空：计数 0。",
        hint: "空列表是一个有效结果。",
      },
      "fix-width-by-hand": {
        title: "编辑，然后重新收集",
        prompt:
          "在小芯片上，选择图形 D 并按下 <strong>更宽</strong>直到 W.M1 行消失，然后按下收集：计数降到 2，列表只剩 S.M1 和 E.VIA_M2 行。",
        hint: "D 是右侧细的 M1 图形。两次更宽点击就够了。运行后的编辑会取消它 — 重新收集。",
      },
      "fix-two-by-hand": {
        title: "把计数降到一",
        prompt:
          "手动让收集后的列表恰好只含一行 — V 上的 E.VIA_M2：加宽 D 并移动 B（向右一步就够），然后按下收集。",
        hint: "选择 D，更宽两次；选择 B，向右箭头一次；然后收集。",
      },
      "recollect-after-edit": {
        title: "一次编辑取消运行",
        prompt:
          "按下收集，然后移动任何图形：运行被取消，表被清空。再次按下收集 — 表必须显示你编辑后布局的新列表。",
        hint: "收集，用箭头轻推一个图形，再收集，然后检查。",
      },
    },
  },
};
