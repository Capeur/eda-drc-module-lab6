# Violations DRC

**Module id:** module02-03-violation-markers
**Lab:** violation-markers
**Tracks:** A (implémentation) · B (lab dans le navigateur)

## Slide 1 — Une exécution, une liste

Le lab cinq a exécuté un type de règle à la fois. Une vraie exécution signoff exécute tout le deck en une passe. Elle rapporte chaque violation dans une seule liste. Ce lab construit cette liste.

## Slide 2 — La puce que nous utilisons

Notre puce est le petit layout du lab deux, avec ses cinq formes et son deck de huit règles. Ce lab tient compte de tout cela tel quel. Nous ajoutons seulement l'exécution de collecte par-dessus.

## Slide 3 — Trois labs, trois trouvailles

Le lab trois a exécuté les règles de width et a trouvé une violation. Le lab quatre a exécuté les règles de space et en a trouvé une. L'exécution enclosure a aussi trouvé une. Personne ne les avait encore vues côte à côte.

## Slide 4 — Trois formulaires, un rapport

Imaginez trois employés à trois bureaux. Chaque employé dépose un formulaire. Le signoff veut un rapport empilé, pas trois formulaires éparpillés sur trois bureaux.

## Slide 5 — Aucune nouvelle vérification

Ce lab n'enseigne aucune nouvelle vérification. Il exécute les vérifications que vous connaissez déjà, côte à côte, en une passe.

## Slide 6 — Pas de fusion à la main

Fusionner trois rapports à la main invite à l'erreur. Une exécution fait la fusion pour vous. C'est ce que le mot collect signifie dans ce lab.

## Slide 7 — La liste de marqueurs

Chaque violation devient un enregistrement dans ce rapport. Les enregistrements formeront ensemble la liste de marqueurs. C'est cette liste que le signoff lit à la fin.

## Slide 8 — Combien d'enregistrements ?

Chaque exécution individuelle a trouvé une violation sur cette puce. Faites une pause et devinez : combien d'enregistrements une exécution collectée rapporte-t-elle ici ?

## Slide 9 — Trois

Trois. Une exécution collectée rapporte trois enregistrements sur cette puce. Voici comment l'exécution construit cette liste, étape par étape.

## Slide 10 — Le pipeline de collecte

L'exécution de collecte a trois étapes. D'abord elle exécute les règles de width. Puis elle exécute les règles de space. Ensuite elle exécute les règles d'enclosure.

## Slide 11 — Même entrée, trois étapes

Chaque étape lit la même puce et le même deck. Seul le type de règle change d'une étape à l'autre.

## Slide 12 — Ajout, les uns après les autres

Chaque étape transmet les enregistrements qu'elle a trouvés. L'exécution les ajoute les uns après les autres. D'abord les enregistrements width, puis space, puis enclosure. La liste grandit à chaque étape terminée.

## Slide 13 — Retour aux employés

Retournons aux employés. L'exécution empile d'abord les formulaires width, puis les formulaires space, puis les formulaires enclosure.

## Slide 14 — Fixé par type de règle

Cet ordre est fixé par le type de règle. L'ordre des règles dans le deck ne le décide pas.

## Slide 15 — Le piège de l'ordre du deck

Un fichier d'exemple liste la règle space en premier dans son deck. Sa liste collectée commence quand même par l'enregistrement width. L'ordre des types bat l'ordre du deck à chaque fois.

## Slide 16 — Rien n'est fusionné, rien n'est trié

Rien n'est fusionné ni retrié en chemin. Aucun enregistrement n'est supprimé et aucun n'est dupliqué. L'ordre de la liste fait partie de la réponse.

## Slide 17 — Un rapport prévisible

Un ordre fixe rend le rapport prévisible. Tout outil qui lit la liste sait exactement où se trouve chaque type.

## Slide 18 — Un enregistrement par violation

Chaque étape ajoute un enregistrement par violation trouvée. Une étape qui ne trouve rien n'ajoute simplement rien à la liste. Des étapes vides sont normales et sans danger.

## Slide 19 — Quelle règle s'est déclenchée ?

Les trois enregistrements viennent de trois règles différentes. Faites une pause et devinez : quel champ nomme la règle qui a produit chaque enregistrement ?

## Slide 20 — L'identifiant de règle

L'identifiant de règle. Chaque enregistrement porte l'identifiant de la règle du deck qui l'a produit. Ce petit champ relie toute la liste.

## Slide 21 — Copié depuis le deck

L'identifiant est copié directement depuis la règle du deck. L'enregistrement width sur la forme D porte W.M1, l'identifiant de sa règle.

## Slide 22 — Une étiquette de bagage

Imaginez une étiquette de bagage sur un sac. L'étiquette nomme le vol. L'identifiant de règle nomme la règle derrière l'enregistrement. Vous lisez l'étiquette pour savoir où va le sac.

## Slide 23 — Exactement un par enregistrement

Chaque enregistrement porte exactement un identifiant. Un enregistrement arrivé sans identifiant serait incomplet. Un enregistrement, une règle, un identifiant.

## Slide 24 — Les identifiants correspondent au deck

Chaque identifiant correspond à une règle qui existe dans le deck. Aucun identifiant inventé n'apparaît jamais dans la liste.

## Slide 25 — Indexé par identifiant de règle

La liste est indexée par identifiant de règle. Vous pouvez remonter de n'importe quel enregistrement à la règle du deck qui s'est déclenchée.

## Slide 26 — Le tableau des marqueurs

Dans le lab du navigateur, le tableau des marqueurs affiche une colonne d'identifiant de règle. Chaque ligne de ce tableau est un enregistrement. Le badge de comptage à côté affiche la longueur de la liste.

## Slide 27 — Même type, identifiants différents

Deux enregistrements peuvent partager un type et porter quand même des identifiants différents. C'est l'identifiant, pas le type, qui nomme la règle exacte.

## Slide 28 — Les mêmes champs ?

Les enregistrements width portent une value et une couche. Faites une pause et devinez : l'enregistrement enclosure porte-t-il les mêmes champs ?

## Slide 29 — Non, des champs différents

Non. L'enregistrement enclosure porte un ensemble de champs différent. La liste collectée mélange différents types d'enregistrements, et c'est autorisé.

## Slide 30 — Enregistrements width et space

Les enregistrements width et space portent une value, une limit et une couche. Ces champs sont sur chacun de leurs enregistrements. La value dit ce qui a été mesuré.

## Slide 31 — L'enregistrement enclosure

L'enregistrement enclosure porte au lieu de cela une forme inner, deux noms de couche et un champ detail. Il n'a aucun champ value du tout.

## Slide 32 — La différence survit

Cette différence survit à la collecte. La collecte ne réécrit pas les enregistrements dans un même moule.

## Slide 33 — Des champs différents, une clé

Des champs différents, une clé commune. L'identifiant de règle est le champ que porte chaque enregistrement de la liste. C'est cette clé qui rend la liste mélangée lisible.

## Slide 34 — Le golden de comptage

Sur notre puce, la liste collectée contient exactement trois enregistrements. Ce comptage est le nombre auquel nous nous référons. Un comptage différent signifie que quelque chose a mal tourné dans l'exécution.

## Slide 35 — Enregistrement un

Le premier enregistrement est W.M1 sur la forme D. Sa value est un, pour une limit de trois. Il est en premier dans la liste.

## Slide 36 — Enregistrement deux

Le deuxième enregistrement est S.M1 sur les formes A et B. Sa value est un, pour une limit de deux. Il est deuxième.

## Slide 37 — Enregistrement trois

Le troisième enregistrement est E.VIA_M2 sur la forme V. Son champ detail est null. Il est troisième et dernier.

## Slide 38 — Chaque enregistrement a un identifiant

Les trois enregistrements portent un identifiant de règle non vide. Chacun de ces identifiants existe dans le deck.

## Slide 39 — Quatre ?

Le deck contient aussi une règle booléenne, et cette règle touche aussi la forme V. Faites une pause et devinez : le comptage devient-il quatre ?

## Slide 40 — Non, trois

Non. Le comptage reste à trois. Les déclenchements booléens ne sont pas des violations de géométrie, donc ils ne rejoignent jamais la liste.

## Slide 41 — Laissés de côté exprès

Ils n'entrent jamais du tout dans la liste de marqueurs. L'étape de collecte les laisse de côté exprès.

## Slide 42 — La règle booléenne

La règle booléenne du deck est B.VIA_M1_not_M2. Elle touche la forme V, pourtant elle n'apparaît nulle part dans la liste collectée.

## Slide 43 — Un simple déclenchement ?

Un layout d'exemple n'a qu'un déclenchement booléen et aucune violation de géométrie du tout. Faites une pause et devinez : quel comptage sa liste collectée rapporte-t-elle ?

## Slide 44 — Zéro

Zéro. Le fichier d'exemple le prouve. La règle booléenne se déclenche, et la liste collectée reste vide. Une liste vide est un résultat valide.

## Slide 45 — Un comptage de quatre est faux

Une liste qui inclut le déclenchement booléen rapporterait quatre. Le vérificateur détecte cette erreur pour vous.

## Slide 46 — À vous

Dans le lab du navigateur, appuyez sur collect et lisez le tableau des marqueurs ligne par ligne. En Python, lancez le vérificateur sur la petite instance. Il affiche les mêmes trois enregistrements. Puis ouvrez les fichiers d'exemple et regardez le comptage changer.

## Slide 47 — À retenir

Retenez : une exécution collecte les enregistrements width, puis space, puis enclosure. Chaque enregistrement porte son identifiant de règle. Le comptage sur notre puce est de trois. Les déclenchements booléens restent hors de la liste.

## Slide 48 — Quelles règles franchissent les couches ?

Notre liste mélange des règles mono-couche et des règles inter-couches. Quelles règles du deck franchissent réellement les couches ? Le lab sept classe le deck.
