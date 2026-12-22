#!/usr/bin/env python3
# OUTIL TEMPORAIRE (22/12/2026) : compare, sur les actus réelles du cache
# partagé, la traduction en ligne (OPUS-MT de base empaqueté par Argos) et
# les modèles OPUS-MT « tc-big » d'Helsinki-NLP (licence CC-BY 4.0, gratuits,
# hors ligne sur le runner). Écrit banc/traduction.json. Rien n'est publié.
import json, os, re, sys, time, random, subprocess, importlib.util

CACHE, SORTIE, MODELES = sys.argv[1], sys.argv[2], sys.argv[3]
spec = importlib.util.spec_from_file_location('tl', os.path.join(os.path.dirname(__file__), 'traducteur-local.py'))
tl = importlib.util.module_from_spec(spec); spec.loader.exec_module(tl)

PT = re.compile(r'\b(os|as|do|da|dos|das|em|para|com|no|na|uma|um|foi|são|pelo|pela)\b', re.I)
EN = re.compile(r'\b(the|of|and|to|in|for|on|with|after|over|from|at|by|is|are|as)\b', re.I)
def langue(t):
    p, e = len(PT.findall(t)), len(EN.findall(t))
    if p >= 2 and p > e: return 'pt'
    if e >= 1 and e >= p: return 'en'
    return None

arts = json.load(open(CACHE))['articles']
cands = [a for a in arts if a.get('level') in ('crit', 'high', 'mod') and ((a.get('tr') or {}).get('fr') or {}).get('t')]
random.seed(22)
random.shuffle(cands)
ech = {'en': [], 'pt': []}
for a in cands:
    l = langue(a['title'] + ' ' + (a.get('analysis') or ''))
    if l in ech and len(ech[l]) < (220 if l == 'en' else 60):
        ech[l].append(a)

# Modèles tc-big convertis pour CTranslate2 (int8) dans MODELES/<nom>.
import ctranslate2, sentencepiece as spm
class Big:
    def __init__(self, dossier, prefixe_source=None):
        self.tr = ctranslate2.Translator(os.path.join(dossier), device='cpu', intra_threads=os.cpu_count() or 0, compute_type='int8')
        self.ss = spm.SentencePieceProcessor(model_file=os.path.join(dossier, 'source.spm'))
        self.st = spm.SentencePieceProcessor(model_file=os.path.join(dossier, 'target.spm'))
        self.pre = prefixe_source
    def phrases(self, phrases, lp=1.0):
        jet = [([self.pre] if self.pre else []) + self.ss.encode(p, out_type=str) + ['</s>'] for p in phrases]
        res = self.tr.translate_batch(jet, beam_size=4, max_batch_size=32, length_penalty=lp,
                                      max_decoding_length=min(512, 3 * max(len(j) for j in jet) + 16), replace_unknowns=True)
        return [self.st.decode_pieces(r.hypotheses[0]).strip() for r in res]
def big(nom, pre=None):
    d = os.path.join(MODELES, nom)
    return Big(d, pre) if os.path.isdir(d) else None
def par_phrases(m, textes):
    dec = [tl.decouper(t) for t in textes]; plat = [p for d in dec for p in d]
    tr = m.phrases(plat); out, i = [], 0
    for d in dec: out.append(' '.join(tr[i:i + len(d)])); i += len(d)
    return out

trouves = tl.paquets_installes()
argos = {k: tl.Modele(v) for k, v in trouves.items() if k in (('en', 'fr'), ('pt', 'en'))}
journal_argos = sorted('%s>%s' % k for k in argos)
en_fr = big('en-fr')
pt_fr = big('itc-fr') or big('pt-fr') or (big('itc-itc', '>>fra<<'))
pt_en = big('itc-en') or big('pt-en')
journal = {'argos': journal_argos, 'modeles': {'en-fr': bool(en_fr), 'pt-fr': bool(pt_fr), 'pt-en': bool(pt_en)}, 'temps': {}}

res = []
for l, liste in ech.items():
    textes = []
    for a in liste:
        textes += [a['title'], (a.get('analysis') or '')[:400]]
    t0 = time.time()
    if ('en', 'fr') not in argos:
        A = [None] * len(textes)
    elif l == 'en':
        A = par_phrases(argos[('en', 'fr')], textes)
    elif ('pt', 'en') in argos:
        A = par_phrases(argos[('en', 'fr')], par_phrases(argos[('pt', 'en')], textes))
    else:
        A = [None] * len(textes)
    journal['temps']['argos-' + l] = round(time.time() - t0, 1)
    t0 = time.time()
    if l == 'en':
        C = par_phrases(en_fr, textes) if en_fr else [None] * len(textes)
    elif pt_fr:
        C = par_phrases(pt_fr, textes)
    elif pt_en and en_fr:
        C = par_phrases(en_fr, par_phrases(pt_en, textes))
    else:
        C = [None] * len(textes)
    journal['temps']['big-' + l] = round(time.time() - t0, 1)
    for i, a in enumerate(liste):
        res.append({'langue': l, 'niveau': a.get('level'), 'titre': a['title'], 'resume': (a.get('analysis') or '')[:400],
                    'en_ligne_titre': a['tr']['fr'].get('t'), 'en_ligne_resume': a['tr']['fr'].get('s'),
                    'argos_titre': A[2 * i], 'argos_resume': A[2 * i + 1], 'big_titre': C[2 * i], 'big_resume': C[2 * i + 1]})
json.dump({'journal': journal, 'lignes': res}, open(SORTIE, 'w'), ensure_ascii=False, indent=1)
print(json.dumps(journal))
