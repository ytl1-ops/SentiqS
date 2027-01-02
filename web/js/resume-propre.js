// LE RÉSUMÉ D'UNE ACTU NE REDIT PAS SON TITRE — partagé depuis le 09/12/2026.
// Audit des rapports du 09/12/2026 (YORO : « il y a des doublons et des actus
// reprises »). Mesuré sur les faits réels de décembre :
// - dans les exports de l'appli (Flux, Alertes, Synthèse, rapport complet), 21
//   actus sur 180 étaient imprimées deux fois de suite : le titre, puis un
//   « résumé » qui le recopiait. Le flux RSS de la source met le titre dans sa
//   description (« Mali Actu - maliactu.net - … Mali Actu <titre> … »), ou le
//   pied de WordPress (« L'article <titre> est apparu en premier sur <site> »),
//   ou un lecteur audio (« Listen to « <titre> » on Spreaker »). La garde
//   existante ne retirait qu'un résumé IDENTIQUE au titre ;
// - dans la Présentation 1, 328 fiches sur 4 715 citaient un extrait qui
//   redisait le titre, et 136 gardaient la mention WordPress en français
//   (sansMentionsDeFlux ne connaissait que « The post … appeared first on »).
// Une seule fonction pour la page et pour le générateur de la Présentation 1 :
// une copie dans chacun divergerait au premier correctif.
// Ce module ne réécrit rien : il RETIRE ce qui répète le titre et les mentions
// techniques des flux. Une phrase du résumé qui ne fait que reprendre une
// partie du titre (cas ordinaire d'un chapô) reste : seul le titre ENTIER est
// retiré.
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.SentiqResume = fabrique();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Mentions ajoutées par les flux, en anglais ET en français.
  function sansMentionsDeFlux(t) {
    return String(t || '')
      // « Armand Hough/File En mars… » (crédit photo) ; « www.site.com » seul.
      .replace(/^\s*\p{Lu}[\p{L}’'.-]+(?: \p{Lu}[\p{L}’'.-]+){0,2}\s?\/\s?(?:File|AFP|Reuters|AP|Getty Images|Supplied|ANA|Independent Newspapers|African News Agency(?: \(ANA\))?)(?!\p{L})\.?\s*/u, '')
      .replace(/(^|\s)(?:https?:\/\/)?www\.[\w.-]+\/?\s*$/i, '')
      // Bandeau du site en tête de chapô (« Mali Actu - maliactu.net - Mali
      // Actualités … Mali Actu <titre> … », 02/01/2027).
      .replace(/^\s*([^-]{3,30}?) - [\w.-]+\.(?:net|com|info|org|sn|ci|ml) - [\s\S]{0,140}?(?:\1|Mali News)\s+/i, '')
      // Mention coupée par le flux avant « appeared first » : après « […] ».
      .replace(/\s*\[(…|\.\.\.)\]\s*(The post|L[’']article)\b[\s\S]*$/i, ' …')
      // Même mention coupée après « … » sans crochets (« … The post Boss LAJ’s
      // January 6 Concert in Limbo… », Agenda exporté du 22/12/2026).
      .replace(/\s*(?:\.{3}|…)\s*(The post|L[’']article)\s[\s\S]*$/i, ' …')
      .replace(/\s*The post\b[\s\S]*?\bappeared first on\b[^.]*\.?/gi, ' ')
      // WordPress en français : « L'article <titre> est apparu en premier sur <site>. »
      // Le négatif « (?!L'article) » garde un « L'article 7 de la Constitution »
      // cité plus haut : seule la dernière mention, celle du pied, est retirée.
      .replace(/\s*L[’']article\s+(?:(?!L[’']article)[\s\S]){0,400}?\best apparu en premier sur\b[^.]*\.?/gi, ' ')
      // Lecteur audio intégré au flux (Studio Kalangou, 08/12/2026) : il
      // recopie le titre entre guillemets, une fois par langue de diffusion.
      .replace(/\s*Listen to «[^»]{0,300}» on Spreaker\.?/gi, ' ')
      .replace(/^\s*Source\s*:[^.]*?(Please refer to the attached file\.?|\.)\s*/i, '')
      .replace(/\s*Please refer to the attached file\.?\s*/gi, ' ')
      // « … lire la suite <titre repris> », « Read more », et la mention de
      // fin traduite (« Le contenu <titre> … », de « O conteúdo … aparece
      // primeiro em ») : vus dans les rapports du 22/12/2026.
      .replace(/\s*(?:lire la suite|lire plus|read more|continue reading|continuer la lecture|leia mais)\b[\s\S]*$/i, ' …')
      .replace(/\s*(?:\.{3}|…)\s*(?:Le contenu|O conte[úu]do|The content|Il contenuto)\b[\s\S]*$/i, ' …')
      .replace(/\s*(?:Le contenu|O conte[úu]do|The content)\b[\s\S]{0,400}?\b(?:aparece primeiro em|apparaît en premier sur|appears? first on|appeared first on)\b[^.]*\.?/gi, ' ')
      // Mention traduite par la machine au milieu d'une phrase (« …, avec The
      // post IP met en garde … est apparu en … », Synthèse du 22/12/2026), ou
      // seule, sans « L'article » (« … frappe de drones est apparu en premier
      // sur Radio Tamazuj. »).
      .replace(/\s*(?:The post|L[’']article)\s[\s\S]{0,400}?\best apparu en\b[\s\S]*$/i, ' …')
      .replace(/[^.!?…]{0,300}\best apparu en premier sur\b[^.]*\.?/gi, ' ')
      .replace(/\s*\[(…|\.\.\.)\]\s*$/, ' …')
      // Bouche-trou posé par parseRSS quand le flux n'a pas de description
      // (12/12/2026 : imprimé 4 fois dans le Flux et les Alertes exportés).
      .replace(/^\s*R[ée]sum[ée] non disponible pour cette actualit[ée]\.?\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Forme comparable d'un caractère : minuscule, sans accent, apostrophes et
  // guillemets typographiques ramenés ; tout le reste (ponctuation, espaces)
  // compte pour un séparateur.
  function plier(c) {
    return c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }
  // Texte plié et table de correspondance vers l'original : on cherche le
  // titre dans la forme pliée, on coupe dans l'original.
  function indexer(s) {
    let plie = '';
    const pos = [];
    let sep = true;
    for (let i = 0; i < s.length; i++) {
      const p = plier(s[i]);
      if (/^[a-z0-9]+$/.test(p)) {
        for (const ch of p) { plie += ch; pos.push(i); }
        sep = false;
      } else if (!sep) {
        plie += ' '; pos.push(i); sep = true;
      }
    }
    return { plie, pos };
  }
  function cle(t) { return indexer(String(t || '')).plie.trim(); }

  // Titre minimal pour être cherché : en dessous, une coïncidence est trop
  // probable (« Mali », « Attaque à Djibo »).
  const TITRE_MIN = 20;
  // Au-delà de cette position, le titre cité est rapporté dans le corps du
  // résumé : on retire l'occurrence seule. En deçà, ce qui précède est un
  // en-tête de site (nom, slogan, rubrique) : on le retire avec le titre.
  const ENTETE_MAX = 220;
  // Un reste plus court n'apporte rien à côté du titre.
  const RESTE_MIN = 25;

  function retirerTitre(texte, titre) {
    const tk = cle(titre);
    if (tk.length < TITRE_MIN) return texte;
    let s = texte;
    for (let tour = 0; tour < 4; tour++) {
      const ix = indexer(s);
      const p = ix.plie.indexOf(tk);
      if (p < 0) break;
      const debut = ix.pos[p];
      const fin = ix.pos[p + tk.length - 1] + 1;
      // Titre cité entre guillemets au fil d'une phrase (« … a déclaré « … » ») :
      // c'est une citation, pas un recopiage du flux ; on n'y touche pas.
      if (/[«"“]\s*$/.test(s.slice(Math.max(0, debut - 3), debut))) break;
      // Ce qui colle au titre : guillemets, parenthèse d'étiquette « (Magazine) ».
      let apres = s.slice(fin).replace(/^\s*(\([^)]{0,30}\))?\s*[»"”’)]?\s*/, '');
      if (debut <= ENTETE_MAX) s = apres;
      else s = s.slice(0, debut).replace(/[\s«"“(:–—-]+$/, '') + ' ' + apres;
      s = s.replace(/^[\s.,;:!?…»"”’)\-–—]+/, '');
    }
    return s;
  }

  /**
   * Le résumé à imprimer sous un titre : mentions des flux retirées, titre
   * retiré s'il y est recopié en entier. `titres` : le titre affiché, et au
   * besoin son original (un résumé non traduit recopie le titre d'origine).
   * Rend '' quand il ne reste rien d'utile.
   */
  function resumeSansTitre(resume, titres) {
    const origine = sansMentionsDeFlux(resume);
    if (!origine) return '';
    const liste = (Array.isArray(titres) ? titres : [titres]).filter(Boolean);
    let s = origine;
    for (const t of liste) s = retirerTitre(s, t);
    s = s.replace(/\s+/g, ' ').trim();
    if (!s) return '';
    const sk = cle(s);
    // Un chapô court de la source reste ; un reste court après retrait du
    // titre n'est que de la ponctuation ou un nom de site.
    if (s !== origine && sk.length < RESTE_MIN) return '';
    // Ce qui reste est-il encore le titre (ou une partie de lui) ?
    if (liste.some((t) => cle(t).includes(sk))) return '';
    return s;
  }

  // Dans une analyse pays, un texte ne s'arrête jamais au milieu d'une phrase
  // (28/12/2026, YORO) : un extrait coupé revient à sa dernière phrase entière ;
  // sans phrase entière, rien, le titre et le lien suffisent.
  function extraitEntier(texte) {
    let t = String(texte || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const coupe = /\s*(\[\s*)?(…|\.{3,})(\s*\])?\s*["»”]?$/;
    if (!coupe.test(t)) return t;
    t = t.replace(coupe, '').trim();
    const re = /[.!?]["'»”)]*(?=\s|$)/g;
    let fin = 0, m;
    while ((m = re.exec(t))) fin = m.index + m[0].length;
    return fin >= 40 ? t.slice(0, fin) : '';
  }

  return { sansMentionsDeFlux, resumeSansTitre, cleTexte: cle, extraitEntier };
});
