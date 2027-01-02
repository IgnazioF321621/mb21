// MB21 · la pagina «Materiale BSM» (Ignazio 23/12/2026: «una dashboard che poi va all'interno di MB21 con tutto il materiale BSM ad oggi selezionato ed
// elaborato»; «ok procedi» sul disegno): una tessera di Esplora, per tutti quelli che entrano. Solo definizioni; lo stile .mt-* è in index.html.
// Legge `n21_plat` (le tracce BSM e i capitoli dei libri già elaborati, gli stessi di «Basati su una traccia» nei prompt) e non scrive niente.
// All'apertura si leggono solo i titoli (una volta all'ora al massimo); il testo di una voce si legge quando la si tocca e resta in memoria.
// La ricerca (Ignazio 23/12/2026: «se io metto un argomento, ad esempio integrità, non mi spunta nulla») guarda anche dentro i testi: la fa il database e
// torna solo l'elenco delle voci, una richiesta per parola, tenuta in `MT.nei` ({ parola: Set degli id }, false se non è riuscita).
// I testi stanno solo nel database, mai nell'archivio.
const MT = { righe: null, letta: 0, cerca: '', autore: '', argomento: null, parola: null, libro: null, nei: new Map(), attesa: null, premuto: false, daRifare: false };
const MT_DURATA = 3600000;

// ── Regole pure (prove: tools/banco/prova_materiale_bsm.js) ──
// «Avvio · Dare Seguito · 41 min» → gli argomenti (anche due) e i minuti
function mtArgomenti(bsm) {
  const pezzi = String(bsm || '').split('·').map(x => x.trim()).filter(Boolean), minuti = pezzi.find(x => /^\d+ min$/.test(x)) || '';
  const argomenti = pezzi.filter(x => x !== minuti);
  return { argomenti: argomenti.length ? argomenti : ['Altro'], minuti };
}
const mtPerNome = (a, b) => String(a).localeCompare(String(b), 'it', { sensitivity: 'base', numeric: true });
// le voci raccolte per argomento (le tracce) o per parola chiave (tracce e capitoli), dal più ricco; una voce con due argomenti sta in tutti e due
function mtPerArgomento(tracce, nomi = r => mtArgomenti(r.bsm).argomenti) {
  const per = new Map();
  for (const r of tracce) for (const a of nomi(r)) { if (!per.has(a)) per.set(a, []); per.get(a).push(r); }
  return [...per].map(([nome, righe]) => ({ nome, righe: righe.sort((a, b) => mtPerNome(a.titolo, b.titolo) || mtPerNome(a.oratore, b.oratore)) }))
    .sort((a, b) => b.righe.length - a.righe.length || mtPerNome(a.nome, b.nome));
}
// Le parole chiave (Ignazio 23/12/2026: «argomento per il materiale BSM, parole chiave… dalle parole MB21 in PLAT»): `temi`, le stesse parole per tracce e
// libri, quindi sotto ognuna le tracce e i capitoli che ne parlano; i capitoli nell'ordine del loro libro
function mtPerParola(righe) {
  const posto = new Map(MB21Lista.gruppiTracce(righe).libri.flatMap(l => l.capitoli).map((r, i) => [r.id, i]));
  return mtPerArgomento(righe, r => r.temi || []).map(p => ({ nome: p.nome, quante: p.righe.length, tracce: p.righe.filter(r => r.tipo !== 'libro'),
    capitoli: p.righe.filter(r => r.tipo === 'libro').sort((a, b) => posto.get(a.id) - posto.get(b.id)) }));
}
// Le parole cercate, senza accenti: quelle di una o due lettere («la», «di») contano solo se non ce ne sono altre
function mtParole(testo) {
  const tutte = [...new Set(mtPiega(testo).split(/[^a-z0-9]+/).filter(Boolean))], lunghe = tutte.filter(p => p.length > 2);
  return lunghe.length ? lunghe : tutte;
}
const mtPiega = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// «integrita» → «integrit[aàáâä]»: trova la parola con o senza accento, nel database e nel testo aperto
const MT_ACCENTI = { a: '[aàáâä]', e: '[eèéêë]', i: '[iìíîï]', o: '[oòóôö]', u: '[uùúûü]' };
const mtSchema = parola => parola.replace(/[aeiou]/g, x => MT_ACCENTI[x]);
// La ricerca che fa il database, riga per riga (`(?n)`) e all'inizio di parola; le righe dei titoli fissi non contano: ci sono in tutte le voci
const mtRicercaTesto = parola => '(?n)^(?!##+ (punti e lezioni|azioni|termini)[ ✔]*$).*\\m' + mtSchema(parola);
// Le voci trovate: ogni parola sta nel titolo, oratore, temi o argomento (cercaTracce) oppure nel testo (`nei`); prima quelle trovate senza il testo
function mtTrova(righe, cerca, nei) {
  const parole = mtParole(cerca);
  if (!parole.length) return [];
  const fuori = parole.map(p => new Set(MB21Lista.cercaTracce(righe, p, Infinity).map(r => r.id)));
  const g = MB21Lista.gruppiTracce(righe), ordine = [...g.tracce.flatMap(o => o.righe), ...g.libri.flatMap(l => l.capitoli)];
  const subito = r => fuori.every(s => s.has(r.id));
  const trovate = ordine.filter(r => parole.every((p, i) => fuori[i].has(r.id) || (nei.get(p) || new Set()).has(r.id)));
  return [...trovate.filter(subito), ...trovate.filter(r => !subito(r))];
}
// il testo reso innocuo, con le parole cercate evidenziate (tutta la parola: «paur» segna «paura» e «paure»)
function mtSegna(testo, parole) {
  if (!parole.length) return esc(testo);
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])((?:${parole.map(mtSchema).join('|')})[\\p{L}\\p{N}]*)`, 'giu');
  return esc(String(testo).replace(re, '$1\u0001$2\u0002')).replace(/\u0001/g, '<mark>').replace(/\u0002/g, '</mark>');
}
// Il testo elaborato (titoli «##», «###», «####», «> » riquadri, «- » elenchi) in parti: { azioni: [pezzi], parti: [{ titolo, pezzi }], termini: [pezzi] };
// un pezzo è { t: 'voce' | 'testo' | 'lezione' | 'punto', x }. «Punti e Lezioni» e il nome del capitolo in cima non si ripetono (sono già il titolo del foglio)
function mtParti(testo) {
  const r = { azioni: [], parti: [], termini: [] };
  let dove = null;
  const parte = titolo => { r.parti.push({ titolo, pezzi: [] }); dove = r.parti[r.parti.length - 1].pezzi; };
  for (const riga of String(testo || '').split('\n').map(x => x.trim()).filter(Boolean)) {
    const m = riga.match(/^(#{2,4})\s+(.+)$/);
    if (m) {
      const titolo = m[2].replace(/\s*✔\s*$/, '').trim();
      if (m[1].length < 4 && /^azioni$/i.test(titolo)) dove = r.azioni;
      else if (m[1].length < 4 && /^termini$/i.test(titolo)) dove = r.termini;
      else if (m[1] === '##') dove = null;
      else if (m[1] === '###') parte(titolo);
      else { if (!dove) parte(''); dove.push({ t: 'voce', x: titolo }); }
      continue;
    }
    if (!dove) parte('');
    if (riga.startsWith('> ')) dove.push({ t: 'lezione', x: riga.slice(2) });
    else if (riga.startsWith('- ')) dove.push({ t: 'punto', x: riga.slice(2) });
    else dove.push({ t: 'testo', x: riga });
  }
  r.parti = r.parti.filter(p => p.pezzi.length);
  return r;
}

// Le Azioni e i Termini di un libro stanno a parte, non dentro un capitolo (Ignazio 02/01/2027: «azioni è quello su cui dobbiamo costruire poi tutto»).
// Per ora vale per i libri dalla nota unica (numeri dal #1001 in poi, tools/plat/plat_sql.py); gli altri restano com'erano finché non lo decide lui
const mtLibroNuovo = r => r.tipo === 'libro' && /#1\d{3}$/.test(r.id);
const MT_DEL_LIBRO = { azioni: 'Azioni', termini: 'Termini' };
// i pezzi di tutto il libro, nell'ordine dei capitoli; il nome del capitolo sopra i suoi solo se vengono da più di uno
function mtDelLibro(capitoli, cosa) {
  const gruppi = capitoli.map(c => ({ capitolo: c.capitolo, pezzi: mtParti(c.plat_intero || c.plat)[cosa] })).filter(g => g.pezzi.length);
  return gruppi.length > 1 ? gruppi.flatMap(g => [{ t: 'voce', x: g.capitolo }, ...g.pezzi]) : gruppi.flatMap(g => g.pezzi);
}

// ── La pagina ──
async function apriMateriale() {
  const fresca = MT.righe && Date.now() - MT.letta < MT_DURATA;
  if (!fresca) {
    app.innerHTML = mtTesta('') + '<div class="vuoto">Carico…</div>'; mtCollegaTesta();
    const { data, error } = await dbq('materiale BSM', supa.from('n21_plat').select('id, tipo, oratore, titolo, capitolo, bsm, temi, caricata_il').eq('attivo', true));
    if (!error && data) {
      // `plat: true`: ogni riga ha il suo testo (nel database è obbligatorio); lo chiedono gruppiTracce e cercaTracce, le regole condivise con i prompt
      MT.righe = data.map(r => ({ ...r, plat: true })); MT.letta = Date.now(); MT.nei = new Map();
    }
    if (ST.tab !== 'materiale') return;   // nel frattempo si è cambiata pagina
    if (!MT.righe) {
      app.innerHTML = mtTesta('') + `<div class="avviso">Non riesco a caricare il materiale: controlla la connessione e riprova.</div>${versione()}`;
      return mtCollegaTesta();
    }
  }
  MT.cerca = ''; MT.autore = ''; MT.argomento = null; MT.parola = null; MT.libro = null;
  disegnaMateriale();
}
function mtTesta(sotto, dopo = '') {
  return testaZonaV5({ colore: 'var(--z-materiale)', torna: 'Esplora', tornaId: 'v5-indietro', titolo: 'Materiale BSM', sotto, ps: false, dopo });
}
function mtCollegaTesta() {
  document.getElementById('v5-indietro').onclick = () => { ST.tab = 'esplora'; mostraTab(); window.scrollTo(0, 0); };
  collegaTestaV5();
}
function disegnaMateriale() {
  const g = MB21Lista.gruppiTracce(MT.righe), capitoli = g.libri.reduce((n, l) => n + l.capitoli.length, 0);
  const ultimo = MT.righe.reduce((m, r) => (r.caricata_il && (!m || Date.parse(r.caricata_il) > Date.parse(m)) ? r.caricata_il : m), null);
  const quando = ultimo ? 'aggiornato il ' + new Date(ultimo).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(', ', ' alle ') : '';
  const conto = (n, uno, tanti) => `<div><b>${n}</b><span>${n === 1 ? uno : tanti}</span></div>`;
  const autori = [...new Set(MT.righe.map(r => r.oratore))].sort(mtPerNome);
  app.innerHTML = mtTesta(quando, `<div class="mt-conti">${conto(g.quante, 'traccia', 'tracce')}${conto(g.libri.length, 'libro', 'libri')}${conto(capitoli, 'capitolo', 'capitoli')}${conto(mtPerArgomento(MT.righe.filter(r => r.tipo !== 'libro')).length, 'argomento', 'argomenti')}</div>`)
    + `<div class="cerca"><input id="mt-cerca" type="text" enterkeyhint="search" autocomplete="off" placeholder="Cerca un argomento" value="${esc(MT.cerca)}">
      <button id="mt-via" aria-label="Cancella" ${MT.cerca ? '' : 'hidden'}>${ic('chiudi')}</button></div>
    ${tendina5Html(`<span><small>Oratore o autore</small> <b>${esc(MT.autore || 'Tutti')}</b></span>`, ['', ...autori].map(a =>
      `<button type="button" data-mt-autore="${esc(a)}" class="${a === MT.autore ? 'scelto' : ''}"><span>${esc(a || 'Tutti')}</span>${a === MT.autore ? '<b>✓</b>' : ''}</button>`).join(''))}
    <div id="mt-corpo">${mtCorpo()}</div>${versione()}`;
  mtCollegaTesta();
  collegaTendine5(app);
  app.querySelectorAll('[data-mt-autore]').forEach(b => { b.onclick = () => { MT.autore = b.dataset.mtAutore; MT.argomento = null; MT.parola = null; MT.libro = null; disegnaMateriale(); }; });
  const inp = document.getElementById('mt-cerca'), via = document.getElementById('mt-via');
  inp.oninput = () => { MT.cerca = inp.value; via.hidden = !MT.cerca; mtRidisegna(); clearTimeout(MT.attesa); MT.attesa = setTimeout(mtCercaNeiTesti, 350); };
  via.onclick = () => { MT.cerca = ''; inp.value = ''; via.hidden = true; mtRidisegna(); inp.focus(); };
  mtCollegaCorpo();
  mtSeguiTocco();
}
// le parole di almeno tre lettere non ancora cercate: una richiesta ciascuna, all'inizio di parola; una non riuscita si riprova alla ricerca dopo
async function mtCercaNeiTesti() {
  const parole = mtParole(MT.cerca).filter(p => p.length > 2 && !MT.nei.get(p)), nei = MT.nei;
  if (!parole.length) return;
  await Promise.all(parole.map(async p => {
    const { data, error } = await dbq('cerca nei testi del materiale BSM', supa.from('n21_plat').select('id').eq('attivo', true).filter('plat_intero', 'imatch', mtRicercaTesto(p)));
    nei.set(p, error || !data ? false : new Set(data.map(r => r.id)));
  }));
  if (MT.premuto) { MT.daRifare = true; return; }   // il dito è su una voce: l'elenco si rifà appena il tocco è finito, se no il tocco si perde
  mtRifaiSeAperta();
}
function mtRifaiSeAperta() { MT.daRifare = false; if (ST.tab === 'materiale' && document.getElementById('mt-corpo')) mtRidisegna(); }
function mtSeguiTocco() {
  document.getElementById('mt-corpo').addEventListener('pointerdown', () => {
    MT.premuto = true;
    const finito = () => {
      removeEventListener('pointerup', finito); removeEventListener('pointercancel', finito);
      setTimeout(() => { MT.premuto = false; if (MT.daRifare) mtRifaiSeAperta(); }, 60);   // dopo il «click», che arriva subito dopo
    };
    addEventListener('pointerup', finito); addEventListener('pointercancel', finito);
  });
}
function mtRidisegna() { document.getElementById('mt-corpo').innerHTML = mtCorpo(); mtCollegaCorpo(); }
function mtCollegaCorpo() {
  const el = document.getElementById('mt-corpo');
  for (const [dato, campo] of [['mtArg', 'argomento'], ['mtParola', 'parola'], ['mtLibro', 'libro']]) {
    const righe = () => [...document.querySelectorAll('#mt-corpo button')].filter(b => dato in b.dataset);
    righe().forEach(b => { b.onclick = () => {
      const nome = b.dataset[dato], prima = b.getBoundingClientRect().top;
      MT[campo] = MT[campo] === nome ? null : nome; mtRidisegna();
      // se sopra si è chiuso un elenco lungo, la riga toccata resta sotto il dito
      window.scrollBy(0, righe().find(x => x.dataset[dato] === nome).getBoundingClientRect().top - prima);
    }; });
  }
  el.querySelectorAll('[data-mt-cosa]').forEach(b => { b.onclick = () => mtApriLibro(b.dataset.titolo, b.dataset.mtCosa); });
  el.querySelectorAll('[data-mt]').forEach(b => { b.onclick = () => mtApri(MT.righe.find(r => r.id === b.dataset.mt)); });
}
function mtVoce(r, titolo, sotto, dentro) {
  return `<button class="mt-voce${dentro ? ' dentro' : ''}" data-mt="${esc(r.id)}"><span><b>${esc(titolo)}</b>${sotto ? `<small>${esc(sotto)}</small>` : ''}</span><em>›</em></button>`;
}
const mtVoceLibro = (l, cosa) => (l.capitoli.some(mtLibroNuovo)
  ? `<button class="mt-voce dentro mt-${cosa}" data-mt-cosa="${cosa}" data-titolo="${esc(l.titolo)}"><span><b>${cosa === 'azioni' ? ic('fatto') : ''}${MT_DEL_LIBRO[cosa]}</b></span><em>›</em></button>` : '');
const mtSottoTraccia = r => [r.oratore, mtArgomenti(r.bsm).minuti].filter(Boolean).join(' · ');
function mtCorpo() {
  const righe = MT.righe.filter(r => !MT.autore || r.oratore === MT.autore);
  if (!righe.length) return '<div class="vuoto">Per ora non c\'è materiale da leggere.</div>';
  const elenco = (titolo, voci) => (voci ? `<div><h2>${titolo}</h2><div class="mt-elenco">${voci}</div></div>` : '');
  if (MT.cerca.trim()) {
    const trovate = mtTrova(righe, MT.cerca, MT.nei), tracce = trovate.filter(r => r.tipo !== 'libro'), capitoli = trovate.filter(r => r.tipo === 'libro');
    const nei = mtParole(MT.cerca).filter(p => p.length > 2).map(p => MT.nei.get(p));
    const nota = nei.includes(undefined) ? '<div class="mt-nota">Cerco anche nei testi…</div>' : nei.includes(false) ? '<div class="avviso">Non riesco a cercare nei testi: controlla la connessione e riprova.</div>' : '<div class="mt-nota"></div>';   // vuota tiene il suo posto: l'elenco non si sposta quando la ricerca finisce
    if (!trovate.length && nei.some(x => !x)) return nota;
    if (!trovate.length) return nota + `<div class="vuoto">Niente con «${esc(MT.cerca.trim())}»${MT.autore ? ` di ${esc(MT.autore)}` : ''}. Prova con un'altra parola.</div>`;
    return nota + `<div class="mt-due">${elenco(`Tracce (${tracce.length})`, tracce.map(r => mtVoce(r, r.titolo, mtSottoTraccia(r))).join(''))}${
      elenco(`Capitoli dei libri (${capitoli.length})`, capitoli.map(r => mtVoce(r, r.capitolo || r.titolo, `${r.titolo} · ${r.oratore}`)).join(''))}</div>`;
  }
  const g = MB21Lista.gruppiTracce(righe), argomenti = mtPerArgomento(righe.filter(r => r.tipo !== 'libro')), parole = mtPerParola(righe);
  const riga = (dato, nome, quante, massimo, aperto) => `<button class="mt-riga" data-mt-${dato}="${esc(nome)}" aria-expanded="${aperto}"><b>${esc(nome)}</b><span class="mt-barra"><i style="width:${Math.round(quante / massimo * 100)}%"></i></span><strong>${quante}</strong><em>▾</em></button>`;
  const gruppo = (titolo, voci) => (voci.length ? `<div class="mt-gruppo">${titolo} (${voci.length})</div>${voci.join('')}` : '');
  return `<div class="mt-due"><div>${elenco('Tracce per argomento', argomenti.map(a => {
    const aperto = MT.argomento === a.nome;
    return riga('arg', a.nome, a.righe.length, argomenti[0].righe.length, aperto)
      + (aperto ? a.righe.map(r => mtVoce(r, r.titolo, mtSottoTraccia(r), true)).join('') : '');
  }).join(''))}${elenco('Libri', g.libri.map(l => {
    const aperto = MT.libro === l.titolo;
    return `<button class="mt-voce" data-mt-libro="${esc(l.titolo)}" aria-expanded="${aperto}"><span><b>${esc(l.titolo)}</b><small>${esc(l.autore)} · ${l.capitoli.length === 1 ? '1 capitolo' : `${l.capitoli.length} capitoli`}</small></span><em>▾</em></button>`
      + (aperto ? mtVoceLibro(l, 'azioni') + l.capitoli.map(r => mtVoce(r, r.capitolo || r.titolo, '', true)).join('') + mtVoceLibro(l, 'termini') : '');
  }).join(''))}</div>${elenco('Parole chiave', parole.map(p => {
    const aperto = MT.parola === p.nome;
    return riga('parola', p.nome, p.quante, parole[0].quante, aperto)
      + (aperto ? gruppo('Tracce', p.tracce.map(r => mtVoce(r, r.titolo, mtSottoTraccia(r), true)))
        + gruppo('Capitoli dei libri', p.capitoli.map(r => mtVoce(r, r.capitolo || r.titolo, `${r.titolo} · ${r.oratore}`, true))) : '');
  }).join(''))}</div>`;
}

// ── Il foglio di una voce: di chi è, le azioni in cima, poi il testo parte per parte ──
function mtPezzi(pezzi, parole) {
  let html = '', lista = [];
  const chiudi = () => { if (lista.length) html += `<ul>${lista.map(x => `<li>${mtSegna(x, parole)}</li>`).join('')}</ul>`; lista = []; };
  for (const p of pezzi) {
    if (p.t === 'punto') { lista.push(p.x); continue; }
    chiudi();
    html += p.t === 'voce' ? `<b class="trn-pal-voce">${mtSegna(p.x, parole)}</b>` : p.t === 'lezione' ? `<div class="mt-lezione">${mtSegna(p.x, parole)}</div>` : `<p>${mtSegna(p.x, parole)}</p>`;
  }
  chiudi();
  return html;
}
// arrivando da una ricerca (`parole`) sono aperte solo le parti che ne parlano, con le parole evidenziate; se no le Azioni e la prima parte
// con `aParte` (i libri nuovi) Azioni e Termini non stanno nel capitolo: in fondo i tasti che li aprono, segnati se la parola cercata è lì
function mtTestoHtml(testo, parole = [], aParte = false) {
  const t = mtParti(testo);
  let tasti = '';
  if (aParte) for (const cosa of ['azioni', 'termini']) {
    if (t[cosa].length) tasti += `<button class="mt-voce" data-mt-cosa="${cosa}"><span><b>${mtPezzi(t[cosa], parole).includes('<mark>') ? `<mark>${MT_DEL_LIBRO[cosa]} del libro</mark>` : `${MT_DEL_LIBRO[cosa]} del libro`}</b></span><em>›</em></button>`;
    t[cosa] = [];
  }
  const tutti = [t.azioni, t.termini, ...t.parti.map(p => [{ x: p.titolo }, ...p.pezzi])], cerco = tutti.some(z => z.some(p => mtSegna(p.x, parole).includes('<mark>')));
  const blocco = (titolo, pezzi, aperto, fisso) => {
    const dentro = mtPezzi(pezzi, parole), testa = fisso ? titolo : mtSegna(titolo, parole);
    return `<details class="trn-capitolo"${(cerco ? (testa + dentro).includes('<mark>') : aperto) ? ' open' : ''}><summary>${testa}</summary>${dentro}</details>`;
  };
  return (t.azioni.length ? blocco('Azioni', t.azioni, true, true) : '')
    + t.parti.map((p, i) => (p.titolo ? blocco(p.titolo, p.pezzi, i === 0) : `<div class="trn-capitolo">${mtPezzi(p.pezzi, parole)}</div>`)).join('')
    + (t.termini.length ? blocco('Termini', t.termini, false, true) : '') + tasti;
}
function mtFoglio(testa, meta) {
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto trn-foglio mt-foglio" style="--col:var(--z-materiale)">${testa}
    <div class="trn-foglio-corpo"><div class="trn-meta">${meta}</div><div class="mt-testo"><div class="vuoto">Carico…</div></div></div></div>`;
  document.body.appendChild(velo);
  velo.onclick = ev => { if (ev.target === velo) velo.remove(); };
  velo.querySelector('.trn-x').onclick = () => velo.remove();
  return velo;
}
// il foglio delle Azioni (o dei Termini) di tutto un libro; si legge dal titolo, così si apre anche da Oggi
async function mtApriLibro(titolo, cosa, parole = []) {
  const velo = mtFoglio(trnTesta(cosa === 'azioni' ? 'fatto' : 'libro', titolo, MT_DEL_LIBRO[cosa]), '');
  const { data, error } = await dbq('azioni e termini di un libro', supa.from('n21_plat').select('id, tipo, oratore, titolo, capitolo, plat, plat_intero').eq('attivo', true).eq('tipo', 'libro').eq('titolo', titolo));
  const libro = !error && data ? MB21Lista.gruppiTracce(data).libri[0] : null, pezzi = libro ? mtDelLibro(libro.capitoli, cosa) : [];
  if (libro) velo.querySelector('.trn-meta').textContent = libro.autore;
  velo.querySelector('.mt-testo').innerHTML = pezzi.length ? mtPezzi(pezzi, parole)
    : libro ? `<div class="vuoto">In questo libro non ci sono ${cosa}.</div>` : '<div class="avviso">Non riesco a caricare il testo: controlla la connessione e riprova.</div>';
}
// `cerca` = le parole da evidenziare: da Oggi (pagina-tecnica.js) nessuna, anche se in «Materiale BSM» è rimasta una ricerca
async function mtApri(r, cerca = MT.cerca) {
  if (!r) return;
  const libro = r.tipo === 'libro', a = mtArgomenti(r.bsm), parole = mtParole(cerca);
  const velo = mtFoglio(trnTesta(libro ? 'libro' : 'audio', libro ? r.titolo : 'Traccia BSM · ' + a.argomenti.join(' · '), libro ? r.capitolo || r.titolo : r.titolo),
    `${esc(libro ? r.oratore : mtSottoTraccia(r))}${(r.temi || []).length ? `<br>Parole chiave: ${esc(r.temi.join(' · '))}` : ''}`);
  if (!r.testo) {
    const { data, error } = await dbq('testo del materiale BSM', supa.from('n21_plat').select('plat, plat_intero').eq('id', r.id).maybeSingle());
    if (!error && data) r.testo = data.plat_intero || data.plat;   // senza il testo intero, quello corto
  }
  velo.querySelector('.mt-testo').innerHTML = r.testo ? mtTestoHtml(r.testo, parole, mtLibroNuovo(r)) : '<div class="avviso">Non riesco a caricare il testo: controlla la connessione e riprova.</div>';
  velo.querySelectorAll('[data-mt-cosa]').forEach(b => { b.onclick = () => { velo.remove(); mtApriLibro(r.titolo, b.dataset.mtCosa, parole); }; });
}
