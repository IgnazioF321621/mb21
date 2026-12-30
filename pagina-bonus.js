// MB21 · la pagina «Bonus» (Ignazio 26/12/2026: al posto del suo file HTML, «che si autoaggiorni man mano inserendo soltanto il file EBS»; disegno
// approvato lo stesso giorno). Una tessera di Esplora. Ognuno vede i suoi importi, l'Admin col Partner Select anche quelli della persona scelta.
// Il PDF si legge qui, sul dispositivo (pdf.js da jsdelivr, solo quando serve): nel database vanno solo gli importi, mai il file né i nomi del gruppo.
// I conti sono in ebs.js (MB21Ebs), lo stile `.rt-bo` in index.html. Solo definizioni. Tabelle: bonus_mese, bonus_obiettivi.
const BO = { di: null, righe: null, obiettivi: {}, anno: null, mese: null, giro: 0, legge: '' };   // mese: indice 0-11, null = tutto l'anno · legge: «Leggo…» mentre si leggono i PDF
const PDFJS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
const BO_CAMPI = 'mese, premio, rsc, bronze, csi, altri, altri_nomi, rettifiche, rit_acconto, rit_previdenza, iva, incassato';

const boNumero = (v, decimali) => (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('it-IT', { minimumFractionDigits: decimali, maximumFractionDigits: decimali, useGrouping: 'always' });
const boEuro = v => boNumero(v, 2) + ' €', boTondo = v => boNumero(Math.round(v) || 0, 0);
const boMeseLungo = i => MB21Ebs.MESI[i][0].toUpperCase() + MB21Ebs.MESI[i].slice(1), boMeseCorto = i => boMeseLungo(i).slice(0, 3);
const boMeseDi = iso => `${MB21Ebs.MESI[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

// ── Letture ──
async function apriBonus() {
  const giro = ++BO.giro, di = visto().id;
  if (vediTutti()) { boVeste(`<div class="vuoto">I bonus si guardano una persona alla volta: scegli chi con «Tutti ▾».</div>`); return; }
  if (BO.di !== di) Object.assign(BO, { di, righe: null, obiettivi: {}, anno: null, mese: null });
  if (BO.righe) disegnaBonus(); else boVeste('<div class="vuoto">Carico i bonus…</div>');   // quelli già letti subito, intanto si rilegge: sono poche righe
  const [m, o] = await Promise.all([
    dbq('bonus', supa.from('bonus_mese').select(BO_CAMPI).eq('user_id', di).order('mese')),
    dbq('obiettivi dei bonus', supa.from('bonus_obiettivi').select('anno, importo').eq('user_id', di)),
  ]);
  if (giro !== BO.giro || ST.tab !== 'bonus') return;   // nel frattempo si è cambiata pagina o persona
  if (m.error || o.error) {
    if (!BO.righe) boVeste('<div class="avviso">Non riesco a caricare i bonus: controlla la connessione e riprova.</div>');
    return;
  }
  const prima = JSON.stringify([BO.righe, BO.obiettivi]);
  BO.righe = m.data.map(boRiga); BO.obiettivi = Object.fromEntries(o.data.map(x => [x.anno, Number(x.importo)]));
  if (prima !== JSON.stringify([BO.righe, BO.obiettivi])) disegnaBonus();
}
const boRiga = r => ({ ...r, ...Object.fromEntries(MB21Ebs.CAMPI.map(k => [k, Number(r[k] || 0)])) });
// si sta ancora guardando la stessa persona, sulla pagina «Bonus»? (dopo ogni attesa: intanto si può aver cambiato pagina o persona)
const boAncora = di => ST.tab === 'bonus' && !vediTutti() && visto().id === di && BO.di === di;
const boMesi = n => (n === 1 ? '1 mese' : `${n} mesi`);
const boAnni = () => [...new Set(BO.righe.map(r => Number(r.mese.slice(0, 4))))].sort((a, b) => a - b);

// ── La pagina ──
function boVeste(corpo, carica = '') {
  const testa = testaZonaV5({ colore: 'var(--z-bonus)', torna: 'Esplora', tornaId: 'v5-indietro', titolo: 'Bonus', dopo: carica });
  app.innerHTML = `<div class="rt rt-ag rt-bo ${typeof aspettoAdesso === 'function' ? aspettoAdesso() : 'chiaro'}">${testa}${corpo}</div>${versione()}`;
  document.getElementById('v5-indietro').onclick = () => { ST.tab = 'esplora'; mostraTab(); window.scrollTo(0, 0); };
  collegaTestaV5();
}
function boCarica() {
  const ultimo = BO.righe.length ? BO.righe[BO.righe.length - 1].mese : null;
  return `<div class="bo-su"><button type="button" class="bo-carica" id="bo-carica">Carica l'EBS</button><input type="file" id="bo-file" accept="application/pdf,.pdf" multiple hidden>
    <span id="bo-stato" role="status">${BO.legge || (ultimo ? `Ultimo caricato: ${boMeseDi(ultimo)}` : '')}</span></div>`;
}
// la scelta a scendere del telefono e del computer, vestita come «Tu ▾»
const boScelta = (id, nome, voci, scelta) => `<span class="bo-scelta"><select id="${id}" aria-label="${nome}">${voci.map(([v, t]) => `<option value="${v}"${v === scelta ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><i aria-hidden="true">▾</i></span>`;

function disegnaBonus() {
  const anni = boAnni();
  if (!anni.length) {
    // guardando un altro si dice di chi mancano gli EBS (Ignazio 26/12/2026: la pagina vuota sembrava un permesso mancante)
    const titolo = guardoAltri() ? `Di ${esc(o5Primo(nomeVisto()))} non c'è ancora nessun EBS` : 'Da qui segui i tuoi bonus, mese per mese';
    boVeste(`<div class="bo-pan bo-inizio"><h2>${titolo}</h2><p>Carica il PDF dell'EBS, il riepilogo che arriva ogni mese: i numeri si riempiono da soli. Puoi scegliere anche più file insieme.</p></div>`, boCarica());
    return boCollegaCarica();
  }
  if (!anni.includes(BO.anno)) { BO.anno = anni[anni.length - 1]; BO.mese = undefined; }
  const y = MB21Ebs.anno(BO.righe, BO.anno, BO.obiettivi[BO.anno]);
  if (BO.mese === undefined || (BO.mese !== null && !y.mesi[BO.mese])) BO.mese = y.ultimo;
  boVeste(`<div class="bo-due"><div>${boObiettivo(y, anni)}${boBarre(y)}</div><div>${boMedia(y)}${boDettaglio(y)}</div></div><div class="bo-due">${boTabella(anni)}${boConfronto(anni)}</div>`, boCarica());
  boCollegaCarica();
  const gira = document.querySelector('.bo-tab'); if (gira) gira.scrollLeft = gira.scrollWidth;   // con tanti anni si parte dagli ultimi
  document.getElementById('bo-anno').onchange = e => { BO.anno = Number(e.target.value); BO.mese = undefined; boRidisegna('bo-anno'); };
  document.getElementById('bo-mese').onchange = e => { BO.mese = e.target.value === '' ? null : Number(e.target.value); boRidisegna('bo-mese'); };
  const ob = document.getElementById('bo-obiettivo'); if (ob) ob.onclick = () => foglioObiettivoBonus(y);
  app.querySelectorAll('[data-bo-mese]').forEach(b => { b.onclick = () => {
    const [anno, mese] = b.dataset.boMese.split('-').map(Number), cella = !!b.closest('.bo-tab');
    BO.anno = anno; BO.mese = mese; boRidisegna();
    if (cella) document.getElementById('bo-dettaglio').scrollIntoView({ block: 'start', behavior: mvScorre() });   // il dettaglio sta più su
    else app.querySelector(`.bo-barre [data-bo-mese="${anno}-${mese}"]`).focus({ preventScroll: true });
  }; });
  app.querySelectorAll('[data-bo-anno]').forEach(b => { b.onclick = () => { BO.anno = Number(b.dataset.boAnno); BO.mese = undefined; disegnaBonus(); window.scrollTo(0, 0); }; });
}
// ridisegna restando dove si è, con il fuoco sulla scelta appena fatta
function boRidisegna(id) {
  const y = window.scrollY; disegnaBonus(); window.scrollTo(0, y);
  if (id) document.getElementById(id).focus({ preventScroll: true });
}
function boObiettivo(y, anni) {
  const [intero, cent] = boNumero(y.totali.netto, 2).split(',');
  const corrente = y.anno === anni[anni.length - 1], cambia = !ST.offline && (corrente || y.obiettivo);
  const strada = !y.obiettivo ? '' : `<div class="bo-strada" role="img" aria-label="${y.quota}% dell'obiettivo"><i style="width:${y.quota}%"></i></div>
      <div class="bo-riga"><span>${y.quota}%</span><span>${y.manca ? `mancano ${boEuro(y.manca)}` : 'obiettivo raggiunto'}</span></div>
      ${corrente && y.piano.length ? `<div class="bo-piano">${y.piano.map(p => `<div>${boMeseCorto(p.mese)}<b>${boTondo(p.importo)} €</b></div>`).join('')}</div><p class="bo-nota">Un modo per arrivarci, crescendo ogni mese</p>` : ''}`;
  return `<section><div class="bo-tit"><h3>${y.obiettivo || corrente ? 'Obiettivo dell\'anno' : 'Premio netto dell\'anno'}</h3>${boScelta('bo-anno', 'Anno', [...anni].reverse().map(a => [a, String(a)]), y.anno)}</div>
    <div class="bo-pan"><div class="bo-grande rt-num">${intero}<small>,${cent} €</small></div>
      <div class="bo-riga"><span>premio netto in ${boMesi(y.totali.mesi)}${y.obiettivo ? `, su ${boTondo(y.obiettivo)} €` : ''}</span>${cambia ? `<button type="button" id="bo-obiettivo">${y.obiettivo ? 'Cambia' : 'Scegli l\'obiettivo'}</button>` : ''}</div>${strada}</div></section>`;
}
function boBarre(y) {
  const alto = Math.max(1, ...y.mesi.map(r => (r ? r.incassato : 0))), numero = r => String(Math.round(r.incassato) || 0).replace('-', '−');
  const lunghi = y.mesi.some(r => r && numero(r).length > 3);   // sul telefono 12 colonne strette: i numeri lunghi si scrivono in piedi
  return `<section><div class="bo-tit"><h3>Incassato nel ${y.anno}</h3><b>${boEuro(y.totali.incassato)}</b></div><div class="bo-pan bo-barre${lunghi ? ' lunghi' : ''}">${y.mesi.map((r, i) => {
    const dentro = `<span>${r ? numero(r) : ''}</span><i${r && r.incassato < 0 ? ' class="bo-neg"' : ''} style="height:${r ? Math.max(3, Math.round(Math.max(0, r.incassato) / alto * 130)) : 3}px"></i><small>${boMeseCorto(i)}</small>`;
    return r ? `<button type="button" data-bo-mese="${y.anno}-${i}" aria-pressed="${BO.mese === i}" aria-label="${boMeseLungo(i)}: ${boEuro(r.incassato)}">${dentro}</button>` : `<div>${dentro}</div>`;
  }).join('')}</div></section>`;
}
// L'incassato medio al mese dell'anno scelto (Ignazio 26/12/2026), sui mesi con l'EBS caricato, e accanto quello dell'anno prima
function boMedia(y) {
  const prima = BO.righe.filter(r => r.mese.startsWith(y.anno - 1 + '-')), [intero, cent] = boNumero(y.totali.media, 2).split(',');
  return `<section><div class="bo-tit"><h3>Media al mese nel ${y.anno}</h3></div><div class="bo-pan"><div class="bo-grande bo-media rt-num">${intero}<small>,${cent} €</small></div>
    <div class="bo-riga"><span>incassato medio, su ${boMesi(y.totali.mesi)} con l'EBS</span></div>${prima.length ? `<div class="bo-riga"><span>nel ${y.anno - 1}: ${boEuro(MB21Ebs.somma(prima).media)}${prima.length < 12 ? `, su ${boMesi(prima.length)}` : ''}</span></div>` : ''}</div></section>`;
}
// Le voci di un mese (o la somma di un anno), dai bonus all'incassato: le stesse nel dettaglio e nel foglio di conferma
function boVoci(r) {
  const voce = (nome, v, sotto = '', classe = '') => `<div class="bo-voce ${classe}${v ? '' : ' zero'}"><span>${nome}${sotto ? `<small>${esc(sotto)}</small>` : ''}</span><b>${v ? boEuro(v) : '–'}</b></div>`;
  const meno = v => (v < 0 ? 'meno' : '');
  return voce('Premio Attività', r.premio, 'personale + gruppo') + voce('Retail Sales Commission', r.rsc) + voce('Bronze', r.bronze) + voce('Customer Sales Incentive', r.csi)
    + (r.altri ? voce('Altri bonus', r.altri, r.altri_nomi || '') : '') + voce('IVA', r.iva, 'da versare') + voce('Ritenuta d\'acconto', -r.rit_acconto, '', meno(-r.rit_acconto))
    + (r.rit_previdenza ? voce('Ritenuta previdenziale', -r.rit_previdenza, '', meno(-r.rit_previdenza)) : '') + voce('Rettifiche', r.rettifiche, '', meno(r.rettifiche))
    + `<div class="bo-voce totale"><span>Incassato</span><b>${boEuro(r.incassato)}</b></div>`;
}
function boDettaglio(y) {
  const r = BO.mese === null ? y.totali : y.mesi[BO.mese], netto = BO.mese === null ? y.totali.netto : MB21Ebs.netto(r);
  const voci = [['', `Tutto il ${y.anno}`], ...y.mesi.map((x, i) => (x ? [i, `${boMeseLungo(i)} ${y.anno}`] : null)).filter(Boolean).reverse()];
  return `<section id="bo-dettaglio"><div class="bo-tit"><h3>Da dove arriva</h3>${boScelta('bo-mese', 'Mese', voci, BO.mese === null ? '' : BO.mese)}</div>
    <div class="bo-pan">${boVoci(r)}<div class="bo-voce"><span>Premio netto<small>il premio tolte le sue ritenute</small></span><b>${boEuro(netto)}</b></div></div></section>`;
}
// Tutti i mesi di tutti gli anni: più è chiaro, più il mese è alto (di giorno il contrario: più è scuro)
function boTabella(anni) {
  const alto = Math.max(1, ...BO.righe.map(r => r.incassato)), di = new Map(BO.righe.map(r => [r.mese, r]));
  const numero = r => boTondo(r.incassato).replace(/\./g, ''), lungo = Math.max(...BO.righe.map(r => numero(r).length));
  const cella = (a, i) => {
    const r = di.get(`${a}-${String(i + 1).padStart(2, '0')}-01`);
    if (!r) return '<td><span class="manca">–</span></td>';
    const g = r.incassato < 0 ? 'bo-neg' : 'g' + Math.min(5, Math.floor(r.incassato / alto * 6));
    return `<td><button type="button" class="${g}" data-bo-mese="${a}-${i}" aria-label="${boMeseLungo(i)} ${a}: ${boEuro(r.incassato)}">${numero(r)}</button></td>`;
  };
  return `<section><div class="bo-tit"><h3>Mese per mese, tutti gli anni</h3></div><div class="bo-pan bo-tab"><table style="--anni:${anni.length};--cella:${Math.max(36, 6 + lungo * 7.5)}px"><thead><tr><td></td>${anni.map(a => `<th scope="col">${a}</th>`).join('')}</tr></thead>
    <tbody>${MB21Ebs.MESI.map((_, i) => `<tr><th scope="row">${boMeseCorto(i)}</th>${anni.map(a => cella(a, i)).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="bo-nota">Incassato in euro. Più il colore è <span class="di-notte">chiaro</span><span class="di-giorno">scuro</span>, più il mese è alto; in rosso i mesi sotto zero.</p></section>`;
}
function boConfronto(anni) {
  const t = anni.map(a => [a, MB21Ebs.somma(BO.righe.filter(r => r.mese.startsWith(a + '-')))]).reverse(), alto = Math.max(1, ...t.map(([, s]) => s.incassato));
  return `<section><div class="bo-tit"><h3>Anno per anno</h3></div><div class="bo-pan bo-anni">${t.map(([a, s]) => `<button type="button" data-bo-anno="${a}" class="${a === BO.anno ? 'scelto' : ''}">
    <b>${a}</b><span class="bo-lunga"><i style="width:${Math.max(1, Math.round(Math.max(0, s.incassato) / alto * 100))}%"></i></span><b>${boEuro(s.incassato)}</b>
    <small>media ${boTondo(s.media)} € al mese${s.mesi < 12 ? ` su ${boMesi(s.mesi)}` : ''} · premio netto ${boTondo(s.netto)} €</small></button>`).join('')}</div></section>`;
}

// ── L'obiettivo dell'anno ──
function foglioObiettivoBonus(y) {
  const velo = document.createElement('div'), di = BO.di;
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio"><h3>Obiettivo ${y.anno}${esc(aNome())}</h3><label>Premio netto dell'anno, in euro<input id="bo-imp" inputmode="numeric" autocomplete="off" placeholder="es. 5000" value="${y.obiettivo ? Math.round(y.obiettivo) : ''}"></label>
    <div class="errore" id="bo-err"></div><button class="primario" id="bo-si">Salva</button><button class="link" id="bo-no">Annulla</button></div>`;
  document.body.appendChild(velo);
  velo.onclick = e => { if (e.target === velo) velo.remove(); };
  velo.querySelector('#bo-no').onclick = () => velo.remove();
  velo.querySelector('#bo-si').onclick = async e => {
    const importo = Number(velo.querySelector('#bo-imp').value.replace(/[\s.€]/g, '').replace(',', '.')), tasto = e.currentTarget;
    if (!(importo >= 1 && importo < 10000000)) { velo.querySelector('#bo-err').textContent = 'Scrivi un importo, per esempio 5000.'; return; }
    tasto.disabled = true;
    const { error } = await dbqAvvisa('obiettivo dei bonus', supa.from('bonus_obiettivi').upsert({ user_id: di, anno: y.anno, importo: Math.round(importo) }, { onConflict: 'user_id,anno' }));
    if (error) { tasto.disabled = false; return; }
    velo.remove();
    if (BO.di === di) BO.obiettivi[y.anno] = Math.round(importo);
    if (boAncora(di) && BO.righe) boRidisegna();
  };
}

// ── Caricare l'EBS ──
let pdfInArrivo = null;
function caricaPdfJs() {
  // tutti e due i pezzi subito: il secondo, già caricato, lavora nella pagina, così se manca la rete lo si sa qui e non a metà di un file
  if (!pdfInArrivo) pdfInArrivo = Promise.all([import(PDFJS_URL + 'pdf.min.mjs'), import(PDFJS_URL + 'pdf.worker.min.mjs')]).then(([p]) => p, e => { pdfInArrivo = null; throw e; });
  return pdfInArrivo;
}
// solo la prima pagina: le altre hanno i nomi del gruppo e non servono
async function leggiEbs(pdfjs, file) {
  const lavoro = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, verbosity: 0 });
  try {
    const t = await (await (await lavoro.promise).getPage(1)).getTextContent();
    return MB21Ebs.leggi(t.items.filter(i => i.str != null).map(i => ({ x: i.transform[4], y: i.transform[5], t: i.str })));
  } finally { lavoro.destroy(); }
}
const BO_ERRORI = { altro: 'non sembra un EBS', conti: 'i conti non tornano, non lo salvo', codice: 'è di un altro codice Amway', senza: 'non trovo il codice Amway, non lo salvo', aprire: 'non riesco ad aprirlo, riprova', doppio: 'lo stesso mese c\'è già in un altro file scelto' };
function boCollegaCarica() {
  const b = document.getElementById('bo-carica'), f = document.getElementById('bo-file');
  b.disabled = !!ST.offline || !!BO.legge;
  b.onclick = () => f.click();
  f.onchange = () => { const file = [...f.files]; f.value = ''; if (file.length) boLeggiFile(file); };
}
async function boLeggiFile(file) {
  const di = BO.di, codice = String(visto().partner_id || '').replace(/\D/g, ''), prima = document.getElementById('bo-stato').textContent;
  // la pagina può ridisegnarsi mentre si legge: lo stato sta in BO.legge, non nel tasto
  const dice = t => { BO.legge = t; const s = document.getElementById('bo-stato'), b = document.getElementById('bo-carica'); if (s) s.textContent = t || (boAncora(di) ? prima : ''); if (b) b.disabled = !!t || !!ST.offline; };
  dice('Leggo…');
  let pdfjs;
  try { pdfjs = await caricaPdfJs(); } catch (e) { dice(''); mostraToast('Per leggere il PDF serve la connessione: riprova.'); return; }
  const letti = [], no = [];
  for (const [i, f] of file.entries()) {
    if (file.length > 1) dice(`Leggo ${i + 1} di ${file.length}…`);
    try {
      const r = await leggiEbs(pdfjs, f);
      if (!r.codice) no.push([f.name, 'senza']);
      else if (codice && Number(r.codice) !== Number(codice)) no.push([f.name, 'codice']);
      else if (letti.some(x => x.mese === r.mese)) no.push([f.name, 'doppio']);
      else letti.push(r);
    } catch (e) {
      if (!e.ebs) console.error('[MB21] lettura EBS', e);
      no.push([f.name, e.ebs || (/InvalidPDF|Password|FormatError/.test(e.name) ? 'altro' : 'aprire')]);
    }
  }
  dice('');
  if (!boAncora(di) || !BO.righe) return;   // intanto si guarda un'altra persona: il foglio non si apre
  letti.sort((a, b) => (a.mese < b.mese ? -1 : 1));
  foglioEbs(letti, no, di, codice);
}
function foglioEbs(letti, no, di, codice) {
  const uno = letti.length === 1 ? letti[0] : null, ci = new Set(BO.righe.map(r => r.mese)), rifatti = letti.filter(r => ci.has(r.mese)).length;
  const titolo = uno ? boMeseDi(uno.mese).replace(/^./, c => c.toUpperCase()) : letti.length ? `${letti.length} mesi letti` : 'Nessun EBS letto';
  const nota = !letti.length ? '' : `<p>${uno ? 'Letto dall\'EBS, da confermare.' : `Da ${boMeseDi(letti[0].mese)} a ${boMeseDi(letti[letti.length - 1].mese)}, da confermare.`}${
    rifatti ? (uno ? ' Questo mese c\'è già: salvando prende il posto di quello di prima.' : ` ${rifatti === 1 ? 'Uno c\'è' : `${rifatti} ci sono`} già: salvando ${rifatti === 1 ? 'prende' : 'prendono'} il posto di prima.`) : ''}</p>`;
  const elenco = uno ? boVoci(uno) : letti.map(r => `<div class="bo-voce"><span>${boMeseDi(r.mese).replace(/^./, c => c.toUpperCase())}</span><b>${boEuro(r.incassato)}</b></div>`).join('');
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto bo-foglio"><h3>${esc(titolo)}${esc(aNome())}</h3>${nota}${letti.length ? `<div class="bo-elenco">${elenco}</div>` : ''}
    ${letti.length && !codice ? `<div class="avviso">Nel profilo manca il codice Amway: non posso controllare che l'EBS sia della persona giusta (codice ${esc(letti[0].codice)}).</div>` : ''}
    ${no.length ? `<div class="avviso">${no.map(([nome, k]) => `<div><b>${esc(nome)}</b>: ${BO_ERRORI[k]}.</div>`).join('')}</div>` : ''}
    ${letti.length ? `<button class="primario" id="bo-salva">Salva ${uno ? MB21Ebs.MESI[Number(uno.mese.slice(5, 7)) - 1] : `${letti.length} mesi`}</button>` : ''}<button class="link" id="bo-via">${letti.length ? 'Annulla' : 'Chiudi'}</button></div>`;
  document.body.appendChild(velo);
  velo.onclick = e => { if (e.target === velo) velo.remove(); };
  velo.querySelector('#bo-via').onclick = () => velo.remove();
  const salva = velo.querySelector('#bo-salva');
  if (salva) salva.onclick = async () => {
    salva.disabled = true;
    const adesso = new Date().toISOString();
    const { error } = await dbqAvvisa('salva EBS', supa.from('bonus_mese').upsert(letti.map(({ codice, ...r }) => ({ ...r, user_id: di, caricato_il: adesso })), { onConflict: 'user_id,mese' }));
    if (error) { salva.disabled = false; return; }
    velo.remove();
    if (BO.di !== di) return;
    if (!boAncora(di) || !BO.righe) { BO.di = null; if (ST.tab === 'bonus') apriBonus(); return; }   // si guarda altro: alla prossima apertura si rilegge tutto
    BO.giro++;   // una lettura partita prima di questo salvataggio non conta più
    const nuovi = new Set(letti.map(r => r.mese));
    BO.righe = [...BO.righe.filter(r => !nuovi.has(r.mese)), ...letti.map(({ codice, ...r }) => r)].sort((a, b) => (a.mese < b.mese ? -1 : 1));
    const ultimo = letti[letti.length - 1].mese;
    BO.anno = Number(ultimo.slice(0, 4)); BO.mese = Number(ultimo.slice(5, 7)) - 1;
    disegnaBonus(); window.scrollTo(0, 0); mostraToast(uno ? `${boMeseDi(ultimo).replace(/^./, c => c.toUpperCase())} salvato.` : `${letti.length} mesi salvati.`);
  };
}
