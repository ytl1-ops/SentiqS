---
name: veille-surete
description: Faire la veille de SentiqS comme les grands outils (Dataminr, Crisis24) mais sur sources gratuites et légales — collecte, recherche, tri, regroupement d'un même fait, fiche d'alerte, synthèse — sans ralentir l'appli. À utiliser pour ajouter ou réparer une source, régler l'agent de recherche, corriger un classement, un doublon ou un fait hors sujet, ou juger si un module « fait aussi bien que les grands ».
---

# Veille sûreté SentiqS

Produit : veille de sûreté sur les 54 pays d'Afrique pour des responsables
sûreté. Un niveau faux coûte dans les deux sens. **CLAUDE.md prime** sur ce
skill (« Règles qui priment ») : coût nul, rien en ligne sans le oui de YORO,
branche + aperçu Firebase, mesurer avant de toucher un niveau.

## 1. Ce que font les grands, ce que SentiqS en reprend (lu le 22/12/2026)

| Les grands | SentiqS, gratuitement | Où |
|---|---|---|
| Dataminr : 1 M+ sources, 150 langues, IA qui détecte | Registre `SRCS` (~376 flux natifs, plans de site d'actualités), presse locale d'abord | `web/SentiqS_Web.html` (SRCS, parseRSS), `scripts/collecte-planifiee.js` |
| Crisis24 « Latest Event Synopsis » : un fait suivi au lieu de dix alertes | Un fait = une carte, « Lu par N sources » ; doublons repliés sur titres d'origine ET traduits | noyau `articlesSontDoublons`, `articlesSontDoublonsLus`, `memeEvenementEntreLangues` |
| Dataminr « what + so what » | Fait + analyse + « impact sûreté » (vue Sûreté) | `classify`, noyau `impactSurete` |
| Critères par catégorie, pas d'alerte si largement relayé sans impact | Plafonds nommés (rétrospective, démenti, décès naturel, loisir, sens figuré), seules les actus de sûreté font le niveau | `classify` (plafond = '…'), `niveauRejoue` |
| Seuils selon le profil du client | Profils Sûreté / Finance / Autres, Mes sites, rythme d'alerte | noyau `PROFILS_COMPTE`, `siteConcerne` |
| IA de recherche à la demande | Agent sans modèle de langue : GDELT + ReliefWeb, registre seul cru, recoupement par 2 domaines | `scripts/lib/agent-recherche.js`, `web/js/agent-recherche.js` |
| Alerte poussée en secondes | Push appli fermée après chaque collecte (30 min, délai médian ~25 min) | `scripts/lib/alertes-push.js` |
| Traduction IA | OPUS-MT hors ligne + contrôle de fidélité | skill `traduction-surete` |

Pas repris (payant ou interdit) : Google Actualités (usage perso seulement),
ACLED (licence), Bing Actualités (usage non commercial), réseaux sociaux
(retirés le 15/12/2026), modèles de langue payants. Les ajouter = accord écrit
de YORO.

## 2. Une source avant de l'ajouter

1. robots.txt lu et respecté (y compris à chaque redirection) ; flux natif ou
   `news-sitemap.xml`, jamais une page d'article.
2. Règle presse (`web/js/regle-presse.js`) : titre, média, date, lien, extrait
   ≤ 200 caractères, aucune photo de journal ; nom et lien du média visibles.
3. Conditions d'usage lues sur le site même : commercial permis, crédit exigé
   (AllAfrica : crédit + lien dans les mentions légales ; GDELT : citation).
4. Nouvelle source notée 68 : elle couvre le pays mais ne fait pas monter un
   niveau avant lecture éditoriale (règle du 07/09/2026).
5. Mesure depuis GitHub (`couverture-pays.yml`), jamais d'ici : le bac à sable
   n'atteint pas la presse. Tout ce qu'il faut lire est dans le journal.

## 3. Trier sans casser un niveau

- Un hors-sujet qui remonte en alerte : chercher le **mot manquant** (sport,
  culture, sens figuré), pas une nouvelle règle.
- Un plafond doit être **nommé** (`plafond = '…'`), sinon `niveauRejoue` et
  `reclasser-cumul.js` ne l'appliquent pas aux faits déjà enregistrés.
- Avant de proposer : rejouer ancien contre nouveau sur un cache figé
  (`exporter-cache.js`, `tableau-niveaux.js`, `banc-tri.js`), lister chaque
  fait qui change, ne garder que des baisses justifiées. Un test neuf doit
  échouer sur l'ancien code.
- Lieu : un nom de ville dans un autre mot (« Man » dans Sanhouman) n'est pas
  un lieu ; un village rattaché au bon pays (Heiban → Soudan).

### Rubrique d'un pays : le fait doit concerner ce pays (23/12/2026)

YORO : interdit d'y mettre une actu qui ne le concerne pas (cas réel : la mort
de Clint Eastwood en « critique, sécurité » en Mauritanie et au Sénégal).

Avant qu'un fait entre dans une rubrique pays, trois questions :

1. **Est-ce un fait de sûreté ?** « Mort » ne suffit pas. Nécrologie, célébrité,
   cinéma, sport (« Lutte : … »), décès à 80 ans et plus sans violence
   (`plafond = 'deces-age'`) : jamais une alerte.
2. **Se passe-t-il dans ce pays ?** Le pays du média n'est pas le pays du fait.
   Sujet manifestement étranger (lieu, personne, institution hors d'Afrique) et
   aucun pays africain dans le titre : hors rubrique.
3. **Est-il déjà là ?** Un fait = une entrée dans la fiche pays
   (`dedoublonnerPourDocument` dans `faitsPays30Jours`), quel que soit le nombre
   de médias ou de versions (direct, historique, cumul).

Limite connue : une actu qui ne nomme aucun pays reste rattachée à celui du
média (la plupart des faits divers locaux sont écrits ainsi). Ne pas tout
exclure ; ajouter le signal étranger manquant.

Après un correctif : `node scripts/reclasser-cumul.js AAAA-MM` (faits déjà
enregistrés), relire la liste des changements, ajouter le cas signalé à
`scripts/test/hors-pays.test.js`.

### Confusions récurrentes à contrôler (recherche du 23/12/2026)

« Vu » = cas rencontré dans SentiqS. « À tester » = risque connu, pas encore
vérifié sur nos données.

| Famille | Confusion | Contrôle | État |
|---|---|---|---|
| Pays | Pays du média pris pour le pays du fait | Lieu du fait d'abord, média en dernier recours | Vu |
| Pays | Plusieurs lieux dans l'article : agence de presse, fait ancien rappelé, endroit d'où parle le journaliste | Titre avant corps ; retirer signature d'agence et rappels | À tester |
| Pays | Homonymes : Niger (État nigérian), Bénin City, Guinée(s), Congo(s), Soudan(s), Gaza (province du Mozambique) | Capitale, gentilé ou chef de l'État pour confirmer | Vu en partie |
| Pays | Ville, personne ou institution portant un nom de lieu | Mot entier ; un nom de personne n'est pas un lieu | Vu (« Man ») |
| Thème | Sens figuré (« frappe fort », « coup », « explosion des prix ») | Liste de locutions, plafond nommé | Vu |
| Thème | Sport, culture, célébrité, nécrologie | Hors rubrique pays | Vu |
| Thème | Procès, anniversaire ou bilan d'un fait ancien compté comme nouveau | Date de survenance, pas de publication | À tester |
| Thème | Exercice, simulation, formation, hypothèse, menace non réalisée | Jamais au niveau d'un fait accompli | À tester |
| Thème | Tribune, opinion, « Unes des journaux » | Pas une alerte | Vu |
| Doublon | Même fait sous plusieurs titres, langues ou médias | Une entrée, les sources listées | Vu |
| Doublon | Plusieurs faits dans un seul article | Ne pas fusionner deux faits distincts | À tester |
| Source | Reprise d'une même dépêche comptée comme recoupement | « Confirmé » exige deux origines, pas deux sites | À tester |
| Source | Ancien article remis en circulation | Vérifier la date d'origine | À tester |

Références : géolocalisation d'événements (https://arxiv.org/pdf/1611.04837),
contexte du média dans GDELT (https://blog.gdeltproject.org/?p=1350),
doublons et non-événements (https://pmc.ncbi.nlm.nih.gov/articles/PMC9525611).

Traiter un « À tester » : chercher des exemples dans le cache ; corriger
seulement s'il y en a, avec un test.

## 4. Regrouper le même fait

- Même règle stricte sur titres d'origine et traduits ; jamais de rapprochement
  « voisin » (90 % de justes, trop peu pour la sûreté), jamais en chaîne.
- Entre pays, on ne replie pas (le fait disparaîtrait de la vue d'un pays).
- Au repli : garder la version la plus grave, puis la mieux notée.

### Reprises sur plusieurs sources : pas de doublon (23/12/2026)

YORO : pas de doublons d'actu. **Un fait = une entrée par pays**, avec la liste
des médias, dans chaque endroit qui liste des actus.

| Où | Repli à appliquer |
|---|---|
| Flux | `dedupliquerArticles` |
| Fiche pays, chronologie 30 jours | `dedoublonnerPourDocument` dans `faitsPays30Jours` (direct + historique + cumul) |
| Documents et partages | `dedoublonnerPourDocument` |
| Présentation 1 | `regrouper` |

- Tout nouvel écran ou export qui liste des actus passe par un de ces replis
  avant d'afficher.
- Comparer le titre d'origine ET le titre traduit.
- Reprises d'une même dépêche : les médias sont listés, mais cela ne vaut pas
  recoupement à soi seul (contrôle à tester, voir le tableau ci-dessus).
- Deux faits distincts restent séparés (lieu, date ou bilan différents) :
  un fait effacé coûte plus qu'un doublon.
- Doublon signalé : ajouter les titres exacts à
  `scripts/test/hors-pays.test.js`, le voir échouer, puis corriger.
  Exemple : un carambolage à Tambacounda, trois titres, une seule entrée.

## 5. La fiche d'alerte et la synthèse

- Une fiche dit : quoi, où (ville sûre ou rien), quand (date de l'événement,
  pas seulement de publication), qui le rapporte, cotation (Confirmé = recoupé
  par une seconde source, rien de plus), et la portée pour un responsable
  sûreté. L'indice de confiance reste à l'écran, jamais dans un document.
- Synthèse et rapports : skill `audit-rapports` (contrôle du lundi, banc).

## 6. Contre-audit et salle blanche

- Avant une mise en ligne qui touche niveaux, sources ou rapports : skill
  `redteam` (faux niveaux, sources, légal).
- S'inspirer d'un outil : skill `replica-recon` sur pages publiques seulement
  (aide, blog, fiches produit) ; ni code, ni texte, ni marque, ni API privée.

## 7. Ne pas ralentir l'appli

Tout calcul lourd tourne dans les jobs GitHub (collecte 30 min, traduction
horaire, agent de recherche) ; la page lit le cache partagé. Mesurer le poids
servi après chaque ajout (`minifier-web.js`, allègement du 22/12/2026).

## 8. Économie de tokens

`grep -n "^## " CLAUDE.md` puis `sed -n` sur la section ; jamais
`SentiqS_Web.html` en entier (35 000 lignes). Cache figé pour mesurer :
`git show origin/claude/audit-rendus-banc:cache.json` (5 966 actus du 22/12).
