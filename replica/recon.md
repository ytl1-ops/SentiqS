# Reconnaissance : collecte et rendu des agrégateurs d'actualités

09/12/2026. Demande de YORO : s'inspirer de la façon dont Opera News, Inoreader,
Feedly, Ground News et Google Actualités collectent et présentent l'actualité,
pour améliorer la couverture des 54 pays dans SentiqS, en temps réel.

**Salle blanche.** Sources publiques seulement (aides, blogs, pages
« comment ça marche »). Aucun compte, aucun code, aucune API privée, aucun
paquet JavaScript lu, aucune capture d'écran gardée. Ce document décrit des
*mécanismes* ; rien de leurs textes, marques ou interfaces n'entre dans
SentiqS.

## 1. Périmètre

- **Ce qu'on regarde** : la boucle « trouver des sources → les relever →
  regrouper le même fait → montrer qui en parle ». Pas les comptes, la
  publicité, les réseaux sociaux.
- **Pour qui** : le responsable sûreté qui lit SentiqS (pays pilote : Côte
  d'Ivoire). Pour lui, un pays sans actu doit se distinguer d'un pays calme.
- **Contraintes SentiqS** : sources gratuites seulement, collecte par GitHub
  Actions (toutes les 30 min, chaînée), pas de serveur, pas de modèle de
  langue, cotation Confirmé / Probable / Non confirmé, YORO seul validateur.

## 2. Sources

| # | Outil | Source publique | Ce qu'on en retient |
|---|---|---|---|
| 1 | Feedly | [Aide : fréquence de mise à jour](https://help.feedly.com/article/212-how-often-does-feedly-update) | Relève de 7 min (Pro+) à 30 min–1 jour (gratuit), selon la popularité et le rythme du site ; les sites « push » arrivent en quasi temps réel |
| 2 | Inoreader | [Le robot de relève](https://www.inoreader.com/feed-fetcher) | Cadence adaptée au rythme de chaque flux (30 min à quelques heures) ; un flux muet depuis un mois relevé une fois par jour, une fois par semaine après un an ; GET conditionnel (304) ; WebSub ; un seul relevé pour tous les abonnés |
| 3 | Inoreader | [Blog : accélérer un flux](https://www.inoreader.com/blog/2014/04/boost-your-feeds.html) | Flux « accéléré » relevé toutes les 10 min ; flux « temps réel » par PubSubHubbub |
| 4 | Ground News | [Système de notation](https://ground.news/rating-system) | Notations par publication (pas par article), moyennes de trois organismes tiers ; « Blindspot » = fait couvert de façon disproportionnée par un seul camp |
| 5 | Ground News | [Centre d'aide](https://help.ground.news/en/categories/2272705) | Comparer comment plusieurs médias couvrent le même fait ; barre de répartition des sources ; plus de 60 000 sources |
| 6 | Ground News | [Wikipédia](https://en.wikipedia.org/wiki/Ground_News) | Regroupement des articles d'un même fait par traitement automatique de la langue, y compris quand le vocabulaire diffère |
| 7 | Google Actualités | [Comment les sujets sont choisis](https://support.google.com/googlenews/answer/9005749?hl=en) | Sélection algorithmique selon langue et région ; rubrique locale |
| 8 | Google Actualités | [Blog : la source locale mise en avant (2016)](https://blog.google/company-news/outreach-and-initiatives/google-news-initiative/putting-spotlight-on-local-news-sources/) | Un article est « source locale » quand l'éditeur a l'habitude d'écrire sur le lieu du fait |
| 9 | Google Actualités | [Blog : 5 faits (mars 2026)](https://blog.google/products-and-platforms/products/news/how-google-news-works/) | Plus de 145 000 sources en un mois, aucun éditeur humain, onglet local, suivre un fait sous plusieurs angles |
| 10 | Opera News | [Blog : Opera News en Afrique (juillet 2024)](https://blogs.opera.com/mobile/?p=2330) | Plus de 200 M de téléchargements ; n° 1 au Kenya ; actus locales et mondiales ; personnalisation automatique |
| 11 | Opera News | [Blog : Opera News Lite (mars 2020)](https://blogs.opera.com/mobile/2020/03/introducing-opera-news-lite/) | Application de moins de 1 Mo, économie de données, centres de données à Lagos et Mombasa |

## 3. Écrans (rapportés à SentiqS)

| ID | Écran chez eux | Rôle | Composants clés | Équivalent SentiqS |
|---|---|---|---|---|
| S01 | Fil (« feed ») | lire le flux trié | carte d'article, source, heure | Flux (existe) |
| S02 | Page d'un fait (« couverture complète ») | tous les médias qui en parlent | liste des sources, barre de répartition | carte « Recoupé · N sources » (existe) ; regroupement revu par la PR #227 |
| S03 | Propriétés d'un flux | santé et cadence d'une source | dernier relevé, fréquence, erreurs | **absent** → moisson (`scripts/moisson-couverture.js`) |
| S04 | « Blindspot » | ce qu'un camp ne couvre pas | liste de faits sous-couverts | angle mort, pays muets (existe) |
| S05 | Onglet local | l'actu d'un lieu | filtre de lieu, étiquette « source locale » | filtre pays (existe) ; **étiquette presse du pays absente** |
| S06 | Ajouter une source | trouver le flux d'un site | adresse → flux découvert | **absent** → sonde (`scripts/sonde-decouverte.js`) |
| S07 | Mode léger | économiser les données | images coupées | « économiser les données » (existe) |

États vus dans les sources : vide (pas de source), chargé, erreur de flux,
source muette. Les états mobiles ne sont pas documentés publiquement.

## 4. Parcours

- **F01 — Ajouter une source** : adresse d'un site → flux déclarés dans la page
  → sinon chemins usuels → flux retenu. 2 clics chez eux. Cas limites : site
  sans flux, site qui refuse les robots, flux mort.
- **F02 — Relever** : chaque flux relevé à sa cadence ; un flux muet ralenti ;
  un site qui pousse ses articles arrive tout de suite. Sans clic.
- **F03 — Regrouper un fait** : articles de sources différentes sur le même
  événement → une carte avec N sources. Cas limite : même fait, autres mots.
- **F04 — Voir qui couvre** : ouvrir un fait → répartition des sources (locale,
  nationale, étrangère ; ou bord politique chez Ground News).
- **F05 — Voir ce qui manque** : liste des faits ou des lieux sous-couverts.

## 5. Composants

- **Carte d'article** : titre, source, heure, image ; variantes compacte et
  magazine (SentiqS a les deux).
- **Compteur de sources** d'un fait : « N sources » (SentiqS : « Recoupé · 2
  sources » / « Source unique »).
- **Barre de répartition** : part de chaque famille de sources (chez Ground
  News, le bord politique ; transposé ici en presse du pays / agrégateur /
  presse étrangère).
- **Étiquette de source locale** (Google) : l'éditeur écrit d'habitude sur ce
  lieu.
- **Indicateur de santé de flux** : dernier article, erreurs.

## 6. Modèle de données déduit

| Entité | Champs | Relations | Preuve | Confiance |
|---|---|---|---|---|
| Source | adresse, flux, cadence, dernier relevé, erreurs, abonnés | 1 source → N articles | Inoreader (robot), Feedly (aide) | élevée |
| Article | titre, lien, date, source, langue | N articles → 1 fait | toutes | élevée |
| Fait (story) | articles, nombre de sources, répartition | 1 fait → N sources | Ground News, Google | moyenne (algorithme non public) |
| Lieu | pays, ville ; sources « locales » du lieu | N sources ↔ N lieux | Google (2016) | moyenne |
| Notation de source | biais, factualité, propriétaire | 1 par publication | Ground News | élevée, **sous licence de tiers** |

## 7. Ce qui ne se reproduit pas

- **Les notations de biais et de factualité** : achetées ou reprises à trois
  organismes tiers. SentiqS a sa propre note de fiabilité, éditoriale.
- **Le réseau de 60 000 à 145 000 sources** et les accords avec les éditeurs.
- **Le temps réel par poussée (WebSub)** : il faut un serveur toujours en
  ligne pour recevoir les rappels ; SentiqS n'en a pas, par choix.
- **La personnalisation par l'usage** : elle se nourrit de millions de lecteurs.
- **Le relevé de Google Actualités** : son robots.txt interdit `/rss/`
  (décision du 07/09/2026, voir CLAUDE.md).

## 8. Taille

**M (quelques semaines)** pour l'ensemble. Points durs : trouver des flux
vivants dans les pays sans presse en ligne (Érythrée, Seychelles), lire une
presse en portugais, en espagnol ou en arabe (les lexiques ne lisent que le
français et l'anglais), et ajouter des sources sans faire monter un niveau à
tort (chaque niveau qui bouge se relit).

## 9. Ce que SentiqS en fait (PR #229)

1. **Santé de chaque flux** (S03, F02) : moisson mesurée depuis GitHub, avec
   les articles qu'un plafond de douze par flux ferait perdre.
2. **Découverte de flux** (S06, F01) : flux déclarés, chemins usuels, plans de
   site d'actualités, annuaire des éditeurs par Bing Actualités, réparation des
   flux morts. robots.txt respecté.
3. **Couverture par pays à l'écran** (S05, composant « répartition ») : presse
   du pays, agrégateur, presse étrangère, et l'âge de la dernière actu.
4. **Mesure avant/après** sur la même moisson, avec les niveaux qui bougent.

## Résumé

- Boucle : trouver des sources, les relever, regrouper le même fait, montrer qui en parle.
- 7 écrans et 5 parcours repérés ; 4 sont déjà dans SentiqS, 3 manquaient (santé des flux, découverte, étiquette de presse du pays).
- Points durs : pays sans presse en ligne, langues hors lexiques, ne pas lever de fausse alerte.
- Hors périmètre : notations sous licence, temps réel par poussée (pas de serveur), personnalisation par l'usage, Google Actualités.
- Suite : lire la sonde de la PR #229, ajouter les sources relues, afficher la couverture par pays.
