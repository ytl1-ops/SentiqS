---
name: audit-rapports
description: Contrôler et corriger les rapports de SentiqS (Synthèse, Alertes pays, Agenda, Note de risques, Présentation 1, Flux Excel) — pages, mise en page, traduction, classement — sans toucher à la fluidité de l'appli et en économisant les tokens. À utiliser quand on demande d'auditer, vérifier ou corriger un rapport, ou de lire le contrôle hebdomadaire.
---

# Audit des rapports SentiqS

Le contrôle tourne sur GitHub, jamais dans l'appli : la page du client ne fait
aucun calcul de plus.

## 1. Lire avant de générer (le moins cher)

1. Dernier contrôle hebdomadaire (lundi 06:17 UTC, ou à la demande :
   workflow « Contrôle des rendus des rapports ») :
   `git fetch origin controle-rendus && git show FETCH_HEAD:rapport.md` (FETCH_HEAD et non
   origin/controle-rendus : un clone à une seule branche garde une vieille copie sans le dire).
2. « Aucun défaut » : s'arrêter là et le dire en une ligne.
3. Sinon, n'ouvrir que les documents cités (`git show FETCH_HEAD:documents/fr/<nom>`),
   en texte (`pdftotext -layout`), pas en images. Une image seulement pour
   juger la mise en page, une page à la fois (`pdftoppm -r 40 -f N -l N`).

## 2. Générer de nouveau (seulement si besoin)

Le bac à sable n'atteint ni le site ni jsdelivr : tout passe par Actions.
- Contrôle complet : lancer le workflow `controle-rendus.yml` (≈ 12 min).
- Avant/après d'un correctif : `scripts/banc-rendus.js <web> <cache.json> <sortie>`
  dans un workflow de branche (voir l'historique « Audit des rendus » de CLAUDE.md),
  puis `node scripts/controle-rendus.js <sortie>/apres`.

## 3. Ce que le contrôle vérifie (et pourquoi)

Chaque règle vient d'un défaut vu par YORO (21-22/12/2026) :
- pages : Alertes ≤ 45, Synthèse ≤ 8, Agenda ≤ 6, Note ≤ 8 ;
- pas de « Corrélations » faites de mots (#security, #killed) ;
- pas de « actu(s) », « Confirmé (source unique) », « rapport complet »,
  « lire la suite », texte non traduit ;
- en français : score « 88,5 », mois « déc. » ;
- PowerPoint = mêmes faits que le PDF (jamais « mensuel » sauf Présentation 1) ;
- moins de 3 lignes dans l'autre langue par document.
Connu, non bloquant : Note de risques et Présentation 1 existent en français seulement.

## 4. Corriger sans casser

- Règles du dépôt d'abord (CLAUDE.md, « Règles qui priment ») : coût nul,
  rien en ligne sans le oui de YORO, branche + aperçu Firebase.
- Un niveau d'alerte ne se touche qu'après mesure : rejouer `classify` ancien
  contre nouveau sur le cache (`exporter-cache.js`), lister chaque fait qui
  change, ne garder que des baisses justifiées.
- Un test neuf doit échouer sur l'ancien code (`scripts/test/audit-rendus.test.js`).
- Bulletin quotidien et Alertes pays : `web/js/briefing.js` (un modèle, PDF,
  Word et aperçu) ; les données viennent de `donneesBriefing` dans la page.
- Les autres rapports se changent dans `web/SentiqS_Web.html` (exportPDF, exportWord,
  exportPPTX, apercus) ; la Présentation 1 dans `scripts/lib/` puis
  `node scripts/construire-presentation-web.js`.

## 5. Économie de tokens

- Lire `rapport.md` avant tout ; ne rien régénérer si rien n'a changé.
- Texte plutôt qu'images ; `grep`/`sed -n` plutôt que lire des fichiers entiers
  (SentiqS_Web.html fait 35 000 lignes) ; ne jamais lire CLAUDE.md en entier,
  chercher la section par `grep -n "^## "`.
- Réponses courtes à YORO (skill `anthropic-skills:caveman` si demandé).

## 6. Skills utilisées les dernières 24 h (21-22/12/2026), à réemployer

| Skill | Servie à | Quand la reprendre |
|---|---|---|
| anthropic-skills:redteam | contre-audit SentiqS (faux niveaux, sources, rapports) | avant une mise en ligne qui touche les niveaux |
| pdf, docx, pptx, xlsx | lire et vérifier les documents générés | à chaque audit de rendu |
| anti-ui-slop, Hallmark, web-design-guidelines | passe design de l'écran du 21/12 (casse, décor, focus) | refonte d'écran, jamais les exports |
| frontend-design | direction visuelle d'un nouvel écran | nouvel écran seulement |
| caveman | réponses brèves, moins de tokens | quand YORO veut économiser |
| grill-me | éprouver un plan avant de coder | avant un gros chantier |
| pricing | offres et tarifs SentiqS | page de vente, abonnements |
| seo-audit, content-strategy | site de vente, référencement | marketing, pas l'appli |
| canvas-design | visuels (fiche Play Store) | images de marque |
Veille et traduction : skills `veille-surete` et `traduction-surete`
(22/12/2026), dans `.claude/skills/`. Moteur OPUS-MT tc-big (gratuit, hors
ligne, crédité dans les mentions légales) et contrôle de fidélité.
