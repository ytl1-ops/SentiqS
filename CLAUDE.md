# SentiqS — repères pour travailler sur ce dépôt

Veille de sûreté sur les 54 pays d'Afrique. Le produit sert des professionnels
de la sûreté : un niveau d'alerte faux leur coûte cher dans les deux sens, une
alerte manquée comme une alerte de trop.

Ce fichier dit **où vit quoi**, **comment vérifier une modification**, et
**quels pièges ont déjà coûté du temps**. L'état d'avancement, lui, est dans
`PASSATION.md` — il se périme, celui-ci non.

**Avant d'agir : lire `JOURNAL.md` sur `main`** (demandes en cours, ce qui est en
ligne, ce qui attend le oui de YORO), et le mettre à jour avant de répondre.
Il évite à YORO de répéter d'une conversation à l'autre (28/12/2026).

---

## Règles qui priment, en une page

À lire en premier, en particulier par Claude appelé depuis GitHub
(« @claude », `.github/workflows/claude.yml`) :

- **Répondre et écrire en français** : commits, commentaires, PR, interface.
- **Coût nul.** Le projet tourne sur des offres gratuites (GitHub Actions,
  Pages, Firebase Spark, sources ouvertes). Ne rien ajouter qui crée une
  dépense (API payante, licence comme ACLED, service à clé) sans accord écrit
  du propriétaire.
- **Cotation des faits : Confirmé / Probable / Non confirmé** (`cotationArticle`,
  noyau). Confirmé = recoupé par une seconde source, rien de plus.
- **L'indice de confiance s'affiche à l'écran, jamais dans un document**
  (exports, bulletins, rapport mensuel, bulletins programmés) ; un test l'exige.
- **Les rapports se génèrent à la demande** : ne jamais modifier leur mise en
  page ou leur contenu sans demande explicite, et prouver avant/après que les
  exports sont identiques (méthode : « Chantier visuel du 13/11/2026 »).
- **Le niveau d'alerte ne se touche pas à l'intuition** : mesurer avec
  `scripts/tableau-niveaux.js` ou `banc-tri.js` avant de proposer.
- **Jamais de fusion, de secret, de Supabase/Firebase en production ni de
  paiement sans demande explicite du propriétaire** : appelé depuis GitHub,
  on propose une PR et le propriétaire décide.

### Allègement du 22/12/2026 (choix de YORO, `scripts/test/allegement.test.js`)

- **4 onglets** : Situation (vue d'ensemble + niveaux d'alerte), Flux (fil +
  recherche), Agenda, Rapports (documents). Géopolitique et Synthèse du jour
  sont sorties de la navigation (25/12/2026, revue des modules).
  Les vues fusionnées s'ouvrent par les sous-onglets (`GROUPE_VUE`,
  `SOUS_ONGLETS`). Ne pas remettre un module en onglet sans demande.
- **3 documents + 2 tableaux** : Bulletin quotidien (message, PDF, Word),
  Note de risques (PDF, Word, message), Rapport mensuel = Présentation 1
  (PowerPoint, PDF) ; Flux et Agenda en Excel. Pas d'image, de CSV ni de
  PowerPoint pour les documents du jour.
- **Un contenu, plusieurs mises en page.** Un document se construit UNE fois
  (`syntheseRedigee`, `niveauxBulletin`, `SentiqNoteRisques.construire`) puis
  chaque format le met en page. Ne jamais recalculer une sélection, une
  traduction ou un dédoublonnage dans un seul format : c'est ce qui faisait
  revenir les mêmes erreurs (corrigé dans le PDF, resté faux dans le Word).
- **Tests avant publication** : `gh-pages-deploy.yml` lance `npm test` à
  chaque push ; un test rouge bloque la mise en ligne du code.

### Rapports illustrés et partage unique (27/12/2026, `scripts/test/briefing.test.js`)

- Chaque rapport a son rôle (YORO, 27/12 : « les 2 sont similaires ») :
  Bulletin = ce qui s'est passé et ce qui arrive (ni niveaux ni consignes) ;
  Alertes pays = où est le risque, pourquoi, quoi faire (carte, classement,
  fiches rouge et marron, consignes ; pas l'actu du jour) ; Note de risques =
  un pays en détail ; Présentation 1 (mensuel) = synthèse d'une page puis
  détail. Modèle des deux premiers : `web/js/briefing.js` (PDF, Word, aperçu).
- Hors-sujet écarté (`pertinent`, `rendezVous`, doublons) : sport, culture,
  déclarations sans incident. Aucune ligne de confiance dans les documents.
- Fond blanc (demande du 19/12).
- D'après « Les Dépêches » (YORO, 27/12) : importance par fait (règle fixe,
  dite dans « Comment lire »), [RUMEUR]/[OPINION]/[DÉMENTI], un bouton par
  média vers SON article, compte par rubrique. Pas de citations coupées.
- Chaque partage demande expéditeur, format et signature (`champsPartage`,
  `lancerPartage`) ; format impossible = grisé avec la raison. Seule
  exception : « Je suis en sécurité », qui part d'un geste (urgence).
- Tout partage passe par `ouvrirMenuPartage` / `canauxPartage` : mêmes
  destinations, même ordre. Ne pas recréer un menu à part.
- Noms de fichier : `nomFichierPartage` → `SentiqS_<Document>_<Périmètre>_<date>`.

---

### Mots clés, chiffres clés et analyse (27/12/2026, `web/js/chiffres-cles.js`)
YORO : « rendus pas suffisamment étayés ». Tout rapport passe par `SentiqChiffres.analyser` :
rien de saisi à la main, chaque chiffre a sa base, chaque constat ses faits datés, les
bilans cumulés (en un an, au trimestre, épidémies) sont exclus, les manques sont écrits.
Test : `scripts/test/chiffres-cles.test.js`.

## Ce qui est réellement servi

| Ce que voit l'utilisateur | Fichier | Servi par |
|---|---|---|
| Le produit | `web/SentiqS_Web.html` (20 878 lignes, 1,46 Mo) | GitHub Pages, depuis `web/` |
| Le noyau logique | `web/js/noyau.js` | `<script src="js/noyau.js">`, ligne 45 |
| La page de garde (animation d'ouverture) | `web/js/intro.js` | `<script src="js/intro.js">` dans `SentiqS_Web.html` ET `index.html` |

**Il n'y a pas d'étape de build pour `web/`.** Le HTML est du monolithe vanilla :
ce qui est commité est, à l'octet près, ce qui est servi. Le déploiement Pages
part tout seul au push sur `main` (`.github/workflows/gh-pages-deploy.yml`).

Les autres répertoires ne sont **pas** ce que voit le visiteur de
`sentiqs.com` :

- `webapp/` — application React/Vite déployée sur Netlify (`stirring-gumption-f4bc94`)
- `app/sentinel-app/` — application mobile + `supabase/config.toml` et les
  fonctions Edge (la CLI Supabase se lance depuis là)
- `backend/`, `data/` — antérieurs, non servis

Avant de modifier un fichier « parce qu'il a l'air d'être la page », vérifier
qu'il est bien celui que Pages sert. Plusieurs heures ont déjà été perdues à
corriger un fichier que personne ne charge.

---

## Vérifier une modification

```bash
npm test          # node --test scripts/test/*.test.js — 176 tests
npm run fumee     # charge la page de production dans Chromium
```

Le socle de test est `scripts/test/_bac.js`. Il existe parce que la logique
métier est encore majoritairement **inline dans le HTML** :

- `noyau` est chargé par `require` — c'est un vrai module (double export
  navigateur / CommonJS)
- le reste (`classify`, l'attribution pays, le score de confiance, le rendu)
  est **découpé par marqueurs de texte** via `tranche(debut, fin)`, puis évalué
  dans un contexte `vm`

Conséquence : les tests exercent le code de production, pas une copie. C'est le
but. Mais `tranche()` échoue bruyamment si un marqueur disparaît — c'est voulu,
un test muet vaut moins que pas de test.

**Piège récurrent avec `tranche()` :** les bornes ont été fausses deux fois, et
le test passait quand même en n'examinant rien. Après avoir écrit une tranche,
imprimer ce qu'elle contient réellement et vérifier que le code visé est dedans.

**Deuxième piège, plus vicieux :** deux tests écrits ici passaient sur la
version cassée qu'ils prétendaient couvrir (l'un vérifiait la *présence* d'un
critère de tri, pas sa *position* ; l'autre la position d'une ancre de texte,
pas la demi-largeur du texte centré). Un test neuf doit d'abord être vu
**échouer** sur l'ancien comportement.

### Les quatorze contrôles automatiques

`.github/workflows/webapp-ci.yml`, job `collecte` : syntaxe du JS inline,
couverture des proxys, accessibilité du fichier de production, pages légales,
symétrie du dictionnaire i18n, registre des sources, ressources référencées
présentes, datation des incidents vérifiés, fiches pays adossées à des
données, aucun nouveau fichier de secrets suivi, accessibilité du DOM rendu,
les 176 tests, chargement réel de la page. Chacun a son script dans
`scripts/verifier-*.js`.

Le job `integrite` refuse toute PR où `webapp/` aurait disparu — né d'une
fusion qui a supprimé 16 889 lignes sans que personne ne le remarque.

---

## Le calcul du niveau d'alerte

Quatre apports, dans `calcAlertScore` :

1. `ALERTE_EVENTS` — **172 incidents figés**, datés, saisis à la main (ligne 15774)
2. `FACTEURS_SPECIAUX` — contexte structurel non daté (ligne 15956)
3. la collecte live, plafonnée à `MAX_LIVE_EVENTS_PAR_PAYS = 5` par pays
4. l'historique, plafonné

Seuils `getNivKey` : 2 / 5 / 8 / 14 → vert, jaune, orange, marron, rouge.

**La règle qui compte** (`borneRougeVerifie`, dans `noyau.js`) : la collecte
seule ne peut pas faire passer un pays au rouge si le socle vérifié ne le place
pas déjà au moins à marron. Le rouge reste porté par du fait daté.

Avec les nombres actuels cette borne **ne se déclenche jamais** : 5,5 points de
live + historique ne franchissent pas l'écart 8 → 14. C'est une garde pour
plus tard, prouvée par un test qui simule un plafond relevé. Ne pas la retirer
en la croyant morte.

Pour mesurer l'effet réel d'un changement de barème avant de le proposer :

```bash
node scripts/tableau-niveaux.js   # produit niveaux-pays.json (gitignoré)
```

Ce script charge la vraie page dans Chromium et interroge **son**
`calcAlertScore` — il ne réimplémente rien. Une proposition de barème qui n'a
pas été passée par là est une intuition, pas une mesure. Une recommandation a
déjà été écrite ici qui aurait fait *chuter* de 16 à 5 le nombre de pays
pouvant atteindre le rouge — Somalie, Tchad, Soudan du Sud, RCA incluses.

---

## Classification des articles

`classify()` attribue un niveau et une catégorie (sécurité, humanitaire,
économie, politique) à partir de lexiques `CK_*`.

Deux choses à savoir avant d'y toucher :

- **Élargir un lexique peut lever des alertes.** `lienSecuriteFaible` regardait
  le score humanitaire : ajouter « paludisme » suffisait à faire passer
  « Paludisme : le Mali à la tête d'une révolution thérapeutique » en ÉLEVÉ.
  D'où `CK_HUM_DOMAINE`, qui n'alimente **que** la catégorie, jamais le niveau.
- **`rehydrateArticles` doit recalculer le niveau**, pas seulement le pays.
  Sans ça une correction de classification reste invisible tant que le cache
  n'a pas tourné — soit jusqu'à 12 h.

Après tout changement de lexique : mesurer sur le cache réel combien de niveaux
bougent. La bonne réponse est presque toujours zéro.

```bash
node scripts/banc-tri.js cache.json            # rejoue classify() sur un cache réel
node scripts/banc-tri.js cache.json --diff banc-avant.json
```

Le banc rejoue **la vraie `classify()`**, extraite du fichier de production,
et nomme le mot qui a fait monter chaque article. `SENTINEL_HTML_PATH` permet
de rejouer la version de `main` pour produire la référence « avant ».

**Un accident n'est pas une attaque, et un plafond le dit.** Mesure du
06/09/2026 sur le cache publié : sur vingt-cinq articles au-dessus du normal,
**cinq étaient des accidents de la route** — dont l'accident de bus du
Cap-Vert, compté trois fois — et **trois n'étaient pas des événements** : une
cérémonie du souvenir (« 12 police officers killed in line of duty to be
remembered ») et deux avis de police.

`estAccident` plafonne à **élevé**, `estBilanRoutier` à **modéré**,
`estNonEvenement` à **modéré**. Le partage entre les deux premiers a été
tranché par l'éditeur du produit, pas par le code : un autocar à vingt-cinq
morts doit rester très visible, une statistique routière non.

`AGRESSION_RE` est la garde qui donne son sens au plafond : un bus attaqué
par des hommes armés n'est pas un carambolage. **Le premier test de cette
garde passait sur la version cassée** — ses titres ne contenaient aucun mot
du motif « accident », la garde n'était jamais exercée. Un cas de garde doit
porter les deux vocabulaires à la fois.

Effet mesuré : critiques 15 → 6, élevés 10 → 14, modérés 9 → 14, et **aucun
article ne quitte le radar**.

**Le titre décide, le corps nuance.** `classify(txt, src, titre)` reçoit le
titre seul en troisième argument. Un mot du titre fait le niveau ; le corps
seul ne le fait qu'avec au moins deux familles de mots distinctes, et un mot
isolé du corps vaut modéré. Mesure du 03/09/2026 qui a imposé la règle : sur
les vingt articles au-dessus du normal, dix-sept tenaient à un mot du corps
(« violence » dans un appel à l'unité, « sécurité » dans le sommaire d'un
journal télévisé). Les formats éditoriaux (journal télévisé, chronique,
communiqué du conseil des ministres) sont exclus en tête de titre, et une
condamnation plafonne au modéré.

**Les lexiques sont bilingues.** 62 des 262 titres du cache étaient en
anglais et aucun mot anglais n'y figurait : « Troops rescue 30 kidnap
victims » restait au niveau normal. « threat » est volontairement absent : dans
la presse politique nigériane c'est une menace électorale.

**« Vérifié » veut dire recoupé.** `verified` n'est posé que par la fusion de
deux sources dans `dedupliquerArticles` ; la note de la source est portée par
`fiable`. Le 03/09/2026, 125 articles portaient le badge, 120 n'avaient qu'une
source.

**« Frappe » au sens figuré (13/11/2026).** « Outlook, Teams, Copilot :
comprendre la panne qui frappe Microsoft » (Maurice) sortait CRITIQUE sur le
seul mot « frappe » et ouvrait « À la une » sur les captures du Play Store.
`FRAPPE_FIGUREE` retire le verbe quand son sujet est une panne, une crise ou
un fléau (sécheresse, inflation, pénurie…) ; le sujet garde son poids. Mesuré
sur les 1 540 faits au-dessus du normal des cumuls mensuels d'octobre et
novembre : 38 contiennent « frapp », **aucun niveau ne change** (toutes les
frappes de drone et des FAMa restent critiques). Restent hors de ce correctif,
vus dans la même liste : « lutte avec frappe » (sport sénégalais), « la police
frappe fort ».

---

## La date de l'événement, pas seulement celle de publication

`estRecentReel` exige **deux** conditions : l'article doit être publié dans
`FENETRE_ACTUALITE_MS`, **et** l'événement qu'il décrit doit y tomber aussi.
La seconde est estimée par `extraireDateSurvenance`, à partir d'indices de
texte (« hier », « il y a trois jours », une date explicite, un jour de la
semaine).

C'est la bonne intention — un compte rendu publié aujourd'hui d'un conseil des
ministres du 7 mai n'est pas une actualité — mais elle peut **effacer un pays
entier**, et le silence ressemble alors au calme : exactement ce que
`paysMuet()` combat par ailleurs.

**Le défaut du 06/09/2026, mesuré sur les 560 sources un dimanche.** Le jour de
la semaine cité était systématiquement renvoyé dans le passé :

```js
if (diff === 0) diff = 7; // le jour cite est forcement dans le passe
```

Or la presse francophone écrit « ce dimanche », « dimanche matin » pour le jour
même. Un article publié **il y a trois heures** se retrouvait daté d'**une
semaine**, donc hors fenêtre, donc invisible.

Sur 560 sources, **107 articles publiés dans la fenêtre** étaient écartés sur
leur date d'événement, dont **36 par ce seul cas**. Parmi eux, à moins de cinq
heures de publication :

| Publié | Daté | Article |
|---:|---:|---|
| 3 h | 171 h | **Accident mortel de bus à Fogo : au moins 25 morts** (Cap-Vert) |
| 4 h | 172 h | Application de la peine de mort (Algérie, critique) |
| 4 h 54 | 173 h | Incendie à Sfax (Tunisie) |
| 9 h | 177 h | Peine de mort au conseil des ministres (Algérie, critique) |

Le révélateur du défaut : **« Le poème du dimanche »**, qui ne portait ce mot
que parce qu'on était dimanche.

Effet mesuré du correctif, à moisson identique : **614 → 650 articles,
46 → 47 pays** (la Mauritanie entre), critiques 24 → 29, aucun pays perdu.

Un renvoi explicite à la semaine écoulée (« dimanche dernier », « dimanche
passé ») garde la lecture ancienne : c'est le seul cas où le rédacteur a dit
lui-même qu'il ne parlait pas du jour même. Un test l'exige dans les deux sens.

**Les 71 autres articles écartés ne sont pas un défaut** : dates explicites
(« du 27 septembre »), « il y a trois semaines », commémorations. On ne les
touche pas — c'est le travail que cette règle doit faire.

**Le piège de mesure rencontré ici :** la comparaison avant/après a d'abord
donné « 0 article » pour la version d'avant. Ce n'était pas un résultat mais un
plantage muet — la page avait été copiée hors de `web/`, donc elle ne trouvait
plus `js/noyau.js`, et chaque appel levait. Une version de référence doit être
chargée **depuis `web/`**, sinon la mesure conclut ce qu'on veut.

---

## La fenêtre d'actualité

`FENETRE_ACTUALITE_MS` décide jusqu'à quel âge un article compte comme
« actualité » — dans le Flux, le tableau de bord, le compteur de pays
couverts et le score de fraîcheur. **36 heures depuis le 06/09/2026**, contre
douze auparavant, en deux arbitrages successifs le même soir.

Mesure qui a motivé les deux pas, les 110 sources natives capables d'alerter
interrogées une par une :

| Fenêtre | Sources fraîches | Pays couverts |
|---|---:|---:|
| 12 h | 27 | **18/54** |
| 24 h | 47 | **34/54** |
| 36 h | 51 | **37/54** |
| 48 h | 55 | 38/54 |

Le second pas, de 24 à 36 h, gagne Madagascar, la Guinée et le Tchad — deux
d'entre eux au niveau élevé — pour douze heures de plus. 48 h n'en gagnerait
qu'un de plus.

**La contrepartie est réelle** : un incident vieux d'une journée et demie
s'affiche comme une actualité alors qu'il peut avoir été résolu. C'est le
prix payé pour ne plus confondre le pays calme avec le pays sur lequel on ne
sait rien.

À douze heures, trente pays restaient vides en permanence — dont dix des
treize qui n'ont qu'une seule source d'alerte — sans que rien ne distingue le
pays calme du pays sur lequel on ne sait rien. C'est exactement ce que
`paysMuet()` combat, réintroduit par le réglage.

Beaucoup de titres africains publient une fois par jour : **une fenêtre plus
courte que leur rythme ne mesure pas la sûreté, elle mesure l'heure de
bouclage.** 48 h a été écarté par l'éditeur : un incident d'avant-hier
affiché comme actualité peut avoir été résolu.

Le seuil est défini **une seule fois** et un test l'exige : la décroissance
du score de fraîcheur le suit, sinon la moitié des articles affichés
perdraient d'un coup leurs trente points. La fonction `isWithin12h` a été
renommée `estDansFenetreActualite` — son nom mentait dès que la fenêtre a
bougé.

**Les tests lisent la fenêtre dans la page** plutôt que de la recopier : ils
ont dû être recalés deux fois en une soirée, et un seuil recopié se périme à
chaque arbitrage éditorial. Un test vérifie aussi que les étiquettes qui
annoncent une durée à l'écran — la tuile « Actus /Xh » — disent la vraie
fenêtre : après le passage à 36 h elle affichait encore « /24h » alors que
son compteur, lui, comptait déjà sur 36. Les autres « 24h » de la page ne
sont pas des étiquettes de fenêtre (l'audience du site, l'historique social,
et un média qui s'appelle « 24h Benin ») et ne doivent pas être touchés.

**48 heures ne gagnerait rien, et c'est mesuré.** Le 06/09/2026 au soir,
l'arbitrage a failli être repris sur un souvenir : sept pays absents avaient
leur article le plus frais « à 58 h, juste hors fenêtre », d'où la conclusion
qu'un passage à 48 h les rattraperait. **58 h dépasse aussi 48 h.** La
recommandation annonçait trois pays gagnés ; la mesure en donne **zéro**.

`scripts/sensibilite-fenetre.js` rejoue les 560 flux moissonnés sur la vraie
page, à fenêtre variable :

| Fenêtre | Articles | Pays | Pays gagnés |
|---:|---:|---:|---|
| **36 h** | 655 | **47** | *(courante)* |
| 42 h | 713 | 47 | aucun |
| 48 h | 729 | 47 | **aucun** |
| 60 h | 861 | **49** | Botswana, Gambie |
| 72 h | 943 | 49 | aucun |

L'article le plus frais de chaque pays encore absent : BW 59 h, GM 59 h,
ST 83 h, SC 275 h, DJ 295 h, ER 327 h, et le **Lesotho n'en a aucun**, quelle
que soit la fenêtre. Le vrai seuil pour gagner deux pays est **60 h**, au prix
de 206 articles de plus dont l'essentiel a plus de deux jours.

L'éditeur a tranché le 06/09/2026 : **on reste à 36 h**. Le script ne
recommande rien et deux tests l'y obligent — il lit la fenêtre dans la page au
lieu de la recopier, et il ne conclut pas à la place de l'éditeur.

**Ce que ce réglage ne répare pas.** Le recensement du 06/09/2026 a aussi
montré que **30 des 110 sources natives d'alerte ne répondent plus** : douze
en 404 (adresse du flux périmée — Abidjan.net, Le Faso, APS, Dakaractu,
Graphic, The Citizen…) et treize en 403 (le site refuse notre robot — Punch,
Nation, L'Express, Monitor, Igihe…). Et le filet de secours des petits pays,
AllAfrica, publie une fois par jour au mieux : 22 h d'écart typique, 19 jours
pour le Malawi. L'agence gabonaise AGP n'a rien publié depuis quatorze mois.

**Google News bloque son propre flux.** `news.google.com/robots.txt` porte
`Disallow: /` et n'autorise que `/topics/`, `/stories/`, `/publications/` —
pas `/rss/`. Or 319 des 489 entrées du registre sont des requêtes Google
News. `fetchRespectueux` refuse donc de les chercher directement et la page
retombe sur les proxys CORS publics, saturés sous 900 requêtes depuis une
seule adresse : 359 replis au passage du 06/09. Contourner par un proxy
public ce que le robots.txt demande de ne pas faire est un arbitrage qui
appartient au propriétaire du produit, pas au code.

---

## L'archive des niveaux

Le job de collecte écrit **un instantané par jour** dans
`web/historique/AAAA-MM-JJ.json`, plus une `serie.json` compacte que
l'interface télécharge pour afficher la trajectoire de chaque pays. Le
premier passage de la journée fait foi ; le refus d'écraser *est* le
mécanisme « un par jour », il ne dépend d'aucun état conservé entre deux runs.

L'archive vit sous `web/` et non sous `data/` parce que c'est `web/` que Pages
sert : l'interface la lit sans Supabase ni API.

Le calcul de tendance (`tendanceNiveaux`) est dans le **noyau**, partagé par
l'interface et par le job. Ne pas le dupliquer : c'est la trajectoire montrée
à l'utilisateur qui paierait la divergence.

**Aucune flèche n'est affichée en dessous de deux relevés.** Une trajectoire
annoncée le premier jour serait une affirmation sans mesure.

---

## La sortie d'alerte

`scripts/lib/alerte-sortante.js` poste un message sur `WEBHOOK_ALERTES` (un
secret Actions) quand un pays **change de niveau**. Charge utile
`{"text": "..."}` — le plus petit dénominateur commun entre Slack, Teams et la
plupart des relais e-mail.

Trois règles à ne pas défaire :

- **On n'annonce que les changements, jamais l'état.** Le job tourne cinq à
  quinze fois par jour ; envoyer la situation à chaque cycle produirait un
  canal que plus personne ne lit — et une alerte qu'on ne lit plus est pire
  qu'une alerte absente.
- **La référence est `web/historique/dernier-signale.json`**, pas la mémoire
  du processus, qui repart de zéro à chaque run. Cet état retient le dernier
  niveau *annoncé*, pas le dernier *observé* : un pays qui redescend puis
  remonte doit être annoncé une seconde fois.
- **L'état avance même sans canal configuré**, sinon le jour du branchement
  déverserait tout l'arriéré d'un coup.

Sans `WEBHOOK_ALERTES`, le job journalise le message qui *serait* parti. C'est
la façon de mesurer le bruit avant de brancher quoi que ce soit.

**Le 20/09/2026, une seconde sortie a été ajoutée sur le même canal** :
`scripts/lib/alerte-couverture.js` annonce les changements de l'*ensemble*
des pays sans actualité de moins de 12 h (`couverture.paysSansArticleFrais`),
jusque-là calculé et journalisé à chaque cycle sans que personne ne le
relise ailleurs que dans les journaux GitHub Actions. Trois collectes
réelles indépendantes ce jour-là, étalées sur quatre heures, ont donné
**exactement le même septuor** (BI, BJ, ER, KM, LS, MR, SC) — un signal
stable, pas un accident de collecte, et pourtant invisible sans aller le
chercher à la main. C'est le pendant côté exploitation de ce que `paysMuet()`
fait déjà côté interface (voir « Silence n'est pas calme »).

Même règle « on n'annonce que les changements » que ci-dessus, avec une
différence : contrairement à un changement de niveau, un pays sans actualité
dès le tout premier signalement est une information utile, pas un faux
départ — rien n'est donc supprimé au premier run. État propre dans
`web/historique/couverture-signalee.json`, à côté de `dernier-signale.json`
mais indépendant de lui.

**Délibérément PAS branché sur `couverture.enVeille`** (sources en échec
répété) : ce chiffre est mesuré volatile d'un cycle à l'autre selon la
saturation des proxys CORS publics — 43 → 96 en quatre heures le 20/09/2026,
sans rien de cassé entre les deux passages — et alerter dessus produirait
justement le canal qu'on finit par couper.

---

## L'identité d'envoi ignorée par le format image

Le menu de partage d'une actu ou d'un rapport propose « Signer en tant que »
dès que plus d'une identité d'envoi est configurée (`identite1/2/3`,
Paramètres > Marque personnalisée). Jusqu'au 21/09/2026, ce choix
n'atteignait que le format **texte** (`signatureEnvoiActuelle()`, en pied de
message) — le format **image** (`genererImageActuBlob`,
`genererImageRapportBlob`, dessin `<canvas>`) ne dessinait que
`nomMarqueActuelle()`, le nom de *marque*, un champ différent de l'identité
choisie pour ce partage précis. Un utilisateur signant « Jean Dupont » en
texte mais partageant en image voyait cette identité disparaître sans le
moindre message.

`identiteEnvoiActuelle()` porte maintenant la résolution partagée par les
deux formats (nom seul, sans les `\n\n— ` du format texte, que `<canvas>` ne
sait pas interpréter comme un saut de ligne) ; les deux fonctions de dessin
l'affichent en bas à droite de l'image, symétrique à la date en bas à
gauche. Neuf tests dans `scripts/test/identite-envoi.test.js`, vus échouer
sur l'ancien code (`identiteEnvoiActuelle is not defined`).

---

## L'adresse de l'administrateur ne vit plus dans le code servi

Audit de sécurité du 21/09/2026 : `const ADMIN_EMAIL = '...'` vivait en clair
dans `web/SentiqS_Web.html` — n'importe quel visiteur pouvait la lire via
« Afficher le code source ». Une vingtaine de comparaisons (`user.email ===
ADMIN_EMAIL`) décidaient qui garde un accès illimité, qui ne peut pas être
suspendu/supprimé, qui voit son adresse masquée dans les tableaux d'admin.

La vraie frontière de sécurité vivait déjà ailleurs et n'a pas bougé : la
migration `app/sentinel-app/supabase/migrations/20260718020000_profiles_auth.sql`
attribue le rôle `admin` par un trigger `before insert` côté serveur — ce
fichier-là n'est jamais servi par Pages. Le client n'avait donc jamais
besoin de connaître l'adresse elle-même, seulement de lire un rôle déjà
posé par le serveur.

`estAdmin(u)` remplace toutes les comparaisons : lit `.role` sur un objet
utilisateur/session, et ne retombe sur une recherche par e-mail dans
`getUsers()` que pour les rares agrégats qui n'en portent pas (stats de
téléchargement/trafic par e-mail seul). Six tests dans
`scripts/test/est-admin.test.js`, vus échouer sur l'ancien code avant le
correctif.

**Ce qui reste, et pourquoi.** Deux messages affichés à un utilisateur
suspendu ou dont l'essai a expiré ont toujours besoin d'indiquer une
adresse de contact réelle — ce n'est pas une vérification de droits, c'est
une information utile qu'on ne peut pas supprimer sans casser le parcours
de récupération. Isolée dans `SUPPORT_CONTACT_EMAIL`, avec la même valeur
qu'avant faute d'adresse professionnelle à y mettre : à remplacer dès qu'il
en existe une, dans cette seule constante.

---

## Le cliquet sur les facteurs structurels

38 facteurs de `FACTEURS_SPECIAUX` pèsent leur bonus plein sans date de revue.
Les dater demande un analyste, pas du code.

`scripts/verifier-datation-incidents.js` porte donc un plafond,
`PLAFOND_FACTEURS_NON_DATES = 38` : toute PR qui ajoute un facteur non daté
échoue. Il est fait pour **descendre** au fil des revues, jamais pour monter —
le relever annulerait le seul garde-fou de ce socle. Une date `revu` illisible
ou dans le futur bloque aussi : elle affiche « revu récemment » et endort la
vigilance, ce qui est pire que pas de date.

**Le poids des facteurs ne dépend d'aucune date de revue**, et un test
l'interdit. Faire décroître un facteur non revu est l'idée évidente ; elle
demande des dates que personne n'a produites, et sur cet outil un faux négatif
coûte plus cher qu'une donnée périmée. Si ce test tombe un jour, c'est que
quelqu'un a branché la décroissance : mesurer d'abord.

---

## Qui est collecté en premier

Depuis les 71 médias ajoutés au registre, la collecte planifiée **s'arrête au
plafond** de `COLLECT_TIMEOUT_MS` (11 min 03 s sur 560 sources, contre 6 min et
« Collecte complète » sur 489). L'ordre de la file décide donc de qui est
sacrifié — ce n'est plus une question théorique.

`ordonnerFileCollecte()` range les sources en trois rangs :

1. la **zone prioritaire** choisie par l'utilisateur à la connexion ;
2. les **pays aveugles** — aucun article dans le cache courant ;
3. tout le reste, en **ordre rotatif** (`rangRotatif`, pour qu'aucune tranche du
   registre ne soit *toujours* en queue).

**Mesure du 06/09/2026 qui a imposé le rang 2.** Neuf pays sur 54 n'avaient
aucun article. En interrogeant une par une toutes leurs sources capables
d'alerter, un seul avait du contenu frais à portée : la **Mauritanie**
(7 articles sous 12 h chez `fr_mr`, 2 chez `allafrica_mr`, 2 chez `ami_mr`).
Ses sources n'avaient simplement pas été atteintes avant l'arrêt. Les huit
autres n'avaient **rien publié sous 36 h** :

| Pays | Ce qui bloque |
|---|---|
| RW, SC | `igihe_rw` et `sna_sc` répondent **403** — le site refuse le robot |
| GM, ST, BW | dernière publication à **58-59 h**, juste hors fenêtre |
| DJ, ER, LS | aucune presse locale à flux vivant trouvée (270 à 326 h) |

Autrement dit : **un ordre de file ne fait gagner qu'un pays**. Les autres
demandent des sources, pas du code — et pour trois d'entre eux, la mesure dit
qu'il n'y en a pas.

**Le filet en aval ne pouvait pas jouer ce rôle.** La reprise « pays
manquants », en fin de `doCollect`, ne retentait que les sources en **erreur**,
jamais celles qui n'avaient jamais été essayées ; et sur un passage tronqué
elle ne s'exécute même pas, `doCollect()` étant abandonné en vol par le
plafond. D'où une priorité **en amont** plutôt qu'un rattrapage en aval.

Les sources d'un pays aveugle échappent aussi au cooldown (`srcIsSkippable`),
pour la même raison que la zone prioritaire : une source en cooldown vaut mieux
qu'un pays sur lequel on ne sait rien.

**Piège rencontré en écrivant ces tests :** `o.maintenant || Date.now()` traite
l'instant `0` comme absent. Un test qui passait `maintenant: 0` retombait sur
l'horloge réelle et changeait d'ordre à chaque exécution — il passait sur la
version cassée une fois sur deux. Un test non déterministe ne prouve rien.

---

## Collecte planifiée

`.github/workflows/collecte-planifiee.yml` déclare `*/30 * * * *`, mais GitHub
étrangle : la **cadence réelle observée est de 3 h 24 à 5 h 51**. Ne pas
raisonner comme si le cache avait 30 minutes.

**Le plafond de 11 minutes ne mord pas aujourd'hui, et c'est mesuré.** Le
06/09 au soir, avec 560 sources et des relais publics saturés, la collecte
s'arrêtait au plafond (11 min 03 s). Le 07/09, sur les huit passages de la
journée à 581 sources, le journal dit à chaque fois « Collecte complète
publiée avec succès » — 507 sources sur 581 ont répondu au passage n° 847
(87 %), publication à 5 min 30. **L'étape du job dure pourtant 11 minutes** :
les six minutes qui suivent la publication sont de l'attente de fermeture du
navigateur, pas de la collecte. Ne pas lire la durée de l'étape comme une
durée de collecte. Le plafond reste à 11 : le relever ne rapporterait rien
tant que le journal dit « complète », et la troncature revient dès que les
relais saturent — c'est `ordonnerFileCollecte()` qui décide alors de qui est
sacrifié, pas une minute de plus.

Le cache partagé vit dans la table `collecte_partagee`. Deux fenêtres
distinctes, à ne pas confondre :

- `COLLECTE_PARTAGEE_LECTURE_MAX_MS` = 6 h — au-delà, le client collecte
  lui-même plutôt que de servir du périmé
- `COLLECTE_PARTAGEE_FRAICHEUR_MS` = 40 min — garde anti-rafale à la
  publication

Accessibilité des sources mesurée : **~83 %** (411/495 sur le run #795, 412/495
sur le #798). C'est sain. Un chiffre plus bas vu une fois n'est pas une
dégradation — le vérifier sur deux runs avant de conclure.

---

## Contraintes de cet environnement d'exécution

- **Chromium ne peut pas atteindre Internet** à travers le proxy. Tout actif
  externe doit être miroité avec `curl` puis servi localement, et les requêtes
  interceptées avec `page.route()`. C'est le cas du SDK Supabase dans les
  scripts Playwright.
- Le binaire est `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`, à lancer
  avec `--no-sandbox`. Ne jamais lancer `playwright install`.
- `require('playwright')` doit être résolvable depuis la racine du dépôt.

---

## Les trois cliquets

Même forme, même raison d'être : une dette qu'on ne peut pas résorber par du
code, nommée dans le script, avec interdiction de l'agrandir. Chacun indique
quoi abaisser quand la dette recule ; aucun ne doit être relevé.

| Contrôle | Dette gelée | Ce qu'il refuse |
|---|---|---|
| `verifier-datation-incidents.js` | 38 facteurs non datés | un 39ᵉ, une date de revue illisible ou future |
| `verifier-fiches-pays.js` | 5 fiches sans données | une 10ᵉ fiche, un fichier de données aux sources vides |
| `verifier-secrets-suivis.js` | `webapp/.env` | tout nouveau `.env` suivi par git |

Deux tests comparent la dette **déclarée** à la dette **réelle** : allonger la
liste au lieu de fournir les données fait tomber le test. C'est exactement le
contournement que ces cliquets visent.

---

## Accessibilité

`verifier-accessibilite-interface.js` mesure le **DOM après rendu**, jamais le
fichier source : l'essentiel de cette interface est construit par JavaScript,
et compter les attributs dans le source ne dit rien de ce que voit un lecteur
d'écran. La note d'accessibilité de ce produit a été fausse deux fois pour
cette raison exacte.

Cliquet à **zéro champ sans nom accessible**. Les repères de structure sont
posés en attributs (`role=`) et non en changeant les balises : le CSS est
entièrement indexé sur les classes.

**Un libellé inventé est pire qu'un libellé absent** — il décrit à
l'utilisateur un autre contrôle que celui qu'il manipule. Reprendre le texte
déjà visible à l'écran, à côté du champ.

**En CI, ce contrôle échoue si le navigateur manque.** Il est entré en CI en
passant au vert sans rien mesurer, parce que l'installation de Playwright
vivait dans une étape ultérieure. Un contrôle muet occupe la place d'une
garantie sans en donner aucune.

---

## Les services externes tombent, et il faut cesser de les rappeler

Mesure du 02/09/2026 : les trois miroirs de Lingva répondent 500, 502 et 403.
Morts, pas lents. La chaîne de traduction les essayait avec neuf secondes de
patience chacun, pour **chaque titre**.

`creerDisjoncteur` / `avecDisjoncteur`, dans le noyau : après deux échecs
consécutifs le service est court-circuité pour la session — on lève tout de
suite au lieu d'attendre le réseau. Un seul succès le referme, parce qu'un
miroir qui revient doit pouvoir resservir.

Aucun moteur n'est retiré de la liste : c'est le disjoncteur qui décide, pas
une suppression figée dans le code.

---

## Silence n'est pas calme

Au run #800, **39 sources sur 495** avaient publié depuis douze heures,
couvrant **31 pays sur 54**. Les vingt-trois autres s'affichaient dans le
cartogramme exactement comme un pays calme.

Pour un professionnel de la sûreté, c'est l'ambiguïté la plus coûteuse de
l'outil : l'absence de signal ressemble à l'absence de risque. `paysMuet()`
et `marqueSilence()` distinguent désormais les deux.

La marque est délibérément **discrète et sans couleur d'alerte** : un pays
muet n'est pas un pays dangereux, c'est un pays sur lequel on ne sait rien.
Un test interdit la couleur d'alerte sur cette marque.

**Deux états, pas un.** « Muet » = rien du tout sur ce pays. « Hors alerte » =
du flux existe, mais aucune source au-dessus du seuil 70 n'a publié, donc
`getLiveAlertEvents` ne retient rien et le niveau *ne peut pas monter*. Le
second est le plus trompeur des deux, parce que l'interface a l'air alimentée.
Un test vérifie que le seuil de la marque reste identique à celui de
`getLiveAlertEvents` : les laisser diverger ferait dire « couvert » à un pays
qui ne l'est plus.

**Treize pays n'ont qu'une seule source d'alerte** — SS BI CG ER GM GW SL GQ
KM LS SZ MZ LY. Une source qui se tait douze heures suffit à les rendre
aveugles. `verifier-redondance-sources.js` pose un cliquet à 13 ; il descend
en évaluant éditorialement de nouvelles sources, jamais en leur attribuant un
score au jugé.

**Ce n'est pas un manque de sources, c'est le seuil.** `sensibilite-seuil.js`
le mesure : à 70, treize pays à source unique ; **à 68, zéro**, et la médiane
passe de 2 à 3. Les 63 sources notées exactement 68 sont en majorité des
requêtes « <Pays> — Sécurité » de Google News, plus douze médias nommés.

Le script ne tranche rien, et c'est voulu. Descendre le seuil laisserait une
agrégation Google News faire monter un niveau d'alerte : c'est un arbitrage
entre un faux négatif (treize pays aveugles) et un faux positif (une
agrégation qui alarme). Il appartient à l'éditeur. La vraie question n'est
d'ailleurs pas « 70 ou 68 » mais « ce média nommé mérite-t-il 72 ? », et elle
se décide source par source.

**Et `couverture-mediatique.js` produit la liste de ces médias nommés.** Chaque
article d'un flux Google News nomme son éditeur (`<source url=...>`). Rejouer
les requêtes Google News **déjà présentes dans le registre**, pays par pays,
donne donc les médias qui parlent réellement de ce pays — ceux que la veille
lit déjà, et ceux qu'elle voit passer sans les créditer comme source.

Mesure du 06/09/2026, sur les 54 pays : **7 590 articles, 1 405 domaines
absents du registre**, dont **572 revus au moins deux fois** en sept jours.
Les pays dits aveugles ne le sont pas faute de flux — l'Eswatini, une seule
source d'alerte, montrait 145 articles et 42 médias inconnus.

**Le détour par les annuaires ouverts a été essayé et abandonné.** Wikidata ne
référence, avec site officiel déclaré, qu'un média pour le Soudan du Sud, un
pour les Comores, un pour le Congo-Brazzaville, et **aucun** pour l'Érythrée,
le Burundi, la Sierra Leone, la Guinée équatoriale. Les pays les moins
couverts par la veille sont aussi les moins documentés par les bases
ouvertes : l'annuaire reproduit l'angle mort qu'il devait combler.

**Le piège qui a coûté une passe entière :** composer la requête avec le nom
français du pays alors que l'édition interrogée est anglophone ou lusophone.
« Afrique du Sud » sur l'édition `ZA:en` ramenait 18 articles, « South
Africa » en ramène 161 ; « Soudan du Sud » 7, « South Sudan » 161 ; « Gambie »
4, « The Gambia » 148. Vingt-cinq pays sur cinquante-quatre étaient touchés,
et la mesure n'avait pas l'air cassée : elle concluait simplement que ces pays
étaient peu couverts. Reprendre les requêtes du registre, déjà écrites dans la
bonne langue, supprime la classe d'erreur au lieu de la contourner.

Un cliquet le protège : **chaque pays doit avoir au moins une requête
thématique** dans le registre. Un pays qui n'en aurait plus ne produirait
aucun candidat, et le rapport le montrerait « bien couvert » exactement comme
un pays dont tous les médias sont déjà lus — la même ambiguïté que
`paysMuet()` combat côté interface.

**La mesure ne note personne**, et un test l'interdit. Elle compte des
occurrences ; le score de fiabilité reste un jugement éditorial.

**Ce que l'éditeur en a fait, le 06/09/2026.** Les 74 candidats ont été
revérifiés juste avant intégration — 71 répondaient encore, trois avaient
cessé — puis notés **72 en bloc**, donc **au-dessus du seuil de 70** : ils
peuvent faire monter un niveau d'alerte.

| | Avant | Après |
|---|---:|---:|
| Sources au registre | 489 | **560** |
| Capables d'alerter | 140 | **211** |
| Pays à source unique | 13 | **4** |

Les quatre qui restent — Érythrée, Guinée équatoriale, Guinée-Bissau,
Lesotho — n'ont aucun média local avec un flux vivant. La mesure n'a rien
trouvé à leur donner ; ce n'est pas un oubli.

**La nuance qui doit rester écrite** : la note a été posée en bloc, sur la
mesure de couverture, et non média par média après lecture éditoriale.
Aucun de ces titres n'a été évalué sur sa fiabilité. Le risque a été énoncé
avant l'arbitrage et assumé : un titre mal calibré chez l'un d'eux peut
faire passer un pays au rouge.

Deux réserves signalées avant l'arbitrage et conservées dans le registre :
`voicegambia.com`, dont l'échantillon mesuré était presque entièrement
sportif, et `eswatinipositivenews.online`, qui ne publie que de bonnes
nouvelles par principe — l'Eswatini paraîtra couvert par un média qui ne
rapportera jamais un incident, exactement le piège que `paysMuet()` combat
ailleurs.

Neuf des 71 ont été reclassés en `economique` (EcoMatin, Investir au
Cameroun, Jornal Mercado, Forbes África Lusófona, BusinessTech…) : les
verser tous en `securite` aurait faussé le filtre par catégorie.

**Et elle a trouvé le défaut avant les sources.** Le même piège de langue
était déjà dans le registre : 81 requêtes Google News, sur 18 pays,
interrogeaient une édition anglophone, lusophone ou arabophone avec le nom
**français** du pays. Mesure du 06/09/2026 sur trente jours, requêtes de
sûreté uniquement :

| Pays | Avant | Après | Nom attendu |
|---|---|---|---|
| Cap-Vert | 0 | 71 | Cabo Verde |
| Soudan du Sud | 1 | 66 | South Sudan |
| Afrique du Sud | 4 | 72 | South Africa |
| Gambie | 4 | 50 | The Gambia |
| São Tomé | 3 | 27 | São Tomé e Príncipe |
| Tanzanie | 5 | 70 | Tanzania |
| Zambie | 9 | 63 | Zambia |
| Soudan | 10 | 64 | Sudan |
| Éthiopie | 10 | 70 | Ethiopia |
| Mozambique | 13 | 62 | Moçambique |

**367 → 1 009 articles** sur les dix-sept requêtes de sûreté concernées. Le
Soudan du Sud, pays au niveau marron, recevait **un article par mois**.

C'est le pire genre de panne : silencieuse. Rien n'échouait, aucun contrôle
ne rougissait — le pays paraissait simplement calme. C'est exactement ce que
`paysMuet()` combat côté interface, entré cette fois par la requête.

Un cliquet le refuse désormais (`scripts/test/couverture-medias.test.js`) :
aucune requête thématique ne peut porter le nom français du pays sur une
édition qui ne l'est pas. **Seul le paramètre `q=` a changé** : le libellé
affiché reste en français, c'est la langue de l'interface, et un test le
vérifie aussi.

**Même faute sur les villes, mesurée puis corrigée** — mais pas partout :

| Ville | Avant | Après | |
|---|---:|---:|---|
| Le Caire | 5 | 71 | القاهرة |
| Sinai | 9 | 64 | سيناء |
| Darfour | 9 | 46 | Darfur |
| Le Cap | 1 | 40 | Cape Town |
| Djouba | 10 | 37 | Juba |
| Mogadiscio | 49 | 62 | Mogadishu |

Quatre autres ont été mesurés **neutres** et laissés tels quels : Tripoli
(65 → 64), Benghazi (68 → 72), Addis-Abeba (63 → 64), Port-Louis (24 → 24).
Google les retrouve en écriture latine sur ces éditions. On ne change pas ce
que la mesure ne justifie pas, et le cliquet ne les liste pas : les y
inscrire les figerait comme des fautes alors qu'ils n'en sont pas.

---

## Chercher un média local : la méthode qui marche

Le 07/09/2026, sept pays n'avaient aucun article. Deux approches ont été
essayées ; une seule paie.

**Le crawl d'annuaires ouverts a coûté 47 minutes pour rien.** Ramasser les
liens externes des pages Wikipédia d'un pays ramène surtout ses **références
bibliographiques** : le sondage est parti interroger `pubmed.ncbi.nlm.nih.gov`.
Même en se limitant aux pages consacrées aux médias, 462 candidats donnaient
76 flux dont **11 seulement** sur un domaine national, et beaucoup de bruit
(`france24`, `wikimediafoundation`, `pewforum`).

**Tester nominativement les grands titres connus de chaque pays a tout
trouvé, en quelques minutes** : sept titres par pays, sondés sur les
emplacements RSS usuels. C'est cette passe qui a sorti Kerr Fatou, Sunday
Express, Téla Nón — et les deux adresses mortes ci-dessous.

Résultat : **47 → 52 pays couverts**.

| Pays | Média | Dernier article |
|---|---|---:|
| Botswana | Weekend Post | 20 min |
| Botswana | The Business Weekly & Review (`economique`) | 40 min |
| Gambie | Kerr Fatou | 5 h |
| Lesotho | Sunday Express | 12 h |
| São Tomé | Téla Nón | 11 h |

**Deux sources déjà au registre pointaient à côté**, et c'est le genre de
panne qui ne se voit pas :

- `adi_dj` (score 70, **seule source d'alerte de Djibouti**) appelait
  `adi.dj/feed/` → **404**. La vraie adresse est `adi.dj/rss` → 50 articles.
- `stppress_st` passait par une requête Google News alors que l'agence a un
  flux natif — or `sourceDateNonFiable` écarte justement les requêtes Google
  News, donc ces articles ne comptaient jamais comme actualité.

Un test l'interdit désormais : **`rss_method` doit correspondre à l'adresse
réelle du flux**. Corriger l'une sans l'autre le fait tomber. Son premier jet
ne mesurait rien — il cherchait l'hôte par l'expression
`(^|.)news.google.com/`, qui ne reconnaît aucune des 318 requêtes Google News
du registre, faute du `//` qui les précède. L'hôte se lit avec `new URL()`.

**Deux pays restent sans solution, et c'est mesuré, pas oublié :**

- **Érythrée** — la presse d'État n'expose aucun flux ; les sites trouvés sont
  des publications de la diaspora, pas de la presse locale.
- **Seychelles** — seule SBC (radiodiffusion publique) a un flux vivant, mais
  elle publie **en créole seychellois**, que les lexiques ne lisent pas. Elle
  ferait « pays couvert » sans jamais pouvoir signaler quoi que ce soit :
  exactement le piège du média eswatini qui ne publie que de bonnes
  nouvelles. Écartée volontairement.

La note de 72 a été posée **en bloc** par l'éditeur, comme pour les 71 médias
du 06/09 : sur la mesure de publication, pas après une lecture éditoriale
titre par titre. Le risque a été énoncé avant l'arbitrage et assumé.

Le cliquet `PLAFOND_PAYS_SOURCE_UNIQUE` descend de **4 à 3** — le Lesotho en
sort. Restent l'Érythrée, la Guinée équatoriale et la Guinée-Bissau.

---

## Ce que les agrégateurs font mieux, et ce qu'on en a pris — 09/12/2026

Demande de YORO : s'inspirer d'Opera News, Inoreader, Feedly et Ground News
pour couvrir les 54 pays en temps réel. Reconnaissance en salle blanche
(`replica/recon.md`, `replica/features.csv`) : aides, blogs et pages
publiques seulement, aucun code, texte, marque ni API privée repris.

| Ce qu'ils font | Ce que SentiqS en fait |
|---|---|
| Relève adaptée au rythme de chaque flux, GET conditionnel, WebSub (Inoreader, Feedly) | **Pas fait** : la collecte tourne dans une page toutes les 30 min ; c'est un chantier d'architecture |
| Lire les **plans de site d'actualités** des éditeurs (Google Actualités) | **Fait** : `planActusVersRss`, en tête de `parseRSS` |
| Barre de répartition des sources d'un fait (Ground News), « source locale » (Google) | **Fait** : ligne « Lu par N sources : presse du pays… » de chaque fiche d'alerte |
| Regrouper le même fait écrit autrement ou dans une autre langue | Déjà en partie (`memeEvenementEntreLangues`) ; le reste est la PR #227, pas touché ici |

**Mesurer depuis GitHub, jamais d'ici.** Le bac à sable n'atteint pas la
presse. `couverture-pays.yml` (job `mesure`, lancé par toute PR qui touche la
page) moissonne UNE fois les flux natifs des deux registres
(`moisson-couverture.js`, robots.txt respecté, un appel à la fois par site),
puis rejoue la page de `main` et celle de la PR sur cette même moisson
(`couverture-pays.js`, horloge figée) : actus, pays couverts, presse du pays,
faits recoupés (cotés Confirmé, listés pour relecture) et niveaux qui
bougent. Les artefacts d'Actions ne se téléchargent pas depuis le bac à
sable : tout ce qu'il faut lire est **imprimé dans le journal**. La
découverte de médias (`sonde-decouverte.js`, médias nommés de
`scripts/lib/candidats-medias.js` et annuaire des éditeurs de Bing
Actualités) et la recherche d'adresses de remplacement se lancent à la main.

**Le plan de site d'actualités.** Beaucoup de sites n'ont plus de flux mais
publient `news-sitemap.xml` (titre, date, image), que robots.txt déclare et
autorise. `parseRSS` le lit comme un flux (`<urlset>` + `news:news`), du plus
récent au plus ancien, plafond de 12 inchangé ; `rss_method:'Plan de site
(actualités)'`. Test de fumée : vu échouer sur `main` (« 0 article »).
Sources passées par là : The Standard (GM, `/feed/` en 404), New Times (RW,
**robots.txt interdit `/rss`**, autorise le plan), Africa Radio (INT, `/feed/`
en 404).

**Une redirection se suit saut par saut.** La sonde suivait les redirections
en aveugle : `/rss` de journalducameroun.com renvoyait vers
`fr.journalducameroun.com/feed/`, que le robots.txt du sous-domaine
interdit, et la sonde l'avait lu. `creerLecteur` relit désormais robots.txt
à chaque saut (cinq au plus) ; robots.txt lui-même se lit en suivant ses
redirections, sinon la sonde deviendrait plus permissive. Journal du
Cameroun a été retiré de l'ajout.

**Mesure du 09/12/2026** (moisson de 18 h 59 UTC, 307 flux natifs, 256
lisibles, aucun refusé par robots.txt parmi les ajouts), page de `main` puis
page de la PR ; une moisson neuf minutes plus tôt donnait les mêmes écarts :

| | Avant | Après |
|---|---:|---:|
| Actus de la fenêtre (54 pays) | 1 021 | 1 375 |
| dont recoupées (Confirmé) | 33 | 43 |
| Sources actives | 169 | 218 |
| Pays avec une actu de moins de 12 h | 50 | 52 |
| Pays lus par leur propre presse | 48 | 52 |
| Pays lus par au moins deux sources | 47 | 51 |
| Pays avec une source capable d'alerter active | 46 | 46 |

Les 46 médias ajoutés sont notés **68** : ils couvrent le pays mais ne
peuvent pas faire monter un niveau (même règle que le 07/09/2026), en
attente de lecture éditoriale. Les dix faits nouvellement recoupés ont été
relus : dix fois le même fait. **Ils peuvent pourtant ouvrir le rouge** :
`borneRougeRecoupe` accepte un recoupement par n'importe quelle seconde
source, sans seuil de note. Sur cette moisson, le **Niger** passe de marron
à rouge (total 16 inchangé) parce que « Hafter's forces deliver military
weapons and equipment to the Joint Libyan Nigerien Force » est recoupé par
Libya Herald (72) et Libya Review (68, ajouté). Ce n'est pas un incident ;
le total dépassait déjà le seuil du rouge, et le Niger rejoint le Mali et le
Burkina Faso. Si l'éditeur veut qu'un recoupement ne compte pour le rouge
qu'avec deux sources capables d'alerter, c'est `borneRougeRecoupe` qu'il
faut changer, en mesurant, pas le registre.

**Ce qui reste, mesuré :**

- **Sans actu sur 36 h** : ER, SC (aucun flux vivant trouvé, comme en
  septembre).
- **Sans source capable d'alerter active** : BW ER GQ KM NA SC SL ST.
  Leur presse est maintenant lue (SL : 0 → 16 actus) mais notée 68 : le
  chemin vers l'alerte est la lecture éditoriale, titre par titre.
- **Côte d'Ivoire** : Koaci, Abidjan.net et Fraternité Matin répondent 404
  sur leur flux, sans flux ni plan d'actualités de remplacement ; AIP a été
  réparée (`/feed/`). Le pays pilote n'est lu que par deux médias ivoiriens.
- **Écartés après mesure** : Botswana Guardian (domaine devenu un site de
  paris), Fraternité (BJ, contenus américains traduits), Politico.cd (renvoie
  ailleurs), Mada Masr et l'AMI (arabe), Maka Angola (muet), Gabon Review
  (flux des commentaires), DW (plan de site en russe), HRW et OCHA (flux
  mondiaux, même règle que le 07/09).
- Flux portugais et espagnols ajoutés (Expresso das Ilhas, A Nação, O País,
  Conosaba, Real Equatorial Guinea) : le lexique ne les lit qu'en partie, et
  ils ne peuvent pas alerter.
- **Huit entrées du registre sont refusées par robots.txt** à chaque passage
  (Gabon Review, ReliefWeb ×2, The Namibian, Realnews, Journal du Tchad,
  Togo Actualité, The Citizen) : le job les respecte, elles ne produisent
  rien. Les retirer est une décision de registre.

---

## Le registre vieillit : 74 flux natifs en panne, et ce qu'on peut en faire

Second recensement du 07/09/2026, sur les 560 sources : **74 flux natifs ne
répondaient pas** (les 319 requêtes Google News sont à part). Quatre familles,
et une seule se répare par du code :

| Famille | Combien | Ce qu'on fait |
|---|---:|---|
| Adresse changée, même média, **même périmètre** | 9 | réparé (RFI Afrique, Africanews, AllAfrica FR, L'Infodrome, Alwihda, Addis Fortune, CEDEAO, BCEAO, Togoweb) |
| Adresse vivante mais **autre périmètre** | 5 | **laissé mort** : HRW, OCHA, ReliefWeb, VOA, Almarsad n'ont plus que des flux mondiaux ou en arabe. Un flux « Afrique » remplacé par un flux « monde » n'est pas une réparation, c'est une autre source |
| Défi Cloudflare depuis ce bac à sable | 15 | non concluant d'ici — Punch, Nation, Monitor, L'Express, Igihe… Le journal du job planifié dit s'ils passent depuis GitHub |
| Accueil vivant, aucun flux déclaré | 29 | rien à faire côté code — dont tous les canaux Telegram via `rsshub.app`, instance publique morte |
| Domaine disparu (DNS vide) | 5 | à retirer, décision éditoriale : `togofirst`, `lanation`, `beninwebs`, `acap_cf`, `conakrylive` |

**Deux « réparations » étaient des doublons.** `jeune_afrique` et `citizen_tz`
pointaient vers une adresse morte alors que `jeuneafrique` et `thecitizen_tz`
lisent déjà le bon flux. Les remettre d'aplomb aurait créé deux entrées sur
le même flux — le cliquet de `tri.test.js` l'a refusé, c'est son travail. Ils
sont laissés tels quels et signalés : supprimer un doublon est une décision
de registre, pas un correctif.

**La panne qui ne se voyait pas : Jeune Afrique publiait toutes les heures et
paraissait muet.** Son flux enveloppe la date dans un CDATA entouré de
retours à la ligne ; `new Date()` n'en fait rien, donc ses 30 articles
étaient sans date, donc écartés. Un `.trim()` dans `parseRSS` — le titre en
avait déjà un deux lignes plus haut. Le test de fumée le vérifie désormais
sur un flux synthétique de cette forme exacte, et il a été vu dire « PERDUE »
sans le trim.

**Même famille, second cas : un espace avant `<?xml` fait refuser tout le
document.** Diario Rombe, ajouté le 07/09, ne remontait rien ; son flux était
valide, 6 articles, mais commençait par `\r\n`. `DOMParser` répond « XML
declaration allowed only at the start of the document » et `parseRSS`
renvoie `[]`. Rejeu de la moisson des 540 flux : **un seul autre** était dans
ce cas, `sosmediasburundi_bi` (score 72), muet pour la même raison. Les
espaces de tête et le BOM sont retirés avant l'analyse, et le test de fumée
porte un second flux synthétique, vu dire « REFUSE » sans le correctif.

**Et une fois lus, ses articles partaient en Guinée.** « Guinea Ecuatorial »
— l'ordre des mots espagnol — n'était ni dans la détection de la Guinée
équatoriale ni dans le masque qui empêche « guinea » de compter pour la
Guinée. Le seul pays hispanophone suivi perdait sa propre presse au profit de
son homonyme, Ahora EG compris. Masque et nom espagnol ajoutés, gentilé
« ecuatoguineano » aussi ; un test porte les deux sens (la Guinée tout court
reste la Guinée).

Leçon commune aux trois cas : **une source qui paraît muette doit être
rejouée sur la vraie page avant d'être crue muette — et ses articles suivis
jusqu'au pays où ils atterrissent.** Les deux fois, le flux
répondait et le défaut était dans notre lecture.

**Les 15 sites derrière Cloudflare sont morts aussi depuis GitHub, et c'est
mesuré sans les journaux.** Il suffit de regarder le cache publié : si une
source y a des articles, elle passe depuis le runner. Sur les huit caches
publiés le 07/09/2026, **aucun** des quinze (Punch, Nation, Monitor,
L'Express, Igihe, Sudan Tribune, Graphic, Herald…) n'a produit un seul
article. Ce n'est plus « non concluant » : ils ne fonctionnent pas en
production. Leur note est élevée (80 à 93) et leur silence est invisible.
Rien à réparer côté code — un défi Cloudflare ne se contourne pas par une
adresse — ; les retirer ou changer de route de collecte est une décision de
l'éditeur.

**Rwanda, même méthode nominative, avec un piège de langue.** Vingt-trois
titres sondés, sept flux vivants — mais cinq publient en **kinyarwanda**
(Umuseke, Umuryango, Bwiza, Panorama, Rushyashya), que les lexiques ne
lisent pas. Bwiza titrait sur les combats du M23 à Masisi : un signal réel,
illisible pour le classement. Seuls Taarifa et KT Press, en anglais, sont
entrés. La règle vaut pour toute langue hors lexiques : un flux qu'on ne sait
pas lire fait « pays couvert » sans jamais pouvoir alerter.

Douze pays ont reçu un média local de plus par la méthode nominative
(GQ, GW, TD ×2, NE ×4, DJ, BW ×2, LS ×2, GM ×2), et deux agences (ANP Niger,
ANG Guinée-Bissau) passent de Google News au flux natif. Le cliquet
`PLAFOND_PAYS_SOURCE_UNIQUE` descend de **3 à 1** : reste l'Érythrée. Il ne
descendra à zéro qu'avec une source érythréenne réelle.

**Diario Rombe (Guinée équatoriale) a été écarté du lot puis soumis à part** :
publication d'opposition éditée depuis l'Espagne, principale voix indépendante
sur un pays sans presse libre — mais ce n'est pas de la presse locale, et ce
choix n'appartenait pas au code. **L'éditeur l'a accepté le 07/09/2026**, en
connaissance de cause ; l'entrée du registre porte une `note:` qui le dit.

---

## Les quatre arbitrages du 07/09/2026 sur le registre

Posés à l'éditeur en une fois, avec la mesure sous chaque question. Ce qui a
été décidé, et ce que le code en a fait :

**1. Les sept entrées mortes sont retirées.** Cinq domaines disparus
(`togofirst`, `lanation`, `beninwebs`, `acap_cf`, `conakrylive`) et les deux
doublons d'une adresse vivante (`jeune_afrique`, `citizen_tz`). Aucun pays ne
perd de couverture : chacun garde au moins une autre source, le contrôle
`verifier-sources.js` le prouve à chaque PR.

**2. Les quinze sites derrière Cloudflare passent par Google News.** Punch,
Nation, Monitor, L'Express, Igihe, Sudan Tribune, Graphic, Herald, Crisis
Group, APA… n'avaient produit **aucun article** sur les huit caches publiés
du 07/09. Chaque entrée devient une requête `site:<domaine>` sur l'édition
Google News du pays, `rss_method` mis en cohérence (le test de `tri.test.js`
l'exige).

**Ce que cette bascule donne réellement : rien de visible, et c'est mesuré
sur la collecte n° 850, la première après la fusion.** La phrase écrite
d'abord ici — « ils alimentent le flux et le niveau d'alerte, mais ne
comptent plus pour la fraîcheur » — était fausse. `sourceDateNonFiable`
n'écarte pas seulement ces articles du décompte de fraîcheur : il les fait
refuser par `estRecentReel`, donc ils n'entrent **jamais dans `ALL`**, jamais
dans le cache publié, jamais dans `getLiveAlertEvents`. Leur seule trace est
`HISTORIQUE`, qui pèse au plus 0,5 point dans `calcAlertScore`. Expérience
hors ligne sur la vraie page avec le flux Google News de Punch : 8 articles
lus, 0 retenu. Et sur les deux caches publiés du 07/09, **zéro article issu
d'une requête Google News** — sur les 331 du registre, pas seulement les
quinze. Les quinze médias Cloudflare sont donc perdus pour l'alerte, par
Google News comme par leur flux natif. La décision est maintenue en
connaissance de cause : la route reste écrite pour le jour où l'arbitrage
n° 4 changerait, et elle ne coûte rien.

**3. Les 94 notes de 72 posées en bloc redescendent à 68.** Les 71 médias du
06/09 et les 23 du 07/09 (tous marqués `col:'#4B5563'`) avaient reçu 72 sur
une mesure de publication, jamais après lecture. À 68 ils restent au
registre et dans le flux, mais **ne peuvent plus faire monter un niveau**.
Effet mesuré, et il est plus lourd que ce que la question annonçait :

| | Avant | Après |
|---|---:|---:|
| Sources capables d'alerter | 211 | **175** |
| Pays à source unique | 1 | **13** |

La question disait « le plafond remonterait de 1 à 6 » : c'était une
estimation, la mesure a d'abord dit **13** — BI CG ER GM GQ GW KM LS LY MZ
SL SS SZ. `PLAFOND_PAYS_SOURCE_UNIQUE` est remonté à 13 : la valeur 1
mesurait une dette masquée par des notes provisoires, pas une dette
résorbée.

**Puis 13 s'est révélé lui-même un sous-compte, le même soir.** Les deux
contrôles de registre tenaient pour « capable d'alerter » toute source
notée 70 ou plus. Or **50 de ces sources sont des requêtes Google News de
recherche**, que la page écarte avant `ALL` (voir ci-dessus) : AIP 90,
ACLED 95, Crisis Group 93, ISS 91, AIB 88, AMAP 85, MAP 82, TAP 81, MENA 80,
APS 80, les présidences… et les quinze médias Cloudflare tout juste
basculés, avec leur note d'origine. Treize pays paraissaient couverts par
une source qui ne peut rien signaler. La règle vit désormais dans
`scripts/lib/capacite-alerte.js`, les deux contrôles la partagent, et un
test la confronte entrée par entrée à `sourceDateNonFiable` dans la page.
Compte réel : **26 pays à source unique** — AO BI BJ BW CD CG DZ ER GA GM GQ
GW KM LR LS LY MR MZ SC SD SL SS SZ TG TN ZW — aucun à zéro. Le cliquet est
à 26, et un test exige qu'il reste égal à la dette mesurée. Il redescendra
média par média, à mesure que les titres relus retrouvent 72, ou quand une
agence nationale retrouvera un flux natif au lieu d'une requête Google News.
Le chemin de retour est une lecture éditoriale, pas un correctif.

**Le coût de la décision, mesuré sur le cache d'après** : 153 articles
au-dessus du normal, dont **55 ne tiennent qu'aux 94 médias** (12 critiques,
13 élevés, 30 modérés). Parmi les critiques : l'effondrement d'un immeuble
à Maal (Mauritanie, 5 morts), 80 migrants présumés morts au départ de la
Gambie, le rapport d'Amnesty sur 37 fidèles enlevés au Nigeria. Mais aussi
un match de Trabzonspor, un sommet d'affaires à Bangkok et une tribune sur
l'IA classés critiques : la note en bloc couvrait des titres mal calibrés,
c'est la raison d'être de la lecture. La liste de lecture est produite dans
l'ordre du risque : d'abord les médias des pays à source unique, puis par
niveau du pays, puis par nombre d'articles au-dessus du normal portés seul.

**4. Google News : statu quo.** Le `robots.txt` interdit `/rss/`,
`fetchRespectueux` le respecte, la page retombe sur les relais publics. Rien
ne change dans le code. Mais la mesure du n° 850 déplace la question : même
relayées, ces requêtes ne produiraient **aucune** actualité ni alerte, parce
que `sourceDateNonFiable` les écarte par construction. **331 des 576 entrées
du registre ne servent donc qu'au bonus historique**, plafonné à 0,5 point.
La vraie question à poser à l'éditeur n'est pas « relais ou pas » mais :
que faire des cinquante sources de premier rang (agences nationales, ACLED,
Crisis Group, ISS) dont la seule route est une requête Google News ? Leur
trouver un flux natif est la réponse qui rend la note à ce qu'elle mesure.

**L'éditeur a dit oui le soir même, et la sonde a rendu douze flux.** Même
méthode que pour les médias locaux : emplacements RSS usuels et
auto-découverte, avec `curl`, sur les cinquante domaines. Douze flux natifs
vivants, tous avec des articles du jour : AIB, AMAP (la vraie agence est
`amap.ml` ; l'accueil du registre pointait sur Maliweb), Radio Okapi, SIG
Burkina, AIP, Daily Monitor (`/rss.xml`, l'ancien `/uganda/rss` était
mort), ATOP, FrontPageAfrica, AGP Gabon, AMI, KNA, Parlement CEDEAO. Le
cliquet descend de **26 à 21** : GA, LR, MR, TG et CD sortent de la source
unique.

Ce qui n'a pas été basculé, et pourquoi :

- **Punch** : son flux natif répond d'ici, mais c'est l'adresse exacte qui
  a produit zéro article sur huit caches publiés depuis GitHub. Le remettre
  serait remettre l'état mesuré mort.
- **Crisis Group** : deux flux, l'un mélange des titres de suivi
  (« Washington 27 August 2026 #3 »), l'autre écrit ses dates en toutes
  lettres (« Friday, August 28, 2026 - 12:46 »), que `new Date()` refuse.
  Il faudrait un analyseur de date de plus pour une seule source
  internationale.
- **Union africaine** : `au.int/rss.xml` n'a rien publié depuis mai 2025.
- **Cinq requêtes doublonnent un flux natif déjà lu** : Koaci, L'Infodrome,
  Abidjan.net, ACLED, ISS. Les retirer est une décision de registre.
- **Le reste** : défi Cloudflare (Sudan Tribune, Nation, Herald, Igihe, MAP,
  MENA, L'Express, ABP, SNA, APA), ou aucun flux trouvé (APS, ENA, ANGOP,
  i24, Graphic, présidences et assemblée du Sénégal), ou site injoignable
  d'ici (TAP, certificat ; AGuinée, NAMPA, présidence ivoirienne).

AMI et KNA répondent en quarante secondes deux fois sur trois : ils
retomberont peut-être en veille. Ce n'est pas pire qu'une requête Google
News muette, et la prochaine collecte le mesure.

**Mesuré sur la collecte n° 851, la première après la bascule.** Huit des
douze produisent depuis GitHub : AMAP 9 articles, Radio Okapi 9, Daily
Monitor 12, AGP Gabon 8, SIG Burkina 3, AIB 1, AIP 1, ATOP 1 — 44 articles,
13 au-dessus du normal, le plus frais à douze minutes. Quatre ne donnent
rien : AMI et KNA (les deux lents), FrontPageAfrica (flux vivant d'ici,
muet depuis le runner), Parlement CEDEAO (rien publié depuis juin). Le
cache passe de 1 412 à 1 522 articles ; les Comores en sortent, non à
cause de la bascule mais parce que leur dernier article a vieilli hors
fenêtre.

**Et la même collecte a fait passer trois pays au rouge sur un seul
article chacun.** `calcAlertScore` rejoué hors ligne sur le cache publié,
pays par pays :

| Pays | Socle vérifié + facteurs | Ce qui ajoute le dernier point |
|---|---:|---|
| Centrafrique | 13 | « Fraude alimentaire : à Bangui, des consommateurs dénoncent des produits frelatés » (élevé) |
| Niger | 13 | « Santé militaire dans l'espace AES : le médecin-colonel … prend les rênes » (élevé, congrès de médecine) |
| Ouganda | 12 | « Bishop Suubi, leaders link domestic violence to school dropouts at Bugiri wedding » (élevé, mot « violence ») + un portrait de Jeune Afrique (élevé, mot « menace ») |

Le seuil du rouge est 14. Six pays ont un socle à 12 ou 13 — CF MZ NE SS
CM UG — et **n'importe quel article classé élevé par une source à 70 les
fait basculer**, recoupé ou non. `borneRougeVerifie` ne joue pas : le
socle est déjà marron, c'est le cas qu'elle autorise. La collecte change
le niveau de 7 pays sur 54 ce soir-là ; les trois passages au rouge
tiennent tous à un titre qui n'est pas un incident. La question posée à
l'éditeur : le point qui fait franchir le rouge peut-il venir d'un article
seul, ou doit-il être recoupé ou critique ? Effet mesuré de la seconde
règle sur ce cache : rouge 8 → 5, rien d'autre ne bouge.

**L'éditeur a tranché le soir même : recoupé ou critique.** La règle est
`borneRougeRecoupe`, dans le noyau à côté de `borneRougeVerifie` : quand le
socle ne place pas déjà le pays au rouge, le rouge automatique exige qu'au
moins un signal du jour soit recoupé par une seconde source (fusion au
dédoublonnage) ou classé critique — un critique n'entre dans
`getLiveAlertEvents` que corroboré. Chaque signal live porte désormais
`recoupe` et `niveauArticle`, parce que `verified` y est un drapeau
d'affichage forcé à `false`. Rejeu de la vraie page sur le cache publié,
avant et après : **CF, NE et UG reviennent au marron, aucun autre pays ne
bouge**, et `motifPlafond` dit pourquoi. `tableau-niveaux.js` mesure « au
repos », live à zéro : il ne peut pas voir cette règle, c'est le rejeu sur
un cache publié qui la mesure (`scripts/tableau-niveaux.js` reste la
référence pour tout ce qui touche au socle).

**Les cinq requêtes en doublon sont gardées**, décision d'éditeur du même
soir (Koaci, L'Infodrome, Abidjan.net, ACLED, ISS) : elles ne coûtent
qu'une requête par collecte et n'apportent que le bonus historique.

**Un prénom n'est pas un pays.** « Anicet Ekanè - Son dernier combat
politique pour Kamto », article camerounais dont le corps commence par
« Maurice Kamto a choisi le Manidem », était rattaché à l'**île Maurice**,
ville Port-Louis, classé élevé, et faisait passer l'île de jaune à orange.
Masque `maurice kamto` dans `TERMES_AMBIGUS_MASQUES`, test vu tomber sans
le masque.

---

## Le même fait en trois langues

`articlesSontDoublons` compare les mots significatifs des titres. Entre deux
langues il n'y en a aucun de commun : « 25 tuées dans un accident de bus »,
« Bus crash kills 25 », « Acidente de autocarro faz 25 mortos ». Mesure du
06/09/2026 sur le cache publié : **l'accident de Fogo (Cap-Vert) y figurait
cinq fois**, dont trois au niveau élevé, et aucune paire n'était reconnue.

Le pont, dans le noyau (`memeEvenementEntreLangues`), n'est pas une
traduction. Deux titres sont rapprochés s'ils portent **le même nombre** —
un bilan, jamais une année — **et un mot de la même famille d'événement**,
les familles étant douze courtes listes de synonymes en trois langues
(`FAMILLES_EVENEMENT`). Le nombre seul serait trop faible, la famille seule
aussi ; les deux, dans le même pays et la même fenêtre, ne désignent qu'un
fait.

Effet mesuré sur deux caches publiés : 0 → 6 paires reconnues (les quatre
articles de Fogo se replient en un), 0 → 5 (Fogo à nouveau, plus un incendie
en Indonésie en deux langues). **Chaque nouvelle fusion a été relue.**

**La limite, à garder en tête** : un article de *suivi* qui reprend le bilan —
« deux jours de deuil national pour les 25 victimes » — est replié avec
l'accident. Les funérailles, sans chiffre, restent un article à part, et un
test l'exige. C'est un arbitrage : un doublon gardé coûte moins qu'un fait
effacé, mais un suivi replié n'est pas effacé, il corrobore. Si un jour un
suivi doit rester visible, c'est cette règle qu'il faut affiner, pas retirer.

**La trace des fusions s'allongeait sans fin.** Le cache partagé est
refusionné à chaque cycle avec les articles frais, qui portent les mêmes
identifiants : le même repli se rejouait à chaque passage et `_fusionnes`
grossissait. Mesure du 07/09/2026 sur le cache publié : **372 traces pour
46 articles distincts**, 28 fois le même titre, 98 Ko sur 1,4 Mo. Défaut
préexistant, vu seulement en relisant les fusions du pont. Un repli déjà
tracé ne se note plus une seconde fois ; un test rejoue deux cycles.

La garde à l'ajout ne suffisait pas : après elle, **60 répétitions
subsistaient, toutes héritées**, sur six articles dont le jumeau ne revient
plus dans le flux — jamais refusionnés, donc jamais retouchés. La trace de
tous les articles est normalisée à l'entrée de `dedupliquerArticles`, à
chaque cycle. Mesurer après chaque étape, pas seulement après la première.

**Et le sport a des trous de vocabulaire, pas de règle.** `estContenuSportif`
existait et classait bien en « sport » ; deux titres sont passés en critique
parce qu'aucun de leurs mots n'était dans la liste — « Coupe de la
Confédération », « CAN U20 », « handball », « s'incline face ». Les
compétitions continentales de clubs, les catégories d'âge et les sports
collectifs hors football manquaient. Quand un match remonte en alerte,
chercher le mot manquant, pas une nouvelle règle.

---


## Le même fait, lu dans la langue de l'écran — 19/12/2026

Demande de YORO : « éviter les doublons, répétitions d'actu sous plusieurs
sources ». Mesure sur le cache partagé réel du 19/12 (5 888 actus, exporté par
un workflow temporaire, le bac à sable n'atteignant pas Firestore) : **aucune**
paire en double sur les titres d'origine, mais l'utilisateur lit les titres
**traduits** (`a.tr`, écrits par le job). Une fois traduits, une centaine de
cartes répétaient un fait déjà affiché (Arsenal × 3, l'EFCC et Omokore × 3,
les inondations de Dar es Salaam en anglais et en français).

- `articlesSontDoublonsLus` (noyau) applique la **même** règle
  (`articlesSontDoublons`) aux titres traduits, langue par langue. Aucun seuil
  n'est assoupli. Une traduction ratée ne compte pas (`titreLuUtilisable` :
  20 caractères et deux mots porteurs de sens — le cache contenait « N »
  comme traduction de « N'Djaména : … »).
- Au repli, `dedupliquerArticles` garde la version **la plus grave**, puis la
  source la mieux notée (avant : la source seule). Sans cela, « Les
  inondations font cinq morts à Dar es-Salaam » (critique) disparaissait sous
  la version anglaise classée normale.
- Rejeu de la vraie page sur le cache du 19/12 à 15 h 34
  (`scripts/mesure-doublons-niveaux.js`, main puis branche, même horloge) :
  5 701 → 5 606 cartes, « Confirmé » 407 → 461, **aucun niveau ni score pays
  ne change**. 617 → 1 362 ms pour tout le cache (job seulement : la page ne
  redédoublonne pas le cache à la lecture). Relecture des 103 replis du cache
  brut : 4 à 6 discutables (Koweït / Gambie « réaffirme son soutien », avant-
  match / résultat), le reste juste.
- **Écarté** : rapprocher des titres seulement voisins (similarité pondérée,
  résumés) — 90 % de justes au mieux sur 107 paires relues, trop pour un
  produit de sûreté. Écarté aussi le regroupement « en chaîne » (A≈B≈C) :
  il mêlait l'annonce d'un match et son annulation. Les doublons **entre
  pays** (Lampedusa sous TN, MA, TD, LY…) ne sont pas repliés : le fait
  disparaîtrait de la vue d'un pays ; règle stricte mesurée à ~85-93 % de
  justes sur 84 paires.
- `scripts/test/doublons-traductions.test.js` (4, vus échouer sur `main`).

## Par où commencer la revue du socle

`revue-socle.js` transforme « relire les 172 incidents » en liste ordonnée,
à partir du dernier instantané archivé : niveau affiché × ancienneté du socle
× part du socle dans le score, atténué de moitié si la collecte apporte
quelque chose.

Au 02/09/2026 : **33 pays sur 54** ont leur incident vérifié le plus récent à
plus de soixante jours. En tête, la Somalie — **marron, 332 jours, 96 % du
score porté par le socle, aucun apport de la collecte**.

Un pays au vert sort toujours de la liste : c'est le seul niveau où une donnée
périmée ne peut pas produire de faux négatif visible.

**Et `incidents-porteurs.js` réduit le volume.** Il retire chaque incident un
par un et redemande son niveau à la page : si le pays descend d'un cran,
l'incident *porte* le niveau. Sinon il s'ajoute à un socle déjà suffisant, et
le relire ne changerait rien à ce que voit l'utilisateur.

Mesure du 02/09/2026 : **70 incidents sur 172 sont porteurs**, et **36 d'entre
eux ont plus de 180 jours** ou une date non analysable. Les 102 autres peuvent
attendre. C'est ce qui fait passer « relire 172 incidents » à une liste qu'un
analyste peut finir.

Le triage vit dans `scripts/lib/priorisation.js` (`triageIncident`) et une
date illisible y compte comme **ancienne** : on ne sait pas, donc on regarde.
La traiter comme récente ferait disparaître de la liste les incidents les
moins bien saisis — exactement ceux qui méritent un œil.

---

## Trois cliquets de plus, même forme

| Contrôle | Ce qu'il refuse |
|---|---|
| `scripts/test/tri.test.js` | deux entrées du registre `SRCS` sur le même flux |
| `scripts/test/langue.test.js` | un bouton ou un champ du HTML statique sans accroche `data-i18n` / `data-i18n-ph` |
| `verifier-pages-legales.js` | une page légale incomplète sans `noindex` — Pages la sert, liée ou non |

Les quatre bibliothèques d'export (Word, Excel, PowerPoint, PDF, 2,37 Mo)
se chargent au premier clic via `chargerBibliotheque()`, jamais au démarrage ;
un test l'interdit. SheetJS vient de `cdn.sheetjs.com` (autorisé dans la
CSP) parce que les versions corrigées n'existent pas sur npm.

## L'audit d'interface du 07/09/2026

Première mesure de l'interface **rendue** — page servie localement dans
Chromium, DOM après rendu, trois largeurs. Ce que les contrôles existants ne
regardaient pas.

**L'écran annonçait « 12h » alors que la fenêtre en vaut 36.** Trente-deux
étiquettes : le compteur du Flux, la tuile « Pays couverts », les états
vides, les titres des fenêtres ouvertes depuis les tuiles, la marque
`paysMuet` (« depuis 12 h »), le badge de survenance (« ⚠ plus de 12h », qui
se déclenche à 36 h) — et les rapports exportés en PDF, Word et PowerPoint :
« ÉVÉNEMENTS DES DERNIÈRES 12 HEURES », envoyés aux clients. Seule la tuile
« Actus /Xh » avait été recalée en septembre, **parce qu'elle seule avait un
test**. Le français mentait là où l'anglais disait vrai (`note_flux` : « 12
dernières heures » contre « the last 36 hours »).

`libelleFenetre()` / `libelleFenetreCourt()` dérivent la durée de la
constante ; les textes traduisibles portent `{h}` / `{hc}`, substitués au
rendu ; le HTML statique porte `data-fenetre-h`. Un test refuse toute durée
d'actualité écrite en dur, avec trois exceptions justifiées : la fenêtre
propre à `getLiveAlertEvents` (12 h, volontairement plus courte), le badge
« -12H » (qui dit vrai), et la validité de l'essai gratuit.

**Un « a » collé devant une déclaration faisait disparaître le vert.** Ligne
100 : `a--g:#0F4F2A`. Déclaration invalide, donc `--g` n'existait pas dans le
thème clair — le thème sombre, lui, le définissait. Quatorze usages sans
valeur de repli : la propriété était abandonnée sans un mot. Cinq autres
jetons étaient lus sans être déclarés, avec des replis pris à une **autre
palette** : `var(--rouge,#b3261e)` et `var(--vert,#2e7d32)` coloraient les
flèches de tendance, `var(--acc,#2563eb)` un lien, et `var(--surface)`
n'avait aucun repli. C'est la panne décrite dans `scripts/lib/contraste.js`,
en pire.

**Nuance à garder :** j'avais d'abord annoncé que le compteur « Recoupés »
s'affichait en noir. Le jeton était bien indéfini — mesuré dans le
navigateur — mais ce compteur-là vit dans une bande repliée par défaut, et
Chromium ne recalcule pas les styles d'un sous-arbre `display:none`. La
mesure valable est celle du témoin : `color:var(--g)` rendait le noir hérité
avant, `#0F4F2A` après.

**117 textes sous le seuil AA, jamais mesurés.** Le contrôle d'interface ne
regardait que les *noms* accessibles. Le gris secondaire `#718096` (une
centaine d'usages) plafonnait à 4,02 sur blanc et 3,41 sur le fond de page ;
le jaune de gravité `#CA8A04` tombait à 2,49 — une couleur d'**alerte**,
portée par le nombre « pays en tension ». Corrigés : `--lg` → `#5D6B7E`, et
`--j-txt:#854D0E` pour le jaune **en texte** seulement — la pastille et le
fond gardent `#CA8A04`, qui est la signature du niveau. `NIV.jaune` portait
déjà cette variante texte. Mesure : **117 → 0**.

**On ne pouvait pas changer de module sans souris.** Parcours réel à la
touche Tab : quatorze arrêts, aucun n'était un onglet. Les huit modules sont
des `<div onclick>`. Sur 130 éléments cliquables, 118 étaient invisibles au
clavier. Le cliquet d'accessibilité était vert pendant ce temps : il mesure
les noms accessibles des champs, une propriété plus étroite que la
pilotabilité. **Il ne mentait pas, il mesurait autre chose** — c'est la leçon
à retenir de ce cliquet-là.

La barre devient `role="tablist"`, chaque module `role="tab"` avec
`aria-selected` et un **tabindex glissant** : un seul arrêt de tabulation,
les flèches circulent dedans, Entrée active. Trente-six liens écrits en
`<span onclick>` reçoivent `role="button"` et `tabindex`. Dette : **118 →
61**, presque tous des cartes conteneurs. Elle descend en convertissant une
action qui compte, jamais en posant un `tabindex` sur tout : faire de chaque
carte un arrêt rendrait le parcours inutilisable, une régression pour la
personne qu'on prétend aider.

**Une largeur d'écran ne dit pas si une barre déborde.** À 768 px la barre
mesurait 823 px, « Tableau de bord » était hors champ, et les flèches
restaient cachées parce que leur règle vit dans `@media (max-width:760px)`.
`majDebordementOnglets()` mesure `scrollWidth` contre `clientWidth` ; la
règle l'emporte sur les modes forcés, parce qu'une barre qui déborde doit
montrer la sortie.

### Trois cliquets de plus, mesurés sur le DOM rendu

`verifier-accessibilite-interface.js` en porte désormais trois, tous mesurés
après rendu et jamais sur le fichier source :

| Cliquet | Valeur | Ce qu'il refuse |
|---|---:|---|
| `PLAFOND_CHAMPS_SANS_NOM` | 0 | un champ sans nom accessible |
| `PLAFOND_TEXTES_SOUS_CONTRASTE` | 0 | un texte sous le seuil AA |
| `PLAFOND_CLIQUABLES_SANS_CLAVIER` | 61 | un cliquable de plus hors de portée du clavier |

Plus une règle sans plafond : **aucun onglet de module ne peut sortir de
portée du clavier**. Vus échouer sur la version cassée — 104 textes sous le
seuil, code de sortie 1.

### Ce qui n'a pas été touché, et pourquoi

- **343 px de bandeaux avant le premier contenu sur un téléphone** (41 % de
  l'écran), dont 175 px pour le bandeau d'explication de la collecte. Il
  porte déjà une croix qui mémorise le renvoi ; réduire son contenu est une
  décision éditoriale.
- **180 textes sous 10 px**, les trois tailles dominantes étant 9, 9,5 et
  8,5 px. Remonter l'échelle typographique change la densité de toutes les
  vues : c'est un arbitrage, pas un correctif.
- **Pas d'échelle d'espacement** : 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
  16, 20, 24, 28, 36 et 40 px — tous les nombres. Chaque écran a été réglé à
  la main.
- **Les 172 incidents saisis n'ont pas d'accents** (« Attaque signalee
  convoi logistique axe Kaya-Dori »). C'est de la donnée, pas du code.
- **La vue Alertes répète le même avertissement de quarante mots sur chaque
  carte**, affiche « Aggravants : 7 » puis « Facteurs : 7 » — même nombre,
  deux noms — et « RSS applique: 0/0 », qui ne veut rien dire pour un
  lecteur. Pendant ce temps ce qui distingue les pays rouges (87,5 / 86,5 /
  85,3 / 84) est en 9 px et « ROUGE » est répété cinq fois par carte.

---

## La refonte visuelle du 21/09/2026 : amplifier l'identité existante

L'audit du même soir (sécurité / marketing / design) jugeait le design « trop
classique ». Deux éléments d'identité existaient déjà, choisis lors du 3ᵉ
rebranding (« Horizon Cobalt & Bronze »), mais quasi invisibles à l'usage :
`--font-serif` (3 usages réels sur 20 900 lignes, tous dans des wordmarks) et
l'accent bronze `--sig` (1 seul usage, sur une balise de thème). La refonte
n'invente donc pas une nouvelle palette — elle amplifie une identité déjà
tranchée mais sous-employée.

**Un mockup séparé, comparé avant de toucher au fichier servi.** Deux
artboards (`Connexion`, `Tableau de bord`) ont d'abord été construits comme
Artifact, en fond sombre par défaut. Confronté au `:root` du fichier réel, qui
porte une consigne explicite — pas de fond très sombre par défaut — l'écart a
été posé à l'éditeur plutôt que tranché seul : le thème clair reste celui par
défaut. Seules les idées typographiques et de hiérarchie du mockup passent en
production, pas sa palette sombre en tant que défaut.

**Premier incrément, scope volontairement restreint au tableau de bord.**
Deux changements dans `renderDashboard()` :

- Les tuiles pays du cartogramme (`zonePanel()`, dans `cartogramme()`)
  passent d'un fond simplement teinté par le niveau à une carte blanche,
  bordure supérieure colorée, ombre portée, score en 17px mono, et surtout un
  **nom de niveau en toutes lettres** (`NIV[s.key].sous` — Stable / Modéré /
  Élevé / Critique / Grave), absent jusqu'ici : seule la couleur portait le
  niveau, ce qui ne sert à rien pour un lecteur qui la distingue mal.
- L'en-tête « Carte régionale des risques » (et ses variantes Radar / Profil)
  passe en `var(--font-serif)`, seul vrai usage de titre de section avec ce
  traitement — l'étiquette « TABLEAU DE BORD » en tout-petit-capitales n'y
  passe pas, le serif y nuirait à la lisibilité plutôt que d'aider.

**`marqueSilence(s.cy)` a changé de voisin dans la tuile**, pas de rôle : elle
s'affiche désormais à côté du nom du niveau plutôt qu'à côté du score. Le
test `la marque est cablee dans la tuile du cartogramme`
(`scripts/test/silence.test.js`) vérifiait l'ancienne adjacence par une
regex exacte ; il a été mis à jour pour vérifier la nouvelle, pas supprimé —
c'est le genre de test qui doit casser bruyamment si `marqueSilence` disparaît
de la tuile, casser au premier remaniement de mise en page n'est pas une
raison de l'affaiblir.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`, et une capture
Playwright du tableau de bord rendu (thème clair, jeton collecteur) comparée
à la version d'avant.

**Deuxième incrément : le Flux.** Un seul changement, volontairement
minuscule : le bandeau diviseur par pays (visible en mode « Tous les pays »,
`renderFeed()`, ligne ~11385) passe le nom du pays en `var(--font-serif)` —
le seul autre vrai « titre de section » du Flux, au même rang que l'en-tête
du cartogramme. Les titres d'actu eux-mêmes (`.atit`) n'ont **pas** été
touchés.

**Ce qui a été vérifié avant de ne pas y toucher, et pourquoi c'est
important à noter.** `.atit`/`.asum`/`.rtg` sont déclarés deux fois dans la
feuille de style : une première fois ligne 568 (13px/700), une seconde ligne
1670, sous le commentaire « Titre des cartes » et avec `!important` sur
chaque propriété. Les deux ont la même spécificité ; à spécificité égale
c'est la déclaration la plus tardive dans le fichier qui l'emporte, donc
c'est la seconde qui régit réellement l'écran — mesuré par style calculé
dans Chromium (12,5px/600/IBM Plex Sans), pas supposé. Le commentaire laisse
penser qu'elle vise `.acard` (les cartes KPI/Alertes) ; en réalité `.atit`
n'est utilisé nulle part dans du `.acard`, seulement dans les cartes `.art`
du Flux et de la mini-liste « Articles source » de Géopolitique — c'est donc
bien le Flux qu'elle régit, sous un commentaire qui décrit autre chose.
Retenu comme **lecture plausible plutôt que bug tranché** : alléger le poids
d'un titre répété plusieurs centaines de fois à l'écran est un choix de
densité défendable, pas forcément un accident. N'a donc pas été « corrigé »
sans arbitrage — seulement mesuré et écrit ici, pour que la prochaine passe
sur le Flux parte de l'état réel plutôt que du commentaire trompeur.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`, et le Flux rendu
avec le cache réel du 20/09 injecté dans `ALL` (la collecte réelle est
inatteignable depuis ce bac à sable — voir « Contraintes de cet
environnement d'exécution »).

**Troisième incrément : les Alertes.** Deux changements dans `v-alertes`
(HTML statique) : le titre « Module Niveau d'Alerte Sûreté » et l'en-tête
« Tableau récapitulatif — Niveaux d'alerte par pays » passent tous les deux
en `var(--font-serif)` — mêmes titres de section que le tableau de bord et
le Flux, même traitement.

**Et un troisième changement, hors typographie mais découvert en lisant
`renderAlertCard` pour ce pass.** Chaque fiche pays affichait une ligne de
debug interne, inconditionnelle (`score.debug` est toujours renseigné, le
`?:` qui semblait la gater ne gate donc jamais rien) : `Verifies: X | RSS
applique: Y/Z | Facteurs: N`. C'est exactement les deux défauts nommés dans
l'audit du 07/09/2026 (« Ce qui n'a pas été touché, et pourquoi ») :
`RSS applique: 0/0` illisible pour un lecteur, et `Facteurs: N` qui
redouble — même valeur, `score.debug.specials` n'étant que
`score.specialScore` recopié — le « Aggravants : N » déjà affiché juste
au-dessus dans la bande de score. Contrairement aux autres points de cette
liste, celui-ci n'avait pas de justification éditoriale associée dans
CLAUDE.md : ligne supprimée du rendu de la carte. L'objet `score.debug`
reste en place (rien d'autre n'en dépendait, vérifié par recherche dans
`scripts/test/`) — seul son affichage dans la carte disparaît.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`, et les 54 fiches
pays rendues avec le cache réel du 20/09 injecté dans `ALL` (`recalcAlertes()`
appelé directement, `switchView` seul ne suffit pas à peupler la grille dans
ce contexte de test).

**Ce qui reste hors scope** : la répétition « ROUGE » (badge + libellé) et le
9 px qui distingue les scores les plus élevés, tous deux nommés dans l'audit
du 07/09/2026, n'ont pas été repris ici — ce sont des questions de hiérarchie
visuelle de la carte, pas d'amplification de l'identité, et elles mériteraient
leur propre passage mesuré plutôt qu'un ajout à celui-ci. Agenda,
Géopolitique, Synthèse et Rapports n'ont pas non plus été touchés.

**Quatrième incrément : l'Agenda.** Trois titres, tous de vrais moments de
« masthead » plutôt que des étiquettes structurelles, passent en
`var(--font-serif)` :

- Le titre de module « Agenda sûreté — [zone] » (`#agTitreZone`, mis à jour
  dynamiquement par `renderAgenda()` — c'est un attribut `style`, pas la
  classe `.ag-tt` partagée avec `#geoTitre` de Géopolitique, pour ne pas
  faire déborder ce changement sur un module qui n'est pas encore passé).
- Le libellé mois de la vue Calendrier (« Septembre 2026 »,
  `renderAgendaCalendrierHtml`).
- Le libellé année de la vue Année (« 2026 », `renderAgendaAnneeHtml`).

Les en-têtes de section internes (« ÉVÉNEMENTS PASSÉS DE 2026 », les
étiquettes de statut EN COURS/URGENT/PLANIFIÉ) restent en petites capitales
sans-serif — même logique que la tuile « TABLEAU DE BORD » et les libellés
de ville du Flux : ce sont des repères de structure, pas des titres.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`, et les trois vues
(liste, calendrier, année) rendues avec le cache réel du 20/09 injecté dans
`ALL` (105 événements dérivés via `articleVersAgenda`).

**Cinquième incrément : la Géopolitique.** Un seul changement : le titre de
module `#geoTitre` passe en `var(--font-serif)`, via un attribut `style`
propre (même raison que pour `#agTitreZone` : la classe `.ag-tt` est
partagée entre les deux titres, seul celui du module en cours de passage
doit changer). `#geoTitre` sert aussi bien à l'aperçu (« Géopolitique ») qu'à
la fiche d'un pays sélectionné (« Géopolitique — 🇨🇫 Centrafrique »,
texte remplacé par `childNodes[0].nodeValue`, jamais l'attribut `style`) : le
changement couvre donc les deux vues sans édition supplémentaire.

Pas d'autre section de ce module ne s'y prêtait : les libellés restants
(« PUBLICATIONS GÉOPOLITIQUES — SOURCES OUVERTES & GRATUITES », « ARTICLES
SOURCE », les cartes-thème dans `genererAnalyseGeopolitique`) sont soit des
petites capitales structurelles, soit des cartes de contenu répétées — même
distinction que dans les quatre incréments précédents.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`, et les deux vues
(aperçu et détail pays) rendues avec le cache réel du 20/09 injecté dans
`ALL`.

**Sixième incrément : la Synthèse** (module interne « analyse »,
`id="v-analyse"` — le nom d'affichage a changé sans que l'id ni les
identifiants JS suivent). Un seul changement, mais le plus net des six :
`.sy-tt`, le titre de la page de couverture du rapport (« Synthèse
sécuritaire — [zone] »), passe en `var(--font-serif)`. Classe éditée
directement (un seul usage dans tout le fichier, contrairement à `.ag-tt`
partagée entre Agenda et Géopolitique) plutôt qu'un attribut `style`.

C'est le bloc `.sy-cv` qui s'en rapproche le plus d'une vraie couverture de
rapport dans toute l'appli : une étiquette d'usage restreint au-dessus, le
titre, la date, puis les compteurs critiques/élevés/sources — la mesure
avant/après est nette, le titre se détache maintenant clairement de
l'étiquette au-dessus et des sections en dessous, plutôt que de n'être
qu'une ligne plus grosse dans la même famille sans-serif. `.sy-tg`
(étiquette d'usage restreint, petites capitales) et `.sy-shd` (en-têtes de
catégorie — Situation sécuritaire, Axe humanitaire, Pouls réseaux
sociaux...) restent sans-serif, même distinction que partout ailleurs.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`, et la synthèse
rendue avec le cache réel du 20/09 injecté dans `ALL` (`updSynthese()`
appelé directement après `switchView('analyse', ...)` — le nom de vue
interne, pas le libellé affiché).

**Septième et dernier incrément : les Rapports.** Le titre de module
« Rapports & exports » (static HTML, sans id, pas de classe partagée) passe
en `var(--font-serif)`.

**Et une trouvaille qui referme la boucle plutôt que d'ouvrir un nouveau
chantier.** En cherchant s'il existait, comme pour la Synthèse, un vrai
« masthead » de couverture à amplifier dans ce module, il s'est avéré que
les documents générés pour impression/aperçu (`_apPageWrap`, utilisée par
Flux/Agenda/Alertes/Rapport complet, et son équivalent autonome
`_buildRapportSyntheseHTML`) importent **déjà** Source Serif 4 depuis
Google Fonts et l'utilisent pour leur `<h1>` (40px/800) et leurs chiffres
de synthèse (32px/700) — cohérent avec `--sig`/`--font-serif`, mais écrit
indépendamment, avant cette série d'incréments. Les documents exportés
(Word/PDF/PowerPoint envoyés aux clients) étaient donc déjà à l'identité
cible ; c'est l'interface live qui était en retard, exactement ce que ces
sept incréments viennent de rattraper. Rien à changer côté export.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`, et le module
rendu avec le cache réel du 20/09 injecté dans `ALL`.

**Bilan des sept incréments (21/09/2026).** Tableau de bord, Flux, Alertes,
Agenda, Géopolitique, Synthèse, Rapports — chaque titre de section réel
amplifie maintenant `var(--font-serif)`, jamais les petites capitales
structurelles ni les titres d'articles/cartes répétés en liste, cette
distinction étant tenue identique d'un module à l'autre. Un seul effet de
bord trouvé et corrigé en cours de route, documenté à son incrément : la
ligne de debug qui fuitait dans chaque fiche d'alerte (3/N) — le reste de
chaque passage s'est limité à la typographie. Aucun test cassé sur les sept
commits ; deux points restent volontairement écrits ici plutôt que corrigés
sans arbitrage éditorial (la répétition « ROUGE » et le score en 9px des
Alertes ; le fait que `.atit` du Flux soit piloté par une règle plus tardive
que celle qu'on lit en premier dans le fichier).

---

## L'identité d'envoi manquait aussi dans les rapports bureautiques

Suite du correctif du 21/09/2026 sur le format image (voir « L'identité
d'envoi ignorée par le format image ») : le menu de partage du module
Rapports propose *toujours* « Signer en tant que » (contrairement au partage
d'une actu, où il ne s'affiche qu'à partir de 2 identités configurées — un
rapport partagé au nom d'une organisation doit pouvoir préciser qui l'envoie
même avec une seule identité renseignée). Mais `_partageIdentiteChoisie`,
posée par `envoyerRapportCanal()` avant de générer le document, n'était lue
nulle part dans les cinq générateurs de document : `exportWord`, `exportPDF`,
`exportPPTX`, `_apPageWrap` (aperçu HTML de Flux/Agenda/Alertes/Rapport
complet) et `_buildRapportSyntheseHTML` (aperçu HTML de la Synthèse)
n'affichaient tous que `nomMarqueActuelle()` — le nom de *marque*, jamais
l'identité choisie pour ce partage précis. Un utilisateur choisissant
« Jean Dupont » voyait ce choix appliqué à l'image mais disparaître
silencieusement dès qu'il téléchargeait un Word, un PDF, un PowerPoint ou un
aperçu imprimable.

`identiteEnvoiActuelle()` est désormais lue dans les cinq, toujours en
**suffixe** du pied de page ou du bandeau de date/créneau existant, jamais à
la place de la marque : « Généré le [date] · Partagé par [identité] » (PDF
tronqué à 28 caractères, seul format à dessiner ce bandeau à position fixe
sans retour à la ligne — les autres sont en flux HTML/Word et absorbent
naturellement un nom plus long). Dans le PowerPoint, l'auteur du fichier
(métadonnée « Propriétés ») porte l'identité plutôt que la marque — la
Société (`pres.company`), elle, reste la marque, comme le veut la
convention Word/PowerPoint habituelle.

**Trouvée en même temps, sans lien avec l'identité :** la diapositive de
couverture du PowerPoint écrivait `'SentiqS'` en dur au lieu d'appeler
`nomMarqueActuelle()` — seul endroit du fichier où une marque personnalisée
restait ignorée alors que Word/PDF/l'aperçu HTML l'affichent tous
correctement. Corrigé au même endroit.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`, et les deux
aperçus HTML (Flux, Synthèse) ouverts dans Chromium avec deux identités
configurées — le texte généré contient bien « Partagé par Jean Dupont ».
Word/PDF/PowerPoint n'ont pas pu être exécutés dans ce bac à sable (leurs
bibliothèques — docx.js, pdf-lib, pptxgenjs — se chargent depuis
`cdn.jsdelivr.net`/`cdn.sheetjs.com`, injoignables ici, voir « Contraintes de
cet environnement d'exécution ») : le correctif y est strictement le même
motif, déjà prouvé sur les deux formats testables.

**Trouvée en creusant la même zone, une deuxième adresse en clair.** Le
métadonnées Excel (`exportExcel`, onglet « Métadonnées ») portait
`_maskEmail('yorot225@gmail.com')` — une deuxième copie littérale de
l'adresse à côté de `SUPPORT_CONTACT_EMAIL`, exactement la duplication que
cette constante devait éviter (voir « L'adresse de l'administrateur ne vit
plus dans le code servi »). Remplacée par `_maskEmail(SUPPORT_CONTACT_EMAIL)`.
Une troisième copie vivait dans le lien de contact du bandeau de pied de
page (HTML statique, avant tout script) : l'élément porte désormais un id
et son `href`/texte sont synchronisés depuis `SUPPORT_CONTACT_EMAIL` au
chargement, pour qu'un changement de cette constante se propage partout —
c'était tout l'intérêt de l'avoir isolée.

---

## Des rapports qui ne parlent au nom de personne — 18/12/2026

Demande de YORO : « Audite les rapports pour rendre impersonnel et offrir la
possibilité de préciser les identités d'envoi, logo… ». Ce que l'audit a
trouvé et corrigé :

- **Le récit de la note de risques** disait « SentiqS a relevé N faits »,
  « Niveau d'alerte SentiqS », « faits collectés par SentiqS », et renvoyait
  deux fois « à valider par l'analyste ». Il dit maintenant « N faits
  relevés », « Niveau d'alerte », « à valider avant diffusion ». Même
  correction dans la Présentation 1 et le rapport mensuel
  (`redaction-grsci.js`), et dans la diapositive Méthodologie du PowerPoint
  (« veille RSS SentiqS » → « veille de N sources ouvertes »).
- **Trois identités d'institutions pré-remplies** (Direction de la Sûreté…)
  signaient les rapports d'un compte payant jamais personnalisé. Supprimées :
  sans enregistrement, `getMarquePerso()` rend `{}` et les documents portent
  la marque (SentiqS).
- **La mention de diffusion** (« Usage restreint — responsables sûreté »)
  était figée dans neuf endroits. Elle se choisit dans la carte
  « Présentation des documents » en tête du module Rapports
  (`mentionDiffusionActuelle()`, clé `sentiqs_mention_diffusion`) : liste,
  aucune, ou saisie libre (60 caractères). Sans choix, la mention historique
  reste : un compte qui ne touche à rien a les mêmes documents qu'avant.
  Ouverte à toutes les formules (réglage de présentation, pas de marque).
- **La Présentation 1** se signe comme la note : aucun nom (SentiqS), une
  identité enregistrée ou « Autre nom », pour toutes les formules ; le logo
  seulement sous un nom choisi et en offre payante.
- **Le rapport mensuel** n'impose plus la devise « veille de sûreté sur
  l'Afrique » en pied (`signature` vide par défaut).
- **Les bulletins pays** : « Ce que nous ne savons pas » devient « Limites de
  la veille ». L'assistant Veille active, qui est une conversation et pas un
  document, garde sa formule.

Non changé, volontairement : le nom, le logo et les identités d'envoi
s'enregistrent toujours dans Paramètres > Personnalisation de marque (offre
payante), la carte des Rapports les résume avec un lien ; la page MERCI du
modèle de la Présentation 1 (choix de YORO de garder le modèle) ; les noms
de fichiers téléchargés (`SentiqS_…`, `Note-risques-…`).
Tests : `scripts/test/rapports-neutres.test.js`, vus échouer sur l'ancien code.

---

## L'identité d'envoi se désigne désormais PAR MODULE de rapport

Demande explicite du 15/10/2026 : pouvoir désigner « avec précision, sur chaque
module » l'identité d'envoi, parmi les trois de Paramètres > Personnalisation
de marque. Jusque-là il n'existait qu'une identité *active* globale et le choix
ponctuel « Signer en tant que » du menu de partage, perdu après chaque envoi :
impossible de dire « la Synthèse part toujours sous la Cellule de Veille,
l'Agenda sous la Direction de la Sûreté ».

**Donnée.** `identitesModules` dans la personnalisation de marque
(`sentinel_marque_perso`) : `{ rapport_complet, flux, synthese, agenda,
sources, alertes }` → `1`/`2`/`3`, ou `0` (absent) = « identité active ». Les
six clés sont `MODULES_IDENTITE_ENVOI`. `identitesModulesMarquePerso(m)` les
normalise : une valeur invalide, ou qui pointe vers une identité *vidée*
depuis, redevient `0` — jamais une signature vide.

**Résolution — `identiteEnvoiActuelle(module)`**, dans cet ordre :

1. le choix explicite « Signer en tant que » fait *pour cet envoi* — mais
   **seulement pendant un partage lancé depuis le module Rapports**
   (`_rapportPartageEnCours`, posé par l'enveloppe `envoyerRapportCanal`) ;
2. l'identité désignée pour le module ;
3. l'identité active globale (comportement historique).

Sans `module` (partage d'une actu, d'une fiche pays), rien ne change.

**Piège évité : la fuite d'un ancien choix.** `_partageIdentiteChoisie` n'était
remise à zéro *qu'au début* de chaque envoi, jamais à la fin : partager une actu
en signant « Beta », puis exporter le Flux depuis sa barre d'export, signait le
Word « Beta ». D'où le drapeau `_rapportPartageEnCours` : hors d'un partage
Rapports, un export direct, un aperçu impression ou un rappel WhatsApp
programmé ignorent tout choix resté en mémoire et lisent la désignation du
module. `envoyerRapportCanal` est devenue une enveloppe `try/finally` autour de
`_envoyerRapportCanalInterne` : le choix est remis à zéro même si l'envoi échoue
ou est annulé (`AbortError`).

**Où chaque générateur la lit.** Tous reçoivent leur module : `exportWord(type)`,
`exportPPTX(type)`, `exportExcel(type)` (nouvelle ligne « Partagé par » dans
l'onglet Métadonnées — seul format bureautique à ne la porter nulle part),
`_apPageWrap(..., type)`, `_buildRapportSyntheseHTML` (`'synthese'`),
`genererImageRapportBlob(type)`. Le PDF passe par `_pdfBuilder`, hors de portée
de `type` : `exportPDF` pose `b.identiteEnvoi` et `bulletinHeader` le lit (repli
sur la résolution globale pour le guide d'utilisation, qui ne le pose pas).
`dlFile(blob, name, module)` retient le module du dernier document, pour que le
message d'accompagnement de son partage (`_docShareMessage`) soit signé de la
bonne identité. Le rappel WhatsApp programmé envoie la Synthèse : il annonce et
signe l'identité du module `synthese`.

**Interface.** Deux familles de listes, volontairement distinctes :
`[data-id-module]` (les six cartes du module Rapports + les barres d'export
Flux, Synthèse, Agenda) enregistre *immédiatement* — elles ne proposent que des
identités déjà enregistrées ; `[data-id-module-param]` (tableau de Paramètres)
s'enregistre avec « Enregistrer la personnalisation », car il propose aussi des
identités saisies mais pas encore enregistrées. `changerIdentiteModule` /
`renderIdentitesModules` / `renderIdentitesModulesParams` les resynchronisent
toutes. Le menu « Signer en tant que » d'un rapport pré-sélectionne l'identité
du module (`identiteParDefautModule`) au lieu de l'identité active ; le choisir
autrement ne vaut que pour cet envoi. Plan gratuit : listes masquées, aucune
identité signée (inchangé).

**Non couvert, volontairement :** le partage d'une actu du Flux et d'une fiche
pays (module Alertes) continuent d'utiliser « identité active + choix à
l'envoi » — la désignation par module ne s'applique qu'aux rapports. Le CSV n'a
aucun en-tête où loger une identité.

Vérifié : `npm test` (435/435, dont 28 dans `identite-module.test.js`, tous vus
échouer sur l'ancien code), les contrôles de la CI (syntaxe, i18n, accessibilité,
ressources, fumée), et un banc Chromium (46 contrôles) qui génère de **vrais**
Word, PDF et PowerPoint avec docx / pdf-lib / pptxgenjs servis en local et relit
la ligne « Partagé par » dans les fichiers — Synthèse « Service de
Renseignement », Agenda « Cellule de Veille Sécuritaire », Flux (non désigné)
« Direction de la Sûreté » ; choix explicite prioritaire puis remis à zéro ;
désignation orpheline supprimée quand son identité est vidée. Excel : SheetJS
0.20.3 est injoignable ici, la vérification a donc utilisé un double minimal de
`XLSX` qui capture les lignes de l'onglet « Métadonnées » — « Partagé par »
présent et correct par module, absent en plan gratuit, jamais de ligne vide.
Non vérifié avec la vraie bibliothèque.

---

## Le rail de navigation vertical du 21/09/2026

Demande explicite : passer les neuf onglets de modules (Flux, Recherche,
Synthèse, Agenda, Géopolitique, Rapports, Alertes, Tableau de bord,
Paramètres) d'une barre horizontale à un rail vertical, sans rien changer
au fonctionnement. `.nav-wrap` (jusque-là frère de `.layout`, tous deux
enfants directs de `<body>`) devient le premier enfant de `.layout`, à
côté de `.main` : `.layout{display:flex}` range les deux côte à côte sur
ordinateur, `.ntab` passe de `border-bottom` à `border-left` pour son
accent de sélection, et `clavierOnglets(ev)` gagne `ArrowDown`/`ArrowUp`
comme alias de `ArrowRight`/`ArrowLeft` — un rail vertical se parcourt
naturellement de haut en bas.

**Mobile reste inchangé, mais ça ne va pas de soi.** Le rail vertical est
scopé au bureau ; sur petit écran (`html:not(.force-web)`) et en mode
mobile forcé (`html.force-mobile`) une règle restaure explicitement
`.nav-wrap{flex-direction:row}` pour retrouver la barre horizontale du
haut. Un premier jet laissait `.layout{display:flex}` (donc **ligne**, pas
colonne) sur mobile aussi, avec `align-items:stretch` hérité : `.nav-wrap`,
qui n'a plus de largeur fixe sur mobile, se dimensionnait alors à son
contenu (861 px, neuf onglets côte à côte) au lieu de la largeur de
l'écran, et s'étirait sur toute la hauteur disponible (`align-items:stretch`
sur l'axe croisé d'une ligne, c'est la hauteur) — un immense bandeau vide
avec les onglets perdus au milieu, mesuré et vu à l'écran avant d'être
compris. Correctif : `.layout{flex-direction:column}` sur mobile
uniquement, pour que `.nav-wrap` redevienne une bande horizontale de
hauteur naturelle au-dessus de `.main`, comme avant le passage au rail.

**Le module plein écran cassait aussi, silencieusement au premier clic.**
`ouvrirModulePleinEcran()` déplaçait explicitement `.nav-wrap` ET `.layout`
(`document.querySelector('body > .nav-wrap')`) vers l'overlay, parce que
les deux étaient jusque-là des frères directs du `<body>`. Une fois
`.nav-wrap` imbriqué dans `.layout`, ce sélecteur ne trouvait plus rien —
`navWrap.parentNode` levait `Cannot read properties of null`, détecté par
Playwright, pas par les 403 tests (aucun ne couvrait cette fonctionnalité).
Simplifié plutôt que rafistolé : `.nav-wrap` étant maintenant le premier
enfant de `.layout`, déplacer `.layout` seul suffit, il l'emporte avec lui.
`fermerModulePleinEcran()` simplifiée à l'identique.

`scripts/test/navigation-clavier.test.js` bornait sa tranche sur un
`</div>\n</div>` qui n'avait jamais été la vraie fin de `#navTabs` — une
coïncidence ailleurs dans le fichier, cessée d'exister après le
déplacement (piège récurrent de `tranche()`, déjà documenté plus haut).
Rebornée sur `<button class="nav-arrow nav-arrow-r"`, qui suit réellement
la liste d'onglets dans les deux dispositions.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`, et Playwright
sur trois configurations — bureau (rail vertical 208px, changement de
module au clic, `ArrowDown` déplace le focus), mobile auto-détecté à
390px (barre horizontale, largeur correcte), mobile forcé sur écran large
(barre horizontale identique) — plus l'aller-retour plein écran
(ouverture, fermeture, `.nav-wrap` restauré à sa place, changement de
module encore fonctionnel après).

---

## La bannière publicitaire retirée, pas seulement masquée

`initAdBanner()` était un no-op depuis un incident antérieur (Auto Ads
injectant des formats plein écran incontrôlables) et `.ad-banner` restait
`display:none` en dur dans le HTML — aucune publicité ne s'affichait plus
nulle part, mais tout le balisage (HTML, CSS, i18n FR/EN, les fonctions
`dismissAdBanner`/`initAdBanner`, les constantes `ADSENSE_CLIENT_ID`/
`ADSENSE_SLOT_ID`, la balise `<script>` AdSense commentée et le meta de
vérification de compte) restait en place, en attente d'une réactivation
qui n'était plus prévue. Demande explicite de retirer la pub : plutôt que
de laisser cette dette de code mort grandir, l'ensemble est supprimé —
`web/SentiqS_Web.html` ne contient plus aucune trace d'AdSense.

Effet de bord sur `ouvrirModulePleinEcran()` (voir section précédente) :
la liste des éléments masqués en plein écran perd `.ad-banner`.

**Ce qui reste, volontairement.** Le panneau d'administration
« Tarification & abonnements » décrit encore le modèle économique
(« La version gratuite reste financée par les publicités affichées... »)
et les grilles de fonctionnalités des offres portent « Publicités
affichées » / « Sans publicité ». C'est la description d'un modèle
tarifaire, pas du code d'affichage — retirer le bandeau ne change rien à
ce que ces offres promettent commercialement. Ce texte n'a pas été
touché : le faire aurait été un arbitrage sur l'offre commerciale, pas un
nettoyage de code mort, et il appartient à l'éditeur.

`scripts/test/chargement.test.js` portait déjà un test qui vérifiait que
le bandeau restait masqué (`display:none`) ; il est remplacé par un test
qui vérifie l'absence complète du balisage, des fonctions et de toute
trace AdSense — vu échouer sur l'ancien code avant le retrait.

Vérifié : `npm test` (403/403), `verifier-syntaxe-html.js`.

---

## Le Flux appliquait encore 12h, trois cycles après le passage à 36h

Signalement du 21/09/2026 : « la zone de consultation des actus est très
réduite et pénible à parcourir ». Le symptôme pointait vers l'affichage,
la cause était dans le filtre. `FENETRE_ACTUALITE_MS` (36h depuis le
06/09/2026, voir « La fenêtre d'actualité » plus haut) est censée
gouverner le Flux — mais `getFiltered()`, la fonction qui peuple
concrètement le Flux, portait son propre `MAX_AGE = 12*60*60*1000` en dur
et l'imposait à `antiHalluFilter()` en second argument, écrasant le repli
de cette dernière sur `FENETRE_ACTUALITE_MS`. Reste de l'ancienne fenêtre,
jamais mis à jour au moment du passage à 36h : le Flux affichait moins
d'un tiers de ce que la fenêtre documentée autorise, alors que le tableau
de bord et le compteur de pays couverts (qui appellent `estRecentReel()`
directement, sans ce second argument) affichaient déjà, eux, la bonne
fenêtre — deux modules de la même page en désaccord sur ce qui compte
comme actualité, sans qu'aucun contrôle ne le détecte.

**Mesuré sur un jeu synthétique de 746 articles répartis uniformément sur
0 à 39h** (rejoue `getFiltered()` sur la vraie page, comme `tableau-niveaux.js`
et les autres scripts de mesure de ce dépôt) :

| | Avant | Après |
|---|---:|---:|
| Articles affichés | 207 | **582** |
| Pays couverts | 35 | **48** |

Une distribution synthétique uniforme n'est pas la distribution réelle des
publications (voir « La fenêtre d'actualité » : les sources ne publient pas
à rythme constant), donc ces chiffres précis ne sont pas ceux d'une
collecte réelle — mais l'écart de nature (moins d'un tiers du contenu
promis par la fenêtre documentée) est la mesure qui compte ici, pas le
chiffre exact.

**Même défaut, deuxième endroit, plus grave car cumulatif.**
`publierCollectePartagee()` — la fonction qui écrit le cache partagé que
*tous* les visiteurs lisent (voir « Collecte planifiée ») — fusionne le
cache existant avec les articles fraîchement collectés, puis purge de la
fusion tout ce qui dépasse un âge donné avant de republier. Cette purge
portait le même `12*60*60*1000` en dur. Le job tourne plusieurs fois par
jour (3h24 à 5h51 d'écart réel, voir « Collecte planifiée ») : à chaque
cycle, tout article de 12 à 36h hérité d'un cycle précédent et non
re-collecté ce coup-ci (le cas courant pour la presse africaine qui publie
une fois par jour, voir « La fenêtre d'actualité ») sortait purement et
simplement du cache partagé — invisible pour quiconque le lit ensuite,
alors que la fenêtre documentée dit qu'il devait encore compter comme
actualité pendant jusqu'à 24h de plus.

**Troisième endroit, mineur** : `compteurRegional()` (statistique
« Régional » de la bande repliée du Flux) comptait aussi à 12h — même
correctif, impact visuel faible (bande repliée par défaut).

**Six autres occurrences du même `12*60*60*1000` étaient du code mort** :
une variable locale déclarée puis jamais lue, le filtre réel juste
en-dessous appelant déjà `estRecentReel()` (36h, correct) — dans le
purgeur de collecte, `updStats()`, `showKpiDrill()`, `renderDashboard()`,
le chargement du cache au démarrage, et `updateSocialCounts()`. Retirées :
un nom qui dit « 12h » a beau ne servir à rien, il ment à qui lit le code
ensuite.

**Deux occurrences restent, et sont légitimes — un cliquet nouveau les
distingue explicitement.** `getLiveAlertEvents()` garde volontairement une
fenêtre plus courte que le Flux (documenté plus haut, « La règle qui
compte »). `FCDO_CACHE_MS` n'a rien à voir avec la fraîcheur d'un article :
c'est la durée de cache d'un appel à l'API de conseils aux voyageurs du
Foreign Office britannique, une limitation de fréquence réseau qui
partage la même valeur numérique par coïncidence. `scripts/test/fenetre-flux.test.js`
compte les occurrences de `12*60*60*1000` dans tout le fichier et exige
exactement deux, nommées ; toute troisième future doit justifier
pourquoi elle échappe à `FENETRE_ACTUALITE_MS`, exactement le silence qui
a permis à ce défaut de durer trois passages d'arbitrage éditorial sans
être vu.

Les quatre tests de ce fichier ont d'abord été vus échouer sur le code
d'avant correctif (0/4).

Vérifié : `npm test` (407/407), `verifier-syntaxe-html.js`, `verifier-i18n.js`,
et la mesure Playwright ci-dessus rejouée sur `web/SentiqS_Web.html`.

---

## La refonte des tuiles du cartogramme avait réintroduit le jaune illisible

CI (`Moteur de collecte`, PR #94) a fait échouer `verifier-accessibilite-interface.js`
sur les tuiles pays du tableau de bord : 32 textes sous le seuil AA, tous
`rgb(202,138,4)` — le jaune d'alerte brut (`--j`, `#CA8A04`), 2,94:1 sur
blanc contre un seuil de 4,5:1. Exactement le défaut déjà corrigé une fois
(voir « L'audit d'interface du 07/09/2026 », `--j-txt` existe justement pour
ce cas) — réintroduit par le premier incrément de la refonte du 21/09/2026
(score en 17px + nom du niveau en toutes lettres dans `zonePanel()`), qui
réutilisait `scoreColor(s)` — pensée pour les bordures/pastilles — comme
couleur de **texte**.

`textColor(s)` ajouté à côté de `scoreColor(s)` (`renderDashboard()`,
même portée) : mapping identique sauf jaune, qui bascule sur `--j-txt` au
lieu de `--j`. `col` (brut) reste réservé au non-texte (`border-top`,
`outline`) ; le score et le libellé de niveau prennent `txt`.

**Ce script ne s'exécute pas dans ce bac à sable par défaut** — il cherche
`chromium_headless_shell`, absent ici — mais `CHROMIUM_PATH` le fait
pointer vers le binaire disponible localement :

```bash
CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome \
  node scripts/verifier-accessibilite-interface.js
```

Vérifié ainsi, avant/après : 32 → **0** texte(s) sous le seuil. Puis
`npm test` (407/407) et `verifier-syntaxe-html.js`.

---

## Le système de design du 23/09/2026 : échelle typographique, espacement, rayons

Audit du 23/09/2026 sur le DOM rendu des 8 modules (mesure, pas estimation) :
**22 tailles de police distinctes**, et **70 % du texte** (12 114 nœuds sur
17 262) **sous 10px**. La taille la plus utilisée de toute l'application
était 8px, 207 textes étaient à 7px, et le haut de l'échelle était quasi
vide (165 nœuds à 17px seulement) : pas de hiérarchie, seulement « du petit
avec des variantes ». Même constat sur l'espacement (21 valeurs, tous les
entiers de 1 à 16px) et les rayons (11 distincts). Sur un outil consulté sur
un portable en plein jour par un professionnel de la sûreté, c'est le défaut
qui coûte le plus cher en lisibilité.

**La dette était concentrée, pas diffuse.** 79 signatures de composants pour
14 898 nœuds sous 11px, dont 20 faisaient 90 % du volume — presque toutes
des pastilles de carte d'actu (`.stag` 1677×, `.balise` 1183×,
`.cy-niv-pill`, `.conf-badge`, `.rtag`, `.social-badge`, `.utg`, `.rpill`).
Chaque carte portait une dizaine de micro-étiquettes à 8px autour d'un
titre à 12,5px.

Sept tailles dans `:root` (`--fs-micro` à `--fs-xl`), un **plancher à
10px** (aucune pastille ne descend plus bas), six espacements
(`--sp-1` à `--sp-6`, base 4), trois rayons + une pilule. Appliqués à la
carte d'actu (`.art`, `.atit`, `.asum`, `.stag`, `.balise`, `.rtag`,
`.cy-niv-pill`, `.rpill`, `.tr-btn`, `.share-trigger`…) et aux badges à 7px
des fiches d'alerte (`-12H`, `Signal RSS`, `Vérifié`).

Le titre d'actu (`.atit`) était régi par une déclaration `!important` plus
tardive que celle qu'on lit en premier dans le fichier (même piège que
l'audit du 21/09/2026) : corrigée en même temps, 12,5px/600 → 15px/700.

Mesuré avant → après : texte sous 10px **70 % → 18 %** (12 114 → 3 065).

Vérifié : `npm test` (407/407), `verifier-syntaxe-html.js`,
`verifier-accessibilite-interface.js` (0 texte sous le seuil AA).

---

## Le budget vertical mobile du Flux : 175px de bandeau, 87px après

Suite directe de l'audit ci-dessus : la carte d'actu agrandie aggravait le
scan mobile tant que la moitié de l'écran restait mangée par des bandeaux.
Mesure précise, poste par poste, sur un écran de téléphone type (844px de
haut) : `.tb` 46px, **`.proxy-bar` 175px**, `.cbar` 31px, `.flashinfo`
26px, `.compact-filters` 28px, `.tlbr` 85px, `.sstrip-hd` 17px — 554px de
chrome avant la première actu, contre 290px de zone de lecture (34 % de
l'écran). Le bandeau « Collecte RSS automatique » à lui seul valait plus
que la zone de lecture.

`pb-title` (« Collecte RSS automatique — Cliquez Actualiser ») masqué sur
mobile uniquement : il redoublait le début, en gras, de `pb-step`
(« **Cliquez sur Actualiser**… »). Le détail explicatif
(`pb-step-detail`, « la veille se met à jour depuis le cache partagé… »)
masqué sur mobile mais intact sur bureau (vérifié inchangé, 74px). La
pastille « Détection en cours » rejoint le texte sur la même ligne
(`pb-body` en flex) au lieu d'une ligne séparée. **Aucune information
retirée** — la croix de fermeture et son `localStorage` restent
identiques, et tout redevient visible sur bureau ou en re-largissant la
fenêtre.

Mesuré avant → après : bandeau 175px → **87px**, zone de lecture 290px →
**380px** (34 % → 45 % de l'écran).

Vérifié : `npm test` (407/407), `verifier-syntaxe-html.js`,
`verifier-accessibilite-interface.js`, capture bureau confirmant qu'il n'a
pas bougé.

---

## La palette du 23/09/2026 : direction B, « bronze en avant »

Signalement du 23/09/2026 après l'audit typographique : « ressemble à une
appli démo ». Mesure, pas impression : `var(--b)` (l'accent cobalt,
`#2C5AAE`) et ses dérivés servaient **à la fois** la structure (rien, elle
était déjà navy), l'action (boutons, liens) **et** les états actifs
(onglets, chips, filtres) — un seul bleu générique faisait tout le travail
d'interface, exactement le registre visuel d'un gabarit SaaS non
personnalisé. Le bronze de marque (`--sig`, choisi au 3ᵉ rebranding
« Horizon Cobalt & Bronze ») n'avait qu'un usage réel avant le 21/09/2026
(audit du même jour).

**Trois maquettes comparées avant de toucher au fichier servi** (même
méthode que le 21/09/2026 pour la typographie serif) : l'état actuel, une
direction « cobalt approfondi » (même identité, plus dense), et une
direction « bronze en avant » (structure navy, action bronze — deux rôles
distincts au lieu d'un bleu unique partout). L'éditeur a tranché pour la
troisième : donner un rôle distinct à chaque couleur de la palette déjà
choisie, plutôt qu'inventer une nouvelle palette.

**Un seul jeu de tokens, tout le produit suit** : `--b` (155 usages),
`--bl`/`--bb` (38+14 usages) passent du cobalt au bronze — la même valeur
que `--sig`/`--sigl`/`--sigb`, jusque-là quasi inutilisés. `--n`/
`--nav-bg`/`--nav-border` restent navy : c'est le rôle structurel de
Direction B, il n'a pas besoin de changer. Neutres (`--t`, `--t2`, `--gr`,
`--lg`, `--sf`, `--bd`, `--page-bg`) reteintés chaud (gris-bleu → gris-brun)
pour que le blanc/gris froid restant ne jure pas à côté du bronze.

**Chaque remplacement mesuré au moins égal au ratio de contraste WCAG
d'origine**, jamais estimé à l'œil — calculé avant d'écrire la moindre
valeur dans `:root` (luminance relative, formule WCAG). Aucun n'est
descendu sous 4,5:1 ; la plupart dépassent l'ancien ratio (`--lg` sur
blanc : 5,43:1 → 6,21:1). Vérifié ensuite sur le DOM rendu :
`verifier-accessibilite-interface.js`, 0 texte sous le seuil.

**Le vert/jaune/orange/marron/rouge de sévérité n'a pas bougé, et c'est
délibéré** — c'est la garantie que ce changement de palette ne peut
silencieusement faire dire à un pays qu'il est plus ou moins dangereux
qu'il ne l'est. Ni les couleurs d'identité des sources dans le registre
(`SRCS`, `col:`, 500+ entrées) ni les cartes de classification sémantique
(`NIVEAU_COL`, `lbg()`, `TT_NIV_COL`, `LVL_COL`, `COULEUR_STATUT`, `TYP`
des types d'événements d'agenda, la catégorie « politique » de
Géopolitique/Synthèse) n'ont été touchées : ce sont des cartes de
signification, pas du chrome décoratif, et les modifier aurait été un
arbitrage différent, plus risqué, jamais demandé.

**Une trentaine d'usages de `#2C5AAE`/`rgba(44,90,174,…)` codés en dur**,
hors du système de tokens, ont été retrouvés et alignés à la main —
boutons « Actualiser » de chaque module (Flux, Recherche, Synthèse,
Agenda, Rapports, Diagnostic), logo, barre de progression de collecte,
badges « Auto »/« Nouveau », carte pays mise en avant, halos et
soulignés des images générées pour le partage. Les générateurs de rapports
exportés (`_apPageWrap`, `_apCorrelationCard`) codent déjà toutes leurs
couleurs en dur (pas de `var()`, contexte hors de `:root`) : la même valeur
bronze y est recopiée littéralement pour rester cohérente avec le motif
existant.

**Le thème sombre avait sa propre surcharge**, oubliée si elle n'avait pas
été relue : `--bl`/`--bb` y restaient teintés cobalt alors que le thème
clair venait de passer au bronze — un bouton bronze à côté de pastilles
encore bleues dès l'activation du thème sombre. Corrigé au minimum
nécessaire (`--b`/`--bl`/`--bb` alignés sur la variante bronze déjà
définie pour `--sig` en sombre) ; **les neutres du thème sombre n'ont pas
été reteintés** — hors du périmètre comparé sur maquette (le thème clair
reste celui par défaut), à reprendre dans un passage dédié si besoin.

Vérifié : `npm test` (407/407), `verifier-syntaxe-html.js`,
`verifier-accessibilite-interface.js` (0 texte sous le seuil AA), capture
des 9 modules (bureau + mobile) sans erreur JavaScript.

---

## La vidéo de démarrage du 05/10/2026

Courte animation de marque (10 s, logo puis signature « Expertise en
sûreté et renseignement stratégique en Afrique ») jouée en plein écran
avant l'écran de connexion — `web/assets/intro-sentiqs.mp4`, posée dans
`#authOverlay` au-dessus de la scène d'accueil existante (`skyline-scene`
+ `auth-box`), pas à la place : au clic sur « Passer » ou à la fin de la
vidéo, l'écran habituel (globe animé, carte de connexion) apparaît
inchangé.

**Ne doit jamais retarder ni modifier le chemin automatisé.** Le job de
collecte planifiée ouvre cette page avec `#collecteur-<TOKEN>` ;
`checkCollectorSession()` l'intercepte et masque `#authOverlay` en entier
avant qu'aucune autre logique ne s'exécute — la vidéo, posée à l'intérieur
de ce même conteneur, est donc masquée avec lui et ne se lance jamais. Une
reconnexion automatique du jour (`_ouvrirSessionDepuisCompte`) suit le
même chemin de retour anticipé. Mesuré avec le jeton collecteur réel :
`authOverlay` et la vidéo masqués, lecture jamais démarrée
(`introVideoEl.paused === true`), aucune erreur JS.

Ne joue qu'une fois par onglet (`sessionStorage`), jamais à chaque retour
à l'écran de connexion (déconnexion explicite, inscription, mot de passe
oublié — tous passent par `showLoginForm()`, jamais par la nouvelle
`afficherEcranConnexion()` qui, elle, est le seul point d'appel de
`afficherIntroVideo()`). Un navigateur en navigation privée stricte qui
refuse `sessionStorage` fait sauter l'intro plutôt que de bloquer l'accès
à la connexion ; un autoplay refusé par le navigateur révèle directement
l'écran de connexion au lieu de rester bloqué sur un premier cadre figé.

**Mise à jour du 15/10/2026 — la logique a quitté la page.** Elle vit
désormais dans `web/js/intro.js` (module à injection d'environnement, testé sans
navigateur par `scripts/test/intro.test.js`), chargé en tête de
`SentiqS_Web.html` ET de `index.html` : l'animation joue aussi à l'ouverture de
la page d'accueil, avant tout contenu (donc avant le formulaire d'inscription et
son mot de passe), et le drapeau `sentinel_intro_vue` est **partagé** — accueil →
connexion ne la rejoue pas, connexion → accueil non plus. Voir la section
« Pages hors appli, page de garde enchaînée et allègement » plus bas. Ce qui a
changé pour l'écran de connexion : `afficherIntroVideo()` n'est plus qu'un appel
à `SentiqIntro.lancer()` (et ne fait rien si le module n'a pas chargé : jamais
d'obstacle à la connexion) ; la vidéo porte `preload="none"` (elle ne se
télécharge qu'à la lecture) ; le stockage refusé fait **vraiment** sauter
l'intro (l'ancien code la jouait malgré ce que disait ce paragraphe).

Vérifié : `npm test` (407/407), `verifier-syntaxe-html.js`,
`verifier-i18n.js` (nouvelle clé `intro_video_skip`, FR/EN),
`verifier-ressources.js`, `verifier-accessibilite.js` et
`verifier-accessibilite-interface.js` (0 violation), et capture Playwright
des trois chemins : visite normale (vidéo jouée, Passer fonctionnel,
transition vers l'écran de connexion réel), revisite dans le même onglet
(vidéo non rejouée), session collecteur (vidéo jamais lancée).

---

## La barre de couverture du Flux, 05/10/2026

Demande explicite de reprendre la direction visuelle d'une capture
d'écran de l'app Ground News (bandes de couleur sous chaque article,
ligne d'en-tête compacte, titres affirmés) sur les cartes d'actu du Flux
— adaptée à l'identité déjà en place plutôt que copiée telle quelle.

**La comparaison a d'abord tranché ce qui ne devait PAS être copié.** La
carte d'actu de ce produit porte déjà, par carte : pays + niveau d'alerte
pays + impact sur le score + survenance (`.art-top`), titre en 15px/700
depuis la refonte du 23/09, portée/ville/catégorie/source/sentiment/
viralité (`.meta2`), puis source(s) + confiance + score + recoupement +
fraîcheur (`.aftr`). Ground News n'affiche que 4 éléments par carte
(catégorie, lieu, titre, barre). Y plaquer cette sparsité aurait voulu
dire supprimer des informations qu'un professionnel de la sûreté lit
réellement (niveau d'alerte, recoupement, score de fiabilité) — personne
ne l'a demandé, et ce n'est pas ce qu'« adapter plutôt que copier » veut
dire. Le titre affirmé et la ligne d'en-tête compacte existaient déjà
(passes du 21/09 et du 23/09) ; le seul élément réellement absent était
la bande de couleur elle-même.

**Donc : une seule addition, purement additive.** `.score-bar` /
`.score-bar-fill` dans `.aftr`, juste avant le badge `.rtg` existant —
même donnée (`a.score`), mêmes seuils de couleur que `rc()` (`var(--g)`
≥85, `var(--a)` ≥65, `var(--r)` en dessous) : la barre illustre un chiffre
déjà calculé et déjà affiché en toutes lettres, elle n'en invente aucun.
Volontairement discrète (42×4px) plutôt qu'à la largeur de Ground News :
la ligne `.aftr` porte déjà cinq à six badges, une barre large y aurait
dominé au lieu de s'y glisser. Aucun badge existant retiré ni déplacé.

Vérifié : `npm test` (407/407), `verifier-syntaxe-html.js`,
`verifier-accessibilite-interface.js` (0 violation), capture Playwright du
Flux avec le cache réel (`cache.json`) injecté dans `ALL` — la barre
s'affiche et se colore correctement sur plusieurs cartes, aucune carte
cassée, aucune erreur JS.

---

## La revue de présentation du 15/10/2026 : lisibilité, clic, clavier — sur les 9 modules

Demande : « revoir la présentation du Flux avec les skills de design », puis
« appliquer les modifications à tous les modules ». Cadrage retenu avec le
propriétaire : refonte **ciblée, rien de retiré** (aucune information de carte
supprimée), livrée en demande de fusion à valider.

**La mesure a précédé le dessin.** Chromium, réseau coupé, articles de
démonstration dans `ALL`, les 9 modules × clair/sombre × bureau (1360px) /
mobile (390px), mesure sur le DOM rendu (même principe que
`verifier-accessibilite-interface.js`). Cumul des 36 combinaisons :

| | avant | après |
|---|---|---|
| textes sous le seuil AA (4,5:1 / 3:1) | 1 836 | 10 (boutons désactivés, exemptés par WCAG 1.4.3) |
| textes sous le plancher de 10px | 6 520 | 0 |
| cliquables sans accès clavier | 948 | 0 |
| cibles de clic < 24px (zone réelle, pseudo-éléments compris) | 1 274 | 8 (une case à cocher, un lien dans une phrase) |

Le pire module était **Alertes en sombre : 349 textes sous le seuil**, puis
Agenda (87), Flux (49), Tableau de bord (39). Les cartes d'actu, les résultats
de Recherche (28) et les 54 tuiles pays n'avaient aucun arrêt de tabulation.

**Causes racines — et donc où la correction a été posée.**

1. *Couleurs de gravité écrites en dur pour un fond CLAIR dans des styles en
   ligne* (`color:#78350F`, `#6B7280`, `#92400E`…). Le thème sombre ne les
   retouchait jamais. Correction **unique, dans le bloc « REVISION DESIGN DU
   15/10/2026 »** en fin de feuille : sélecteurs d'attribut
   (`html[data-theme="dark"] body [style*="color:#78350F" i]`) qui renvoient
   vers les jetons `--a/--r/--g/--m/--j-txt/--t2`. En clair, ces jetons valent
   exactement les anciennes couleurs : seul le sombre change. Écrire ça dans
   200 fonctions de rendu aurait été illisible et aurait dérivé ; le bloc se
   relit, se mesure et se retire d'un coup.
2. *Fonds PASTEL en dur* (`NIV.bg/bgLight` : `#FEF2F2`, `#F3E1CB`, `#DCFCE7`…).
   **Piège rencontré** : éclaircir seulement le texte en sombre a fait passer
   Alertes de 349 à 527 défauts — le texte clair se retrouvait sur un
   rectangle clair. Les fonds ont donc leur équivalent sombre **opaque**
   (`DARK_FOND`) ; des fonds translucides s'empilaient dans les cartes
   imbriquées d'Alertes et re-éclaircissaient le fond. Un test lit `NIV` et
   exige une règle sombre pour chacun de ses fonds : un nouveau niveau sans
   équivalent échoue au lieu de réapparaître éblouissant.
   `NIV` lui-même n'a PAS été touché : les exports Word/PDF/PowerPoint le lisent.
3. *Tailles 7–9,5px restées hors du système de jetons du 23/09* (62 déclarations
   de classes + des centaines de styles en ligne). Classes → `var(--fs-micro)`
   (10px, le plancher) ; styles en ligne → un filet de sécurité
   `[style*="font-size:9px" i]:not(svg *){font-size:var(--fs-micro) !important}`
   (les étiquettes de carte SVG, à l'espace compté, sont exclues). `@media print`
   n'est pas touché.
4. *Zones de clic réduites au glyphe* (puces 20px, drapeau 14px). **Sans grossir
   la mise en page** : un pseudo-élément `::after{inset:-7px -4px}` déborde de
   l'élément ; seuls les boutons et champs de barre d'outils reçoivent un
   `min-height:24px` (le seuil AA ; **pas** de palier 32/44px au doigt : un
   premier essai à 36px a fait reculer la zone de lecture mobile de 45% à 40%,
   le budget vertical du Flux étant le plus cher à gagner — le niveau AAA de
   44px reste à arbitrer séparément). Sur mobile les
   lignes de liens s'empilent à 15px : un débordement y chevaucherait la ligne
   voisine, ces éléments (`.slink/.ev-cy/.ev-sc`) y prennent donc une vraie
   hauteur de 24px.
5. *Accès clavier* : `accessibiliserCliquables()` + un `MutationObserver` rendent
   atteignable tout `onclick` posé sur un `<div>/<span>/<tr>`, y compris ce que
   les rendus ajouteront. **Politique du dépôt conservée** : une carte qui
   contient déjà des liens/boutons n'est pas un arrêt (rôle imbriqué) — son
   TITRE l'est (`.atit` porte `role="button" tabindex="0"`, Entrée/Espace via
   `clavierRolesBouton`). Un voile en `position:fixed`, un élément sans texte
   ni nom, les onglets (tabindex glissant) et le SVG sont exclus. Le cliquet
   `PLAFOND_CLIQUABLES_SANS_CLAVIER` passe de 61 à **0**.

**Le Flux, en propre.** Avant : un bandeau BRONZE plein largeur par pays (38px)
puis un sous-titre ville (28px) avant la première carte ; l'œil allait au
bandeau, pas au niveau « CRITIQUE ». Après : en-tête de pays clair et
**collant** (`.feed-pays-hd`, serif, `position:sticky`) qui annonce « N
critiques · N élevées » avant les articles ; nom, total d'articles et lien vers
la fiche pays conservés. Doublons retirés — jamais une information :

- le nom du pays dans chaque carte, sous un en-tête de pays, est masqué à
  l'écran (`.cy-nom`) mais **reste dans le DOM** pour les lecteurs d'écran ;
- la pastille « RSS » générique (ligne secondaire) disparaît ; le badge RSS du
  pied de carte reste, une seule fois, et s'efface quand la ligne secondaire
  porte déjà le vrai type de source (`_srcBadge` : « RSS institutionnel »…) ;
- la puce de catégorie n'est écrite qu'une fois (la balise thématique
  « Sécurité » la porte déjà pour les niveaux critique/élevé) ;
- « 2 src » / « 1 src » → « Recoupé · 2 sources » / « Source unique » ;
- barre d'outils : recherche / pays / tri / Actualiser sur une ligne, filtres
  sur la suivante (à 1360px, « Actualiser » restait seul sur sa ligne) ;
- accents rétablis (« Plus récent », « Priorité », « Fiabilité », « Économique »,
  « Ville non précisée », « ESTIMÉ ») ; le monogramme de source choisit son
  texte (blanc ou foncé) selon la luminance du fond (`couleurTexteSur`, le
  blanc sur orange `#F97316` faisait 2,8:1).

Mobile : la colonne gauche de la carte (pastille de niveau + monogramme, ~100px)
écrasait le texte ; première carte de **394px → 312px** (moyenne 343 → 289), la
pastille de niveau passe sur la ligne pays/heure. Le gain est partiellement
repris par les contrôles passés à 24px (barre d'outils +10px), net : le texte
de la carte occupe toute la largeur au lieu de 60%. Les règles mobiles sont écrites **deux fois**
(`@media (max-width:760px){html:not(.force-web) …}` ET `html.force-mobile …`,
le bouton Web/Mobile) — aucun test historique ne garde cette parité ; celui du
15/10 la vérifie pour les règles de cette passe.

**Ce qui n'a pas été touché, et pourquoi.** Les documents exportés
(Word/PDF/PowerPoint/rapport imprimable : autres documents, sans `data-theme` ni
cette feuille) ; les valeurs de `NIV` ; les blocs `@media print` ; les textes
SVG. Restent à 0,6–0,95 d'opacité par conception les cartes de moyens de
paiement inactives (`.pm-inactif`) et deux boutons désactivés (« Recalculer »,
« Tester l'envoi ») — des composants inactifs sont exemptés du contraste.

**Pièges de méthode, pour la prochaine passe.**

- Les sélecteurs d'attribut ne voient que le **texte exact** du style : `#6B7280`
  est couvert, `rgb(107,114,128)` ne l'est pas. Les couleurs `rgb()` en ligne
  restent à corriger au cas par cas.
- Un commentaire contenant « @media print » a fait croire à mon script de
  correction qu'un bloc d'impression commençait : la détection ne regarde que
  les lignes qui COMMENCENT par `@media print`.
- Le test `jetons-couleur` exige que tout `var(--x)` soit déclaré dans le `:root`
  PRINCIPAL (pas dans un second `:root`) : les trois jetons ajoutés (`--on-b`,
  `--bleu-txt`, `--violet-txt`) y sont, clair et sombre.
- `[onclick^="f"]` rate `onclick="event.stopPropagation();f()"` : utiliser `*=`.
- En banc hors ligne la police d'icônes Tabler ne charge pas : les boutons
  d'icône y mesurent 16×8px. La mesure de zone de clic se fait donc sur
  l'élément ET sur `elementFromPoint` à ±11px de son centre.
- Le gris secondaire du sombre `--lg` passe de `#8CA0B4` à `#9AAEC2` (4,4:1 sur
  certains fonds de Paramètres).

Vérifié : `npm test`, `verifier-syntaxe-html.js` et les huit autres vérificateurs
statiques, `test-fumee.js`, `verifier-accessibilite-interface.js` (plafond clavier
61 → 0, contraste 0), `scripts/test/revision-design.test.js` (16 gardes, dont un
contrôle par mutation : réintroduire une taille de 9px, retirer un fond sombre ou
rétablir la pastille « RSS » les fait échouer).

---

## Pages hors appli, page de garde enchaînée et allègement — 15/10/2026

Demande : « appliquer à tous les modules **et aux pages hors appli**. Reprendre
la page de garde avec l'animation vidéo au début avant la zone d'insertion du mot
de passe. Alléger l'appli pour rendre plus portable. » Cadrage retenu avec le
propriétaire : page de garde **enchaînée** (accueil puis connexion, une seule
lecture par onglet) ; allègement = **recompresser les deux vidéos**, même
animation ; **une seule** demande de fusion pour tout (revue de présentation des
modules + pages hors appli + page de garde + vidéos), à valider, non fusionnée.
« Pages hors appli » = `web/index.html`, `web/pays/*.html` (+ le hub) et
`web/legal/*.html`.

### 1. Les pages hors appli — mesurées avant d'être corrigées

Même banc que pour les modules (Chromium, réseau coupé, DOM rendu), 14 pages ×
bureau/mobile, **clair et sombre pour les pages légales** (elles suivent la
préférence du système ; `color-scheme: light dark`). Cumul :

| | avant | après |
|---|---|---|
| textes sous le seuil AA | 212 | 0 |
| textes sous 10 px | 22 | 0 |
| cibles tactiles < 24 px (liens en ligne exemptés) | 106 | 0 |
| pages qui défilent à l'horizontale à 390 px | 2 | 0 |

Ce que la mesure a trouvé, et qu'aucun contrôle ne voyait :

- **3 forfaits sur 4 avaient un bouton blanc sur gris clair (1,1:1).** Les
  boutons « fantôme » sont des `<button class="btn btn-ghost">` ; `.btn` ne
  réinitialisait pas `background`, donc le navigateur imposait son gris
  `#EFEFEF` sous un texte blanc. Correction à la racine : `.btn{background:transparent}`.
- **Le titre de l'accueil tombait à 1,4:1 sur certains plans de la vidéo** (la
  parabole blanche, les écrans de code) et son mot clé, en bleu marine sur fond
  sombre, à 1,0:1. Un contrôle DOM ne voit pas les pixels d'une vidéo : la
  mesure s'est faite **image par image** (voir « Méthode » ci-dessous).
- Pages légales en **mode sombre** : gris `#64748b` et liens `#2563eb` en dur
  (3,6:1 et 3,4:1 sur fond sombre). Jetons `--maj/--lien/--bord`, valeurs sombres
  dans `@media (prefers-color-scheme: dark)`.
- La politique de confidentialité débordait à **509 px pour un écran de 390** (un
  tableau de 4 colonnes) : sur mobile les tableaux s'empilent (étiquettes de
  colonne par `data-l`, lues dans l'en-tête).
- Accueil sans `<main>`, sans lien d'évitement ; titres qui sautaient de h2 à h4
  puis h5 (`.step h4` → h3, titres de pied de page → h2) ; textes à 9–9,5 px ;
  jetons `--ink3/--ink4` à .44/.28 (4,1:1 et 2,4:1 sur les cartes) → .64/.56, et
  `--ink2` .68 → .78 pour garder la hiérarchie ; marque collée au bouton
  « Se connecter » à 390 px.
- Fiches pays : le **teaser d'alertes flouté** (`.alert-blur-item`, flou 3,5 px,
  `user-select:none`) est illisible *par conception* — mais il l'était pour l'œil
  seulement : les lecteurs d'écran en lisaient des exemples comme des alertes
  réelles. Il porte maintenant `aria-hidden="true"` (gabarit, générateur **et** les
  quatre fiches déjà produites). Jugement à connaître : c'est la seule chose
  **retirée de la lecture** dans toute la passe ; le texte reste dans le HTML.

**Où les corrections ont été posées.** Accueil : jetons de `:root` + un bloc
`revue-pages-2026-10-15` en fin de feuille. Fiches pays : le **gabarit**
(`scripts/templates/fiche-country.template.html`) et le **générateur**
(`generate-country-fiche.js`) ont reçu les mêmes changements que les dix pages
existantes — régénérer une fiche ne fait pas revenir les défauts.
`verifier-fiches-pays.js` (jetons définis, AA, date visible) reste vert. Pages
légales : **le texte juridique n'a pas bougé** (les 36 « À COMPLÉTER » sont là, le
`noindex` aussi) ; seuls le style et la structure ont changé.

**Méthode — texte sur vidéo.** Onze images de `hero.mp4` (1 par seconde) sont
posées tour à tour en fond de `.scene` (la vidéo masquée), le texte de la page
est rendu **transparent** (`color:transparent`, les `text-shadow` restent), une
capture donne le fond réel sous chaque élément, et le contraste de la vraie
couleur du texte est calculé pixel par pixel. Statistique retenue : le **10ᵉ
centile** du contraste sous l'élément (90 % des pixels font mieux), pire image des
onze. Avant → après, bureau :

| élément | avant | après |
|---|---|---|
| titre `h1` (seuil 3:1) | 1,37 | 7,58 |
| mot clé `h1 em` (3:1) | 1,03 | 5,92 |
| sous-titre (4,5:1) | 1,24 | 8,55 |
| étiquettes de chiffres (4,5:1) | 1,97 | 4,77 |
| bouton secondaire (4,5:1) | 2,78 | 18,72 |
| liens de navigation (4,5:1) | 2,29 | 5,68 |

Mobile : mêmes éléments, pire cas 5,05 après (1,03–1,41 avant). Moyens : un
**voile radial local** derrière le bloc de texte (`.hero-content::before`,
`closest-side`, qui s'estompe à 0 — pas de rectangle visible), une ombre portée
sur le titre, le mot clé en `--sky`, le fond de la barre de navigation à .72, un
fond sous le bouton secondaire. La vidéo reste visible sur les bords.
**Ce mesure-là n'est pas dans la CI** (il demande ffmpeg et Pillow) ; la CI
garde le reste via `scripts/verifier-pages-hors-appli.js`, plafonds à 0, contrôle
négatif fait sur les pages d'origine (il retrouve exactement 212 / 22 / 106 / 2).
Si la vidéo de fond change, **refaire cette mesure**.

### 2. La page de garde

`web/js/intro.js` (une logique, deux pages) :

| situation | effet |
|---|---|
| première visite de l'onglet, accueil | animation plein écran **avant** le contenu |
| première visite de l'onglet, connexion directe | animation avant la carte de connexion |
| accueil puis connexion (ou l'inverse), même onglet | **une seule lecture** (drapeau de session partagé) |
| « Passer » ou Échap | s'arrête, le drapeau est posé |
| `prefers-reduced-motion`, économiseur de données, 2G/slow-2g, stockage refusé | pas d'animation, page immédiate, drapeau non posé (sauf stockage) |
| lien profond (`index.html#tarifs`) ou clic depuis une autre page du site | accueil sans animation (pas une « arrivée ») |
| lecture refusée, fichier illisible, rien ne démarre en 6 s | la page s'ouvre, jamais de blocage |
| `#collecteur-<JETON>` | **inchangé** : `checkCollectorSession()` retourne avant tout appel à `lancer()` |

Pendant la lecture, le reste de la page est `inert` (clavier **et** lecteurs
d'écran : on ne tabule pas dans des champs cachés par la vidéo) ; le focus est
sur « Passer » ; l'overlay est un `role="dialog"` nommé par la signature de
marque (la vidéo, sans son, n'a pas d'autre texte). Sur l'accueil, l'overlay est
**masqué par défaut dans le HTML** : sans JavaScript ou pour un robot, le contenu
est intact (rien de référencé n'est retardé). Le décor vidéo de l'accueil
(`hero.mp4`) ne démarre **qu'après** l'animation : deux vidéos en parallèle, c'est
ce qui pèse le plus sur mobile ; il a `preload="none"` et ne dépend plus de
l'attribut `autoplay` (repli : si `intro.js` ne charge pas, il démarre quand même).

Vérifié dans un vrai DOM (Chromium, lecture simulée — son build n'a pas H.264),
15 scénarios : accueil→connexion sans rejeu, connexion→accueil, Passer, Échap,
Tab prisonnier de l'overlay, lien profond, animations réduites, lecture refusée,
démarrage bloqué (abandon à 6 s), économiseur de données, `sessionStorage` qui
lève, `intro.js` bloqué, mobile 390 px. **Non vérifié** : la lecture réelle du
H.264 dans le navigateur de production (même format qu'avant, ré-encodé : voir
plus bas, et `ffprobe`), et la chaîne `#collecteur-<JETON>` avec un jeton réel
(inchangée par construction ; mesurée le 05/10).

### 3. L'allègement — deux vidéos recompressées, même animation

`ffmpeg`, H.264 High, `yuv420p`, `-movflags +faststart` (lecture avant la fin du
téléchargement), `-crf 28 -preset slower`. `hero.mp4` : 1080p conservé. `intro-sentiqs.mp4` :
720p conservé, **piste audio AAC supprimée** (l'élément est `muted`, ~0,3 Mo
inutiles). Similarité (SSIM) avec l'original : 0,989 et 0,974 ; contrôle visuel
côte à côte à 1 s / 5 s / 9 s : indiscernables. Les affiches (`*-poster.jpg`)
ne changent pas.

| | avant | après |
|---|---|---|
| `hero.mp4` | 6 808 927 o | 1 955 294 o (÷ 3,5) |
| `intro-sentiqs.mp4` | 2 555 144 o | 772 562 o (÷ 3,3) |
| dossier `web/` | 11,8 Mo | 5,2 Mo |
| accueil, première visite (octets transférés, texte gzippé) | 6,96 Mo | 2,93 Mo — **animation d'ouverture comprise** |
| connexion, première visite, intro jouée | 3,04 Mo | 1,27 Mo |
| parcours complet accueil → connexion, première visite | ≈ 10,0 Mo | ≈ 3,4 Mo |

**Ce que ça ne fait pas** : le HTML de l'application *grossit* (1 586 175 → 1 621 880 o,
+8 Ko gzippé) — c'est le prix du bloc de revue de présentation du 15/10 ; l'allègement
vient entièrement des vidéos. `SentiqS_Web.html` reste un fichier de 1,6 Mo : il n'y a
pas d'étape de build pour `web/` (voir le début de ce fichier), et le découper en
modules chargés à la demande serait un chantier d'architecture à décider à part.
Un test (`intro.test.js`) plafonne les deux vidéos (2,5 Mo / 1,0 Mo) et vérifie
l'absence de piste audio dans l'intro.

### 4. Pièges de méthode, pour la prochaine passe

- **Le DOM ne voit pas une vidéo.** Un contrôle de contraste sur `body *` mesurait
  le titre blanc contre la couleur de la page (`#05080B`, ≈ 19:1) alors que l'œil le
  voit sur l'image de la vidéo (1,4:1 au pire) : le fond mesuré n'est pas le fond vu.
  Toute zone de texte posée sur une vidéo ou une photo se mesure sur les pixels.
- **Un élément `<button>` n'hérite pas du fond de la page.** `background` reste le
  gris système tant qu'une règle ne le réinitialise pas ; les `<a class="btn">`
  n'avaient jamais le problème, d'où un défaut invisible tant qu'on regardait les liens.
- **`opacity:0` n'est pas `display:none`.** Le formulaire d'inscription (fermé, `opacity:0`)
  sortait comme 13 faux défauts par rendu, à 1,0:1 : le banc exclut les ancêtres à opacité
  quasi nulle. Et dans les pages légales en sombre, la « toile » du navigateur
  n'apparaît dans aucun `background-color` calculé (`#121212` par défaut) : sans
  elle, tout sortait à 1,0:1.
- **Le module de logique ne se charge pas au même moment sur les deux pages.** Sur
  l'accueil, le script qui lance l'intro s'exécute avant que le reste du `<body>`
  soit analysé : rendre « le reste de la page » inerte doit être refait à
  `DOMContentLoaded`, sinon rien n'est inerte (une version l'oubliait : le test
  Tab l'a attrapé).
- **`git stash` n'est pas un outil de comparaison.** Une commande de vérification
  a lancé un `git stash` par mégarde au milieu de cette passe ; tout a été restauré
  (`git stash pop`), rien perdu — mais la comparaison avant/après se fait sur une
  copie (`base-web/`), jamais sur l'arbre de travail.

Vérifié : `npm test` (478), les onze vérificateurs statiques, `test-fumee.js`,
`verifier-accessibilite-interface.js` (0/0), `verifier-pages-hors-appli.js` (0/0/0/0,
nouveau, en CI), `verifier-ressources.js` (désormais aussi pour `index.html`, qui
porte `js/intro.js` et les deux vidéos), tests `intro.test.js` (16) et
`pages-hors-appli.test.js` (11).

---

## Le bulletin quotidien du pays pilote — 20/10/2026

Décisions du 20/10/2026 (l'éditeur a délégué l'arbitrage) : profil pilote
responsable sûreté d'entreprise, **Côte d'Ivoire en pays pilote n° 1**, un
bulletin par jour vers 7 h GMT, un flash seulement quand un pays franchit un
seuil.

**Le bulletin** (`scripts/lib/bulletin.js`) est une page HTML statique écrite
par le job de collecte sous `web/bulletins/<PAYS>/AAAA-MM-JJ.html` (plus
`dernier.html`), commitée avec l'archive et servie par Pages. Les données
viennent de `donneesBulletinPays(cy)` **dans la page**, appelée après la
collecte : rien n'est recalculé à côté. Premier passage à partir de 6 h GMT,
refus d'écraser = un par jour. La cadence réelle du job (3 h 24 à 5 h 51)
fait arriver le bulletin entre 6 h et midi : c'est écrit dans la page.

Cinq blocs : en bref (niveau, confiance, tendance), faits de la fenêtre cotés,
ce qui porte le niveau (socle + facteurs), ce que nous ne savons pas, liens
vers les conseils officiels (FCDO, Département d'État, France Diplomatie —
des **liens**, jamais un résumé qui se périmerait).

**Cotation client** (`cotationArticle`, noyau) : Confirmé = recoupé par une
seconde source (rien de plus, le bulletin le dit) ; Probable = source unique
capable d'alerter (même règle que `peutAlerter`) ; Non confirmé = le reste.

**Piège évité :** la tendance se calcule contre le niveau **imprimé** dans le
bulletin (`tendanceDuJour`), pas contre l'instantané du jour, qu'un passage
antérieur a pu écrire avec un autre niveau. Et une baisse annoncée précise
qu'elle peut tenir à une revue du socle : celle de la Côte d'Ivoire
(orange → jaune le 20/10) vient du retrait des inondations, pas d'une
amélioration sur le terrain.

**Seuil du flash** (`filtrerFlash`, `alerte-sortante.js`) : marron et rouge
partout, **orange pour la Côte d'Ivoire**. Les montées sous le seuil sont
comptées dans le message et l'état avance quand même. Le bulletin annonce son
adresse sur le même canal, une fois par jour.

**ACLED : non** (décision du 20/10/2026, licence payante). Ne pas en dépendre.
**`WEBHOOK_ALERTES` n'est pas branché** au 20/10/2026 : les messages qui
seraient partis sont dans les journaux du job. Si le canal est un flux
Teams « Workflows », vérifier au premier envoi qu'il accepte `{"text": ...}` :
certains modèles n'acceptent qu'une carte adaptative.

---

## Le rapport mensuel GRSCI — 20/10/2026, révisé le 21/10/2026

Demande de YORO : « Faits marquants en Côte d'Ivoire » et « Dynamiques
régionales » dans la forme du modèle de la rencontre mensuelle du GRSCI
d'octobre 2024, automatisés comme le bulletin.

**Révision du 21/10/2026 : le rapport suit le modèle, pas l'appli.** La première
version importait le vocabulaire de l'outil (niveau d'alerte coloré, indice de
confiance, score, cotation, « décryptage automatique », tableau régional). Le
modèle n'en a aucun : tout cela est retiré. Le rapport ne lit de
`donneesBulletinPays` que les faits (titre, source, date, lien). Un test
(`rapport-grsci.test.js`) interdit ce vocabulaire dans le PowerPoint et le Word.

Trois formats, même contenu, mêmes pages que le modèle : couverture (photo
d'Abidjan, date), table des matières à deux cadres, intercalaire « Faits
marquants » (carte de la Côte d'Ivoire du modèle), rubriques I Politique,
II Social, III Sécurité, IV Divers (❑ titre vert souligné, « ▪ Source : » en
lien, date), intercalaire « Dynamiques régionales » (carte d'Afrique), une page
par pays numérotée avec son drapeau, MERCI, bandeau de pied (logo, nom du
groupe, date, numéro).
- `scripts/lib/rapport-grsci.js` : PowerPoint (pptxgenjs 3.12.0) ;
- `scripts/lib/rapport-grsci-word.js` : Word modifiable (`docx` 8.5.0), page 16:9 ;
- le PDF est le PowerPoint converti par LibreOffice dans le workflow
  (`continue-on-error` : son échec ne perd pas les deux autres) ;
- `scripts/indexer-rapports-grsci.js` reconstruit `index.json` à partir des
  fichiers ; le module Rapports (carte « Rapports automatiques ») le lit et
  offre les trois téléchargements. Plus de copie `dernier.*` depuis le 20/11/2026 (choix de YORO : elle doublait le poids du rapport dans le dépôt, ~26 Mo par jour) ; le module Rapports lit l'index.

Un rapport par mois sous `web/rapports/GRSCI/AAAA-MM.*`, écrit par le premier
passage du job à partir du 24. `workflow_dispatch` avec `grsci` = vrai
(`GRSCI_FORCER=1`) le produit tout de suite.

**Écarts restants avec le modèle, assumés** : le « Décryptage » d'analyste, les
cartes et photos d'illustration d'un fait, les tableaux de l'analyste et les
commentaires ne s'automatisent pas — ils restent à ajouter à la main dans le
Word ou le PowerPoint, qui sont modifiables. Les accents manquent dans certains
titres de faits (la donnée saisie n'en a pas). Le Social est lu dans la
catégorie « humanitaire ». La période du premier pays (« situation Fin
octobre ») est calculée. Rendus relus avec LibreOffice, pas avec PowerPoint ni
Word.

**Un mois de faits, pas 36 heures (23/10/2026).** Un premier cumul
(`grsci-faits.js`, PR #125) a été fusionné le même jour que celui de la
section « GRSCI tenu à jour sur sa période » plus bas, sur le même fichier
`web/rapports/GRSCI/faits-AAAA-MM.json` et au même format. Le 27/10/2026 il
a été remplacé par `faits-grsci.js` (lecture de `HISTORIQUE`, regroupement
des médias, traduction, réécriture quotidienne), qui reprend tel quel le
cumul déjà versé depuis le 23 : ses entrées sans langue notée reçoivent la
leur au passage suivant, puis sont traduites. Gardé de #125 : la taille de la
pastille de numéro (`taillePastille`, « VIII » sur une ligne).

---

## Conventions

- **Tout en français** : commits, commentaires, noms de fonctions et de
  variables du code métier, messages d'interface.
- Les commentaires expliquent **pourquoi**, en citant l'incident réel quand il
  y en a eu un. Le dépôt en est plein — c'est la mémoire du projet, l'entretenir.
- Un commit = un changement défendable, avec son test.
- Les migrations Supabase des deux emplacements s'appliquent à la **même**
  instance (voir `supabase/README.md`).

## Ce qui ne se fait pas sans le propriétaire

Supabase en production, les clés, les paiements. La bascule des écritures
partagées est **critique dans l'ordre des étapes** : inverser les étapes 3 et 1
arrête la collecte. La procédure est dans `supabase/README.md`.

---

## La confiance s'affiche à côté du niveau — 20/10/2026

Audit du 20/10/2026 sur l'archive `web/historique` : aucun des 172 incidents
vérifiés n'avait moins de 112 jours, l'âge médian du socle des 22 pays marron
ou rouge était de 115 jours, et la collecte du jour n'apportait que 4,6 % des
points. Le socle est un plancher qui ne décroît pas (voir « Le calcul du
niveau d'alerte ») : un rouge de juin s'affichait en octobre comme un rouge
de la veille, rapports clients compris. L'âge n'était visible que sur la fiche
d'alerte, en petit.

Arbitrage : **le niveau ne bouge pas, la confiance s'affiche partout à côté
de lui.** `indiceConfiance` (noyau) : faible si socle de plus de 90 jours (ou
aucun incident daté) sans signal du jour ; moyenne si socle de plus de 45 jours
(`DECROISSANCE_PLEIN_J`), sans signal du jour, ou pays muet ; élevée sinon.
`calcAlertScore` l'expose en `confiance`, calculée **après** la clé et sans la
toucher (un test l'exige). Affichée par `marqueConfiance` sur la tuile du
cartogramme et la fiche d'alerte — sans couleur d'alerte, même parti pris que
`marqueSilence` — et par `texteConfianceRapport` dans le PDF, le Word, la
diapositive pays du PowerPoint et l'aperçu imprimable des alertes (FR/EN).

La fiche disait « au-delà de ce délai, les signaux du jour pèsent davantage » :
faux depuis que la décroissance a été retirée. Remplacé.

**À savoir avant de lire l'écran hors ligne** : sans collecte, tous les pays
sont muets, donc tous à confiance faible. C'est juste, pas un défaut.
Mesuré dans Chromium : 54 marques sur les tuiles, 54 sur les fiches, 0 erreur.

**Retirée de tous les documents le 14/11/2026** (YORO : « les conf sont
incompréhensibles »). Ni le PDF, ni le Word, ni le PowerPoint, ni l'aperçu
imprimable, ni le bulletin quotidien (bloc « En bref », index des 54 pays,
annonce sur le canal), ni les bulletins programmés ne l'impriment ; la
cotation des faits reste partout, la confiance reste à l'écran
(`marqueConfiance`). `confiance-hors-documents.test.js` refuse tout appel de
`texteConfianceRapport` dans un générateur. Mesuré sur 14 exports générés
avant/après : 12 identiques, Alertes en Word et PDF ne perdent que les 54
lignes de confiance. Les bulletins du 14/11 ont été nettoyés ; les plus
anciens, archivés, la portent encore.

### Première revue du socle : la Côte d'Ivoire, pays pilote (20/10/2026)

Arbitrage de l'éditeur : « cadrer avec la réalité sans être alarmiste ». La
Côte d'Ivoire était à l'orange sur des faits du 29/06 dont trois incidents et
un facteur décrivaient les inondations d'Abidjan, un épisode de saison des
pluies clos. Retirés. Reste la pression sur le nord, revue contre les conseils
aux voyageurs du FCDO (déconseillé à moins de 40 km des frontières du Burkina
Faso et du Mali, Savanes, nord du Zanzan, parc de la Comoé), qui porte
désormais `revu:'2026-10'` — premier facteur daté du socle.
`PLAFOND_FACTEURS_NON_DATES` : 38 → 36. Rejeu de la vraie page avant/après :
**seule la Côte d'Ivoire bouge, orange → jaune** ; ALERTE_EVENTS passe de 172
à 169 incidents. La revue du pays pilote est hebdomadaire pendant le pilote.

---

## « Ce que nous ne savons pas » — 20/10/2026

Étape 3 du plan d'audit. `angleMort` (noyau) range un périmètre en quatre
familles : pays muets, pays « hors alerte » (du flux mais aucune source
fiable), pays à une seule source capable d'alerter (ou aucune), pays dont le
socle a plus de 90 jours (`CONFIANCE_SOCLE_ANCIEN_J`). Il ne note aucun pays.
Affiché en tête de la Synthèse (même périmètre que ses filtres) et avant les
fiches dans les rapports d'alertes (PDF, Word, aperçu imprimable), FR/EN, avec
la phrase : un pays listé n'est pas plus dangereux, c'est un pays que l'outil
voit mal.

La règle « capable d'alerter » (`peutAlerter`, `estRequeteGoogleNews`) a
quitté `scripts/lib/capacite-alerte.js` pour le noyau, qui la partage avec la
page ; la bibliothèque la réexporte. Mesuré sur la vraie page : 21 pays à
source unique, exactement le cliquet `PLAFOND_PAYS_SOURCE_UNIQUE`.

---

## La direction « Salle de veille » — 20/10/2026

Demande : une présentation « robuste et sécuritaire », sur le modèle de
palantir.com et lacoste.com. On en reprend des **principes**, jamais un logo,
une image ou un texte : une seule couleur d'action (l'encre), la couleur
réservée à ce qui signifie (les cinq niveaux de gravité), des filets d'un
pixel au lieu des ombres, des angles courts (4 px), des petites capitales
très espacées pour les repères, et un chrome sombre qui encadre un contenu
clair.

Ce qui a changé : `--b` passe du bronze à l'encre (`#14171C`, blanc cassé en
sombre) ; neutres froids au lieu de chauds ; rayons `--r-md` 8 → 4 px ; plus
d'ombres de carte. Barre du haut, rail des modules et scène de connexion
passent à l'encre (`--ink`). Le bronze `--sig` devient la signature : filet
sous la barre du haut, onglet actif, cadre du logo, nœuds du globe. Le thème
sombre passe du bleu nuit au graphite. Les tuiles d'indicateurs du tableau
de bord (`kpiCard`, classe `kpi-tile`) mettent le chiffre en avant (28 px,
chiffres tabulaires). **La zone de lecture reste claire par défaut** : la
consigne « pas de fond très sombre » vaut toujours pour le contenu.

**Le mécanisme à connaître** : `.tb,.nav-wrap{--w:…;--t:…;--b:…}` redéfinit
les jetons **localement**. Tout ce qui, dans ces deux zones, lit un jeton
suit sans qu'on touche aux styles en ligne. Un élément ajouté dans la barre
du haut avec une couleur **en dur** ne suivra pas : utiliser les jetons.

Pas touché : les couleurs de gravité (un test l'exige), les documents
exportés (Word/PDF/PowerPoint/bulletin gardent leur bronze, codé en dur),
`NIV`, les couleurs de source du registre.

Mesuré (7 modules × bureau/mobile × clair/sombre, DOM rendu) : 0 texte sous
AA en clair hors « Recalculer » désactivé (exempté), comme avant. En sombre,
deux défauts antérieurs corrigés au passage : « FLASH INFO » blanc sur le
rouge clair (2,8:1) et la pastille « Collecte » verte foncée (3:1).
`scripts/test/salle-de-veille.test.js` garde la redéfinition locale des
jetons et le seuil AA des couples de jetons.

---

## La direction « Bleu nuit » et les visuels d'actu — 20/10/2026 (soir)

L'éditeur a jugé « Salle de veille » sans élégance, trop noire et sans
impact, et écarté aussi une maquette claire : il veut des **fondus de bleu
nuit** et une image liée à chaque actu, à la manière d'Opera News, partout,
rapports compris.

**Le sombre devient le défaut.** Le script du `<head>` pose `data-theme="dark"`
et ne revient au clair que sur `sentinel_theme_choix === 'light'`, écrit
**seulement** par le bouton (`toggleTheme`). L'ancienne clé `sentinel_theme`
était réécrite à chaque chargement par `appliquerTheme` : la relire aurait
figé en clair tous les utilisateurs existants sans qu'aucun l'ait choisi. Un
test l'exige. La consigne « pas de fond très sombre par défaut » écrite plus
haut dans ce fichier est **levée par l'éditeur**.

Jetons sombres : surfaces bleu nuit étagées (`--page-bg` #071431 < `--sf` <
`--w` #0F2450), action et signature en or `#E6BA6E` (texte bleu nuit dessus,
9,8:1), texte le plus pâle `--lg` à 6,9:1 sur une carte et 5,7:1 sur le halo
le plus clair du dégradé de page. Le bloc CSS « DIRECTION « BLEU NUIT » » ne
touche que le sombre, sauf les visuels d'actu. Gravité inchangée.

**Le visuel d'une actu : `visuelActu(a, taille)`**, une seule fonction pour la
vignette du Flux, « À la une » (Flux) et « Les faits du jour »
(`renderPanelATraiter`, donc tableau de bord et Synthèse) via `carteUneHtml`.

- L'image est celle de la **source** (`_media` du flux, sinon aperçu Open
  Graph pour une source fiable, au plus `VISUEL_OGP_MAX` = 24 par rendu),
  affichée depuis son adresse, **jamais copiée**, avec le domaine en crédit.
  Le crédit apparaît même quand `sourcesVisibles()` masque les noms de
  source : afficher l'image d'un tiers sans dire d'où elle vient n'est pas
  défendable. À trancher par l'éditeur s'il veut l'inverse.
- `https` seulement (la CSP refuse le reste) et motif strict : une adresse
  avec un guillemet ne devient jamais un `<img>`.
- Une vidéo ne se lit pas sur place (la CSP n'autorise aucun cadre) :
  vignette officielle YouTube (`i.ytimg.com`) ou repli, et un bouton qui
  ouvre la source.
- Sans image, un **repli de marque** dit pays, thème et gravité, au lieu
  d'une photo d'illustration qui laisserait croire à un document. Il est
  toujours sous l'image : une image qui ne charge pas le laisse apparaître.

**Mesurer sur les données réelles.** Ce bac à sable n'a pas de réseau : il ne
voit que des replis. `scripts/apercu-visuels.js` lit le cache publié, compte
dans la page (`mediaActu`) la part d'actus avec image, et photographie le Flux
et le tableau de bord ; le workflow `apercu-visuels.yml` le lance sur chaque
PR qui touche la page et dépose les captures en artefact. Informatif, il
n'échoue jamais une PR.

**Le logo de l'organisation (identité d'envoi).** L'éditeur a précisé que
l'identité d'envoi d'un rapport, c'est le nom **et le logo** de
l'organisation. Paramètres > Personnalisation de marque reçoit un champ logo :
l'image est réduite à `LOGO_MARQUE_MAX_PX` (360 px), gardée en data URL PNG
(JPEG si trop lourde) dans `sentinel_marque_perso` (`logoMarque`,
`logoMarqueRatio`), jamais envoyée à un serveur. `logoMarqueActuelle()` suit
la règle du nom : plan payant seulement. Imprimé en tête de l'aperçu HTML
(Flux, Agenda, Alertes, rapport complet, Synthèse), du Word, du PDF (à gauche
du titre) et de la couverture PowerPoint. `pmSaveMarquePerso` reconstruit tout
l'objet : un test exige qu'il garde le logo déjà enregistré.

Les rapports HTML montrent aussi l'image de la source à côté de chaque
article (même règle que `visuelActu`), sans repli quand il n'y en a pas, pour
ne pas coûter d'encre. **Pas encore fait** : le logo et les images dans le
bulletin quotidien (page publique produite par le job, sans personnalisation
d'utilisateur) et dans les cartes d'actu des Word/PDF/PowerPoint.

### Vidéos ouvrables, rapports détaillés, réglages d'affichage — 20/10/2026 (soir)

Trois demandes de l'éditeur, une passe.

- **Une vidéo s'ouvre comme un lien de source.** `lienVideoActu(a)` donne la
  page YouTube (`embed` devient `watch`), sinon le fichier vidéo `https` publié
  par la source, sinon l'article. Toute la surface du visuel est le lien
  (`.vact-play`, `inset:0`), le détail d'une actu porte « Ouvrir la vidéo »,
  et `resolveOGP` retient aussi `og:video`.
- **Les rapports ne s'arrêtent plus au titre.** `detailRapportActu(a)` :
  résumé (l'analyse, coupée à `RESUME_RAPPORT_MAX`, jamais un rappel du titre),
  cotation, publication, survenance, source si `sourcesVisibles()`, lien
  article et lien vidéo. Lu par l'aperçu HTML (`_apDetailActu`), le PDF
  (`articleItem`), le Word (`detailWord`) et le PowerPoint (`detailPptx` ;
  trois ou quatre actus par diapositive au lieu de cinq à douze titres).
- **Paramètres > Affichage**, pour tous les rôles, enregistré sur l'appareil :
  format (automatique / ordinateur / tablette / mobile), taille du texte
  (`zoom` de la zone de lecture), présentation compacte ou « magazine »,
  « économiser les données » (aucune image chargée ni aperçu demandé ; une
  vidéo reste ouvrable). Le format tablette (rail compact de 96 px, « À la
  une » sur deux colonnes) s'applique d'office entre 761 et 1180 px ; forcé,
  il ne vaut qu'à partir de 761 px. Ses règles sont écrites deux fois et un
  test exige qu'elles restent identiques.

`scripts/test/videos-rapports-affichage.test.js` (11 tests, tous vus échouer
sur la version précédente).

---

## La page de garde « capitales de nuit » — 20/10/2026 (soir)

Demande de l'éditeur, sur le modèle de mise en page de scutum-sf.com (on en
reprend la **composition** : grand titre en capitales calé à gauche, bouton
contour « En savoir plus », photo plein cadre — jamais un texte, un logo ni une
image) : « votre partenaire sûreté sur l'Afrique », avec des vues de nuit de
grandes capitales africaines qui se fondent les unes dans les autres derrière
le texte.

- La vidéo `hero.mp4` (1,9 Mo) et son affiche sont **retirées** ; six photos de
  Wikimedia Commons sous licence libre (CC0, domaine public, CC BY, CC BY-SA)
  les remplacent dans `web/assets/capitales/` : Abidjan, Lagos, Nairobi,
  Le Caire, Johannesburg, Addis-Abeba. `credits.json` porte auteur, licence et
  lien de chaque fichier.
- Elles ont été choisies et redimensionnées (1600 px) par
  `scripts/capitales-nuit.py`, lancé en CI (`capitales-nuit.yml`) : le bac à
  sable n'a pas de réseau. La CSP de l'accueil (`img-src 'self' data:`) impose
  de les héberger.
- **Crédit obligatoire** (CC BY / BY-SA) : légende sur l'image en cours, et
  liste complète en pied de page (`#credits-photos`) avec lien vers le fichier
  source, la licence et la mention « image redimensionnée ».
- Une seule image se charge d'abord (`src` + `fetchpriority`), les cinq autres
  portent `data-src` et ne sont demandées qu'à la fin de l'animation
  d'ouverture (`demarrerDecor`). Mouvement lent (fondu + zoom, cycle 42 s),
  coupé sous `prefers-reduced-motion`.
- Lisibilité tenue par un voile radial local et une teinte bleu nuit
  (`.scene::after`, multiply) ; vérifiée à l'œil sur les six photos.
  **Le contraste sur pixels n'a pas été remesuré** comme le 15/10 pour la
  vidéo : à refaire si une photo plus claire entre dans la rotation.

### Le pont à haubans d'Abidjan, et le contraste mesuré au pixel — 20/10/2026 (soir)

L'éditeur a demandé d'alterner aussi des vues du pont à haubans d'Abidjan
avec les capitales. `scripts/capitales-nuit.py` (`PASSE=pont`, workflow
`capitales-nuit.yml`) a cherché sur Wikimedia Commons : les deux premières
passes ont ramené des **péages et des skylines grises**, pas le pont —
la requête « Pont HKB » désigne un autre ouvrage que le pont à haubans, dont
les photos sont classées sous « Pont Hauban Abidjan ». Trois vues de Jean
Yves ESSIGAN (CC BY 4.0) retenues, intercalées dans l'ordre :
Abidjan, Lagos, **pont**, Nairobi, Le Caire, **pont**, Johannesburg,
Addis-Abeba, **pont** (cycle de 63 s, 9 photos). Elles sont **de jour** :
`data-diurne` les assombrit (`brightness(.6)`) pour tenir le niveau des vues
de nuit. Un test refuse deux vues du pont de suite et exige un crédit par photo.

**Contraste mesuré sur les pixels** (`scratchpad` : les 9 photos, au début et
à la fin du zoom, texte rendu transparent, 10ᵉ centile du contraste sous
chaque élément). Résultat : tout passe — pire cas du titre 11,4:1, du mot
clé en bleu clair 5,1:1 (seuil 3), des boutons 14:1. Le mot clé tombait à
**2,9:1 sur la vue du pont avant l'assombrissement** : c'est ce qui a imposé
`data-diurne`. Piège de mesure : sans couper les transitions CSS, les
boutons se mesuraient à 1,1:1 (mi-fondu) ; ce n'est pas un défaut de la page.
Ce banc n'est pas en CI (il demande Pillow) : le refaire si une photo entre
dans la rotation.

### Images des sources dans les rapports bureautiques

`chargerImagesRapport(arts, max)` embarque l'image de la source dans le PDF,
le Word et le PowerPoint. Un document ne peut pas pointer vers une adresse :
il faut les octets, que la page n'a pas le droit de demander par `fetch` (CSP
`connect-src`) et qu'on ne cherche pas par un relais public. L'image est donc
chargée comme l'écran le fait (`<img crossOrigin>`), redessinée à 480 px, et
n'est embarquée que **si la source autorise le partage** (canevas non teinté) ;
sinon le document garde le texte seul, sans repli. 24 images au plus par
document (16 en PowerPoint), 4 s par image, les plus graves d'abord, rien
si « économiser les données » est actif. **Non vérifié ici** : le résultat
avec de vraies images de source, ce bac à sable n'ayant pas de réseau — seuls
le câblage et le tri sont testés. Mesurer sur un export réel avant de parler
d'un taux d'images.

---

## Le rendu des exports, relu sur de vrais documents — 20/10/2026

L'éditeur a jugé le rendu des exports « pas satisfaisant ». Plutôt que de
deviner, de vrais documents ont été générés (PDF, Word, PowerPoint, aperçu
HTML) avec des actus à image, puis lus en images. Ce qui ne se voyait que là :

- **PDF** : un bandeau gris plat en tête ; l'image posée *sous* le texte de
  l'actu, donc lue comme l'illustration du titre de pays suivant ; une carte
  coupée entre deux pages (la ligne « Cotation » seule en haut de page) ; un
  titre de pays seul en bas de page.
- **Word** : titres de section dans le bleu par défaut du style Titre (la clé
  `run` d'un `Paragraph` docx ne colore que la marque de paragraphe) ; image
  avant le texte.
- **PowerPoint** : couverture claire dont le nom de 19 caractères, à 52 pt,
  passait sur deux lignes et chevauchait le sous-titre ; nom de marque écrit
  deux fois ; diapositives du Flux où la ligne « Cotation » de chaque actu
  recouvrait l'en-tête de la suivante ; « Page » recouvrant le numéro.

Corrigé : couverture **bleu nuit avec filet or** dans les quatre formats (le
logo de l'organisation sur une pastille blanche : un logo foncé reste lisible),
carte d'actu avec **barre de gravité et image à droite du texte**, mesurée avant
d'être dessinée pour qu'elle ne se coupe pas. `detailRapportActu` ne redit plus
la survenance quand elle tombe à la minute de la publication.

**Piège Word / LibreOffice :** les largeurs de tableau en pourcentage ne sont
pas respectées (cellules écrasées) ; les tableaux de ce fichier utilisent des
largeurs fixes en DXA avec `columnWidths`.

**Comment refaire cette mesure :** `docx`, `pdf-lib` et `pptxgenjs` se
récupèrent par `npm` (le proxy l'autorise) ; la page les demande à
`cdn.jsdelivr.net`, on intercepte avec `page.route()` et on les sert depuis
disque. `dlFile` est remplacé par une capture du blob. LibreOffice convertit
Word et PowerPoint en PDF, `pdftoppm` en images. Ne jamais juger un export à
son code : le lire.

**Non vérifié :** des images de source *réelles* dans ces documents (le bac à
sable n'a pas de réseau : un jeu d'images de test servi avec l'en-tête CORS a
validé la mise en page seulement), et le rendu dans Word lui-même
(LibreOffice a servi de lecteur). `exports-habillage.test.js` garde ces
choix, tous vus échouer sur l'ancien code.

---

## Le chargement des actus, mesuré — 21/10/2026

Signalement : « il plante sur PC et sur mobile », puis « actualisation 50 fois plus rapide ». Le banc (Chromium, 2 600 articles dans la fenêtre, page servie localement, script jetable) a trouvé trois causes, toutes de calcul et non de réseau — le bac à sable n'a pas Internet, la latence Supabase n'est donc **pas** mesurée ici.

**1. Le Flux écrivait toutes les cartes d'un coup.** 112 742 nœuds DOM, 7 Mo de HTML, 871 images, 3,8 s de gel (1,9 s mobile) avant le premier pixel. `renderFeed()` n'en écrit plus que `FLUX_PAGE` (40) selon le tri courant, « Afficher plus » ajoute la page suivante, et un filtre, un tri ou une recherche qui change repart de la première. **Les totaux restent vrais** : bandeau pays, « N critiques », « À la une » se calculent sur la liste complète (`artsTous`), seuls les cartes et la traduction préalable portent sur la page. Après : 135 ms, 1 944 nœuds, 18 images.

**2. Chaque lecture du cache reclassait tous les articles.** `rehydrateArticles` rappelait `detectPaysFromText` et `classify` (~14 ms par article) à l'ouverture, à chaque lecture du cache partagé et à chaque cycle : **15,8 s pour 2 600 articles**. Chaque article porte maintenant `_rv`, l'empreinte (`signatureCode()`, FNV-1a de **tout** le script inline, 13 ms) du code qui l'a classé ; le recalcul n'a lieu que si elle diffère, donc après un déploiement — ce qui garde le but du recalcul (un correctif de lexique prend effet sans attendre la collecte). Rien à incrémenter : changer une ligne change l'empreinte. Second passage : **5 ms**. Les deux analyseurs de flux estampillent à la création ; la publication du cache partagé rehydrate en entier avant d'écrire (les estampilles survivent : la fonction Edge ne filtre aucun champ).
Après un déploiement, les navigateurs recalculent **par tranches de 40 ms** (`rehydraterParLots`, budget `budgetMs`) au lieu de geler l'écran, et redessinent les modules une fois à la fin. Le job et la publication recalculent **en entier** (pas de budget) : publier un cache à moitié recalculé serait pire que ne rien changer.
**Limite connue** : l'empreinte ne couvre pas `web/js/noyau.js` (script externe). Aucune règle de classement n'en dépend aujourd'hui ; si `classify` en vient à en dépendre, il faudra l'y inclure.

**3. `fmtAge` recréait un formateur `Intl` par appel** (248 ms pour 2 600 articles). Formateurs construits une fois : 9 ms.

**Plantages répétés.** Les gestionnaires `error`/`unhandledrejection` ne faisaient que journaliser. Trois erreurs en dix secondes (`erreurRepetee`) affichent un bandeau « Réessayer » qui remet le Flux à zéro ; il ne bloque rien et se ferme.

**Zone de lecture et boutons.** Hauteur de bandeaux avant le Flux : **343 → 299 px** (bureau), **403 → 366 px** (mobile). Thème, diagnostic et format d'affichage passent dans un menu « Plus » (Actualiser reste seul, visible) ; les barres d'export (Flux, Synthèse, Agenda) se replient derrière un bouton « Exporter » ; la bannière de collecte tient sur une ligne ; sur mobile, recherche pleine largeur, pays + tri + ⟳ sur une ligne, filtres en défilement horizontal. **Les boutons visibles n'ont baissé que sur bureau (34 → 31)** ; sur mobile ils restent à 26–31. Règles mobiles écrites deux fois (écran étroit et `html.force-mobile`), comme partout.

**Ce que la mesure ne permet pas de promettre.** Lecture d'un cache partagé de 2 600 articles jusqu'à l'affichage : **20,2 s → ~1,5 s** (≈ 14×), le reste étant `updStats` (265 ms, `estRecentReel` rappelée sur toute la liste), `recalcAlertes` (~100 ms) et le rendu des fiches. Le passage répété (réouverture, cycle de 15 min) tombe de ~16 s à quelques millisecondes. **50× sur le chemin complet n'est pas atteint** ; la suite logique est de mémoïser `estRecentReel` et de ne recalculer les alertes que pour les pays dont les articles ont changé.

`scripts/test/chargement-lecture.test.js` : 16 tests, tous vus échouer sur l'ancienne version. Piège rencontré : une règle CSS `html.force-mobile .a,.b{…}` — la virgule laisse `.b` sans préfixe et la règle fuit sur le bureau (le tri s'étirait sur 1 360 px) ; un test le refuse.

---

## Connexion et inscription par code e-mail, sans mot de passe — 21/10/2026

Demande de l'éditeur : s'enregistrer et se connecter avec le seul e-mail, « comme avec Claude ». Deux portes, une seule mécanique : `signInWithOtp({shouldCreateUser:true})` crée le compte s'il n'existe pas et envoie le code, `verifyOtp({type:'email'})` ouvre la session.

- **Écran de connexion de l'appli** : l'e-mail et « Recevoir mon code par e-mail » sont l'action principale ; « Utiliser un mot de passe » (lien) révèle l'ancien champ, `doLogin` et « Mot de passe oublié » sont inchangés, « Créer un compte avec mot de passe » aussi. L'écran du code (`#otpForm`) accepte un code collé (espaces et tirets ignorés, 6 à 10 chiffres), valide tout seul à six chiffres, limite le renvoi à une fois par minute (compte à rebours) et dit en clair la limite de débit du serveur. La zone prioritaire est repliée sous « Options » (la carte tenait sur deux écrans).
- **Fenêtre « Essai gratuit » de l'accueil** : plus de mot de passe ni de confirmation ; l'e-mail et la case d'usage professionnel suffisent, nom/organisation/zone sont facultatifs (repliés). Après le code, le profil (plan gratuit, forfait souhaité) n'est écrit **que s'il n'existe pas** — un compte existant qui revient par là ne voit jamais son plan ou sa date d'essai réécrits — puis redirection vers l'appli (`#connexion-fraiche`).
- **Premier passage** : `_ouvrirSessionDepuisCompte` crée désormais le profil avec `plan:'gratuit'` et `createdAt`. Sans date, l'essai de 72 h ne s'éteignait jamais (`compteGratuitExpire` retourne faux sans `createdAt`). Rôle et statut restent décidés par le trigger serveur.
- **Reconnexion quotidienne préservée** (remplacée le 19/12/2026 : voir « Alerte touchée : l'actu, sans repasser par la connexion ») : `checkAuth` déconnecte toute session Supabase sans trace locale du jour. Un retour de lien e-mail ou l'arrivée depuis l'accueil n'en ont pas ; ils comptent comme une connexion du jour **seulement si** une session réelle existe ET que `last_sign_in_at`, lu sur la réponse du serveur, date de moins de deux minutes. Ajouter `#access_token=` ou `#connexion-fraiche` à la main ne contourne donc rien.

**Réglages que seul le propriétaire peut faire dans Supabase** (non vérifiables depuis ce bac à sable, sans réseau) : Authentication → Email Templates → **Magic Link** ET **Confirm signup** doivent contenir `{{ .Token }}` (sinon l'utilisateur reçoit un lien et pas de code ; le lien marche aussi, mais la page de saisie du code ne sert à rien) ; Authentication → URL Configuration → la page de l'appli (`https://ytl1-ops.github.io/SentiqS/SentiqS_Web.html`) dans les URL de redirection autorisées ; le fournisseur Email actif avec « Allow new users to sign up ». L'envoi par défaut de Supabase est plafonné (quelques e-mails par heure pour tout le projet) : pour du trafic réel, brancher un SMTP (Authentication → SMTP Settings). Longueur du code : 6 par défaut, le client en accepte jusqu'à 10.

**Page de garde.** L'animation d'ouverture (vidéo de marque, inchangée) sort désormais en fondu de 500 ms au lieu de disparaître d'un coup — seulement quand elle a joué : un saut (erreur, autoplay refusé) reste immédiat, jamais d'écran noir pendant un fondu — avec une barre de progression (`--p`, déclarée dans `:root` : le test des jetons l'exige) et, sur l'accueil, une entrée échelonnée du titre, de la promesse, des boutons et des chiffres, coupée sous `prefers-reduced-motion`. L'accueil dit sous les boutons : « Essai gratuit 72 h · votre e-mail suffit, sans mot de passe ».

**Vérifié** avec un faux client Supabase dans Chromium (bureau et mobile) : code faux → erreur, bon code → session ouverte, profil gratuit créé une fois, accueil → code → appli ouverte sans second écran de connexion. **Non vérifié** : l'envoi réel de l'e-mail et la lecture H.264 de la vidéo (ce build de Chromium n'a pas ce codec). `scripts/test/connexion-code.test.js` (12) et 4 tests dans `intro.test.js`, vus échouer sur l'ancien code (un seul, « un saut reste immédiat », passe aussi sur l'ancien : c'est une garde).

### Le code n'arrive pas : ce que le code peut et ne peut pas faire — 21/10/2026

Premier essai réel (YORO, 20/10 au soir) : l'écran « Entrez votre code » s'affiche, **rien dans la boîte ni dans les indésirables**. `signInWithOtp` n'a donc pas renvoyé d'erreur et aucun e-mail n'est parti. Cause la plus probable, **non vérifiable d'ici** (le bac à sable ne joint pas Supabase) : l'expéditeur intégré de Supabase ne livre qu'aux membres de l'équipe du projet et est plafonné à quelques e-mails par heure ; au-delà, l'envoi est refusé ou perdu. Aucun code côté page ne le contourne : il faut un fournisseur SMTP (Authentication → SMTP Settings), et le journal Authentication → Logs dit ce qui s'est passé pour chaque tentative.

Ce que la page fait désormais : une erreur d'envoi (SMTP, réseau, limite) est dite en clair ; après un refus à la première demande, le **mot de passe s'ouvre tout seul** ; l'écran du code porte « Pas de code ? Me connecter avec un mot de passe » ; la fenêtre d'inscription de l'accueil renvoie vers l'application. L'URL/clé du client (`zpdwqmliogxbuwirziny`) est celle des deux pages ; le tableau de bord lié à GitHub par le robot Supabase pointe un **autre** projet (`yttctytqjtmaiheegqky`) : régler le bon.

---

## Les rapports : émetteur, langue, rubriques — 21/10/2026

Signalement de l'éditeur : un Word sorti signé « SentiqS » alors que l'identité
d'envoi avait été changée, des libellés restés en français en mode anglais, des
actus listées en vrac.

- **L'émetteur signe tout.** `emetteurRapport(module)` (identité d'envoi du
  module, à défaut la marque) sert de couverture, d'en-tête et de pied de page
  dans Word, PDF, PowerPoint et aperçus. Avant, l'identité n'était qu'un suffixe
  « Partagé par » et la marque restait en grand. Plan gratuit : la marque.
- **Une langue, dite partout.** `trRapport()` est posé sur chaque puits de texte
  (TextRun Word, `_pdfSafe`, `addText` PowerPoint, `localiserHtmlRapport`). Il ne
  touche qu'aux libellés connus (dictionnaire `RAPPORT_EN_FIXE`, motifs ancrés) :
  **jamais un titre d'article**. Un libellé absent reste en français : en ajouter
  un au dictionnaire, pas ailleurs. Dates, cotation, survenance, villes, pays,
  mesures passent par `localeRapport()`, `libelleCotationR`, `paysR`, `VILLES_EN`.
- **Ce que la traduction ne couvre pas** : le traducteur gratuit est
  indisponible hors ligne ; `preTraduireRapport` compte les textes restés dans
  leur langue d'origine et `noteTraductionRapport()` le dit dans le document
  (Word, PDF, aperçu) au lieu de le taire. L'agenda et les mesures sont de la
  donnée saisie en français sans accents : non traduits.
- **Rubrique, puis pays, puis actus** (`groupesRubriquePays`). « Géopolitique » =
  catégorie politique + pays international, ou mot de `GEOPOLITIQUE_RE`. **Les
  sigles (ONU, UA, AES…) sont en `GEOPOLITIQUE_SIGLES_RE`, sensible à la casse** :
  en insensible, « un » du français faisait tout passer en géopolitique.
- **Les données pays passent au-dessus du titre, en gras** (`lignePaysArticle`) :
  pays — ville, niveau du pays, heure.

`scripts/test/rapport-langue.test.js` (8 tests, tous vus échouer sur l'ancien
code). Vérifié sur de vrais Word/PDF/PowerPoint FR et EN (docx/pdf-lib/pptxgenjs
servis en local, LibreOffice → PDF → images), lus page par page. Non vérifié :
Excel avec la vraie SheetJS, rendu dans Word lui-même.

---

## La connexion passe par Firebase — 21/10/2026

Le code de Supabase n'arrivait pas (expéditeur intégré réservé à l'équipe du
projet, SMTP requis). Décision : Firebase, plan gratuit Spark. Détail, quotas
et réglages de la console dans `FIREBASE.md`.

- `web/js/firebase.js` imite la **petite** partie de supabase-js que la page
  utilise (`auth.*`, `from(table)`), servie par Firebase Auth et Firestore.
  `getClientFirebase()` la renvoie dès que `web/js/firebase-config.js` est
  rempli ; `null` ramène tout sur Supabase. Le kit Firebase (~500 Ko) n'est
  chargé que dans ce cas.
- **Seules l'identité, les profils et le journal des connexions basculent.**
  Le cache d'actus, l'agenda, la configuration et le corpus passent par
  `getClientDonnees()`, toujours Supabase : un cache illisible ferait
  relancer à chaque visiteur sa collecte complète. Ne pas les rebrancher sur
  `getClientFirebase()` avant leur propre étape.
- **Pas de code à six chiffres** : Firebase envoie un lien. `verifyOtp()`
  répond `lien_seulement`. Le gratuit n'envoie que **5 liens par jour** pour
  tout le projet : la connexion Google (sans quota) et le mot de passe restent
  visibles, et `otp_err_quota` le dit en clair.
- Pas de déclencheur serveur : rôle et statut sont imposés par
  `firebase/firestore.rules`. L'adaptateur tente le rôle admin puis retombe
  sur `user` si les règles refusent — le code servi ne connaît jamais
  l'adresse de l'administrateur.
- La reconnexion du jour tient : `connexion_fraiche` n'est vrai que si
  l'adaptateur vient de conclure un lien ou une connexion Google dans la page.

Vérifié : `scripts/test/firebase.test.js` (17, sur un faux Firebase en
mémoire), la page dans Chromium avec le vrai kit servi en local (bouton
Google, textes « lien », aucune erreur). **Non vérifié d'ici** : un envoi
réel de lien et une connexion Google réelle (le bac à sable n'a pas de
réseau) — à faire sur la page publiée.

**Le premier chargement attendait le kit l'un après l'autre.** Sur la page
publiée, plus de 8 s avant l'écran de connexion : les trois scripts compat
(app, auth, firestore) se chargeaient en série, et seulement une fois
`checkAuth` atteint. Ils se téléchargent maintenant ensemble (`async = false`
garde l'ordre d'exécution, qui compte) et l'appli lance `charger()` dès
l'analyse de l'en-tête, pendant l'animation de garde. Deux tests de plus dans
`firebase.test.js`. **Non mesuré d'ici** (pas de réseau) : le gain réel sur
la page publiée.

**Agenda et hébergement suivent le 01/11/2026.** L'agenda partagé est écrit
par le job sous la clé `agenda` du même format que le cache
(`collecte_partagee/agenda`), lu par la page avant Supabase ; `firebase.json`
sert `web/` sur Firebase Hosting, publié avec les règles par le job `firebase`
de `gh-pages-deploy.yml` (Pages reste en parallèle). Le 403 de la collecte du
01/11 tenait à la console (règles et rôle IAM), pas au code :
`scripts/diagnostic-firebase.js` sépare les deux causes. Voir « Déployer »
dans `FIREBASE.md`.

**Deux administrateurs depuis le 21/10/2026**, à la demande explicite de
YORO : yorot225@gmail.com et a3fyee@gmail.com (le compte de la console
Firebase), listés dans `emailAdmin()` des règles. Une adresse de plus est un
octroi de droits : ne l'ajouter que sur demande du propriétaire, et recoller
les règles dans la console après.

---

## Le passage FR ⇄ EN, partout — 21/10/2026

Signalement de YORO : « les traductions des pages sont incorrectes, passage
d'une langue à une autre pas possible ». Mesuré dans Chromium : le sélecteur
n'existait que sur l'écran de connexion ; une fois connecté, aucun moyen de
changer de langue, et en anglais **1 044 textes** restaient en français —
environ 800 libellés écrits en dur dans les fonctions de rendu (hors `I18N`),
et 377 phrases de données saisies (agenda, incidents vérifiés, facteurs).

**Une seule table, appliquée au DOM rendu.** `web/js/langue.js` (moteur) et
`web/js/dico-en.js` (table FR → EN, 926 entrées), chargés dans l'en-tête. En
anglais, tout le DOM est traduit, puis un `MutationObserver` traduit ce que les
rendus ajoutent ; le retour au français restaure les originaux (gardés dans des
`WeakMap`). `I18N`/`data-i18n` restent en place : la table rattrape ce qu'ils
ne couvraient pas, sans réécrire 200 fonctions de rendu.

- **Ajouter un libellé : l'écrire dans `dico-en.js`**, jamais dans le rendu.
  Clé = le texte affiché ; accents, casse, espaces et ponctuation finale sont
  indifférents ; un `#` tient la place de chaque nombre, reporté dans l'ordre.
  Une phrase inconnue est cherchée par segments (phrase, tiret, `;`, `:`,
  virgule, `/`). Une phrase *dont une partie n'est pas un nombre* (date mise en
  forme, niveau) passe par `ajouterMotifs`, en fin de fichier.
- **Le contenu des sources n'est jamais traduit par la table** : `setLang`
  passe `estContenuSource` (titres et résumés présents dans `ALL`), et un test
  refuse un titre d'actu dans la table. La note du Flux le dit, avec le bouton
  « Traduire » de chaque carte. `translate="no"` exclut un élément.
- Les noms de pays, zones et villes ne sont pas dans la table : ils sont lus
  dans `PAYS_EN`, `ZONES_EN`, `VILLES_EN` à la première bascule.
- `trRapport` (rapports exportés) se rabat sur la même table.
- **Sélecteur FR/EN dans la barre du haut** (`.lang-switch-tb`) en plus de
  l'écran de connexion ; choix dans `sentinel_lang`, appliqué dans l'en-tête
  avant le premier rendu ; le module ouvert est redessiné à la bascule.

Vérifié : `scripts/test/langue-interface.test.js` (10), le test de fumée
bascule FR → EN → FR sur le vrai DOM (libellé d'avant et d'après la bascule
traduits, titre d'actu intact, retour exact au français), accessibilité du DOM
rendu inchangée (0/0/0), captures FR/EN des neuf modules et du Flux mobile.
**Non couvert** : les données d'agenda saisies *après* ce jour ne seront en
anglais que si on les ajoute à la table.

**L'accueil et les pages légales suivent depuis le même jour.** Même moteur,
table à part (`web/js/dico-site-en.js`, 349 entrées : ces pages n'ont pas besoin
des 926 de l'appli), même choix mémorisé (`sentinel_lang`) : passer en anglais
sur l'accueil ouvre l'appli en anglais. Le sélecteur (`web/js/langue-site.js`)
pose aussi `<html lang>` et traduit `data-l`, les étiquettes de colonnes des
tableaux empilés sur mobile, que le moteur ne lit pas. Pages légales : la
traduction est d'information, une note visible seulement en anglais dit que le
français fait foi, et les « À COMPLÉTER » sont traduits tels quels (le lecteur
anglophone voit le même manque). À 420 px et moins, l'accueil masque le nom à
côté du logo pour faire tenir le sélecteur (le nom reste dans `aria-label`).
`verifier-pages-hors-appli.js` mesure désormais les deux langues (48 rendus).
Les fiches pays restent en français seul.

**Fumée intermittente, antérieure à ce changement** : `test-fumee.js` voit une
fois sur deux ou trois un 404 sur `'%20+%20l.dataUrl%20+%20'` (chaînes
`'<img src="' + l.dataUrl + '"` des lignes ~11140 et ~18758, lues comme des
balises). Mesuré sur `main` aussi ; aucune insertion par le DOM ne le produit
(sonde sur `innerHTML`, `outerHTML`, `document.write`, `DOMParser`, `Blob`) :
piste la plus probable, l'analyseur de préchargement de Chromium qui reprend la
lecture au milieu d'un script. Non corrigé.

---

## Une seule langue à l'écran, pour les actus aussi — 21/10/2026

Consigne de YORO, le même jour : « ça peut être de l'arabe ou tout autre
langue. Les langues à afficher sont uniquement le FR ou le ENG, pas les 2 en
même temps. » La note du Flux annonçait l'inverse (« les titres restent dans
la langue de leur source ») et `L()` rendait le texte source dès qu'une
traduction échouait.

- **Un texte de langue connue n'est jamais affiché brut** (`texteEtranger`,
  `langueSure`) : arabe (alphabet), ou français / anglais / portugais reconnu
  par `detectLangue` sur au moins quatre mots. Pas encore traduit : « Traduction
  en cours… », la traduction part en arrière-plan (`_trPlanifier`, par lots) et
  les vues ouvertes sont redessinées (`redessinerVuesOuvertes`, sorti de
  `setLang`). Échec de tous les moteurs : « Texte en arabe — traduction
  indisponible pour le moment » / « Arabic text — translation unavailable right
  now », bouton Traduire et lien vers la source conservés. Même règle dans
  les rapports (la note de fin de document compte ces textes), le bouton
  Traduire et le partage.
- **Ce qui garde son texte, volontairement** : un texte court (noms de pays,
  villes, sigles) ou de langue incertaine (`detectLangue` → `other`). Les
  effacer sur une détection hasardeuse ferait disparaître du français. Ils
  sont quand même envoyés au traducteur, avec détection automatique.
- **Un moteur qui rend le texte inchangé** l'a jugé déjà dans la langue
  cible (`TR_DEJA_BON`) : ce n'est pas un échec.
- **En anglais, la table de l'interface passe d'abord** (`traductionTable`) :
  agenda, incidents et facteurs saisis en français ne dépendent d'aucun
  service.
- **Moteurs, dans l'ordre** : le traducteur intégré de Chrome (API
  `Translator`, 138 et plus : sur l'appareil, sans quota ; un modèle à
  télécharger n'est créé que depuis le bouton Traduire, qui fournit le geste
  exigé), puis Google, MyMemory, Lingva. MyMemory passait en premier alors
  que son quota est partagé par tous les utilisateurs.

**Non mesuré d'ici** (le bac à sable n'a pas de réseau, Google y répond par
sa page anti-robot) : le taux réel de traductions réussies dans le
navigateur d'un utilisateur. Si les services gratuits saturent, les cartes
diront « traduction indisponible » plutôt que de mélanger les langues :
c'est le choix de l'éditeur. La réponse durable est un service à clé
(DeepL, Google Cloud) appelé par le job de collecte, qui stockerait les
titres déjà traduits dans le cache partagé — décision du propriétaire
(clé, coût).

`scripts/test/une-langue.test.js` (7 tests, vus échouer sur l'ancien code).


### Traduites par le job, masquées tant qu'elles ne le sont pas — 19/11/2026

Demande de YORO : « des traductions automatiques générales selon les langues
choisies (FR / ENG). Masquer les actus non traduites. » Les services gratuits
appelés par chaque navigateur, à travers des relais publics saturés,
laissaient la plupart des titres sur « Traduction en cours… ».

- **Le job traduit pour tous** (`scripts/lib/traduction-actus.js`, appelé dans
  `collecte-planifiee.js` juste avant `ecrireCache`) : titre et chapô (coupé à
  `EXTRAIT_MAX_CARACTERES + 40`) vers le français ET l'anglais, rangés dans
  l'article (`a.tr = { en:{t,s}, fr:{t,s} }`), jamais vers la langue
  d'origine. Google « gtx » puis MyMemory, sans clé ; par paquets de même
  langue (une ligne par titre, 25 lignes ou 1 400 caractères) ; un paquet dont
  le nombre de lignes revient faux est rejoué titre par titre. La langue est
  celle que la page détecte (`langueSure`, ou `other` en détection
  automatique, titres seuls). Budget `TRAD_ACTUS_MAX_MS` (3 min, borné par
  l'échéance du passage) ; titres critiques d'abord, chapôs ensuite ; les
  traductions du cache précédent sont reprises sans requête. Un échec ne
  bloque jamais la publication.
- **La page sème `a.tr` dans `TR_CACHE`** (`semerTraductionsArticles`, en tête
  de `rehydrateArticles`) : `L()` les rend sans aucun service.
- **Masquage, listes seulement** : `actuLisible(a)` / `actusAffichables` —
  Flux (`getFiltered`), flash info, Recherche, détail d'un indicateur, faits
  du jour (`getArticlesATraiter`), Synthèse par thème, chronologie des
  Alertes. Une actu masquée part en traduction en arrière-plan et apparaît
  dès qu'elle arrive. Le Flux dit combien attendent (`.note-masquees`) : un
  Flux plus court en anglais ne doit pas se lire comme un pays calme.
- **Ne bougent pas, volontairement** : les comptes (`actusModules`, sinon un
  pays aurait moins de critiques en anglais), le niveau d'alerte
  (`getLiveAlertEvents`) et les documents à la demande (`getExportData`, qui
  gardent leur règle « (EN) … » du 14/11/2026). Un test l'exige.
- **Non mesuré d'ici** (pas de réseau, Google répond par sa page anti-robot) :
  le taux de traduction réel du job. Le journal du passage le dit
  (« Traduction des actus (FR/EN) : N reprise(s), N nouvelle(s)… »). Le
  premier passage a tout l'arriéré à traduire : il faudra plusieurs passages
  pour que l'anglais soit complet.

`scripts/test/traduction-actus.test.js` (12).

### Une seule langue dans tous les documents, et partout — 19/11/2026 (suite)

YORO, le même soir : « Tout type de rapport sera soit en FR soit en ENG selon
le choix de langue », puis « pareil pour les paramètres et les autres modules.
Boost le skill de traduction via GitHub ». Cela **remplace** la convention
« (EN) … » du 14/11/2026 dans les documents.

- **Exports à la demande** : `enDocument` traduit d'abord toutes les actus que
  le document peut contenir, puis `getExportData` / `getExportDataPeriode`
  écartent (`filtrerLangueDocument`) celles qui restent illisibles dans la
  langue. `noteTraductionRapport` dit combien, dont critiques et élevées. Un
  texte secondaire non traduit (chapô, description, recommandation, résumé de
  post) est omis : `L(t, true)`. Ce qui reste (titre d'agenda tiré d'une actu)
  porte la mention « Texte en anglais — non traduit », jamais le texte source.
  **Les exports changent** quand une actu n'est pas traduite : c'est la demande.
- **Présentation 1** : `faitsDuMois` écarte un fait au titre étranger sans
  `titreFr` (`faitEnFrancais`), `rediger` ne cite pas un chapô étranger non
  traduit. Le job reprend d'abord les traductions des actus (`a.tr.fr`) avant
  d'appeler un service.
- **Paramètres > Affichage** porte le choix de langue (`.lang-opt`, même
  `setLang` que la barre du haut). Les boîtes natives (`alert`, `confirm`,
  `prompt`) passent par la table en anglais (`messageDialogue`).
- **Audit du DOM** (9 modules × FR/EN, sections masquées comprises, cumul de
  novembre injecté) : restent des noms propres (Côte d'Ivoire, The Continent,
  Noël copte…), rien d'autre.
- **Passage de traduction seul** : `scripts/traduire-cache.js`, workflow
  `traduction-actus.yml`, toutes les heures, budget 8 min. Il lit le cache,
  détecte les langues avec la vraie page servie en local, traduit, relit
  l'annonce avant d'écrire (une collecte qui a publié entre deux reçoit les
  traductions), et **garde `updated_at`** : un cache traduit n'est pas plus
  frais, le croire masquerait une collecte arrêtée. Groupe de concurrence
  propre : partager celui de la collecte ferait remplacer une collecte en
  attente. Secret facultatif `MYMEMORY_EMAIL` (quota MyMemory 5 000 → 50 000
  caractères par jour). **Non mesuré d'ici** (pas de réseau).

`scripts/test/une-langue-partout.test.js` (6).

### Une traduction faite pour l'un sert à tous — 20/11/2026

Demande de YORO : « que les actus ouvertes persistent pour les autres, pour
empêcher de nombreuses sollicitations de traduction ». Le job couvre déjà le
texte d'une actu ouverte (titre et chapô, coupé comme dans la page à
`EXTRAIT_MAX_CARACTERES + 40`), mais une fois par heure et avec un budget ;
entre deux passages, chaque navigateur retraduisait les mêmes textes à chaque
ouverture (`TR_CACHE` ne vit qu'en mémoire).

- `trFetch` cherche d'abord dans Firestore `traductions/{clé}`
  (`web/js/traductions-partagees.js`), clé = SHA-256 de « langue cible \n
  texte envoyé » ; `_traduireParLots` le fait en une lecture groupée
  (`batchGet`) pour tout un Flux ou un rapport. Un service n'est appelé que
  pour ce qui manque.
- **Un navigateur n'écrit jamais une traduction partagée.** Première version
  (même jour) : le navigateur rangeait la sienne, et un compte pouvait en
  ranger une fausse, vue par tous. YORO : « garder la bonne traduction ».
  Désormais le navigateur dépose une **demande**
  (`traductions_demandes/{clé}` : texte, langue cible, auteur) ; le passage
  horaire (`scripts/traduire-cache.js` → `servirDemandes`,
  `scripts/lib/traductions-partagees-job.js`) la traduit avec les services
  du job, range le résultat (`par: 'job'`) et efface la demande. Une
  demande pire qu'inutile ne peut que faire traduire un texte que personne
  ne lira. Délai : jusqu'à une heure ; en attendant, chaque navigateur
  traduit pour lui seul, comme avant.
- `a.tr` du job passe toujours avant (semé dans `TR_CACHE`). « Traduire
  maintenant » (`force`) passe outre.
- Règles : `traductions` lue par un compte qui lit le cache d'actus, jamais
  listée ni écrite par un navigateur, suppression par l'admin ;
  `traductions_demandes` en création seule (clé recalculée par
  `hashing.sha256`, auteur = la session), illisible pour un navigateur. Le
  job, compte de service, passe hors des règles : clé recalculée, traduction
  rangée jamais réécrite, échec gardé trois jours puis effacé.
- Plafonds par onglet : 600 lectures, 300 demandes (quota gratuit Spark :
  50 000 lectures et 20 000 écritures par jour pour tout le projet). Délai de
  4 s : au-delà, ou sans compte, on traduit comme avant.

`scripts/test/traductions-partagees.test.js` (10 ; deux navigateurs et le
job sur un faux Firestore : le second navigateur n'appelle aucun service,
une fausse traduction d'un navigateur ne se propage pas). Règles éprouvées
sur émulateur en CI (11 cas de plus dans `verifier-regles-firestore.js`). **Non mesuré d'ici** : le taux de partage
réel (pas de réseau).

---

## GRSCI tenu à jour sur sa période, et plus aucun visuel de remplacement — 23/10/2026

Relecture du rapport d'octobre (forcé le 21) : **pas exploitable**. Il lisait
`donneesBulletinPays`, donc 36 h : deux faits ivoiriens pour « un mois »,
Bénin et Liberia vides, la peine de mort au Burkina Faso en six puces (une par
média), Ménaka trois fois, des titres anglais, « VIII » coupé en « VII / I »,
un espace de largeur nulle qui coupait « GRÈVE ». Et la règle « premier
passage à partir du 24, refus d'écraser » l'aurait gardé comme rapport du mois.

- **Matière du mois** : `faitsMoisPays(cy, depuisMs)` (page) lit `ALL` ET
  `HISTORIQUE` (qui garde désormais `url` et `_dateNonFiable`), au-dessus du
  normal, hors sport, hors source à date non fiable. Le job **cumule** ce relevé
  à chaque passage dans `web/rapports/GRSCI/faits-AAAA-MM.json`
  (`scripts/lib/faits-grsci.js`). C'est ce cumul qui fait le mois.
- **Un fait = une puce** : `regrouper` replie les titres d'un même pays qui
  partagent ≥ 3 racines (60 % du plus court) ou ≥ 4 (50 %), **à moins de quatre
  jours d'écart** — la garde contre la fusion de deux attaques distinctes dans
  la même région. Les médias sont listés sur la ligne « Sources : ». Tri :
  gravité puis date ; dix faits par rubrique ou par pays.
- **Une langue** : le job traduit les titres en/pt/ar par `trFetch` (120 par
  passage), garde `titreFr` dans le cumul ; à défaut le titre porte `(EN)`.
- **Toujours disponible sur sa période** (demande de YORO) :
  `rapportsAActualiser` réécrit le rapport du mois au premier passage de chaque
  jour, période du 1er à aujourd'hui (affichée en couverture et dans la liste
  du module Rapports) ; le mois écoulé est réécrit une dernière fois le
  lendemain de sa fin (1er → dernier jour) puis ne bouge plus. `jour` dans
  `index.json` = fin de la période. Conséquence : LibreOffice s'installe une
  fois par jour pour le PDF.
- **Octobre 2026 n'est que partiel** : le cumul ne commence qu'à la fusion ;
  ce qui précède ne vient que de la profondeur des flux RSS relus à chaque
  passage. Novembre sera le premier mois complet.

**Visuels** : sans photo ni vidéo de la source, **rien** ne s'affiche (ni
repli de marque, ni cadre) — `.vact.sans-img:not(.vact-video){display:none}`.
Le repli ne reste que sous une vidéo sans vignette. Une image en échec
disparaît ; un aperçu Open Graph arrivé plus tard fait apparaître le cadre.
Mesuré dans Chromium : sans rien → `display:none`, hauteur 0.

- **Cotation et indice de confiance, revenus dans le rapport** (« oui, go »
  de YORO, 23/10/2026, qui revient sur le choix du 21/10) : chaque fait porte
  « Cotation : Confirmé / Probable / Non confirmé » (`cotationArticle`, même
  règle que le bulletin ; un fait repris par deux médias distincts au
  regroupement devient Confirmé ; une cotation ne redescend jamais dans le
  cumul) ; la première page de chaque pays et de chaque rubrique ivoirienne
  porte « Indice de confiance : … (motif) ». Le niveau d'alerte coloré et le
  score restent absents : le test du vocabulaire les interdit toujours.
  **L'indice de confiance a été retiré du rapport le 14/11/2026** (YORO : « les
  conf sont incompréhensibles, à supprimer ») ; la cotation reste. Le test du
  vocabulaire l'interdit désormais. Il reste affiché à l'écran, dans les
  exports à la demande et dans les bulletins quotidiens.

`scripts/test/grsci-mois.test.js` (11 tests).

### Faits marquants rédigés, avec la photo de la source — 23/10/2026

Demande de YORO, le même jour : « un rapport avec des textes détaillés pour
présenter les actu marquantes avec des photos et pas un ensemble de titres ».

- **Quels faits** (`planRapport`) : les quatre plus graves de la Côte d'Ivoire,
  chacun dans sa rubrique, et le plus grave de chaque pays de la sous-région
  ont une page rédigée ; le reste reste en liste. Un fait modéré n'a une page
  que s'il est le plus grave de son pays. Jamais rédigé ET listé.
- **Le texte** (`scripts/lib/redaction-grsci.js`) n'invente aucun fait :
  Contexte (date, lieu — la ville seulement si le texte la nomme, jamais la
  capitale par défaut —, rubrique, nombre de médias), « Ce que rapportent les
  sources » (le chapô de chaque média, cité et attribué, deux au plus ; sans
  chapô, il le dit), Enjeux sûreté (un repère par famille d'événement, le titre
  décidant avant le chapô), sources avec liens, cotation. L'intercalaire dit
  que les enjeux sont des repères à valider par l'analyste.
- **La photo** (`scripts/lib/photos-grsci.js`) est téléchargée par le job
  (Node a le réseau, la page non) : l'image du flux, sinon l'og:image de
  chaque article du fait ; JPEG ou PNG, 240 × 140 au moins, 1,5 Mo au plus.
  Crédit « Photo : © domaine » avec le lien. **Sans photo, rien** : le texte
  prend la largeur. L'adresse trouvée et le chapô traduit sont gardés dans le
  cumul du mois.
- Le PowerPoint choisit le plus grand corps (14 à 11 pt) qui tient dans la
  page, pour ne jamais déborder sur le pied.

Vérifié sur de vrais PowerPoint et Word (LibreOffice → PDF → images) avec des
photos de test. **Non vérifié d'ici** : de vraies photos de sources et la
traduction des chapôs (pas de réseau). `scripts/test/grsci-marquants.test.js`
(8 tests ; ceux qui touchent au rapport vus échouer sur l'ancien code).

**Chaque actu est une fiche, avec texte et photo (14/11/2026).** YORO a
refusé la liste de titres (« toutes les actu doivent être présentées avec
texte et image si disponible ») : les faits non rédigés ne sont plus « ❑ titre
/ ▪ source » mais des fiches, deux par page (`FAITS_PAR_PAGE = 2`) — titre en
phrase, extrait cité du chapô (360 caractères, `ficheTexte`), sources avec
lien, date et cotation, photo de la source à droite avec « Photo : © site ».
Sans photo, rien. Même contenu dans le Word (`ficheWord`). Le job illustre et
traduit désormais `faitsIllustres` (rédigés d'abord, puis les fiches : quand
le budget s'épuise, ce sont les fiches qui attendent) ; une fiche ne traduit
que son premier extrait, et un extrait non traduit porte « (EN) » comme le
titre (`fr`/`langue` sur les extraits de `regrouper`). Le rapport de novembre
passe de 42 à 77 pages. Rendu relu avec LibreOffice et des photos de test :
**non vérifié avec de vraies photos de source** (pas de réseau ici).
`scripts/test/grsci-fiches.test.js` (4, vus échouer sur l'ancien code).

**Une analyse après chaque actu (24/11/2026).** Demande de YORO :
« Présentation 1, réalise des analyses après chaque actu publiées ». Chaque
fiche porte un paragraphe « Analyse : » ; chaque fait rédigé, une section
« Analyse sûreté » (qui remplace « Enjeux sûreté »). Même texte dans le
PowerPoint, le Word et donc le PDF (`redaction.analyserFait`,
`g.texteAnalyse`). Sans modèle de langue, rien d'inventé :
- **Lecture** : recoupement (N médias, ou source unique à confirmer), puis,
  pour les seules familles d'incident, la place du fait parmi ceux de même
  nature dans le pays sur la période, **comptés par jour** (deux reprises du
  même naufrage le même jour se comptaient l'une l'autre et faisaient une
  « série ») ; « série » à partir de trois jours en quatorze. Aucun mot de
  gravité : le niveau « crit » de la veille (« 2 morts par jour sur les
  routes ») n'est pas une gravité de terrain.
- **Implications** : le repère par famille (`ENJEUX`) ; **À surveiller** : les
  signaux qui feraient évoluer la lecture (`SURVEILLER`).
- Familles revues en relisant le cumul de novembre : un titre de procédure,
  déclaration, rencontre ou coopération sans mot d'événement est un **fait de
  contexte** (« le Parquet fait le point sur les poursuites pour terrorisme »
  recevait « menace armée sur les axes ») ; « s'attaque aux violences » n'est
  pas une attaque ; familles `homicide` et `drame` (suicide, noyade) ajoutées ;
  « accident » avant « homicide » ; « marché » ne vaut plus « marche » ;
  « drone » seul et « loi de finances » ne comptent plus.
- L'extrait d'une fiche passe de 360 à 300 caractères pour faire place.
Mesuré sur le cumul de novembre (CI + 9 pays) : 120 actus, 120 analyses
(107 fiches, 13 rédigés), 77 pages avant et après, mêmes lignes de sources,
XML du PowerPoint valide. Les familles restent des règles de mots : une
partie des repères tombe à côté, d'où la note de l'intercalaire (« à valider
et compléter par l'analyste »). `scripts/test/grsci-analyse.test.js` (6, vus
échouer sur l'ancien code).

**Un « & » dans une adresse cassait le PowerPoint (14/11/2026).** pptxgenjs
écrit l'adresse d'un lien sans l'échapper dans le `.rels` de la diapositive :
le rapport de novembre portait un lien Guinéematin à paramètres `utm_…&…`,
`slide33.xml.rels` était du XML invalide, et PowerPoint refusait le fichier
(LibreOffice, tolérant, le convertissait quand même en PDF : le défaut ne se
voyait pas au rendu). Toute adresse passe par `urlPptx` / `lienPptx`. Après une
génération, valider le XML de chaque partie (`lxml` sur `ppt/**/*.xml|rels`)
plutôt que se fier à la conversion LibreOffice.
`scripts/test/grsci-liens-xml.test.js` (2, vus échouer sur l'ancien code).

**Le rapport a un budget, et il passe après tout le reste (27/10/2026).** Le
premier passage après la fusion (n° 1141) a fini sa collecte en cinq minutes,
puis a tourné quinze minutes dans les traductions et les photos sans écrire
une ligne : la garde de 20 minutes l'a tué **avant** le commit de l'archive et
le PDF. Traductions et photos s'arrêtent désormais à l'échéance du passage
(`limiteGrsciMs`, `scripts/lib/fenetre-collecte.js`), chaque traduction est
bornée à 15 s (`avecDelai` : une promesse qui ne revient jamais ne suspend
plus le job), et le rapport est écrit avec ce qui a été obtenu ; le journal
dit combien de titres sont reportés au passage suivant.
`scripts/test/grsci-budget.test.js` (4, vus échouer sans le correctif).


### Plus de nom GRSCI ; l'émetteur se configure — 27/10/2026

Décision de YORO : « supprime la mention GRSCI mais garde le modèle de
présentation », puis « le logo et l'identité d'envoi pourront être insérés ».
Le rapport garde toute sa mise en page (couverture, sommaire, rubriques,
pages pays, faits rédigés, MERCI) mais ne porte plus ni le nom, ni le sigle,
ni le logo du groupe : couverture « RAPPORT MENSUEL / DE SÛRETÉ », dossier
servi `web/rapports/mensuel/`, case `rapport_mensuel` du lancement manuel,
libellés du module Rapports. Un test refuse toute mention du groupe dans le
PowerPoint, le Word, le module Rapports et le dossier servi.

**L'émetteur est un fichier du dépôt**, `scripts/config/rapport-mensuel.json`
(`identite`, `signature`, `logo` : PNG/JPEG posé à côté). Le job ne voit pas
Paramètres > Personnalisation de marque, qui vit dans le navigateur de chaque
utilisateur. Sans fichier ou avec un logo illisible : SentiqS, sans logo —
jamais un rapport bloqué. Les noms de fichiers du code (`rapport-grsci.js`,
`faits-grsci.js`…, variables `GRSCI_*`) sont restés : le lecteur ne les voit
jamais, et les renommer n'apportait que du risque.

**Avant de lancer une génération à la main** (case `rapport_mensuel`),
demander d'abord à YORO l'identité d'envoi et le logo à insérer (pièce jointe
ou copier-coller), consigne du 27/10/2026 ; SentiqS est le nom par défaut.

**L'identité se donne au lancement, et tient pour le mois (14/11/2026).**
Règle de YORO : « si aucune précision, le rapport sort sous le nom de SentiQs
(par défaut). Toujours demander la précision de l'identité d'envoi. » Le
lancement manuel porte trois champs, `identite_envoi`, `signature_envoi`,
`logo_envoi` (nom d'un PNG/JPEG posé dans `scripts/config/`, jamais un chemin).
Ce qui est saisi est écrit dans `web/rapports/mensuel/emetteur-AAAA-MM.json`
(`fixerEmetteurMois`) et relu à chaque réécriture quotidienne du mois
(`emetteurDuMois`) : sans ce fichier, le passage du lendemain repasserait le
rapport sous SentiqS. Champ vide : SentiqS, et le journal le dit (« émetteur
par défaut »), jamais en silence. Les rapports déjà générés ne sont pas
retouchés. `scripts/test/emetteur-mois.test.js` (4, vus échouer sans le
correctif).

---

## Mobile : la page défile d'un bloc — 22/10/2026

Capture de YORO sur téléphone (texte agrandi par le navigateur) : barre du
haut coupée à droite, puis « Cliquez sur Actualiser », collecte, flash info,
filtre pays, onglets, en-tête du module ; en bas la note d'aide et un pied de
page en capitales sur neuf lignes. Le contenu tenait dans une bande de
quelques dizaines de pixels. **La cause n'était pas un bandeau de trop mais la
coque** : `body` à `100dvh` et `overflow:hidden`, seule `.main` défilait, donc
chaque bandeau se payait sur la zone de lecture — et un texte agrandi par le
téléphone multipliait la note.

Sur mobile (écran étroit et `html.force-mobile`, règles écrites deux fois,
bloc « MOBILE : LE CONTENU D'ABORD ») : la page défile d'un bloc, seule la
barre du haut reste collée (Actualiser, langue, compte) ; le bandeau « Cliquez
sur Actualiser » est masqué (il redoublait le bouton) ; la collecte tient sur
une ligne fine ; la note d'aide disparaît ; le pied de page n'est plus collé ni
en capitales ; la barre du haut ne déborde plus (badge Admin en icône, texte
« Collecte » masqué). Le mode plein écran d'un module garde sa coque.

**Piège :** un `overflow` sur le `body` en fait un conteneur de défilement, et
la barre collée cesse de coller (mesuré : `top` à −700 px après défilement).
`overflow:visible` sur le body, c'est `html` qui défile.

Mesuré à 360 px, texte à 135 % : haut du contenu 246 → 169 px, aucun débordement
horizontal (la barre du haut dépassait de 48 px), première carte du Flux
entière sur le premier écran. `scripts/test/mobile-contenu.test.js` (4, vus
échouer sur l'ancien code).

**Pas d'image, pas de cadre (23/10/2026).** Consigne de YORO : « ne rien
afficher si absence de photo ou de vidéo », partout. Le repli de marque de
`visuelActu` (pays, thème, gravité) reste dans le balisage mais une règle
globale le masque avec son cadre (`.vact.sans-img:not(.vact-video)`, et
`.det-visuel` qui le contient) : bureau et mobile, Flux, À la une, faits du
jour, détail. Une image qui échoue pose `sans-img` et disparaît ; un aperçu
Open Graph arrivé plus tard l'enlève et fait apparaître l'image. Une vidéo
sans vignette garde son bouton. Sur mobile, l'en-tête « TABLEAU DE BORD »
(`#dashEntete`), qui redisait l'onglet actif, est masqué.

### « Présentation 1 » — 01/11/2026

Demande de YORO : « Le terme GRSCI ne doit pas figurer dans l'appli. À
présenter sous le vocable Présentation 1. » Le modèle s'appelle désormais
**Présentation 1** dans le module Rapports (FR et EN, ligne écrite
directement en anglais en mode EN), dans le titre du document (propriétés
PowerPoint/Word) et dans le nom des fichiers téléchargés
(`Presentation-1-AAAA-MM.pptx|docx|pdf`). La couverture du document garde
« RAPPORT MENSUEL DE SÛRETÉ ». Le sigle subsistait dans le **texte
alternatif** des images du PowerPoint (pptxgenjs y écrit le chemin du fichier
à défaut d'`altText`) : images déplacées dans `scripts/assets/presentation-1/`
et chaque `addImage` porte un `altText`. Un test refuse le sigle dans la page,
la table EN, les images et leurs textes alternatifs.

---

## La validation des faits par un analyste — 13/11/2026

Recommandation n° 2 du comparatif avec les plateformes du marché (Factal,
Seerist et Crisis24 vendent la signature humaine sur un fait). Décisions
déléguées par YORO le même jour : il valide seul pendant le pilote, chaque
matin avant le bulletin de 7 h GMT, et **la configuration doit alléger son
travail**.

- **Grille de l'Amirauté** côté analyste (lettre = source, chiffre =
  information), trois mots côté client : « Validé analyste », « Infirmé par
  l'analyste », ou la cotation automatique. Confirmer exige une information
  1 à 3, infirmer 4 ou 5 ; le 6 ne permet ni l'un ni l'autre
  (`validationValide`, noyau, et les règles Firestore disent la même chose).
- **Clé stable** (`cleValidation`) : pays + titre normalisé, pas l'id de
  l'article, qui change aux fusions du dédoublonnage.
- **Pré-tri** (`trierPourValidation`, noyau) : *jugement* = tout critique et
  tout élevé à source unique ; *lot* = élevé ou modéré recoupé par une source
  capable d'alerter, validable en un clic ; *écartés* = modéré à source unique,
  qui garde sa cotation automatique, motif affiché. Un critique n'est jamais
  validé en lot.
- **Stockage** : Firestore `validations/{cle}` (lu par tout compte connecté,
  écrit par l'admin en son nom) et `journal_validations` (ni modifiable ni
  effaçable). Le journal est écrit **avant** l'état : sans trace, pas de
  validation.
- **La validation ne touche ni au niveau ni au score**, et un test l'exige : le
  job qui calcule l'archive ne lit pas ces collections, les deux
  divergeraient. Les données du job (bulletin, rapport mensuel) gardent leurs
  deux appels directs à `cotationArticle`, un test les compte.
- **Profils de lecture** (`correspondProfil`) : le Flux propose « Vue Sûreté »
  et « Vue Finance » sur la même base de faits, et la puce « Validés
  analyste ». La vue Finance retient aussi une grève ou une pénurie classée
  sécurité (`MOTS_FINANCE_RE`, mots entiers : « or » anglais et « portrait »
  ne passent pas).

`scripts/test/validation-analyste.test.js` (16 tests, vus échouer sur l'ancien
code).
## Chantier visuel du 13/11/2026 — l'écran seulement, les exports à l'identique

Demande de YORO : un rendu digne d'un outil pour experts, sans changer un
chiffre, et **sans toucher aux synthèses générées à la demande**. Règle de ce
chantier : les générateurs (Word, PDF, PowerPoint, aperçu imprimable, bulletin,
rapport mensuel) et leur mise en page validée ne bougent pas.

Premier incrément, mesuré sur le cache publié du jour (2 253 articles) :
`.kpi-grid` passe d'`auto-fill` à `auto-fit` (les sept indicateurs laissaient
une colonne vide à droite sur bureau ; la septième tuile, seule sur sa ligne
sur téléphone, prend toute la largeur) ; l'en-tête de la carte régionale
(`.carto-hd`) passe à la ligne au lieu de tasser son titre sur quatre lignes.
Bloc CSS « CHANTIER VISUEL », placé **avant** le bloc « MOBILE : LE CONTENU
D'ABORD » : le test de parité de ce bloc lit tout jusqu'à `</style>`.

**Preuve que les exports ne bougent pas.** Les 14 documents (Flux, Synthèse,
Alertes, Rapport complet × Word/PDF/PowerPoint, plus les deux aperçus HTML)
sont générés par la vraie page sur le même cache, à heure figée
(`page.clock.setFixedTime`), avant et après, puis comparés. Deux sources de
bruit à neutraliser, sinon tout paraît « différent » : `docx` tire au hasard
les identifiants de relation (`rId` + 20 caractères, tirets et soulignés
compris), et `pdf-lib` réordonne ses objets — les PDF se comparent sur le texte
(`pdftotext`) et les pages rendues (`pdftoppm`), pas à l'octet. Résultat :
14/14 identiques.

Deuxième incrément, le Flux sur téléphone : la date de survenance de l'en-tête
de carte (`.art-top .survtime`) était insécable à côté de la pastille de
gravité flottante ; une date longue (« dim. 7 février à 12:00 UTC (7 février
2027) ») sortait de la carte et sa fin était rognée — 3 cartes sur 39 à 390 px,
6 à 360 px. Elle passe à la ligne sur mobile (règle écrite deux fois). Mesure :
éléments qui dépassent le bord de leur carte, 6 → 0. Exports : 14/14 identiques.

Troisième incrément, la tablette (761 à 1180 px, et le format tablette
forcé) : le bandeau « Cliquez sur Actualiser » tenait sur trois lignes à
820 px — l'action, son détail renvoyé à la ligne, la pastille de détection
dessous. L'action et son détail se suivent dans le même paragraphe et la
pastille passe à droite, sans rien masquer. **Piège** : `.proxy-bar .pb-body`
(bloc « Salle de veille ») impose `flex-wrap:wrap` ; sans `nowrap` explicite
la pastille retombe dessous. Mesure : bandeau 76 → 45 px, première carte du
Flux 31 px plus haut ; téléphone et bureau inchangés. Exports : 14/14
identiques.

Quatrième incrément, la page d'accueil (`web/index.html`), **hors du héros**
(texte sur photo, contraste mesuré au pixel : rien n'y bouge). À 390 px, les
cartes de corrélation collaient le thème et son compte (« #inflation12 pays · »)
et cassaient le compte au milieu : il passe sous le thème. Les pastilles des
maquettes ont une largeur fixe, les titres s'alignent. Sur téléphone, 220 px
de vide entre deux sections deviennent 128 (page 11 257 → 10 847 px).
**Piège** : un premier jet mettait le compte en `nowrap` ; en anglais
« 12 countries · 20 art. » est plus large que la carte et
`verifier-pages-hors-appli.js` a vu la page déborder à 390 px. Le contrôle
mesure les deux langues : le lancer avant de croire une règle de texte sûre.

**Les chiffres de l'accueil suivent l'outil (13/11/2026).** L'accueil annonçait
« 484 sources » (hero et couverture) et une fenêtre de « 12 h » / « <12h »
(étape « Collecte continue », couverture, balise description) alors que le
registre `SRCS` compte 576 entrées et que la fenêtre vaut 36 h depuis le
06/09/2026. Corrigé, et un test lit le nombre d'entrées de `SRCS` et
`FENETRE_ACTUALITE_MS` dans la page : un chiffre de l'accueil qui diverge le
fait tomber. 576 compte **toutes** les entrées du registre, requêtes Google
News comprises (voir « Les quatre arbitrages du 07/09/2026 » : elles ne
nourrissent que l'historique) — c'est ce que « sources suivies » veut dire,
pas « sources capables d'alerter ». **Grille des forfaits, même soir** :
l'éditeur a fait retirer de l'offre gratuite « Flux 12h » (aucune limite à
12 h n'est appliquée) et « Publicités affichées » (la publicité a été
retirée) ; le reste de la grille ne change pas, un test le garde. La grille
d'un administrateur qui l'aurait modifiée dans son navigateur
(`sentinel_pricing_v1`) n'est pas touchée : c'est sa copie locale.

---

## Prêt à vendre : forfait verrouillé, actus réservées aux comptes, droits — 13/11/2026

Trois blocages de vente relevés dans l'état des lieux du 13/11/2026.

- **Le forfait ne s'attribue plus soi-même.** Les règles Firestore refusent
  qu'un utilisateur crée son profil avec un forfait payant ou touche à `plan`,
  `paiement`, `echeance`, `dlQuotaOverride`, `accesJusquau` ; `createdAt` ne
  s'écrit qu'une fois (`commercialInchange`). Seul l'admin les change.
  **Reste côté client** : les contrôles de forfait lus dans `localStorage`
  restent falsifiables dans le navigateur ; ce qui compte (les données) est
  protégé par les règles. L'essai de 72 h n'est pas imposé par les règles
  (`createdAt` est une chaîne).
- **Le cache d'actus et l'agenda ne se lisent plus sans compte.**
  `collecte_partagee` : lecture si `profilActif()` (était `if true`). La page
  lit avec le jeton Firebase (`auth.jeton()`, `_entetesFirestore()`) et ne lit
  rien sans lui ; le job, `verifier-fraicheur-cache.js` et
  `apercu-visuels.js` lisent avec le compte de service
  (`FIREBASE_SERVICE_ACCOUNT`). Les règles ne prennent effet qu'au déploiement
  du job `firebase` de `gh-pages-deploy.yml`.
- **Droits sur les contenus.** Les images des sources ne vont dans un document
  exporté que si l'utilisateur le choisit (Paramètres > Affichage, « Images des
  sources dans les documents exportés », défaut : texte seul). L'extrait d'un
  rapport passe de 900 à 400 caractères et se dit « extrait cité ». L'écran
  n'est pas touché : il affiche depuis l'adresse de la source, avec son crédit.

`scripts/test/verrou-vente.test.js` (6) et `droits-contenus.test.js` (5), vus
échouer sur l'ancien code.

---

## L'application Android et la suppression du compte — 13/11/2026

**L'application est une « Trusted Web Activity »** (`android/`) : elle ouvre
`https://sentiqs-235ce.web.app/SentiqS_Web.html` en plein écran, sans aucune
logique propre. Le site se met à jour sans republier l'app. Elle ne demande
qu'Internet. L'ancienne app Expo (`app/sentinel-app/`) n'est pas celle-ci.

- Construite **en CI seulement** (`.github/workflows/android.yml`) : le bac à
  sable n'a ni SDK Android ni accès au dépôt Maven de Google. Une PR qui
  touche `android/` la compile ; le lancement manuel produit l'AAB, signé si
  les secrets `ANDROID_KEYSTORE_*` existent.
- **Barre d'adresse ou plein écran** : Android ne passe en plein écran que si
  le site publie `/.well-known/assetlinks.json` avec l'empreinte SHA-256 de la
  clé de signature de la Play Console. `scripts/assetlinks.js` l'écrit avant
  chaque publication Firebase depuis la variable de dépôt `TWA_SHA256`.
  `firebase.json` ignorait `**/.*`, donc `.well-known` : corrigé.
- Icônes et bannière Play Store dessinées par `scripts/icones-app.py`
  (Pillow, fichiers commités). Manifeste web : `web/manifest.webmanifest`.

**Suppression du compte par l'utilisateur** (exigence du Play Store) :
Paramètres > « Supprimer mon compte », confirmée en tapant SUPPRIMER/DELETE,
et la page `web/legal/suppression-compte.html` qui dit comment faire.
`auth.supprimerCompte()` (adaptateur Firebase) exige une connexion de moins de
cinq minutes **avant** de toucher à quoi que ce soit, supprime le profil puis
l'identité, et refuse un compte administrateur. Les règles autorisent un
utilisateur à supprimer son seul profil, jamais un profil admin.

**Trouvé en passant** : le tableau des utilisateurs de l'administration,
écrit en dur dans le HTML servi, contenait le nom et l'adresse d'un
utilisateur réel. Remplacé par une ligne vide (le tableau est reconstruit au
rendu).

`scripts/test/suppression-compte.test.js` (7) et
`application-android.test.js` (6).


---

## Un bulletin pour chacun des 54 pays — 13/11/2026

Demande de YORO : « que chaque pays autre que la Côte d'Ivoire ait des
rapports également ». Le bulletin quotidien (`scripts/lib/bulletin.js`) ne
couvrait que le pays pilote ; il couvre désormais les 54 pays suivis par la
page, même forme (cinq blocs, cotation, « ce que nous ne savons pas »), même
règle « un par jour à partir de 6 h GMT ».

- **Avis officiels** : une table `CONSEILS` donne, pour chaque pays, le nom
  tel que l'écrivent le FCDO, le Département d'État et France Diplomatie (ils
  diffèrent : `congo` / `republic-of-the-congo`, `cape-verde` / `cabo-verde`).
  Écrite sans réseau : `scripts/verifier-conseils-voyageurs.js` (workflow
  `conseils-voyageurs.yml`, informatif) dit lien par lien ce qui répond.
  Premier passage (13/11/2026) : FCDO 54/54, France Diplomatie 50/54 (deux
  404 corrigés : `guinee-bissao`, et la Côte d'Ivoire déplacée sous
  `/information-par-pays/`, adresse morte depuis le bulletin du 20/10 ; deux
  échecs réseau non concluants), Département d'État **403 sur les 54** : il
  refuse les robots, ce qui ne dit rien de ses pages.
- **Index** : `web/bulletins/index.json` garde le résumé du dernier bulletin
  de chaque pays, `index.html` le tableau des 54 (pilote, puis du plus grave
  au plus calme ; une date en couleur = bulletin pas réécrit ce jour-là).
  Le module Rapports lit l'index et propose le bulletin de chaque pays.
  **L'index doit exister dans le dépôt** : sans lui la page fait un 404 et le
  test de fumée échoue.
- **Le canal** : le pilote (`PAYS_PILOTES`) garde son annonce ; les 53 autres
  partent en **une** ligne par jour, qui nomme les pays marron ou rouge. 54
  messages chaque matin feraient un canal que personne ne lit.
- **Poids** : ~5 Ko par bulletin, ~270 Ko par jour dans le dépôt.
- La Présentation 1 (rapport mensuel) n'a pas changé de périmètre :
  Côte d'Ivoire et neuf pays régionaux.

`scripts/test/bulletins-pays.test.js` (8 tests, vus échouer sur l'ancien code).

---

## Test « fondateur » du 13/11/2026 : deux correctifs

Parcours d'un acheteur, de l'accueil au paiement, sur les données réelles du
cumul de novembre.

- **L'inscription masquait la connexion Google.** `openSignup()` remet le
  formulaire à neuf depuis `SIGNUP_FORM_HTML`, capturé avant le passage en
  mode lien : chaque clic sur « Essai gratuit » ou un forfait annonçait un
  « code » et cachait « Continuer avec Google », seule porte une fois atteint
  le quota de cinq liens par jour du plan Spark. `appliquerModeLienInscription()`
  est rappelée à chaque ouverture (`inscription-lien.test.js`).
- **« Exécution », « enlèvement », « fête des morts » au sens administratif.**
  Sur les 1 552 faits du cumul, les dix-sept critiques portés par
  « exécution » étaient tous administratifs (budget, arrêt de la CEDEAO,
  taux d'exécution des réformes), et la Côte d'Ivoire ouvrait le mois sur la
  Toussaint et une tournée d'information portuaire. `SENS_ADMINISTRATIFS`
  retire la locution ; l'apostrophe typographique (’) est ramenée à « ' »
  avant les locutions figées, sinon « coup d’envoi » gardait « coup d »
  (« Kéniéba : coup d'envoi des travaux… » ouvrait « À la une » en
  critique). Mesure `banc-tri.js` sur le cumul : **36 articles descendent,
  aucun ne monte**, critiques 280 → 260 (`sens-administratifs.test.js`).

**Constaté, non corrigé ici (voir le livrable du fil) :** le paiement déclaré
et les numéros Mobile Money vivent dans le `localStorage` de chaque
navigateur — le client ne voit aucun numéro et sa déclaration n'atteint
jamais l'administrateur ; les pages légales portent encore 38 « À COMPLÉTER ».

---

## Le paiement déclaré arrive enfin chez l'administrateur — 13/11/2026

Constaté au test fondateur : la déclaration de paiement du client et les
numéros Mobile Money ne vivaient que dans le `localStorage` du navigateur qui
les saisissait. Le client ne voyait aucun numéro (`detail` vide par défaut),
l'administrateur une file toujours vide. Mesuré dans Chromium : aucune requête
réseau à la déclaration, zéro déclaration côté admin.

- **Moyens de paiement partagés** : document Firestore `moyens_paiement/courant`
  (`{methodes:[{id, actif, detail}]}`), lu par tout compte connecté, écrit par
  l'admin seul. Seuls `actif` et `detail` sont lus du document
  (`fusionnerMoyensPaiement`) : nom, icône et libellés restent ceux du code.
  Un numéro vide dans une ancienne copie locale n'efface pas le numéro par
  défaut ; pour retirer un moyen, on le désactive.
- **Numéro d'encaissement** : `NUMERO_ENCAISSEMENT` (+225 07 47 70 84 40,
  donné par YORO le 13/11/2026 pour le Mobile Money et Wave) porté par Orange
  Money (préfixe 07) et par un moyen **Wave** ajouté. MTN et Moov n'ont pas de
  numéro : un moyen sans numéro n'est jamais proposé au client.
- **Déclarations** : collection `paiements_declares`. Le client crée la sienne
  (uid et adresse de la session Firebase, statut `a_verifier`, champs listés,
  référence ≤ 80, note ≤ 500), ne lit que les siennes ; l'admin lit tout et ne
  change que `statut`/`traitePar`/`traiteLe`. Jamais effacées. Une
  confirmation vérifie d'abord que le compte existe : sinon la déclaration
  sortirait de la file sans forfait activé.
- Sans session Firebase, la page dit que la déclaration est impossible au lieu
  de l'écrire en local. Tout ce que le client saisit est échappé dans la file
  de l'admin.
- Le texte promettait « votre code d'accès par email » : aucun e-mail ne part.
  Remplacé par « actif à votre prochaine connexion ».

**Vérification des exports** : `scratchpad` du fil, 14 documents (Word, PDF,
PowerPoint × Flux, Synthèse, Alertes, Rapport complet, plus les deux aperçus)
générés par la vraie page sur 300 faits du cumul de novembre, horloge figée,
`main` contre la branche : 14/14 identiques (contrôle : deux générations de
`main` identiques entre elles, et deux documents différents détectés comme
tels). Articles injectés avec `pubDate`, sinon `getExportData` est vide et la
comparaison ne mesure presque rien.

`scripts/test/paiement-partage.test.js` (8 tests, vus échouer sur l'ancien
code). **Non vérifié d'ici** : les règles sur la vraie base (pas d'émulateur),
publiées par le job `firebase` au déploiement.

---

## Suite du test fondateur : jeton collecteur, activités institutionnelles, pages légales — 13/11/2026

- **Le jeton collecteur n'ouvre plus l'appli dans un navigateur ordinaire.**
  `COLLECTOR_TOKEN` se lit dans le code servi ; collé dans une adresse, il
  ouvrait l'interface sans compte. `sessionCollecteurAutorisee` exige en plus
  `navigator.webdriver` (posé par Playwright : job, aperçu des visuels, bancs
  de mesure). Ce n'est pas un secret : qui pilote lui-même un navigateur passe
  encore, mais n'obtient que l'interface et sa propre collecte ; le cache
  partagé exige un compte actif. Le jeton est retiré de l'adresse dans les
  deux cas. La vraie fermeture (jeton en secret Actions, empreinte dans la
  page) demande un secret que seul le propriétaire peut créer : sans lui, la
  collecte s'arrêterait. Vérifié dans Chromium : automatisé → session
  `reader`, `webdriver` forcé à faux → écran de connexion.
- **Une remise de dons, un salon, un anniversaire ne dépassent plus modéré**
  (`estActiviteInstitutionnelle` : `DON_RE`, `CEREMONIE_RE`), sauf vocabulaire
  d'agression (`AGRESSION_RE`) ou de sinistre (`SINISTRE_RE`) dans le titre.
  « pièces d'exécution » rejoint `SENS_ADMINISTRATIFS`. Mesure `banc-tri.js`
  sur le cumul de novembre (1 552 faits) : **12 articles descendent, aucun ne
  monte** (« offre des lampadaires solaires », « l'armée remet du riz »,
  « salon international de la défense », « le Barreau célèbre 40 ans de
  combat », « la CBAO lance le chantier de son futur siège »…). Le premier jet
  plafonnait « un atelier de menuiserie ravagé par un incendie » : c'est ce
  qui a imposé `SINISTRE_RE`, et un test le garde.
- **Pages légales** : comptes, profils, journaux et paiements déclarés sont
  chez Google (Firebase) ; Supabase n'a plus que la base d'articles et la
  configuration partagée. Paiement décrit dans les CGV (francs CFA, Orange
  Money / Wave, vérification par l'éditeur), suppression de compte décrite
  dans la politique de confidentialité. Restent à compléter par l'éditeur :
  identité légale, TVA, durées de conservation, région d'hébergement, export
  des données (41 emplacements).
- **Contact support** : `SUPPORT_CONTACT_EMAIL` a été retirée le 22/11/2026,
  voir « Nous contacter » en fin de fichier.

Exports : 14/14 identiques avant/après (Word, PDF, PowerPoint, aperçus).

---

## Téléphone à texte agrandi, et une seule langue jusqu'au bout — 13/11/2026

Captures de YORO (Android, 360 px, texte agrandi par le téléphone). Banc :
Chromium à 360 px, polices × 1,6 (aucune émulation exacte du réglage Android
n'existe ici), mesure des éléments qui sortent de l'écran.

- **Barre du haut** : l'avatar du compte sortait de 14 px, la page défilait à
  l'horizontale, le nom « SentiqS » était coupé. Sous 480 px la marque se
  réduit à son pictogramme et l'heure disparaît (bloc « BARRE DU HAUT SUR
  TÉLÉPHONE ÉTROIT », placé AVANT « MOBILE : LE CONTENU D'ABORD », dont le test
  de parité lit tout jusqu'à `</style>`).
- **Menu « Partager »** : les quatre menus de partage se plaçaient sur une
  largeur fixe de 210 px ; avec trois identités d'envoi et un texte agrandi il
  en mesurait 270 et sortait de 52 px (142 → 412 px sur 360). Une seule
  fonction, `placerMenuPartage`, place le menu d'après sa largeur MESURÉE,
  borne sa largeur et sa hauteur à l'écran ; les rangées de boutons passent à
  la ligne.
- **Écran de connexion** : l'instantané public est celui de la dernière
  visite sur l'appareil. Au-delà de `FENETRE_ACTUALITE_MS`, « actus /36 h » et
  « pays en alerte » affichent « — » et l'âge se dit en jours (« il y a
  12 jours » au lieu de « il y a 291 h »). Les liens « Nouveau ? » et « Mot de
  passe oublié ? » sont empilés ; la phrase d'aide n'a plus la couleur d'un
  lien. La ligne d'accroche en anglais sous l'accroche française est
  retirée : les deux langues s'affichaient ensemble.
- **Titres français affichés en anglais** : la table d'interface traduit par
  segments, et « Côte d'Ivoire : sécurité alimentaire… » devenait « Côte
  d'Ivoire: sécurité alimentaire… », jugé « connu » parce que le nom du pays
  avait changé. `traductionTable` refuse désormais un résultat encore dans
  une autre langue. Audit du DOM rendu des neuf modules en anglais : 49 textes
  français → 0 (restent des noms propres : São Tomé, ISS Africa). Deux noms
  de source en arabe (`eanlibya_ly`, `sudantribune_sd`) passent en latin ; un
  test refuse tout nom de source en arabe.
- **Exports** : en français, 14/14 identiques. En anglais, ils changent, et
  c'est voulu : un titre français non traduit y était imprimé tel quel ; il
  porte maintenant « French text — translation unavailable right now »,
  comme à l'écran. Avec un service de traduction joignable, le titre est
  traduit.

Reste en l'état, volontairement : le bandeau Flash info est un défilant (un
texte coupé au bord y est normal), la barre des modules défile avec ses
flèches.

---

## Boutons, pastilles et choix du pays — 13/11/2026

Demande de YORO : réduire les plus gros boutons ; que tout ce qui a l'air
d'un bouton mène aux données ou actus qu'il désigne ; un choix de pays
automatique et fluide.

- **Un seul choix de pays.** Le Flux avait son propre bouton « Tous pays »
  (`fGeo`), combiné au filtre du haut (`fCy`) : Côte d'Ivoire en haut et
  Mali dans le Flux donnaient un Flux vide. `applyGlobalCountryFilter` porte
  maintenant le choix pour tous les modules, Recherche et chronologie des
  Alertes comprises, et le bouton du Flux l'affiche. Le choix est repris
  pendant la **session de l'onglet** (`sessionStorage`), jamais au-delà :
  un filtre oublié d'un jour sur l'autre ferait paraître calme un pays qu'on
  ne regarde plus. Un test l'exige.
- **Fluidité.** Changer de pays redessinait les cinq modules, affichés ou
  non : 400 à 600 ms sur 2 600 articles. Seul le module affiché est
  redessiné (`moduleAffiche`), les autres le sont à leur ouverture
  (`switchView` le faisait déjà) : 90 à 230 ms. Le reste du temps est le
  rendu du tableau de bord et de la synthèse eux-mêmes.
- **Pastilles cliquables** (`data-filtre`, `actionPastille`, un écouteur en
  phase de capture qui passe avant le clic de la carte) : niveau critique ou
  élevé et catégorie → Flux filtré ; balise (Terrorisme, Sahel, Réseaux
  sociaux…) et ville → Flux filtré sur la balise ou la ville, avec une puce
  « × » pour retirer le filtre (`fPastille`, dans la clé de rendu du Flux) ;
  pays d'une carte « à la une » → fiche pays ; compteurs de la Synthèse →
  Flux ou sources ; type et statut d'un événement d'agenda → filtre de
  l'agenda ; légende des niveaux des Alertes → premier pays de ce niveau ;
  signal du jour d'une fiche d'alerte → son actu. Un incident vérifié n'a
  pas d'actu derrière lui : sa ligne reste inerte. Les niveaux modéré et
  stable ne sont pas des filtres (aucune puce correspondante).
- **Tailles** : tuiles d'indicateurs 111 → 82 px sur bureau (sous-titre sur
  une ligne, entier dans l'info-bulle ; masqué sur téléphone), cartes « Les
  faits du jour » (titre 17 → 15 px, quatre lignes au plus), bouton
  Actualiser du Flux sur téléphone 44 × 40 → 32 × 32, boutons de la barre
  du haut sur téléphone 36 → 32. Tout reste au-dessus du seuil de 24 px.

Exports : 14/14 identiques avant/après. `scripts/test/boutons-pays-13-11.test.js`
(7 tests, vus échouer sur `main`).

---

## Le panorama du tableau de bord — 13/11/2026

Demande de YORO : s'inspirer d'un outil de gestion de crise pour la
présentation, et des graphiques de la fiche pays d'un outil de veille pour le
tableau de bord. Ce qui a été repris, ce sont des **principes**, jamais du
code, du texte ou une image : un sur-titre au-dessus de chaque titre de
section (`.sur-titre`), le résumé avant le détail, et chaque graphique qui
dit sa mesure, son échelle et sa source.

Le panorama (`panoramaDashboard`, sous « Actualités à traiter ») montre quatre
vues, toutes lues dans ce que la page calcule déjà — aucun chiffre n'est
recalculé à côté :

| Graphique | Donnée | Clic |
|---|---|---|
| Pays par niveau d'alerte | `calcAlertScore` des 54 pays | fiches Alertes de ce niveau |
| Trajectoire des pays en tension | `HISTORIQUE_SERIE` (archive quotidienne) | Alertes |
| Actus par thème | articles de la fenêtre, pays choisi en haut | Flux filtré sur le thème |
| Pays les plus exposés | score 0-100, huit premiers | fiche du pays |

- Un niveau est toujours écrit en toutes lettres à côté de sa couleur ; les
  barres de thème ne prennent **pas** une couleur de niveau (bleu), pour ne
  pas se lire comme « critique ».
- Pas de trajectoire avant deux relevés, comme pour les flèches de tendance.
  Elle compte les relevés de l'archive : son dernier point peut différer du
  compteur « Pays en tension » du jour, qui inclut les signaux live.
- La courbe est dessinée à la largeur réelle de son cadre (un `viewBox` étiré
  déformait les graduations) ; un seul axe, deux séries de même unité.
- `allerNiveauAlerte` ouvre d'abord le module Alertes puis attend ses fiches
  (rendu asynchrone) : sans cela, le clic depuis le tableau de bord ne
  défilait pas.

Exports : 14/14 identiques avant/après. `scripts/test/panorama-13-11.test.js`
(6 tests, vus échouer sur `main`).

### Chaque graphique est un bouton — 14/11/2026

Demande de YORO : « les graphiques doivent être des boutons cliquables pour
renvoyer aux données qu'ils représentent ». Ce qui n'en était pas un l'est
devenu :

- **Trajectoire** : un clic sur un jour (ou Entrée, puis ← →) liste sous la
  courbe les pays à élevé ou plus de ce relevé (`paysEnTensionJour`, lu dans
  l'archive), chacun ouvrant sa fiche. Le clavier arrive avec `detail === 0`
  et `clientX` à 0 : il garde le jour choisi au lieu de retomber au premier.
  La légende ouvre les fiches Alertes du niveau.
- **Profil de risque** : chaque point ouvre le Flux du pays sur cette
  dimension (`payscat:CY:cat`), chaque axe le Flux de la dimension. Les points
  sont dessinés **après** toutes les formes : sinon le polygone du pays
  suivant les recouvre et absorbe le clic (mesuré par `elementFromPoint`).
- **Listes par niveau** (sous le cartogramme) : le titre ouvre les fiches du
  niveau, un pays sa fiche (il changeait le filtre global sans rien montrer).
- Le radar et les tuiles étaient déjà cliquables.

**Piège de banc** : un article injecté sans `analysis` est écarté par
`sourceDateNonFiable`, donc le profil sort vide. Exports 14/14 identiques.

**Recensement des autres modules (14/11/2026, au soir).** DOM rendu des neuf
modules : Synthèse (compteurs), Agenda (jours du calendrier), Géopolitique
(cartes pays), tableau de bord (tuiles, panorama, radar, profil, cartogramme)
étaient déjà cliquables ; Géopolitique et la fiche pays n'ont pas de
graphique. Restait la **jauge de score des 54 fiches Alertes** et ses trois
chiffres : la jauge (`.al-jauge`, zone de clic étendue à 25 px par un
pseudo-élément, la barre garde ses 5 px) et « Aggravants » / « Total »
ouvrent la fiche du pays ; « Incidents » ouvre la chronologie filtrée sur
le pays (`allerIncidentsPays`, pastille `alinc:`), y compris depuis la fiche
en plein écran. `graphiques-cliquables-alertes.test.js` (5, vus échouer).
Exports 14/14 identiques (seule la seconde d'horodatage du PDF de Synthèse
diffère d'une génération à l'autre).

---

## Relecture des documents du 14/11/2026 : Présentation 1, bulletins, exports

Demande de YORO : « les rendus doivent être agencés comme après un traitement
de texte par un expert », puis « vérifie également les autres types de
rapport ». Tous les documents ont été générés et lus en images (LibreOffice →
`pdftoppm`, Chromium pour le HTML), pas jugés à leur code.

**Présentation 1.** Sommaire en casse de phrase, coupé au mot à 72 caractères,
borné à `LIGNES_SOMMAIRE` (la colonne de droite débordait du cadre sur le
pied) ; cadre du titre d'un fait rédigé dimensionné à sa longueur (un titre
de trois lignes chevauchait « Contexte ») ; « Cotation : Non confirmé » en
espaces insécables ; la hauteur d'une fiche compte le lien vidéo ; un titre
tout en capitales (Mali 24) est ramené en casse de phrase par `phraseDe`
(`redaction-grsci.js`), les noms propres repris du chapô et les sigles gardés ;
corps des fiches du Word relevé (titre 14 → 16 pt, extrait 11,5 → 13,5 pt) et sommaire du Word
identique à celui du PowerPoint.

**Bulletins.** « dont 0 recoupé » devient « aucun recoupé » ; « revu 2026-10 »
devient « revu en octobre 2026 » (`moisRevu`) ; à l'impression, un titre de
section ne reste plus seul en bas de page (`h2{break-after:avoid}`).
Les bulletins déjà écrits ne sont pas retouchés.

**Exports de l'appli (Word, PDF, PowerPoint, Excel, CSV, aperçus, image).**
- *« [CRITIQUE] Traduction en cours… »* : la mention d'écran remplaçait le
  titre du fait dans le document, figé. Les points d'entrée d'un document sont
  enveloppés par `enDocument()` (`_docEnCours`) ; dans ce contexte, `L()` garde
  un texte anglais ou portugais non traduit avec sa langue (« (EN) … »), comme
  la Présentation 1, et l'arabe est signalé « non traduit, voir la source ».
  **L'écran ne change pas** (une seule langue, ou la mention : consigne du
  21/10/2026). C'est une lecture de cette consigne pour les documents, à
  revoir avec YORO s'il préfère la mention partout.
- *« PAYS VERT » sous « Soudan — ROUGE »* : `niveauAlertePays` retombait sur
  vert quand le niveau n'était pas encore calculé ; il le calcule désormais.
  Un vert par défaut est le faux négatif que l'outil ne doit pas produire.
- Méthode : `exports.js` (bac à sable) génère les 14 documents à heure figée ;
  le diff de texte avant/après ne montre que ces deux changements.

**Restent, constatés et non corrigés ici** : des faits hors sûreté dans les
rapports (sport « Qualifs CAN 2027 », rumeur sur une célébrité, revue de
presse) relèvent de la classification ; les drapeaux emoji du PowerPoint
s'affichent en pavés noirs sous LibreOffice (PowerPoint les rend).

`grsci-mise-en-page.test.js` (4) et `relecture-rapports.test.js` (4), vus
échouer sur l'ancien code.

---

## Les bulletins programmés — 14/11/2026

Demande de YORO : programmer des bulletins sur des pays choisis, envoyés
automatiquement par e-mail, Telegram ou WhatsApp à des heures choisies.
Fonctionnement, forfaits, consentement et secrets à poser : `docs/bulletins-programmes.md`.

- **Une seule source pour les règles et le texte** : `web/js/bulletin-message.js`
  (double export), lu par Paramètres ET par `scripts/envoi-bulletins.js`.
  L'aperçu de Paramètres est le message qui partira.
- **Le job n'ouvre pas de navigateur** : il lit l'instantané des 54 pays écrit
  par la collecte (`bulletins_instantanes/courant`, construit par
  `resumeBulletinProgramme` dans la page) ; rien n'est recalculé.
- **Seul le dernier créneau échu part**, abandonné au-delà de trois heures de
  retard : un run GitHub retardé ne déverse pas une rafale.
- **Consentement** : l'adresse du compte reçoit ; toute autre adresse reçoit une
  seule demande d'accord (`web/abonnement.html`), refus et désabonnement
  définitifs. Telegram par `/start <code>`, WhatsApp sur attestation.
- **Journaux publics** : ni adresse ni numéro en clair (`masquer`). Un test l'exige.
- **Sans secret, l'état avance quand même** (même règle que `WEBHOOK_ALERTES`).
- Forfait relu dans le profil par les règles Firestore et par le job :
  0 / 1 / 5 / 20 programmations.

Paramètres a été réordonné au passage (sommaire ; Lecture, Diffusion, Canaux de
partage, Abonnement et compte ; suppression du compte en dernier), accents
rétablis. `scripts/test/bulletins-programmes.test.js` (17).

### Partage d'une actu en image : l'émetteur en tête — 14/11/2026

Demande de YORO : revoir le rendu des actus partagées en image, toujours avec
le choix de l'identité d'envoi. Mesuré sur des images générées par la vraie
page : la tête portait la marque, l'identité n'était qu'une mention en pied, le
logo de l'organisation manquait ; en anglais, niveau en français (« MODÉRÉ »),
pays sans accent, et une actu pas encore traduite sortait avec « Translating… »
comme titre, figé dans l'image.

- `genererImageActuBlob` : logo (pastille blanche) et identité choisie en tête,
  en or ; « Veille : <marque> » en pied seulement si elle diffère. Même règle
  que `emetteurRapport` pour les rapports.
- Une seule langue : `_traduireAvantImage` attend la traduction 2,5 s au plus
  (le partage natif exige un geste récent), puis `_texteImage` dessine la
  traduction ou « traduction indisponible », jamais « en cours ». Un corps non
  traduit n'est pas dessiné.
- `libelleNiveauPartage` / `paysPartage` : niveau et pays dans la langue de
  l'interface, pour l'image ET le texte partagé.
- « Signer en tant que » est toujours proposé au partage d'une actu (il
  n'apparaissait qu'à partir de deux identités), comme pour les rapports ; une
  identité seule se lit en entier sur son bouton.

Le partage d'une fiche pays (Alertes) reste en texte seul, sans choix
d'identité : hors de cette demande. Exports à la demande : 14/14 identiques.
`scripts/test/partage-image-identite.test.js` (5, vus échouer sur l'ancien code).

### Chacun apporte son compte : WhatsApp et adresse d'envoi — 14/11/2026

Décisions de YORO : aucun compte WhatsApp Business côté SentiqS (« les comptes
business seront créés par chaque utilisateur qui le désire ») et
l'utilisateur désigne l'adresse e-mail d'envoi. Paramètres > Bulletins
programmés porte deux blocs, « Mon adresse d'envoi e-mail » et « Mon compte
WhatsApp Business », avec essai, suppression et guide pas à pas FR/EN.

- **Le secret est chiffré dans le navigateur** (`web/js/identifiants-envoi.js`,
  AES-GCM + RSA-OAEP) avec la clé publique du compte de service, que le job
  publie dans `bulletins_etat/_canaux.clePublique`. Seul le job relit
  (`scripts/lib/identifiants-envoi.js`). Aucune clé de plus à créer.
- `whatsapp_comptes/{uid}` et `smtp_comptes/{uid}` : **lecture refusée à tout
  navigateur**, auteur compris ; écriture par le titulaire, actif, chiffré
  bien formé ; suppression par le titulaire.
- Les secrets WHATSAPP_* de l'éditeur sont **retirés** du workflow. L'e-mail
  passe par le serveur de l'utilisateur, à défaut par celui de l'éditeur.
- Un essai part une fois par demande (`essaiDemande` ≠ `essaiTraite`), réservé
  aux forfaits payants ; son résultat, sans secret, est dans
  `bulletins_etat/{uid}.comptes`. `nettoyer` retire le secret de toute erreur.
- Le job liste aussi les comptes qui n'ont que des identifiants (pour rendre
  le résultat de l'essai avant toute programmation).

Vérifié : `scripts/test/comptes-envoi.test.js` (10, dont deux vus tomber par
mutation : nettoyage retiré, essai rejoué), un banc Chromium qui chiffre avec
la vraie WebCrypto de la page et déchiffre avec le code du job (bureau,
mobile, anglais), exports 14/14 identiques à `main`. Non vérifié d'ici : un
envoi réel par Meta ou par un SMTP (pas de réseau sortant vers eux).

---

## Faits hors sûreté retirés du rapport, rassemblements à l'agenda — 14/11/2026

Deux demandes de YORO : « corrige en retirant les faits hors sûreté », et un
agenda « très pauvre » en colloques, séminaires, spectacles « de tout genre
qui, compte tenu du fait qu'ils drainent du monde, peuvent impacter les
mouvements humains, donc la sûreté pays ».

**Rapport mensuel.** `scripts/lib/hors-surete.js` écarte, **au moment du
rapport** (`faitsDuMois`), jamais dans le cumul, les faits dont le titre relève
d'un thème hors sûreté : conseils pratiques (« Voici comment réagir face à un
arrêt cardiaque »), fêtes, finance de marché et exécution budgétaire,
chantiers, agriculture et développement, santé chronique, sport, culture et
vedettes, carrière, revue de presse, et les faits d'un autre pays que le
titre ne rattache pas au pays du rapport (« patrouilles à Sydney » dans le
Ghana). Une **garde** garde tout titre qui dit une atteinte (mort, attaque,
enlèvement, incendie, manifestation, grève, arrestation, militaire…), après
retrait de locutions neutres (« fête des morts », « gestion de crise »).
En cas de doute, le fait reste. Mesure sur le cumul de novembre : **76 faits
sur 944 écartés**, tous relus ; rapport 77 → 75 pages. Restent, assumés :
quelques faits divers domestiques (noyade, accident de la route), gardés par
la garde.

**Agenda.** Mesure sur le cache du 13/11/2026 (2 253 articles) : 239
événements détectés, dont **158 « gouvernementaux »**, 119 d'entre eux par
un « forum », un « congrès » ou une « assemblée nationale » cités dans le
CORPS (« 2027: Tinubu can't buy Nigerians with gifts ») ; « concert » lisait
« concertation », « scrutin » « scrutiny » ; aucun match, culte, cérémonie ou
meeting n'entrait. Désormais :
- `typeEvenementDetecte(texte, titre)` : le titre décide, mots entiers ; le
  corps ne complète qu'en formulation de plusieurs mots, pour colloque,
  séminaire, foire, gouvernemental (hors « assemblée nationale/générale »),
  manifestation, travaux ;
- `EVENT_RASSEMBLEMENT_RE`, titre seul : **sportif, religieux, cérémonie,
  meeting politique**, et le concert étendu aux spectacles ; conseil
  d'agenda « affluence attendue — anticiper la saturation des abords » ;
- rassemblements et manifestations restent **aussi au Flux**
  (`AGENDA_AUSSI_AU_FLUX`), et **tout fait critique ou élevé** reste au Flux
  quel que soit son type d'agenda : « Thugs attacks NDC in Lagos » (critique)
  en était retiré parce que son corps citait un forum ;
- `rehydrateArticles` recalcule le type d'agenda avec le niveau.

Effet sur le même cache : 162 événements dont ~90 rassemblements (58
sportifs, 14 cérémonies, 8 festivals, 4 meetings, 4 spectacles, 2 cultes),
gouvernemental 158 → 36 ; **Flux 2 025 → 2 179 articles** (154 reviennent,
dont 10 critiques ou élevés), un seul en sort (une tribune titrée
« spectacle »). Les exports d'agenda et du Flux suivent ce changement :
c'est la demande, pas un effet de bord. **Affiné le même soir** (YORO : « collecte le max d'actu à insérer dans
l'agenda, pas celles en lien avec les événements sûreté ») :
- un titre qui dit une atteinte (`AGENDA_INCIDENT_RE` : tué, attaque,
  violences, blessés, arrestation, killed, attack…, mots entiers) n'entre
  **jamais** à l'agenda : il reste au Flux. Les lignes d'agenda partagé déjà
  écrites sont filtrées à la lecture (`ligneAgendaEstIncident`) ;
- les incidents de la famille travaux (pont effondré, glissement de terrain,
  route coupée ou inondée) en sont retirés ;
- nouvelles familles lues dans le titre : salons, expositions, foires
  (`trade fair`, `expo`), sommets et conférences internationales, semaines
  thématiques, concours et remises de prix, visites officielles, lancements
  de campagne électorale, CAN et AFCON ;
- `EVENT_TITRE_NEUTRES` neutralise « au sommet » (classement) et la
  conférence de presse.
Mesure sur le même cache : **162 → 204 événements**, 10 sortent (tous des
incidents ou des faux sens, relus) ; 26 articles de niveau normal ou modéré
passent du Flux à l'agenda (salons, sommets, remises de prix), aucun élevé
ni critique. `agenda-rassemblements.test.js` passe à 7 tests.

`hors-surete.test.js` (3) et
`agenda-rassemblements.test.js` (4), vus échouer sur l'ancien code.

---

## Audit marketing et fluidité du 14/11/2026

Demande de YORO : appliquer les compétences de design et de marketing
(UI UX Pro Max, marketing de Corey Haines, stop slop) « après audit
marketing ». Mesure d'abord, sur les 9 modules × bureau / tablette / mobile
(cumul de novembre injecté dans `ALL`, horloge figée), puis l'accueil.

**Accueil (`web/index.html`).** La promesse était générique et rien ne disait
ce qui distingue l'outil. Désormais : promesse orientée résultat (« Chaque
matin, le point sûreté des pays où vous opérez »), l'essai en bouton principal
(or, `.btn-primary`, 9,8:1) devant un lien vers le **vrai bulletin public de la
Côte d'Ivoire** (`bulletins/CI/dernier.html`, la seule preuve disponible
sans client à citer), sections « Fiabilité » (cotation, validation analyste,
pays muets, avis officiels) et « Diffusion » (bulletin quotidien, bulletins
programmés, rapport mensuel), et une FAQ (`<details>`). Chaque phrase décrit
une règle réellement appliquée : ne rien y ajouter qui ne soit pas dans le
code. Retirés : « Le plus choisi par les professionnels » (aucun client pour
le dire), « filtre anti-hallucination » (jargon). Le bandeau défilant porte
« Exemples » : ses faits sont fictifs. Les pages légales ne sont pas liées
depuis l'accueil (un test l'exige). Toutes les phrases ont leur entrée dans
`dico-site-en.js`. **Non remesuré au pixel** : le contraste du héros, dont le
texte a changé de longueur (voile et teinte inchangés) ; à refaire si une
photo plus claire entre dans la rotation.

**Appli.**
- Le filtre pays occupait seul une ligne pleine largeur : il rejoint la barre
  du haut hors téléphone (`placerFiltrePays`, élément **déplacé**, pas copié ;
  `html.pays-en-tete`). Contenu 29 px plus haut sur chaque module.
- **Accès rapide** (`ouvrirAccesRapide`, Ctrl+K ou « / », bouton « Aller à… »,
  entrée du menu « Plus » sur téléphone) : un pays (fiche + filtre global), un
  module, ou une recherche dans les actus. Inactif sur l'écran de connexion et
  pendant une saisie.
- Onglet Alertes : 580 ms de mise en page sur 615 venaient de la réécriture des
  54 fiches à chaque ouverture, HTML identique. `recalcAlertes` ne réécrit que
  ce qui change, et les fiches hors écran portent `content-visibility:auto`.
  Recalcul 615 → 105 ms, changement d'onglet 906 → 346 ms (bureau).
- Badge « -12H » insécable (il se coupait en deux lignes dans la colonne étroite).

Exports à la demande : 14/14 identiques (contrôle : deux générations de `main`
identiques entre elles ; les PowerPoint embarquent un classeur Excel horodaté
à normaliser avant comparaison). `scripts/test/fluidite-14-11.test.js` (9, vus
échouer sur `main`).

**Constaté, laissé au propriétaire** : l'adresse de contact Gmail et les
41 « À COMPLÉTER » des pages légales pèsent sur la confiance d'un acheteur.
**Suite possible** : une barre d'onglets en bas d'écran sur téléphone
(5 modules au plus), à mesurer d'abord contre le budget vertical du Flux.

---

## L'assistant de veille — 14/11/2026

Demande de YORO : poser des questions en langage courant sur les pays, les
alertes et les actus. Consignes : **uniquement la base de l'appli** (« pour
éviter toute hallucination »), pas de répétitions, pas de recherche hors de
l'appli, une FAQ instantanée sur l'outil, et le bulletin gratuit en renvoi.

- **Pas d'IA générative, pas de clé.** `web/js/assistant.js` (double export,
  `SentiqAssistant`) lit la question par règles (pays et sigles, régions AES,
  Sahel, CEDEAO, Golfe de Guinée…, période, thème, intention) et répond par
  gabarits remplis par la page (`donneesAssistant`) : `ALL`, puis
  `HISTORIQUE`, puis le cumul du mois (`rapports/mensuel/faits-AAAA-MM.json`,
  reclassé par la vraie `classify`). Niveau, tendance et angle mort viennent
  de `calcAlertScore`, `tendancePays`, `angleMortPerimetre` : rien n'est
  recalculé à côté. Une question sans réponse dans la base le dit.
- **Les sigles RCA, RCI, RDC, CAR, DRC ne comptent qu'en capitales** : « car »
  anglais et « rci » ne doivent pas désigner un pays.
- **Faits répétés regroupés** (`regrouperFaits`) : racines communes, ou
  `articlesSontDoublons`, ou même nombre + même thème d'événement à moins de
  deux jours (pont entre langues). Deux médias distincts → « Confirmé ». La
  validation analyste prime.
- **Interface** : bouton « Assistant » de la barre du haut (bureau), entrée
  « Poser une question » du menu Plus (téléphone, où la boîte passe en plein
  écran), et l'accès rapide propose l'assistant dès que la saisie ressemble à
  une question. Dialogue modal, focus piégé, Échap.
- Exports à la demande : 14/14 identiques avant/après.

`scripts/test/assistant.test.js`.

## L'agenda des rassemblements annoncés à l'avance — 14/11/2026

Suite de « un agenda très pauvre » : les articles n'annoncent souvent un
rassemblement que le jour même. Deux apports, sans clé :

- **Jours fériés officiels** : `scripts/sources-agenda.js` lit Nager.Date
  (licence MIT) pour les 54 pays, chaque jour (`sources-agenda.yml`), et écrit
  `web/agenda/externe.json` (120 jours). Mesuré le 14/11/2026 : 53 pays sur
  54, 190 jours fériés. Une source muette garde ses anciennes entrées.
  **TheSportsDB écarté** : 0 match à venir sur ses 7 championnats africains.
- **Calendrier religieux calculé dans la page** (`web/js/calendrier-foules.js`) :
  fêtes hégiriennes (Intl `islamic-umalqura`, marquées « date estimée » : la
  date réelle dépend de l'observation du croissant), Pâques, Magal de Touba,
  Gamou, Popenguine, Namugongo, Timkat, Meskel, Noël. Dédoublonné avec les
  fériés officiels à ±2 jours ; un même férié dans plusieurs pays fait une
  ligne (« Noël — 42 pays »).
- Ces entrées ne passent pas par la traduction (`preTraduireRapport` bloquait
  hors ligne et vidait l'agenda) : elles ont leur titre FR/EN.
- Agenda mesuré : 49 → 128 lignes. **Les exports d'agenda ne changent pas**
  (`getExportAgenda` ne lit pas ces entrées).

## Le bulletin public, motif d'abonnement — 14/11/2026

YORO : « un motif pour s'abonner dans le respect de la gratuité ». Rien n'est
retiré ni flouté : un bloc en pied (`blocAbonnement`, bulletin et index des
54 pays) dit ce que l'abonnement ajoute, chaque ligne décrivant une fonction
qui existe, avec l'essai gratuit (lien vers le domaine canonique). Masqué à
l'impression. Les bulletins déjà écrits ne sont pas retouchés.

## Google Pay, branché en mode TEST — 15/11/2026

Demande de YORO : « insère Google Pay également comme mode de paiement ».
Google Pay ne fait que transmettre une carte chiffrée : il faut un
**prestataire** (passerelle) pour encaisser et un **identifiant marchand**
Google (Google Pay & Wallet Console) pour la production. SentiqS n'en a
aucun au 15/11/2026.

`web/js/google-pay.js` monte le bouton officiel (`createButton`, blanc sur
le thème sombre, noir sur le clair, FR/EN) en tête du panneau « Déclarer un
paiement », au-dessus des numéros Mobile Money, **seulement si
`isReadyToPay` répond oui** ; sinon le bloc reste masqué. Montant en francs
CFA entiers (`XOF`, `CI`), lu dans le forfait choisi.

- **TEST** (configuration livrée, passerelle d'exemple de Google) : un clic
  ouvre la feuille Google Pay, rien n'est débité, le jeton n'est ni gardé ni
  envoyé, aucune déclaration n'est créée.
- **PRODUCTION** est refusée par `configValide` tant que manquent
  l'identifiant marchand, la passerelle réelle et un `pointEncaissement`
  https (fonction serveur du prestataire, à ajouter aussi au `connect-src`).
  Le navigateur n'active **jamais** un forfait : c'est ce serveur qui l'écrit,
  les règles Firestore refusent déjà qu'un client le fasse.
- CSP : `https://pay.google.com` en `script-src`, `frame-src`, `connect-src`.

Le vrai bouton n'a pas pu être rendu ici (pay.google.com refusé par le
proxy) : captures et tests avec un double de l'API. `google-pay.test.js` (7).

---

## Fenêtres et notifications — 15/11/2026

Capture de YORO sur téléphone : le popup d'une actu fraîche (`renderToast`)
laissait lire la page au travers, texte sur texte. Cause : son fond était la
teinte du niveau (`levelMeta().bg` = `--gl`, `--rl`…), opaque en clair mais
**translucide en sombre** (`rgba(15,79,42,.24)`), le thème par défaut depuis
le 20/10. Recensement des surfaces au-dessus de la page, 390 px / tablette /
bureau : seule cette notification était illisible ; le menu « Plus » montrait
sur téléphone quatre boutons vides (la règle mobile qui masque le texte des
boutons de la barre du haut le masquait aussi dans le menu).

Un seul style (bloc CSS « FENÊTRES ET NOTIFICATIONS », avant « MOBILE : LE
CONTENU D'ABORD ») et un seul comportement (`FENETRES_GEREES`, `majFenetres`) :

- **notification** (`#toastContainer > *`) : fond `--w` opaque, sans voile
  (elle n'interrompt pas), pleine largeur sous la barre du haut sur
  téléphone, croix de 44 px, Échap la ferme ;
- **fenêtre** (panneaux d'administration et publics, validation, détail d'un
  indicateur, diagnostic) : voile `--voile` (déclaré dans les deux `:root`,
  le test des jetons l'exige), panneau opaque, croix de 44 px, défilement
  interne, page derrière immobile (`html.fenetre-ouverte`), Échap ferme celle
  du dessus, Tab reste dedans, le focus revient au déclencheur ; sur
  téléphone, feuille qui monte du bas, encoche et barre système comprises ;
- **un clic sur le voile ne ferme qu'une fenêtre de lecture**
  (`FENETRES_LECTURE` : méthodologie/bulletin public, diagnostic, détail
  d'indicateur). Administration, paiement et validation restent ouverts : un
  clic à côté ne doit pas faire perdre une saisie ;
- l'assistant et l'accès rapide gèrent déjà Échap et le focus : ils ne
  comptent que pour immobiliser la page.

Exports à la demande : 14/14 identiques (contrôle : deux générations de `main`
identiques entre elles). `scripts/test/fenetres.test.js` (6, vus échouer sur
`main`).
## L'animation d'ouverture recadrée par format — 15/11/2026

Capture de YORO sur téléphone : « SentiQs » et la devise coupés des deux côtés,
image floue. La vidéo 16:9 en `object-fit:cover` ne montrait en portrait que
26 % de sa largeur, agrandie 3,5×.

- **Quatre fichiers, un seul téléchargé** : `intro-sentiqs-portrait.webm|mp4`
  (912×1080, cadré sur le logo, posé en pleine largeur, bords haut/bas fondus
  dans un fond de même teinte : rien n'est rogné) et `intro-sentiqs.webm|mp4`
  (paysage ; AV1 en 1600×900, H.264 en 1280×720). AV1 d'abord, H.264 en repli
  (iPhone sans décodage AV1). `choisirSources` (intro.js) retire avant lecture
  les `<source media>` qui ne correspondent pas à l'écran : l'attribut `media`
  seul n'est pas appliqué par tous les navigateurs aux `<video>`.
- **Source 720p** : la netteté vient du cadrage (agrandissement 3,5× → 1,3×),
  d'un agrandissement lanczos + accentuation à l'encodage, et de l'AV1. Un vrai
  rendu HD demande l'export d'origine en 1080p/4K ; le refaire depuis lui avec
  les mêmes filtres (`trim=start=1.0,setpts=(PTS-STARTPTS)/1.25,fps=30`, crop
  608:720:336:0 pour le portrait).
- 1 s de mur vide (et une image fantôme du logo à t=0) retirée, 1,25× : 10 s →
  7,3 s, aucune image perdue (24 → 30 i/s). Fondu depuis le noir à la première
  image (`intro-joue`), zoom de 4,5 % sur 8 s, plus d'affiche (elle ne se voyait
  plus). « Passer » : pilule de 44 px, hors zones système (`safe-area`).
- Poids (Chromium, réseau local) : 772 Ko pour tous avant ; après, portrait AV1
  497 Ko, paysage AV1 512 Ko, H.264 portrait 668 Ko, paysage 639 Ko.
- Ce Chromium ne décode pas H.264 : les captures « avant » posent la dernière
  image de l'ancienne vidéo dans le même élément ; les « après » lisent l'AV1.

**La devise devient « Security Analysis Point » (15/11/2026, au soir).** Choix
de YORO après une recherche d'antériorité (nom libre ; descriptif, donc protégé
seulement avec SentiQs ; jamais abrégé en « SAP », marque de l'éditeur de
logiciels). La devise est **incrustée dans l'image** : elle a été effacée de la
source d'origine (`git show 1677f99:web/assets/intro-sentiqs.mp4`) par un
fond pris à l'image 191, appliqué sous un masque = union des différences des
images 192 à 241 (l'ancienne devise bouge pendant son fondu : un masque pris
sur la seule dernière image laissait un fantôme), puis la nouvelle est posée
avec le même fondu (8,0 → 8,34 s de la source). Traitement « marketing »
demandé par YORO le même soir : Montserrat Bold (licence OFL) 21 px,
capitales, interlettrage 0,3 em, dégradé or vertical pris sur la pastille du
logo (#F6E0A0 → #DEB662 → #C4964A → #966E2D), ombre portée douce et deux
filets or de part et d'autre ; tout tient dans le recadrage portrait
(x 362–924 pour une fenêtre 336–944). Rendu à 4× puis réduit (PIL, LANCZOS).
**Apparition animée** (même soir, « une animation marketing pro ») : le fondu
simple est remplacé par une séquence image par image (50 images PNG
superposées à partir de l'image 192 de la source) : une ligne d'or s'ouvre du
centre (0 → 0,5 s de source, sortie cubique), le texte se révèle du centre vers
les bords sous un bord flou (0,3 → 0,9 s) pendant que la ligne s'efface sous lui
et ne laisse que les deux filets, puis un reflet de lumière balaie texte et
filets (1,0 → 1,6 s). La dernière image est identique au rendu fixe. Les quatre variantes sont ensuite réencodées avec les mêmes filtres
que ci-dessus. Le nom accessible de la fenêtre (`aria-label`) suit, un test
l'exige. Le petit losange en bas à droite de la vue paysage est la marque
visible du générateur d'IA : il n'a pas été retiré.

---

## Scripts tiers : version exacte et empreinte SRI — 15/11/2026

Audit complet du 15/11/2026 (rapport : https://claude.ai/artifact/K8PaarqeGj26KcsGomHNeN).
La page chargeait `@supabase/supabase-js@2` et `@emailjs/browser@4` : jsDelivr
servait la dernière version publiée, exécutée sans relecture dans une page qui
porte la session. Aucun script de CDN n'avait d'empreinte SRI.

Chaque script tiers (balises des trois pages, `BIBLIOTHEQUES_EXPORT`, EmailJS,
kit Firebase dans `web/js/firebase.js`) porte désormais une version exacte, un
`integrity` sha384 et `crossorigin="anonymous"`. L'inventaire vit dans
`scripts/lib/scripts-cdn.js`, partagé par :

- `scripts/test/integrite-cdn.test.js` (hors ligne) : refuse une version
  flottante ou un script sans empreinte ;
- `scripts/verifier-integrite-cdn.js` (CI, qui a le réseau) : télécharge
  chaque fichier, recalcule l'empreinte et vérifie l'en-tête CORS.

**Changer une version de bibliothèque = changer son empreinte.** Une empreinte
fausse ne laisse pas passer un fichier modifié : elle bloque le vrai, et la
connexion Firebase ne se chargerait plus pour personne. Calculer l'empreinte
sur le paquet npm (`npm pack`, jsDelivr le sert à l'octet près ; le bac à sable
n'atteint pas jsDelivr), puis laisser le contrôle de la CI la confirmer — il
imprime l'empreinte réellement servie en cas d'écart (c'est ainsi qu'a été
obtenue celle de SheetJS, que `npm pack` ne fournit pas).

**Bancs Playwright qui servent ces bibliothèques en local** (`page.route()`) :
la réponse doit porter `access-control-allow-origin: *`, sinon le navigateur
refuse le script à cause de `crossorigin`. Banc du 15/11 : fichiers npm
chargés, mêmes fichiers altérés d'un octet refusés (8 refus SRI).

---

## Firebase seul, confiance adossée au FCDO — 17/11/2026

Demande de YORO (15/11/2026) : tout sur Firebase, rien sur Supabase, et
« améliorer la confiance à un niveau acceptable en sûreté ». Détail de la
migration dans `FIREBASE.md` (« État au 17/11/2026 »).

- **Règles Firestore testées sur émulateur en CI** (job `regles-firestore`,
  `scripts/verifier-regles-firestore.js`, 16 cas). La lecture du cache exige un
  profil actif ET un accès en cours (`accesEnCours` : admin, `accesJusquau`,
  forfait payant, ou essai de 72 h + un jour de marge). Un compte suspendu ne
  peut plus supprimer son profil.
- **Confiance et avis officiels.** `lectureAvisOfficiel` (noyau) : un avis du
  FCDO revu depuis moins de 90 jours et compatible avec le niveau
  (`AVIS_COMPATIBLE`, bornes larges exprès) fait passer la confiance de faible à
  moyenne, jamais au-delà ; un avis divergent la laisse faible avec « socle à
  relire ». **Le niveau ne bouge jamais**, et la confiance reste hors des
  documents. `scripts/avis-officiels.js` (workflow quotidien
  `avis-officiels.yml`, 5 h 41 UTC) écrit `web/historique/avis-officiels.json`
  depuis l'API de contenu de gov.uk (licence OGL) ; le job de collecte attend
  ce fichier avant d'archiver la confiance. Mesure du 17/11/2026 : 54 avis lus,
  **confiance faible 35 → 16**, trois avis divergents à relire : Maroc (orange,
  FCDO sans restriction), Madagascar et Ouganda (marron, FCDO sans restriction).
  Un pays sans avis récent garde sa confiance d'avant (le Lesotho, orange sur
  502 jours, reste faible) : c'est la revue du socle qui le règle, pas l'avis.
- **Présentation 1.** « Niger State », « Benin City » : un fait d'une source
  nigériane en anglais, sans marqueur du voisin (Niamey, Cotonou, Tiani…), reste
  au Nigeria (`HOMONYME_NIGERIAN_PAYS_RE`) ; le cumul du mois est corrigé par le
  job (`paysDuFaitCumule`, `reattribuer`, limité à NE/BJ → NG ; 8 faits en
  novembre). Les photos sont ramenées à 1 000 px de large (`alleger`).
- **Faux critiques** : « coup d'avance », « attaque » d'un budget ou d'un projet
  de loi, Sydney/Bondi. Banc sur le cumul de novembre : 2 descendent, aucun ne
  monte. Reste vu et non traité : le verbe « attaquent » n'est pas au lexique
  (« Des hommes armés attaquent le poste de Djibo » sort normal) ; l'ajouter
  demande une mesure.
- **Piège de regex** : `attaquent?` veut dire « attaquen » + « t » facultatif,
  pas « attaque(nt) ». Écrire `attaqu(?:e|ent)`.
- **Trouvé, non corrigé** : deux fonctions s'appellent `chargerHistorique` dans
  la page (lecture IndexedDB de `HISTORIQUE`, et série d'archive) ; la seconde
  masque la première, donc l'historique local n'est jamais relu au démarrage.
  Le job n'en a pas (navigateur neuf) : corriger ferait diverger l'écran de
  l'archive d'au plus 0,5 point. À mesurer avant de toucher.

Exports à la demande : 14/14 identiques avant/après (texte comparé, 200 actus
françaises du cumul de novembre, horloge figée). Les actus en langue étrangère
ont été écartées du banc : sans réseau, chaque titre attend tous les moteurs de
traduction et le banc ne finit pas.

---

## Trois témoins officiels pour la confiance — 18/11/2026

Demande de YORO : « passer la confiance à 54 pays », c'est-à-dire aucun pays
à confiance faible. Archive du 18/11/2026 : 40 moyenne, **14 faibles** (AO BI
CV DJ GQ GW KM LS ML SD SL SO ST ZW), tous sans signal du jour et avec un avis
FCDO de plus de 90 jours — 342 jours pour GQ GW KM LS ST : Londres ne revoit
pas les petits pays. Le FCDO ne pouvait donc pas les corroborer.

`scripts/avis-officiels.js` lit désormais aussi **Affaires mondiales Canada**
(un fichier de données ouvertes pour tous les pays, Licence du gouvernement
ouvert — Canada) et le **Département d'État** (flux RSS, domaine public), et
range chaque avis dans `pays[cy].temoins` de `avis-officiels.json`. Le noyau
(`lectureTemoinsOfficiels`) les lit avec la règle du FCDO : récent (90 j),
compatible avec le niveau (`AVIS_COMPATIBLE`, deux degrés ajoutés :
`prudence`, `prudence_partie`), faible → moyenne seulement, **niveau
inchangé**. Corroboré si les compatibles sont **strictement** plus nombreux
que les divergents ; à égalité, deux administrations se contredisent : faible
et « socle à relire ». Conséquence assumée : un pays « moyenne » sur le seul
FCDO peut redescendre si le Canada ou les États-Unis le contredisent ; le
journal du job les nomme.

**Mesuré depuis GitHub** (lecture à blanc de `avis-officiels.yml` sur la
PR, le bac à sable n'atteint ni gc.ca ni state.gov) : Canada 54/54, États-Unis
53/54, **faibles 14 → 0**. Un seul pays tombe de « moyenne » à « faible » :
l'**Érythrée**, affichée jaune alors que le Canada déconseille les voyages non
essentiels dans tout le pays — une vraie divergence, à la revue du socle.
Deux corrections imposées par cette mesure :

- « grande prudence » est compatible avec le **vert** : le Canada l'applique
  au Botswana et à la Namibie pour la seule délinquance (et à la France) ;
  la première règle faisait tomber BW à « faible » à tort ;
- le flux du Département d'État ne porte pas l'adresse de chaque avis sous
  la forme attendue (0/54 au premier passage) : le pays se lit dans le titre
  (« Cote d'Ivoire - Level 2: … »), ramené au slug de la table CONSEILS.
`scripts/test/confiance-temoins.test.js` (9 ; 6 vus échouer sur l'ancien
code, les 3 autres sont des gardes).

---

## GDELT : mesuré, non branché — 18/11/2026

Choix de YORO pour élargir la collecte sans frais (Perplexity écarté :
payant, et du texte généré). `scripts/lib/gdelt.js` compose des requêtes
DOC 2.0 par aire linguistique (cinq pays au plus, quatre thèmes) ;
`scripts/sonde-gdelt.js` les mesure depuis GitHub (workflow manuel
`sonde-gdelt.yml`).

**Mesure du 18/11/2026, dernier passage** : 23 réponses sur 28 en **HTTP 429**
(« one request every 5 seconds ») et une coupure réseau, alors que la sonde
espaçait ses appels de 15 s et tournait seule. Les adresses des runners
GitHub sont partagées : le quota est déjà consommé par d'autres. Les quatre
réponses 200 rapportaient
0 à 4 articles, **aucun ne nommant un des pays visés** (exemple : un don de
Melinda French Gates, republicanherald.com). Aucune entrée n'est donc
ajoutée au registre ; le nombre de sources de l'accueil ne change pas.

Ce qui reste, si l'éditeur veut y revenir : les fichiers d'export bruts de
GDELT (`data.gdeltproject.org`, toutes les 15 min, sans quota) donnent des
adresses d'articles géolocalisées mais pas de titres — il faudrait lire
chaque page, un chantier à part. `fetch-respectueux.js` garde son délai par
domaine (`DELAIS_PAR_DOMAINE_MS`), utile à toute API à quota.

### Les fichiers bruts de GDELT : mesurés, non branchés non plus — 18/11/2026

Après « Ok vas y » de YORO, seconde voie : les exports de 15 minutes de
`data.gdeltproject.org` (sans quota ni clé). `scripts/lib/gdelt-brut.js` les
lit (zip sans dépendance, codes FIPS → ISO : le Niger y est `NG`, le Nigeria
`NI`), ne garde que les familles CAMEO de sûreté (14, 17 à 20) et compte des
adresses d'articles distinctes. `scripts/sonde-gdelt-brut.js` (workflow
`sonde-gdelt-brut.yml`) mesure depuis GitHub.

**Mesure du 18/11/2026 au soir, 24 h** : 93 fichiers sur 96 lus en une
seconde (aucun refus), 472 adresses sur 37 pays. Mais les **17 pays où GDELT
ne voit rien** recoupent nos angles morts (KM, LS, MR, SC, GQ, GW, ST…) : il
ne comble pas le silence là où il compte. Et sa géolocalisation automatique
se trompe souvent : sur les trois exemples relus par pays, **environ un sur
trois** parle d'un fait de sûreté dans le bon pays. « Mali » pour un accident
de l'armée indienne au Manipur, « Égypte » pour Alexandria (Louisiane),
« Gambie » pour Bathurst (Australie), « Congo » pour des frappes en Ukraine,
« Niger » pour un réseau d'enlèvement nigérian. Un utile : « Ethiopia and
Eritrea amass forces along border », qui éclaire la divergence érythréenne.

Décision : **rien n'est affiché ni compté**. Afficher « GDELT signale N
violences » sur un pays muet montrerait deux fois sur trois un fait d'un
autre continent, et une alerte fausse coûte autant qu'une alerte manquée. La
lecture et la sonde restent dans le dépôt (lancement manuel, ou à chaque
modification de ces fichiers) ; un test refuse toute lecture GDELT par la
page ou le noyau. Si un jour on y revient, la piste est un filtre sur le
domaine de l'article (presse du pays) avant tout affichage, à mesurer d'abord.

## Une seule règle d'actus pour tous les modules — 18/11/2026

Demande de YORO : « une cohérence et conformité entre les actus sur tous les
modules, sauf l'Agenda, qui garde sa particularité d'agenda, et la
Géopolitique ». `estActuModule(a)` / `actusModules(arts)` portent la règle :
`estRecentReel` (fenêtre, date fiable, survenance), source et titre (l'ancien
`antiHalluFilter`), pas d'événement purement calendaire sauf rassemblements,
manifestations et faits critiques ou élevés (la règle du Flux). Flux, flash
info, compteurs, tableau de bord, actus à traiter, Synthèse, Recherche,
réseaux sociaux, chronologie des Alertes, compteur régional et exports
(`getExportData`) la lisent ; `coherence-modules.test.js` refuse qu'un de ces
modules refiltre `ALL` avec `estRecentReel` seul.

Banc sur le cumul de novembre injecté dans `ALL`, horloge figée, `main`
contre la branche : Flux 101 (inchangé) ; tableau de bord, Synthèse et
exports 104 → 101 (trois événements calendaires que le Flux écartait) ;
**Synthèse filtrée sur la Côte d'Ivoire 70 → 9** (le filtre pays repartait
de `ALL` sans date) ; **compteur des critiques du Flux 176 → 15** (il
comptait tout `ALL`) ; **Recherche (portée Flux) 1 224 → 101**. Le banc
charge un mois entier : en service, `ALL` est filtré à la collecte et les
écarts sont plus petits, mais de même nature (agenda à venir conservé par
`tick()`).

Restent hors de cette règle, volontairement : l'Agenda (ses événements à
venir), la Géopolitique, `getLiveAlertEvents` (le niveau d'alerte, fenêtre
propre), l'assistant (il répond sur des périodes, historique compris) et le
bulletin du job (`donneesBulletinPays`, document généré, non modifié sans
demande). Les exports Flux et Synthèse changent d'autant : ils suivent
l'écran.

---

## Source unique : de 21 à 6 pays, par lecture — 19/11/2026

Demande de YORO : « brise les limites ». Dans les 21 pays à source unique,
la seule source capable d'alerter était **toujours AllAfrica**, qui publie au
mieux une fois par jour. `scripts/lecture-medias.js` (workflow
`lecture-medias.yml`, depuis GitHub) a lu, média par média, les flux natifs
notés 68 de ces pays : rythme de publication, échantillon de titres, ce que la
vraie `classify()` en fait et le mot qui fait monter chaque titre. C'est la
lecture que l'arbitrage du 07/09/2026 exigeait avant de rendre 72.

- **Passent à 72** (flux vivant, presse générale en français ou en anglais) :
  SOS Médias Burundi, Weekend Post (BW), TSA (DZ), The Point (GM), Radio
  Tamazuj (SS), Times of Eswatini, Kapitalis (TN), 263Chat (ZW), The Sierra
  Leone Telegraph (édité depuis Londres, noté).
- **Agences et titres officiels passés de Google News au flux natif**, notés
  **70** (seuil minimal ; seuls, leurs faits restent cotés Probable) : LENA
  (LS), AIM (MZ), ATPE (TD), New Ziana (ZW), Adiac (CG, proche du pouvoir,
  noté), Uganda Media Centre ; 24 Heures au Bénin à 72 ; Eswatini Observer
  passe au flux natif mais garde 60 (détenu par la famille royale).
- **Libya Herald** et **Dabanga (anglais)** entrent à 72 (flux vivants, 7 h et
  10 h ; Dabanga est rédigé à Amsterdam, noté) : la Libye et le Soudan sortent.
- `PLAFOND_PAYS_SOURCE_UNIQUE` : **21 → 6**. Restent AO ER GQ GW KM SC, tous
  lusophones, hispanophone, sans flux vivant (Érythrée, Comores, Seychelles).
  L'accueil passe à 578 sources (un test l'exige).

**Écartés, et pourquoi** : les flux en **arabe** (Libya Observer arabe, Ein
Libya, Sudan Tribune arabe), en **portugais** (ANG, O Democrata, Carta, O
País) et en **espagnol** (Ahora EG) — `classify()` ne lit ni l'un ni l'autre.
Mesuré : « Ataque armado mata 12 pessoas em Cabo Delgado » et « Ataque armado
deja cinco muertos en Malabo » sortent **normal**. Les noter 72 ferait
« pays couvert » sans alerte possible. Le français a aussi des trous : «
octogénaire massacrée à la machette », « un policier abat un collègue et en
blesse un autre » sortent normal (`massacre` ne reconnaît pas `massacree`).
Un lexique portugais/espagnol et ces formes françaises sont le chantier
suivant, à mesurer comme tout lexique (« la bonne réponse est presque toujours
zéro » ne vaut pas ici : on veut que des faits montent, et seulement eux).

**Agences nationales** (question de YORO du 18/11/2026) : 13 lues en direct et
capables d'alerter ; parmi celles qui ne passaient que par Google News, aucun
flux trouvé depuis GitHub pour APS Algérie, MAP, MENA, ENA, ANGOP, TAP, SUNA,
ABP Bénin, BOPA, ACP, ACI, NAMPA, SNA, SSNA (403, 503, ou aucun flux déclaré).
SAnews et le GIS mauricien ont un flux mort depuis 2025 et 2023.

**Journaux officiels** (même passe, 19/11/2026) : aucun flux vivant parmi CI,
SN, BJ, TG, BF, NE, CM (pas de flux déclaré, ou site injoignable depuis
GitHub) ; le SGG du Mali a un flux, muet depuis neuf mois. Aucun n'est ajouté :
un journal officiel publie des textes déjà pris, des jours après, et ne serait
de toute façon qu'une source de recoupement. Même constat pour MA, TN, DZ,
KE (robots.txt l'interdit), NG et gazettes.africa ; la Government Gazette
sud-africaine a un flux vivant, mais d'avis administratifs (recrutements,
comptes bancaires), sans valeur de sûreté.

---

## L'essai de 72 h attaché à l'adresse — 20/11/2026

Audit du 20/11/2026, prouvé sur l'émulateur : un profil créé sans
`createdAt` (ou daté de 2099) lisait le cache sans limite, et un essai échu
se rouvrait en supprimant son profil puis en le recréant. Les règles
exigent désormais que tout profil non admin porte la date de
`essais/{adresse}` (adresse du jeton, en minuscules), document créé une
seule fois par son titulaire, daté du jour du serveur à un jour près, jamais
réécrit ni effacé hors administrateur (qui peut l'effacer pour rouvrir un
essai). `_ecrireProfil` (`web/js/firebase.js`) le crée au premier profil et
reprend sa date ensuite ; un profil existant n'est jamais redaté. Un profil
ancien sans date ne lit plus que si l'essai de son adresse court.

**Limite connue** : une nouvelle adresse reste un nouvel essai (c'est le cas
de tout essai gratuit sans carte), et un compte créé avant cette règle, sans
document d'essai, peut en obtenir un neuf une fois en supprimant son profil.
Même passe : `connexions_log` borné (cinq champs, nom ≤ 120 caractères ; une
ligne de 900 Ko passait). 34 cas sur l'émulateur, dont 10 vus réussir
l'attaque sur les anciennes règles.
## Les mots entiers ratent les formes accordées — 20/11/2026

`matchMot` compare des mots entiers : « attaque » ne reconnaissait ni
« attaqués » ni « attaquent ». « Des hommes armés attaquent le poste de
Djibo », « Deux soldats attaqués près de Kaya », « Attaques djihadistes dans
le nord du Togo », « Une octogénaire massacrée » sortaient au niveau normal,
comme toute la presse lusophone et hispanophone (« Ataque armado mata 12
pessoas em Cabo Delgado »). Ajoutés : formes accordées et conjuguées en
français, premiers mots portugais et espagnols (crit, élevé, sûreté), et
les locutions figurées « ataque de nervos », « ataque cardíaco ».
« abat », « abattu », « blessé » ne comptent qu'à côté d'un mot de sûreté
(`HIGH_SELON_CONTEXTE`) : des arbres abattus ne sont pas un incident.

**Ce changement fait monter des niveaux, c'est le but.** Mesure sur le
cumul d'octobre et novembre (1 915 faits au-dessus du normal) : critiques
306 → 322, élevés 533 → 541, un seul fait passe du normal au-dessus, aucun
ne descend. Relus un par un : assassinats, attaques à main armée, Ménaka
(54 corps), affrontements de Siguiri. Écartés après cette lecture :
« enlevées » (« 16 000 tonnes de riz enlevées ») et « mortes » (« 110
chèvres mortes »). Les pluriels de `CK_SEC` (« soldats », « militaires »)
font aussi passer en élevé, dans les pays de `HIGH_BASE_CY`, une
présentation au drapeau des soldats : même règle que « militaire » au
singulier, déjà en place.

Le cumul ne contient que des faits au-dessus du normal : il ne mesure pas
ce qui monte depuis le normal. Le banc sur le cache réel du 20/11/2026
(2 272 articles) l'a fait : « violences » et « tensions » au pluriel (et
« violência », « tensão ») faisaient monter en élevé des articles de
politique publique (« violences faites aux femmes », « Economic Tensions »),
ils ont été retirés ; restent des montées réelles (« Violents affrontements
FARDC-FRN », « neutralizado cidadão que matou esposa a facada »). `banc-lexique.yml` le mesure sur le cache
réel à chaque PR qui touche la page (`scripts/exporter-cache.js`, compte de
service), informatif.

---

## Débloquer sans secret — 22/11/2026

Demande de YORO : « contourne les blocages et trouve des alternatives
durables ». Trois blocages tenaient à un service tiers ou à un secret absent.

- **Traduction.** Le passage horaire du 22/11/2026 à 8 h UTC a fait 766
  requêtes en ligne pour **0 traduction** (729 échecs, 1 967 reportées) :
  Google « gtx » et MyMemory ne répondent plus aux runners GitHub, et
  `GEMINI_API_KEY` (PR #192) reste invisible pour Actions. Le workflow
  `traduction-actus.yml` installe désormais **Argos Translate** (MIT, modèles
  OPUS-MT, CPU, sans clé ni quota) : `scripts/traducteur-local.py`, piloté par
  `scripts/lib/traducteur-local.js`. Paires en→fr, fr→en, pt→en, ar→en,
  es→en ; pt/ar/es → fr passe par l'anglais ; une langue inconnue n'est pas
  devinée. Après trois paquets refusés d'affilée, Google n'est plus appelé
  du passage et rien n'est rejoué titre par titre. Qualité : traduction
  automatique de titres, inférieure à Google, mais l'actu cesse d'être
  masquée en anglais. Sans Python ou sans modèle, le job retombe sur les
  services en ligne, comme avant. La collecte (budget de 3 min) n'installe
  pas le traducteur local. **Mesuré au premier passage sur la branche
  (22/11/2026, 10 h 47 UTC) : 0 → 672 traductions nouvelles** en 484 s, cache
  réécrit ; le journal imprime désormais six titres critiques ou élevés avec
  leur traduction, pour juger la qualité sur pièce.
- **Flash sûreté.** Sans `WEBHOOK_ALERTES`, un flash part en commentaire du
  ticket GitHub « Flash sûreté — changements de niveau » (créé au premier
  flash, retrouvé par son titre) : GitHub envoie un e-mail au propriétaire à
  chaque commentaire. Le webhook garde la priorité s'il est posé. Seul le
  flash y va : ni bulletins quotidiens, ni couverture (ce serait du bruit).
- **Déploiement Pages.** Deux publications sur trois jours (20/11, 21/11) ont
  échoué en « No artifacts named github-pages » juste après le téléversement :
  second essai automatique une minute plus tard.

`traducteur-local.test.js` (5) et `flash-ticket.test.js` (5), vus échouer
sur l'ancien code.
- **Installation sans Play Store.** Le manifeste existait déjà ; le menu
  « Plus » porte « Installer l'application » quand Chrome ou Edge propose
  l'installation (`beforeinstallprompt`). Sans compte Google Play ni frais,
  l'appli s'installe sur Android et sur ordinateur. Pas de service worker :
  un cache hors ligne mal invalidé servirait des niveaux périmés.

---

## L'agent de recherche d'actus — 22/11/2026

Demande de YORO : un agent autonome et sûr qui cherche des actus dans la base
de l'appli et, si besoin, sur les moteurs de recherche, et insère dans la base
ce qui est vérifié et absent. Précisions du même jour : l'agenda comme point de
référence de la vie de chaque pays (colloques, concerts, séminaires, foires,
sessions parlementaires, fermetures de voie, inaugurations, mises en service de
routes et d'échangeurs), **les 54 pays** bien enrichis, et **aucune dépendance
à Claude ni à un abonnement**.

**Sans modèle de langue, exprès.** Tout est déterministe : recherche, filtre
sur le registre, recoupement, cotation, dédoublonnage, dates. Une réponse est
faite d'extraits cités avec leur lien, ou dit « introuvable ». Une couche de
rédaction par un modèle (même local, gratuit) a été écartée : c'est elle qui
inventerait. Rien à payer, aucun secret nouveau (le job utilise
`FIREBASE_SERVICE_ACCOUNT`, déjà posé).

**Architecture** (même schéma que les traductions partagées) : la page dépose
une demande (`agent_demandes/{uid}_{jour}_{n}`, création seule ; les règles
comptent cinq demandes par jour et par compte, vingt pour l'admin, sans
compteur), le job `agent-recherche.yml` (toutes les 30 min, Playwright
installé seulement s'il y a du travail) la sert et écrit
`agent_reponses/{même clé}`, lue par son seul auteur. Fichiers :
`web/js/agent-recherche.js` (partagé page / job / tests),
`scripts/lib/agent-recherche.js` (logique pure), `scripts/agent-recherche.js`.

**Moteurs, d'après leur robots.txt (lu le 22/11/2026)** : Bing Actualités
(RSS) et l'API ReliefWeb sont interrogés ; **Google News, DuckDuckGo et Yahoo
l'interdisent** et ne le sont pas — les contourner serait un arbitrage de
l'éditeur. GDELT reste écarté (429 depuis les runners, voir plus haut). Le
délai par domaine est dans `fetch-respectueux.js`.

**Ce qui est cru** : seuls les articles d'un domaine du registre `SRCS` (hors
relais et réseaux sociaux) ; le pays, le niveau et la catégorie sont décidés
par la vraie page (`parseRSS` sur un flux synthétique), rien n'est
réimplémenté. Le texte venu du web est nettoyé (balises, caractères invisibles
et bidirectionnels), borné et échappé : une instruction cachée dans une page
reste une donnée. Seules les adresses des moteurs sont demandées, jamais une
page d'article.

**Insertion** : un fait recoupé par deux domaines distincts et absent de la
base entre dans `actus_agent` (origine `agent`, date, liens) ; le reste va en
quarantaine (`actus_agent_quarantaine`), tranchée par l'admin dans
l'assistant (« Revue de l'agent »), appliquée au passage suivant. **Un fait
de l'agent ne fait jamais monter un niveau** (`getLiveAlertEvents` l'écarte) :
ce qu'on cherche ne doit pas biaiser ce qu'on mesure. Un test l'exige.

**Agenda des 54 pays** : à chaque passage horaire, deux pays — la Côte
d'Ivoire toutes les 4 h, puis le pays cherché il y a le plus longtemps, le
moins couvert à égalité (`tourneeAgenda`). Requêtes en français pour les pays
francophones, en anglais (Bing en-GB) pour les autres : la page ne reconnaît
les types d'événement qu'en français et en anglais. **Un événement n'entre
que s'il porte une date écrite** (`dateAnnoncee` : « du 25 au 27 novembre »,
« November 30 », « 3 de diciembre ») ; sans date, rien n'est deviné.
`agenda_agent` est lu par `agendaComplet()` (module Agenda et assistant).
Une source unique notée sous 70 envoie l'événement à l'analyste.

**Lexique d'agenda élargi** (sessions parlementaires, fermetures de voie,
mises en service et inaugurations d'ouvrages). Les formulations ambiguës sont
lues **dans le titre seulement** (`EVENT_CORPS_EXCLUS`) : mesuré sur les
cumuls d'octobre et novembre, au corps « session ordinaire » faisait d'un vote
du Sénat un événement, et « mise en service du pont » d'un article sur le
retard du pont de Rosso — deux actus que l'agenda aurait retirées du Flux.

**Passage quotidien** : couverture des 54 pays (`couverturePays` : actus
36 h et 7 jours, agenda à venir, sources capables d'alerter, muet ou hors
alerte — un score de visibilité, **pas de danger**), veille des six pays les
moins couverts, recoupement proposé des critiques et élevés à source unique,
cohérence de la base (doublons, dates, hors sûreté, contradictions de pays ou
de bilan), signaux faibles (familles d'événement en hausse sur 3 jours contre
14), médias inconnus vus passer. Tout est dans `agent_rapport`, lu par l'admin.

**Mesure** : la sonde (`AGENT_SONDE=1`, lancée sur chaque PR qui touche
l'agent) interroge les moteurs depuis GitHub et n'écrit rien. Le bac à sable
n'a pas de réseau : le rendement réel de Bing et de ReliefWeb ne se lit que
dans ce journal.

`scripts/test/agent-recherche.test.js` (17) et 16 cas sur l'émulateur dans
`verifier-regles-firestore.js`.
## Sans serveur : version hors ligne, sauvegarde chiffrée, collecte depuis un PC — 22/11/2026

Demande de YORO : « je n'ai pas de serveur ». L'appli n'en a pas besoin
(Pages + Firebase + Actions, tous gratuits) ; ce qui manquait, c'est de tenir
quand l'un d'eux tombe. Guide pour l'éditeur : `docs/sans-serveur.md`.

- **Version hors ligne** (`web/js/hors-ligne.js`, menu Plus, forfaits payants
  et admin) : un fichier HTML autonome, scripts locaux recopiés, instantané
  des actus et des fichiers de `FICHIERS_DONNEES`, police d'icônes en data URL
  (la CSP du fichier, et seulement d'elle, reçoit `font-src data:`). En tête du
  fichier, `installer()` ramène `Date` à l'instant de l'instantané (sinon tout
  sort de la fenêtre de 36 h et le pays paraît calme) et sert les données
  recopiées par `fetch()`. Bandeau permanent avec l'âge **réel**
  (`vraiMaintenant`). `checkAuth` → `demarrerHorsLigne()` après le collecteur ;
  `doCollect`, `trFetch` et `_traduireParLots` ne font rien hors ligne (les
  traductions attendues gelaient le Flux plus de 15 s). Téléchargement direct,
  jamais par `dlFile` (pas de panneau de partage : le fichier contient les
  actus du compte).
- **`signatureCode()` ignore les scripts `data-src`** : sans cela, le fichier
  hors ligne aurait une autre signature et reclasserait tout à l'ouverture
  (~14 ms par article). Les scripts recopiés et l'instantané portent
  `data-src` ; la page servie n'en a aucun, sa signature ne change pas.
- **Sauvegarde** : `sauvegarde-firebase.yml` (lundi 4 h 17 UTC) →
  `scripts/sauvegarder-firestore.js`, chiffrée AES-256-GCM + RSA-OAEP par la
  clé publique du compte de service (`scripts/lib/sauvegarde-chiffree.js`) :
  le dépôt est public, l'artefact aussi. Sans `traductions`,
  `traductions_demandes`, `bulletins_instantanes` (refaits par le job).
  `scripts/restaurer-firestore.js` : lecture seule par défaut, `--appliquer`
  exige `--collections`, ne supprime jamais.
- **Collecte depuis un PC Windows** : `outils/pc/Lancer la collecte.bat` →
  `collecte-locale.ps1`, même script que le job, repli sur
  `sentiqs-235ce.web.app` si Pages ne répond pas. `compte-service.json` est
  dans `.gitignore`.
- **Mesuré** : fichier de 400 actus, 4,3 Mo, ouvert en `file://` sans réseau
  dans Chromium (bureau et 390 px) : 0 erreur, Flux, tableau de bord, Alertes
  et icônes rendus. **Non vérifié d'ici** : un vrai export depuis une session
  payante sur la page publiée, la sauvegarde sur la vraie base (pas de réseau
  vers Google), le `.bat` sur Windows.
- **Version finale seule dans Git** (choix de YORO, 22/11/2026) : le rapport
  du mois en cours (~24 Mo, réécrit chaque jour) faisait grossir le dépôt de
  ~700 Mo par mois. `scripts/publier-rapport-release.js` (après l'index, avant
  l'archive) le dépose dans la release `rapport-AAAA-MM` sous le nom
  `Presentation-1-AAAA-MM.*`, pose `base` dans `index.json` et retire les
  fichiers de l'arbre ; le mois clos, réécrit le 1er, revient dans le dépôt et
  perd `base`. Une release en échec ne retire rien. `reconstruireIndex` garde
  une entrée `base` sans fichiers locaux ; `rapportsAActualiser` la tient pour
  publiée ; la page n'accepte comme `base` qu'une adresse de release du dépôt.
  `scripts/test/rapport-release.test.js` (7).

`scripts/test/sans-serveur.test.js` (9).

---

## Collecte toutes les 30 min pour de vrai, premières actus d'abord — 22/11/2026

Demande de YORO : « le max d'actus, de meilleurs rendus, un délai de
chargement très réduit ». Mesure d'abord, dans les journaux Actions : le cron
`*/30` est étranglé par GitHub, les passages n° 1245 à 1252 sont espacés de
**4 à 8 h**. Deux effets : au-delà de 6 h (`COLLECTE_PARTAGEE_LECTURE_MAX_MS`)
chaque visiteur attendait 0 à 45 s puis collectait lui-même à travers les
relais publics, devant un Flux vide ; et un flux RSS ne garde que ses N
derniers articles, donc ce qui en sortait entre deux passages n'était jamais
lu. Passage n° 1252 : 1 694 articles, cache de 685 Ko, 517/578 sources, 49/54
pays frais (BW ER GW SC SL sans actu de moins de 12 h).

- **Relance chaînée** (job `relance` de `collecte-planifiee.yml`) : chaque
  passage attend que `COLLECTE_CADENCE_MIN` (30) se soient écoulées depuis son
  début puis lance le suivant par `workflow_dispatch`. Le groupe de
  concurrence ne garde qu'un passage en attente : cron et chaîne se fondent.
  Arrêt : variable de dépôt `COLLECTE_CHAINEE = 0`.
- **Commits bornés** : à 30 min, le cumul du mois (~1 Mo) serait commité 48
  fois par jour. `web/historique` (état des alertes sortantes, sans lequel le
  passage suivant réannoncerait le même changement), un fichier nouveau et un
  rapport forcé partent tout de suite ; le reste au plus toutes les 3 h.
- **Tête du cache** (`collecte_partagee/tete`, `selectionnerTete` dans
  `web/js/cache-firestore.js`) : tout article au-dessus du normal, les trois
  plus récents et le plus récent d'une source fiable de chaque pays, toute la
  Côte d'Ivoire, les 150 plus récents. Niveaux d'alerte, pays muets et hors
  alerte y sont identiques au cache complet ; seuls les comptes sont
  partiels, la barre d'état le dit. Lue par un appareil qui n'a rien en cache
  local, avant le cache complet.
- **Cache périmé affiché** : au-delà de 6 h, il s'affiche (filtré par la
  fenêtre de 36 h, âge dit dans la barre d'état) pendant que la collecte du
  visiteur le complète, au lieu d'un écran vide. `_afficherArticlesProvisoires`
  n'écrit ni IndexedDB ni `sentinel_lastCollectTs` : l'appareil ne se croit
  pas à jour.
- Pas de service worker (décision antérieure, niveaux périmés sans le dire).
  Les images étaient déjà paresseuses, le Flux déjà paginé (40).

**Non mesuré d'ici** (le bac à sable n'atteint ni Pages ni les sources) : la
taille réelle de la tête, la cadence obtenue et le gain d'actus ; le journal
du job les donne (« Tête du cache publiée : N articles, X Ko »).
`scripts/test/chargement-rapide.test.js` (6, vus échouer sur l'ancien code).

**La relance n'a jamais tourné avant le 24/11/2026.** Passages n° 1254 à 1258
espacés de 6 h 20 à 12 h 30, job « Relancer le passage suivant » ignoré à
chaque fois : sa condition `vars.COLLECTE_CHAINEE != '0'` est fausse quand la
variable n'existe pas, car GitHub compare alors `null` et `'0'` en nombres
(0 = 0). Écrire `(vars.X || 'oui') != '0'` pour toute variable facultative
comparée à une valeur ; un test l'exige.

**Les passages annexes étaient étranglés aussi (27/11/2026).** En 24 h, l'agent
de recherche (cron toutes les 30 min) n'avait tourné que deux fois, la
traduction (cron horaire) une fois, et les avis officiels comme l'agenda des
jours fériés pas du tout depuis leur échec du 26/11. Le job `relance` les
redemande : traduction et agent à chaque passage, juste après la collecte ;
avis officiels et agenda une fois par jour, s'ils n'ont pas encore réussi ou
ne sont pas en cours. Leurs crons restent le filet.
`scripts/test/relance-annexes.test.js` (3).
## Louis, l'agent de veille — 22/11/2026

Demande de YORO : « Insère une bulle chat pour l'IA, le nom de l'agent IA est
Louis. » L'assistant et l'agent de recherche web portent désormais ce nom
partout : bouton de la barre du haut, menu « Plus » (« Demander à Louis »),
accès rapide, titre de la fenêtre, premier message, FAQ (« Qui est Louis ? »).
**Rien n'a changé dans ce qu'il répond** : extraits sourcés ou « introuvable »,
aucun modèle de langue.

- **Bulle flottante** (`#louisBulle`, bloc CSS « LOUIS, L'AGENT DE VEILLE ») :
  bas à droite, au-dessus de la barre d'état sur bureau, ronde sur téléphone
  (règle écrite deux fois). Masquée sur l'écran de connexion, quand une
  fenêtre est ouverte et à l'impression. Bleu nuit et or, **aucune couleur de
  gravité** : un test l'interdit, Louis n'alerte jamais. Le badge d'analyse IA
  (`#ia-badge`) passe en bas à gauche pour ne pas la recouvrir.
- **« Louis cherche… »** : `majBulleLouis` lit les recherches web en attente
  (`_agentAttente`) ; une pastille les compte, puis la bulle dit « Louis a
  répondu » si la réponse arrive fenêtre fermée (relecture toutes les 5 min).
- Version hors ligne : la recherche web n'est pas proposée (`estHorsLigne`).
- La FAQ dit maintenant qu'une recherche web transmet la question au serveur
  de SentiqS (c'était vrai depuis l'agent, la phrase disait le contraire).

`scripts/test/louis.test.js` (6).

---

## Contenu commun en fichiers statiques — 22/11/2026

Audit de capacité (50 000 comptes, gratuit) : chaque ouverture relisait dans
Firestore 300 faits de l'agent, 300 entrées d'agenda et les validations
(~640 lectures pour un quota de 50 000 par jour). Décision déléguée par YORO :
ces trois collections, communes à tous et sans donnée personnelle, sont
exportées par le job (`scripts/exporter-statiques.js`, étape de
`collecte-planifiee.yml`) en `web/agent/{actus,agenda,validations}.json`.
La page les lit par `_lireFichierAgent` ; Firestore ne sert qu'en repli sur un
**404** (avant le premier export) et à l'analyste pour ses propres validations.
Les validations exportées n'ont jamais l'adresse de l'analyste (`par` =
« analyste »). Le cache d'actus principal reste réservé aux comptes (verrou du
13/11/2026). Sorties déterministes : aucun diff, aucun commit. Ne rebrancher
aucune lecture par utilisateur sur une collection commune. Modèle :
`node scripts/capacite-50000.js`, `docs/capacite-50000.md`.

---

## « Nous contacter » et pages légales complétées — 22/11/2026

Demande de YORO : finaliser sans adresse e-mail professionnelle. Consigne :
**aucune adresse personnelle sur le site**, rien d'inventé dans les pages
légales.

- **Formulaire** (`web/js/contact.js`, double export) : ouvert par le menu du
  compte, l'écran de connexion (sans compte), la barre d'état et les adresses
  `#contact` / `#contact=<objet>` (pages légales, accueil). Objets : question,
  problème, facturation, droits d'accès / rectification / suppression,
  retrait de contenus, autre. Anti-spam sans service tiers : champ piège,
  délai de 3 s, trois liens au plus, caractères invisibles et
  bidirectionnels retirés. Le message part dans Firestore
  `messages_contact`, en création seule.
- **Débit borné par la clé du document**, sans compteur ni serveur :
  `{uid}_{jour}_{n}` avec n < 3 pour un compte, `anon_{jour}_{n}` avec
  n < 40 pour tous les visiteurs sans compte réunis (emplacements tirés au
  hasard). Les règles recalculent la clé et le jour du serveur.
- **Lu par l'admin seul** (Paramètres & Administration > Messages de
  contact, tout échappé, statut nouveau / en cours / traité, réponse par
  `mailto:`), pastille sur le menu et notification une fois par onglet.
- Remplace « Signaler un problème », qui rangeait la réclamation dans le
  navigateur de son auteur (l'admin ne la voyait jamais) et l'affichait sans
  l'échapper.
- **Adresse personnelle retirée** de tout `web/` : pied de l'accueil, barre
  d'état, messages de compte suspendu ou d'essai échu, métadonnées Excel,
  paramètre `de=` de MyMemory. `contact.test.js` refuse son retour.
- **Pages légales** : plus aucun « À COMPLÉTER », indexées, traduites en
  entier (`langue-site.test.js`). Éditeur « en cours d'immatriculation »,
  adresse postale communiquée sur demande. Voir `web/legal/README.md` pour
  les choix à faire valider par l'éditeur.
- Créer une adresse dédiée : `docs/adresse-pro.md` (l'éditeur seul peut le
  faire, vérification par téléphone).

Vérifié : `npm test` (1 092), règles sur émulateur (18 cas de plus, 79/79),
`verifier-pages-hors-appli.js` (FR/EN), `verifier-accessibilite-interface.js`
(0/0/0), fumée, envoi réel dans Chromium (Firestore intercepté : clé
`anon_<jour>_<n>`, dix champs). Exports à la demande : seule la ligne « Contact » des métadonnées Excel change (lien du formulaire au lieu de l'adresse masquée).

---

## Mouvement et fluidité — 26/11/2026

Demande de YORO : « scanne les compétences GitHub pour un site animé,
dynamique, agréable et fluide ». Recensement (recherche GitHub, licence et
fichiers lus un par un) : retenu **`design-motion-principles`**
(kylezantos, MIT, Markdown seulement, aucun script), copié tel quel dans
`.claude/skills/design-motion-principles/` avec `SOURCE.md`. Les skills
officiels d'Anthropic (frontend-design, etc.) sont dans la PR #212 ;
`ui-ux-pro-max` avait déjà servi le 14/11 (il embarque des scripts Python,
non copié).

Règle du skill appliquée : l'appli est un tableau de bord consulté à haute
fréquence (retenue, moins de 300 ms), l'accueil une page marketing (plus
expressif, une fois par visite). Bloc CSS « MOUVEMENT ET FLUIDITÉ » (avant
« MOBILE : LE CONTENU D'ABORD ») et fonctions à côté de `renderFeedDebounced` :

- **une actu s'anime à sa première apparition dans la session seulement**
  (`animerEntreeCartes`, `_cartesVues`, dix au plus, jamais hors écran) : un
  filtre ou un cycle de collecte ne rejoue rien. Mesuré : 5 cartes animées
  sur 40 rendues au premier affichage (celles qui sont à l'écran) ;
- **images des sources en fondu** à la fin du chargement : `html.mvt-images`
  n'est posé qu'APRÈS l'écouteur `load` et le marquage des images déjà
  chargées, sinon une image resterait à opacité nulle (un test l'exige) ;
- **cartes fantômes** pendant une collecte à vide (`squelettesFluxHtml`), au
  lieu de « Cliquez sur Actualiser » ; la fin de `doCollect` les retire même
  si rien n'est rapporté ;
- bouton pressé `scale:.97` (propriété `scale`, qui se compose avec un
  transform existant), sélecteurs en `:where()` pour ne jamais écraser une
  transition déjà réglée ;
- **rien au clavier** (`html.nav-clavier`) et **garde globale**
  `prefers-reduced-motion` (durées à 0,01 ms, l'état final reste).

Accueil : `.rv` passe à une courbe ease-out avec léger flou qui se dissipe,
et les cartes des grilles (étapes, chiffres, forfaits) suivent décalées de
70 ms. Le contrôle des pages hors appli mesure en mouvement réduit : l'état
final.

Pas touché : niveaux, couleurs de gravité (un test l'interdit dans le bloc),
générateurs de documents. `scripts/test/mouvement.test.js` (8, vus échouer
sur l'ancien code).

---

## Cohérence des données : un fait, une fois — 26/11/2026

Demande de YORO : « auditer et réviser l'appli pour établir une cohérence entre
les données afin d'éviter les doublons et répétitions dans les rapports ».
Mesuré sur le cumul de novembre (1 647 faits) et sur 36 h de collecte :

- **Même source qui se republie** : `dedupliquerArticles` ignorait toute paire
  de même source (`primary`) ; 19 paires en 36 h restaient en double. Elles se
  replient désormais sur **adresse identique ou titre identique** seulement
  (jamais sur une ressemblance), et **sans devenir « recoupées »** : une
  source ne se corrobore pas elle-même.
- **Même article d'un pays à l'autre** dans la Présentation 1 :
  `retirerDoublonsEntrePays` (`faits-grsci.js`, appelée par le job après
  `reattribuer`) garde le fait une fois — Côte d'Ivoire d'abord, sinon premier
  code — avec la meilleure cotation et le niveau le plus grave. Novembre :
  3 retraits (HCR Bénin/Niger, Brigade spéciale Mali/Burkina, condoléances
  Tinubu). Octobre : 0. Les paires seulement *voisines* (34 mesurées) ne sont
  pas touchées : un fait effacé coûte plus qu'un doublon.
- **Non corrigé, décision à prendre** : les analyses de la Présentation 1
  répètent des repères identiques (1 279 fiches, **49 textes distincts**, le
  plus fréquent 264 fois). Les réduire retire en partie ce que YORO a demandé
  le 24/11 (« une analyse après chaque actu ») : à arbitrer.

`scripts/test/doublons-rapports.test.js` (7 ; les deux tests de la collecte
vus échouer sur l'ancien code).

---

## La forme double la couleur du niveau — 26/11/2026

Audit des couleurs demandé par YORO (comparaison avec les sites de renom).
Simulation de daltonisme (Machado 2009) et distance de couleur ΔE sur les cinq
niveaux et l'or de marque (`--sig`) :

- **thème clair, deutéranopie** : marron/rouge ΔE **2,7**, orange/marron 9,4 ;
- **thème sombre (le défaut)** : marron `#D9A85C` et or de marque `#E6BA6E`
  ΔE **6,7 même en vision normale** ; vert/or 6,5 en protanopie.

Correction posée sans toucher une couleur de gravité : `glypheNiveau(n)` dessine
un disque dont le remplissage monte avec la gravité (0 / 25 / 50 / 75 / 100 %,
`NIV[k].f`, CSS `.niv-g`, `currentColor`). Affiché dans la légende, la tuile pays
du cartogramme, la pastille de niveau des cartes d'actu, l'en-tête de fiche
pays et la fiche d'alerte. Les exports lisent `col`/`label` : inchangés.

**Or de marque du thème sombre : gardé à `#E6BA6E`, décision du 26/11/2026**
(YORO : « décide »). Recherche sur une grille teinte 34-52° × saturation
35-100 % × clarté 60-90 % : seules des teintes crème (clarté ≥ 88 %, pire ΔE
12,5 contre les niveaux sous les trois daltonismes) s'écartent assez du jaune,
de l'orange et du marron, et elles se confondent alors avec le texte `--t`. Les
niveaux occupent déjà tout l'espace des jaunes-bruns : un or franc ne peut pas
s'en éloigner. Le doublon forme + libellé suffit, et la marque ne porte jamais
un niveau à elle seule. À rouvrir seulement si la marque change de teinte.

`scripts/test/glyphe-niveau.test.js` (4, vus échouer sur l'ancien code).

---

## Le thème clair rejoint le bleu nuit — 26/11/2026

Demande de YORO (« tu choisis quelle palette ? » puis « Ok ») : le sombre est le
défaut depuis le 20/10/2026 (bleu nuit + or), mais le clair était resté en
encre/graphite et bronze, un second produit visuellement. Même famille
désormais : chrome (`--ink`, `--nav-bg`) en `#050E24`, action `--b` et titres
`--n` en bleu nuit, neutres bleutés (`--sf`, `--page-bg`, `--bd`, `--t`, `--t2`,
`--gr`, `--lg`), or clair `#E6BA6E` sur le chrome (surcharge locale de `--sig`
dans `.tb,.nav-wrap`), et `--sig` en texte sur fond clair assombri à `#8A5E14`.

**Les cinq couleurs de gravité ne bougent pas** (un test les fige). La mesure a
trouvé au passage un défaut du clair que personne ne voyait, le sombre étant le
défaut : « Panorama » en bronze `#A97425` à 3,76:1. Il est corrigé par le jeton.
`THEME_CLAIR=1 node scripts/verifier-accessibilite-interface.js` mesure le clair
(la CI ne mesure que le sombre) : 1 → 0 texte sous AA. Les documents exportés
gardent leur bronze codé en dur. `scripts/test/theme-clair-bleu-nuit.test.js`
(3, 2 vus échouer sur l'ancien code).

**Le noir devient bleu nuit (26/11/2026, suite).** YORO : « remplace le noir par
un bleu nuit adapté ». Le chrome (`--ink` `#0B1C3F`, `--ink-2` `#102853`,
`--ink-line` `#274680`, `--nav-bg`) et le dégradé de la barre du haut ne sont
plus quasi noirs ; l'accueil, `en.html`, les fiches pays et leur gabarit
passent de `#05080B` / `#101A22` à `#071431` / `#0F2450` (`--panel-b` `#16295A` :
`#1C3466` mettait `--ink4` à 4,25:1, repéré par `pages-hors-appli.test.js`).
Les documents exportés gardent leurs couleurs codées en dur. Mesuré : contraste
0 sous AA en sombre, en clair, sur l'accueil, les fiches et les pages légales.

---

## Tri du tableau des Alertes et chronologie 30 jours — 27/11/2026

Repris du prototype SentiqS-2, à la demande de YORO.

- **Tri par colonne** (`trierScoresTableau`, `trierTableauAlertes`) : pays,
  capitale, niveau (par gravité, jamais alphabétique), score, incidents, MAJ
  (un pays sans actu captée est le plus ancien). Égalité : score, puis nom.
  Défaut : score décroissant. Le tri ne s'applique qu'au rendu, sur une copie :
  l'ordre de `scores` utilisé ailleurs ne change pas. En-têtes en `<button>`,
  `aria-sort`. Les deux colonnes de mesures ne se trient pas.
- **Chronologie 30 jours** dans la fiche pays (`chronologie30Jours`,
  `remplirChronologiePays`) : niveau jour par jour lu dans l'archive
  (`serie.json`), un jour sans relevé reste vide (jamais comblé), changements
  datés y compris le premier jour de la fenêtre ; faits critiques et élevés de
  `ALL`, `HISTORIQUE` et des cumuls du mois, une adresse une fois. **Ne lit ni
  n'écrit le niveau** : un test interdit `calcAlertScore` dans le bloc.
  Affichée d'abord, traduite ensuite (`preTraduireRapport` bloque hors ligne).
- La chronologie montre les faits tels que `classify` les a classés : elle
  rend visibles ses faux positifs (« Piqûre de scorpion… attaque » critique),
  elle ne les crée pas.

`scripts/test/tri-chronologie.test.js` (11).

## Présentation 1 : analyse sans intitulé, plus de texte, filtres — 25/11/2026

Demande de YORO : « Fait l'analyse en dessous de l'actu sans indiquer
analyse. Donner plus de texte dans l'actu. Revise Présentation 1 avec des
filtres pays, régional d'un pays, région ouest ou est Afrique… »

- **Sans intitulé.** Fiche : plus de « Analyse : » ; le paragraphe suit la
  citation. Fait rédigé : plus de « Contexte », « Ce que rapportent les
  sources », « Analyse sûreté », « Implications : » ; le texte coule (contexte
  en gris, citations en italique, lecture + implications, « À surveiller »).
  PowerPoint, Word, donc PDF. Rapport de novembre régénéré : 77 → 78 pages,
  XML valide, 0 « Analyse : » (107 avant).
- **Plus de texte.** Le job lit la page de chaque actu du rapport
  (`photos-grsci.lireDebuts`, `scripts/lib/texte-article.js`) et en garde le
  DÉBUT : premiers paragraphes de `<article>`, au plus 650 caractères, coupés
  en fin de phrase, sans menu, date, légende ni « Lire aussi ». Gardé dans le
  cumul (`texte`, `texteFr` traduit), une page lue une fois par mois ; son
  og:image évite une seconde lecture pour la photo. C'est une courte citation
  attribuée avec le lien, **jamais l'article** ; un texte étranger non
  traduit n'est pas cité. La fiche cite jusqu'à 650 caractères (420 avant) et
  un second média (280). **Non mesuré d'ici** (pas de réseau) : le taux de
  pages lisibles ; le journal du job le dit (« N pages d'article lues »).
- **Le cumul couvre les 54 pays** (relevé seulement ; traduction et rapport
  mensuel restent CI + 9). `faitsMoisPays` y verse `titreFr`/`resumeFr` tirés
  de `a.tr.fr`.
- **Filtres** (`web/js/presentation-perimetre.js`, double export) : un pays
  et une zone (15 pays découpés : CI par districts et régions, BF, ML, NE, NG,
  GH, TG, BJ, GN, SN, LR, CM, TD, CD, MZ), ou une région (5 régions de l'UA,
  qui couvrent les 54 pays une fois, plus AES, Sahel, Golfe de Guinée,
  CEDEAO sans l'AES, UEMOA, Grands Lacs, Corne, Maghreb) avec un pays mis en
  tête ; rubriques, cotation, 7/14 jours, 5/10/20 actus. Une zone se
  reconnaît par une localité en mot entier ; les noms ambigus (« =Man »,
  « =Kong », « =Plateau ») exigent leur majuscule, et la ville notée par la
  page ne compte que pour un nom sans homonyme (elle notait « Man » pour un
  article sur l'Allemagne). Un fait sans localité n'est jamais rangé : le
  rapport dit combien sont écartés. Un pays sans fait est nommé (« Sans fait
  retenu sur la période »), jamais montré comme calme.
- **Composé dans le navigateur** (Rapports › « Composer une Présentation 1
  sur mesure ») avec le MÊME générateur : `web/js/presentation-1.js` est
  construit par `node scripts/construire-presentation-web.js` depuis
  `scripts/lib/*` (sigle retiré du fichier servi) ; un test refuse un fichier
  périmé. Images du modèle copiées dans `web/assets/presentation-1/` (un test
  les compare). Le générateur reçoit `donnees.perimetre` ; sans lui, le
  rapport du job est inchangé (`perimetreModele`). PDF = page imprimable
  16:9 (le PDF mensuel reste la conversion LibreOffice du job). Photos : si
  Paramètres › Affichage l'autorise et si la source permet la copie. Le
  document reste en français ; l'écran suit FR/EN.

`presentation-texte.test.js` (6), `presentation-filtres.test.js` (10). Banc
Chromium : CI › Nord (2 actus, 16 sans localité) et Afrique de l'Ouest
(CI en tête, 70 actus, 4 pays sans fait faute de cumul avant ce jour),
PowerPoint, Word et impression générés, 0 erreur JS.

---

## Présentation 1 à la demande, rubrique « Faits divers » — 27/11/2026

YORO : « Trop de confusion dans presentation1, une piqure de scorpion est
placé en politique. Ne pas faire presentation 1 automatique, mais plutot a la
demande. Offrir le choix des periodes, des pays, zones geographique... », puis
« affine pour la qualité des actu réelle ».

- **Plus aucune génération automatique.** Le job ne réécrit plus le rapport
  du mois chaque jour : `rapportsAActualiser` n'est plus appelée,
  `aEcrire` n'est rempli que par le lancement manuel (`rapport_mensuel`,
  `GRSCI_FORCER=1`), pour le mois en cours ou celui de `mois_rapport`
  (`RAPPORT_MOIS`). Le cumul des faits, lui, continue chaque passage : c'est
  la matière du composeur. Un test refuse le retour de l'appel.
- **Composeur** (module Rapports, en tête de la carte « Présentation 1 et
  bulletins pays ») : un mois, 7 ou 14 derniers jours, un jour, une plage
  libre (`p1Bornes`), sur un pays, une zone ou une région. Une période sur
  deux mois lit les deux cumuls (`p1CumulPeriode`, `moisDeLaPeriode`) ;
  `composer` reçoit `debut` et écarte aussi ce qui suit la fin (`finMs`). Une
  journée s'écrit « Journée du … » en couverture. Mesuré sur la Côte
  d'Ivoire : plage du 25/10 au 05/11 = 33 faits d'octobre + 10 de novembre.
- **La catégorie se lit dans le titre** (`categorieActu`, avant
  `estFormatEditorial` dans `classify`) : racines distinctes du titre ×3, le
  corps seulement si le titre ne dit rien (plafonné à 2), égalité tranchée par
  sécurité > politique > humanitaire > divers > économique. Les familles
  d'incident (CK_CRIT) du titre poussent la sécurité sauf dans un fait divers
  (`FAIT_DIVERS_RE` : accident, noyade, bilan routier…). Nouvelle catégorie
  **`divers`** (filtre du Flux, Recherche, Synthèse, panorama ; rubrique
  « IV - Divers » de la Présentation 1). Sans aucun mot : catégorie de la
  source si elle est économique ou humanitaire, sinon divers — un média
  généraliste ne fait plus « politique » par défaut.
- **Deux plafonds de niveau, explicites** (`plafond` dans le retour de
  `classify`) : une attaque animale (`estAttaqueAnimale`, sauf agresseur
  humain dans le titre) plafonne à modéré ; un article de vie pratique
  (`VIE_PRATIQUE_RE`) redescend au normal. « exécution budgétaire »,
  « la route tue », MVP/Road to BAL/Ligue 1-2 rejoignent les gardes
  existantes. Aucun niveau ne monte.
- **Mesuré** sur des faits étiquetés à la main : catégorie juste 49 → 92 sur
  100 (lot d'ajustement), 44 → 75 sur 80 (lot témoin, tenu à part). Sur les
  2 384 faits des cumuls d'octobre et novembre : 20 niveaux changent, tous à
  la baisse et relus (vie pratique, sport, exécution budgétaire, scorpion,
  abeilles). Restent : la lutte sénégalaise non reconnue comme sport, quelques
  faits politiques rangés en divers.
- **Cumuls reclassés** (`scripts/reclasser-cumul.js`, appelé aussi par le
  job) : la catégorie suit toujours la vraie `classify` ; le niveau ne change
  que par un plafond explicite ou pour le sport et la culture — rejouer le
  niveau sur un chapô tronqué en déplaçait ~150. `faitsDuMois` écarte un fait
  sorti du radar (`estSortiDuRadar`).
- **L'analyse sous l'actu** (`reperes-surete.js`) a une famille `animal` en
  tête : une piqûre ou une morsure recevait « menace armée sur les axes » par
  le mot « attaque ». Sautée si le titre nomme un agresseur humain.
  « Hippodrome », « Éléphants » et « Lions » (équipes) ne comptent pas.
  2 analyses changent sur les 2 384 faits.
- `construire-presentation-web.js` embarque `web/js/reperes-surete.js`
  (`MODULES_WEB`) : le générateur servi était cassé depuis que la rédaction
  le requiert.

- **Le sport sort du rapport, sauf impact avéré sur la sûreté** (YORO, même
  jour). `estSportSansImpact` (`hors-surete.js`, lu par `estSortiDuRadar`) :
  un fait sportif (catégorie ou vocabulaire du titre) ne reste que si son titre
  dit une atteinte, une violence collective ou une mesure des autorités
  (morts, affrontements, combat interdit, dispositif de sécurité). La garde
  générale ne suffisait pas : « frappe fort », « à l'assaut » y passaient.
  « JOJ » seul n'est pas du sport (grève suspendue « pour les JOJ », dispositif
  de sécurité des Jeux). Cumuls d'octobre et novembre : 38 faits sportifs
  passaient, **30 sortent, 8 restent** (convoi du lutteur Siguil, supporters de
  Fass Mbao, combat interdit par le préfet, alerte de la CNDH…).

Tests : `categorie-actus.test.js` (13), `reclasser-cumul.test.js` (3),
`presentation-periode.test.js` (7), `sport-impact.test.js` (3).

---

## Doublons et actus reprises dans les rendus — 09/12/2026

YORO : « Audit les rendus des rapports, il y a des doublons et des actus
reprises ». Banc : les 316 faits français des 40 dernières heures du cumul de
décembre repassés par le vrai `parseRSS` et `dedupliquerArticles`, horloge
figée au 09/12 12 h UTC, Word / PDF / PowerPoint générés par la page et lus
en texte. Présentation 1 mesurée sur les cumuls de novembre et décembre.

- **Le résumé recopiait le titre.** Le flux met le titre dans sa description
  (« Mali Actu - maliactu.net - … <titre> »), le pied WordPress (« L'article
  <titre> est apparu en premier sur … ») ou un lecteur audio (« Listen to «
  <titre> » on Spreaker »). `detailRapportActu` ne retirait qu'un résumé
  identique au titre. Règle partagée page / Présentation 1 :
  `web/js/resume-propre.js` (`resumeSansTitre`, `sansMentionsDeFlux`). Le titre
  n'est retiré qu'ENTIER ; un titre cité entre guillemets au fil d'une phrase
  reste (citation) ; un chapô court de la source reste.
- **« Corrélations entre pays » réimprimait la même actu sous plusieurs
  thèmes.** Les mots vides sont sans accent, les titres avec : « après »,
  « état » passaient ; « mort » et « morts » faisaient deux thèmes ; « deux »,
  « affaire », « président » étaient des thèmes. `_corrBuildSignaux` compare
  sans accent, écarte `CORR_MOTS_GENERIQUES`, réunit singulier et pluriel, et
  range **chaque actu sous un seul thème** (le plus partagé).

Mesuré, occurrences en trop d'une même actu : Flux Word/PDF 22 → 1, Alertes
22 → 1, Synthèse Word 20 → 11, rapport complet Word 60 → 39. Présentation 1 :
extrait qui redit le titre 328 → 50 fiches sur 4 715 (les 50 sont des chapôs
qui reprennent une partie du titre, normal), mention WordPress 136 → 0.

**Ce qui reste, volontairement** : la section « Corrélations » et l'agenda du
rapport complet citent des actus détaillées plus haut (renvoi, pas recopie) ;
six paires d'articles de sources différentes sur le même fait ne sont pas
fusionnées à la collecte (« Ghana suspend ses exportations d'électricité » /
« … son électricité ») — toucher `articlesSontDoublons` change le recoupement,
donc la cotation et la borne du rouge : à mesurer à part. La Présentation 1
n'avait ni doublon de lien ni de titre (composeur, jour / 7 j / mois / région) ;
deux semaines disjointes ne reprennent aucun lien. L'écran (cartes du Flux)
n'est pas touché. `scripts/test/doublons-rendus.test.js` (7, vus échouer sur
`main`).

---

## Le même fait, deux médias, d'autres mots — 09/12/2026

Suite de l'audit des rendus : des paires de médias **différents** restaient en
double parce que `articlesSontDoublons` compare des mots ENTIERS
(« attaque » ≠ « attaquent », « condamnées » ≠ « condamnés »).
`memeFaitParRacines` (noyau) compare les six premières lettres : quatre
racines communes et deux tiers du titre le plus court, ou trois racines qui
forment tout le titre le plus court ; deux bilans chiffrés sans nombre commun
ne sont jamais rapprochés. Mesure sur les cumuls de novembre et décembre
(3 976 faits français, même pays, sources différentes, moins de 36 h) :
533 → 570 paires reconnues, **37 nouvelles, relues : 34 justes, 3 fausses**
(« premier véhicule » / « deuxième usine » au Sénégal, mandat contre Makosso /
mandats contre vingt journalistes, deux commémorations de Thiaroye). Une
règle plus large (trois racines à 50 %) ajoutait plus de 300 paires, en
majorité des faits distincts du même thème : écartée.

**Une republication n'est pas un recoupement** (`estRecoupe`, noyau). Depuis
le 26/11, une source qui se republie est repliée et laisse une trace dans
`_fusionnes` ; la cotation, `getLiveAlertEvents` (critique corroboré),
`borneRougeRecoupe`, le pré-tri de validation et la grille proposée comptaient
toute trace comme un recoupement. Seule une trace d'une AUTRE source compte.
Et un article replié sous une republication mieux notée de sa source
transmet désormais son recoupement et ses traces (il les perdait).

**La même source qui reformule son titre reste en deux articles** (règle du
26/11/2026, deux tests l'exigent) : un média peut publier deux attaques
voisines le même jour. Trois paires de ce type subsistent au 09/12 (Wakat
Sera, Defimedia, ReliefWeb).

Rejeu de la vraie page (cinq fenêtres de 40 h, 54 pays) : **aucun niveau
d'alerte ne change** ; « Confirmé » 60 → 60, dont un faux en moins (30/11,
republication) et un recoupé en plus (Guinée, conseillers régionaux).
Limite de mesure : le cumul est déjà regroupé par le job, le rejeu
sous-estime les paires d'un cache réel. `scripts/test/doublons-sources.test.js`
(6, dont 4 vus échouer sur `main`).

---

## Audit de l'agenda — 27/11/2026

Signalement de YORO : « l'agenda affiche des incohérences ». Banc : la vraie
page, horloge figée au 27/11/2026, les faits des sept derniers jours du cumul
de novembre injectés dans `ALL` (779 articles), l'agenda de l'agent et les
fériés réels (`web/agenda/externe.json`). 192 entrées avant. Ce qui était faux :

- **Statuts figés des entrées saisies** : le sommet de la CEDEAO du 2 juillet
  restait « URGENT » en tête de liste, la présidentielle de São Tomé (juillet)
  aussi ; 27 entrées passées n'étaient pas « achevées » ; la Biennale de Dakar
  (19 novembre – 19 décembre) restait « planifiée » au lieu d'« en cours ».
- **Un événement détecté dans le Flux était daté de la parution** de
  l'article et passait « achevé » 24 h plus tard : « rassemblement national
  prévu le 5 décembre » à Rabat, le meeting du Pastef du 6 décembre, la grève
  du SYNES dès le 4 janvier, le Gamou de Médina Niassène du 9 janvier (affiché
  « URGENT » au 27 novembre).
- **L'agenda de l'agent n'était lu que par Louis**, jamais par le module
  Agenda ; un événement de plusieurs jours en sortait deux jours après son
  début ; un événement à venir portait « −1H ».
- **Doublons de fêtes** : « Noël — 42 pays » (férié) et « Noël — 2 pays »
  (calcul) le même jour ; « Aïd el-Fitr — 29 pays » et « Korité — Mali ».
- **L'Égypte fêtait Noël le 25 décembre** (son Noël copte est le 7 janvier) ;
  Achoura était décrite comme le « nouvel an musulman » (c'est le 10 mouharram).
- **Langues mêlées** : en français, des fériés en amharique (« ጥምቀት »), en
  arabe (« عيد الثورة 25 يناير »), en portugais (« Dia do Heroi Nacional »),
  en anglais (« Easter Saturday ») ; « Jour de l'an » le 1er ET le 2 janvier.

Correctifs : `agendaAJour` (page) fait suivre le statut à la date
(`SentiqCalendrier.statutParDate`) et date un événement détecté par la date
**écrite** dans son titre puis son extrait (`SentiqCalendrier.dateAnnoncee`,
désormais partagée avec l'agent ; sans date écrite, rien ne change) ;
`renderAgenda` lit `agendaComplet()`, la même liste que Louis ;
`fusionnerCalendrier` réunit une fête officielle et la même fête calculée
tombant le même jour ; `titreFerie` n'affiche un nom local que pour un pays
francophone en écriture latine.

`dateAnnoncee` : sans année, l'occurrence passée si elle tombe dans les
60 jours avant la parution, sinon la suivante (elle renvoyait à l'année
suivante toute date passée de plus de trois jours). Un lieu qui porte une
date (« stade du 1er mai », « place du 26 mars ») n'est pas une date.

**Ne bougent pas, exprès** : le niveau d'alerte (l'agenda n'y entre pas), les
exports (`getExportAgenda` ne passe pas par `agendaAJour` — un test l'exige ;
le JSON exporté est identique avant/après sur le banc), la détection
(`typeEvenementDetecte`, qui décide aussi de ce qui sort du Flux) et la
fenêtre de 7 jours (`estAgendaRecent`). La Présentation 1 n'a pas d'agenda :
pas de doublon possible avec elle.

**Limites connues** : la détection classe encore des actus comme événements
(« Museveni fils s'invite dans l'arène » → sportif, « L'Assemblée nationale
adopte la loi de finances » → gouvernemental) ; les retirer change le Flux et
ses exports, à décider à part. Un événement détecté annoncé loin à l'avance
quitte l'agenda sept jours après la parution de l'article. Les dates des
fériés sont celles de Nager.Date (le vodoun du Bénin y est le 7 et le
8 janvier 2027, non vérifié d'ici). Les fêtes musulmanes restent des dates
estimées (Umm al-Qura), souvent un jour avant l'observation en Afrique de
l'Ouest. Les exports d'agenda gardent les statuts figés des entrées saisies.

`scripts/test/agenda-coherence.test.js` (11, vus échouer sur l'ancien code).

**Aucun incident à l'agenda (27/11/2026, suite).** YORO : « les événements
tels que attaques ne doivent pas être dans l'agenda ». `AGENDA_INCIDENT_RE`
couvre désormais FR, EN, PT et ES (morts, noyade, naufrage, incendie, « part
en fumée », accident, effondrement, évacués, rebelles, crash, mortos, muertos…)
et `estIncidentAgenda` l'applique dans `agendaAJour` à **toutes** les sources
(saisie, Flux, agenda partagé, agent), donc à Louis aussi ; jours fériés et
fêtes calculées n'y passent pas (« Fête des martyrs »). Une commémoration
garde sa place (« Massacre de Thiaroye 44 : le programme de la cérémonie »),
comme une campagne « contre les violences » ou une session judiciaire « de
lutte contre le terrorisme » (`AGENDA_INCIDENT_NEUTRES`). « militants » et
« bomb… » en préfixe ne sont pas lus en anglais : « le CAR mobilise ses
militants », « Jubilé du Bombardier ». Mesuré sur les 2 780 faits des cumuls
d'octobre et novembre : agenda 231 → 226, sept incidents sortent (atelier
incendié à Podor, noyade après un match, naufrage, députés évacués…), deux
articles sur la Toussaint entrent (fête religieuse) ; trois articles reviennent
au Flux. Le cumul ne contient que des faits au-dessus du normal : l'effet sur
les articles de niveau normal n'est pas mesuré d'ici.
`scripts/test/agenda-sans-incident.test.js` (4, trois vus échouer).

---

## « Pas à jour », et les rapports à la demande relus — 27/11/2026

Signalement de YORO : « Pas à jour et les rendus des rapports sont
inexploitables ». Le déploiement avait réussi ; ce qui était périmé, c'était
ce que l'appareil gardait.

- **Une page ouverte ne se rechargeait jamais.** Un onglet laissé ouvert ou
  l'application installée gardaient l'ancien code. Le déploiement écrit
  désormais `web/version.json` (`scripts/ecrire-version.js`, sur Pages ET sur
  Firebase), avec la signature de la page calculée par
  `scripts/lib/signature-page.js`, le même FNV-1a que `signatureCode()`. La
  page le relit 60 s après l'ouverture, toutes les 30 min et au retour sur
  l'onglet (`verifierNouvelleVersion`). Si la signature diffère, elle affiche
  un bandeau « Une nouvelle version de SentiqS est en ligne · Recharger ». Le
  test de fumée exige que les deux signatures coïncident ; s'il échoue, le
  bandeau s'affichera en permanence.
- **Au retour sur l'onglet**, la page relit d'abord le cache partagé, que la
  collecte publie toutes les 30 min. Avant, elle lançait une collecte par le
  navigateur, à travers des relais publics saturés.
- **L'heure des actus est affichée** dans la barre du haut (sauf sur un écran
  de moins de 480 px) et dans la barre d'état (« Actus de 17:44 »). Au-delà de
  deux heures, elle passe en gras souligné, sans couleur d'alerte.
- **La Présentation 1 publiée pour novembre** a été générée le 27/11 à 0 h 19
  UTC, avant le correctif des catégories (le scorpion y est classé en
  Politique). Elle n'est plus réécrite automatiquement : il faut la relancer
  à la main, après avoir demandé à YORO l'identité d'envoi.

**Composeur, mesuré sur les cumuls réels** (CI novembre, Afrique de l'Ouest
sur 7 jours, CI le 26/11, Mali en octobre ; PowerPoint, Word et PDF lus en
images) :

- **Les titres étrangers sans langue notée passaient.** `langueTexte`
  (`faits-grsci.js`) reconnaît l'anglais, le portugais, l'espagnol et l'arabe
  quand cet alphabet domine. `faitEnFrancais` écarte alors le fait non
  traduit, et `rediger` ne cite pas un extrait étranger. L'aperçu du composeur
  dit combien de faits sont écartés (`faitsNonTraduits`). Sur la région
  Ouest, en 7 jours, on passe de 136 à 124 actus et d'environ 100 mots-outils
  anglais à 0. Mesure sur les 1 783 titres français du cumul de novembre :
  3 signalés, tous réellement étrangers. Le job traduit désormais les titres
  des 54 pays du cumul (toujours 120 au plus par passage).
- **Les avis administratifs étaient classés « élevé »** (« AVIS à
  manifestation d'intérêt », appels d'offres, recrutements de consultant).
  Le thème `avis_administratif` de `hors-surete.js` les retire. « manifestation
  d'intérêt » est une locution neutre, car « manifest » fait partie de la
  garde. Sur octobre et novembre, 9 avis étaient concernés, tous réels.
- **Les mentions ajoutées par les flux** (« The post … appeared first on … »
  de WordPress, en-tête ReliefWeb « Please refer to the attached file ») sont
  retirées des extraits (`sansMentionsDeFlux`).

**Non corrigé, constaté** : les analyses génériques répétées (décision du
26/11), la place vide des pages de fiches, et quelques faits sans lien avec
le pays (« Mariages précoces » ONU rangé sous CI Politique).

`scripts/test/version-rapports-27-11.test.js` (10 tests, tous vus échouer sur
l'ancien code).

---

## Le rendu, mesuré : 340 sélecteurs d'attribut style — 09/12/2026

Demande de YORO : « améliorer le rendu pour le rendre plus performant ».
Banc Chromium sur les faits réels de décembre (275 actus, horloge figée,
téléphone 390 px ralenti ×4). Le coût n'était ni dans le JavaScript ni dans
la mise en page, mais dans le **recalcul des styles** : ouvrir le tableau de
bord coûtait 1 359 ms de recalcul, dont 695 ms pour 816 éléments.

**Cause** : les ~340 sélecteurs `[style*="…" i]` / `[style^="…" i]` de la
revue du 15/10/2026 (recolorations du thème sombre, plancher de 10 px).
Chromium les range sous le seul nom d'attribut « style » : chaque élément à
style en ligne est confronté à tous, par recherche de sous-chaîne, à chaque
recalcul. Les retirer pour l'essai : 1 359 → 116 ms.

**Correctif** (`web/js/styles-rapides.js`, chargé juste après la feuille
principale) : chaque sélecteur est réécrit dans le CSSOM en classe `sxr-N`,
et chaque élément reçoit les classes des motifs que son style contient
(synchrone après `innerHTML` / `insertAdjacentHTML`, MutationObserver pour le
reste). La source CSS ne change pas, la spécificité non plus. **Écran
identique au pixel** : 36 captures (9 modules × sombre/clair × bureau/mobile),
seules différences = bruit déjà présent entre deux passages de `main`.
**Un nouveau `[style*=…]` dans la feuille est compilé tout seul** ; ne pas
en ajouter quand une classe suffit.

Aussi : `extraireDateSurvenance` mémorisée par article (titre, résumé,
date) ; `switchView` ne mesure plus la barre d'onglets avant le rendu
(rAF) ; `animerEntreeCartes` et `accessibiliserCliquables` lisent avant
d'écrire ; polices Google en `media="print" onload` ; résumé du Flux sans le
titre recopié (`resumeEcran`, même règle que les rapports).

| Téléphone ×4, jusqu'à l'affichage | avant | après |
|---|---:|---|
| Tableau de bord | 1 642 ms | 337 ms |
| Alertes | 892 ms | 285 ms |
| Flux | 562 ms | 281 ms |
| Synthèse | 352 ms | 170 ms |
| Calcul au chargement (tâches longues) | 2,2 s | 1,0 s |

Premier affichage en réseau lent : +150 ms (le script de plus), à mettre en
regard de 1,2 s de calcul en moins. Exports (aperçus Flux, Synthèse, Agenda,
rapport complet, données d'export) identiques au texte près.
`scripts/test/rendu-rapide.test.js` (5, dont 3 vus échouer sur l'ancien code).
**Non mesuré d'ici** : le poids réel des images des sources (pas de réseau).

---

## Trois présentations du Flux, au choix — 09/12/2026

Suite de « propose des mises en forme » : YORO a délégué le choix, la carte de décision a été close sur « les trois en réglage » (voir le fil). Paramètres > Affichage > Présentation des actus : **Éditorial** (défaut : photo à gauche, titre en serif, trois lignes de résumé), **Veille dense** (une ligne par fait, vignette de 72 px à droite), **Grille** (deux colonnes, photo en tête), plus les deux anciennes (Compacte, Magazine). Un choix déjà enregistré par l'utilisateur est conservé ; seuls ceux qui n'en ont jamais fait reçoivent l'Éditorial.

Même carte, même contenu : on redispose, on ne retire rien. Chaque carte porte désormais, masqués hors de ces trois présentations, `.var-niv` (la gravité de l'actu, la pastille de `.al` étant cachée) et `.var-cot` (la cotation Confirmé / Probable / Non confirmé, que la carte n'écrivait que si l'analyste avait validé). La bordure suit `data-level` avec les jetons `--r/--a/--j/--g` : aucune couleur de gravité nouvelle. Les listes du Flux portent la classe `.flux-liste` (la grille en dépend). Bloc CSS « PRÉSENTATIONS DU FLUX », placé avant « GLYPHE DE NIVEAU » (deux tests lisent des tranches qui s'arrêtent à lui et au bloc de mouvement) ; règles mobiles écrites deux fois.

Mesuré (banc Chromium, 40 cartes de décembre, 1 360 et 390 px, sombre) : hauteur moyenne d'une carte 186 px (éditorial), **79 px (veille)**, 460 px (grille, par rangée), 206 px (compacte) ; aucun débordement horizontal ; niveau et cotation visibles sur 40 cartes sur 40, absents en compacte. `scripts/test/presentations-flux.test.js` (5). Non vérifié : thème clair, et le poids réel des images des sources (pas de réseau).

---

## Niveau du pays, importance de l'actu : deux vocabulaires — 09/12/2026

YORO : « lève le quiproco entre niveau d'alerte pays et niveau d'importance actu dans tous les modules ». À l'écran, `NIV[k].sous` écrivait « Critique / Élevé / Modéré / Stable » pour un PAYS, les mêmes mots que la pastille d'une ACTU (`lp()`). Règle : le pays se dit **couleur + « Niveau N/5 »** (`rangAlertePays`, tuile du cartogramme, fiche et tableau des Alertes, légende), la pastille pays des cartes d'actu dit « Pays MARRON », la pastille d'actu garde CRITIQUE / ÉLEVÉ / MODÉRÉ avec l'info-bulle « Importance de cette actu ». `NIV` et les exports (Word, PDF, PowerPoint, bulletins) ne sont pas touchés. `scripts/test/niveau-pays-vs-actu.test.js` (4).

---

## Refonte de fond, lot 1 : le résumé du tableau de bord — 09/12/2026

Une bande `.dash-resume` (`resumeDashboard`) ouvre le tableau de bord, avant les indicateurs : nombre de pays en tension (orange, marron, rouge) avec leur répartition en « Niveau N/5 », les trois pays les plus exposés (fiche au clic), et les actus critiques / élevées de la fenêtre (Flux filtré au clic). Elle ne lit que ce que la page calcule déjà (`scores`, `enTension`, `nbCrit`, `nbHigh`) et ne calcule aucun niveau ; les couleurs de gravité viennent de `scoreColor` en ligne, jamais du CSS. Bloc CSS placé **avant** « FENÊTRES ET NOTIFICATIONS » : le test de parité mobile de ce bloc lit tout jusqu'à « MOBILE : LE CONTENU D'ABORD ». Règles mobiles écrites deux fois. Mesuré (faits de décembre, 1 360 et 390 px) : bande de 168 px (bureau) et 252 px (mobile), aucun débordement. `scripts/test/resume-dashboard.test.js` (3).

---

## Refonte de fond, lot 2 : la fiche d'alerte — 09/12/2026

L'en-tête de chaque fiche pays (`renderAlertCard`) mettait « ROUGE », « Niveau 5/5 » et « Score : N/100 » en trois lignes de 9 à 10 px, puis répétait le total dans la rangée de chiffres. Désormais le **score passe en grand** (`.al-score`, serif, chiffres tabulaires, 30 px, 26 px sur mobile), le badge de niveau porte son **glyphe** (`.al-badge`) et « Niveau N/5 » reste dessous (`.al-rang`). Les chiffres cliquables (Incidents, Aggravants, Total) passent au plancher `--fs-micro`. Aucune couleur de gravité dans le CSS (`n.col`, `n.txt` restent en ligne), niveaux, scores, exports inchangés. Bloc CSS « REFONTE LOT 2 » placé avant « RÉSUMÉ DU TABLEAU DE BORD » (donc avant « FENÊTRES », dont le test de parité mobile lit la suite). Mesuré (faits de décembre, 1 360 et 390 px) : fiches rendues, aucun débordement, 0 erreur JS, 0 texte sous AA. `scripts/test/alertes-lot2.test.js` (3).

---

## Refonte de fond, lot 3 : l'accueil, Fiabilité et Diffusion — 09/12/2026

Les deux sections qui disent ce que l'outil garantit étaient des grilles de cartes identiques. Elles passent à un titre collant à gauche et une liste à filets à droite (`web/index.html`, bloc « REFONTE LOT 3 », en fin de feuille). **Aucun texte n'a changé** (donc `dico-site-en.js` non touché), le héros non plus (contraste mesuré au pixel le 15/10, à ne pas défaire). Mesuré : `verifier-pages-hors-appli.js` 0/0/0/0 (FR et EN, 390 px), captures bureau et mobile. `scripts/test/accueil-lot3.test.js` (3). Restent à l'accueil : Plateforme, Fonctionnement, Tarifs, inchangés.

---

## Refonte de fond, lot 4 : Rapports à l'écran — 09/12/2026

Les cinq cartes de documents du module Rapports (`.rp-grille`) étaient cinq gabarits plats à texte de 10 à 12 px. Elles gagnent un filet de signature en tête, un titre serif de 15 px et une description à 12 px ; une colonne sur mobile (la grille à deux colonnes n'avait aucune règle mobile). Rien n'est retiré ni déplacé : composeur de la Présentation 1, bulletins, identités d'envoi, partage et aperçus gardent leur balisage. Bloc CSS « REFONTE LOT 4 » avant « REFONTE LOT 2 » (donc avant « FENÊTRES »). Les documents exportés ne sont pas touchés. `scripts/test/rapports-lot4.test.js` (3). **Fin du plan en quatre lots** (Tableau de bord, Alertes, Accueil, Rapports) ; le composeur lui-même n'a pas été redessiné.

---

## Audit des couleurs après la refonte — 09/12/2026

Banc (Chromium, faits de décembre injectés, 9 modules × sombre/clair × bureau/mobile, **36 rendus**, ~25 000 textes) : contraste WCAG de chaque nœud de texte contre la composition réelle de ses fonds. Résultat : **un seul vrai défaut**, « Recalculer » (Alertes) dont le gris `#9CA3AF` en dur tombait à **2,15:1 sur le thème clair** (invisible au contrôle de la CI, qui ne mesure que le sombre) ; il lit désormais `var(--t2)`. Les trois autres lignes sont des **faux positifs du banc** : « Tester l'envoi » est un bouton désactivé (exempté, WCAG 1.4.3), et la bulle de Louis a un fond en dégradé que le banc ne compose pas (or sur bleu nuit, ~9:1). Les lots 1 à 4 n'ont introduit aucun défaut : chips « Niveau N/5 », score en grand, filets et titres serif passent tous. Gravité inchangée ; la forme (glyphe) double toujours la couleur sur les nouveaux éléments. Piège de méthode : un fond en `linear-gradient` n'est pas lu par un calcul de `background-color` ; vérifier à l'œil avant de croire un contraste à 1:1. `scripts/test/audit-couleurs-09-12.test.js` (1, vu échouer sur l'ancien bouton).

---

## Indigo encre et effets de chargement — 10/12/2026

YORO : « Ok pour indigo encre » après comparaison de cinq palettes (page https://claude.ai/artifact/1Zqw573B7eaviPg2Va1Au1). Thème sombre seulement : page `#0A0E27`, surface `#0F1538`, carte `#161E4D`, bordure `#2A3573`, or de marque `#E6BA6E` → champagne `#EBD9A8` (écart à la couleur de niveau la plus proche 6,7 → 26,6, mesuré en ΔE CIE76). Les exports, le thème clair, l'accueil et les cinq couleurs de gravité ne bougent pas.

Mesure du validateur dataviz sur les niveaux (sombre) : orange/marron `#F3AB3D`/`#D9A85C` à 4,8 sur 15 visés. Cinq teintes chaudes ordonnées ne se séparent pas par la couleur seule ; le glyphe et le libellé restent le séparateur. Orange `#FB923C` + marron `#D08040` donnerait 9,1 mais rapproche marron et rouge sous deutéranopie : non appliqué, à l'arbitrage de YORO.

Effets (bloc « INDIGO ENCRE ET LUEUR », avant « FENÊTRES ») : lueur de fond lente (écran à souris seulement, démarre à 1,2 s, transform/opacity), reflet champagne unique sur la barre du haut, vague des cartes fantômes teintée, lueur au survol. Aucun JS, rien avant la fin du premier chargement, coupés sous mouvement réduit. `indigo-encre.test.js` (3). Accessibilité du DOM rendu : 0 texte sous AA.

---

## Quota de stockage Firebase Hosting atteint — 06/12/2026

Depuis le 06/12/2026 vers 15 h UTC, le job `firebase` de `gh-pages-deploy.yml`
échoue en HTTP 429 (« exceeded the Hosting storage quota ») : le plan gratuit
garde 10 Go, et Firebase gardait toutes les versions publiées (web/ ≈ 30 Mo,
plusieurs déploiements par jour). Le miroir `sentiqs-235ce.web.app` ne se met
plus à jour ; Pages n'est pas touché. `scripts/borner-versions-hosting.js`
règle `maxVersions` à 10 par l'API Hosting avant chaque déploiement ; Firebase
supprime lui-même les plus anciennes. Un refus ne bloque rien et dit quoi
régler dans la console. `scripts/test/versions-hosting.test.js` (3).

---

## Le rouge exige deux sources capables d'alerter — 11/12/2026

Décision prise par délégation de l'éditeur (« cadrer avec la réalité sans
alarmisme »), à la fusion de la couverture des 54 pays. Mesure de cette PR :
un seul niveau bougeait, le **Niger marron → rouge**, sur un fait recoupé par
Libya Herald (72) et Libya Review (68) — un média noté 68 est « couverture
seulement », il ne peut pas faire monter un niveau seul, il ne doit pas non
plus faire franchir le rouge en second.

`recoupeParSourcesAlerte` (noyau) : un recoupement n'ouvre le rouge que s'il
réunit **deux sources distinctes qui passent `peutAlerter`**.
`getLiveAlertEvents` pose `ouvreRouge` sur chaque signal (ce recoupement, ou
un critique corroboré par un autre candidat, déjà à 70 par construction), et
`borneRougeRecoupe` le lit. La cotation ne change pas : 72 + 68 reste
« Confirmé ». Un signal sans `ouvreRouge` (ancien appelant) garde la règle du
07/09/2026. `scripts/test/rouge-deux-sources.test.js` (5).

Le motif affiché quand le rouge est borné (`motifPlafond`, FR/EN) dit
désormais cette règle : « ni rapporté par deux sources capables d'alerter
(note 70 ou plus), ni un critique corroboré ». L'ancien « vient d'un article
seul, ni recoupé » contredisait la fiche, qui affiche le même fait
« Confirmé » et « Lu par 2 sources ».

**Même mesure, second écart : « combat » au sens d'engagement.** Après la
règle ci-dessus, le job `mesure` ne changeait plus qu'un niveau : Sénégal
jaune → orange sur « Forum économique… : « Notre combat est de faire en sorte
que les femmes enceintes n'accouchent… » » (Dakar Actu, réparé par cette PR).
`SENS_ADMINISTRATIFS` retire le possessif de la première personne
(« notre / mon combat ») et « combat pour la / le / les / l' ». Banc sur les
5 210 faits français des cumuls d'octobre à décembre : **12 descendent, aucun
ne monte**, tous relus (Barreau de Guinée, Chahana Takiou, « Mali Propre Mon
Combat »…). Les « combats » au pluriel, « tombés au combat », « avions de
combat », « poursuivre le combat » gardent leur poids.
`scripts/test/combat-figure.test.js` (2, vus échouer sur l'ancien code).

---

## Partage, traduction et rendu des rapports — 12/12/2026

YORO : « Regarde les options de partage, traduction et le rendu des
rapports, il y a toujours des bugs ». Banc : la vraie page, faits des
dernières 36 h du cumul de décembre, horloge figée, bureau et 390 px, FR et
EN ; messages des canaux capturés, 32 documents générés et lus en texte.

- **25 % des titres sortaient « langue incertaine »** (`detectLangue` →
  `other` : 1 979 titres sur 7 958 d'octobre à décembre, dont 1 702 anglais),
  donc affichés tels quels dans l'autre langue. `langueSure` demande un second
  avis à `langueTitre` (mots-outils FR/EN/PT, un accent vaut un mot, le nom
  « São Tomé » est ignoré) : 1 702 anglais, 149 français, 25 portugais,
  103 incertains (sigles, créole). `detectLangue` n'est pas touché : il sert
  à l'attribution du pays.
- **Partage** : une actu étrangère pas encore traduite partait avec
  « Traduction en cours… » comme corps (WhatsApp, Telegram, e-mail, copie :
  24 fois sur le banc, 0 après) ; `texteCompletActuSync` omet le corps et
  retire un résumé qui recopie le titre (`resumeSansTitre`) ; le menu lance
  la traduction à son ouverture. Sujet de l'e-mail dans la langue
  (« MODÉRÉ » en anglais), légende Telegram avec niveau et pays. Le plan
  gratuit, qui ne signe rien, ne propose plus « Signer en tant que ».
- **Rapports** : le bouche-trou de `parseRSS` (« Resume non disponible pour
  cette actualite. ») est retiré par `sansMentionsDeFlux` ; dans un document,
  un événement d'agenda illisible dans la langue est écarté
  (`getExportAgenda`) au lieu d'imprimer 35 fois « French text — not
  translated ». En français, les actus anglaises non traduites sortent des
  documents (note de fin), comme le veut la règle du 19/11/2026 : elles y
  passaient en anglais faute d'être reconnues.

`scripts/test/partage-traduction-12-12.test.js` (5, vus échouer sur `main`).

## Audit complet du 12/12/2026 : faux critiques et faits étrangers

Banc : les 7 942 faits des cumuls d'octobre à décembre rejoués par la vraie
`classify()` et le vrai `parseRSS`, `main` contre la branche.

- **Plafonds ajoutés** : un verdict (« condamné à 10 ans », « sentenced »,
  `VERDICT_RE`) rejoint `estSuiteJudiciaire` ; une rétrospective (« 30 ans
  après », « en 1994 ») rejoint `estNonEvenement` ; chavirement, renversement
  et électrocution rejoignent `estAccident`. `SENS_ADMINISTRATIFS` retire
  « cyberattaque », « attaque contre la souveraineté », « morts par an »,
  « peine de mort », « massacre des karités » ; « menace de mort » vaut une
  menace, pas un mort. Effet : **115 faits baissent, aucun ne monte**, tous
  relus ; les niveaux des 54 pays au 12/12 ne changent pas.
- **Faits étrangers** : les gentilés au pluriel et au féminin (« Palestiniens »,
  « Israéliens », Cisjordanie, Hamas…) et « Maldives », « Milwaukee » vont à
  INT. **Gaza est une province du Mozambique** : le mot ne vaut l'étranger que
  hors d'une source mozambicaine. **Ne pas ajouter de noms américains** :
  « Florida » est un quartier de Maurice (Baie-du-Tombeau), « Chicago » revenait
  dans un souvenir togolais de 1992. « Nigéria » (accent) n'était pas reconnu :
  des faits nigérians partaient au Niger ou au Bénin. 28 faits changent de pays.
- **Publication du cache** : deux passages sur 30 ont échoué en « fetch
  failed » sur Firestore ; `fetchAvecReessai` rejoue une erreur réseau, un 429
  ou un 5xx (pauses de 2 et 6 s), jamais un 4xx.
- **Restent, vus et non traités** : « frappe fort », « contre-attaque »
  politique, interviews classées critiques ; le fichier
  `scripts/__pycache__/traducteur-local.cpython-313.pyc` est suivi par git et
  change à chaque `npm test` (le restaurer avant de commiter).

`scripts/test/audit-12-12.test.js` (9, 8 vus échouer sur `main`),
`publication-reessai.test.js` (3).

## La veille du moment et l'importance du Flux — 15/12/2026

YORO : « inspire-toi de ces présentations pour améliorer l'application »,
avec cinq captures d'une plateforme tierce de supervision sûreté. On en
reprend l'**ordre de lecture**, jamais un texte, un logo ou une marque.

**Tableau de bord** (`veilleDashboard`, juste après `resumeDashboard`) :
quatre cartes, toutes lues dans ce qui existe déjà.

- *Dernières actus critiques et élevées* : `actusModules`, six au plus,
  heure · pays · importance · titre, un clic ouvre l'actu.
- *Panorama 24 h / 7 j* : lu dans les **cumuls du mois** (`faits-AAAA-MM.json`,
  mois courant et précédent), pas dans `ALL` ni `HISTORIQUE` : ils sont les
  mêmes sur tous les appareils, donc l'écart « vs période précédente » ne
  mesure pas ce que l'appareil a gardé. **Sans couverture complète de la
  période précédente, aucun écart n'est affiché** (`panoramaVeille`,
  `nPrec: null`). Importance (critiques et élevées → Flux filtré) et régions
  de l'UA (`REGIONS_TABLEAU`, un test l'aligne sur `presentation-perimetre.js`),
  un clic sur une région liste ses pays.
- *Évolution des niveaux pays* : `serie.json` telle quelle
  (`evolutionNiveaux`), « Niveau N/5 » avec le glyphe, et la mention qu'une
  baisse peut tenir à une revue du socle.
- *Événements à anticiper* : `agendaComplet()`, 30 jours, six au plus.

**Flux** : « Critique » et « Élevé » quittent la rangée des thèmes ; une
rangée « Importance » (Toutes, Critique, Élevée, Modérée, Stable, `fImp`) se
combine avec le thème, le pays et la recherche. Une ligne (`#fluxRecap`) dit
ce qui filtre (« Pays : Mali ET Importance : Élevée ») avec « Réinitialiser
les filtres ». `filtrerFluxPar('crit'|'high')` pose l'importance ; tout autre
renvoi la remet à « Toutes », pour ne pas laisser un filtre invisible.

Ne bougent pas : le niveau d'alerte, les exports (aucun générateur ne lit ces
fonctions ni `fImp`, un test l'exige), l'indice de confiance (absent du bloc).
Mesuré (Chromium, 415 actus de décembre, horloge figée) : 0 erreur JS, aucun
débordement à 390 px, accessibilité 0/0/0 en sombre et en clair.
`scripts/test/veille-moment.test.js` (9, vus échouer sur l'ancien code).
**Non repris des captures** : la carte avec rayon d'impact (pas de
géolocalisation fiable des faits) et les niveaux par catégorie d'un pays
(ce serait un nouveau calcul de niveau, à mesurer d'abord).

---

## La fiche pays en deux colonnes — 15/12/2026

YORO : « regarde comment améliorer la fiche pays avec la capture » (fiche
pays d'une plateforme de supervision). On en reprend l'ordre de lecture,
jamais un texte ni une marque. `ouvrirVuePays` :

- en-tête : « Niveau d'alerte du pays », badge « ROUGE — Niveau 5/5 » et une
  échelle de cinq points aux couleurs de `NIV` (`echelleNiveauPays`), le
  pays plein ; le score reste dessous. Sur téléphone, l'en-tête passe à la
  ligne et n'est plus collant ;
- bande « Thèmes actifs · dernières 36 h » (`themesActifsPays`) : un NOMBRE
  d'actus par thème et l'importance la plus haute, cliquable vers le Flux
  (`payscat:`). **Ce n'est pas un niveau par catégorie** : ce serait un
  nouveau calcul, à mesurer d'abord ;
- sommaire qui fait défiler sans toucher l'adresse (`allerSectionPays` :
  `#contact`, `#collecteur…` sont des routes) ;
- deux colonnes : analyse à gauche (briefing, chronologie, incidents, zones,
  veille régionale, réseaux sociaux), « Dernières actus du pays » et agenda à
  droite. Chaque section se replie (`<details>`), chaque actu se déplie
  (résumé, survenance, « Ouvrir dans le Flux ») ;
- les actus passent par `actusModules` (la fiche relisait tout `ALL`, actus
  périmées comprises) et l'agenda par `agendaComplet()`, à venir seulement
  (des entrées passées s'affichaient « planifié ») ;
- accents rétablis dans les postures par niveau, traduites en anglais.

Ne bougent pas : le niveau, le score, les exports. Mesuré (Chromium, faits
de décembre, CI et Mali, 1 360 et 390 px) : 0 erreur JS, aucun débordement.
`scripts/test/fiche-pays-deux-colonnes.test.js` (6).

---

## Réseaux sociaux retirés de l'appli — 15/12/2026

YORO : « Supprimer réseaux sociaux comme indisponible, décide ». Le filtre
« Réseaux sociaux » du Flux ne renvoyait jamais rien : Meta ne permet pas de
lire un fil (module Facebook abandonné le 20/10/2026), X exige une clé payante,
et les onze canaux Telegram passaient par `rsshub.app`, instance publique morte.
Suppression pure, sans « bientôt » :

- pastille et filtre du Flux (`setSocialFilter`, `fSocial`), filtres par
  plateforme (`toggleSocialPlatform`, `updateSocialCounts`), balise de carte,
  section de la fiche pays et « Pouls réseaux sociaux » de la Synthèse ;
- **aucun article n'est plus marqué `_isSocial`**, cache ancien compris
  (`rehydrateArticles` le remet à `false`). Les sections « Réseaux sociaux »
  des générateurs (Word, PDF, PowerPoint, aperçu) ne s'affichaient que s'il y
  en avait : elles ne sortent plus, leur code n'est pas touché ;
- les onze entrées `RSSHub/Telegram` quittent le registre : 624 → 613 sources
  (accueil mis à jour), capables d'alerter 155 → 152 (trois canaux
  internationaux, jamais un article). Aucun niveau ne bouge ;
- textes : sous-titre du logo, méthodologie, accueil, guide PDF. Exports
  changés, et c'est voulu : la ligne « N sources (X médias + Y réseaux
  sociaux) » de l'aperçu de Synthèse devient « N sources », et l'export
  « Sources » (PDF, Word) remplace les tuiles Médias / Réseaux sociaux par
  « Capables d'alerter » et « Pays ». Données d'export et agenda identiques.

**Ne pas renommer les sources « … sur X/Twitter » ou « (Facebook) »** du
registre : ce sont des flux RSS ou des requêtes Google News, et leur nom est
la `primary` des articles ; le changer ferait lire une même source comme deux
et fabriquerait un recoupement. Le partage vers Telegram (bulletins, menu de
partage) n'a rien à voir et reste.

**Piège rencontré :** une coupe a retiré l'accolade de fin d'`ouvrirVuePays` ;
`npm test` passait (les tranches ne lisent pas toute la page), seul
`verifier-syntaxe-html.js` l'a vue. Le lancer après toute suppression de bloc.
`scripts/test/sans-reseaux-sociaux.test.js` (5, vus échouer sur `main`).

## Bandes d'outils rétractables, sur tous les modules — 15/12/2026

YORO : « augmentation de la vue des actu, bande horizontale à rendre
rétractable », puis « fait pareil pour tout module ». Un bouton « Filtres et
outils », le même en tête de chaque module (`initBandes`, `BANDES_OUTILS`),
replie d'un coup les bandes de TOUS les modules : recherche, filtres, thèmes,
importance, export et statistiques du Flux ; filtres de Recherche, Synthèse,
Agenda, Rapports ; boutons de vue des Alertes ; en-tête du tableau de bord ;
et, partout, le filtre pays du téléphone, le bandeau « Cliquez sur
Actualiser » et les notes d'aide de pied de module. **Replié par défaut**, le
choix est retenu (`sentinel_bandes`). Rien n'est retiré du DOM : un filtre
replié garde son effet, et le bouton dit combien sont actifs (« 2 actifs »).
Ne se replient jamais : le rappel des filtres du Flux, le Flash info, la barre
de collecte (un test l'exige).

Les bandes sont désignées par sélecteur dans `BANDES_OUTILS`, pas dans le
HTML : le balisage des modules ne change pas. Une seule règle CSS
(`html.bandes-repliees [data-bande]`). Le bloc JS est placé avant
`initMobileCollapsibles` : deux tests évaluent en `vm` la tranche « IMPORTANCE
ET RAPPEL DES FILTRES DU FLUX » jusqu'à l'écouteur de clic, et un appel à
`document` au niveau du module les faisait tomber. Sur téléphone, le bouton
« Exporter » (`.mob-toggle`) se replie avec sa barre.

Mesuré (Chromium, 315 actus de décembre, horloge figée) : première actu du
Flux à **635 → 423 px** sur un téléphone de 844 px, **567 → 415 px** sur
bureau ; déplié, 33 px de plus qu'avant (la barre du bouton). Aucun
débordement, 0 erreur JS, accessibilité 0/0/0. Exports (données d'export,
agenda, aperçu de synthèse) identiques au caractère près.
`scripts/test/bandes-retractables.test.js` (4).

## Seules les actus de sûreté font le niveau — 15/12/2026

YORO : « prendre en compte dans le niveau d'alerte les actus pouvant réellement
impacter la sûreté pays ». Mesure sur le cumul de décembre : 2 407 actus
critiques ou élevées, dont 1 401 seulement classées sécurité. Accidents,
naufrages, procès, commémorations (« Massacre de Thiaroye »), alertes météo,
cyberattaques, grèves annoncées et sens figurés (« pâtissiers en embuscade »)
pouvaient chacun ajouter un point à un pays.

`compteDansNiveau(f)` (`web/js/reperes-surete.js`, lu sur le TITRE ou sa
traduction française) ne retient que l'attaque armée ou terroriste,
l'enlèvement, le coup de force, les troubles à l'ordre public (pas une grève
seule), le braquage et la criminalité violente, les combats et les évasions,
et l'homicide commis par des hommes armés ou dans une violence collective.
Mots portugais et espagnols compris. `actuFaitLeNiveau(a)` l'applique dans
`getLiveAlertEvents` ; module absent : on compte, comme avant. Le reste garde
son importance à l'écran et dans les documents.

Même passe : les cinq places de `MAX_LIVE_EVENTS_PAR_PAYS` vont d'abord aux
faits qui pèsent, puis au plus récent. Triées par date seule, des modérés de
poids nul occupaient les places et effaçaient un critique plus ancien.

Rejeu de la vraie page (main contre la branche, cumul de décembre injecté,
8 instants du 1er au 15/12, 53 pays) : points de collecte comptés 163 → 42 ;
niveaux qui bougent : Maurice orange → jaune (accidents, cyclone, grève),
Liberia orange → jaune (rapports, analyses), Maroc marron → orange (Ceuta,
diplomatie), Nigeria marron → rouge le 10/12 (Plateau, Kogi : enlèvement de
25 élèves). `scripts/test/actus-niveau-surete.test.js` (6, vus échouer sur
main). Limite : règle de mots ; un titre qui ne nomme pas l'incident (« La
tension monte à Uvira ») ne compte pas.

---

## Le thème d'une actu : l'égalité départagée par le corps — 15/12/2026

YORO, capture à l'appui : « L'intelligence stratégique au secours de
l'économie camerounaise » sortait sous le filtre Humanitaire. « Relie chaque
actu à son thème », pour toutes les actus. Cause : dans `categorieActu`, un
mot de titre par thème (« secours », « économie ») et l'**ordre fixe**
(sécurité, politique, humanitaire, divers, économique) tranchait. Sur les
9 436 faits d'octobre à décembre, **1 325 titres étaient à égalité**.

- **Égalité : le corps départage**, sauf si la sécurité en fait partie
  (mesuré : le corps d'un enlèvement d'opposant parle de politique, l'incident
  doit rester en Sécurité). Un drame de migrants reste humanitaire ; l'éducation
  ne gagne jamais une égalité (une grève d'enseignants reste sociale). L'ordre
  fixe ne joue plus qu'en dernier recours.
- **Figures retirées du thème** (`CAT_SECURITE_COMPOSEE`) : « au secours de »,
  « Conseil de sécurité » (politique), « insécurité alimentaire »
  (humanitaire), « sécurité aérienne / maritime » (transport).
- **Lexique du thème seulement** : « urgence » et « déplacement » ne décident
  plus (formes humanitaires gardées : situation d'urgence, plan d'urgence et de
  résilience, personnes déplacées) ; « interpellé » compte, « interpelle le
  président » non ; FDLR, Wazalendo, Shebab, disparition forcée, « brûlé vif »
  en sécurité ; cyclones et intempéries en humanitaire ; « cantines » scolaires
  seulement. `CK_HUM` (qui pèse sur le niveau) n'est pas touché.

Mesure (cumuls, vraie `classify`) : **271 actus changent de thème, aucun
niveau d'actu ni de pays ne bouge** (`compteDansNiveau` identique sur les
9 436). Humanitaire 1 345 → 1 287, Économique 724 → 812. Liste relue :
`/mnt/project-files/themes-15-12/changements-themes.md` (hors dépôt). Les
cumuls sont reclassés par le job ; le Flux se recalcule après déploiement
(`signatureCode`). `scripts/test/theme-actus.test.js` (6, 4 vus échouer sur
`main`, 2 gardes).

## Audit de Louis — 16/12/2026

YORO : « Agent Louis, trop limité ». Banc : la vraie page, horloge figée au
16/12/2026 14 h UTC, les faits des 40 dernières heures du cumul de décembre
dans `ALL` (672), 55 questions réelles. Une ville (Bouaké, Kano, Darfour,
Tigré), un groupe armé (JNIM, Boko Haram, M23), une date écrite (« depuis le
1er décembre », « en novembre »), une région de l'UA (centrale, Est, australe,
UEMOA), « Bonjour », « Quels pays se dégradent ? » et « Le Congo » recevaient
tous le même panorama des 54 pays. « Piraterie golfe de Guinée » ajoutait la
Guinée. Toujours sans modèle de langue.

- `web/js/assistant.js` : villes et régions par pays (`LIEUX`, noms ambigus
  exclus ; les capitales ont quitté `ALIAS_PAYS`), mots-clés de la question
  (`motsClesQuestion`, mots outils retirés), dates écrites
  (`lireDateExplicite`), régions de l'UA, intentions `salut`, `aide`,
  `evolution` (archive `serie.json` via `tendanceNiveaux`), `ambigu` (Congo).
  Une question sur une ville ou un mot-clé remonte à 30 jours si les 36 h sont
  vides, et le dit ; « rien ne mentionne X » est dit, jamais comblé par autre
  chose sans le signaler. La tendance du titre se lit contre le niveau affiché.
- Page (`donneesAssistant`) : le cumul du mois n'est lu que pour une question
  précise (lieu, mot-clé, un ou deux pays) ou une période longue ; chaque fait
  n'est reclassé qu'une fois par session et seulement s'il tombe dans la
  période et contient l'un des mots. Mesuré : 4 à 2 500 ms par question.
- Recherche web : la question part réduite à ses mots porteurs
  (`motsRequete`) ; « Que se passe-t-il à Bouaké depuis hier ? » partait telle
  quelle vers Bing Actualités.

**Non changé, à arbitrer** : les résultats web hors du registre restent
écartés (la liste blanche est une exigence de sûreté) ; ReliefWeb répond 403
tant que l'appname n'est pas approuvé ; quota de 5 recherches web par jour.
Vu au banc : des faits hors sûreté dans le cumul (« Rihanna… » sous le Mali)
relèvent de la classification. Le niveau d'alerte et les exports ne lisent
rien de Louis. `scripts/test/louis-audit.test.js` (6, vus échouer sur
l'ancien code) et un test de `motsRequete` dans `agent-recherche.test.js`.

### Louis, moteur de recherche libre — 16/12/2026 (suite)

YORO : « fait de cet agent un moteur de recherche dans l'appli, ne pas figer les requêtes ». Le bouton « Demander à Louis de chercher sur le web » est proposé pour toute question, même sans pays ni thème reconnu. Une demande sans pays (`libre`) n'est plus bornée à un pays, sport et culture y sont montrés, et les médias **hors du registre** apparaissent à part, « non vérifiés » (`resultat.horsRegistre`, 12 au plus, 2 par domaine, dans la période) : aucune note, aucun recoupement, jamais insérés dans la base ni dans un niveau. Le registre reste la seule porte vers la base. Aucun champ de plus dans Firestore (les règles ne bougent pas). Limites inchangées : réponse au passage du job (30-40 min), 5 recherches par jour et par compte, ReliefWeb 403 tant que l'appname n'est pas approuvé. `agent-recherche.test.js` (+1, vu échouer).

### Louis, recherche « illimitée » — 16/12/2026 (suite)

YORO : « config pour recherche illimitée ». Gratuit, sans secret, sans serveur : le plafond de cinq n'est plus un quota d'usage mais un garde-fou, et l'essentiel du volume ne passe plus par le job.

- **Cache partagé `agent_cache/{SHA-256}`** : la clé est la question canonique (mots sans accent ni casse, pays triés, période, langue ; **aucun identifiant de compte**), calculée pareil par la page et le job (`cleCache`). La page lit ce document (`lireCache`, un `get`, règle `profilActif() && accesEnCours()`, jamais de liste ni d'écriture) AVANT de déposer une demande : une question posée depuis moins de 90 min (`CACHE_TTL_MS`) par n'importe quel compte reçoit sa réponse tout de suite, sans demande, sans quota, sans passage du job. Le résultat est relu par `resultatValide` comme tout ce qui vient du web ; il porte l'heure du résultat.
- **Le job** (`scripts/agent-recherche.js`) reprend le cache pour les demandes identiques déposées avant que le cache existe (même passage compris) et n'appelle les moteurs qu'une fois par question. **Un résultat où aucun moteur n'a répondu n'est jamais gardé.** Recherches neuves par passage : 10 → 40, par compte 3 → 10 (budget de 9 min, ~10 s par recherche à cause du délai par domaine).
- **Garde-fou** : 100 recherches neuves par jour et par compte, 500 pour l'administrateur (règles, `d.n < …`). La page garde le numéro libre du jour (`sentiqs_agent_n`) pour ne pas sonder cent numéros pris.
- **Lectures Firestore du job** : le compteur lisait 300 demandes + 2 000 réponses toutes les 30 min (~110 000 lectures/jour pour 50 000 de quota Spark). Les demandes sont purgées au-delà d'hier (les règles n'acceptent que le jour courant, un numéro ne peut pas être rejoué), les réponses à 3 jours, le cache à 24 h.
- **Reste limité, et pourquoi** : une question NEUVE attend toujours le passage du job (30-40 min, cadence étranglée de GitHub Actions) ; Bing Actualités et ReliefWeb seulement (robots.txt) ; ReliefWeb 403 tant que l'appname `sentiqs-veille` n'est pas approuvé ; au plus ~40 recherches neuves par passage pour tout le projet ; quota gratuit Firestore (20 000 écritures/jour, ~4 par recherche neuve, ~2 par reprise du cache). Lever ces limites demande un serveur ou une API payante : décision de YORO.
- Tests : `scripts/test/agent-recherche.test.js` (+3, vus échouer sur l'ancien code) et 6 cas de plus dans `verifier-regles-firestore.js` (non exécutés d'ici : pas d'émulateur dans le bac à sable, la CI les joue).

---

## Le doublon `chargerHistorique` neutralisé — 16/12/2026

Deux fonctions portaient ce nom dans la page : la lecture IndexedDB de
`HISTORIQUE` et celle de l'archive `serie.json`. La seconde masquait la
première, qui n'a donc jamais été appelée. La première est renommée
`chargerHistoriqueLocal` et reste inactive : **aucun changement de
comportement**, exprès. La rappeler ferait diverger l'écran de l'archive du
job d'au plus 0,5 point (le job n'a pas d'IndexedDB). À mesurer avant tout
branchement. `scripts/test/historique-doublon.test.js` (2, vus échouer).

---

## « Frappe fort » et « contre-attaque » figurés — 16/12/2026

YORO : « corrige » les faux critiques restés de l'audit du 12/12. Mesure
(`banc-tri.js` sur les 10 000 faits des cumuls d'octobre à décembre, avant /
après) : 21 faits baissent, **aucun ne monte**, tous relus. 14 étaient
critiques sur ce seul mot : basket et football (« Mangasport frappe fort »),
« la justice frappe fort », « Sonelgaz frappe fort », « l'incivisme frappe
fort » (zoo de Tunis), six « contre-attaque » de responsables politiques
sénégalais. `FRAPPE_FORT` et `CONTRE_ATTAQUE_FIGUREE` retirent l'expression,
jamais le fait : « la police frappe fort et démantèle un réseau » reste
modéré par « démantèle ». Le passé composé (« a frappé fort ») n'est pas
retiré : il ne pesait que par le corps, à un mot isolé (modéré), et tombe de
lui-même quand l'expression du titre disparaît. Garde : un sujet armé (armée, FAMa, soldats, terroristes, drone…) dans le
texte garde le sens propre, comme l'exigeait `classification.test.js`
(« L'armée malienne frappe fort contre les groupes armés » reste critique).
`scripts/test/frappe-fort.test.js` (2, le premier vu échouer sur main).

## Règle presse — 18/12/2026

YORO : « Conforme la collecte au cadre juridique pour éviter toutes plaintes
d'organe de presse. » Source unique : `web/js/regle-presse.js` (page et job).

- **Ce qu'on reprend d'un article** : titre, média, date, lien, et au plus
  **200 caractères** du chapô que le média publie dans son propre flux
  (`extraitPresse`). Partout : écran (`EXTRAIT_MAX_CARACTERES`,
  `RESUME_RAPPORT_MAX`), cache partagé, cumuls `faits-*.json`, Présentation 1,
  rapports, Veille active. Base : droit voisin des éditeurs de presse
  (directive 2019/790 art. 15, CPI L.211-3-1 et L.218-2), courte citation.
- **Jamais** : lire la page d'un article (`LECTURE_PAGE_ARTICLE = false`, côté
  job `lireDebuts` et côté page `resolveOGP` coupés), copier une photo d'un
  média dans un document (`imagesDocumentsActives()` renvoie toujours false,
  `photosGrsci.illustrer` coupé, `img` retiré du cumul par `faitConforme`).
- L'écran garde l'image que le média publie **dans son flux**, chargée depuis
  son adresse, avec crédit et lien.
- **robots.txt** suivi en entier (RFC 9309, `fetch-respectueux.js`) :
  « Disallow: / » compte, groupe SentiqSBot prioritaire sur « * ».
- **Agent de recherche** : Bing News (usage non commercial) remplacé par
  **GDELT** (données ouvertes, usage commercial permis avec citation).
- **Retrait d'un média** : sous trois jours ouvrés, par
  `node scripts/regle-presse.js --retirer DOMAINE` (retire ses faits des
  cumuls et liste ses lignes SRCS). `node scripts/regle-presse.js` seul remet
  les cumuls à la règle. Mentions légales : « Éditeurs de presse » et
  « Signalement » ; CGU section 5.
- Rapport d'octobre (Word, PDF, PowerPoint avec photos) retiré du dépôt,
  `index.json` vide. Le rapport de novembre reste dans la release GitHub
  `rapport-2026-11` tant que YORO n'a pas dit oui à sa suppression.
- Tests : `scripts/test/regle-presse.test.js`.

## Présentation 1 d'un mois clos, à la demande — 18/12/2026

- La relance de fin de passage s'abstient si un passage attend déjà
  (sinon la concurrence annulait chaque lancement manuel).
- Un passage lancé à la main part du commit du moment de la demande, pas de
  celui de son départ. Lancer `rapport_mensuel` juste APRÈS que le job
  « collecte » du passage en cours a poussé son archive, sinon le push bute
  sur faits-2026-12.json (échec du 18/12 à 17 h 23). Correctif possible, non
  mis en ligne : `ref: ${{ github.ref_name }}` sur actions/checkout.
- Novembre 2026 refait conforme le 18/12 (0 photo de média, 153 citations de
  200 caractères au plus), commité dans web/rapports/mensuel. L'ancienne
  release `rapport-2026-11` (photos) reste à supprimer par YORO.

---

## Design fluide — 19/12/2026

YORO : « Révise le design pour améliorer la fluidité et une meilleure note
marketing », puis « Affiche l'animation avant la page de connexion ». Aucun
chiffre, niveau, export ni fonction ne change.

- **L'animation part avant la page de connexion.** Elle attendait
  `checkAuth()`, donc tout le chargement de la page et du kit de connexion :
  la carte de connexion s'affichait d'abord. Un petit script juste après
  `#introVideoOverlay` la lance dès que son cadre existe, en plein écran
  (mêmes règles de `js/intro.js` : une fois par onglet, « Passer »…). Jamais
  avec une ancre dans l'adresse (`#collecteur-<JETON>`, retour de lien,
  `#contact`) ni dans la version hors ligne. Un test l'exige.
- **Rien de lourd avant la connexion.** Le panorama du tableau de bord lit
  les cumuls du mois après `apresConnexion()`, et seulement le mois courant
  quand les 14 jours qu'il compare y tiennent (`moisVeille`, chiffres
  identiques prouvés par un test) ; les composeurs de la vue Rapports
  (Présentation 1, note de risques) ne se montent qu'à son ouverture
  (`updateDLCounts` les montait à 500 ms, cumul de 1,1 Mo et aperçu calculé
  pour un visiteur). Banc (Chromium, visiteur sur l'écran de connexion) :
  **4 870 Ko → 888 Ko**, 0 erreur ; temps des vues inchangés.
- **Ordre des modules** : Tableau de bord, Alertes, Flux, Synthèse, Agenda,
  Rapports, Géopolitique, Recherche (le tableau de bord était dernier).
- **Écran de connexion** : logo à l'or de la marque (comme l'icône de
  l'appli), promesse « Plateforme d'aide à la décision pour responsables
  sûreté », trois atouts au premier passage au lieu de deux tirets (aucun
  chiffre inventé), bouton Google plein. FR/EN dans `I18N`.
- Accents rétablis (Alertes : « Recalculé », « vérifiés », « Vérifié ») ;
  nom accentué du pays dans les en-têtes du Flux (`PAYS_INFO`, pas `CYS`,
  que lisent les exports) ; sur téléphone, la bulle de Louis ne cache plus la
  fin de la page.
- Outils (retirés à la mise en ligne) : `scripts/banc-design.js` et `.github/workflows/banc-design.yml`
  (avant/après depuis GitHub, captures poussées sur une branche à part),
  aperçu Firebase sur le canal `design`.

`scripts/test/design-fluide.test.js` (7, vus échouer sur l'ancien code).

---

## Les huit modules, puis un rendu sobre — 19/12/2026

Suite de « Design fluide ». Deux demandes de YORO : « les input design sur
tous les modules », puis « moins générique IA et plus professionnel ».
Écran seulement : niveaux, chiffres, couleurs de gravité et exports
inchangés.

**Modules** : `glypheCouleur(n, col)` colore le glyphe de niveau du résumé
du tableau de bord (il était blanc) ; une carte du Flux sans score n'affiche
plus « undefined% » ; titre des Alertes « Niveaux d'alerte — 54 pays » ;
accents de l'Agenda et de la Synthèse ; pastille d'importance non étirée sur
téléphone (`.vm-imp`) ; champ de recherche « Pays, événement, thème,
source… », avec `aria-label`.

**Sobriété** (bloc « INDIGO ENCRE ET LUEUR », thème sombre) : plus de halos
radiaux ni de halo qui dérive sur le fond, plus de reflet animé sur la barre
du haut, plus de lueur au survol, plus de dégradés sur la barre, le rail,
l'onglet actif et les cartes du Flux ; angles 10-14 px → 6 px
(`--r-md`, `--card-radius`, cartes du Flux et « À la une ») ; bulle Veille
active en aplat, sans anneau ni halo ; badge d'analyse « Analyse
automatique » au lieu de « 🤖 Analyse IA » ; étiquettes décoratives des
coins de la connexion masquées (`.ops-label`) ; fond de connexion en aplat.
**Au survol, seuls les filets haut, droit et bas s'éclaircissent** : la
bordure gauche d'une carte porte la gravité, un test interdit de la
recolorer.

Mesuré par le banc (Chromium depuis GitHub, outillage retiré à la mise en
ligne) : arrondi d'une carte du Flux 14 → 6 px, « À la une » 12 → 6 px, fond
du body dégradé → aucun, 0 erreur JS, débordements identiques avant/après.

**Restent, signalés à YORO** : le petit losange en bas à droite de
l'animation d'ouverture est la marque visible du générateur d'IA ; ne pas
l'effacer soi-même, refaire un export propre ou changer de clip. Le bandeau
« FLASH INFO » : YORO a gardé le rouge ; le défilement est deux fois plus
lent (28 px/s) et s'arrête au survol, au focus clavier et au doigt
(`initFlashInfoArret`, reprise 3 s après).

`scripts/test/sobriete-pro.test.js` (4, dont 3 vus échouer sur l'ancien code).

---

## Des documents sobres, au titre du document — 19/12/2026

YORO : « Et les rendus, rapports et notes, tu les as améliorés ? », puis
« Occupe-toi de ça maintenant » et « Mettre en ligne ». Sa demande lève,
pour ce chantier, la règle « ne pas toucher la mise en page des rapports ».
Aucun chiffre, niveau, cotation ni texte d'analyse ne change ; l'indice de
confiance reste hors des documents.

- **Couverture** (PDF `_pdfBuilder.bulletinHeader`, Word, PowerPoint, note,
  aperçus) : le titre du document en grand (`b.titreDocument`, sinon le
  libellé du rapport), l'émetteur en petite ligne or au-dessus, le
  périmètre dessous. Plus de nom de marque en serif ni de panneau à anneaux.
- **Pied et en-tête** : filet fin et texte gris (plus de ruban plein ni de
  logo radar dessiné) ; dans les PDF, en-tête courant à partir de la page 2
  (`b.titreCourant` + mention de diffusion).
- **Titres** : chiffre romain bronze `9D732E` et un seul filet (plus de
  pastille noire ni de double soulignement) ; rubriques à l'encre, leur
  couleur dans un carré de repère ou un filet fin ; casse de phrase
  (traductions anglaises ajoutées dans `RAPPORT_EN_FIXE` / motifs).
- **Couleurs** : chiffres clés à l'encre ; gravité, niveau du pays,
  probabilité et impact en toutes lettres à leur couleur, sans pastille.
- **Polices** : Arial partout (Word remplaçait IBM Plex / Source Serif au
  hasard), plus de chasse fixe ; les aperçus ne chargent plus de polices
  Google. Plus de drapeaux emoji (Word sous Windows les écrit en lettres).
- **Jargon** : plus de « filtre anti-hallucination » dans un document.
- **Défaut corrigé** : le PDF Alertes dessinait « Ce que nous ne savons
  pas » avant la couverture (page 1 isolée) ; il suit le guide de lecture.

Non touchés : Présentation 1 (modèle de YORO), bulletins pays (job).
Méthode : banc Chromium dans GitHub Actions (avant = main, après =
branche), documents convertis par LibreOffice et lus en images ; mots
identiques avant/après hors libellés et en-têtes. Bruit connu du banc : le
nombre d'actus « non incluses » (non traduites) varie d'une unité d'un
passage à l'autre, même sur main. Outillage retiré à la mise en ligne.
Tests : `rendu-documents-pro.test.js` (6, vus échouer sur main).


## Une seule police, une seule échelle de tailles — 19/12/2026
Demande de YORO : « Regarde la taille et le type de police d'écriture sur les
modules et les rapports, notes, harmonisé ». L'écran utilise maintenant la
même police que les documents : `--font-body` = Arial (pile système), et
`--font-mono` / `--font-serif` pointent dessus. Google Fonts retiré (plus de
chargement réseau). Les tailles d'écran passent par l'échelle `--fs-micro`
… `--fs-xl` (10, 11, 12, 13, 15, 19, 26 px) ; exception gardée :
`.kpi-tile .kpi-v` à 22 px. Les canvas de partage d'images utilisent Arial.
Mesure sur 8 modules, mobile et bureau : 3 polices → 1, 20 tailles → 10,
débordements inchangés. Non touchés : Présentation 1, bulletins pays,
pages pays publiques, page d'accueil. Ne pas réintroduire de police web ni
de taille en px hors échelle sans demande explicite.

---

## L'animation d'ouverture : une fois par jour et par appareil — 19/12/2026

YORO : « raccourci charge sur téléphone ». Le raccourci de l'écran d'accueil
ouvre un onglet neuf à chaque lancement : la règle « une fois par onglet »
(`sessionStorage`) rejouait les 7 s d'animation avant chaque consultation.
`web/js/intro.js` retient aussi le jour local dans `localStorage`
(`sentinel_intro_jour`, motif de saut `deja-vue-aujourdhui`) ; stockage de
l'appareil refusé : seule la règle par onglet s'applique. Banc (Chromium,
390 px, CPU ×4, 150 ms / 1,6 Mbit/s, réseau extérieur coupé, trois passages) :
1re ouverture 13,7 s inchangée, ouvertures suivantes du jour **13,6 → 5,2 s**
jusqu'au champ de connexion, 1,34 → 0,86 Mo. Les ~5 s restantes sont la page
elle-même (2,3 Mo, 666 Ko gzip) : la découper est un chantier à part.
Test dans `scripts/test/intro.test.js`, vu échouer sur l'ancien code.

## Fenêtres d'alerte et écran de verrouillage — 19/12/2026

YORO : « Révise et donne une vue pro des pop-up d'alerte info ou de flash
info », puis « Les pop-up doivent laisser un aperçu sur l'écran de
verrouillage également ».

- `web/js/alertes-popup.js` (pur, testé) : `trier` (FLASH = critique qui
  compte dans le niveau, ALERTE = élevé qui compte, INFOS = le reste),
  `planifier` (première annonce de la session = une carte de synthèse ;
  ensuite 3 cartes au plus, le reste en synthèse, les infos en une carte),
  `carteHtml` (type, pays, heure, titre 2 lignes, source et cotation ; aucune
  image ni drapeau ; texte échappé).
- Page : `annoncerAlertes(ALL)` après la collecte de l'appareil ET après le
  cache partagé (avant, les popups ne partaient que de la collecte de
  l'appareil, une carte par actu et par source, toutes gravités).
  Ids annoncés gardés dans `sentinel_alertes_vues_v1`. Carte en pause au
  survol ou au toucher ; × = file vidée et 30 min de silence (règle conservée).
- Notifications système : `web/sw-notifications.js`, service worker SANS
  gestionnaire fetch (aucun cache). `notifierSysteme()` passe par
  `registration.showNotification` (seule voie sur Android, donc l'écran de
  verrouillage), repli `new Notification` sur ordinateur. FLASH et ALERTE
  seulement (actuFaitLeNiveau), « FLASH · Pays » + titre + source et
  cotation ; plusieurs = une notification groupée par type. Un toucher
  ramène l'appli et ouvre l'actu (`?actu=ID` si elle était fermée).
- Autorisation : sur téléphone elle exige un toucher → carte « Activer »
  proposée 20 s après l'ouverture, revient 7 jours après « Plus tard ».
- Limite : appli ou onglet fermés, rien n'arrive. Il faudrait un envoi
  « push » depuis le serveur (clé VAPID ou Firebase Cloud Messaging), pas
  fait.
- Tests : `scripts/test/alertes-popup.test.js`. Headless Chromium refuse
  les notifications : le rendu système se vérifie sur un vrai téléphone.

---

## Fermer une alerte d'un glissement — 19/12/2026

YORO : « Ferme les alertes en glissant vers la gauche ou vers le haut. »
`initGlisserAlertes` (après `dismissToastManual`) écoute le conteneur
`#toastContainer` : toute carte `.alerte-pop` (FLASH, ALERTE, carte groupée,
offre de notifications, confirmations brèves) suit le doigt et se ferme
vers la gauche (60 à 80 px) ou vers le haut (40 px), décidé par
`sensGlissementAlerte`. Un glissement court, vers la droite ou vers le bas
la remet en place ; le clic qui suit un glissement est arrêté en capture,
donc l'alerte ne s'ouvre pas. Glisser ne ferme que cette carte
(`dismissToast`), jamais la pause de 30 min de la croix ; l'offre de
notifications glissée vaut « Plus tard ». `.alerte-pop` porte
`touch-action:none`. Banc tactile (CDP, 390 px) : gauche et haut ferment,
les trois autres gestes non, toucher ouvre toujours, 0 erreur.
`scripts/test/glisser-alertes.test.js` (2, vus échouer sur l'ancien code).

---

## Profils, réglages d'alerte et impact sûreté — 19/12/2026

YORO : « Fait la distinction entre les utilisateurs (sûreté, financier...)
selon le choix d'abonnement à l'ouverture », « une vue "autres"
généraliste », puis « Met en œuvre les recommandations de l'audit » et
« un agent sûreté qui vérifie si une actu (finance) a un impact sur la
sûreté pays ». Aucun de ces ajouts ne touche aux faits, aux niveaux ni aux
cotations : ils décident de ce qui s'ouvre en fenêtre et de ce que le Flux
d'un compte affiche.

- **Profil du compte** (`PROFILS_COMPTE` : surete, finance, autres ;
  `profiles.data.profilUsage`) : demandé à l'ouverture (`proposerProfilUsage`,
  init + 2,5 s), règle la vue du Flux (`vueFluxDuProfil`) et les fenêtres
  (`alerteOuvrePourProfil` : FLASH pour tous ; ALERTE pour Finance seulement
  si `correspondProfil(a,'finance')`). Modifiable dans Mon abonnement.
- **Audit des avis** (`replica/reviews.csv` 119 avis, `replica/fixes.md`) :
  pays d'alerte (`paysAlerte`, `paysAlerteOk` : hors de mes pays, FLASH
  compris, la carte va dans INFOS), « Pas pertinent » et « Masquer la
  source » (`faitsMasques`, `sourcesMasquees`, `estMasquePourCompte`, Flux
  du compte seulement ; source seulement si `sourcesVisibles()`), suite
  d'un fait (`suitesCotation`, carte MISE À JOUR, mémoire
  `sentiq_cotations_vues` sur l'appareil), offres lisibles dans Mon
  abonnement (« Professionnel Sûreté » → « Professionnel », prix
  inchangés), résumé des ALERTES à 8 h et 18 h (`rythmeAlertes`, défaut
  résumé pour Finance et Autres, `creneauResume`), fraîcheur
  `#majDonneesFlux`.
- **Impact sûreté** (`impactSurete`, noyau) : relit le TITRE des actus
  économiques et politiques par règles (coût nul, motif écrit sur la carte),
  avec exclusions (fin de grève, démenti, texte de loi, étranger, sport,
  histoire, sens figuré, sens marchand). `correspondProfil(a,'surete')`
  l'inclut. Mesure du 19/12 : décembre 88 relevées sur 1 705, 77 pertinentes
  à la relecture ; les erreurs restantes viennent surtout du pays attribué
  par la collecte.
- Réglages de compte = champs non commerciaux de `profiles.data` (les
  règles Firestore les laissent écrire), copie par adresse en localStorage.
- Tests : `profils-compte`, `recommandations-audit`, `impact-surete`.

---

## Sources libres de droits : point du 19/12/2026

YORO : « Reprends le chantier » (Google News et ACLED). Constat : le registre
servi (`SRCS`, 376 sources) n'a plus aucune requête Google News ni source
ACLED depuis la mise en ligne du 18/12 à 09 h 06 (commit 6b3430e, fusionné
par 3085f76). Les 319 requêtes vues dans `webapp/src/lib/collecte/sources.ts`
étaient une copie ancienne que rien n'importe (l'appli React lit la collecte
partagée). Ce qui a été fait ce jour :

- `webapp/src/lib/collecte/sources.ts` : entrées Google News et ACLED retirées
  (175 restent), en-tête qui dit que le fichier n'est pas importé.
- Méthodologie des Alertes : « ACLED » retiré de la liste des sources (FR/EN).
- Géopolitique : le lien vers ACLED reste (un lien n'est pas une reprise),
  description exacte : données sous licence, non reprises.
- Socle `ALERTE_EVENTS` : quatre faits cités « ACLED » re-sourcés sur des
  sources publiques relues (AP du 14/03/2026, ACI Afrique du 14/05/2026,
  EUMAM Mozambique / Conseil de l'UE, HRW et ambassade des États-Unis à
  Lusaka) ; le décompte « 11 événements, 8 morts » (Cabo Delgado, juin 2026),
  qui est une donnée ACLED, est retiré. Plancher MZ 13 → 10 : reste marron ;
  RW 8 et ZM 6 inchangés. Aucun niveau ne change.
- Mentions légales : crédit et lien vers la page d'accueil d'allAfrica.com,
  exigés par ses conditions d'utilisation des flux
  (fr.allafrica.com/misc/tools/rss.html, lu le 19/12/2026 : titres affichables
  sur un site avec crédit et lien, aucune exclusion commerciale écrite) ;
  phrase « ni Google Actualités ni données ACLED ». Traduction dans
  `dico-site-en.js`.

**Tranché le 20/12/2026 par YORO (« CGU et nom du média ») : nom et lien visibles pour tous, mis en ligne avec les CGU.** Point d'origine : `sourcesVisibles()` masquait par défaut
nom et lien du média chez tout compte non admin (écran et documents). Le
client lit alors titre et extrait sans attribution, ce qui affaiblit la
courte citation et contredit le crédit qu'AllAfrica demande. Le changer
modifie le contenu des rapports : pas sans son accord.

### Revue juridique, corrections du 19/12/2026 (soir)

YORO : « Vérifier si y a blocage juridique encore à part ces sources », puis
« Prépare-les ». Restent à sa charge : immatriculation (RCCM, adresse),
déclaration ARTCI (loi 2013-450), suppression de la release
`rapport-2026-11`, marque à l'OAPI, nom du média caché aux non-admins
(`sourcesVisibles()`, à trancher : change les rapports).

- **Hébergement** : les règles de GitHub Pages interdisent un service vendu
  (docs.github.com, « GitHub Pages limits »). `SentiqS_Web.html` et
  `abonnement.html` chargent `js/domaine-canonique.js` en premier script :
  ytl1-ops.github.io renvoie vers sentiqs-235ce.web.app. Les réglages locaux
  suivent par `window.name` (clés `sentinel_`/`sentiq_` hors session et
  caches, reprises seulement si le referrer est ytl1-ops.github.io, sans
  écraser). Pages reste déployé : renvoi et fichiers publics (.ics).
- **Photos des médias** : `sentinel_aff_images` vaut `non` par défaut.
- **Traduction** : page = traducteur du navigateur seul (MyMemory, Lingva et
  Google « gtx » retirés, CSP aussi) ; jobs = Argos local, services en ligne
  coupés sauf `TRADUCTION_EN_LIGNE=1` (essais). Une ligne non traduite reste
  masquée (règle d'une seule langue).
- **Relais web gratuits** (rss2json, allorigins, codetabs, cors.sh…) :
  `relaisPublicsPermis()` = navigateur piloté (`navigator.webdriver`). Chez un
  client, `doCollect()` lit la collecte partagée
  (`actualiserDepuisCollectePartagee`) et `detectProxy()` ne teste rien. Le job
  ne change pas (il intercepte ces adresses, `interception-proxy-directe.js`).
  La CSP garde ces domaines pour lui.
- **Validations** : `validations/{cle}` lu par l'administrateur seul (champ
  `par` = adresse) ; les clients lisent `agent/validations.json`.
- **Politique de confidentialité** : GitHub (renvoi, collecte), polices et
  bibliothèques tierces, traduction locale, pas de relais.

Tests : `referencement`, `images-medias-defaut`, `disjoncteur`,
`une-langue`, `traduction-hors-ligne-defaut`, `relais-publics`,
`validations-adresse`. Aperçu : canal Firebase `juridique`.

### Présentation 1 : plus de « source unique », option sans source — 19/12/2026

YORO : « Rapport, ne plus insérer fait rapporté par une seule source. Présente
l'actu clairement et fait une analyse sans préciser la source (option). »
- `analyserFait` n'écrit plus « Fait rapporté par une seule source, à
  confirmer » ; `rediger` n'écrit plus « Une seule source à ce stade ». Un fait
  recoupé le reste dit. La cotation, sur la ligne du fait, porte le reste.
- Option « Ne pas nommer les sources » du composeur (`donnees.sansSource`,
  `redaction.reglerRendu`, posée au début de `construire` et
  `construireWord`, et par la page avant la version PDF) : ni nom de média,
  ni extrait cité (une citation doit nommer sa source), ni lien, ni sigle
  d'agence en tête de titre (`sansMarqueMedia`) ; la fiche présente le fait
  (date, lieu, rubrique) puis l'analyse ; ligne « Publié : date · Cotation » ;
  note de rédaction propre. Par défaut, rien ne change.
- Analyse sans espace de tête quand la lecture est vide ; « Lieu : , » évité.
Tests : `grsci-analyse`, `grsci-marquants` (option). Exemple :
/mnt/project-files/sentiqs/rapport-sans-source/.

---

## Alerte touchée : l'actu, sans repasser par la connexion — 19/12/2026

YORO : « Configure de telle sorte que les actu en pop-up renvoient
directement sur l'actu dont elles traitent sans renvoyer à chaque fois à la
page de connexion. Même les pop-up sur écran de verrouillage. Mémorise mon
mail de connexion selon les usages de sécurité. »

- **Cause** : la reconnexion était obligatoire chaque jour
  (`_sessionLocaleDuJour`). La première ouverture du jour, par une fenêtre
  d'alerte ou une notification d'écran verrouillé, tombait sur la connexion.
- **Règle de session** (`_sessionLocaleValide`) : gardée tant qu'on s'en sert,
  fermée après **30 jours sans ouverture** sur l'appareil (trace `loginAt`,
  réécrite à chaque ouverture) ou **90 jours après la dernière vraie
  connexion** (`last_sign_in_at` du serveur d'identité, que le
  rafraîchissement du jeton ne change pas). Statut du compte et fin d'essai
  restent revérifiés à chaque ouverture (`_ouvrirSessionDepuisCompte`).
- **Ouverture par une alerte** (`?actu=` / `?vue=`, `_ouvertureDepuisAlerte`) :
  ni animation d'ouverture (lanceur précoce, session rouverte, écran de
  connexion), ni détour ; actu introuvable au bout de 30 s → Flux et un mot (délai lancé dès
  l'ouverture de session, `finaliserConnexion`).
  Sans session valide, `?actu=` reste dans l'adresse et l'actu s'ouvre une
  fois connecté (sauf retour de lien e-mail, qui nettoie l'adresse).
- **Adresse retenue** (`sentiq_adresse_connexion`) : l'adresse seule, jamais
  un mot de passe ni un jeton. Pré-remplie, gardée à « Se déconnecter »,
  effacée par « Utiliser une autre adresse » (`#loginOublierAdresse`) ou la
  suppression du compte. Champ en `autocomplete="username email"` pour les
  gestionnaires de mots de passe.
- **Renvoi github.io → web.app** : la session Firebase et l'autorisation des
  notifications valent par adresse. `sentinel_notif_offre_ts` ne suit plus le
  renvoi (`cleTransferable`) : « Activer » touché sur l'ancienne adresse
  cachait sept jours l'offre sur la nouvelle, où rien n'était autorisé.
- Non changé : une notification groupée (plusieurs actus) ouvre la vue
  Alertes ; la carte de synthèse de l'appli aussi.

`scripts/test/alerte-directe.test.js` (8, vus échouer sur l'ancien code).


---

## Priorités de l'audit face aux grands outils — 20/12/2026

YORO : « Appliquées recommandations Audit possible dans l'immédiat » (audit du
19/12/2026 face à Dataminr, Crisis24, Everbridge…, Claude Doc « Audit SentiqS
face aux grands outils de veille sûreté »). Faites ici :

- **Alertes appli fermée** : la page inscrit l'appareil quand les
  notifications sont autorisées (`activerAlertesPush`, `alertes_push/{uid}`,
  jetons Firebase Cloud Messaging, 5 appareils au plus, renouvelé chaque jour,
  retiré à la déconnexion et à la suppression du compte). Le job de collecte
  lit `alertesPourPush()` dans la page après chaque passage et pousse
  (`scripts/lib/alertes-push.js`, API FCM v1, compte de service existant,
  portée `firebase.messaging`). Mêmes réglages que les fenêtres
  (`noyau.alertesPushPourCompte`) ; accès = règle `accesEnCours`
  (`noyau.accesAlertesPush`). Un fait ne part qu'une fois
  (`alertes_push_etat/_envoyes`), jamais s'il a plus de 6 h, rien au premier
  passage. Le service worker (`web/sw-notifications.js`, écouteur `push`)
  affiche, même tag que la page, rien si SentiqS est à l'écran. Clé VAPID par
  défaut du SDK (aucune clé à créer) ; `messagingSenderId` ajouté à la
  configuration publique ; module `firebase-messaging-compat.js` sous SRI,
  chargé seulement pour un appareil qui a autorisé les notifications.
- **Mes sites** (`sitesAlerte`, `alertesSitesSeulement` dans le profil) :
  badge « Près de : X » (Flux, carte d'alerte) ; option « seulement près de mes
  sites » pour les ALERTE (fenêtres, notifications de la page, push) ; les
  FLASH arrivent toujours. Noyau : `sitesDuCompte`, `siteConcerne`,
  `alerteOuvrePourSites`.
- **Délai publication → SentiqS** : le job note `vu` (première vue) dans
  chaque actu du cache partagé (`scripts/lib/premiere-vue.js`) ; la page
  affiche la médiane sur 24 h en tête du Flux (`noyau.delaiCollecte`, null
  sous 10 actus).

Tests : `alertes-push.test.js` ; règles : `verifier-regles-firestore.js`
(alertes_push). Ce qui reste au propriétaire : sources sous licence (autre
chantier), Play Store, clients pilotes, relève plus rapide hors de GitHub
(compte d'un service planifié).

## CGU : annuaire de liens et retrait à la demande — 20/12/2026

Demande de YORO (conseil d'une autre IA collé dans le fil) : décrire SentiqS
comme un annuaire de liens et prévoir un retrait rapide. CGU en vigueur au
20/12/2026 : article 5 complété (annuaire de liens, informations gardées
telles que le flux les donne, robots.txt), nouvel article 6 « Retrait à la
demande d'un éditeur » (formulaire `#contact=retrait_source`, preuve qu'il
parle au nom du média, trois jours ouvrés, confirmation par e-mail,
corrections, retour possible), articles suivants renumérotés 7 à 12.
Mentions légales : phrase « annuaire de liens » et renvoi à l'article 6.
Traductions dans `dico-site-en.js`. Test : `cgu-retrait.test.js`.

AllAfrica **n'est pas retiré** : mesure du registre (seuil 70) — sans lui,
AO ER GQ GW KM SC ST n'ont plus aucune source capable d'alerter et 33 autres
pays n'en gardent qu'une. Les flux natifs de ces sept pays sont en portugais
ou en espagnol (que `classify()` ne lit pas) ou sans flux vivant (voir
« Source unique : de 21 à 6 pays », 19/11/2026). AllAfrica publie lui-même
ses flux sous conditions écrites (titres avec crédit et lien). Décision
laissée à YORO.
### Nom et lien du média visibles pour tous — 19/12/2026

YORO : « Nom de média, décide à ma place ». `sourcesVisibles()` rend `true`
pour tout compte : une courte citation doit nommer sa source, AllAfrica exige
crédit et lien, et les mentions légales le promettent. Le droit `f_sources`
quitte le tableau des droits ; le bloc « Masquage des sources » l'explique.
Effet voulu sur les rapports : nom du média et lien y figurent pour les
clients (ils n'y figuraient que pour l'administrateur). Test :
`sources-visibles.test.js`.

---

## Passe « skills de design » — 21/12/2026

YORO : « applique les [skills de design], pas satisfait du design ». Lues
comme référence (rien d'installé) : anti-ui-slop (playbook « produit et
tableau de bord »), Hallmark (son plancher, branche « écran d'appli ») et
web-design-guidelines (Vercel). canvas-design sert aux affiches, pas à
l'écran. Écran seulement : niveaux, couleurs de gravité, chiffres, exports et
fonctions inchangés.

Bloc CSS « PASSE « SKILLS DE DESIGN » », juste avant le bloc mobile (il ne
doit contenir aucune couleur de gravité : `mouvement.test.js` le lit).

- **Casse de phrase** : plus aucune capitale espacée à l'écran
  (`body *:not(#_):not(#_)`, le double `:not(#_)` passe devant les règles à
  classe déjà marquées `!important`, ex. le logo de connexion). Les textes
  écrits en capitales dans la source ont été réécrits (Flash info, Tablette,
  Web, Mobile, Estimé, statuts de l'Agenda accentués, « Impact haut »,
  « −3 h »). **Exception voulue** : les niveaux de gravité (CRITIQUE, ÉLEVÉ,
  ROUGE…) restent en capitales, ce sont des codes partagés avec les
  documents ; la pastille « Pays JAUNE » passe en minuscules par CSS (un
  test fige `+npy.label`).
- Plus de sur-titre (« Le plus grave d'abord »), de points qui clignotent
  (Flash info, coins de connexion), de balayage radar ni de décor animé
  (grille, halo) ; restent roue, squelette et points de Veille active
  (chargement). Plus de verre dépoli. Tuiles du panorama sans cadre.
- Carte du Flux : actions discrètes (cadre au survol et au clavier),
  « Source unique » et l'heure en texte, « RSS » retiré.
- Bulle Veille active réduite à l'icône sur ordinateur (le bouton de la
  barre du haut porte le nom) : elle masquait du texte.
- Focus clavier visible partout ; `transition:all` remplacé ; « … »
  typographique ; sous-titre et pied sans points médians ni « RSS live ·
  Sans API ».
- **Défaut corrigé** : quatre icônes absentes du sous-ensemble de police
  (`filter-off`, `id-badge-2`, `loader-2`, `share`) ; sur téléphone,
  « Masquer la source » était un bouton vide. Un test vérifie désormais que
  chaque `ti ti-…` de la page existe dans `css/icones.css`.

Non touchés, signalés : drapeaux emoji (Windows les écrit en lettres),
emoji de type dans l'Agenda, mois « Dec » de l'Agenda, points médians des
lignes de métadonnées générées.

Mesure (banc Chromium, 8 modules, téléphone et bureau) : 0 erreur JS,
débordements identiques ou moindres. `scripts/test/skills-design.test.js`
(5, vus échouer sur main).

---

## Allègement du code servi — 22/12/2026

Mesure du 21/12 : SentiqS_Web.html pesait 2,4 Mo (692 Ko en gzip), dont 1,94 Mo pour le script en ligne, et web/js/*.js 1 Mo (338 Ko en gzip).
`scripts/minifier-web.js` compacte au DÉPLOIEMENT seulement (terser + csso installés par le workflow, `--no-save`) : script en ligne de plus de 20 Ko, style en ligne, web/js/*.js (sauf firebase-config.js, lu par les workflows). Le dépôt garde le code lisible.
Règles : noms globaux jamais renommés (onclick="…"), `keep_fnames`, `keep_classnames`, CSS sans réordonnancement (`restructure: false`), un fichier refusé reste tel quel, jamais bloquant. Placé AVANT `ecrire-version.js` : la signature porte sur le code servi.
Résultat : 692 → 415 Ko (page) et 338 → 228 Ko (scripts) en gzip, soit environ 38 % de moins au premier chargement. L'aperçu de branche compacte aussi, puis passe le test de fumée sur la page compactée avant publication.

---

## Audit des rendus des rapports — 22/12/2026

YORO : « Audit les rendus des rapports, nombre de page, design pro,
traduction... ». Banc temporaire (Chromium, vraie page, cache réel de 5 966
actus, FR et EN) : chaque rapport encore proposé, dans chaque format du menu
Partager, plus aperçus, Note de risques et Présentation 1, lus page par page.

- **Corrélations entre pays** retirées de la Synthèse dans tous les formats
  (`RAPPORT_CORRELATIONS = false`) : des mots (#security, #mort, #killed)
  avec des actus sans lien dessous.
- **Mêmes faits dans tous les formats** : le PowerPoint de la Synthèse, des
  Alertes et de l'Agenda lisait 30 jours (« mensuel », 5 292 actus) quand le
  PDF lisait 36 h (611). `memeFenetre` dans `exportPPTX` ; le choix « Période
  PowerPoint » est caché. Synthèse PowerPoint = `syntheseRedigee` ; Alertes
  PowerPoint = graphique + tableau des 54 pays ; Agenda PowerPoint complet.
  `sectionHead(…, suite)` garde le numéro d'une diapositive de suite.
- **Alertes pays 69 → 34 pages** : sur plusieurs pays, plus de rubrique
  « régionale » (le 4e fait d'un pays sortait sous son voisin) ; la ligne
  « Niveau de risque » n'est plus imprimée sous chaque fait d'un document
  (elle reste à l'écran et dans les messages).
- **Agenda** : tous les événements planifiés sont gardés, à l'écran comme à
  l'export, loisirs compris (demande du 25/12/2026 : « tout spectacle doit être
  inséré ») ; ne pas réintroduire de tri par type. Mois en français
  (`moisAgendaAff`).
- **Finitions** : « Confirmé (source officielle) » au lieu de « (source
  unique) », score « 88,5 » (`fmtScore100`), pluriels écrits, socle ancien
  de tous les pays dit en une phrase, aperçus en A4, titre unique de la
  Synthèse, message de la Synthèse tiré de la Synthèse rédigée, plus de
  « rapport complet » dans les messages, chiffres de l'image = document.
- **Classement** : décès naturel d'une personnalité plafonné à MODÉRÉ
  (`estDecesNaturel`, rejoué par `niveauRejoue`).

Vus et non traités : rétrospectives et démentis encore CRITIQUES, Heiban
(Soudan) rangé au Soudan du Sud, actus hors sujet dans la Présentation 1,
titres à moitié traduits. Test : `audit-rendus.test.js` (6).

### Contre-audit des rapports — 22/12/2026 (soir)
- Un plafond de `classify()` sans `plafond = '…'` ne baisse qu'une actu neuve : `niveauRejoue` et `reclasser-cumul.js` ne relisent un fait déjà enregistré qu'à travers un plafond nommé. La règle des non-événements n'en avait pas : « vie et mort des diamantaires » ouvrait la RDC en CRITIQUE dans les Alertes.
- Le rejeu du cumul mensuel ne fait que baisser (garde-fou `RANG`) : le plafond « arrestation » remontait des faits modérés en élevé.
- Lire les résultats du contrôle avec `git show FETCH_HEAD:…` après `git fetch origin controle-rendus` : un clone à une seule branche garde `origin/controle-rendus` figé, et l'on relit un vieux rapport sans le savoir.

---

## Skills de veille et de traduction — 22/12/2026

YORO : « Créé des skills de veille et de traduction efficace pour l'appli,
tous les modules », en s'inspirant des applis citées (Dataminr, Crisis24).
Lus sur leurs pages publiques : Dataminr (1 M+ sources, 150 langues, briefs
qui se régénèrent, « quoi + portée »), Crisis24 Horizon (l'IA trie, l'analyste
juge, une synthèse suivie au lieu de dix alertes, seuils par profil client),
Global Guardian (critères par catégorie, pas d'alerte sans impact).

- **Skills** : `.claude/skills/veille-surete` (collecte, recherche, tri,
  regroupement, fiche d'alerte : tableau « ce que font les grands / ce que
  SentiqS en reprend gratuitement ») et `.claude/skills/traduction-surete`.
- **Mesure de la traduction** sur le cache figé du 22/12/2026
  (`origin/claude/audit-rendus-banc:cache.json`, 12 417 traductions) :
  ~100 infidèles. Le modèle de base (français → anglais) coupe le titre à
  l'apostrophe ou au guillemet typographique et à « | » (« Rap’Adio… » →
  « Rap », « Météo | … » → « Weather »), écrit « N的Djamena » ; des chiffres
  changent (« Total 93,469,008 » → « 93 469 098 », « (01–31 October) » →
  « (013131 octobre) ») ; un titre en capitales sort en charabia.
- **Envoi** : `texteATraduire(texte, source)` (noyau) — vers l'anglais,
  apostrophes et guillemets droits ; partout « : » pour « | » et capitales en
  casse de titre. Le texte affiché ne change pas.
- **Contrôle** : `traductionInfidele` (noyau) — chiffres (en lettres FR/EN/PT/
  ES, romains, ×1 000, heures, unités admis ; pas pour un original arabe),
  autre écriture, boucle, coupure. `traduction-actus.js` refuse, ne reprend
  pas de la mémoire, retire de l'article (`infideles`, `infidelesRetirees`
  au journal de la collecte) : l'actu se masque dans cette langue, comme toute
  traduction impossible.
- **Banc** avec les vrais modèles (Actions, cache des modèles), titres du
  cache figé envoyés tels quels puis normalisés (run 51175359238) : sur 33
  traductions signalées, 30 infidèles avant, 6 après (24 corrigées, aucune
  abîmée) ; 200 titres à typographie ou capitales : 114 changent, aucun
  infidèle ; 200 témoins : traduction identique. 59 titres anglais en
  capitales du cache sortaient sans accents (« FRONTIRE », « ROUTIRE »).

- **Demandes des navigateurs jamais servies** (YORO : « La traduction n'a
  pas fonctionné », 22/12/2026 21:39). Diagnostic en lecture seule :
  407 demandes en attente depuis le 18/12, dont 390 marquées « other » par
  `detectLangue` (12 % de mots-outils exigés, hors de portée d'un titre) ;
  le traducteur hors ligne exige une langue connue et les services en ligne
  sont coupés : **0 traduite sur 300 à chaque passage**, les mêmes 300
  relues sans fin. Correctif dans le job (`servirDemandes`, option
  `detecter`) : langue relue par `langueSure` de la page, puis
  `langueProbable` (noyau, second avis déterministe pour titres courts,
  job seulement) ; une demande déjà dans la langue demandée est effacée ;
  même contrôle de fidélité que le cache. Simulation sur les 300 vraies
  demandes, rien écrit : 0 → 90 traduites, 161 déjà dans la bonne langue
  (effacées), 48 encore sans langue. `traduireActus` prend aussi
  `langueProbable` pour un titre « other ».

Tests : `traduction-surete.test.js` (6), `traductions-partagees.test.js` (+2).
Banc et diagnostic temporaires (branche `claude/veille-traduction`) retirés
à la mise en ligne du 22/12/2026 ; les reprendre de l'historique de la branche
pour un nouvel essai avec les vrais modèles.

---

## Une appli sur téléphone — 22/12/2026

YORO : « Le rendu mobile est mauvais et ne fait pas appli », avec une capture
de son téléphone : rail d'ordinateur sur la moitié de l'écran, tableau de bord
tassé dans l'autre moitié, mots coupés, pied de page de site. **Cause** :
l'appareil avait gardé le format « Web » (Paramètres > Affichage), qui
s'imposait quelle que soit la largeur. Reproduit tel quel par le banc
(Chromium, 412 px, `sentinel_display_mode = web`).

- **Sous 761 px, « Web » et « Tablette » ne s'appliquent plus**
  (`modeAffichageApplique`) ; le choix reste enregistré et revient sur grand
  écran ; l'aide de Paramètres > Affichage le dit. Recalcul au redimensionnement.
- **Classe `appli-tel`** sur `<html>`, posée par un petit script de l'en-tête
  (pas de flash) puis tenue par `appliquerModeAffichage` : écran ≤ 760 px ou
  format « Mobile » imposé. Les nouvelles règles sont écrites **une seule
  fois** sous cette classe, dans leur propre `<style>` placé après
  `js/styles-rapides.js` (le bloc « MOBILE : LE CONTENU D'ABORD » et sa règle
  de double écriture restent tels quels ; `rendu-rapide.test.js` exige que le
  compilateur suive la PREMIÈRE feuille).
- **Barre du bas** (`#barreBas`) : Tableau, Alertes, Flux, Rapports, Plus ;
  « Plus » ouvre la feuille « Autres modules » (Synthèse, Agenda,
  Géopolitique, Recherche, Paramètres pour l'administrateur). Les `.ntab`
  restent la source : `allerModule()` passe par `ouvrirModulePleinEcran()`,
  qui sur téléphone fait un simple `switchView()` et remonte en haut (plus de
  fenêtre « Fermer » posée par-dessus) ; `switchView()` appelle
  `majBarreBas()`. La rangée d'onglets du haut est masquée sur téléphone. La
  pastille des nouvelles actus suit `#nbadge`. Masquée tant que l'écran de
  connexion est ouvert (`:has(#authOverlay:not(.hidden))`).
- Collecte réduite à un filet de progression de 3 px, témoin « Collecte » et
  pied de page (`.stbar`) retirés sur téléphone, nom « SentiqS » visible dans
  la barre du haut, bulle de l'agent en bouton rond au-dessus de la barre,
  boutons de la barre du haut à 44 px, `viewport-fit=cover` et marges
  `env(safe-area-inset-*)`.

Mesure (banc Chromium, 412 × 915, 7 modules) : haut du contenu du tableau de
bord 169 → 117 px, cibles tactiles de moins de 40 px visibles 34 → 16, 0
erreur JS, débordements identiques (le carrousel « À la une » défile en
largeur, c'est voulu). Niveaux, chiffres, sources et rapports inchangés.
`scripts/test/appli-telephone.test.js` (4, vus échouer sur main).


## Bilans 3, 6, 9 et 12 mois (27/12/2026)
- PowerPoint seulement, depuis le compositeur de présentation (période « Bilan N mois ») : `web/js/bilan-periodique.js`, données par `donneesBilan` dans la page.
- Français seulement (refus explicite si l'appli est en anglais). Offre Professionnel.
- La couverture écrit la période réellement couverte (actus collectées depuis octobre 2026) ; rien n'est extrapolé. Les tendances comparent des parts, pas des volumes.
- Les modèles fournis par YORO sont d'un tiers : ne jamais les mettre dans le dépôt, ni reprendre leurs textes, logos ou charte.

---

## Poids de l'appli : un cliquet — 02/01/2027

YORO : « maintenir ou réduire encore en continu ». Aucun rendu (bulletin daté,
PowerPoint, Word, PDF) n'est servi par l'appli : un bulletin `dernier.html` par
pays, les rapports dans une release. La fiche pays lit `chrono-AAAA-MM.json`.
`scripts/test/poids-appli.test.js` plafonne la page et les scripts chargés à
l'ouverture : un nouveau module se charge à la demande (`chargerScriptLocal`),
et un plafond ne se relève qu'avec l'accord de YORO.
