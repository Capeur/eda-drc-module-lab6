# Exemples — Lab 06 : violations DRC (violation markers)

**Objectif.** Un run signoff DRC exécute le **deck de règles entier** et rapporte chaque violation dans une
**liste de marqueurs unique**, chaque enregistrement portant le `rule_id` de la règle du deck qui l'a produit.
Le Lab 05 a exécuté un type de règle à la fois ; ce lab les collecte. La sémantique par type est la vôtre
des Labs 03–05 — width `thin = min(w,h) < limit` (Lab 03), space `gap < limit` sur les bords en face
(Lab 04), marges d'enclosure `>= limit` à l'intérieur d'un outer contenant (Lab 05) — rappelées ici en
une ligne chacune, jamais ré-enseignées. Ce qui est nouveau, c'est l'**orchestration** : l'ordre de collecte fixe,
la liste unifiée indexée par `rule_id`, le golden de comptage et le piège de l'exclusion des booléens.

Sur l'instance canonique (`examples/tiny_drc.json`, chargée depuis le Lab 02), la liste collectée est
exactement de **3 enregistrements**, dans l'ordre : **W.M1** sur D (thin 1 < 3), **S.M1** sur [A,B] (gap 1 < 2),
**E.VIA_M2** sur V (detail null — aucune forme M2 ne contient V). La règle booléenne du deck touche aussi V,
mais les déclenchements booléens ne sont **pas** des violations de géométrie et ne sont jamais collectés — le compte reste 3,
pas 4.

Tout ce qui suit est produit par le vérificateur ; lancez-le vous-même :

```bash
python3 examples/violation_markers_check.py --show        # every table, with full detail
python3 examples/violation_markers_check.py --vs-node     # + 0-DELTA parity vs the JS core
```

## API (ce qu'il faut implémenter)

```python
def collect_violations(data) -> {"violations": [...], "count": int}:
    """The whole deck -> ONE list: width ++ space ++ enclosure, in that order."""

# optional (Labs 03-05 functions; checked when present, SKIP otherwise):
def check_width(data) -> {"violations": [...], "count": int}
def check_spacing(data) -> {"violations": [...], "count": int}
def check_enclosure(data) -> {"violations": [...], "count": int}
def check_boolean(data) -> {"hits": [...], "count": int}
```

`data` est le dict d'instance `{"chip", "layers", "shapes", "deck"}` : les formes sont
`{"id", "layer", "x0", "y0", "x1", "y1"}` avec des coordonnées **entières** (le vérificateur rejette
l'entrée non entière — la politique float qui garde les jumeaux Python et JS à valeur égale), et les règles du deck
portent `"id"`, `"type"` et leurs clés spécifiques au type. Vérifiez votre fichier avec
`python3 examples/violation_markers_check.py --impl my_impl.py` ; les fonctions manquantes rapportent `SKIP`.

## Les règles exactes

1. **Concaténation ordonnée, pas une union d'ensembles.** `collect_violations(data)` = violations width
   `++` violations space `++` violations enclosure, **dans cet ordre fixe** (width d'abord, puis
   space, puis enclosure — les deux jumeaux). Aucun dedup, aucun re-tri : l'ordre de la liste fait partie du
   golden. L'ordre du deck ne **décide pas** de l'ordre de la liste (voir `ex_collect_order.json`).
2. **Chaque enregistrement porte `rule_id`** — l'id de la règle du deck qui l'a produit (`W.M1`,
   `S.M1`, `E.VIA_M2`, …). La liste collectée est **hétérogène, indexée par `rule_id`** :
   les enregistrements width/space ont `{rule_id, type, layer, shapes, value, limit}` ; les enregistrements enclosure
   ont `{rule_id, type, shapes, inner, outer_layer, inner_layer, limit, detail}` à la place —
   pas de clés `value`/`layer`. La différence de schéma **survit** à la collecte.
3. **Sous-ordre width** (Lab 03, une ligne) : par règle width dans l'**ordre du deck**, par forme sur la
   couche de la règle dans l'**ordre d'entrée** ; violation quand `thin = min(w, h) < limit` (strict —
   l'égalité passe).
4. **Sous-ordre space** (Lab 04, une ligne) : par règle space dans l'ordre du deck, paires de même couche dans
   **l'ordre d'entrée** (`i<j`) ; les projections y doivent se chevaucher **strictement** (le y-touching n'est pas
   une paire) ; violation quand `gap < limit` (strict — l'égalité passe ; x-touching ou x-overlapping
   donne gap 0, qui **violerait** quand limit > 0) ; formes marqueurs ordonnées **[left, right] par x0**
   (x0 égaux : la première forme d'entrée est "left").
5. **Sous-ordre enclosure** (Lab 05, une ligne) : par règle enclosure dans l'ordre du deck, par forme inner
   dans l'ordre d'entrée ; l'inner **passe** quand UN outer contenant a ses quatre marges
   `>= limit` (l'égalité passe) ; sinon **un** violation par inner avec `detail` = le
   **premier** outer contenant (ordre d'entrée) dont les marges échouent — **null** quand aucun outer
   ne contient l'inner du tout.
6. **Exclusion des booléens (le piège de ce lab).** Les déclenchements booléens (les règles `and_not` du deck —
   le Lab 08 possède ce type de règle) ne sont **pas** des violations de géométrie et ne sont **jamais** collectés.
   Sur tiny_drc la règle booléenne touche V, pourtant `violation_count` reste **3**, pas 4.
7. **Golden de comptage.** Sur tiny_drc la liste est exactement les 3 enregistrements ci-dessus, chacun avec un
   `rule_id` non vide qui existe dans le deck.
8. **Coordonnées entières.** L'entrée non entière est rejetée d'emblée (règle 8 du vérificateur).

## Pseudocode

```text
collect_violations(data):
    width_v   = check_width(data)      # Lab 03 semantics, deck order x input order
    space_v   = check_spacing(data)    # Lab 04 semantics, pairs in input order (i<j)
    encl_v    = check_enclosure(data)  # Lab 05 semantics, one record per failing inner
    return width_v ++ space_v ++ encl_v      # ORDERED concatenation — not a union,
                                             # not deck order; boolean hits excluded
```

## Tables golden (collées depuis `python3 examples/violation_markers_check.py --show`)

Puce canonique (`tiny_drc.json`) : A M1 (2,2)-(10,6) · B M1 (11,2)-(15,5) · D M1 (18,2)-(19,8) ·
C M2 (4,8)-(14,12) · V VIA (5,3)-(7,5) ; deck : W.M1/W.M2/W.VIA (width 3/3/2), S.M1/S.M2
(space 2/2), E.VIA_M1/E.VIA_M2 (enclosure 1/1), B.VIA_M1_not_M2 (boolean and_not).

La liste collectée sur tiny_drc (checker `collect/canonical`) :

| # | rule_id | type | shapes | value / detail | limit |
|---|---|---|---|---|---|
| 1 | `W.M1` | width | [D] | value 1 (thin = min(1,6)) | 3 |
| 2 | `S.M1` | space | [A, B] (left d'abord par x0) | value 1 (gap) | 2 |
| 3 | `E.VIA_M2` | enclosure | [V] | detail **null** (aucune forme M2 ne contient V) | 1 |

`E.VIA_M1` passe : V est inside M1 A avec des marges gauche 3 / droite 3 / bas 1 / haut 1, toutes
`>= 1` (checker `func/canonical_enclosure`). La règle booléenne touche V (1 déclenchement, checker
`func/canonical_boolean`) mais n'apparaît **nulle part** dans la liste ci-dessus.

Trace par mesure (de `--json` → `measurements`, chaque mesure revérifiée par le lesson engine) :

| Mesure | Value | Limit | Verdict |
|---|---|---|---|
| width A | 4 | 3 | réussi |
| width B | 3 | 3 | réussi (égalité) |
| width D | 1 | 3 | **violation** |
| width C (M2) | 4 | 3 | réussi |
| width V (VIA) | 2 | 2 | réussi (égalité) |
| space A–B | 1 | 2 | **violation** |
| space A–D | 8 | 2 | réussi |
| space B–D | 3 | 2 | réussi |

Tous les tableaux golden (16 tables collect + 6 tables func par type + 8 recomputations quiz —
**50 PASS, 0 FAIL** ; avec `--vs-node` : **73 PASS, 0 FAIL, 0 DELTA** sur 16 sondes collect +
4 sondes par type + 3 gardes de copie en dur) :

| Table | Attendu | Pourquoi |
|---|---|---|
| `collect/canonical` | les 3 enregistrements ci-dessus, dans cet ordre | le golden de comptage ; déclenchement booléen exclu |
| `collect/canonical_reversed` | les mêmes 3 enregistrements | une entrée inversée ne change rien ici (règles par forme ; l'unique paire est encore [A,B] par x0) |
| `collect/p1_collect_order` | [W.M1 sur Q, S.M1 sur [P,Q], E.VIA_M2 sur R] | le deck liste la règle **space** en premier — l'ordre de collecte est par **type**, et le déclenchement booléen sur R est exclu |
| `collect/p2_boolean_excluded` | `[]` (compte 0) | déclenchement booléen présent, zéro violation de géométrie — collect rapporte 0, pas 1 |
| `collect/p3_equal_limit` | `[]` | thin 3 == 3, gap 2 == 2, marges 1 == 1 : l'égalité passe sur les trois types |
| `collect/p4_touching` | 1 enregistrement : S.M1 sur [T1,T2], value **0** | le x-touching donne gap 0 < 2 et **violerait** ; le y-touching ne forme aucune paire |
| `collect/p5_enclosure_detail` | 2 enregistrements : V2 (detail = Oa, marges 1/4/1/4), V3 (detail null) | V1 passe via le second outer (any-pass-wins) ; le detail de V2 est le **premier** outer en échec ; V3 n'a aucun outer contenant |
| `collect/p6_pair_order` | [S.M1 [A,B] v1, S.M1 [B,C] v1] | les paires se forment dans l'ordre d'entrée (i<j) |
| `collect/p6_pair_order_reversed` | [S.M1 [B,C] v1, S.M1 [A,B] v1] | une entrée inversée inverse l'ordre des paires — l'ordre fait partie du golden |
| `collect/p7_equal_x0_tie` | [S.M1 [T1,T2] v0] | x0 égaux → la **première forme d'entrée** est "left" (<=) |
| `collect/p7_equal_x0_tie_reversed` | [S.M1 [T2,T1] v0] | une entrée inversée inverse le tie — fige la règle <= |
| `collect/ex_*` (5 fichiers) | voir le tableau ci-dessous | chaque fichier inverse exactement une idée |

Fichiers d'exemple supplémentaires (chacun inverse exactement une idée ; tous dans `examples/`) :

| Fichier | Idée | Résultat du checker |
|---|---|---|
| `ex_boolean_excluded.json` | déclenchement booléen présent, zéro violation de géométrie | compte **0**, pas 1 (A passe width thin 8 ≥ 3 ; aucune paire M1 ; V inside A marges 2/4/2/4 ≥ 1 ; le booléen touche V) |
| `ex_collect_order.json` | le deck liste S.M1 **en premier** | la liste est encore [width Q, space [P,Q], enclosure R] — l'ordre des types bat l'ordre du deck ; déclenchement booléen sur R exclu |
| `ex_equal_limit.json` | les trois types exactement à la limit (variante M2/VIA) | compte **0** (thin 3 == 3, gap 2 == 2, marges 1 == 1) |
| `ex_enclosure_detail.json` | any-pass-wins + detail du premier en échec + null | 2 enregistrements : V2 (detail Oa, marges 0/5/0/5), V3 (detail null) ; V1 passe via Ob |
| `ex_touching.json` | x-touching vs y-touching | 1 enregistrement : S.M1 sur [T1,T2] value **0** ; T1–T3 y-touching ne forme aucune paire |

## Les données de la scène pattern (`--json`)

`python3 examples/violation_markers_check.py --json` émet **exactement** la forme des données de la
pattern-scene de lesson-animator (storyboard.md "Pattern scene") : `chip`, `layers`, `colors`,
`shapes`, `rules`, `markers`, `measurements`. Les maps `rules` sont **dérivées du deck** :
`min_width {M1:3, M2:3, VIA:2}`, `min_space {M1:2, M2:2}`, `min_enclosure {VIA_in_M1:1,
VIA_in_M2:1}` (identiques à `pattern-matching-core.js` RULES ; les règles booléennes n'ont pas de
représentation scène). `markers` liste les enregistrements **width + space** collectés dans l'ordre de collecte,
mappés au schéma scène `{type, layer, shapes, value, limit}` — **pas de `rule_id`** (le schéma marqueur scène n'en a pas)
et **pas de marqueur enclosure** (la scène n'a pas d'overlay enclosure ; le moteur rejette tout marqueur de fichier non
width/space-impliqué par les formes+rules, dans les deux sens).
Vérifié de bout en bout : une leçon proof construite avec `--data <ce --json>` passe
`check_lesson.py` avec **0 erreur, 0 avertissement** — « 12 marqueur(s)/mesure(s) recomputés par
le moteur, tous égaux », claims 3/3. Conséquence pour les storyboards : le nombre de marqueurs vérifiable par le
moteur sur tiny_drc est **2** (`{"markers": 2}` passe ; `{"markers": 3}` échoue — mesuré) ; la
troisième violation collectée (E.VIA_M2 sur V) et chaque `rule_id` voyagent dans le **texte d'overlay et le
tableau de marqueurs du lab UI**, jamais dans les objets marqueur de scène.

## Essayez ceux-ci

```bash
# full self-check with every table in detail
python3 examples/violation_markers_check.py --show

# check your own implementation (SKIP = function not written yet)
python3 examples/violation_markers_check.py --impl my_impl.py

# 0-DELTA parity with the browser lab's JavaScript core (node required)
python3 examples/violation_markers_check.py --vs-node

# the lesson-animator pattern-scene data file (Stage 5b --data input)
python3 examples/violation_markers_check.py --json > /tmp/drc-data.json
python3 examples/violation_markers_check.py --json --data examples/ex_collect_order.json

# proof the tables bite: each wrong/ file must FAIL (exit code 1)
python3 examples/violation_markers_check.py --impl examples/wrong/wrong_includes_boolean.py
python3 examples/violation_markers_check.py --impl examples/wrong/wrong_constant_answer.py
```

La galerie `examples/wrong/` — chaque fichier casse exactement une règle et le checker la détecte
(FAIL comptés en lançant `--impl` sur chaque fichier ; chaque fichier sort avec le code 1) :

| Fichier wrong | Défaut | Détecté par (mesuré) |
|---|---|---|
| `wrong_includes_boolean.py` | déclenchements booléens ajoutés à la liste collectée | 10 FAIL : `collect/canonical`, `canonical_reversed`, `p1`, `p2`, `ex_boolean_excluded`, `ex_collect_order` + quiz q1, q2, q4, q6 (compte canonique 4 au lieu de 3) |
| `wrong_deck_order.py` | itération dans l'ordre du deck au lieu de la concatenation par type | 3 FAIL : `collect/p1_collect_order`, `collect/ex_collect_order`, quiz q7 — **passe `collect/canonical` parce que le deck canonique liste les règles width en premier ; c'est le piège** |
| `wrong_constant_answer.py` | golden canonique mémorisé, entrées ignorées | 15 FAIL : toutes les 14 tables collect non canoniques + quiz q6 — **passe `collect/canonical` par construction ; c'est le piège** |
| `wrong_missing_rule_id.py` | les enregistrements n'ont pas de `rule_id` | 20 FAIL : les 12 tables collect avec enregistrements + les 6 tables func + quiz q3, q8 |
| `wrong_mutates_input.py` | trie les shapes de l'appelant et réécrit le deck en place | 8 FAIL : le contrôle d'intégrité d'entrée sur chaque table dont l'entrée est réellement modifiée — un contrôle qui change l'état n'est pas un contrôle |
| `wrong_equal_fails.py` | `<=` pour width/space, `>` pour les marges enclosure (l'égalité échoue) | 9 FAIL : `collect/canonical`, `canonical_reversed`, `p3_equal_limit`, `ex_equal_limit`, `func/canonical_width`, `func/canonical_enclosure` + quiz q1, q2, q5 |

## Prompts de départ (demandez *pourquoi*)

- Expliquez en une phrase pourquoi la liste collectée sur tiny_drc a 3 enregistrements alors que le deck
  a 8 règles et que la règle booléenne touche aussi V.
- Pourquoi l'ordre de collecte width → space → enclosure et pas l'ordre du deck ? Que casserait-il
  sur `ex_collect_order.json` si vous itériez le deck tel quel ?
- Pourquoi `ex_boolean_excluded.json` rapporte 0 violation alors que sa règle booléenne se déclenche ?
- Sur `ex_enclosure_detail.json`, pourquoi V1 ne produit aucun enregistrement alors que l'outer Oa l'échoue —
  et pourquoi le `detail` de V2 nomme Oa et pas Ob ?
- Pourquoi le x-touching (gap 0) viole-t-il tandis que le y-touching ne forme aucune paire du tout ?
- Que changerait sur tiny_drc si width utilisait `<=` au lieu de `<` ? Quelles formes basculeraient ?

## Lab suivant

La liste collectée mélange des règles mono-couche (`W.M1`, `S.M1`) et des règles inter-couches
(`E.VIA_M2`). Quelles règles du deck franchissent réellement les couches ? **Le Lab 07 classe le
deck.**
