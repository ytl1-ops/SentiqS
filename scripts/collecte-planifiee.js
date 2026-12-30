// ============================================================
// SentiqS — Job de collecte planifiée (voir
// .github/workflows/collecte-planifiee.yml)
//
// Déclenche UNE collecte réelle (~495 sources RSS) via un navigateur
// headless pointé sur l'application déployée, puis publie le résultat dans
// le cache partagé Firestore (collecte_partagee) — pour que ce cache reste
// quasi toujours frais, indépendamment du trafic réel de visiteurs.
// Auparavant, le cache n'était alimenté que par hasard (un visiteur
// déclenchant lui-même une collecte) : dès qu'il expirait, le prochain
// visiteur relançait une collecte complète depuis SON PROPRE navigateur.
//
// Réutilise entièrement le moteur de collecte déjà écrit et testé côté
// client (SentiqS_Web.html) plutôt que de le réimplémenter en
// Node/Deno — élimine tout risque de divergence entre deux implémentations
// du même parsing RSS/classification/déduplication.
//
// Authentification : établit une session synthétique en LECTURE SEULE via
// COLLECTOR_TOKEN (#collecteur-<jeton>, voir checkCollectorSession() dans
// SentiqS_Web.html) — distincte du compte administrateur réel,
// jamais écrite dans sentinel_users_v1, ne regénère ni ne modifie jamais le
// code d'accès de l'admin.
// ============================================================

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { USER_AGENT } = require('./lib/fetch-respectueux');
const { creerIntercepteur } = require('./lib/interception-proxy-directe');
const { evaluerAccessibilite } = require('./lib/couverture');
const historique = require('./lib/historique');
const alerteSortante = require('./lib/alerte-sortante');
const alerteCouverture = require('./lib/alerte-couverture');
const veilleFraicheur = require('./lib/veille-fraicheur');
const { aVenirBorne } = require('./lib/a-venir-borne');
const bulletin = require('./lib/bulletin');
const rapportGrsci = require('./lib/rapport-grsci');
const rapportGrsciWord = require('./lib/rapport-grsci-word');
const faitsGrsci = require('./lib/faits-grsci');
const photosGrsci = require('./lib/photos-grsci');
const reglePresse = require('../web/js/regle-presse.js');
const { traduire: traduireJob, ressembleAnglais } = require('./lib/traduction-job');
const cacheFirestore = require('./lib/cache-firestore-ecriture');
const commun = require('../web/js/cache-firestore.js');
const { traduireActus, memoire: memoireTraductionsActus, cleMemoire: cleMemoireTraduction } = require('./lib/traduction-actus');
const { demarrerTraducteurLocal } = require('./lib/traducteur-local');
const { fusionnerAgenda } = require('./lib/agenda-firestore');
const santeCollecte = require('./lib/sante-collecte');

// Firebase Hosting retire (sentinel-surete.web.app ne recoit plus de
// deploiement) — GitHub Pages est desormais l'hebergement reel.
const TARGET_URL = process.env.SENTINEL_URL || 'https://sentiqs-235ce.web.app/SentiqS_Web.html';
const HTML_PATH = process.env.SENTINEL_HTML_PATH || path.join(__dirname, '..', 'web', 'SentiqS_Web.html');
// Premier run réel (18/07) : les proxys CORS partagés (allorigins,
// corsproxy.org, codetabs...) renvoient énormément de 429 (rate-limit) face
// à une rafale de ~495 requêtes concentrées depuis UNE SEULE IP (le runner
// GitHub Actions) — un pattern que ces services voient probablement comme
// un abus, contrairement au trafic organique de vrais visiteurs, réparti
// sur des milliers d'IP différentes. Une fois ce throttling déclenché, le
// débit s'effondre (~1 source toutes les 5-8s au lieu de lots de 30-60 en
// parallèle) : boucler sur les ~495 sources peut alors prendre bien plus de
// 6 min. D'où COLLECT_TIMEOUT_MS large ET la publication du résultat
// PARTIEL au lieu d'un échec sec (voir plus bas) — ALL est déjà mis à jour
// progressivement par doCollect() toutes les 20 sources terminées, un
// instantané partiel reste largement utile pour le cache partagé.
// 8 → 11 min le 03/09/2026 : sur le passage n° 806, la collecte s'est arretee
// au plafond avec 25 sources fraiches couvrant 20 pays sur 54, et le journal
// comptait plus de quarante « 503 » des relais publics. Chaque minute de
// plus, c'est des sources de plus atteintes avant l'arret — a cout nul, le
// job entier tenant en 13 min pour une garde de 18. La mesure d'effet est
// dans le journal : « Sources terminees a l'arret » (ci-dessous).
const COLLECT_TIMEOUT_MS = 11 * 60 * 1000;
// Budget de la traduction des actus avant publication (19/11/2026) : borné,
// pour que la publication du cache ne soit jamais repoussée au-delà de la
// garde du job. Le reliquat attend le passage suivant.
const TRAD_ACTUS_MAX_MS = 3 * 60 * 1000;

// Fenetre de collecte REELLE : voir scripts/lib/fenetre-collecte.js (le
// plafond, raccourci si le passage a deja consomme son budget).
const { fenetreCollecteMs: _fenetre, limiteGrsciMs, avecDelai } = require('./lib/fenetre-collecte');
function fenetreCollecteMs() { return _fenetre(COLLECT_TIMEOUT_MS, process.env.COLLECTE_ECHEANCE_EPOCH, Date.now()); }

// L'archive vit sous web/ et non sous data/ : c'est web/ que GitHub Pages
// sert, et l'interface doit pouvoir lire la serie sans passer par Supabase
// ni par une API qui n'existe pas. Voir scripts/lib/historique.js.
const RACINE_HISTORIQUE = process.env.RACINE_HISTORIQUE
  || path.join(__dirname, '..', 'web', 'historique');
// Bulletins quotidiens des pays pilotes, servis par Pages a cote de l'archive.
const RACINE_BULLETINS = process.env.RACINE_BULLETINS
  || path.join(__dirname, '..', 'web', 'bulletins');
const RACINE_GRSCI = process.env.RACINE_RAPPORTS_GRSCI
  || path.join(__dirname, '..', 'web', 'rapports', 'mensuel');

// Mémoire inter-runs de SRC_HEALTH / PROXY_HEALTH_PAYS — HORS dépôt
// (répertoire dans .gitignore), restaurée/sauvegardée par actions/cache
// dans collecte-planifiee.yml. Voir scripts/lib/sante-collecte.js pour le
// raisonnement complet (pourquoi ni un commit git, ni Supabase).
const RACINE_CACHE_SANTE = process.env.RACINE_CACHE_SANTE
  || path.join(__dirname, '..', '.cache-sante');

function lireTokenDepuisSource() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const m = html.match(/const COLLECTOR_TOKEN = '([^']+)'/);
  if (!m) throw new Error('COLLECTOR_TOKEN introuvable dans ' + HTML_PATH + ' — le job et l\'application ont divergé ?');
  return m[1];
}

// Interception des proxys CORS publics → fetch direct et respectueux (voir
// scripts/lib/interception-proxy-directe.js pour le détail et le
// raisonnement complet). Transparente pour le code client, filet de
// sécurité automatique (route.continue()) si le fetch direct échoue.
const { interceptionProxyDirecte, precharger, stats: statsInterception } = creerIntercepteur();

// Instant de depart du cycle : sert a n'attribuer a CE run que les
// succes et echecs de source releves apres lui.
const debutRun = Date.now();

// ecrireResumeActions(md) : depose un resume Markdown sur la page du run
// GitHub Actions ($GITHUB_STEP_SUMMARY). Hors CI la variable est absente et
// la fonction ne fait rien — le job doit rester lancable en local.
function ecrireResumeActions(md) {
  const dest = process.env.GITHUB_STEP_SUMMARY;
  if (!dest) return;
  try { fs.appendFileSync(dest, md + '\n'); }
  catch (e) { console.warn('Resume Actions non ecrit :', e && e.message ? e.message : e); }
}

(async () => {
  const token = lireTokenDepuisSource();
  const url = TARGET_URL + '#collecteur-' + token;
  console.log('SentiqS collecte planifiée — cible :', TARGET_URL);

  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  // User-Agent identifiable pour CE job (voir scripts/lib/fetch-respectueux.js)
  // — le chargement de la page elle-même s'identifie donc aussi clairement,
  // cohérent avec l'esprit "respectueux" de l'ensemble du job.
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, userAgent: USER_AGENT, bypassCSP: true });
  const erreursPage = [];
  page.on('pageerror', e => erreursPage.push(e.message));
  page.on('console', msg => { if (msg.type() === 'warning' || msg.type() === 'error') console.log('  [page]', msg.text()); });
  await page.route('**/*', interceptionProxyDirecte);

  // Charge la mémoire du run précédent (voir scripts/lib/sante-collecte.js)
  // et la sème dans le localStorage AVANT la navigation : SRC_HEALTH et
  // PROXY_HEALTH_PAYS sont lus par la page dès son propre script inline
  // (`let SRC_HEALTH = ...`), donc trop tard pour un page.evaluate() APRÈS
  // page.goto() — addInitScript() s'exécute avant tout script de la page, à
  // chaque navigation. Sans ce cache, ce job démarre TOUJOURS avec un
  // navigateur vierge : SRC_HEALTH et PROXY_HEALTH_PAYS repartent de zéro à
  // chaque run alors qu'ils sont conçus pour s'affiner dans la durée.
  const santePrecedente = santeCollecte.lireSante(RACINE_CACHE_SANTE);
  const nbSrcPrecedent = santeCollecte.compterCles(santePrecedente.srcHealth);
  const nbProxyPaysPrecedent = santeCollecte.compterCles(santePrecedente.proxyHealthPays);
  if (nbSrcPrecedent || nbProxyPaysPrecedent) {
    console.log('Mémoire inter-runs chargée : ' + nbSrcPrecedent + ' source(s), '
      + nbProxyPaysPrecedent + ' combinaison(s) pays:proxy (run précédent).');
    await page.addInitScript((etat) => {
      try {
        localStorage.setItem('sentinel_src_health', JSON.stringify(etat.srcHealth));
        localStorage.setItem('sentinel_proxy_health_pays_v1', JSON.stringify(etat.proxyHealthPays));
      } catch (_) { /* localStorage indisponible -> ce run repart simplement a vide, comme avant */ }
    }, santePrecedente);
  } else {
    console.log('Mémoire inter-runs : aucune (premier run, ou cache GitHub Actions pas encore chaud).');
  }

  try {
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });

    // Attend que checkCollectorSession() ait bien pris la main (session
    // synthétique établie, écran de connexion masqué) — voir
    // window.addEventListener('load', checkAuth) dans le fichier source.
    await page.waitForFunction(
      () => typeof _MEM_SESSION !== 'undefined' && _MEM_SESSION && _MEM_SESSION.email === 'collecteur@sentinel.interne',
      { timeout: 15000 }
    );
    console.log('Session collecteur établie.');

    // Le collecteur ne passe pas par init() : sans cet appel, niveaux
    // archivés, bulletins et alertes ignoraient les incidents vérifiés
    // automatiques que l'écran, lui, compte (27/12/2026).
    const incidentsLus = await page.evaluate(() => (typeof chargerIncidentsAuto === 'function' ? chargerIncidentsAuto() : null)).catch(() => null);
    console.log('Incidents vérifiés ' + (incidentsLus ? 'pris en compte.' : 'non lus : niveaux sur le seul dossier saisi.'));

    // ── CADENCE RÉELLE ───────────────────────────────────────────────────
    // Le cron demande une collecte toutes les 30 min ; GitHub déprioritise
    // et jette une grande partie des déclenchements infra-horaires, et rien
    // ne mesurait l'écart. On lit l'âge du cache qu'on s'apprête à remplacer :
    // c'est exactement le temps pendant lequel les visiteurs ont vu une
    // donnée périmée. Lecture directe (lireCollectePartagee renvoie null
    // au-delà de la fenêtre de fraîcheur, donc ne peut pas servir ici).
    // Cache partage sur Firestore, seule destination depuis le 15/11/2026
    // (Supabase retire). Sans FIREBASE_SERVICE_ACCOUNT lisible, la
    // publication echoue bruyamment plus bas : aucun repli silencieux.
    const secretFirebase = process.env.FIREBASE_SERVICE_ACCOUNT || '';
    const compteLu = secretFirebase ? cacheFirestore.lireCompte(secretFirebase) : null;
    // La clé doit venir du projet que la page LIT (web/js/firebase-config.js).
    // Le 01/11/2026 le secret portait une clé du projet « sentinel-surete » :
    // la collecte aurait publié dans un projet que personne ne lit, en silence.
    const projetPage = (() => {
      try {
        const src = fs.readFileSync(path.join(__dirname, '..', 'web', 'js', 'firebase-config.js'), 'utf8');
        return (src.match(/projectId:\s*'([^']+)'/) || [])[1] || '';
      } catch (_) { return ''; }
    })();
    const compteFirebase = compteLu && projetPage && compteLu.project_id !== projetPage ? null : compteLu;
    if (compteLu && !compteFirebase) console.error('FIREBASE_SERVICE_ACCOUNT vient du projet « ' + compteLu.project_id + ' », la page lit « ' + projetPage + ' » : regénérer la clé depuis ce projet.');
    else if (secretFirebase && !compteFirebase) console.error('FIREBASE_SERVICE_ACCOUNT est pose mais illisible (JSON de compte de service attendu).');
    // Le compte est nommé dans le journal (jamais la clé) : le 01/11/2026 une
    // écriture refusée (403) ne disait pas si la clé venait du bon projet ni
    // de quel compte de service, ce qui décide de la correction côté IAM.
    if (compteFirebase) console.log('Cache partage : Firestore (' + compteFirebase.project_id + ', compte ' + compteFirebase.client_email + ').');
    const ageCachePrecedent = compteFirebase ? await (async () => {
      try {
        const jeton = await cacheFirestore.jetonAcces(compteFirebase, fetch);
        const a = await require('../web/js/cache-firestore.js').lireAnnonce({ projectId: compteFirebase.project_id, apiKey: '' },
          (url) => fetch(url.replace(/\?key=$/, ''), { headers: { Authorization: 'Bearer ' + jeton } }));
        return a && a.updated_at ? Date.now() - new Date(a.updated_at).getTime() : null;
      } catch (_) { return null; }
    })() : null;
    if (ageCachePrecedent !== null) {
      const min = Math.round(ageCachePrecedent / 60000);
      const attendu = 30;
      console.log('Cadence réelle : ' + min + ' min depuis la publication précédente'
        + ' (cadence demandée : ' + attendu + ' min).');
      if (min > attendu * 2) {
        console.log('  Au-delà du double de la cadence demandée : les déclenchements planifiés'
          + ' sont jetés par GitHub, et le cache a été périmé pendant ' + (min - 40) + ' min.');
      }
    } else {
      console.log('Cadence réelle : aucune publication précédente lisible (première collecte ?).');
    }

    // Orchestration explicite (voir checkCollectorSession, volontairement
    // minimal côté client) : detectProxy() -> doCollect(). Ne PAS chaîner
    // publierCollectePartagee() à l'intérieur de cet evaluate : si
    // doCollect() n'a pas fini dans les temps (rate-limit proxy, voir plus
    // haut), on veut quand même publier l'instantané PARTIEL déjà présent
    // dans ALL plutôt que de tout perdre sur un timeout.
    // Flux lus avant la collecte (voir precharger). Les recherches Google News
    // et les passerelles RSSHub ne sont pas préchargées.
    const adresses = await page.evaluate(() => SRCS.map((s) => s.rss).filter(Boolean));
    const bilanLecture = await precharger(process.env.DIAG_SANS_LECTURE ? [] : adresses.filter((u) => !/news\.google\.|rsshub/i.test(u)));
    console.log('Lecture préalable : ' + bilanLecture.lus + '/' + bilanLecture.demandes + ' flux lus.');

    const collecte = page.evaluate(async () => {
      await detectProxy();
      await doCollect();
    });
    let collecteComplete = true;
    try {
      await Promise.race([
        collecte,
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), fenetreCollecteMs())),
      ]);
    } catch (e) {
      collecteComplete = false;
      console.log('Collecte non terminée sous ' + Math.round(fenetreCollecteMs() / 60000) + ' min (proxys probablement rate-limités) — publication du résultat PARTIEL déjà accumulé.');
      // Mesure d'effet du plafond : combien de sources etaient traitees a
      // l'arret. C'est CE nombre qui dit si une minute de plus sert.
      try {
        const av = await page.evaluate(() => (typeof window.COLLECTE_AVANCEMENT === 'object' && window.COLLECTE_AVANCEMENT) || null);
        if (av) console.log('  Sources terminées à l\'arrêt : ' + av.terminees + '/' + av.total);
      } catch (_) {}
      // La collecte continue en tâche de fond dans la page tant que le
      // navigateur reste ouvert (Promise.race n'annule pas le perdant) —
      // sans effet indésirable puisqu'on ferme le navigateur juste après
      // avoir lu/publié l'instantané courant de ALL.
    }

    // Publication sur Firestore : le job relit le cache en place, la page le
    // fusionne avec ALL (fusionnerCachePartage), puis Node l'ecrit. Lecture impossible (reseau, jeton) : on
    // n'ecrit PAS — publier ALL seul ecraserait la couverture accumulee des
    // cycles precedents (voir fusionnerCachePartage).
    let publicationExterne = { ok: false, raison: 'FIREBASE_SERVICE_ACCOUNT absent : rien a publier ailleurs que sur Firestore' };
    // Traductions françaises des actus (a.tr), reprises par la Présentation 1 :
    // un titre déjà traduit pour l'écran ne coûte pas une seconde requête.
    let memoireTraductions = null;
    if (secretFirebase) {
      try {
        if (!compteFirebase) throw new Error('FIREBASE_SERVICE_ACCOUNT illisible ou d\'un autre projet que la page');
        const copie = require('./lib/copie-cache').copieCache(compteFirebase);
        const existant = await cacheFirestore.lireCache(compteFirebase, fetch, { copie });
        let fusionnes = await page.evaluate((existants) => {
          if (!Array.isArray(ALL) || !ALL.length) return null;
          return fusionnerCachePartage(existants, ALL);
        }, existant ? existant.articles : []);
        if (!fusionnes) throw new Error('Aucun article dans ALL');
        // Traduction FR et EN des titres et chapôs, rangée dans chaque article
        // (a.tr) : chaque visiteur la lit sans appeler aucun service (voir
        // scripts/lib/traduction-actus.js). Best-effort et bornée : un échec
        // ou un budget épuisé ne bloque jamais la publication, le passage
        // suivant reprend la suite (les traductions faites sont reprises).
        try {
          const textes = [...new Set(fusionnes.flatMap((a) => [a && a.title, a && a.analysis]).filter((t) => typeof t === 'string' && t))];
          const det = await page.evaluate((liste) => {
            if (typeof langueSure !== 'function') return null;
            const aff = (t) => (typeof _trTexteAffichable === 'function' ? _trTexteAffichable(t) : t);
            return {
              langues: liste.map((t) => langueSure(aff(t)) || (detectLangue(aff(t)) === 'other' ? 'other' : null)),
              resumeMax: typeof EXTRAIT_MAX_CARACTERES === 'number' ? EXTRAIT_MAX_CARACTERES + 40 : 320,
            };
          }, textes);
          if (det) {
            const langues = new Map(textes.map((t, i) => [t, det.langues[i]]));
            const echeanceEnv = Number(process.env.COLLECTE_ECHEANCE_EPOCH || 0) * 1000;
            const echeance = Math.max(Date.now() + 45 * 1000,
              Math.min(Date.now() + TRAD_ACTUS_MAX_MS, echeanceEnv ? echeanceEnv - 60 * 1000 : Infinity));
            // Traducteur hors ligne (25/11/2026), installé par le workflow :
            // sans lui (ou sans modèle), les services en ligne seuls, comme
            // avant. Démarrage borné à 60 s : les modèles viennent du cache.
            const local = process.env.TRADUCTEUR_LOCAL === '0' ? null
              : await demarrerTraducteurLocal({ delaiDemarrageMs: 60 * 1000 }).catch(() => null);
            let st;
            try {
              st = await traduireActus(fusionnes, { existants: existant ? existant.articles : [], langues, resumeMax: det.resumeMax, echeance, traducteurLocal: local, moteurFr: (local && local.moteurs && local.moteurs.fr) || null });
            } finally {
              if (local) local.arreter();
            }
            memoireTraductions = memoireTraductionsActus(fusionnes);
            // La page doit connaître les traductions du passage : le bulletin n'affiche que du français.
            await page.evaluate((arts) => { if (typeof semerTraductionsArticles === 'function') semerTraductionsArticles(arts); }, fusionnes).catch(() => {});
            console.log('Traduction des actus (FR/EN) : ' + st.repris + ' reprise(s), ' + st.traduits + ' nouvelle(s), '
              + st.echecs + ' échec(s), ' + (st.locaux || 0) + ' hors ligne' + (local ? '' : ' (traducteur hors ligne absent)') + ', '
              + st.reportes + ' reportée(s) au passage suivant, ' + st.requetes + ' requête(s), '
              + (st.infideles || 0) + ' infidèle(s) refusée(s), ' + (st.infidelesRetirees || 0) + ' infidèle(s) retirée(s) du cache.');
          }
        } catch (e) {
          console.warn('::warning::Traduction des actus non faite : ' + ((e && e.message) || e));
        }
        // Second repli des doublons, sur les titres TRADUITS (19/12/2026) : le
        // repli de fusionnerCachePartage passe avant la traduction, si bien
        // qu'un même fait arrivé ce passage en deux langues restait en double
        // jusqu'au passage suivant (42 paires dans le cache publié à 17 h 05,
        // contre 115 avant la mise en ligne). Best-effort : en cas d'échec, le
        // cache est publié tel quel, comme avant.
        try {
          const avantRepli = fusionnes.length;
          const replies = await page.evaluate((arts) => {
            if (typeof dedupliquerArticles !== 'function') return null;
            const r = dedupliquerArticles(arts);
            // Même fait sous plusieurs pays (23/12/2026) : repéré sur les titres
            // traduits aussi, pour la vue « tous pays » du Flux.
            if (typeof marquerDoublonsEntrePays === 'function') marquerDoublonsEntrePays(r);
            return r;
          }, fusionnes);
          if (Array.isArray(replies) && replies.length && replies.length <= avantRepli) {
            fusionnes = replies;
            console.log('Doublons repliés après traduction : ' + (avantRepli - replies.length) + '.');
          }
        } catch (e) {
          console.warn('::warning::Second repli des doublons non fait : ' + ((e && e.message) || e));
        }
        // Heure de première vue (20/12/2026, scripts/lib/premiere-vue.js) :
        // mesure du délai entre publication et arrivée dans SentiqS.
        try {
          const nv = require('./lib/premiere-vue').marquerPremiereVue(fusionnes, existant ? existant.articles : [], Date.now());
          const d = require('../web/js/noyau.js').delaiCollecte(fusionnes, Date.now());
          console.log('Première vue notée : ' + nv + ' actu(s) neuve(s)' + (d ? ' ; délai médian publication → SentiqS sur 24 h : ' + d.medianeMin + ' min (' + d.n + ' actus)' : '') + '.');
        } catch (e) {
          console.warn('::warning::Première vue non notée : ' + ((e && e.message) || e));
        }
        // Dernière annonce carburant de chaque pays (25/12/2026) : gardée jusqu'à
        // la suivante, même quand l'actu a quitté la fenêtre du cache.
        try {
          const V3 = require('../web/js/v3.js');
          const cands = fusionnes.filter((a) => a && V3.estCarburant(a.title));
          const noms = await page.evaluate((ids) => ids.map((i) => (typeof srcName === 'function' ? srcName(i) : '')), cands.map((a) => a.primary));
          const fichier = path.join(RACINE_HISTORIQUE, 'carburant.json');
          const ancien = fs.existsSync(fichier) ? JSON.parse(fs.readFileSync(fichier, 'utf8')) : {};
          const neuf = V3.majCarburant(ancien, cands.map((a, i) => Object.assign({}, a, { media: noms[i] })));
          const texte = JSON.stringify(neuf, null, 1) + '\n';
          if (!fs.existsSync(fichier) || fs.readFileSync(fichier, 'utf8') !== texte) fs.writeFileSync(fichier, texte);
          console.log('Carburant : ' + Object.keys(neuf).length + ' pays avec une annonce.');
        } catch (e) {
          console.warn('::warning::Actus carburant non enregistrées : ' + ((e && e.message) || e));
        }
        const pubFs = await cacheFirestore.ecrireCache(compteFirebase, fusionnes, fetch, { precedent: existant });
        console.log('Cache Firestore publié : ' + pubFs.nbArticles + ' articles, ' + pubFs.parts
          + ' morceau(x), ' + Math.round(pubFs.octets / 1024) + ' Ko (emplacement ' + pubFs.emplacement + ').');
        publicationExterne = { ok: true, nbArticles: pubFs.nbArticles };
        // Tête du cache (collecte_partagee/tete) : ce qu'un nouvel appareil lit
        // en premier pour afficher les actus sans attendre le cache complet
        // (voir selectionnerTete, web/js/cache-firestore.js). Best-effort : sans
        // elle, la page lit le cache complet, comme avant.
        try {
          const tete = commun.selectionnerTete(fusionnes);
          const pubTete = await cacheFirestore.ecrireCache(compteFirebase, tete, fetch, { cle: commun.CLE_TETE, maintenant: pubFs.updated_at });
          console.log('Tête du cache publiée : ' + pubTete.nbArticles + ' articles, ' + Math.round(pubTete.octets / 1024) + ' Ko.');
        } catch (e) {
          console.warn('::warning::Tête du cache non publiée : ' + ((e && e.message) || e));
        }
        // Agenda partagé (collecte_partagee/agenda), best-effort : un échec ici
        // ne fait pas tomber la publication du cache d'actus, qui a réussi.
        try {
          const ag = await page.evaluate(() => ({
            lignes: typeof lignesAgendaPartagee === 'function' ? lignesAgendaPartagee(ALL) : [],
            maxAgeMs: typeof AGENDA_MAX_AGE === 'number' ? AGENDA_MAX_AGE : 7 * 24 * 3600 * 1000,
          }));
          const agExistant = await cacheFirestore.lireCache(compteFirebase, fetch, { cle: 'agenda' });
          const agenda = fusionnerAgenda(agExistant ? agExistant.articles : [], ag.lignes, Date.now(), ag.maxAgeMs);
          const pubAg = await cacheFirestore.ecrireCache(compteFirebase, agenda, fetch, { cle: 'agenda' });
          console.log('Agenda Firestore publié : ' + pubAg.nbArticles + ' entrée(s) (' + ag.lignes.length + ' de ce passage).');
        } catch (e) {
          console.warn('::warning::Agenda Firestore non publié : ' + ((e && e.message) || e));
        }
        // Rendu de l'Agenda (collecte_partagee, clé « agenda_rendu », 19/12/2026) :
        // ce que le module Agenda affiche, pour les abonnements « Synchroniser
        // avec Google Agenda » (scripts/flux-agenda.js). Best-effort.
        try {
          const rendu = await page.evaluate(async () =>
            (typeof agendaRenduPourAbonnements === 'function') ? await agendaRenduPourAbonnements() : []);
          if (Array.isArray(rendu) && rendu.length) {
            const pubRendu = await cacheFirestore.ecrireCache(compteFirebase, rendu, fetch, { cle: 'agenda_rendu' });
            console.log('Rendu de l\'Agenda publié pour les abonnements : ' + pubRendu.nbArticles + ' entrée(s).');
          } else {
            console.warn('::warning::Rendu de l\'Agenda vide : abonnements non mis à jour ce passage.');
          }
        } catch (e) {
          console.warn('::warning::Rendu de l\'Agenda non publié : ' + ((e && e.message) || e));
        }
      } catch (e) {
        publicationExterne = { ok: false, raison: 'publication Firestore a echoue : ' + (e && e.message || e) };
      }
    }

    // La raison d'etre UNIQUE de ce job est de garder le cache partage a jour
    // pour tous les visiteurs : la publication doit REELLEMENT reussir, sinon
    // le run echoue bruyamment (une donnee perimee presentee comme a jour est
    // un facteur de risque grave pour un outil de surete).
    const resultat = await page.evaluate(async (pubExterne) => {
      if (!Array.isArray(ALL) || !ALL.length) return { ok: false, raison: 'Aucun article dans ALL' };
      if (!pubExterne || !pubExterne.ok) return { ok: false, raison: 'publication du cache a echoue : ' + ((pubExterne && pubExterne.raison) || 'raison inconnue') };
      return { ok: true, nbArticles: pubExterne.nbArticles, bestProxy: String(typeof bestProxy !== 'undefined' ? bestProxy : '?') };
    }, publicationExterne);

    // ── COUVERTURE DE LA COLLECTE ────────────────────────────────────────
    // Un run vert disait seulement « N articles publiés ». Il ne disait pas
    // combien de sources avaient répondu, ni quels pays étaient repartis les
    // mains vides — or c'est exactement ce qui distingue une collecte saine
    // d'une collecte à moitié rate-limitée qui publie quand même. La santé
    // par source vivait dans le localStorage du navigateur et personne, hors
    // ce navigateur, ne pouvait la lire.
    //
    // Mesuré dans un evaluate SÉPARÉ, exécuté même quand la publication a
    // échoué : c'est précisément là que le détail a le plus de valeur.
    // Deux mesures DISTINCTES, et c'est tout l'interet de ce bloc.
    //
    // Premiere version de ce rapport : elle ne comptait que les sources
    // presentes dans ALL, en croyant mesurer l'accessibilite. Or ALL est
    // filtre a 12 h et dedoublonne (voir « Separation stricte » dans
    // web/SentiqS_Web.html) : elle mesurait donc la FRAICHEUR. Un media
    // national qui n'a rien publie depuis douze heures y apparaissait comme
    // une source en echec — et vingt-neuf petits pays comme « muets », alors
    // que leurs sites repondaient normalement. Conclusion fausse tiree d'un
    // chiffre juste.
    //
    //   joignables / en echec  -> la source a-t-elle REPONDU ? (SRC_HEALTH,
    //                             alimente par recordSrcOk/recordSrcFail)
    //   article frais          -> a-t-elle publie quelque chose depuis 12 h ?
    //
    // Seule la premiere dit si la collecte fonctionne. La seconde varie
    // legitimement avec l'heure et la taille du pays.
    const couverture = await page.evaluate((debutRun) => {
      const vide = {
        sourcesTotal: 0, joignables: 0, enEchec: 0, tentees: 0,
        sourcesAvecArticleFrais: 0, paysTotal: 0, paysAvecArticleFrais: 0,
        paysSansArticleFrais: [], enVeille: 0, mesurable: false,
      };
      try {
        if (!Array.isArray(ALL)) return vide;
        const sourcesTotal = (typeof SRCS !== 'undefined' && Array.isArray(SRCS)) ? SRCS.length : 0;
        const paysConnus = (typeof PAYS_INFO !== 'undefined') ? Object.keys(PAYS_INFO) : [];

        // Accessibilite. Le job seme desormais SRC_HEALTH depuis la memoire
        // du run precedent (voir plus haut, page.addInitScript) : SANS le
        // filtrage sur debutRun, les succes/echecs d'un run anterieur
        // seraient recomptes ici. Seule une source RE-touchee pendant CE
        // cycle avance son lastOk/lastFail au-dela de debutRun ; une entree
        // seedee et jamais re-tentee ce cycle-ci reste donc exclue des deux
        // compteurs, comme avant l'introduction de cette memoire.
        const sante = (typeof SRC_HEALTH !== 'undefined') ? Object.values(SRC_HEALTH) : [];
        const joignables = sante.filter((h) => h && (h.lastOk || 0) >= debutRun).length;
        const enEchec = sante.filter((h) => h && (h.lastFail || 0) >= debutRun && (h.lastOk || 0) < debutRun).length;

        // Fraicheur.
        const avecArticle = new Set(ALL.map((a) => a && a.primary).filter(Boolean));
        const paysFrais = new Set(ALL.map((a) => a && a.cy).filter((c) => c && c !== 'INT'));

        const enVeille = (typeof SRC_FAIL_THRESHOLD !== 'undefined')
          ? sante.filter((h) => h && (h.fails || 0) >= SRC_FAIL_THRESHOLD).length
          : 0;

        return {
          sourcesTotal,
          joignables,
          enEchec,
          tentees: joignables + enEchec,
          sourcesAvecArticleFrais: avecArticle.size,
          paysTotal: paysConnus.length,
          paysAvecArticleFrais: paysFrais.size,
          paysSansArticleFrais: paysConnus.filter((c) => !paysFrais.has(c)),
          enVeille,
          mesurable: sante.length > 0,
        };
      } catch (_) { return vide; }
    }, debutRun);

    // ── MÉMOIRE INTER-RUNS ────────────────────────────────────────────────
    // Relit SRC_HEALTH / PROXY_HEALTH_PAYS tels que CE cycle les a laissés
    // (enrichis par la mémoire du run précédent puis mis à jour par
    // detectProxy()/doCollect() ci-dessus) et les réécrit dans le cache
    // GitHub Actions (voir scripts/lib/sante-collecte.js) pour le prochain
    // run. Volontairement séparé du bloc ARCHIVE ci-dessous : cette mémoire
    // n'est qu'un bonus d'efficacité de collecte, jamais une dépendance —
    // son échec ne doit jamais faire tomber un run qui a, par ailleurs, réussi.
    try {
      const santeActuelle = await page.evaluate(() => ({
        srcHealth: (typeof SRC_HEALTH === 'object' && SRC_HEALTH) || {},
        proxyHealthPays: (typeof PROXY_HEALTH_PAYS === 'object' && PROXY_HEALTH_PAYS) || {},
      }));
      santeCollecte.ecrireSante(RACINE_CACHE_SANTE, santeActuelle);
      if (process.env.DIAG_SOURCES) {
        const niv = await page.evaluate(() => CYS.filter((c) => c.code !== 'INT').map((c) => c.code + ':' + calcAlertScore(c.code).key));
        console.log('DIAG niveaux | ' + niv.join(' '));
      }
      if (process.env.DIAG_SOURCES) {
        const etat = await page.evaluate(() => SRCS.map((x) => ({ id: x.id, rss: x.rss,
          h: SRC_HEALTH[x.id] || null, st: typeof SRC_ST[x.id] === 'object' ? SRC_ST[x.id].cnt : SRC_ST[x.id] || null })));
        etat.forEach((e) => console.log('DIAG source | ' + e.id + ' | ' + (e.h ? (e.h.fails ? 'ECHEC ' + e.h.lastReason : 'ok ' + e.st) : 'jamais lue ' + e.st) + ' | ' + e.rss));
      }
      console.log('  Mémoire inter-runs sauvegardée : '
        + santeCollecte.compterCles(santeActuelle.srcHealth) + ' source(s), '
        + santeCollecte.compterCles(santeActuelle.proxyHealthPays) + ' combinaison(s) pays:proxy.');
    } catch (e) {
      console.warn('  Mémoire inter-runs : non sauvegardée (' + ((e && e.message) || e) + ')');
    }

    // ── ARCHIVE DES NIVEAUX ──────────────────────────────────────────────
    // Le cache partage expire a six heures et rien ne lui survit : jusqu'ici
    // le produit ne pouvait montrer qu'un etat, jamais une trajectoire, et
    // aucune question de qualite ne pouvait etre tranchee autrement qu'en
    // disant « il faudrait compter sur plusieurs cycles ». Personne ne
    // comptait.
    //
    // On interroge la page APRES la collecte : les niveaux enregistres
    // incluent donc le live du jour, ce qui est precisement ce qui bouge.
    // scripts/tableau-niveaux.js, lui, coupe le reseau volontairement pour
    // mesurer le plancher fige — ce sont deux mesures differentes, et
    // melanger les deux archives n'aurait aucun sens.
    //
    // Le calcul n'est pas reimplemente ici : c'est calcAlertScore de la page
    // qui repond, comme partout ailleurs dans ce depot.
    try {
      // L'avis officiel du FCDO est un témoin de la confiance (voir
      // lectureAvisOfficiel dans le noyau) : attendre qu'il soit lu, sinon
      // l'archive dirait une autre confiance que l'écran.
      await page.evaluate(() => (typeof chargerAvisOfficiels === 'function' ? chargerAvisOfficiels() : null)).catch(() => null);
      const niveaux = await page.evaluate(() => {
        if (typeof calcAlertScore !== 'function' || typeof CYS === 'undefined') return null;
        return CYS.filter((c) => c && c.code && c.code !== 'all').map((c) => {
          const s = calcAlertScore(c.code);
          const d = (s && s.debug) || {};
          return {
            code: c.code, nom: c.name, niveau: s && s.key, total: s && s.total,
            verifies: d.verifies, facteurs: d.specials,
            live: d.liveApplique, historique: d.historiqueApplique,
            confiance: s && s.confiance && s.confiance.cle,
          };
        });
      });

      if (!niveaux || !niveaux.length) {
        // Ne jamais ecrire un instantane vide : il occuperait la journee et
        // empecherait le passage suivant d'en ecrire un bon.
        console.warn('  Archive : la page n\'a pas rendu de niveaux — rien enregistre pour aujourd\'hui.');
      } else {
        const jour = historique.jourUTC(Date.now());
        const inst = historique.construireInstantane({
          jour, commit: process.env.GITHUB_SHA || null, pays: niveaux,
        });
        const ecrit = historique.ecrireInstantane(RACINE_HISTORIQUE, inst);
        if (ecrit) {
          const serie = historique.construireSerie(historique.lireSerie(RACINE_HISTORIQUE));
          fs.writeFileSync(path.join(RACINE_HISTORIQUE, 'serie.json'), JSON.stringify(serie) + '\n');
          console.log('  Archive : instantane du ' + jour + ' ecrit (' + inst.pays.length
            + ' pays), serie sur ' + serie.jours.length + ' jour(s).');
        } else {
          console.log('  Archive : le ' + jour + ' est deja couvert — le premier passage du jour fait foi.');
        }

        // ── SORTIE D'ALERTE ────────────────────────────────────────────
        // Le produit detectait, affichait, et s'arretait la. Une
        // notification navigateur ne part que si quelqu'un a l'onglet
        // ouvert : c'est-a-dire pas la nuit, pas le week-end, pas quand
        // elle sert. L'envoi part donc d'ici, ou le job voit chaque cycle.
        //
        // Voir scripts/lib/alerte-sortante.js pour le raisonnement complet.
        // Sans WEBHOOK_ALERTES, tout ce bloc est un calcul a vide : on
        // journalise ce qui SERAIT parti, ce qui permet de regler le bruit
        // avant de brancher un canal.
        const cheminEtat = path.join(RACINE_HISTORIQUE, 'dernier-signale.json');
        let etat = {};
        try {
          if (fs.existsSync(cheminEtat)) etat = JSON.parse(fs.readFileSync(cheminEtat, 'utf8'));
        } catch (_) { etat = {}; }   // etat illisible : on repart de zero, donc silencieux

        // Seuil du flash : marron/rouge partout, orange pour les pays pilotes
        // (voir filtrerFlash). L'etat, lui, avance sur TOUS les mouvements.
        const mouvement = alerteSortante.filtrerFlash(alerteSortante.changements(etat, inst));
        const noms = {};
        for (const n of niveaux) if (n && n.code) noms[n.code] = n.nom || n.code;
        const message = alerteSortante.construireMessage(mouvement, { jour, noms });

        if (!message) {
          console.log('  Alerte : aucun changement au-dessus du seuil du flash depuis le dernier signalement'
            + (mouvement.descentes ? ' (' + mouvement.descentes + ' amelioration(s))' : '')
            + (mouvement.sousSeuil ? ' (' + mouvement.sousSeuil + ' montee(s) sous le seuil)' : '') + '.');
        } else if (!process.env.WEBHOOK_ALERTES && !process.env.GITHUB_TOKEN) {
          console.log('  Alerte : ' + mouvement.montees.length
            + ' aggravation(s) — aucun canal configure (WEBHOOK_ALERTES absent). Message qui serait parti :');
          message.text.split('\n').forEach((l) => console.log('    | ' + l));
        } else {
          // Webhook s'il est configure, sinon ticket GitHub « Flash surete »
          // (e-mail de GitHub au proprietaire, sans secret) : 22/11/2026.
          message.text.split('\n').forEach((l) => console.log('    | ' + l));
          const envoi = await alerteSortante.diffuser(message, process.env);
          console.log('  Alerte : ' + mouvement.montees.length + ' aggravation(s) — '
            + (envoi.ok ? 'envoyee (' + envoi.canal + ').' : 'NON envoyee (' + envoi.raison + ').'));
          if (!envoi.ok) console.warn('::warning::Sortie d\'alerte en echec : ' + envoi.raison);
        }

        // L'etat avance meme sans canal configure : sinon, le jour ou l'on
        // en branche un, il deverserait d'un coup tout l'historique des
        // mouvements accumules.
        fs.writeFileSync(cheminEtat,
          JSON.stringify(alerteSortante.etatSuivant(etat, inst), null, 1) + '\n');

        // ── BULLETIN QUOTIDIEN DES 54 PAYS ──────────────────────────────
        // Decision du 20/10/2026 : un bulletin par jour pour le responsable
        // surete, Cote d'Ivoire d'abord. Etendu aux 54 pays le 13/11/2026
        // (demande de YORO). Ecrit par le premier passage a partir de 6 h
        // GMT, sous web/bulletins/ (servi par Pages), avec un index des 54.
        // Le pays pilote est annonce seul ; les autres en une ligne. Voir
        // scripts/lib/bulletin.js.
        {
          const serie = historique.construireSerie(historique.lireSerie(RACINE_HISTORIQUE));
          const resumesAutres = [];
          let ecrits = 0;
          // Filtre « hors sûreté » du rapport mensuel, pour le bulletin aussi (25/12/2026).
          await page.evaluate(() => (typeof chargerScriptLocal === 'function' ? chargerScriptLocal('js/presentation-1.js', 'SentiqPresentation1') : null)).catch(() => {});
          const lireAVenir = aVenirBorne();
          for (const cy of bulletin.paysAEcrire()) {
            try {
              if (!bulletin.doitEcrire(RACINE_BULLETINS, cy, jour, Date.now())) continue;
              const donnees = await page.evaluate((c) => (typeof donneesBulletinPays === 'function' ? donneesBulletinPays(c) : null), cy);
              if (!donnees) { console.warn('  Bulletin ' + cy + ' : la page ne fournit pas donneesBulletinPays.'); continue; }
              donnees.aVenir = await lireAVenir(cy, () => page.evaluate((c) => (typeof SentiqV3 === 'undefined' ? [] : SentiqV3.aVenirPays(c, 7)), cy));
              const genereMs = Date.now();
              bulletin.ecrire(RACINE_BULLETINS, donnees, { jour, genereMs, serie });
              bulletin.mettreAJourIndex(RACINE_BULLETINS, donnees, jour, genereMs);
              ecrits++;
              if (!bulletin.PAYS_PILOTES.includes(cy)) { resumesAutres.push(bulletin.resumeBulletin(donnees, jour, genereMs)); continue; }
              const annonce = bulletin.messageAnnonce(donnees, jour);
              if (!process.env.WEBHOOK_ALERTES) {
                console.log('  Bulletin ' + cy + ' ecrit — aucun canal configure. Message qui serait parti :');
                annonce.text.split('\n').forEach((l) => console.log('    | ' + l));
              } else {
                const envoiB = await alerteSortante.envoyer(process.env.WEBHOOK_ALERTES, annonce);
                console.log('  Bulletin ' + cy + ' ecrit et ' + (envoiB.ok ? 'annonce.' : 'NON annonce (' + envoiB.raison + ').'));
              }
            } catch (e) {
              console.warn('  Bulletin ' + cy + ' : non ecrit (' + ((e && e.message) || e) + ')');
            }
          }
          if (ecrits) console.log('  Bulletins : ' + ecrits + ' ecrit(s) ce passage.');
          const resume = bulletin.messageResume(resumesAutres, jour);
          if (resume) {
            try {
              if (!process.env.WEBHOOK_ALERTES) {
                console.log('  Bulletins pays — aucun canal configure. Message qui serait parti :');
                resume.text.split('\n').forEach((l) => console.log('    | ' + l));
              } else {
                const envoiR = await alerteSortante.envoyer(process.env.WEBHOOK_ALERTES, resume);
                console.log('  Bulletins pays ' + (envoiR.ok ? 'annonces.' : 'NON annonces (' + envoiR.raison + ').'));
              }
            } catch (e) {
              console.warn('  Bulletins pays : annonce en echec (' + ((e && e.message) || e) + ')');
            }
          }
        }

        // ── INSTANTANÉ POUR LES BULLETINS PROGRAMMÉS (14/11/2026) ────────
        // Les bulletins programmés partent à l'heure choisie par chaque
        // utilisateur, par un autre job (envoi-bulletins.yml, sans
        // navigateur). Il lui faut ce que la page sait de chaque pays : on
        // l'écrit à chaque passage, en UN document Firestore (aucun commit :
        // l'archive n'en a pas besoin). Un échec ne touche à rien d'autre ;
        // l'envoi retombe alors sur le dernier bulletin quotidien.
        if (compteFirebase) {
          try {
            const codes = bulletin.paysAEcrire();
            const pays = await page.evaluate((cs) => {
              if (typeof resumeBulletinProgramme !== 'function') return null;
              const o = {};
              cs.forEach((c) => { try { o[c] = resumeBulletinProgramme(c); } catch (e) { /* pays ignoré */ } });
              return o;
            }, codes);
            if (pays) {
              const corps = { genere: new Date().toISOString(), pays };
              const b64 = require('node:zlib').gzipSync(Buffer.from(JSON.stringify(corps), 'utf8'), { level: 9 }).toString('base64');
              const jetonI = await cacheFirestore.jetonAcces(compteFirebase, fetch);
              await require('./lib/firestore-rest').client(compteFirebase.project_id, jetonI, fetch)
                .ecrire('bulletins_instantanes/courant', { d: b64, genere: corps.genere, nb: Object.keys(pays).length });
              console.log('  Instantané des bulletins programmés : ' + Object.keys(pays).length + ' pays (' + b64.length + ' car.).');
            }
          } catch (e) {
            console.warn('  Instantané des bulletins programmés non écrit (' + ((e && e.message) || e) + ')');
          }
        }

        // ── ALERTES APPLI FERMÉE (20/12/2026) ────────────────────────────
        // Audit face aux grands outils : aucune alerte n'arrivait quand
        // l'appli était fermée. Chaque nouveau FLASH ou ALERTE part ici en
        // notification (Firebase Cloud Messaging, gratuit), avec les
        // réglages de chaque compte. Voir scripts/lib/alertes-push.js. Un
        // échec ne touche à rien d'autre du passage.
        if (compteFirebase) {
          try {
            const alertesPush = await page.evaluate(() => (typeof alertesPourPush === 'function' ? alertesPourPush() : null));
            if (Array.isArray(alertesPush)) {
              const push = require('./lib/alertes-push');
              const jetonP = await cacheFirestore.jetonAcces(compteFirebase, fetch);
              const jetonFcm = await cacheFirestore.jetonAcces(compteFirebase, fetch, push.PORTEE_FCM);
              await push.envoyer({
                fsc: require('./lib/firestore-rest').client(compteFirebase.project_id, jetonP, fetch),
                projet: compteFirebase.project_id, jetonFcm, alertes: alertesPush, fetchFn: fetch,
                journal: (l) => console.log(l),
              });
            }
          } catch (e) {
            console.warn('  Alertes appli fermée non envoyées (' + ((e && e.message) || e) + ')');
          }
        }

        // ── RAPPORT MENSUEL GRSCI ───────────────────────────────────────
        // Demande du 20/10/2026 : « Faits marquants en Côte d'Ivoire » et
        // « Dynamiques régionales » dans la forme du modèle d'octobre 2024,
        // Le cumul du mois est tenu à chaque passage ; le document, lui, ne
        // s'écrit qu'à la demande depuis le 27/11/2026 (voir plus bas).
        try {
          // Cumul du mois, à CHAQUE passage : le rapport du 24 lit ce que la
          // collecte a vu depuis le 1er, pas seulement la fenêtre de 36 h
          // (relecture du 23/10/2026 : deux faits ivoiriens pour un mois).
          const mois = jour.slice(0, 7);
          // Les deux premiers jours du mois, le relevé remonte au 1er du mois
          // écoulé : les faits de ses dernières heures complètent son cumul
          // avant sa dernière réécriture (rapportsAActualiser).
          const depuis = rapportGrsci.moisPrecedent(jour);
          const debutReleve = Date.parse((Number(jour.slice(8, 10)) <= 2 ? depuis : mois) + '-01T00:00:00Z');
          const paysGrsci = ['CI'].concat(rapportGrsci.PAYS_REGIONAUX);
          // Budget : traductions et photos s'arrêtent à l'échéance du passage
          // (passage n° 1141 tué par sa garde, voir limiteGrsciMs). Le rapport,
          // lui, est toujours écrit avec ce qui a été obtenu.
          const limiteGrsci = limiteGrsciMs(process.env.COLLECTE_ECHEANCE_EPOCH, Date.now());
          const dansBudget = () => Date.now() < limiteGrsci;
          const TRAD_DELAI_MS = 15000;
          let horsBudget = 0;
          // Le relevé couvre les 54 pays depuis le 25/11/2026 : une
          // Présentation 1 filtrée (un pays, une région d'Afrique) se compose
          // dans le module Rapports à partir de ce cumul. Traductions et
          // rapport mensuel restent sur leur périmètre (paysGrsci) : le budget
          // du passage ne s'étend pas.
          let paysReleve = paysGrsci;
          try {
            const tous = await page.evaluate(() => (typeof PAYS_INFO === 'object') ? Object.keys(PAYS_INFO).filter((c) => /^[A-Z]{2}$/.test(c) && c !== 'INT') : []);
            if (Array.isArray(tous) && tous.length >= paysGrsci.length) paysReleve = paysGrsci.concat(tous.filter((c) => !paysGrsci.includes(c)));
          } catch (e) { /* relevé restreint au périmètre du rapport */ }
          const releve = {};
          for (const cy of paysReleve) {
            releve[cy] = await page.evaluate(([c, d]) => (typeof faitsMoisPays === 'function') ? faitsMoisPays(c, d) : [], [cy, debutReleve]);
          }
          if (Number(jour.slice(8, 10)) <= 2) faitsGrsci.cumuler(RACINE_GRSCI, depuis, releve);
          const cumul = faitsGrsci.cumuler(RACINE_GRSCI, mois, releve);
          // Faits déjà versés : rattachés de nouveau avec la règle courante
          // (audit du 15/11/2026 : enlèvement dans l'État de Niger compté au
          // Niger). Chaque déplacement est écrit dans le journal.
          try {
            const plats = [];
            Object.entries(cumul.pays || {}).forEach(([cy, l]) => l.forEach((f) => plats.push({ cy, titre: f.titre, resume: f.resume, source: f.source })));
            const nouveaux = await page.evaluate((liste) => (typeof paysDuFaitCumule === 'function') ? liste.map((f) => paysDuFaitCumule(f, f.cy)) : null, plats);
            if (Array.isArray(nouveaux)) {
              const parCle = new Map(plats.map((f, i) => [f.cy + '|' + f.titre, nouveaux[i]]));
              const deplaces = faitsGrsci.reattribuer(cumul, (f, cy) => parCle.get(cy + '|' + f.titre));
              deplaces.forEach((d) => console.log('  Présentation 1 : fait rattaché de ' + d.de + ' à ' + d.vers + ' — ' + d.titre));
              if (deplaces.length) faitsGrsci.ecrireCumul(RACINE_GRSCI, cumul);
            }
          } catch (e) { console.warn('::warning::Rattachement des faits du mois non revu : ' + ((e && e.message) || e)); }
          // Lieu de survenance relu avec la règle courante (22/12/2026) : la
          // note de risques et la Présentation 1 imprimaient encore « Lieu :
          // Man » pour l'accident de Sanhouman, versé avant le correctif du
          // 21/12. Une capitale posée par défaut ne vaut pas un lieu.
          try {
            const plats = [];
            Object.entries(cumul.pays || {}).forEach(([cy, l]) => l.forEach((f) => plats.push({ cy, titre: f.titre, resume: f.resume || '' })));
            const villes = await page.evaluate((liste) => (typeof detectGeo === 'function')
              ? liste.map((f) => { const g = detectGeo(f.cy, f.titre + ' ' + f.resume, f.titre); return g && !g.estime && g.ville ? g.ville : ''; })
              : null, plats);
            if (Array.isArray(villes)) {
              let n = 0, i = 0;
              Object.entries(cumul.pays || {}).forEach(([, l]) => l.forEach((f) => {
                const v = villes[i++];
                if ((f.ville || '') !== v) { if (v) f.ville = v; else delete f.ville; n++; }
              }));
              if (n) { console.log('  Présentation 1 : ' + n + ' lieu(x) de survenance relu(s)'); faitsGrsci.ecrireCumul(RACINE_GRSCI, cumul); }
            }
          } catch (e) { console.warn('::warning::Lieux des faits du mois non relus : ' + ((e && e.message) || e)); }
          // Classement courant rejoué sur les faits déjà versés (audit du
          // 27/11/2026 : une piqûre de scorpion restait en « politique » tout
          // le mois). Catégorie toujours, niveau seulement par une règle qui
          // l'abaisse expressément (voir scripts/reclasser-cumul.js).
          try {
            const reclasses = require('./reclasser-cumul').reclasserCumul(cumul);
            if (reclasses.length) {
              console.log('  Présentation 1 : ' + reclasses.length + ' fait(s) du mois reclassé(s) par la règle courante');
              faitsGrsci.ecrireCumul(RACINE_GRSCI, cumul);
            }
          } catch (e) { console.warn('::warning::Classement des faits du mois non revu : ' + ((e && e.message) || e)); }
          // Un même article ne figure qu'une fois dans le cumul, d'un pays à
          // l'autre aussi (audit du 26/11/2026).
          try {
            const retires = faitsGrsci.retirerDoublonsEntrePays(cumul, 'CI');
            retires.forEach((d) => console.log('  Présentation 1 : doublon retiré de ' + d.de + ' (gardé à ' + d.garde + ') — ' + d.titre));
            if (retires.length) faitsGrsci.ecrireCumul(RACINE_GRSCI, cumul);
          } catch (e) { console.warn('::warning::Doublons du mois non revus : ' + ((e && e.message) || e)); }
          // Une seule langue dans un document du groupe : les titres en
          // anglais, portugais ou arabe sont traduits en français par la
          // chaîne de la page, une fois, et le titre traduit est gardé dans
          // le cumul. Plafonné par passage : le reste attend le suivant.
          let aTraduire = 0;
          let titresTraduits = 0;
          // Les 54 pays depuis le 27/11/2026 : le composeur de la Présentation 1
          // couvre toute l'Afrique, et un titre non traduit en est écarté (une
          // seule langue par document). Les pays du rapport du job d'abord.
          const paysATraduire = [...new Set([...paysGrsci, ...Object.keys(cumul.pays || {})])];
          for (const cy of paysATraduire) {
            for (const f of (cumul.pays[cy] || [])) {
              // Entrées versées avant le 27/10/2026 (premier cumul, PR #125) :
              // sans langue notée, elles ne seraient jamais traduites.
              if ((!f.langue || f.langue === 'other') && !f.titreFr) {
                try { f.langue = await page.evaluate((t) => (typeof detectLangue === 'function') ? detectLangue(t) : null, f.titre); } catch (e) { /* passage suivant */ }
                if ((!f.langue || f.langue === 'other') && ressembleAnglais(f.titre)) f.langue = 'en';
                // Repli sur le texte (faits-grsci.langueTexte) : portugais, espagnol, anglais sans indice.
                if (!f.langue || f.langue === 'other') { const l = faitsGrsci.langueTexte(f.titre, f.langue); if (l && l !== 'other') f.langue = l; }
              }
              if (!f.titreFr && memoireTraductions) {
                const connu = memoireTraductions.get(cleMemoireTraduction('fr', f.titre));
                if (connu && connu.trim() !== f.titre.trim()) { f.titreFr = faitsGrsci.nettoyerTitre(connu); titresTraduits++; continue; }
              }
              if (f.titreFr || !['en', 'pt', 'ar', 'es'].includes(f.langue) || aTraduire >= 120) continue;
              if (!dansBudget()) { horsBudget++; continue; }
              aTraduire++;
              try {
                // Traduit par Node, pas par la page : depuis le runner, la chaîne
                // de la page ne rendait rien (passage n° 1142, voir traduction-job.js).
                const fr = await avecDelai(traduireJob(f.titre, f.langue), TRAD_DELAI_MS);
                if (typeof fr === 'string' && fr.trim() && fr.trim() !== f.titre.trim()) { f.titreFr = faitsGrsci.nettoyerTitre(fr); titresTraduits++; }
              } catch (e) { /* le passage suivant réessaiera */ }
            }
          }
          faitsGrsci.ecrireCumul(RACINE_GRSCI, cumul);
          const total = paysGrsci.reduce((n, cy) => n + ((cumul.pays[cy] || []).length), 0);
          console.log('  Présentation 1 : ' + total + ' faits cumules pour ' + mois + ' (' + aTraduire + ' titres soumis a traduction, ' + titresTraduits + ' traduits'
            + (horsBudget ? ', ' + horsBudget + ' reportes au passage suivant faute de temps' : '') + ').');

          // La Présentation 1 ne s'écrit plus d'elle-même (YORO, 27/11/2026 :
          // « Ne pas faire Présentation 1 automatique, mais plutôt à la
          // demande »). Le cumul ci-dessus continue d'être tenu à chaque
          // passage : c'est la matière du composeur du module Rapports. Le
          // document du job ne s'écrit que sur lancement manuel
          // (rapport_mensuel = vrai, GRSCI_FORCER=1), pour le mois en cours ou
          // pour celui que donne RAPPORT_MOIS (AAAA-MM, un mois clos est écrit
          // jusqu'à son dernier jour). Un test refuse le retour de
          // rapportsAActualiser ici.
          const aEcrire = [];
          if (process.env.GRSCI_FORCER === '1') {
            const demande = /^\d{4}-\d{2}$/.test(process.env.RAPPORT_MOIS || '') ? process.env.RAPPORT_MOIS : mois;
            const finDemande = demande === mois ? jour
              : new Date(Date.UTC(Number(demande.slice(0, 4)), Number(demande.slice(5, 7)), 0)).toISOString().slice(0, 10);
            if (demande <= mois) aEcrire.push({ mois: demande, fin: finDemande });
          }
          // Identité d'envoi saisie au lancement manuel : retenue pour le mois
          // (voir fixerEmetteurMois). Rien de saisi : SentiqS par défaut, et le
          // journal le dit.
          if (process.env.GRSCI_FORCER === '1') {
            const saisie = rapportGrsci.fixerEmetteurMois(RACINE_GRSCI, aEcrire.length ? aEcrire[0].mois : mois, {
              identite: process.env.RAPPORT_IDENTITE, signature: process.env.RAPPORT_SIGNATURE, logo: process.env.RAPPORT_LOGO,
            });
            if (!saisie) console.warn('  Présentation 1 : aucune identité d\'envoi précisée au lancement — émetteur par défaut.');
          }
          for (const { mois: moisR, fin } of aEcrire) {
            const PptxGenJS = require('pptxgenjs');
            const cumulR = moisR === mois ? cumul : faitsGrsci.lireCumul(RACINE_GRSCI, moisR);
            const lire = async (cy) => {
              const d = await page.evaluate((c) => (typeof donneesBulletinPays === 'function') ? donneesBulletinPays(c) : null, cy);
              return d ? Object.assign(d, { faits: faitsGrsci.faitsDuMois(cumulR, cy, d.nom) }) : null;
            };
            const ci = await lire('CI');
            const regionaux = [];
            for (const cy of rapportGrsci.PAYS_REGIONAUX) { const d = await lire(cy); if (d) regionaux.push(d); }
            if (!ci) { console.warn('  Présentation 1 : la page ne fournit pas donneesBulletinPays.'); }
            else {
              // Faits marquants rédigés (demande du 23/10/2026) et, depuis le
              // 14/11/2026, TOUTES les actus du rapport (une fiche chacune) :
              // leurs chapôs en français, et la photo de la source. Les rédigés
              // passent d'abord : si le budget s'épuise, ce sont les fiches qui
              // attendent le passage suivant. Ce qui est trouvé est reporté
              // dans le cumul (par adresse d'article) pour ne pas être cherché
              // de nouveau au passage suivant.
              const marquants = rapportGrsci.faitsMarquants(ci, regionaux);
              const illustres = rapportGrsci.faitsIllustres(ci, regionaux);
              const parUrl = new Map();
              Object.values(cumulR.pays || {}).forEach((l) => l.forEach((x) => { if (x.url) parUrl.set(x.url, x); }));
              let chapos = 0;
              for (const f of illustres) {
                // Une fiche ne montre que le premier extrait : inutile de
                // traduire les autres.
                const extraits = (f.extraits || []).filter((e) => e && e.resume);
                for (const e of (marquants.includes(f) ? extraits : extraits.slice(0, 1))) {
                  const entree = e.url ? parUrl.get(e.url) : null;
                  if (entree && entree.resumeFr) { e.resume = entree.resumeFr; e.fr = true; continue; }
                  const connu = memoireTraductions && memoireTraductions.get(cleMemoireTraduction('fr', e.resume));
                  if (connu) { e.resume = faitsGrsci.nettoyerTitre(connu); e.fr = true; if (entree) entree.resumeFr = e.resume; continue; }
                  if (!dansBudget()) continue;
                  try {
                    const lg = await page.evaluate((t) => (typeof detectLangue === 'function') ? detectLangue(t) : 'fr', e.resume);
                    if (lg === 'fr') { e.fr = true; continue; }
                    if (!['en', 'pt', 'ar'].includes(lg)) continue;
                    const fr = await avecDelai(traduireJob(e.resume, lg), TRAD_DELAI_MS);
                    if (typeof fr === 'string' && fr.trim() && fr.trim() !== e.resume.trim()) {
                      e.resume = faitsGrsci.nettoyerTitre(fr);
                      e.fr = true;
                      if (entree) entree.resumeFr = e.resume;
                      chapos++;
                    }
                  } catch (err) { /* chapô gardé dans sa langue : le passage suivant réessaiera */ }
                }
              }
              // Plus de texte dans l'actu (25/11/2026) : le début de l'article,
              // lu sur sa page (au plus 650 caractères, courte citation
              // attribuée, voir texte-article.js). Gardé dans le cumul par
              // adresse : une page n'est lue qu'une fois dans le mois. Son
              // og:image est posée sur le fait au passage, illustrer() ne relit
              // donc pas la même page. Un texte dans une autre langue est
              // traduit ; non traduit, il n'est pas cité (rediger()).
              // Règle presse du 18/12/2026 (web/js/regle-presse.js) : la page de
              // l'article n'est plus lue (ni texte ni image). Le code reste pour
              // l'historique ; reglePresse.LECTURE_PAGE_ARTICLE le coupe.
              const lues = !reglePresse.LECTURE_PAGE_ARTICLE ? 0 : await photosGrsci.lireDebuts(illustres, {
                limiteMs: limiteGrsci,
                connu: (u) => { const x = parUrl.get(u); return x && x.texte ? { texte: x.texteFr || x.texte, fr: !!x.texteFr } : null; },
                garder: (u, t) => { const x = parUrl.get(u); if (x) x.texte = t; },
              });
              let textesTraduits = 0;
              for (const f of illustres) {
                for (const e of (f.extraits || []).slice(0, 2)) {
                  if (!e.long || e.longFr || !['en', 'pt', 'ar'].includes(e.langue)) continue;
                  const entree = parUrl.get(e.url);
                  if (!dansBudget()) break;
                  try {
                    const fr = await avecDelai(traduireJob(e.long, e.langue), TRAD_DELAI_MS);
                    if (typeof fr === 'string' && fr.trim() && fr.trim() !== e.long.trim()) {
                      e.long = faitsGrsci.nettoyerTitre(fr); e.longFr = true; textesTraduits++;
                      if (entree) entree.texteFr = e.long;
                    }
                  } catch (err) { /* cité au passage suivant, une fois traduit */ }
                }
              }
              console.log('  Présentation 1 : ' + lues + ' pages d\'article lues pour leur début, ' + textesTraduits + ' textes traduits.');
              // Photos ramenées à 1 000 px en JPEG par le navigateur déjà ouvert
              // (audit du 15/11/2026 : 45 Mo pour le rapport de novembre).
              const reduirePhoto = async (buf, largeur) => {
                const b64 = await page.evaluate(async ([donnees, l]) => {
                  const octets = Uint8Array.from(atob(donnees), (c) => c.charCodeAt(0));
                  const bmp = await createImageBitmap(new Blob([octets]));
                  const k = Math.min(1, l / bmp.width);
                  const c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k));
                  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
                  g.drawImage(bmp, 0, 0, c.width, c.height);
                  const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.8 });
                  const t = new Uint8Array(await blob.arrayBuffer());
                  let s = ''; for (let i = 0; i < t.length; i += 32768) s += String.fromCharCode.apply(null, t.subarray(i, i + 32768));
                  return btoa(s);
                }, [buf.toString('base64'), largeur]);
                return { data: Buffer.from(b64, 'base64') };
              };
              // Aucune photo d'un média n'est copiée dans un document (règle presse).
              const avecPhoto = !reglePresse.PHOTOS_DANS_DOCUMENTS ? 0 : await photosGrsci.illustrer(illustres, undefined, limiteGrsci, reduirePhoto);
              illustres.forEach((f) => (f.liens || []).forEach((l) => { const x = parUrl.get(l.url); if (x && f.img && !x.img) x.img = f.img; }));
              faitsGrsci.ecrireCumul(RACINE_GRSCI, cumulR);
              console.log('  Présentation 1 : ' + illustres.length + ' actus (' + marquants.length + ' rédigées), ' + avecPhoto + ' avec photo, ' + chapos + ' chapôs traduits.');
              const emetteur = rapportGrsci.emetteurDuMois(RACINE_GRSCI, moisR);
              console.log('  Présentation 1 : émetteur « ' + emetteur.identite + ' »' + (emetteur.logo ? ', avec logo' : ', sans logo') + (emetteur.precise ? ' (précisé pour ' + moisR + ')' : ' (par défaut)') + '.');
              const chemin = await rapportGrsci.ecrire(RACINE_GRSCI, PptxGenJS, { jour: fin, ci, regionaux, emetteur });
              console.log('  Présentation 1 : rapport ecrit — ' + chemin + ' (' + regionaux.length + ' pays regionaux).');
              // Le même rapport en Word : vrais textes et tableaux modifiables.
              // Son échec ne doit pas faire perdre le PowerPoint déjà écrit.
              try {
                const cheminWord = await rapportGrsciWord.ecrireWord(RACINE_GRSCI, require('docx'), { jour: fin, ci, regionaux, emetteur });
                console.log('  Présentation 1 : version Word ecrite — ' + cheminWord);
              } catch (e) {
                console.warn('  Présentation 1 : version Word non ecrite (' + ((e && e.message) || e) + ')');
              }
            }
          }
        } catch (e) {
          console.warn('  Présentation 1 : rapport non ecrit (' + ((e && e.message) || e) + ')');
        }
      }
    } catch (e) {
      // L'archive est un bonus : son echec ne doit jamais faire tomber une
      // collecte qui a, elle, reussi.
      console.warn('  Archive : non ecrite (' + ((e && e.message) || e) + ')');
    }

    const pct = (n, d) => (d > 0 ? Math.round((n / d) * 100) : 0);
    const tauxJoignables = pct(couverture.joignables, couverture.tentees);

    const lignesCouverture = [
      'ACCESSIBILITÉ — sources ayant répondu : ' + couverture.joignables + '/' + couverture.tentees
        + ' tentées (' + tauxJoignables + ' %), sur ' + couverture.sourcesTotal + ' déclarées',
      'FRAÎCHEUR — sources ayant publié depuis 12 h : ' + couverture.sourcesAvecArticleFrais
        + ', couvrant ' + couverture.paysAvecArticleFrais + '/' + couverture.paysTotal + ' pays',
      'Sources en veille (échecs répétés) : ' + couverture.enVeille,
      'Interception directe : ' + statsInterception.direct_ok + '/' + statsInterception.intercepte
        + ' requêtes servies sans proxy public, ' + statsInterception.repli_proxy + ' repli.',
      'Mémoire inter-runs chargée au départ : ' + nbSrcPrecedent + ' source(s), '
        + nbProxyPaysPrecedent + ' combinaison(s) pays:proxy — alimente meilleurProxyPourPays().',
    ];
    if (couverture.paysSansArticleFrais.length) {
      // Formule prudente : un pays sans actualité fraîche n'est pas un pays
      // injoignable. Beaucoup de petits pays n'ont rien à publier en 12 h.
      lignesCouverture.push('Pays sans actualité de moins de 12 h : '
        + couverture.paysSansArticleFrais.join(', '));
    }
    lignesCouverture.forEach(l => console.log('  ' + l));

    // ── ALERTE COUVERTURE : PAYS SANS ACTUALITE ──────────────────────────
    // Ce qui precede (lignesCouverture) est journalise a CHAQUE cycle mais
    // seulement dans les journaux GitHub Actions — voir
    // scripts/lib/alerte-couverture.js pour la mesure qui justifie ce bloc
    // et la raison de ne PAS alerter sur couverture.enVeille. Meme canal,
    // meme etat persiste a cote de l'archive que l'alerte de niveau
    // ci-dessus ; en son propre fichier pour rester independant d'elle (un
    // echec ici ne doit pas empecher son ecriture, ni l'inverse).
    try {
      const cheminEtatCouverture = path.join(RACINE_HISTORIQUE, 'couverture-signalee.json');
      let etatCouverture = null;
      try {
        if (fs.existsSync(cheminEtatCouverture)) etatCouverture = JSON.parse(fs.readFileSync(cheminEtatCouverture, 'utf8'));
      } catch (_) { etatCouverture = null; }   // etat illisible : on repart de zero, donc silencieux si rien n'a change

      const messageCouverture = alerteCouverture.construireMessage(couverture.paysSansArticleFrais, etatCouverture);

      if (!messageCouverture) {
        console.log('  Alerte couverture : ensemble des pays sans actualite inchange depuis le dernier signalement.');
      } else if (!process.env.WEBHOOK_ALERTES) {
        console.log('  Alerte couverture : ' + couverture.paysSansArticleFrais.length
          + ' pays sans actualite — aucun canal configure (WEBHOOK_ALERTES absent). Message qui serait parti :');
        messageCouverture.text.split('\n').forEach((l) => console.log('    | ' + l));
      } else {
        const envoiCouverture = await alerteSortante.envoyer(process.env.WEBHOOK_ALERTES, messageCouverture);
        console.log('  Alerte couverture : '
          + (envoiCouverture.ok ? 'envoyee.' : 'NON envoyee (' + envoiCouverture.raison + ').'));
        if (!envoiCouverture.ok) console.warn('::warning::Sortie d\'alerte couverture en echec : ' + envoiCouverture.raison);
      }

      fs.writeFileSync(cheminEtatCouverture,
        JSON.stringify(alerteCouverture.etatSuivant(couverture.paysSansArticleFrais), null, 1) + '\n');
    } catch (e) {
      // Meme raisonnement que l'archive : ce bloc ne doit jamais faire
      // tomber une collecte qui, elle, a reussi.
      console.warn('  Alerte couverture : non evaluee (' + ((e && e.message) || e) + ')');
    }

    // ── SEUILS MINIMUM DE LA VEILLE (27/12/2026) ─────────────────────────
    try {
      const cheminVeille = path.join(RACINE_HISTORIQUE, 'veille-signalee.json');
      const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) { return null; } };
      const avis = lireJson(path.join(RACINE_HISTORIQUE, 'avis-officiels.json'));
      const mesure = veilleFraicheur.mesurer({
        avisLu: avis && avis.lu, pays: bulletin.paysAEcrire(),
        faitsParPays: require('./lib/incidents-verifies').lireCumuls(path.join(RACINE_HISTORIQUE, '..', 'rapports', 'mensuel')),
      });
      mesure.manques.forEach((m) => console.warn('::warning::Veille sous le seuil : ' + m.texte));
      const message = veilleFraicheur.construireMessage(mesure, lireJson(cheminVeille));
      // L'état n'avance que si le message est parti : un seuil franchi ne se perd pas.
      if (message) {
        const envoi = await alerteSortante.diffuser(message, process.env);
        console.log('  Veille : ' + (envoi.ok ? 'signalée (' + envoi.canal + ').' : 'non signalée (' + envoi.raison + ').'));
        if (envoi.ok) fs.writeFileSync(cheminVeille, JSON.stringify({ cle: mesure.manques.map((m) => m.cle).join(',') }) + '\n');
      }
    } catch (e) {
      console.warn('  Veille : seuils non évalués (' + ((e && e.message) || e) + ')');
    }

    // Seuil d'alerte. Il ne porte QUE sur l'accessibilité : la fraîcheur varie
    // légitimement avec l'heure et la taille du pays, et un seuil posé dessus
    // serait rouge en permanence ou jamais — inutile dans les deux cas.
    //
    // Pas de ligne de base historique pour calibrer finement : on se limite
    // donc à ce qui est vrai quel que soit le régime habituel — si quatre
    // sources sur cinq réellement tentées échouent, quelque chose est cassé.
    const verdict = evaluerAccessibilite(
      couverture,
      process.env.SEUIL_JOIGNABLES_PCT ? Number(process.env.SEUIL_JOIGNABLES_PCT) : undefined
    );
    if (!verdict.ok) {
      console.error('\n✗ ' + verdict.message);
      process.exitCode = 1;
    } else if (verdict.code === 'non_mesurable') {
      console.log('  (' + verdict.message + ')');
    }

    // Résumé lisible sur la page du run, sans avoir à ouvrir les journaux.
    ecrireResumeActions([
      '### Couverture de la collecte',
      '',
      '| Mesure | Valeur |',
      '|---|---|',
      '| **Sources ayant répondu** | ' + couverture.joignables + ' / ' + couverture.tentees
        + ' tentées (' + tauxJoignables + ' %) |',
      '| Sources ayant publié depuis 12 h | ' + couverture.sourcesAvecArticleFrais + ' |',
      '| Pays avec une actualité fraîche | ' + couverture.paysAvecArticleFrais + ' / ' + couverture.paysTotal + ' |',
      '| Sources en veille | ' + couverture.enVeille + ' |',
      '| Requêtes sans proxy public | ' + statsInterception.direct_ok + ' / ' + statsInterception.intercepte + ' |',
      '| Écart depuis la publication précédente | '
        + (ageCachePrecedent === null ? 'inconnu' : Math.round(ageCachePrecedent / 60000) + ' min (demandé : 30 min)') + ' |',
      '| Mémoire inter-runs chargée au départ | ' + nbSrcPrecedent + ' source(s), '
        + nbProxyPaysPrecedent + ' combinaison(s) pays:proxy |',
      '',
      couverture.paysSansArticleFrais.length
        ? '**Pays sans actualité de moins de 12 h :** ' + couverture.paysSansArticleFrais.join(', ')
          + '\n\n_Un pays sans actualité fraîche n\'est pas un pays injoignable : la ligne'
          + ' « sources ayant répondu » ci-dessus est la seule qui dise si la collecte fonctionne._'
        : 'Tous les pays connus ont une actualité de moins de 12 h.',
    ].join('\n'));

    if (!resultat.ok) {
      console.error('Échec :', resultat.raison);
      process.exitCode = 1;
    } else {
      console.log(
        (collecteComplete ? 'Collecte complète publiée avec succès — ' : 'Collecte PARTIELLE publiée avec succès — ') +
        resultat.nbArticles + ' articles (proxy: ' + resultat.bestProxy + ').'
      );
    }
  } catch (e) {
    console.error('Erreur pendant la collecte planifiée :', e && e.message ? e.message : e);
    process.exitCode = 1;
  } finally {
    if (erreursPage.length) {
      console.warn('Erreurs JS détectées sur la page :', JSON.stringify(erreursPage));
    }
    // Fermeture bornee puis sortie explicite (20/11/2026) : passages 1239 a
    // 1243, le cache etait publie mais le processus restait vivant 17 min de
    // plus (requetes et minuteries encore en attente) jusqu'a l'annulation
    // du job, archive et bulletins compris. Le travail utile est fini ici.
    await Promise.race([
      browser.close().catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, 30000).unref()),
    ]);
  }
  process.exit(process.exitCode || 0);
})();
