// Urgences et contacts par pays, et message « Je suis en sécurité » — 23/12/2026.
// Aucun numéro n'est publié sans source : un pays absent de URGENCES_PAYS
// n'affiche que le bouton. Rien n'est envoyé ni enregistré par SentiqS : le
// message part de WhatsApp, vers les contacts choisis, sans position GPS.
'use strict';

const URGENCES_PAYS = {
  CI: {
    verifie: '23/12/2026',
    groupes: [
      { fr: 'Secours', en: 'Emergency services', lignes: [
        ['Police secours', 'Police', ['110', '111', '170']],
        ['Sapeurs-pompiers', 'Fire brigade', ['180']],
        ['SAMU', 'Ambulance (SAMU)', ['185', '+225 27 22 44 53 53']],
      ] },
      { fr: 'Hôpitaux et cliniques', en: 'Hospitals and clinics', lignes: [
        ['PISAM (Cocody)', 'PISAM clinic (Cocody)', ['+225 27 22 48 31 31']],
        ['CHU de Cocody', 'Cocody teaching hospital', ['+225 27 22 48 10 00']],
        ['CHU de Treichville', 'Treichville teaching hospital', ['+225 27 21 24 91 22']],
        ['CHU de Yopougon', 'Yopougon teaching hospital', ['+225 27 23 46 64 54']],
        ['CHR de Yamoussoukro', 'Yamoussoukro regional hospital', ['+225 27 30 64 00 33']],
        ['CHR de San Pedro', 'San Pedro regional hospital', ['+225 27 34 71 29 00']],
      ] },
      { fr: 'Ambassades', en: 'Embassies', lignes: [
        ['France', 'France', ['+225 27 20 20 74 00']],
        ['États-Unis (standard, puis hors horaires)', 'United States (main, then after hours)', ['+225 27 22 49 40 00', '+225 27 22 49 44 50']],
        ['Canada', 'Canada', ['+225 27 20 30 07 00']],
      ] },
    ],
    sources: [
      ['Gouvernement du Canada', 'https://voyage.gc.ca/assistance/ambassades-consulats/cote-d-ivoire'],
      ['France Diplomatie', 'https://www.diplomatie.gouv.fr/fr/information-par-pays/cote-d-ivoire/conseils-aux-voyageurs-contacts-utiles'],
      ['U.S. Department of State', 'https://travel.state.gov/en/international-travel/travel-advisories/cote-d-ivoire.html'],
    ],
  },
};

function messageSecurite(nomPays, date, en) {
  const d = date.toISOString();
  const quand = d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) + ' ' + d.slice(11, 16) + ' UTC';
  return (en ? 'I am safe.' : 'Je suis en sécurité.') + '\n' + nomPays + ' — ' + quand + '\nSentiqS';
}

// L'heure est celle du toucher, pas celle de l'ouverture de la fiche.
function envoyerJeSuisEnSecurite(nomPays) {
  const texte = messageSecurite(nomPays, new Date(), typeof LANG !== 'undefined' && LANG === 'en');
  window.open('https://wa.me/?text=' + encodeURIComponent(texte), '_blank', 'noopener');
}

function htmlSecuritePays(cy, nomPays, en) {
  const ech = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bouton = '<button type="button" data-pays="' + ech(nomPays) + '" onclick="envoyerJeSuisEnSecurite(this.dataset.pays)" style="width:100%;min-height:44px;margin:4px 0 6px;border:1px solid var(--bd);border-radius:6px;background:var(--sf);color:var(--t);font-size:var(--fs-base);font-weight:700;cursor:pointer;">'
    + '<i class="ti ti-shield-check" aria-hidden="true"></i> ' + (en ? 'I am safe — send by WhatsApp' : 'Je suis en sécurité — envoyer par WhatsApp') + '</button>';
  const fiche = URGENCES_PAYS[cy];
  if (!fiche) {
    return bouton + '<p style="font-size:var(--fs-xs);color:var(--t2);">' + (en ? 'No verified emergency number for this country yet.' : 'Pas encore de numéro d\'urgence vérifié pour ce pays.') + '</p>';
  }
  const lien = (n) => '<a href="tel:' + n.replace(/ /g, '') + '" style="display:inline-block;min-height:32px;line-height:32px;margin-right:12px;font-weight:700;white-space:nowrap;">' + n + '</a>';
  return bouton + fiche.groupes.map((g) => '<div style="margin-top:8px;font-size:var(--fs-micro);color:var(--t2);font-weight:700;text-transform:uppercase;">' + ech(en ? g.en : g.fr) + '</div>'
    + g.lignes.map((l) => '<div style="padding:4px 0;border-bottom:.5px solid var(--bd);font-size:var(--fs-sm);"><div style="color:var(--t);">' + ech(en ? l[1] : l[0]) + '</div><div>' + l[2].map(lien).join('') + '</div></div>').join('')).join('')
    + '<p style="font-size:var(--fs-micro);color:var(--t2);margin-top:8px;">' + (en ? 'Checked on ' : 'Vérifié le ') + fiche.verifie + (en ? ' from: ' : ' auprès de : ')
    + fiche.sources.map((s) => '<a href="' + s[1] + '" target="_blank" rel="noopener">' + ech(s[0]) + '</a>').join(', ')
    + (en ? '. Numbers change: check before travelling.' : '. Les numéros changent : vérifiez avant un déplacement.') + '</p>';
}

if (typeof module !== 'undefined' && module.exports) module.exports = { URGENCES_PAYS, messageSecurite, htmlSecuritePays };
