// MB21 · «La rotta 2027» in Oggi (Ignazio 28/12/2026: «ok procedi» sul disegno): il traguardo sopra la cometa, «La tua settimana» al posto di «Ultimi 7
// giorni» e «Da seguire» (nuovi iscritti e rinnovi). La vede chi ha i suoi obiettivi della settimana (tabella obiettivi_settimana: all'inizio solo l'Admin);
// per gli altri Oggi resta com'era. Una lettura sola, rotta_settimana() (migrazione 20261228203626): niente si scrive a mano, tranne i quattro obiettivi.
// Parole e ordine sono in dashboard.js (traguardo, righeSettimana, daSeguire), lo stile in index.html. Si carica dopo pagina-rotta.js: solo definizioni.
const ST7 = { di: null, giorno: null, dati: null, letta: false, primo: null, vendite: null };
// Chi ha gli obiettivi si ricorda qui (solo il codice), così senza rete la pagina dice che la settimana ora non si legge e non torna a quella di prima
const CHIAVE_SETTIMANA = 'mb21_settimana';
async function caricaSettimana(oggi) {
  if (vediTutti()) return;
  const di = visto().id;
  let r = { error: true };
  try { r = await dbq('Oggi: la settimana', supa.rpc('rotta_settimana', { p_utente: di, p_giorno: oggi })); } catch (e) { /* senza rete */ }
  if (visto().id !== di) return;   // intanto si è scelto un altro partner
  const letta = !r.error && !!r.data, dati = letta && r.data.obiettivi ? r.data : null;
  Object.assign(ST7, { di, giorno: oggi, letta, dati, vendite: null });
  await Promise.all([stCaricaVendite(di, oggi), typeof caricaTecnica === 'function' ? caricaTecnica(di, letta, !!dati) : null]);   // la tecnica della settimana (pagina-tecnica.js): si legge solo per chi ha gli obiettivi
  if (!letta || guardoAltri()) return;
  try { if (dati) localStorage.setItem(CHIAVE_SETTIMANA, di); else if (localStorage.getItem(CHIAVE_SETTIMANA) === di) localStorage.removeItem(CHIAVE_SETTIMANA); } catch (e) { /* vale finché l'app è aperta */ }
}
function stStato() {
  const v = visto(), mio = ST7.di === v.id && ST7.giorno === ST.oggi;
  if (mio && ST7.letta && !ST.offline) return ST7.dati ? 'si' : 'no';
  if (guardoAltri()) return 'no';
  try { const chi = localStorage.getItem(CHIAVE_SETTIMANA); return chi && (!v.id || chi === v.id) ? 'manca' : 'no'; } catch (e) { return 'no'; }   // aperta senza rete non si sa chi è
}
// Le novità del piano vendite sono solo di chi ha gli obiettivi della settimana, sul suo account
function stMio() {
  const io = ST.utente && ST.utente.id;
  if (!io) return false;
  if (ST7.di === io && ST7.letta) return !!ST7.dati;
  try { return localStorage.getItem(CHIAVE_SETTIMANA) === io; } catch (e) { return false; }
}

// ── Le vendite del mese (piano vendite, Ignazio 28/12/2026): quanto resta a lui, tolti gli sconti ── Mai i conti di un altro.
// Nessuna formula qui: `guadagno_netto` della vista vendite_conti sommato da MB21Lista.provvigioniMese, lo stesso numero della pagina Vendite
async function stCaricaVendite(di, oggi) {
  if (!ST7.dati || guardoAltri()) return;
  const mese = oggi.slice(0, 8) + '01', dopo = MB21Agenda.spostaGiorno(mese, 32).slice(0, 8) + '01';
  try {
    const [v, o] = await Promise.all([dbq('Oggi: le vendite del mese', supa.from('vendite_conti').select('data, conta_il, consegna, ordinata_il, vp, sconto, provvigione, guadagno_netto').eq('user_id', di).gte('data', mese).lt('data', dopo)),
      dbq('Oggi: l\'obiettivo sulle vendite', supa.from('obiettivi_settimana').select('rimasti_mese').eq('user_id', di).maybeSingle())]);
    if (ST7.di !== di || v.error || o.error || !Array.isArray(v.data)) return;
    ST7.vendite = { resta: MB21Lista.provvigioniMese(v.data, mese).totali.netto, su: (o.data && o.data.rimasti_mese) || null };
  } catch (e) { /* senza rete */ }
}
function stVenditeHtml() {
  if (guardoAltri()) return '';
  const v = ST7.vendite, n = x => `${rtNumero(Math.round(x * 100) / 100)} €`, manca = v && v.su ? v.su - v.resta : 0, parte = v && v.su ? Math.max(0, Math.min(1, v.resta / v.su)) : 0;
  return `<div class="rt-capo"><h3>Le vendite di ${MB21Dashboard.nomeMese(ST.oggi).toLowerCase()}</h3>${v ? `<button data-st="vendite">${v.su ? 'Cambia' : 'Scegli'} obiettivo ›</button>` : ''}</div><div class="rt-pan"><button class="rt-voce" data-st="pagina-vendite"><b>Quanto resta a te</b>${v ? `<strong>${n(v.resta)}${v.su ? ` <i>su ${n(v.su)}</i>` : ''}</strong><small>sconti già tolti</small><small class="rt-resta">${!v.su ? '' : manca > 0 ? `mancano ${n(manca)}` : 'obiettivo raggiunto'}</small>${v.su ? `<em aria-hidden="true">${parte ? `<u class="si" style="flex:${parte}"></u>` : ''}${parte < 1 ? `<u style="flex:${1 - parte}"></u>` : ''}</em>` : ''}`
    : '<strong></strong><small>ora non si legge</small>'}</button></div>`;
}
function stFoglioVendite() {
  if (stStato() !== 'si' || guardoAltri() || !ST7.vendite) return;
  const velo = document.createElement('div'), di = ST7.di;
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio"><h3>Obiettivo del mese sulle vendite</h3><label>Quanti euro vuoi che ti restino, tolti gli sconti<input id="st-euro" inputmode="numeric" autocomplete="off" value="${ST7.vendite.su || ''}"></label>
    <div class="errore" id="st-err"></div><button class="primario" id="st-si">Salva</button><button class="link" id="st-no">Annulla</button></div>`;
  document.body.appendChild(velo);
  velo.onclick = e => { if (e.target === velo) velo.remove(); };
  velo.querySelector('#st-no').onclick = () => velo.remove();
  velo.querySelector('#st-si').onclick = async e => {
    const tasto = e.currentTarget, testo = velo.querySelector('#st-euro').value.replace(/[\s€]/g, ''), v = /^(\d+|\d{1,3}(\.\d{3})+)$/.test(testo) ? Number(testo.replace(/\./g, '')) : 0;
    if (v < 1 || v > 100000) { velo.querySelector('#st-err').textContent = 'Serve un numero intero, senza centesimi.'; return; }
    tasto.disabled = true;
    const { error } = await dbqAvvisa('obiettivo sulle vendite', supa.from('obiettivi_settimana').update({ rimasti_mese: v, aggiornato_il: new Date().toISOString() }).eq('user_id', di));
    if (error) { tasto.disabled = false; return; }
    velo.remove();
    if (ST7.di === di && ST7.vendite) ST7.vendite.su = v;
    if (ST.tab === 'oggi' && LV.vista === 'home') disegnaOggi();
  };
}

// ── Il traguardo ──
function stTraguardoHtml() {
  ST7.primo = null;   // ogni disegno comincia da qui
  const o = (DS.obiettivi || []).find(x => x.mese === ST.oggi.slice(0, 8) + '01') || {}, si = stStato() === 'si' && DS.obiettivi;
  const t = si ? MB21Dashboard.traguardo({ vpg: o.vpg, amway: o.vpg_amway, file: ST7.dati.file && ST7.dati.file.il, gradino: MB21Check.gradinoDaVpg(o.vpg), oggi: ST.oggi })
    : { titolo: 'Il traguardo', testo: ST.offline ? 'torna con la rete' : 'ora non si legge', sotto: '' };
  const dentro = `<b>${esc(t.titolo)}</b> · ${esc(t.testo)}${t.sotto ? `<small>${esc(t.sotto)}</small>` : ''}`;
  return si && !guardoAltri() ? `<button class="rt-verso" data-rt="obiettivi">${dentro}</button>` : `<div class="rt-verso">${dentro}</div>`;
}

// ── La tua settimana ──
function stSettimanaHtml() {
  if (stStato() !== 'si') return `<section class="rt-settimana"><h3>La tua settimana</h3><button class="rt-pan" data-o5="agenda">${ST.offline ? 'Torna con la rete' : 'Ora non si legge: torna da sola quando riapri Oggi'}</button></section>`;
  const segni = r => (r.t <= 20 ? Array.from({ length: r.t }, (_, i) => `<u${i < r.v ? ' class="si"' : ''}></u>`).join('')
    : `${r.v ? `<u class="si" style="flex:${Math.min(r.v, r.t)}"></u>` : ''}${r.v < r.t ? `<u style="flex:${r.t - r.v}"></u>` : ''}`);
  return `<section class="rt-sett"><div class="rt-capo"><h3>La tua settimana</h3>${guardoAltri() ? '' : '<button data-st="obiettivi">Cambia obiettivi ›</button>'}</div><div class="rt-pan">${MB21Dashboard.righeSettimana(ST7.dati).map(r =>
    `<button class="rt-voce" data-st-riga="${r.k}"><b>${r.nome}</b><strong>${rtNumero(r.v)} <i>su ${rtNumero(r.t)}</i></strong><small>${r.sotto}</small><small class="rt-resta">${r.resta}</small><em aria-hidden="true">${segni(r)}</em></button>`).join('')}</div>${stVenditeHtml()}</section>`;
}
// Toccata una riga: chi c'è dentro e chi viene dopo, ognuna il suo (Ignazio 28/12/2026: prima si finiva sempre sugli stessi nomi). Si legge solo al tocco
const ST_RIGHE = {
  contatti: ['Conta ogni tentativo, anche se non rispondono. Partner e clienti non contano qui.', 'Da sentire oggi', 'telefonate'],
  piani: ['Conta ogni Piano fatto davvero. Quelli rimandati o saltati non contano.', 'In agenda questa settimana', 'agenda'],
  colloqui: ['Conta ogni partner incontrato per un colloquio. Riunioni ed eventi non contano.', 'In agenda questa settimana', 'persona'],
  clienti: ['', 'In agenda nei prossimi 90 giorni', 'persona'],
};
function stGiorno(iso) {   // un giorno («lun 28») o un istante («lun 28 alle 19:30»)
  const conOra = iso.length > 10, q = conOra ? MB21Agenda.partiRoma(iso) : { giorno: iso };
  return `${['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'][new Date(q.giorno + 'T12:00:00Z').getUTCDay()]} ${Number(q.giorno.slice(8))}${conOra ? ` alle ${q.ora}` : ''}`;
}
// Gli elenchi del foglio: [titolo, voci, frase se è vuoto]. Una voce: { nome, sotto, contatto } apre la scheda; con `chiave` la riga di oggi, con i suoi esiti
function stElenchi(k, azioni, dati, prossime) {
  const D = MB21Dashboard, { fatti, fissati } = D.vociSettimana(k, azioni || [], { da: dati.da, a: dati.a, oggi: ST.oggi, giornoDi: x => MB21Agenda.partiRoma(x).giorno });
  const visti = new Set(), una = x => !x.contatto || (!visti.has(x.contatto) && !!visti.add(x.contatto));
  const righe = elencoDiOggi().gruppi.flatMap(g => g.righe), daElenco = x => ({ nome: x.nome, sotto: sottoOggi(x), contatto: x.contatto_id, chiave: D.chiaveRiga(x) });
  const cat = x => (x.dato && (x.dato.categoria || (x.dato.contatti && x.dato.contatti.categoria))) || '', poi = ST_RIGHE[k][1];
  const gruppi = [['Già contati questa settimana', fatti.map(x => ({ nome: x.nome, contatto: x.contatto_id, sotto: [stGiorno(x.giorno), x.esito, x.volte > 1 ? `${x.volte} volte` : ''].filter(Boolean).join(' · ') })), azioni ? 'Ancora nessuno.' : 'I nomi ora non si leggono: tornano con la rete.']];
  if (k === 'contatti') gruppi.push([poi, righe.filter(x => !['conf', 'rio'].includes(x.motivo) && !['Partner', 'Cliente'].includes(cat(x))).map(daElenco).filter(una), 'Nessuno per oggi.']);
  if (k === 'piani' || k === 'colloqui') gruppi.push([poi, fissati.map(x => ({ nome: x.nome, contatto: x.contatto_id, sotto: stGiorno(x.inizio) })), !azioni ? '' : k === 'piani' ? 'Ancora nessun Piano fissato.' : 'Ancora nessun colloquio fissato.']);
  if (k === 'colloqui') gruppi.push(['Partner da seguire', stVoci().filter(x => x.contatto_id && !x.gia).slice(0, 5).map(x => ({ nome: stNome(x), sotto: x.perche, contatto: x.contatto_id })), '']);
  if (k === 'clienti') {   // prima chi viene, poi chi è già contato. Oggi: riordini e telefonate fissate; dopo: `prossime` (stProssime)
    const oggi = righe.filter(x => x.motivo === 'rio' || (x.motivo === 'scelta' && cat(x) === 'Cliente')).map(x => ({ ...daElenco(x), sotto: ['oggi', sottoOggi(x)].filter(Boolean).join(' · '), giorno: ST.oggi }));
    const dopo = (prossime || []).filter(x => x.contatto_id).map(x => ({ nome: (x.contatti && x.contatti.nome) || 'Senza nome', contatto: x.contatto_id, giorno: MB21Agenda.partiRoma(x.inizio).giorno,
      sotto: [MB21Lista.data(x.inizio), (x.note || '').startsWith('Riordino') ? x.note : x.esito === 'Riordino' ? 'Riordino' : 'telefonata'].join(' · ') }));
    const { vicini, poi: altri } = D.clientiDaSentire([...oggi, ...dopo], MB21Agenda.spostaGiorno(ST.oggi, 90));
    gruppi.unshift([poi, vicini, prossime ? 'Nessuna telefonata in agenda.' : 'I nomi ora non si leggono: tornano con la rete.'], ['In agenda più avanti', altri, !prossime && vicini.length ? 'I prossimi ora non si leggono: tornano con la rete.' : '']);
    gruppi[2][0] = 'Già sentiti questa settimana';
  }
  return gruppi.filter(([, voci, vuoto]) => voci.length || vuoto);
}
// Le telefonate ai clienti in agenda dopo oggi: riordini delle vendite, riordini di Glide (esito «Riordino», non fatti) e quelle fissate a mano. Niente consegne
const stProssime = di => dbq('La settimana: clienti da sentire', supa.from('azioni').select('id, contatto_id, inizio, esito, note, contatti!inner(nome, categoria)').eq('user_id', di).eq('contatti.categoria', 'Cliente').is('contatti.eliminato_il', null)
  .eq('tipo_azione', 'Contatto').eq('modalita', 'Telefonata').not('completata', 'is', true).or('esito.is.null,esito.eq.Riordino').gte('inizio', MB21Agenda.isoDaRoma(MB21Agenda.spostaGiorno(ST.oggi, 1), '00:00')).order('inizio').limit(500));
// I 5 della settimana (piano vendite, 28/12/2026): li sceglie clienti_settimana() nel database, con il motivo. Tolti o rimandati stanno in clienti_da_parte
const stProposti = di => dbq('La settimana: i clienti proposti', supa.rpc('clienti_settimana', { p_utente: di }));
const ST_DA_PARTE = {   // [tasto, fino a quando, cosa si legge dopo]
  altro: ['Un altro', () => MB21Agenda.spostaGiorno(ST7.dati.a, 1), 'torna dalla prossima settimana'],
  avanti: ['Più avanti', () => MB21Agenda.spostaGiorno(ST.oggi, 30), 'torna tra 30 giorni'],
  togli: ['Togli', () => null, 'è tra i messi da parte'],
};
function stPropostiHtml(p) {
  if (!p) return '<p class="rt-spiega">I nomi ora non si leggono: tornano con la rete.</p>';
  const { obiettivi, conti } = ST7.dati, tutti = Math.min(5, obiettivi.clienti), voci = MB21Dashboard.clientiProposti(p.voci, { quanti: obiettivi.clienti, sentiti: conti.clienti, oggi: ST.oggi }), via = p.da_parte || [];
  const titolo = voci.length === tutti ? (tutti === 1 ? 'Il cliente di questa settimana' : `I ${tutti} di questa settimana`) : 'Ancora da sentire questa settimana';
  return `<h4>${titolo}</h4>${voci.map(x => `<div class="st-prop"><button class="rt-riga" data-st-scheda="${esc(x.contatto)}"><span><b>${esc(x.nome)}</b><small>${esc(x.sotto)}</small></span><em>›</em></button>${guardoAltri() ? '' : `<div>${Object.entries(ST_DA_PARTE).map(([k, [t]]) =>
    `<button data-st-via="${k}" data-chi="${esc(x.contatto)}">${t}</button>`).join('')}</div>`}</div>`).join('') || `<p class="rt-spiega">${conti.clienti >= tutti ? 'Per questa settimana ci sei: sono già sentiti.' : 'Nessun altro da proporre: per gli altri la scheda non dà un motivo.'}</p>`}${via.length && !guardoAltri() ? stPiega('Messi da parte', via.map(x =>
    `<div class="st-prop"><button class="rt-riga" data-st-scheda="${esc(x.contatto_id)}"><span><b>${esc(x.nome)}</b><small>${x.fino ? `Torna dal ${MB21Lista.data(x.fino)}` : 'Tolto dalle proposte'}</small></span><em>›</em></button><div><button data-st-via="rimetti" data-chi="${esc(x.contatto_id)}">Rimetti</button></div></div>`).join(''), via.length) : ''}`;
}
const stPiega = (titolo, dentro, quanti) => `<details class="st-piega"><summary><span>${titolo}</span><span>${quanti} ›</span></summary>${dentro}</details>`;
function stCollegaProposti(velo, di) {
  const box = velo.querySelector('#st-proposti');
  box.querySelectorAll('[data-st-scheda]').forEach(b => { b.onclick = () => { velo.remove(); apriContattoDa(b.dataset.stScheda, 'oggi'); }; });
  box.querySelectorAll('[data-st-via]').forEach(b => { b.onclick = async () => {
    const k = b.dataset.stVia, chi = b.dataset.chi, tasti = box.querySelectorAll('[data-st-via]'), t = supa.from('clienti_da_parte');
    tasti.forEach(x => { x.disabled = true; });
    const { error } = await dbqAvvisa('clienti della settimana', k === 'rimetti' ? t.delete().eq('user_id', di).eq('contatto_id', chi)
      : t.upsert({ user_id: di, contatto_id: chi, fino: ST_DA_PARTE[k][1](), creato_il: new Date().toISOString() }, { onConflict: 'user_id,contatto_id' }));
    if (error) { tasti.forEach(x => { x.disabled = false; }); return; }
    mostraToast(k === 'rimetti' ? 'Rimesso tra i clienti da proporre' : `Fatto: ${ST_DA_PARTE[k][2]}`);
    let p = null;
    try { const r = await stProposti(di); if (!r.error) p = r.data; } catch (e) { /* senza rete */ }
    if (!velo.isConnected || ST7.di !== di) return;
    box.innerHTML = stPropostiHtml(p); stCollegaProposti(velo, di);
  }; });
}
async function stFoglioRiga(k) {
  if (stStato() !== 'si') return;
  const A = MB21Agenda, di = ST7.di, dati = ST7.dati, r = MB21Dashboard.righeSettimana(dati).find(x => x.k === k);
  const velo = document.createElement('div'), chiudi = () => velo.remove();
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio trn-foglio st-dentro">${trnTesta(ST_RIGHE[k][2], `La tua settimana · ${rtNumero(r.v)} su ${rtNumero(r.t)}`, r.nome)}<div class="trn-foglio-corpo">${ST_RIGHE[k][0] ? `<p class="rt-spiega">${ST_RIGHE[k][0]}</p>` : ''}<div id="st-elenchi"><p class="rt-spiega">Leggo i nomi…</p></div></div></div>`;
  document.body.appendChild(velo);
  velo.onclick = e => { if (e.target === velo) chiudi(); };
  velo.querySelector('.trn-x').onclick = chiudi;
  let azioni = null, prossime = null, proposti = null;
  try {
    const dalle = A.isoDaRoma(dati.da, '00:00'), alle = A.isoDaRoma(A.spostaGiorno(dati.a, 1), '00:00');
    const [l, f, p] = await Promise.all([dbq('La settimana: i nomi', supa.from('azioni').select('id, contatto_id, tipo_azione, modalita, categoria, esito, esito_il, inizio, completata, su_cosa, contatti(nome)').eq('user_id', di)
      .in('tipo_azione', ['Contatto', 'Appuntamento', 'Consulenza PRD', 'Piano Marketing']).or(`and(esito_il.gte.${dati.da},esito_il.lte.${dati.a}),and(inizio.gte."${dalle}",inizio.lt."${alle}")`).limit(1000)), k === 'clienti' ? stProssime(di) : null, k === 'clienti' ? stProposti(di) : null]);
    if (!l.error && Array.isArray(l.data)) azioni = l.data;
    if (f && !f.error && Array.isArray(f.data)) prossime = f.data;
    if (p && !p.error) proposti = p.data;
  } catch (e) { /* senza rete */ }
  if (!velo.isConnected || ST7.di !== di) return;
  const gruppi = stElenchi(k, azioni, dati, prossime), voci = gruppi.flatMap(g => g[1]), fissa = guardoAltri() ? '' : k === 'piani' ? 'Fissa un Piano' : k === 'colloqui' ? 'Fissa un colloquio' : '';
  let i = 0;
  const righe = (x, vuoto) => (x.length ? x.map(v => `<button class="rt-riga" data-st-voce="${i++}"><span><b>${esc(v.nome)}</b><small>${esc(v.sotto)}</small></span><em>›</em></button>`).join('') : `<p class="rt-spiega">${vuoto}</p>`);
  // clienti: in vista solo i 5 della settimana, il resto a un tocco
  velo.querySelector('#st-elenchi').innerHTML = (k === 'clienti' ? `<div id="st-proposti">${stPropostiHtml(proposti)}</div>` : '')
    + gruppi.map(([titolo, x, vuoto]) => (k === 'clienti' ? stPiega(titolo, righe(x, vuoto), x.length) : `<h4>${titolo}</h4>${righe(x, vuoto)}`)).join('')
    + (fissa ? `<button class="primario" id="st-fissa">${fissa}</button>` : '');
  if (k === 'clienti') stCollegaProposti(velo, di);
  velo.querySelectorAll('[data-st-voce]').forEach(b => { b.onclick = () => {
    const v = voci[Number(b.dataset.stVoce)];
    if (!v.chiave && !v.contatto) return;
    chiudi();
    if (v.chiave) rtVai('persona', v.chiave); else apriContattoDa(v.contatto, 'oggi');
  }; });
  if (fissa) velo.querySelector('#st-fissa').onclick = async () => {
    chiudi();
    const creato = await nuovoAppuntamento({ resta: true, tipo: k === 'piani' ? 'Piano Marketing' : 'Appuntamento' });
    if (creato && ST.tab === 'oggi') caricaOggi();
  };
}
// I quattro obiettivi, che si cambiano da qui
const OBIETTIVI_SETT = [['contatti', 'Contatti provati', 200], ['piani', 'Piani fatti', 50], ['colloqui', 'Colloqui con i partner', 50], ['clienti', 'Clienti da sentire', 100]];
function stFoglioObiettivi() {
  if (stStato() !== 'si' || guardoAltri()) return;
  const velo = document.createElement('div'), di = ST7.di, adesso = ST7.dati.obiettivi;
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio"><h3>Obiettivi della settimana</h3>${OBIETTIVI_SETT.map(([k, nome]) => `<label>${nome}<input data-ob="${k}" inputmode="numeric" autocomplete="off" value="${adesso[k]}"></label>`).join('')}
    <div class="errore" id="st-err"></div><button class="primario" id="st-si">Salva</button><button class="link" id="st-no">Annulla</button></div>`;
  document.body.appendChild(velo);
  velo.onclick = e => { if (e.target === velo) velo.remove(); };
  velo.querySelector('#st-no').onclick = () => velo.remove();
  velo.querySelector('#st-si').onclick = async e => {
    const tasto = e.currentTarget, nuovi = {};
    for (const [k, nome, max] of OBIETTIVI_SETT) {
      const testo = velo.querySelector(`[data-ob="${k}"]`).value.trim(), v = /^\d+$/.test(testo) ? Number(testo) : 0;
      if (v < 1 || v > max) { velo.querySelector('#st-err').textContent = `${nome}: serve un numero da 1 a ${max}.`; return; }
      nuovi[k] = v;
    }
    tasto.disabled = true;
    const { error } = await dbqAvvisa('obiettivi della settimana', supa.from('obiettivi_settimana').upsert({ user_id: di, ...nuovi, aggiornato_il: new Date().toISOString() }, { onConflict: 'user_id' }));
    if (error) { tasto.disabled = false; return; }
    velo.remove();
    if (ST7.di === di && ST7.dati) ST7.dati.obiettivi = nuovi;
    if (ST.tab === 'oggi' && LV.vista === 'home') disegnaOggi();
  };
}

// ── Da seguire ──
const stVoci = () => (stStato() === 'si' ? MB21Dashboard.daSeguire(ST7.dati, ST.oggi) : []);
const stNome = x => MB21Mappa.nomeLeggibile(x.nome);
// Chi sta in alto (Ignazio 28/12/2026: finché c'è qualcuno da seguire non esce un contatto fermo da anni). Prima ciò che ha un'ora: conferme, «Richiamare»
// di oggi e telefonate fissate per oggi; poi le persone di «Da seguire», nello stesso ordine del riquadro; poi il resto dell'elenco di oggi
const stAllOra = r => r.motivo === 'conf' || !!(r.dato && (r.dato.richiamo || (r.motivo === 'scelta' && !r.dato.senza_ora && !r.dato.ritardo)));
function stElenco(e, via) {
  const ore = (e.gruppi || []).flatMap(g => g.righe).filter(r => stAllOra(r) && !via.includes(MB21Dashboard.chiaveRiga(r)));
  return ore.length ? { ...e, gruppi: [{ chiave: 'chiudere', righe: ore }] } : e;
}
// Se la persona è anche tra i contatti di oggi si apre quella riga, con i suoi esiti. `via` = le proposte messe da parte (saltateAdesso)
function stProposta(e, via) {
  ST7.primo = null;
  const chiave = MB21Dashboard.chiaveRiga, righe = (e.gruppi || []).flatMap(g => g.righe);
  if ((ST.stato || {}).contatti_al_giorno === 0 || righe.some(r => stAllOra(r) && !via.includes(chiave(r)))) return null;
  const riga = x => righe.find(r => r.contatto_id === x.contatto_id), sua = x => (riga(x) ? chiave(riga(x)) : `seg|${x.contatto_id}`);
  const x = stVoci().find(v => v.proponi && !via.includes(`seg|${v.contatto_id}`) && !via.includes(sua(v)));
  if (!x) return null;
  ST7.primo = x.contatto_id;
  const tel = guardoAltri() ? null : numeroDaChiamare(x.telefono);
  return { chiave: sua(x), prepara: guardoAltri() ? null : x.contatto_id, titolo: `Sentire ${stNome(x)}`, perche: x.perche, si: tel ? { testo: 'Chiama', tel } : { testo: 'Apri la scheda', go: 'persona' } };
}
function stSpiega() {
  const nuovi = (ST7.dati.nuovi || []).length, rinnovi = (ST7.dati.rinnovi || []).length;
  return nuovi && rinnovi ? 'Nuovi iscritti e partner con il rinnovo in scadenza' : nuovi ? 'I nuovi iscritti dei primi 30 giorni' : 'Partner con il rinnovo in scadenza';
}
// Al massimo tre, senza chi è già in primo piano; nessuno = niente riquadro
function stSeguireHtml() {
  const tutte = stVoci(), voci = tutte.filter(x => !x.contatto_id || x.contatto_id !== ST7.primo);
  if (!voci.length) return '';
  return `<section class="rt-seg"><div class="rt-capo"><h3>Da seguire</h3>${voci.length > 3 ? '<button data-st="tutti">Vedi tutti ›</button>' : ''}</div><p class="rt-spiega">${stSpiega()}</p><div class="rt-pan">${voci.slice(0, 3).map(x =>
    `<button class="rt-riga" data-st-chi="${esc(x.partner_id)}"><span><b>${esc(stNome(x))}</b><small>${esc(x.perche)}</small></span><em>›</em></button>`).join('')}</div></section>`;
}
// Toccato un altro obiettivo del mese, la persona in primo piano può cambiare: l'elenco sotto la segue
function stRifaiSeguire() {
  const qui = app.querySelector('.rt-seg'), html = stSeguireHtml();
  if (qui) qui.outerHTML = html;
  else if (html) app.querySelector('.rt-sett').insertAdjacentHTML('afterend', html);
}
function stApri(pid) {
  const x = stVoci().find(v => v.partner_id === pid);
  if (!x) return;
  if (x.contatto_id) return apriContattoDa(x.contatto_id, 'oggi');
  mostraToast('Non è nella Lista Nomi: qui c\'è la Mappa');
  return o5Vai('mappa');
}
async function stTutti() {
  const v = await sceltaDa('Da seguire', stVoci().map(x => ({ pid: x.partner_id, etichetta: stNome(x), nota: x.perche })));
  if (v) stApri(v.pid);
}
const stVaiVendite = () => { RP.da = { oggi: true, nome: 'Oggi' }; PV.vista = 'mese'; PV.mese = ST.oggi.slice(0, 8) + '01'; ST.tab = 'vendite'; LS.ritorno = null; mostraTab(); window.scrollTo(0, 0); };
function stCollega(su) {
  su('[data-st]', b => ({ tutti: stTutti, vendite: stFoglioVendite, 'pagina-vendite': stVaiVendite }[b.dataset.st] || stFoglioObiettivi)());
  su('[data-st-riga]', b => stFoglioRiga(b.dataset.stRiga));
  su('[data-st-chi]', b => stApri(b.dataset.stChi));
}
// Si torna a Oggi da una sua pagina («Contatti del giorno», una persona…) dopo aver scritto qualcosa: si rilegge, così i conti seguono l'esito
async function stTorna(prove = 5) {
  if (stStato() !== 'si' || SCRITTURE.ultima < ST.dashLetta) return;
  if (await caricaOggi(true) === false) setTimeout(() => stRiprova(prove - 1), 1500);
}
// `false` = un dito sullo schermo, prima o dopo la lettura, oppure niente rete: appena si può si rilegge (poche volte), o si disegna quello che è già letto
function stRiprova(prove) {
  if (ST.tab !== 'oggi' || LV.vista !== 'home') return;
  if (allineaAspetta()) { setTimeout(() => stRiprova(prove), 1500); return; }
  if (SCRITTURE.ultima < ST.dashLetta) disegnaOggi();
  else if (prove > 0) stTorna(prove);
}
// Pagina lasciata aperta oltre la mezzanotte: si rilegge da sola, così il lunedì la settimana riparte (mai sotto le dita: ci pensa caricaOggi)
function stGiornoNuovo() {
  if (document.visibilityState !== 'visible' || !ST.utente || ST.tab !== 'oggi' || LV.vista !== 'home' || stStato() !== 'si' || ST.oggi === MB21Coda.oggiRoma() || document.querySelector('.velo')) return;
  caricaOggi(true);
}
if (typeof document !== 'undefined' && document.addEventListener && typeof setInterval === 'function') { document.addEventListener('visibilitychange', stGiornoNuovo); setInterval(stGiornoNuovo, 30000); }
