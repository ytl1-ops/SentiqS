// Données gardées sur l'appareil (28/12/2026, YORO : « fiches pays pas à
// jour, données à garder en mémoire en permanence à l'ouverture »).
// La copie gardée est rendue tout de suite ; la version du site est relue en
// arrière-plan et, si elle a changé, la page est prévenue. Sans Cache API (ou
// au premier passage), lecture réseau ordinaire.
(function (racine, fabrique) {
  const m = fabrique();
  if (typeof module === 'object' && module.exports) module.exports = m;
  else racine.lireGarde = m.creerLecteurGarde(racine);
})(typeof self !== 'undefined' ? self : this, function () {
  const NOM = 'sentiqs-donnees-v1';
  function creerLecteurGarde(env) {
    return async function lireGarde(url, surChangement) {
      let magasin = null, garde = null;
      try { magasin = await env.caches.open(NOM); garde = await magasin.match(url); } catch (_) {}
      const reseau = env.fetch(url, { cache: 'no-cache' }).then(async r => {
        if (magasin && r.ok) {
          try {
            const texte = await r.clone().text();
            const avant = garde ? await garde.clone().text() : null;
            if (avant !== texte) {
              await magasin.put(url, new env.Response(texte, { headers: { 'Content-Type': 'application/json' } }));
              if (avant !== null && surChangement) env.setTimeout(surChangement, 0);
            }
          } catch (_) { /* place pleine : la lecture reste servie */ }
        }
        return r;
      });
      if (!garde) return reseau;
      reseau.catch(() => {});
      return garde.clone();
    };
  }
  return { NOM, creerLecteurGarde };
});
