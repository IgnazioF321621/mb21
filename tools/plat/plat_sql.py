#!/usr/bin/env python3
"""Nota Pagine 232: dalle note Evernote (risposte di get_note salvate in .json) all'SQL che carica la tabella n21_plat.

Nessun testo delle note sta in questo file né nel repo: le note e l'SQL prodotto restano fuori (scratchpad), e l'SQL
lo applica la Regia al rilascio, dopo la migrazione 20261203120000_n21_plat.sql.

Uso:  python3 tools/plat/plat_sql.py <cartella con le note .json> <temi_capitoli.json> <uscita.sql> [--parziale <guid_tutti.txt>]
Con --parziale (nota Pagine 242, la routine «MB21 aggiorna materiale N21»): nella cartella ci sono solo le note nuove o cambiate; <guid_tutti.txt> ha i guid
di TUTTE le note che ci sono ora in Evernote (uno per riga). Si spengono le righe delle note che non ci sono più e quelle delle note cambiate, poi si
ricaricano le cambiate; le righe senza PLAT o senza temi non fermano tutto: si saltano e si elencano. Alla fine stampa una riga JSON con i conti.
(nella cartella vanno anche file .json con una lista di righe già pronte, con gli stessi campi della tabella)
- traccia «[BSM] Oratore - Titolo [IF]»: una riga; temi dalla riga «MB21:» in fondo, categoria dalla riga «BSM:»
- nota «[PLAT] Autore»: una riga per capitolo (h2) dei libri elencati in temi_capitoli.json
  ({"<titolo del libro come nell'h1>": {"<titolo del capitolo come nell'h2>": ["Tema", ...]}}); i capitoli non elencati restano fuori
PLAT corto = Punti (titoli h3) · Principi (riquadri colorati, o le frasi evidenziate se non ci sono riquadri) · Azioni (elenco sotto «Azioni»); niente Termini, niente paragrafi.
PLAT intero (nota Pagine 247, Ignazio 07/12/2026, «A»; colonna plat_intero) = tutta la sezione PLAT pulita: «## » h2, «### » h3, «#### » h4, paragrafi,
«> » riquadri, «- » elenchi (Azioni), Termini; niente trascrizione (sta prima dell'h1 PLAT), niente riga «MB21:» in fondo. Al massimo 20.000 caratteri:
oltre, si taglia alla fine di un paragrafo e si aggiunge «(continua nella nota)». Lo usa solo «Basati su una traccia» (nota 246).
"""
import html, json, re, sys
from html.parser import HTMLParser
from pathlib import Path

PAROLE = set('Tempo Soldi Paure Credere Decisione Famiglia Piramide Critiche Amici Contatti Mercato Prodotti Entusiasmo Costanza Invito '
             'Sistema PM Avvio Sponsorizzare Duplicazione Obiettivi Leadership Relazioni Mentalità'.split()) | {'Dare Seguito'}
pul = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip().replace(' ,', ',').replace(' .', '.')
q = lambda s: "'" + str(s).replace("'", "''") + "'" if s is not None else 'null'

def corto(pezzo):
    punti = [pul(x) for x in re.findall(r'<h3[^>]*>(.*?)</h3>', pezzo) if not re.match(r'(Azioni|Termini)', pul(x))]
    principi = [pul(x) for x in re.findall(r'--en-callout:true[^>]*>(.*?)</div></div>', pezzo, re.S)]
    if not principi:   # alcuni capitoli segnano i principi con l'evidenziatore invece che con i riquadri
        principi = [p for p in (pul(x) for x in re.findall(r'<div>((?:<b>)?<span style="--en-highlight:(?:yellow|green)[^"]*">.*?)</div>', pezzo, re.S)) if p]
    azioni = []
    for blocco in re.findall(r'>\s*Azioni\s*</h[23]>(.*?)(?=<h[1-3][ >]|$)', pezzo, re.S):
        azioni += [pul(x) for x in re.findall(r'<li[^>]*>(.*?)</li>', blocco, re.S)]   # anche <li style="--en-checked:…">
    azioni = [a for a in azioni if a]
    t = []
    if punti: t.append('Punti: ' + ' · '.join(punti))
    if principi: t.append('Principi:\n' + '\n'.join('- ' + p for p in principi))
    if azioni: t.append('Azioni:\n' + '\n'.join('- ' + a for a in azioni))
    return '\n'.join(t)

MAX_INTERO, CONTINUA = 20000, '(continua nella nota)'

class _Righe(HTMLParser):
    """L'HTML di Evernote in righe di testo: una riga per titolo, paragrafo, riquadro o voce di elenco, col segno davanti."""
    def __init__(s):
        super().__init__(convert_charrefs=True); s.out, s.buf, s.pre, s.divs = [], '', '', []
    def flush(s):
        t = re.sub(r'\s+', ' ', s.buf).strip()
        if t and not (s.out and s.out[-1] == s.pre + t):   # i riquadri hanno <div> uno dentro l'altro: la stessa riga una volta sola
            s.out.append(s.pre + t)
        s.buf = ''
    def handle_starttag(s, tag, a):
        if tag in ('h1', 'h2', 'h3', 'h4', 'li', 'div', 'p', 'br'):
            s.flush()
            st = dict(a).get('style') or ''
            if tag == 'div': s.divs.append(s.pre)   # alla chiusura del <div> torna il segno di prima (dopo un riquadro, un paragrafo è un paragrafo)
            s.pre = {'h1': '# ', 'h2': '## ', 'h3': '### ', 'h4': '#### ', 'li': '- '}.get(tag) or (
                '> ' if '--en-callout:true' in st else s.pre if tag == 'div' and s.pre in ('- ', '> ') else '')
    def handle_endtag(s, tag):
        if tag in ('h1', 'h2', 'h3', 'h4', 'li', 'p'): s.flush(); s.pre = ''
        elif tag == 'div':
            s.flush()
            if s.divs: s.pre = s.divs.pop()
    def handle_data(s, d): s.buf += d

def intero(pezzo):
    """Il PLAT intero di un pezzo di nota (dall'h1 PLAT, o un capitolo h2): senza la riga «MB21:» e quello che segue, al massimo MAX_INTERO caratteri."""
    pezzo = re.split(r'<hr\s*/?>\s*(?:<div>)?\s*(?:<[^>]+>\s*)*MB21:', pezzo)[0]
    p = _Righe(); p.feed(pezzo); p.flush()
    righe = [r for r in p.out if not re.match(r'# PLAT\s*$', r) and not r.startswith('MB21:')]
    t = '\n'.join(righe)
    if len(t) <= MAX_INTERO: return t
    tenute, n = [], len(CONTINUA) + 1
    for r in righe:
        if n + len(r) + 1 > MAX_INTERO: break
        tenute.append(r); n += len(r) + 1
    return '\n'.join(tenute + [CONTINUA])

def traccia(n):
    m = re.match(r'\[BSM\]\s*(.+?)\s+-\s+(.+?)\s*\[IF\]\s*$', n['title'])
    c = n['content']
    h = re.search(r'<h1[^>]*>(?:\s*<span[^>]*>)?\s*PLAT\s*(?:</span>\s*)?</h1>', c)   # il titolo «PLAT» a volte è dentro uno <span>
    i = h.start() if h else -1
    if not m or i < 0: return None
    riga_bsm = pul(re.search(r'<b>BSM:</b>(.*?)</div>', c, re.S).group(1)) if '<b>BSM:</b>' in c else ''
    bsm = ' · '.join(x.strip() for x in riga_bsm.split('·') if x.strip() and not re.search(r'min$|Pack|pack|traccia', x))
    mb = re.search(r'MB21:\s*(?:<[^>]+>\s*)*([^<]*)', c[i:])   # dopo il PLAT: una trascrizione può contenere una vecchia riga «MB21:»
    temi = [t.strip() for t in (mb.group(1) if mb else '').split('·') if t.strip() in PAROLE]
    return dict(id=n['id'], guid=n['id'], tipo='traccia', oratore=m.group(1), titolo=m.group(2), capitolo=None, bsm=bsm, temi=temi,
                plat=corto(c[i:]), plat_intero=intero(c[i:]), aggiornata_il=n['updated'])

def libri(n, temi_capitoli):
    c, righe = n['content'], []
    pezzi = re.split(r'(<h1[^>]*>.*?</h1>)', c)
    libro, conta, autore = None, 0, re.sub(r'^\[PLAT\]\s*', '', n['title'])
    for k in range(1, len(pezzi), 2):
        tit = pul(pezzi[k])
        nome = re.sub(r'^\[BSM\]\s*|\s*\[IF\]$', '', tit)
        if ' - ' in nome and nome.split(' - ')[0].strip() == autore: libro = nome.split(' - ', 1)[1].strip()
        if libro not in temi_capitoli: continue
        for cap in re.split(r'(?=<h2[ >])', pezzi[k + 1]):
            h = re.match(r'<h2[^>]*>(.*?)</h2>', cap, re.S)
            if not h: continue
            titolo_cap = pul(h.group(1))
            temi = temi_capitoli[libro].get(titolo_cap)
            if not temi: continue
            conta += 1
            assert all(t in PAROLE for t in temi), (libro, titolo_cap, temi)
            righe.append(dict(id=f"{n['id']}#{conta}", guid=n['id'], tipo='libro', oratore=autore, titolo=libro, capitolo=titolo_cap, bsm=None,
                              temi=temi, plat=corto(cap), plat_intero=intero(cap), aggiornata_il=n['updated']))
    return righe

def main(cartella, file_temi, uscita, parziale=None):
    temi_capitoli = json.load(open(file_temi, encoding='utf-8'))
    righe, guid_cambiati = [], []
    for f in sorted(Path(cartella).glob('*.json')):
        n = json.load(open(f, encoding='utf-8'))
        if isinstance(n, list):   # righe già pronte (per le note che il collegamento a Evernote mostra senza salvarle in un file)
            for r in n: assert all(t in PAROLE for t in r['temi']), (r['id'], r['temi'])
            righe += n
            continue
        guid_cambiati.append(n['id'])
        righe += libri(n, temi_capitoli) if n['title'].startswith('[PLAT]') else [r for r in [traccia(n)] if r]
    vuote = [r for r in righe if not r['plat'] or not r['temi']]
    if parziale is None:
        assert not vuote, 'righe senza PLAT o senza temi: ' + ', '.join(r['id'] for r in vuote)
        sql = ['begin;', 'update public.n21_plat set attivo = false;']
    else:
        tutti = [g.strip() for g in Path(parziale).read_text(encoding='utf-8').split() if g.strip()]
        assert tutti, 'elenco dei guid vuoto: non spengo tutto'
        righe = [r for r in righe if r['plat'] and r['temi']]
        sql = ['begin;', 'update public.n21_plat set attivo = false where attivo and guid not in (' + ', '.join(q(g) for g in tutti) + ');']
        if guid_cambiati: sql.append('update public.n21_plat set attivo = false where guid in (' + ', '.join(q(g) for g in guid_cambiati) + ');')
    for r in righe:
        sql.append('insert into public.n21_plat (id, guid, tipo, oratore, titolo, capitolo, bsm, temi, plat, plat_intero, aggiornata_il, caricata_il, attivo) values ('
                   + ', '.join([q(r['id']), q(r['guid']), q(r['tipo']), q(r['oratore']), q(r['titolo']), q(r['capitolo']), q(r['bsm'] or None),
                                'array[' + ', '.join(q(t) for t in r['temi']) + ']::text[]', q(r['plat']), q(r.get('plat_intero') or None),
                                q(r['aggiornata_il']), 'now()', 'true'])
                   + ') on conflict (id) do update set guid = excluded.guid, tipo = excluded.tipo, oratore = excluded.oratore, titolo = excluded.titolo,'
                   ' capitolo = excluded.capitolo, bsm = excluded.bsm, temi = excluded.temi, plat = excluded.plat, plat_intero = excluded.plat_intero, aggiornata_il = excluded.aggiornata_il,'
                   ' caricata_il = now(), attivo = true;')
    sql.append('commit;')
    Path(uscita).write_text('\n'.join(sql) + '\n', encoding='utf-8')
    tr = sum(r['tipo'] == 'traccia' for r in righe)
    print(f'{len(righe)} righe: {tr} tracce, {len(righe) - tr} capitoli → {uscita}')
    if parziale is not None:   # per la routine: i conti e le righe saltate (senza parole MB21 o senza PLAT)
        print(json.dumps({'tracce': tr, 'capitoli': len(righe) - tr, 'note': len(guid_cambiati),
                          'saltate': [(r['titolo'] + (' › ' + r['capitolo'] if r['capitolo'] else '')) for r in vuote]}, ensure_ascii=False))

if __name__ == '__main__':
    a = sys.argv[1:]
    main(a[0], a[1], a[2], a[a.index('--parziale') + 1] if '--parziale' in a else None)
