// MB21 · la pagina «Materiale BSM» (Ignazio 23/12/2026: «una dashboard che poi va all'interno di MB21 con tutto il materiale BSM ad oggi selezionato ed
// elaborato»; «ok procedi» sul disegno): una tessera di Esplora, per tutti quelli che entrano. Solo definizioni; lo stile .mt-* è in index.html.
// Legge `n21_plat` (le tracce BSM e i capitoli dei libri già elaborati, gli stessi di «Basati su una traccia» nei prompt) e non scrive niente.
// All'apertura si leggono solo i titoli (una volta all'ora al massimo); il testo di una voce si legge quando la si tocca e resta in memoria.
// I testi stanno solo nel database, mai nell'archivio.
const MT = { righe: null, letta: 0, cerca: '', autore: '', argomento: null, libro: null };
const MT_DURATA = 3600000;

// ── Regole pure (prove: tools/banco/prova_materiale_bsm.js) ──
// «Avvio · Dare Seguito · 41 min» → gli argomenti (anche due) e i minuti
function mtArgomenti(bsm) {
  const pezzi = String(bsm || '').split('·').map(x => x.trim()).filter(Boolean), minuti = pezzi.find(x => /^\d+ min$/.test(x)) || '';
  const argomenti = pezzi.filter(x => x !== minuti);
  return { argomenti: argomenti.length ? argomenti : ['Altro'], minuti };
}
const mtPerNome = (a, b) => String(a).localeCompare(String(b), 'it', { sensitivity: 'base', numeric: true });
// le tracce per argomento, dal più ricco; una traccia con due argomenti sta in tutti e due
function mtPerArgomento(tracce) {
  const per = new Map();
  for (const r of tracce) for (const a of mtArgomenti(r.bsm).argomenti) { if (!per.has(a)) per.set(a, []); per.get(a).push(r); }
  return [...per].map(([nome, righe]) => ({ nome, righe: righe.sort((a, b) => mtPerNome(a.titolo, b.titolo) || mtPerNome(a.oratore, b.oratore)) }))
    .sort((a, b) => b.righe.length - a.righe.length || mtPerNome(a.nome, b.nome));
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

// ── La pagina ──
async function apriMateriale() {
  const fresca = MT.righe && Date.now() - MT.letta < MT_DURATA;
  if (!fresca) {
    app.innerHTML = mtTesta('') + '<div class="vuoto">Carico…</div>'; mtCollegaTesta();
    const { data, error } = await dbq('materiale BSM', supa.from('n21_plat').select('id, tipo, oratore, titolo, capitolo, bsm, temi, caricata_il').eq('attivo', true));
    if (!error && data) {
      // `plat: true`: ogni riga ha il suo testo (nel database è obbligatorio); lo chiedono gruppiTracce e cercaTracce, le regole condivise con i prompt
      MT.righe = data.map(r => ({ ...r, plat: true })); MT.letta = Date.now();
    }
    if (ST.tab !== 'materiale') return;   // nel frattempo si è cambiata pagina
    if (!MT.righe) {
      app.innerHTML = mtTesta('') + `<div class="avviso">Non riesco a caricare il materiale: controlla la connessione e riprova.</div>${versione()}`;
      return mtCollegaTesta();
    }
  }
  MT.cerca = ''; MT.autore = ''; MT.argomento = null; MT.libro = null;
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
  app.innerHTML = mtTesta(quando, `<div class="mt-conti">${conto(g.quante, 'traccia', 'tracce')}${conto(g.libri.length, 'libro', 'libri')}${conto(capitoli, 'capitolo', 'capitoli')}</div>`)
    + `<div class="cerca"><input id="mt-cerca" type="text" enterkeyhint="search" autocomplete="off" placeholder="Cerca un tema o un titolo" value="${esc(MT.cerca)}">
      <button id="mt-via" aria-label="Cancella" ${MT.cerca ? '' : 'hidden'}>${ic('chiudi')}</button></div>
    ${tendina5Html(`<span><small>Oratore o autore</small> <b>${esc(MT.autore || 'Tutti')}</b></span>`, ['', ...autori].map(a =>
      `<button type="button" data-mt-autore="${esc(a)}" class="${a === MT.autore ? 'scelto' : ''}"><span>${esc(a || 'Tutti')}</span>${a === MT.autore ? '<b>✓</b>' : ''}</button>`).join(''))}
    <div id="mt-corpo">${mtCorpo()}</div>${versione()}`;
  mtCollegaTesta();
  collegaTendine5(app);
  app.querySelectorAll('[data-mt-autore]').forEach(b => { b.onclick = () => { MT.autore = b.dataset.mtAutore; MT.argomento = null; MT.libro = null; disegnaMateriale(); }; });
  const inp = document.getElementById('mt-cerca'), via = document.getElementById('mt-via');
  inp.oninput = () => { MT.cerca = inp.value; via.hidden = !MT.cerca; mtRidisegna(); };
  via.onclick = () => { MT.cerca = ''; inp.value = ''; via.hidden = true; mtRidisegna(); inp.focus(); };
  mtCollegaCorpo();
}
function mtRidisegna() { document.getElementById('mt-corpo').innerHTML = mtCorpo(); mtCollegaCorpo(); }
function mtCollegaCorpo() {
  const el = document.getElementById('mt-corpo');
  el.querySelectorAll('[data-mt-arg]').forEach(b => { b.onclick = () => { MT.argomento = MT.argomento === b.dataset.mtArg ? null : b.dataset.mtArg; mtRidisegna(); }; });
  el.querySelectorAll('[data-mt-libro]').forEach(b => { b.onclick = () => { MT.libro = MT.libro === b.dataset.mtLibro ? null : b.dataset.mtLibro; mtRidisegna(); }; });
  el.querySelectorAll('[data-mt]').forEach(b => { b.onclick = () => mtApri(MT.righe.find(r => r.id === b.dataset.mt)); });
}
function mtVoce(r, titolo, sotto, dentro) {
  return `<button class="mt-voce${dentro ? ' dentro' : ''}" data-mt="${esc(r.id)}"><span><b>${esc(titolo)}</b>${sotto ? `<small>${esc(sotto)}</small>` : ''}</span><em>›</em></button>`;
}
const mtSottoTraccia = r => [r.oratore, mtArgomenti(r.bsm).minuti].filter(Boolean).join(' · ');
function mtCorpo() {
  const righe = MT.righe.filter(r => !MT.autore || r.oratore === MT.autore);
  if (!righe.length) return '<div class="vuoto">Per ora non c\'è materiale da leggere.</div>';
  const elenco = (titolo, voci) => (voci ? `<div><h2>${titolo}</h2><div class="mt-elenco">${voci}</div></div>` : '');
  if (MT.cerca.trim()) {
    const trovate = MB21Lista.cercaTracce(righe, MT.cerca, Infinity), tracce = trovate.filter(r => r.tipo !== 'libro'), capitoli = trovate.filter(r => r.tipo === 'libro');
    if (!trovate.length) return `<div class="vuoto">Niente con «${esc(MT.cerca.trim())}»${MT.autore ? ` di ${esc(MT.autore)}` : ''}. Prova con un'altra parola.</div>`;
    return `<div class="mt-due">${elenco(`Tracce (${tracce.length})`, tracce.map(r => mtVoce(r, r.titolo, mtSottoTraccia(r))).join(''))}${
      elenco(`Capitoli dei libri (${capitoli.length})`, capitoli.map(r => mtVoce(r, r.capitolo || r.titolo, `${r.titolo} · ${r.oratore}`)).join(''))}</div>`;
  }
  const g = MB21Lista.gruppiTracce(righe), argomenti = mtPerArgomento(righe.filter(r => r.tipo !== 'libro')), massimo = argomenti.length ? argomenti[0].righe.length : 1;
  return `<div class="mt-due">${elenco('Tracce per argomento', argomenti.map(a => {
    const aperto = MT.argomento === a.nome;
    return `<button class="mt-riga" data-mt-arg="${esc(a.nome)}" aria-expanded="${aperto}"><b>${esc(a.nome)}</b><span class="mt-barra"><i style="width:${Math.round(a.righe.length / massimo * 100)}%"></i></span><strong>${a.righe.length}</strong><em>▾</em></button>`
      + (aperto ? a.righe.map(r => mtVoce(r, r.titolo, mtSottoTraccia(r), true)).join('') : '');
  }).join(''))}${elenco('Libri', g.libri.map(l => {
    const aperto = MT.libro === l.titolo;
    return `<button class="mt-voce" data-mt-libro="${esc(l.titolo)}" aria-expanded="${aperto}"><span><b>${esc(l.titolo)}</b><small>${esc(l.autore)} · ${l.capitoli.length === 1 ? '1 capitolo' : `${l.capitoli.length} capitoli`}</small></span><em>▾</em></button>`
      + (aperto ? l.capitoli.map(r => mtVoce(r, r.capitolo || r.titolo, '', true)).join('') : '');
  }).join(''))}</div>`;
}

// ── Il foglio di una voce: di chi è, le azioni in cima, poi il testo parte per parte ──
function mtPezzi(pezzi) {
  let html = '', lista = [];
  const chiudi = () => { if (lista.length) html += `<ul>${lista.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; lista = []; };
  for (const p of pezzi) {
    if (p.t === 'punto') { lista.push(p.x); continue; }
    chiudi();
    html += p.t === 'voce' ? `<b class="trn-pal-voce">${esc(p.x)}</b>` : p.t === 'lezione' ? `<div class="mt-lezione">${esc(p.x)}</div>` : `<p>${esc(p.x)}</p>`;
  }
  chiudi();
  return html;
}
function mtTestoHtml(testo) {
  const t = mtParti(testo), blocco = (titolo, pezzi, aperto) => `<details class="trn-capitolo"${aperto ? ' open' : ''}><summary>${esc(titolo)}</summary>${mtPezzi(pezzi)}</details>`;
  return (t.azioni.length ? blocco('Azioni', t.azioni, true) : '')
    + t.parti.map((p, i) => (p.titolo ? blocco(p.titolo, p.pezzi, i === 0) : `<div class="trn-capitolo">${mtPezzi(p.pezzi)}</div>`)).join('')
    + (t.termini.length ? blocco('Termini', t.termini, false) : '');
}
async function mtApri(r) {
  if (!r) return;
  const libro = r.tipo === 'libro', a = mtArgomenti(r.bsm);
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto trn-foglio mt-foglio" style="--col:var(--z-materiale)">${trnTesta(libro ? 'libro' : 'audio', libro ? r.titolo : 'Traccia BSM · ' + a.argomenti.join(' · '), libro ? r.capitolo || r.titolo : r.titolo)}
    <div class="trn-foglio-corpo"><div class="trn-meta">${esc(libro ? r.oratore : mtSottoTraccia(r))}${(r.temi || []).length ? `<br>${esc(r.temi.join(' · '))}` : ''}</div><div class="mt-testo"><div class="vuoto">Carico…</div></div></div></div>`;
  document.body.appendChild(velo);
  velo.onclick = ev => { if (ev.target === velo) velo.remove(); };
  velo.querySelector('.trn-x').onclick = () => velo.remove();
  if (!r.testo) {
    const { data, error } = await dbq('testo del materiale BSM', supa.from('n21_plat').select('plat, plat_intero').eq('id', r.id).maybeSingle());
    if (!error && data) r.testo = data.plat_intero || data.plat;   // senza il testo intero, quello corto
  }
  velo.querySelector('.mt-testo').innerHTML = r.testo ? mtTestoHtml(r.testo) : '<div class="avviso">Non riesco a caricare il testo: controlla la connessione e riprova.</div>';
}
