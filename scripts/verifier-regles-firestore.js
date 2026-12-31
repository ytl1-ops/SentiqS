#!/usr/bin/env node
// Règles Firestore éprouvées sur l'émulateur (audit du 15/11/2026). Les tests
// de forme (scripts/test/firebase.test.js) lisent le texte des règles ; ceux-ci
// les EXÉCUTENT : forfait et essai contrôlés côté serveur, compte suspendu,
// configuration partagée. Vus échouer sur les règles d'avant (5 cas sur 16).
// Audit du 20/11/2026 (C2) : essai attaché à l'adresse (essais/{adresse}),
// profil sans date ou daté de 2099, profil supprimé puis recréé, journal des
// connexions borné — 9 cas de plus, vus réussir l'attaque sur les règles
// d'avant.
//
// Lancé en CI (job « regles-firestore » de webapp-ci.yml) par :
//   npx firebase emulators:exec --only firestore --project demo-sentiqs \
//     "node scripts/verifier-regles-firestore.js"
// Dépendances installées à la volée par le job (@firebase/rules-unit-testing,
// firebase, firebase-tools) : rien n'entre dans package.json.
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const fs = require('fs');
const { doc, getDoc, setDoc, deleteDoc } = require('firebase/firestore');
(async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-sentiqs', firestore: { rules: fs.readFileSync(require('path').join(__dirname, '..', 'firebase', 'firestore.rules'), 'utf8'), host: '127.0.0.1', port: Number(process.env.PORT_FIRESTORE || 8085) } });
  const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString();
  const jour = (dAgo) => new Date(Date.now() - dAgo * 864e5).toISOString().slice(0, 10);
  const profils = {
    essai: { status: 'active', role: 'user', data: { plan: 'gratuit', createdAt: iso(3600e3) } },
    echu: { status: 'active', role: 'user', data: { plan: 'gratuit', createdAt: iso(10 * 864e5) } },
    limite: { status: 'active', role: 'user', data: { plan: 'gratuit', createdAt: iso(7 * 864e5) } },
    paye: { status: 'active', role: 'user', data: { plan: 'pro', createdAt: iso(60 * 864e5) } },
    prolonge: { status: 'active', role: 'user', data: { plan: 'gratuit', createdAt: iso(60 * 864e5), accesJusquau: jour(-3) } },
    coupe: { status: 'active', role: 'user', data: { plan: 'pro', createdAt: iso(1 * 864e5), accesJusquau: jour(2) } },
    ancien: { status: 'active', role: 'user', data: { plan: 'gratuit' } },
    ancienessai: { status: 'active', role: 'user', data: { plan: 'gratuit' } },
    suspendu: { status: 'suspended', role: 'user', data: { plan: 'pro' } },
    admin: { status: 'active', role: 'admin', data: {} },
  };
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (const [uid, p] of Object.entries(profils)) await setDoc(doc(db, 'profiles', uid), Object.assign({ id: uid, email: uid + '@x.org' }, p));
    await setDoc(doc(db, 'collecte_partagee', 'global'), { nb: 1 });
    await setDoc(doc(db, 'essais', 'echu@x.org'), { debut: profils.echu.data.createdAt, uid: 'echu' });
    await setDoc(doc(db, 'essais', 'ancienessai@x.org'), { debut: iso(3600e3), uid: 'ancienessai' });
    await setDoc(doc(db, 'config_partagee', 'global'), { emailjs: {} });
    await setDoc(doc(db, 'actus_agent_quarantaine', 'q1'), { article: '{}', cy: 'CI', cotation: 'probable', trouveLe: iso(0) });
    await setDoc(doc(db, 'agent_reponses', 'paye_1_0'), { uid: 'paye', resultat: '{}' });
    await setDoc(doc(db, 'agent_cache', 'a'.repeat(64)), { at: new Date().toISOString(), resultat: '{}' });
    await setDoc(doc(db, 'agent_rapport', 'quotidien'), { jour: jour(0) });
  });
  const ctx = (uid) => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).firestore();
  const res = [];
  const t = async (nom, attendu, p) => { try { await (attendu ? assertSucceeds(p) : assertFails(p)); res.push('ok   ' + nom); } catch (e) { res.push('FAIL ' + nom + ' : ' + e.message); } };
  await t('essai en cours lit le cache', true, getDoc(doc(ctx('essai'), 'collecte_partagee', 'global')));
  await t('essai échu (10 j) ne lit pas', false, getDoc(doc(ctx('echu'), 'collecte_partagee', 'global')));
  await t('essai de 7 j (dans les 7 jours annoncés) lit', true, getDoc(doc(ctx('limite'), 'collecte_partagee', 'global')));
  await t('forfait payant lit', true, getDoc(doc(ctx('paye'), 'collecte_partagee', 'global')));
  await t('accès prolongé par l admin lit', true, getDoc(doc(ctx('prolonge'), 'collecte_partagee', 'global')));
  await t('accès coupé par l admin ne lit pas', false, getDoc(doc(ctx('coupe'), 'collecte_partagee', 'global')));
  await t('profil ancien sans date ni essai ne lit pas', false, getDoc(doc(ctx('ancien'), 'collecte_partagee', 'global')));
  await t('profil ancien sans date, essai en cours, lit', true, getDoc(doc(ctx('ancienessai'), 'collecte_partagee', 'global')));
  await t('suspendu ne lit pas', false, getDoc(doc(ctx('suspendu'), 'collecte_partagee', 'global')));
  await t('admin lit', true, getDoc(doc(ctx('admin'), 'collecte_partagee', 'global')));
  await t('sans compte ne lit pas', false, getDoc(doc(env.unauthenticatedContext().firestore(), 'collecte_partagee', 'global')));
  await t('suspendu ne supprime pas son profil', false, deleteDoc(doc(ctx('suspendu'), 'profiles', 'suspendu')));
  await t('actif supprime son profil', true, deleteDoc(doc(ctx('echu'), 'profiles', 'echu')));
  await t('config lue par un compte', true, getDoc(doc(ctx('paye'), 'config_partagee', 'global')));
  await t('config non écrite par un client', false, setDoc(doc(ctx('paye'), 'config_partagee', 'global'), { emailjs: { x: 1 } }));
  await t('config écrite par l admin', true, setDoc(doc(ctx('admin'), 'config_partagee', 'global'), { emailjs: { x: 1 } }));
  await t('client ne se passe pas au forfait pro', false, setDoc(doc(ctx('essai'), 'profiles', 'essai'), Object.assign({ id: 'essai', email: 'essai@x.org' }, profils.essai, { data: { plan: 'pro', createdAt: profils.essai.data.createdAt } })));
  // Traductions partagées (20/11/2026) : seul le job écrit `traductions`, un
  // navigateur n'y dépose qu'une demande.
  const empreinte = (c, src) => require('crypto').createHash('sha256').update(c + '\n' + src).digest('hex');
  const SRC = 'Gunmen attack police post';
  const k1 = empreinte('fr', SRC);
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'traductions', k1), { c: 'fr', s: SRC, t: 'Des hommes armés attaquent un poste de police', par: 'job' });
  });
  const dem = (uid, o) => Object.assign({ c: 'fr', s: SRC, l: 'en', uid, at: new Date() }, o || {});
  await t('traduction du job lue par un compte', true, getDoc(doc(ctx('essai'), 'traductions', k1)));
  await t('traduction non lue sans accès en cours', false, getDoc(doc(ctx('coupe'), 'traductions', k1)));
  await t('traduction jamais écrite par un navigateur', false, setDoc(doc(ctx('paye'), 'traductions', empreinte('fr', 'Five killed')), { c: 'fr', s: 'Five killed', t: 'Cinq morts' }));
  await t('traduction du job jamais réécrite par un navigateur', false, setDoc(doc(ctx('paye'), 'traductions', k1), { c: 'fr', s: SRC, t: 'Fausse traduction' }));
  await t('demande déposée par un compte actif', true, setDoc(doc(ctx('paye'), 'traductions_demandes', k1), dem('paye')));
  await t('demande non relue par un navigateur', false, getDoc(doc(ctx('paye'), 'traductions_demandes', k1)));
  await t('demande non réécrite', false, setDoc(doc(ctx('essai'), 'traductions_demandes', k1), dem('essai')));
  await t('demande refusée à un suspendu', false, setDoc(doc(ctx('suspendu'), 'traductions_demandes', empreinte('fr', 'x y z')), dem('suspendu', { s: 'x y z' })));
  await t('demande refusée sous la clé d un autre texte', false, setDoc(doc(ctx('paye'), 'traductions_demandes', empreinte('fr', 'autre')), dem('paye', { s: 'Gunmen kill five' })));
  await t('demande refusée au nom d un autre', false, setDoc(doc(ctx('paye'), 'traductions_demandes', empreinte('en', 'Un texte')), dem('essai', { c: 'en', s: 'Un texte', l: 'fr' })));
  await t('demande refusée avec une traduction jointe', false, setDoc(doc(ctx('paye'), 'traductions_demandes', empreinte('en', 'Deux')), Object.assign(dem('paye', { c: 'en', s: 'Deux', l: 'fr' }), { t: 'Two' })));
  // Essai attaché à l'adresse.
  const profilNeuf = (uid, data) => ({ id: uid, email: uid + '@x.org', role: 'user', status: 'active', data });
  const maintenant = new Date().toISOString();
  await t('profil sans date de création refusé', false, setDoc(doc(ctx('neuf1'), 'profiles', 'neuf1'), profilNeuf('neuf1', { plan: 'gratuit' })));
  await t('profil sans essai refusé', false, setDoc(doc(ctx('neuf1'), 'profiles', 'neuf1'), profilNeuf('neuf1', { plan: 'gratuit', createdAt: maintenant })));
  await t('essai daté de 2099 refusé', false, setDoc(doc(ctx('neuf2'), 'essais', 'neuf2@x.org'), { debut: '2099-01-01T00:00:00.000Z', uid: 'neuf2' }));
  await t('essai au nom d une autre adresse refusé', false, setDoc(doc(ctx('neuf2'), 'essais', 'autre@x.org'), { debut: maintenant, uid: 'neuf2' }));
  await t('essai du jour créé', true, setDoc(doc(ctx('neuf1'), 'essais', 'neuf1@x.org'), { debut: maintenant, uid: 'neuf1' }));
  await t('profil daté de 2099 refusé', false, setDoc(doc(ctx('neuf1'), 'profiles', 'neuf1'), profilNeuf('neuf1', { plan: 'gratuit', createdAt: '2099-01-01T00:00:00.000Z' })));
  // 31/12/2026 : l'adresse d'un profil est celle du compte.
  await t('profil créé avec l adresse d un autre refusé', false, setDoc(doc(ctx('neuf1'), 'profiles', 'neuf1'), Object.assign(profilNeuf('neuf1', { plan: 'gratuit', createdAt: maintenant }), { email: 'patron@x.org' })));
  await t('adresse d un profil jamais réécrite', false, setDoc(doc(ctx('essai'), 'profiles', 'essai'), Object.assign({ id: 'essai', email: 'patron@x.org' }, profils.essai)));
  await t('profil à la date de son essai créé', true, setDoc(doc(ctx('neuf1'), 'profiles', 'neuf1'), profilNeuf('neuf1', { plan: 'gratuit', createdAt: maintenant })));
  await t('nouveau profil lit le cache', true, getDoc(doc(ctx('neuf1'), 'collecte_partagee', 'global')));
  await t('essai non réécrit', false, setDoc(doc(ctx('neuf1'), 'essais', 'neuf1@x.org'), { debut: maintenant, uid: 'neuf1' }));
  await t('essai non effacé par son titulaire', false, deleteDoc(doc(ctx('neuf1'), 'essais', 'neuf1@x.org')));
  // « echu » a supprimé son profil plus haut : il ne le recrée pas à neuf.
  await t('profil supprimé puis recréé à neuf refusé', false, setDoc(doc(ctx('echu'), 'profiles', 'echu'), profilNeuf('echu', { plan: 'gratuit', createdAt: maintenant })));
  await t('profil recréé à la date de l essai accepté', true, setDoc(doc(ctx('echu'), 'profiles', 'echu'), profilNeuf('echu', { plan: 'gratuit', createdAt: profils.echu.data.createdAt })));
  await t('… et son essai reste échu', false, getDoc(doc(ctx('echu'), 'collecte_partagee', 'global')));
  await t('profil ancien ne se date pas de 2099', false, setDoc(doc(ctx('ancien'), 'profiles', 'ancien'), Object.assign({ id: 'ancien', email: 'ancien@x.org' }, profils.ancien, { data: { plan: 'gratuit', createdAt: '2099-01-01T00:00:00.000Z' } })));
  // Journal des connexions borné.
  const { addDoc, collection } = require('firebase/firestore');
  await t('connexion normale journalisée', true, addDoc(collection(ctx('paye'), 'connexions_log'), { email: 'paye@x.org', name: 'Paye', role: 'user', platform: 'web', created_at: maintenant }));
  await t('connexion de 900 Ko refusée', false, addDoc(collection(ctx('paye'), 'connexions_log'), { email: 'paye@x.org', name: 'x'.repeat(900000), platform: 'web' }));
  await t('connexion avec champ en trop refusée', false, addDoc(collection(ctx('paye'), 'connexions_log'), { email: 'paye@x.org', platform: 'web', bourrage: 'x' }));
  // Agent de recherche web (22/11/2026) : demandes comptées par jour, réponses
  // privées, quarantaine tranchée par l'administrateur seul.
  const { Timestamp } = require('firebase/firestore');
  const jr = Math.floor(Date.now() / 86400000);
  const demA = (uid, n, x) => Object.assign({ uid, q: 'situation au Mali', pays: ['ML'], jours: 7, lang: 'fr', jour: jr, n, at: Timestamp.now() }, x || {});
  await t('agent : demande d un compte actif', true, setDoc(doc(ctx('paye'), 'agent_demandes', 'paye_' + jr + '_0'), demA('paye', 0)));
  await t('agent : demande non relue ni réécrite', false, setDoc(doc(ctx('paye'), 'agent_demandes', 'paye_' + jr + '_0'), demA('paye', 0)));
  await t('agent : sixième demande du jour acceptée (plafond relevé)', true, setDoc(doc(ctx('paye'), 'agent_demandes', 'paye_' + jr + '_5'), demA('paye', 5)));
  await t('agent : centième demande du jour acceptée', true, setDoc(doc(ctx('paye'), 'agent_demandes', 'paye_' + jr + '_99'), demA('paye', 99)));
  await t('agent : cent unième demande du jour refusée', false, setDoc(doc(ctx('paye'), 'agent_demandes', 'paye_' + jr + '_100'), demA('paye', 100)));
  await t('agent : cache lu par un compte actif', true, getDoc(doc(ctx('paye'), 'agent_cache', 'a'.repeat(64))));
  await t('agent : cache refusé sans accès en cours', false, getDoc(doc(ctx('coupe'), 'agent_cache', 'a'.repeat(64))));
  await t('agent : cache jamais écrit par un navigateur', false, setDoc(doc(ctx('paye'), 'agent_cache', 'b'.repeat(64)), { at: new Date().toISOString(), resultat: '{}' }));
  await t('agent : demande d un autre jour refusée', false, setDoc(doc(ctx('paye'), 'agent_demandes', 'paye_' + (jr + 3) + '_0'), demA('paye', 0, { jour: jr + 3 })));
  await t('agent : demande au nom d un autre refusée', false, setDoc(doc(ctx('paye'), 'agent_demandes', 'essai_' + jr + '_0'), demA('essai', 0)));
  await t('agent : demande avec champ en trop refusée', false, setDoc(doc(ctx('paye'), 'agent_demandes', 'paye_' + jr + '_1'), demA('paye', 1, { inserer: true })));
  await t('agent : demande refusée sans accès en cours', false, setDoc(doc(ctx('coupe'), 'agent_demandes', 'coupe_' + jr + '_0'), demA('coupe', 0)));
  await t('agent : réponse lue par son auteur', true, getDoc(doc(ctx('paye'), 'agent_reponses', 'paye_1_0')));
  await t('agent : réponse d un autre non lue', false, getDoc(doc(ctx('essai'), 'agent_reponses', 'paye_1_0')));
  await t('agent : actu insérée jamais écrite par un navigateur', false, setDoc(doc(ctx('paye'), 'actus_agent', 'x'), { article: '{}' }));
  await t('agent : agenda jamais écrit par un navigateur', false, setDoc(doc(ctx('admin'), 'agenda_agent', 'x'), { evenement: '{}' }));
  await t('agent : quarantaine non lue par un client', false, getDoc(doc(ctx('paye'), 'actus_agent_quarantaine', 'q1')));
  const { updateDoc } = require('firebase/firestore');
  await t('agent : client ne tranche pas la quarantaine', false, updateDoc(doc(ctx('paye'), 'actus_agent_quarantaine', 'q1'), { decision: 'valide', decidePar: 'paye@x.org', decideLe: maintenant }));
  await t('agent : admin ne modifie pas le contenu trouvé', false, updateDoc(doc(ctx('admin'), 'actus_agent_quarantaine', 'q1'), { decision: 'valide', decidePar: 'admin@x.org', decideLe: maintenant, cotation: 'confirme' }));
  await t('agent : admin tranche en son nom', true, updateDoc(doc(ctx('admin'), 'actus_agent_quarantaine', 'q1'), { decision: 'valide', decidePar: 'admin@x.org', decideLe: maintenant }));
  await t('agent : rapport lu par l admin seul', false, getDoc(doc(ctx('paye'), 'agent_rapport', 'quotidien')));
  // Formulaire « Nous contacter » (22/11/2026) : création seule, clé comptée
  // par jour (3 par compte, 40 sans compte), lecture et suivi par l'admin seul.
  const msgC = (uid, n, x) => Object.assign({ uid, nom: 'Awa', email: 'awa@exemple.org', objet: 'droits_acces', message: 'Je souhaite une copie de mes données.', lang: 'fr', jour: jr, n, at: Timestamp.now(), statut: 'nouveau' }, x || {});
  const anon = env.unauthenticatedContext().firestore();
  await t('contact : message sans compte accepté', true, setDoc(doc(anon, 'messages_contact', 'anon_' + jr + '_0'), msgC('', 0)));
  await t('contact : emplacement déjà pris refusé', false, setDoc(doc(anon, 'messages_contact', 'anon_' + jr + '_0'), msgC('', 0)));
  await t('contact : 41e message sans compte refusé', false, setDoc(doc(anon, 'messages_contact', 'anon_' + jr + '_40'), msgC('', 40)));
  await t('contact : clé qui ne suit pas le contenu refusée', false, setDoc(doc(anon, 'messages_contact', 'anon_' + jr + '_7'), msgC('', 8)));
  await t('contact : message d un compte accepté', true, setDoc(doc(ctx('paye'), 'messages_contact', 'paye_' + jr + '_0'), msgC('paye', 0)));
  await t('contact : quatrième message d un compte refusé', false, setDoc(doc(ctx('paye'), 'messages_contact', 'paye_' + jr + '_3'), msgC('paye', 3)));
  await t('contact : message au nom d un autre compte refusé', false, setDoc(doc(ctx('paye'), 'messages_contact', 'essai_' + jr + '_0'), msgC('essai', 0)));
  await t('contact : statut déjà traité refusé', false, setDoc(doc(anon, 'messages_contact', 'anon_' + jr + '_1'), msgC('', 1, { statut: 'traite' })));
  await t('contact : champ en trop refusé', false, setDoc(doc(anon, 'messages_contact', 'anon_' + jr + '_2'), msgC('', 2, { role: 'admin' })));
  await t('contact : adresse invalide refusée', false, setDoc(doc(anon, 'messages_contact', 'anon_' + jr + '_3'), msgC('', 3, { email: 'pas-une-adresse' })));
  await t('contact : objet hors liste refusé', false, setDoc(doc(anon, 'messages_contact', 'anon_' + jr + '_4'), msgC('', 4, { objet: 'pirate' })));
  await t('contact : message relu par son auteur refusé', false, getDoc(doc(ctx('paye'), 'messages_contact', 'paye_' + jr + '_0')));
  await t('contact : message lu sans compte refusé', false, getDoc(doc(anon, 'messages_contact', 'anon_' + jr + '_0')));
  await t('contact : admin lit', true, getDoc(doc(ctx('admin'), 'messages_contact', 'anon_' + jr + '_0')));
  await t('contact : client ne change pas le statut', false, updateDoc(doc(ctx('paye'), 'messages_contact', 'paye_' + jr + '_0'), { statut: 'traite', traitePar: 'paye@x.org', traiteLe: maintenant }));
  await t('contact : admin ne réécrit pas le message', false, updateDoc(doc(ctx('admin'), 'messages_contact', 'anon_' + jr + '_0'), { statut: 'traite', traitePar: 'admin@x.org', traiteLe: maintenant, message: 'remplacé par l admin' }));
  await t('contact : admin traite en son nom', true, updateDoc(doc(ctx('admin'), 'messages_contact', 'anon_' + jr + '_0'), { statut: 'traite', traitePar: 'admin@x.org', traiteLe: maintenant }));
  await t('contact : client ne supprime pas', false, deleteDoc(doc(ctx('paye'), 'messages_contact', 'paye_' + jr + '_0')));
  // Main courante de l'analyste (26/11/2026) : admin seul, signée de sa
  // session, ni modifiable ni effaçable.
  const mc = (uid, extra) => Object.assign({ message: 'Point fait avec la DSI sur Kong', pays: 'CI', initiales: 'YT', fait: '', url: '',
    par: uid + '@x.org', parUid: uid, le: maintenant, created_at: maintenant }, extra || {});
  await t('main courante : admin inscrit', true, setDoc(doc(ctx('admin'), 'main_courante', 'mc1'), mc('admin')));
  await t('main courante : admin lit', true, getDoc(doc(ctx('admin'), 'main_courante', 'mc1')));
  await t('main courante : client n inscrit pas', false, setDoc(doc(ctx('paye'), 'main_courante', 'mc2'), mc('paye')));
  await t('main courante : client ne lit pas', false, getDoc(doc(ctx('paye'), 'main_courante', 'mc1')));
  await t('main courante : inscription au nom d un autre refusée', false, setDoc(doc(ctx('admin'), 'main_courante', 'mc3'), mc('admin', { par: 'paye@x.org' })));
  await t('main courante : note trop courte refusée', false, setDoc(doc(ctx('admin'), 'main_courante', 'mc4'), mc('admin', { message: 'ok' })));
  await t('main courante : pays mal formé refusé', false, setDoc(doc(ctx('admin'), 'main_courante', 'mc5'), mc('admin', { pays: 'cote' })));
  await t('main courante : champ en trop refusé', false, setDoc(doc(ctx('admin'), 'main_courante', 'mc6'), mc('admin', { niveau: 'rouge' })));
  await t('main courante : admin ne réécrit pas', false, updateDoc(doc(ctx('admin'), 'main_courante', 'mc1'), { message: 'réécrit après coup' }));
  await t('main courante : admin n efface pas', false, deleteDoc(doc(ctx('admin'), 'main_courante', 'mc1')));
  // Abonnement à l'agenda (19/12/2026) : lien privé réservé aux forfaits
  // payants, activable par son seul titulaire, état écrit par le job seul.
  const ab = (uid, x) => Object.assign({ id: uid, uid, actif: true, pays: ['CI', 'ML'], jeton: 'a1'.repeat(16), maj: maintenant }, x || {});
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'agenda_abonnements_etat', 'paye'), { pret: true, nombre: 3 });
  });
  await t('agenda : forfait payant active la synchronisation', true, setDoc(doc(ctx('paye'), 'agenda_abonnements', 'paye'), ab('paye')));
  await t('agenda : titulaire relit son abonnement', true, getDoc(doc(ctx('paye'), 'agenda_abonnements', 'paye')));
  await t('agenda : un autre compte ne lit pas le lien', false, getDoc(doc(ctx('essai'), 'agenda_abonnements', 'paye')));
  await t('agenda : essai gratuit n active pas', false, setDoc(doc(ctx('essai'), 'agenda_abonnements', 'essai'), ab('essai')));
  await t('agenda : essai gratuit enregistre une case décochée', true, setDoc(doc(ctx('essai'), 'agenda_abonnements', 'essai'), ab('essai', { actif: false })));
  await t('agenda : suspendu n active pas', false, setDoc(doc(ctx('suspendu'), 'agenda_abonnements', 'suspendu'), ab('suspendu')));
  await t('agenda : abonnement au nom d un autre refusé', false, setDoc(doc(ctx('paye'), 'agenda_abonnements', 'essai'), ab('essai')));
  await t('agenda : jeton trop court refusé', false, setDoc(doc(ctx('paye'), 'agenda_abonnements', 'paye'), ab('paye', { jeton: 'abc' })));
  await t('agenda : champ en trop refusé', false, setDoc(doc(ctx('paye'), 'agenda_abonnements', 'paye'), ab('paye', { plan: 'entreprise' })));
  await t('agenda : liste de pays démesurée refusée', false, setDoc(doc(ctx('paye'), 'agenda_abonnements', 'paye'), ab('paye', { pays: Array(60).fill('CI') })));
  await t('agenda : état lu par son titulaire', true, getDoc(doc(ctx('paye'), 'agenda_abonnements_etat', 'paye')));
  await t('agenda : état d un autre non lu', false, getDoc(doc(ctx('essai'), 'agenda_abonnements_etat', 'paye')));
  await t('agenda : état jamais écrit par un navigateur', false, setDoc(doc(ctx('paye'), 'agenda_abonnements_etat', 'paye'), { pret: true, nombre: 999 }));
  // Alertes appli fermée (20/12/2026) : appareils inscrits par leur seul
  // titulaire, compte actif ; état des envois écrit par le job seul.
  const ap = (uid, x) => Object.assign({ id: uid, actif: true, jetons: ['jeton-' + uid], langue: 'fr', maj: maintenant }, x || {});
  await t('alertes push : titulaire inscrit son appareil', true, setDoc(doc(ctx('paye'), 'alertes_push', 'paye'), ap('paye')));
  await t('alertes push : titulaire relit', true, getDoc(doc(ctx('paye'), 'alertes_push', 'paye')));
  await t('alertes push : un autre compte ne lit pas', false, getDoc(doc(ctx('essai'), 'alertes_push', 'paye')));
  await t('alertes push : inscription au nom d un autre refusée', false, setDoc(doc(ctx('paye'), 'alertes_push', 'essai'), ap('essai')));
  await t('alertes push : compte suspendu refusé', false, setDoc(doc(ctx('suspendu'), 'alertes_push', 'suspendu'), ap('suspendu')));
  await t('alertes push : plus de cinq appareils refusés', false, setDoc(doc(ctx('paye'), 'alertes_push', 'paye'), ap('paye', { jetons: ['a', 'b', 'c', 'd', 'e', 'f'] })));
  await t('alertes push : langue hors liste refusée', false, setDoc(doc(ctx('paye'), 'alertes_push', 'paye'), ap('paye', { langue: 'de' })));
  await t('alertes push : champ en trop refusé', false, setDoc(doc(ctx('paye'), 'alertes_push', 'paye'), ap('paye', { plan: 'entreprise' })));
  await t('alertes push : titulaire retire son inscription', true, deleteDoc(doc(ctx('paye'), 'alertes_push', 'paye')));
  await t('alertes push : état jamais lu par un navigateur', false, getDoc(doc(ctx('paye'), 'alertes_push_etat', '_envoyes')));
  await t('alertes push : état jamais écrit par un navigateur', false, setDoc(doc(ctx('admin'), 'alertes_push_etat', '_envoyes'), { ids: [] }));
  // Réponses des destinataires e-mail (sans compte) : jeton inscrit par le job.
  const jetonOk = 'c'.repeat(40);
  await env.withSecurityRulesDisabled(async (c) => { await setDoc(doc(c.firestore(), 'invitations_destinataires', jetonOk), { le: iso(0) }); });
  const anonyme = env.unauthenticatedContext().firestore();
  const rep = (decision) => ({ decision, le: iso(0) });
  await t('destinataire : jeton inventé refusé', false, setDoc(doc(anonyme, 'reponses_destinataires', 'd'.repeat(40)), rep('oui')));
  await t('destinataire : jeton distribué accepté', true, setDoc(doc(anonyme, 'reponses_destinataires', jetonOk), rep('oui')));
  await t('destinataire : second clic identique accepté', true, setDoc(doc(anonyme, 'reponses_destinataires', jetonOk), rep('oui')));
  await t('destinataire : désabonnement accepté', true, setDoc(doc(anonyme, 'reponses_destinataires', jetonOk), rep('non')));
  await t('destinataire : un refus reste définitif', false, setDoc(doc(anonyme, 'reponses_destinataires', jetonOk), rep('oui')));
  await t('destinataire : invitation jamais lue', false, getDoc(doc(anonyme, 'invitations_destinataires', jetonOk)));
  console.log(res.join('\n'));
  await env.cleanup();
  process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
