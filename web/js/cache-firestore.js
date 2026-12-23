// ═══════════════════════════════════════════════════════════════════════════
//  SentiqS — cache d'actus partagé sur Firestore (étape 2 de FIREBASE.md)
//
//  Le projet Supabase a dépassé son quota de transfert le 27/10/2026 (402,
//  « exceed_egress_quota ») : chaque visiteur relisait 1,4 Mo de JSON à chaque
//  ouverture, et le cache partagé ne se rafraîchissait plus pour personne.
//
//  Firestore plafonne un document à 1 Mo. Le cache est donc :
//    · sérialisé en JSON, compressé (gzip) puis encodé en base64 — une chaîne,
//      environ cinq à huit fois plus petite que le JSON ;
//    · découpé en morceaux de PARTIE_MAX caractères, chacun dans son document
//      `collecte_partagee/global_<emplacement>_<n>` ;
//    · annoncé par un document `collecte_partagee/global` (updated_at, nombre
//      de morceaux, emplacement courant). Deux emplacements, « a » et « b » :
//      l'écriture remplit celui qui n'est PAS annoncé, puis bascule l'annonce.
//      Un visiteur qui lit pendant une publication voit donc l'ancien cache
//      entier, jamais un mélange de deux versions.
//
//  Ce fichier est la partie commune : la page (lecture, via l'API REST, sans
//  SDK) et le job de collecte (Node, qui y ajoute l'écriture, voir
//  scripts/lib/cache-firestore-ecriture.js). Aucune clé privée ici : la lecture
//  est publique (firebase/firestore.rules), seule l'écriture passe par le
//  compte de service du workflow.
// ═══════════════════════════════════════════════════════════════════════════
(function (global) {
  'use strict';

  var COLLECTION = 'collecte_partagee';
  var ID_ANNONCE = 'global';
  // Un document Firestore pèse 1 048 576 octets au plus, champs et nom
  // compris : 700 000 caractères ASCII laissent une large marge.
  var PARTIE_MAX = 700000;
  var CLE_LOCALE = 'sentiq_cache_firestore';

  function racine(cfg) {
    return 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg.projectId)
      + '/databases/(default)/documents/' + COLLECTION;
  }
  // `cle` désigne le jeu de données : 'global' pour le cache d'actus (défaut),
  // 'agenda' pour l'agenda partagé (01/11/2026, même format, même collection).
  function cleDe(cfg) { return (cfg && cfg.cle) || ID_ANNONCE; }
  function idPartie(emplacement, n, cle) { return (cle || ID_ANNONCE) + '_' + emplacement + '_' + n; }

  function decouper(texte, taille) {
    var t = taille || PARTIE_MAX, parts = [];
    for (var i = 0; i < texte.length; i += t) parts.push(texte.slice(i, i + t));
    return parts.length ? parts : [''];
  }

  // Valeurs typées de l'API REST -> valeurs simples.
  function valeur(champ) {
    if (!champ) return undefined;
    if ('stringValue' in champ) return champ.stringValue;
    if ('integerValue' in champ) return Number(champ.integerValue);
    if ('timestampValue' in champ) return champ.timestampValue;
    return undefined;
  }

  function base64VersOctets(b64) {
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
    var bin = global.atob(b64), o = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i);
    return o;
  }

  // base64 gzip -> articles. Navigateur : DecompressionStream ; Node : zlib.
  function decoder(b64) {
    var octets = base64VersOctets(b64);
    if (typeof DecompressionStream === 'function' && typeof Response === 'function') {
      var flux = new Response(new Blob([octets]).stream().pipeThrough(new DecompressionStream('gzip')));
      return flux.text().then(function (t) { return JSON.parse(t); });
    }
    try {
      var zlib = require('node:zlib');
      return Promise.resolve(JSON.parse(zlib.gunzipSync(Buffer.from(octets)).toString('utf8')));
    } catch (e) { return Promise.reject(e); }
  }

  function lireJson(fetchFn, url, entetes) {
    return fetchFn(url, entetes ? { headers: entetes } : undefined).then(function (r) {
      if (r.status === 404) return null;
      // Le message de Firestore dit QUI refuse : « Missing or insufficient
      // permissions » = règles (lecture publique) ; « Permission denied on
      // resource project » ou « … has not been used » = IAM ou API du compte de
      // service. Sans lui, le 403 du 01/11/2026 ne se distinguait pas.
      if (!r.ok) {
        return Promise.resolve(typeof r.json === 'function' ? r.json() : null).catch(function () { return null; }).then(function (d) {
          var m = d && d.error && d.error.message;
          throw new Error('Firestore HTTP ' + r.status + (m ? ' : ' + m : ''));
        });
      }
      return r.json();
    });
  }

  // Lit l'annonce seule (un document de quelques octets) : suffit à savoir si
  // le cache a changé, et son âge, sans transférer les morceaux.
  function lireAnnonce(cfg, fetchFn, entetes) {
    return lireJson(fetchFn, racine(cfg) + '/' + cleDe(cfg) + '?key=' + encodeURIComponent(cfg.apiKey), entetes)
      .then(function (d) {
        if (!d || !d.fields) return null;
        var f = d.fields;
        var a = {
          updated_at: valeur(f.updated_at), parts: valeur(f.parts),
          emplacement: valeur(f.emplacement), nb: valeur(f.nb),
          v: valeur(f.v), o: valeur(f.o), deltas: lireDeltas(valeur(f.deltas)),
        };
        return (a.updated_at && a.parts > 0 && (a.emplacement === 'a' || a.emplacement === 'b')) ? a : null;
      });
  }

  function lireMorceaux(cfg, fetchFn, annonce, entetes) {
    var demandes = [];
    for (var n = 0; n < annonce.parts; n++) {
      demandes.push(lireJson(fetchFn, racine(cfg) + '/' + idPartie(annonce.emplacement, n, cleDe(cfg))
        + '?key=' + encodeURIComponent(cfg.apiKey), entetes));
    }
    return Promise.all(demandes).then(function (docs) {
      return docs.map(function (d) {
        var v = d && d.fields ? valeur(d.fields.d) : undefined;
        if (typeof v !== 'string') throw new Error('morceau du cache illisible');
        return v;
      }).join('');
    });
  }

  // ── Différences entre deux publications (23/12/2026) ─────────────────────
  // YORO : « pas de cache pouvant permettre à des millions d'utilisateurs de se
  // connecter ». Le cache pèse 3,3 Mo (6 600 actus) et il est republié toutes
  // les 16 min : chaque onglet ouvert le retéléchargeait EN ENTIER, alors que
  // 5 à 35 actus sont neuves par passage. Le plan gratuit donne 10 Go de sortie
  // Firestore par mois, soit environ 100 téléchargements complets par jour.
  // Désormais le job publie aussi la différence avec la publication précédente
  // (`global_d<n>`, les NB_DELTAS dernières sont gardées) : un appareil qui a
  // déjà une copie ne télécharge que ce qui a changé. Au moindre doute (chaîne
  // rompue, compte d'actus différent, document écrasé), lecture complète.
  var NB_DELTAS = 12; // environ trois heures de publications

  function lireDeltas(texte) {
    if (typeof texte !== 'string') return [];
    try {
      var l = JSON.parse(texte);
      return Array.isArray(l) ? l.filter(function (e) {
        return e && typeof e.de === 'string' && typeof e.v === 'string' && e.s >= 0 && e.s < NB_DELTAS;
      }) : [];
    } catch (_) { return []; }
  }

  // Ce qui ne compte pas comme un changement : `time` (« il y a 5 min ») et la
  // part « fraîcheur » de l'indice de confiance, que l'appareil recalcule.
  function empreinteArticle(a) {
    var c = {};
    Object.keys(a).forEach(function (k) {
      if (k === 'time') return;
      if (k === '_conf' && a._conf) {
        c._conf = [a._conf.srcScore, a._conf.corroScore, a._conf.statut];
      } else c[k] = a[k];
    });
    return JSON.stringify(c);
  }

  // difference(ancien, nouveau) -> { m: [neufs ou changés], r: [ids retirés] },
  // ou null si une liste n'a pas des identifiants uniques (pas de différence
  // publiable : lecture complète).
  function difference(ancien, nouveau) {
    var avant = new Map(), vus = new Set(), m = [], i, a;
    for (i = 0; i < ancien.length; i++) {
      a = ancien[i];
      if (!a || !a.id || avant.has(a.id)) return null;
      avant.set(a.id, a);
    }
    for (i = 0; i < nouveau.length; i++) {
      a = nouveau[i];
      if (!a || !a.id || vus.has(a.id)) return null;
      vus.add(a.id);
      var o = avant.get(a.id);
      if (!o || empreinteArticle(o) !== empreinteArticle(a)) m.push(a);
    }
    var r = [];
    avant.forEach(function (_, id) { if (!vus.has(id)) r.push(id); });
    return { m: m, r: r };
  }

  function appliquer(ancien, diff) {
    var retires = new Set(diff.r), changes = new Map();
    diff.m.forEach(function (a) { changes.set(a.id, a); });
    var out = [];
    ancien.forEach(function (a) {
      if (retires.has(a.id)) return;
      if (changes.has(a.id)) { out.push(changes.get(a.id)); changes.delete(a.id); } else out.push(a);
    });
    changes.forEach(function (a) { out.push(a); });
    return out;
  }

  // Part « fraîcheur » de l'indice de confiance (même formule que
  // computeConfidence, fenêtre de 36 h) pour les actus reprises de la copie.
  function rafraichirConfiance(articles, maintenant) {
    var t = maintenant || Date.now();
    articles.forEach(function (a) {
      if (!a || !a._conf || !a.pubDate) return;
      var f = Math.max(0, Math.round(30 * (1 - (t - a.pubDate) / 3600000 / 36)));
      a._conf = Object.assign({}, a._conf, { fraicheurScore: f, total: a._conf.srcScore + f + a._conf.corroScore });
    });
    return articles;
  }

  // Suite des différences menant de la version gardée à la version annoncée,
  // ou null s'il faut tout relire (trop vieux, ou plus lourd que la moitié).
  function chaine(annonce, depuis) {
    if (!depuis || !annonce.v || !annonce.deltas || !annonce.deltas.length) return null;
    var suite = [], v = depuis, poids = 0;
    while (v !== annonce.v) {
      var e = null;
      for (var i = annonce.deltas.length - 1; i >= 0; i--) if (annonce.deltas[i].de === v) { e = annonce.deltas[i]; break; }
      if (!e || suite.length >= NB_DELTAS) return null;
      suite.push(e); v = e.v; poids += e.o || 0;
    }
    if (annonce.o && poids > annonce.o / 2) return null;
    return suite;
  }

  function idDelta(cle, slot) { return (cle || ID_ANNONCE) + '_d' + slot; }

  // JSON -> base64 gzip (copie locale après application des différences).
  function encoderLocal(articles) {
    var texte = JSON.stringify(articles);
    if (typeof Buffer !== 'undefined' && typeof require === 'function') {
      return Promise.resolve(require('node:zlib').gzipSync(Buffer.from(texte, 'utf8')).toString('base64'));
    }
    if (typeof CompressionStream !== 'function') return Promise.reject(new Error('compression indisponible'));
    return new Response(new Blob([texte]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer().then(function (b) {
      var o = new Uint8Array(b), s = '';
      for (var i = 0; i < o.length; i += 32768) s += String.fromCharCode.apply(null, o.subarray(i, i + 32768));
      return global.btoa(s);
    });
  }

  function lireParDifferences(cfg, fetchFn, annonce, local, entetes) {
    var suite = local && typeof local.donnees === 'string' ? chaine(annonce, local.v) : null;
    if (!suite) return Promise.resolve(null);
    var cle = cleDe(cfg);
    var lectures = suite.map(function (e) {
      return lireJson(fetchFn, racine(cfg) + '/' + idDelta(cle, e.s) + '?key=' + encodeURIComponent(cfg.apiKey), entetes)
        .then(function (d) {
          var f = d && d.fields;
          if (!f || valeur(f.de) !== e.de || valeur(f.v) !== e.v) throw new Error('différence écrasée');
          return decoder(valeur(f.d));
        });
    });
    return Promise.all([decoder(local.donnees)].concat(lectures)).then(function (tout) {
      var articles = tout.slice(1).reduce(appliquer, tout[0]);
      if (articles.length !== annonce.nb) return null;
      return rafraichirConfiance(articles);
    }).catch(function () { return null; });
  }

  // contenu(cfg, fetchFn, annonce, local) -> { articles, donnees, mode } : la
  // version annoncée, au moindre coût (copie, différences, ou tout).
  function contenu(cfg, fetchFn, annonce, local, entetes) {
    var memeVersion = !!local && typeof local.donnees === 'string' && local.updated_at === annonce.updated_at
      && local.emplacement === annonce.emplacement && (!annonce.v || local.v === annonce.v);
    if (memeVersion) {
      return decoder(local.donnees).then(function (a) {
        return { articles: local.delta && Array.isArray(a) ? rafraichirConfiance(a) : a, donnees: local.donnees, mode: 'copie' };
      });
    }
    return lireParDifferences(cfg, fetchFn, annonce, local, entetes).then(function (a) {
      if (a) return encoderLocal(a).then(function (b64) { return { articles: a, donnees: b64, mode: 'differences' }; });
      return lireMorceaux(cfg, fetchFn, annonce, entetes).then(function (b64) {
        return decoder(b64).then(function (tous) { return { articles: tous, donnees: b64, mode: 'complet' }; });
      });
    });
  }

  function copieLocale(st, cleLocale) {
    return Promise.resolve().then(function () { return st ? st.getItem(cleLocale) : null; })
      .then(function (t) { return JSON.parse(t || 'null'); }).catch(function () { return null; });
  }
  function garder(st, cleLocale, annonce, c) {
    var texte = JSON.stringify({ updated_at: annonce.updated_at, emplacement: annonce.emplacement,
      v: annonce.v, delta: c.mode === 'differences', donnees: c.donnees });
    return Promise.resolve().then(function () { return st.setItem(cleLocale, texte); }).catch(function () { /* quota local : sans conséquence */ });
  }

  // La copie du navigateur va dans IndexedDB : 3 Mo de cache frôlaient les 5 Mo
  // de localStorage, et au-delà rien n'était gardé. Repli sur localStorage.
  var _stockage = null;
  function stockageNavigateur(w) {
    var g = w || global;
    if (_stockage && !w) return _stockage;
    var ls = null; try { ls = g.localStorage; } catch (_) {}
    var idb = null; try { idb = g.indexedDB; } catch (_) {}
    if (!idb) return ls;
    var base = null;
    var ouvrir = function () {
      if (!base) base = new Promise(function (ok, ko) {
        var d = idb.open('sentiq_cache', 1);
        d.onupgradeneeded = function () { d.result.createObjectStore('kv'); };
        d.onsuccess = function () { ok(d.result); };
        d.onerror = d.onblocked = function () { ko(d.error); };
        // Certains navigateurs ne répondent jamais : repli plutôt qu'attente.
        g.setTimeout(function () { ko(new Error('IndexedDB muet')); }, 3000);
      });
      return base;
    };
    var faire = function (mode, fn) {
      return ouvrir().then(function (db) {
        return new Promise(function (ok, ko) {
          var tx = db.transaction('kv', mode), q = fn(tx.objectStore('kv'));
          tx.oncomplete = function () { ok(q.result); };
          tx.onerror = tx.onabort = function () { ko(tx.error); };
        });
      });
    };
    var api = {
      getItem: function (k) {
        return faire('readonly', function (s) { return s.get(k); }).then(function (v) {
          return v || (ls ? ls.getItem(k) : null);
        }, function () { return ls ? ls.getItem(k) : null; });
      },
      setItem: function (k, v) {
        return faire('readwrite', function (s) { return s.put(v, k); }).then(function () {
          if (ls) { try { ls.removeItem(k); } catch (_) {} } // libère l'ancienne copie
        }, function () { if (ls) ls.setItem(k, v); });
      },
    };
    if (!w) _stockage = api;
    return api;
  }

  // lire(cfg, { fetchFn, stockage }) -> { articles, updated_at, inchange? } | null
  //
  // Avec `stockage` (synchrone ou à promesses), la dernière version lue est
  // gardée : si l'annonce n'a pas changé, rien n'est retéléchargé ; si elle a
  // changé, seules les différences le sont quand c'est possible.
  function lire(cfg, options) {
    options = options || {};
    var fetchFn = options.fetchFn || (typeof fetch === 'function' ? fetch.bind(global) : null);
    if (!cfg || !cfg.projectId || !cfg.apiKey || !fetchFn) return Promise.resolve(null);
    var st = options.stockage || null;
    var cleLocale = CLE_LOCALE + (cleDe(cfg) === ID_ANNONCE ? '' : '_' + cleDe(cfg));
    return Promise.all([copieLocale(st, cleLocale), lireAnnonce(cfg, fetchFn, options.entetes)]).then(function (x) {
      var local = x[0], annonce = x[1];
      if (!annonce) return null;
      return contenu(cfg, fetchFn, annonce, local, options.entetes).then(function (c) {
        if (!Array.isArray(c.articles)) return null;
        var fin = st && c.mode !== 'copie' ? garder(st, cleLocale, annonce, c) : Promise.resolve();
        return fin.then(function () {
          return { articles: c.articles, updated_at: annonce.updated_at, inchange: c.mode === 'copie', annonce: annonce, mode: c.mode };
        });
      });
    });
  }

  // lireLocal(cfg, stockage) : la dernière version lue, sans réseau. Sert quand
  // Firestore refuse ou ne répond pas (quota du plan gratuit épuisé : 50 000
  // lectures par jour pour tout le projet). Sans elle, chaque visiteur
  // retombait sur sa propre collecte de ~560 sources à travers des relais
  // publics : exactement la charge que le cache partagé existe pour éviter.
  // Rend { articles, updated_at, inchange:true, degrade:true } ou null.
  function lireLocal(cfg, stockage) {
    var cleLocale = CLE_LOCALE + (cleDe(cfg) === ID_ANNONCE ? '' : '_' + cleDe(cfg));
    return copieLocale(stockage, cleLocale).then(function (local) {
      if (!local || typeof local.donnees !== 'string' || !local.updated_at) return null;
      return decoder(local.donnees).then(function (articles) {
        return Array.isArray(articles) ? { articles: articles, updated_at: local.updated_at, inchange: true, degrade: true } : null;
      });
    }).catch(function () { return null; });
  }

  // ── La « tête » du cache (22/11/2026) ─────────────────────────────────────
  // Demande de YORO : « un délai de chargement des actus très réduit ». Le
  // cache complet pèse ~685 Ko (1 694 articles, passage n° 1252) : sur une 4G
  // lente, plusieurs secondes avant la première actu pour un nouvel appareil.
  // Le job publie donc aussi, sous la clé « tete », un sous-ensemble lu en
  // premier, puis remplacé par le cache complet.
  //
  // Ce que la tête garde, pour que rien de ce qu'affiche l'écran pendant ces
  // quelques secondes ne soit FAUX (un niveau trop bas ou un pays « muet » à
  // tort serait un faux négatif) :
  //  · tout article au-dessus du normal (crit, high, mod) : ce sont les seuls
  //    que getLiveAlertEvents compte, les niveaux d'alerte sont donc identiques ;
  //  · pour chaque pays, ses PAR_PAYS articles les plus récents et son plus
  //    récent d'une source capable d'alerter (score >= 70) : paysMuet() et
  //    paysAveugleAlerte() rendent le même verdict qu'avec le cache complet ;
  //  · tous les articles des pays prioritaires (Côte d'Ivoire, pays pilote) ;
  //  · les RECENTS articles les plus récents, pour la première page du Flux.
  // Seuls les comptes (nombre d'actus) sont plus bas pendant ce temps : la
  // barre d'état le dit.
  var CLE_TETE = 'tete';
  function selectionnerTete(articles, options) {
    var o = options || {};
    var parPays = o.parPays || 3, recents = o.recents || 150;
    var prioritaires = o.prioritaires || ['CI'];
    var liste = (Array.isArray(articles) ? articles : []).filter(function (a) { return a && a.id; });
    var tries = liste.slice().sort(function (x, y) { return (y.pubDate || 0) - (x.pubDate || 0); });
    var garde = {};
    var vusPays = {}, fiablePays = {};
    tries.forEach(function (a, i) {
      var cy = a.cy || '';
      var n = vusPays[cy] || 0;
      if (a.level === 'crit' || a.level === 'high' || a.level === 'mod') garde[a.id] = true;
      if (prioritaires.indexOf(cy) !== -1) garde[a.id] = true;
      if (n < parPays) garde[a.id] = true;
      vusPays[cy] = n + 1;
      if (!fiablePays[cy] && (a.score || 0) >= 70) { fiablePays[cy] = true; garde[a.id] = true; }
      if (i < recents) garde[a.id] = true;
    });
    return liste.filter(function (a) { return garde[a.id]; });
  }

  var api = {
    CLE_TETE: CLE_TETE, selectionnerTete: selectionnerTete, lireLocal: lireLocal,
    COLLECTION: COLLECTION, ID_ANNONCE: ID_ANNONCE, PARTIE_MAX: PARTIE_MAX, CLE_LOCALE: CLE_LOCALE,
    racine: racine, idPartie: idPartie, cleDe: cleDe, decouper: decouper, valeur: valeur,
    decoder: decoder, lireAnnonce: lireAnnonce, lireMorceaux: lireMorceaux, lire: lire,
    NB_DELTAS: NB_DELTAS, difference: difference, appliquer: appliquer, chaine: chaine, contenu: contenu,
    idDelta: idDelta, rafraichirConfiance: rafraichirConfiance, stockageNavigateur: stockageNavigateur,
  };
  global.SentiqCacheFirestore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
