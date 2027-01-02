// « Veille active » (YORO, 18/12/2026) : l'agent qui remplace Louis répond
// aussi sur le service (contacts, délais, horaires, zones, méthode) à partir
// de fiches tirées du site, sans rien inventer ; le prompt système est généré
// des mêmes fiches. Et la note de risques : identité d'envoi pour tous,
// liste déroulante des sujets gardée, avec ajout de sujets personnels.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const racine = path.join(__dirname, '..', '..');
const S = require(path.join(racine, 'web/js/veille-active-savoir.js'));
const A = require(path.join(racine, 'web/js/assistant.js'));
const HTML = fs.readFileSync(path.join(racine, 'web/SentiqS_Web.html'), 'utf8');

test('chaque question type sur le site trouve la bonne fiche', () => {
  const cas = [
    ['Comment vous contacter ?', 'contact'], ['Quel est votre numéro de téléphone ?', 'contact'],
    ['Quels sont les délais de traitement ?', 'delais'], ['Combien de temps pour supprimer mon compte ?', 'suppression'],
    ['Quels sont vos horaires ?', 'horaires'], ['À quelle fréquence la collecte est-elle faite ?', 'horaires'],
    ['Quelles zones couvrez-vous ?', 'zones'], ['Combien de pays sont couverts ?', 'zones'],
    ['Quelle est votre méthode ?', 'methodes'], ['Comment payer par Orange Money ?', 'paiement'],
    ['Je ne reçois pas de code de connexion', 'connexion'],
  ];
  for (const [q, cle] of cas) {
    const f = S.trouverFicheSite(q);
    assert.ok(f, 'aucune fiche pour « ' + q + ' »');
    assert.strictEqual(f.cle, cle, q);
  }
  assert.strictEqual(S.trouverFicheSite('Situation au Mali cette semaine'), null);
});

test('les fiches ne publient ni e-mail ni téléphone, et existent en français et en anglais', () => {
  for (const f of S.FICHES_SITE) {
    assert.ok(f.fr.length && f.en.length, f.cle);
    const tout = f.fr.concat(f.en).join(' ');
    assert.doesNotMatch(tout, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'e-mail dans ' + f.cle);
    assert.doesNotMatch(tout, /\+?\d[\d .]{8,}\d/, 'numéro dans ' + f.cle);
    assert.doesNotMatch(tout, /\byoro\b/i, 'nom de personne dans ' + f.cle);
  }
});

test('l\'assistant répond par la fiche, avec le bouton « Nous contacter »', () => {
  const i = A.interpreterQuestion('Comment vous contacter ?', { lg: 'fr' });
  assert.strictEqual(i.intention, 'faq');
  assert.strictEqual(i.faq, 'site:contact');
  assert.match(HTML, /b\.t === 'contact'/, 'le bloc contact est rendu');
  assert.match(HTML, /veille: \[\['js\/veille-active-savoir\.js', 'trouverFicheSite'\], \['js\/assistant\.js', 'SentiqAssistant'\]\]/);
});

test('une question sur un pays reste une question de veille', () => {
  const i = A.interpreterQuestion('Situation au Mali cette semaine', { lg: 'fr' });
  assert.notStrictEqual(i.intention, 'faq');
});

test('le prompt système joint est à jour et respecte les règles', () => {
  const sortie = execFileSync(process.execPath, [path.join(racine, 'scripts/generer-prompt-veille-active.js'), '--verifier'], { encoding: 'utf8' });
  assert.match(sortie, /à jour/);
  const p = fs.readFileSync(path.join(racine, 'docs/veille-active/prompt-systeme.md'), 'utf8');
  assert.match(p, /Tu es Veille active/);
  assert.match(p, /Le site ne le précise pas/);
  assert.match(p, /Professionnel : 39 000 FCFA/);
  assert.doesNotMatch(p, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  assert.doesNotMatch(p, /AIza|sk-[A-Za-z0-9]{10}|gsk_/, 'aucune clé');
});

test('note de risques : identité d\'envoi pour tous les forfaits, sujets en liste déroulante avec ajout', () => {
  const i = HTML.indexOf('function noteRemplirIdentites');
  const corps = HTML.slice(i, HTML.indexOf('\nfunction ', i + 10));
  assert.doesNotMatch(corps, /fonctionnalitePayante/);
  assert.match(HTML, /<select id="noteSujetListe">/);
  assert.match(HTML, /Autre sujet \(à saisir\)…/);
  assert.match(HTML, /Ajouter à la liste/);
  assert.match(HTML, /sentiqs_note_sujets_perso/);
  assert.match(HTML, /sujet: noteSujetChoisi\(\)/);
});
