#!/usr/bin/env python3
"""Nota Pagine 232: dalle note Evernote (risposte di get_note salvate in .json) all'SQL che carica la tabella n21_plat.

Nessun testo delle note sta in questo file né nel repo: le note e l'SQL prodotto restano fuori (scratchpad), e l'SQL
lo applica la Regia al rilascio, dopo la migrazione 20261203120000_n21_plat.sql.

Uso:  python3 tools/plat/plat_sql.py <cartella con le note .json> <temi_capitoli.json> <uscita.sql> [--parziale <guid_tutti.txt> [--libri <libri_attivi.json>]]
Con --parziale (nota Pagine 242, la routine «MB21 aggiorna materiale N21»): nella cartella ci sono solo le note nuove o cambiate; <guid_tutti.txt> ha i guid
di TUTTE le note che ci sono ora in Evernote (uno per riga). Si spengono le righe delle note che non ci sono più e quelle delle note cambiate, poi si
ricaricano le cambiate; le righe senza PLAT o senza temi non fermano tutto: si saltano e si elencano. Alla fine stampa una riga JSON con i conti.
--libri: {guid della nota: [titoli dei libri accesi nel database sotto quella nota]}; serve a non perdere un libro appena tolto dalla nota dell'autore.
(nella cartella vanno anche file .json con una lista di righe già pronte, con gli stessi campi della tabella)
- traccia «[BSM] Oratore - Titolo [IF]»: una riga; temi dalla riga «MB21:» in fondo, categoria dalla riga «BSM:»
- nota «[PLAT] Autore»: una riga per capitolo (h2) dei libri elencati in temi_capitoli.json
  ({"<titolo del libro come nell'h1>": {"<titolo del capitolo come nell'h2>": ["Tema", ...]}}); i capitoli non elencati restano fuori
- nota del libro «[BSM] Autore - Titolo [IF]» (formato nuovo, Ignazio 01/01/2027: una nota sola per libro, con l'h1 LIBRO, l'h1 PLAT e in fondo la riga «MB21:»):
  una riga per capitolo, presa solo da sotto l'h1 PLAT; il testo di LIBRO non entra mai. Vedi libro_nuovo(). I due formati convivono: se un libro c'è
  in tutti e due vale la nota del libro (id «guid#1001», «guid#1002»…: l'app ordina i capitoli col numero dopo «#»), le righe della nota dell'autore si spengono in fondo all'SQL.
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

# ── Formato nuovo: una nota sola per libro ──
chiave = lambda s: re.sub(r'\s+', ' ', s.replace('’', "'").replace('“', '"').replace('”', '"')).strip(' .').casefold()
TITOLO = re.compile(r'<h([1-4])(?:\s[^>]*)?>(.*?)</h\1>', re.S)
SERVIZIO = re.compile(r'(Azioni|Termini)\b')

def nota_di_libro(n):
    """Le note dei libri hanno lo stesso titolo delle tracce, «[BSM] Autore - Titolo [IF]»: le distinguono l'h1 LIBRO o la riga «BSM: Libro consigliato»."""
    c = n['content']
    return any(t.group(1) == '1' and pul(t.group(2)) == 'LIBRO' for t in TITOLO.finditer(c)) or bool(re.search(r'<b>BSM:\s*</b>\s*Libro\b', c))

def parte_plat(c):
    """(pezzi sotto l'h1 PLAT, parole della riga «MB21:» in fondo; None se la riga non c'è). Dopo PLAT le Parti e un «Bonus Book» in h1 sono ancora PLAT; un altro h1 LIBRO
    la chiude fino al PLAT seguente. La riga vale solo in fondo: se dopo c'è ancora un titolo, il libro non è finito."""
    h1 = [t for t in TITOLO.finditer(c) if t.group(1) == '1']
    segni = [(t, pul(t.group(2))) for t in h1 if pul(t.group(2)) in ('LIBRO', 'PLAT')]
    plat = [t.end() for t, nome in segni if nome == 'PLAT']
    if not plat: return [], None
    ultimo = max(t.end() for t in TITOLO.finditer(c))
    riga = next((m for m in reversed(list(re.finditer(r'MB21(?:\s|&nbsp;|<[^>]+>)*:(.*?)(?=</div>|</p>|<br|$)', c, re.S))) if m.start() >= ultimo), None)
    fine = riga.start() if riga else len(c)
    parole = [t.strip() for t in re.split('[·,]', pul(riga.group(1))) if t.strip() in PAROLE] if riga else None
    pezzi = []
    for k, (t, nome) in enumerate(segni):
        if nome == 'PLAT': pezzi.append(c[t.end():min(fine, segni[k + 1][0].start() if k + 1 < len(segni) else len(c))])
    return pezzi, parole

def _capitolo(pezzo, titoli, k):
    """Il capitolo che comincia al titolo k, fino al titolo dopo dello stesso livello o più alto, coi livelli spostati come se il capitolo fosse un h2
    e i suoi punti h3 (un «Bonus Book» in h1 può avere i punti in h2 o in h3)."""
    liv = int(titoli[k].group(1))
    fine = next((t.start() for t in titoli[k + 1:] if int(t.group(1)) <= liv), len(pezzo))
    testa, resto = titoli[k].group(0), pezzo[titoli[k].end():fine]
    livelli = [int(x) for x in re.findall(r'<h([1-6])\b', resto)]
    su = 3 - min(livelli) if livelli and liv != 2 else 0
    sposta = lambda t, f: re.sub(r'(</?h)([1-6])\b', lambda m: m.group(1) + str(min(6, f(int(m.group(2))))), t)
    return fine, sposta(testa, lambda x: 2) + sposta(resto, lambda x: x + su)

def capitoli_visti(pezzi):
    """I capitoli di un libro, approvati o no, come (pezzo, posto del titolo, titolo): stanno un livello sopra «Azioni» e «Termini» (h2 o h3; senza, h2)."""
    tutti = [list(TITOLO.finditer(p)) for p in pezzi]
    liv = [int(t.group(1)) - 1 for tt in tutti for t in tt if SERVIZIO.match(pul(t.group(2)))]
    l = max(set(liv), key=liv.count) if liv else 2
    fuori = []
    for n, (p, tt) in enumerate(zip(pezzi, tutti)):
        for k, t in enumerate(tt):
            testo = pul(p[t.end():tt[k + 1].start() if k + 1 < len(tt) else len(p)])
            if not SERVIZIO.match(pul(t.group(2))) and (int(t.group(1)) == l or int(t.group(1)) < l and testo): fuori.append((n, k, pul(t.group(2))))
    return fuori

def libro_nuovo(n, temi_capitoli, senza_parole=None):
    """(righe, motivo). Le righe solo se il libro è finito (riga «MB21:» in fondo) e ci sono tutti i capitoli già approvati; altrimenti nessuna riga e
    il motivo: chi chiama lascia nel database quello che c'è. Le parole di un libro nuovo le approva Ignazio, come per le note dell'autore."""
    if senza_parole is None: senza_parole = []   # qui finiscono i capitoli con un PLAT ma senza parole approvate
    m = re.match(r'\[BSM\]\s*(.+?)\s+-\s+(.+?)\s*\[IF\]\s*$', n['title'])
    if not m: return [], None
    autore, libro = m.groups()
    pezzi, parole = parte_plat(n['content'])
    if not pezzi: return [], None   # nota ancora senza PLAT: il suo PLAT, se c'è, sta nella nota dell'autore
    noto = next((t for t in temi_capitoli if chiave(t) == chiave(libro)), None)
    if not parole:
        return [], dict(libro=libro, gia_nel_database=noto, motivo='non finito: manca la riga MB21 in fondo' if parole is None else 'riga MB21 senza parole conosciute')
    if noto is None: return [], dict(libro=libro, motivo='da approvare', parole=parole, capitoli=[c for _, _, c in capitoli_visti(pezzi)])
    approvati = {chiave(k): (k, v) for k, v in temi_capitoli[noto].items() if v}
    righe, trovati, presi = [], set(), []
    # un punto o una Parte possono avere lo stesso titolo di un capitolo: vale quello al livello dei capitoli
    posti = [(chiave(pul(t.group(2))), t.group(1)) for p in pezzi for t in TITOLO.finditer(p) if chiave(pul(t.group(2))) in approvati]
    livelli = [l for _, l in posti]
    liv = max(set(livelli), key=lambda l: (livelli.count(l), l in '23', l == '2')) if livelli else '2'   # a pari conto, h2 poi h3
    al_livello = {nome for nome, l in posti if l == liv}
    for n_pezzo, pezzo in enumerate(pezzi):
        titoli, fino = list(TITOLO.finditer(pezzo)), 0
        for k, t in enumerate(titoli):
            nome = chiave(pul(t.group(2)))
            if t.start() < fino or nome not in approvati or (nome in al_livello and t.group(1) != liv): continue
            fino, cap = _capitolo(pezzo, titoli, k)
            titolo_cap, temi = approvati[nome]
            assert all(x in PAROLE for x in temi), (libro, titolo_cap, temi)
            presi.append((n_pezzo, k)); trovati.add(nome)   # un capitolo di solo testo (niente punti, riquadri, evidenziature o azioni) esce con «plat» vuoto: main lo salta e lo elenca, come nelle note per autore
            righe.append(dict(id=None, guid=n['id'], tipo='libro', oratore=autore, titolo=noto, capitolo=titolo_cap, bsm=None,
                              temi=temi, plat=corto(cap), plat_intero=intero(cap), aggiornata_il=n['updated']))
    mancano = [approvati[k][0] for k in approvati if k not in trovati]
    if mancano: return [], dict(libro=libro, gia_nel_database=noto, motivo='capitoli che mancano', capitoli=mancano)
    # il numero è il posto del capitolo tra tutti quelli del PLAT, anche saltati o non approvati: a una rilettura l'id resta lo stesso
    visti = {(a, b): c for a, b, c in capitoli_visti(pezzi)}
    posto = {x: 1001 + i for i, x in enumerate(sorted(set(visti) | set(presi)))}
    for r, x in zip(righe, presi): r['id'] = f"{n['id']}#{posto[x]}"
    senza_parole += [f'{libro} › {c}' for (a, b), c in visti.items() if (a, b) not in presi and chiave(c) not in approvati
                     and corto(_capitolo(pezzi[a], list(TITOLO.finditer(pezzi[a])), b)[1])]
    if not any(r['plat'] for r in righe): return [], dict(libro=libro, gia_nel_database=noto, motivo='nessun capitolo con punti, principi o azioni')
    return righe, None

# Niente doppioni: un libro che c'è nella nota del libro (id «…#1001» e seguenti) spegne le righe dello stesso libro prese dalla nota dell'autore.
UNA_VOLTA = ("update public.n21_plat a set attivo = false where a.attivo and a.tipo = 'libro' and a.id !~ '#1[0-9]{3}$' and exists (select 1 from public.n21_plat b"
             " where b.attivo and b.tipo = 'libro' and b.id ~ '#1[0-9]{3}$' and b.titolo = a.titolo);")

def main(cartella, file_temi, uscita, parziale=None, attivi=None):
    temi_capitoli = json.load(open(file_temi, encoding='utf-8'))
    righe, guid_cambiati, in_attesa, senza_parole = [], [], [], []
    note = [json.load(open(f, encoding='utf-8')) for f in sorted(Path(cartella).glob('*.json'))]
    di_libro = lambda n: isinstance(n, dict) and not n['title'].startswith('[PLAT]') and nota_di_libro(n)
    for n in sorted(note, key=lambda n: not di_libro(n)):   # prima le note dei libri: le note per autore devono sapere quali libri aspettano
        if isinstance(n, list):   # righe già pronte (per le note che il collegamento a Evernote mostra senza salvarle in un file)
            for r in n: assert all(t in PAROLE for t in r['temi']), (r['id'], r['temi'])
            righe += n
            continue
        if di_libro(n):
            nuove, motivo = libro_nuovo(n, temi_capitoli, senza_parole)
            if motivo: in_attesa.append(motivo)
            if nuove: guid_cambiati.append(n['id']); righe += nuove   # se non è pronto, le righe che ci sono restano come sono
            continue
        if n['title'].startswith('[PLAT]'):
            # un libro che nel database sta sotto questa nota ma qui non c'è più, e che non arriva adesso dalla nota del libro: la nota dell'autore
            # aspetta (le sue righe restano tutte), così il libro non sparisce e i numeri degli altri capitoli non lo sovrascrivono
            dentro = {chiave(r['titolo']) for r in libri(n, temi_capitoli) + righe}
            tolti = [t for t in (attivi or {}).get(n['id'], []) if chiave(t) not in dentro]
            if tolti: in_attesa.append(dict(libro=n['title'], motivo='rimandata: non trovo più ' + ', '.join(tolti))); continue
        guid_cambiati.append(n['id'])
        righe += libri(n, temi_capitoli) if n['title'].startswith('[PLAT]') else [r for r in [traccia(n)] if r]
    vuote = [r for r in righe if not r['plat'] or not r['temi']]
    if parziale is None:
        assert not vuote, 'righe senza PLAT o senza temi: ' + ', '.join(r['id'] for r in vuote)
        fermi = [a['libro'] for a in in_attesa if a.get('gia_nel_database')]
        assert not fermi, 'libri già nel database ma non pronti, non spengo tutto: ' + ', '.join(fermi)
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
    sql += [UNA_VOLTA, 'commit;']
    Path(uscita).write_text('\n'.join(sql) + '\n', encoding='utf-8')
    tr = sum(r['tipo'] == 'traccia' for r in righe)
    print(f'{len(righe)} righe: {tr} tracce, {len(righe) - tr} capitoli → {uscita}')
    if parziale is None and in_attesa: print('libri in attesa: ' + json.dumps(in_attesa, ensure_ascii=False))
    if parziale is not None:   # per la routine: i conti e le righe saltate (senza parole MB21 o senza PLAT)
        print(json.dumps({'tracce': tr, 'capitoli': len(righe) - tr, 'note': len(guid_cambiati),
                          'saltate': [(r['titolo'] + (' › ' + r['capitolo'] if r['capitolo'] else '')) for r in vuote],
                          'libri_in_attesa': in_attesa, 'capitoli_senza_parole': senza_parole}, ensure_ascii=False))

if __name__ == '__main__':
    a = sys.argv[1:]
    dopo = lambda nome: a[a.index(nome) + 1] if nome in a else None
    main(a[0], a[1], a[2], dopo('--parziale'), json.load(open(dopo('--libri'), encoding='utf-8')) if dopo('--libri') else None)
