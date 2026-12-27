// MB21 · «Esporta per Claude» e «Importa da Claude» in Oggi (Ignazio 26/12/2026: «come già facciamo nelle altre app»).
// Per tutte le persone di oggi insieme: i prompt vanno nella tabella claude_richieste, Claude li legge dalla chat del progetto e scrive le risposte
// (docs/prepara_contatti.md), «Importa» le porta nelle schede (rpc claude_importa). Per una persona sola «Prepara» (pagina-lista.js) fa lo stesso giro.
// I tasti copiano la frase e basta: non aprono niente (Ignazio: «l'app sarà già aperta»). Chi non ha la chat resta col copia e incolla.
// Si vede solo a chi ha `utenti.chat_claude`, sulla propria giornata. Solo definizioni e un ascolto.
// La frase dice chi si prepara (Ignazio 27/12/2026: «direttamente il nome… se sono più di uno, mettiamo i nomi»); docs/prepara_contatti.md la riconosce
const fraseClaude = nomi => {
  const n = (nomi || []).map(x => String(x || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  return !n.length ? 'Prepara i contatti di oggi' : n.length === 1 ? `Prepara il contatto di ${n[0]}` : `Prepara i contatti di ${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}`;
};
const MAX_ESPORTA = 10;   // già scelte all'apertura; le altre si aggiungono con un tocco
const CL_PRONTA = 'C\'è già una risposta pronta: prima si importa quella.';
const CL = { chi: null, chat: null, il: 0, giorno: null, richieste: [], risposte: [], corsa: null };

const clPossibile = () => !!ST.utente && !ST.offline && !guardoAltri() && !vediTutti();
const clAttivo = () => clPossibile() && CL.chi === ST.utente.id && !!CL.chat;
// Una richiesta rimasta due giorni senza risposta non conta più (Claude non la prende): si può esportare di nuovo
const clViva = r => !!r.risposta_il || Date.now() - Date.parse(r.creata_il) < 2 * 86400000;
const clPronte = () => CL.richieste.filter(r => r.risposta_il).length;
const clRispostaDi = id => (clAttivo() && CL.giorno === ST.oggi && CL.risposte.find(r => r.contatto_id === id)) || null;
const clRichiestaDi = id => (clAttivo() && CL.richieste.find(r => r.contatto_id === id)) || null;
const clConChat = c => clAttivo() && (c.user_id === undefined || c.user_id === ST.utente.id);
// Le persone dell'elenco di oggi (lo stesso dei Contatti del giorno), una volta sola, senza chi ha già la risposta di oggi
function clPersone() {
  const e = ST.risultato ? elencoDiOggi() : null;
  return [...new Set(((e && e.gruppi) || []).flatMap(g => g.righe).map(r => r.contatto_id).filter(Boolean))].filter(id => !clRispostaDi(id));
}
function clTastoHtml() {
  if (!clAttivo()) return '';
  const n = CL.richieste.length, p = clPronte(), q = clPersone().length;
  if (n) return `<div class="rt-tasti"><button class="rt-claude" data-rt-claude="importa">Importa da Claude · ${p === n ? (n === 1 ? '1 pronta' : `${n} pronte`) : `${p} su ${n}`}</button></div>`;
  return q ? `<div class="rt-tasti"><button class="rt-claude" data-rt-claude="esporta">Esporta per Claude · ${q} di oggi</button></div>` : '';
}
// «L'ultima volta» della persona in primo piano (Ignazio 27/12/2026): com'era finita, dagli appunti. Una lettura piccola per persona, solo di chi è in vista
const CL_ULTIME = new Map();
function clUltimaHtml(id) {
  const k = ST.oggi + id, u = CL_ULTIME.get(k);
  if (u) return u.quando ? `<p class="rt-finita"><b>L'ultima volta:</b> ${esc(`${u.quando} · ${u.esito}`)}${u.nota ? `. ${u.notaDel ? `Nota del ${u.notaDel}: ` : ''}«${esc(u.nota.length > 140 ? u.nota.slice(0, 140).trim() + '…' : u.nota)}»` : ''}</p>` : '';
  if (u === undefined) {
    CL_ULTIME.set(k, null);
    const adesso = new Date().toISOString();
    dbq('ultima volta', supa.from('azioni').select('esito, inizio, note').eq('contatto_id', id).not('esito', 'is', null).lte('inizio', adesso).order('inizio', { ascending: false }).limit(10)).then(({ data, error }) => {
      if (error) return CL_ULTIME.delete(k);
      CL_ULTIME.set(k, MB21Lista.ultimaVolta(data, ST.oggi, adesso));
      clAggiorna();
    }).catch(() => CL_ULTIME.delete(k));
  }
  return '';
}
function clAggiorna() {   // solo la card, il resto della pagina sta fermo
  const posto = ST.tab === 'oggi' && app.querySelector('.rt-azione');
  if (posto) { posto.innerHTML = rtAzione(RT.mete.find(x => x.k === RT.meta) || RT.mete[0] || null); collegaRotta(); }
}
// Le letture sono piccole: l'indirizzo della chat una volta per sessione, il resto all'apertura di Oggi (non più di una volta al minuto) o tornando nell'app
async function clLeggi(subito) {
  if (CL.corsa) { await CL.corsa; if (!subito) return; }   // chi vuole i dati di adesso rilegge dopo la lettura in corso
  const mia = CL.corsa = clLeggiOra(subito).catch(() => {});
  await mia;
  if (CL.corsa === mia) CL.corsa = null;
}
async function clLeggiOra(subito) {
  if (!clPossibile()) return;
  const io = ST.utente.id, prima = clTastoHtml() + CL.risposte.map(r => r.id);
  if (CL.chi !== io) {
    const { data, error } = await dbq('chat di Claude', supa.from('utenti').select('chat_claude').eq('id', io).maybeSingle());
    if (error) return;
    Object.assign(CL, { chi: io, chat: data && /^https:\/\/claude\.ai\//.test(data.chat_claude || '') ? data.chat_claude : null, il: 0, richieste: [], risposte: [] });
  }
  if (!CL.chat || (!subito && CL.giorno === ST.oggi && Date.now() - CL.il < 60000)) return;
  const [ri, rs] = await Promise.all([
    dbq('richieste per Claude', supa.from('claude_richieste').select('id, contatto_id, risposta_il, creata_il').eq('user_id', io)),
    dbq('risposte di oggi', supa.from('claude_risposte').select('id, contatto_id, prompt_titolo, testo, creata_il').eq('user_id', io)
      .gte('creata_il', MB21Agenda.isoDaRoma(ST.oggi, '00:00')).order('creata_il', { ascending: false }).limit(40)),
  ]);
  if (ri.error || rs.error) return;
  Object.assign(CL, { il: Date.now(), giorno: ST.oggi, richieste: (ri.data || []).filter(clViva), risposte: rs.data || [] });
  if (clTastoHtml() + CL.risposte.map(r => r.id) !== prima) clAggiorna();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !clAttivo() || !CL.richieste.length) return;
  clLeggi(true).then(() => { aggiornaTutteLeRighe(); const s = document.getElementById('cl-stato'); if (s) s.textContent = clStato(); });
});
const clStato = () => { const n = CL.richieste.length, p = clPronte(); return p === n ? (n === 1 ? 'La risposta è pronta.' : `Le ${n} risposte sono pronte.`) : p ? `Pronte ${p} su ${n}.` : 'Claude non ha ancora finito.'; };

function clFoglio(dentro) {
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto">${dentro}</div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = e => { if (e.target === velo) chiudi(); };
  velo.querySelector('.cl-chiudi').onclick = chiudi;
  return { velo, chiudi };
}
async function clRighe(ids) {
  const { data, error } = ids.length ? await dbq('persone per Claude', supa.from('contatti_lista').select(COLONNE_LISTA).in('id', ids)) : { data: [] };
  return error ? null : ids.map(id => (data || []).find(c => c.id === id)).filter(Boolean);
}
// Il testo che «Copia» darebbe senza toccare le scelte: quello che non si sa arriva come «non noto». Qui il testo non si vede: se una lettura
// non riesce ci si ferma (errore), altrimenti partirebbe senza dirlo un prompt con pezzi mancanti, anche il momento delicato
async function clTesto(c, voce) {
  await SCRIVO_SO;
  const L = MB21Lista, { marcato, campi } = L.campiPrompt(voce.testo), letti = await datiPromptDi(c), gia = L.caselleRicordate(campi, letti.so, letti.sesso);   // le caselle già scritte nella scheda
  let dati = letti.rifai(gia.so);
  if (voce.codice === 'verso_livello') dati = { ...dati, ...await livelloPromptDi(c, true) };
  dati = datiPerVoce(voce, dati);
  const testo = L.nonNoto(L.riempiPrompt(L.compilaPrompt(marcato, dati), gia.valori));
  const plat = await leggiPlat(), ultima = (await leggiRisposte(c, true))[0] || null;
  if (!LS.plat) throw new Error('materiale N21 non letto');
  return L.testoDaCopiare(testo, platPerVoce(plat, voce, c), ultima, null);
}

async function foglioEsporta() {
  const io = ST.utente.id, [righe, prompt] = await Promise.all([clRighe(clPersone()), leggiPrompt()]);
  if (!righe || !LS.prompt) return mostraToast('Persone non caricate: riprova.');
  const voci = righe.filter(c => c.user_id === io).map(c => {
    const stato = statoPromptDi(c), pr = (stato ? MB21Lista.vociPrompt(prompt, stato) : []).filter(v => !/\[DA INCOLLARE/.test(v.testo));   // niente prompt che aspettano un testo da incollare
    return pr.length ? { c, pr, voce: pr[0], si: false, testo: null } : null;
  }).filter(Boolean);
  if (!voci.length) return mostraToast('Per le persone di oggi adesso non ci sono prompt');
  voci.forEach((v, i) => { v.si = i < MAX_ESPORTA; });
  // I testi si preparano mentre si guarda l'elenco, uno per volta: al tocco sono quasi sempre pronti
  let fila = Promise.resolve();
  const prepara = v => { const voce = v.voce, mio = v.testo = fila = fila.catch(() => {}).then(() => clTesto(v.c, voce)); mio.catch(() => { if (v.testo === mio) v.testo = null; }); };   // non riuscito: si rifà al tocco
  voci.filter(v => v.si).forEach(prepara);
  // Chi non si sente da tanto ha la domanda facoltativa anche qui, senza aprire «Prepara» (Ignazio 27/12/2026). Se le letture non riescono la domanda non c'è
  const ids = voci.map(v => v.c.id), adesso = new Date().toISOString(), [sch, az] = await Promise.all([
    dbq('novità delle persone', supa.from('contatti').select('id, sesso, quello_che_so').in('id', ids)),
    dbq('ultime volte', supa.from('azioni').select('contatto_id, esito, inizio, note').in('contatto_id', ids).not('esito', 'is', null).lte('inizio', adesso).order('inizio', { ascending: false }).limit(300)),
  ]);
  if (!sch.error && !az.error && az.data.length < 300) for (const v of voci) {
    const s = sch.data.find(x => x.id === v.c.id), L = MB21Lista;
    v.ultima = L.ultimaVolta(az.data.filter(a => a.contatto_id === v.c.id), ST.oggi, adesso);
    if (!s || !v.ultima.vecchio || v.c.categoria === 'Partner') continue;
    const r = L.caselleRicordate([{ n: 0, campo: L.CASELLA_NOVITA }], s.quello_che_so, s.sesso);
    v.novita = { d: r.nomi[0], r: r.valori[0] || '' };
  }
  const { velo, chiudi } = clFoglio(`<h3>Esporta per Claude</h3><p class="pr-aiuto">Le persone di oggi, ognuna con il prompt adatto al suo momento. Si può togliere chi non serve o cambiare il prompt.</p>
    <div id="cl-righe"></div><button class="primario" id="cl-esporta"></button><div class="pr-sotto"><span></span><button class="link cl-chiudi">Chiudi</button></div>`);
  const tasto = velo.querySelector('#cl-esporta');
  const disegna = () => {
    velo.querySelector('#cl-righe').innerHTML = voci.map((v, i) => `<div class="cl-riga"><button class="cl-si" role="checkbox" aria-checked="${v.si}" data-cl-si="${i}"><i>${v.si ? '✓' : ''}</i><b>${esc(v.c.nome)}</b></button>
      ${v.pr.length > 1 ? `<button class="cl-prompt" data-cl-prompt="${i}">${esc(v.voce.titolo)}\u00a0▾</button>` : `<span class="cl-prompt">${esc(v.voce.titolo)}</span>`}</div>${v.ultima && v.si ? `<div class="cl-sotto" data-cl-novita="${i}"><small>Ultima volta: ${esc(ultimaVoltaTesto(v.ultima))}</small>${v.novita ? `<label>Sai qualcosa di nuovo?${novitaHtml(v.c.nome, v.novita.r)}</label>` : ''}</div>` : ''}`).join('');
    velo.querySelectorAll('[data-cl-novita] input').forEach(el => { const v = voci[el.closest('[data-cl-novita]').dataset.clNovita];
      el.onchange = () => { v.novita.r = el.value.trim(); v.testo = null; v.scritta = scriviQuelloCheSo(v.c.id, { risposta: v.novita }); v.scritta.then(r => { if (!r) mostraToast('Non salvato: controlla la connessione e riprova.'); }); prepara(v); };
      el.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } }; });
    const n = voci.filter(v => v.si).length;
    tasto.textContent = `Esporta ${n === 1 ? '1 persona' : `${n} persone`} · copia per Claude`; tasto.disabled = !n;
    velo.querySelectorAll('[data-cl-si]').forEach(b => { b.onclick = () => { const v = voci[b.dataset.clSi]; v.si = !v.si; if (v.si && !v.testo) prepara(v); disegna(); }; });
    velo.querySelectorAll('[data-cl-prompt]').forEach(b => { b.onclick = async () => {
      const v = voci[b.dataset.clPrompt], s = await sceltaDa('Quale prompt?', v.pr.map(x => ({ etichetta: x.titolo, voce: x })));
      if (s && s.voce !== v.voce) { v.voce = s.voce; v.testo = null; if (v.si) prepara(v); disegna(); }
    }; });
  };
  disegna();
  tasto.onclick = async () => {
    const scelte = voci.filter(v => v.si), copiata = copiaSubito(fraseClaude(scelte.map(v => v.c.nome)));
    tasto.disabled = true; tasto.textContent = 'Preparo…';
    let nuove;
    for (const v of scelte) if (v.scritta && !await v.scritta) { v.scritta = scriviQuelloCheSo(v.c.id, { risposta: v.novita }); v.testo = null; if (!await v.scritta) { disegna(); return mostraToast('Non salvato: controlla la connessione e riprova.'); } }
    scelte.filter(v => !v.testo).forEach(prepara);
    try {
      const testi = await Promise.all(scelte.map(v => v.testo));
      nuove = scelte.map((v, i) => ({ user_id: io, contatto_id: v.c.id, prompt_codice: v.voce.codice, prompt_titolo: v.voce.titolo, testo: testi[i] }));
    } catch (e) { disegna(); return mostraToast('Dati non letti: riprova.'); }
    const esito = await clManda(nuove);
    if (!esito) { disegna(); return mostraToast('Non esportate: riprova.'); }
    chiudi(); foglioImporta(copiata);
    if (esito === 'pronta') mostraToast(CL_PRONTA);
  };
}
// Scrive le richieste. `solo` = una persona («Prepara»): quelle delle altre restano. Prima si tolgono quelle senza risposta; una risposta già pronta
// e non importata resta: ignoreDuplicates non la tocca, e chi chiama lo dice ('pronta'). false = non riuscito
async function clManda(nuove, solo) {
  const adesso = new Date().toISOString();
  let via = supa.from('claude_richieste').delete().eq('user_id', ST.utente.id).is('risposta', null);
  if (solo) via = via.eq('contatto_id', solo);
  const vecchie = await dbq('togli richieste vecchie', via);
  const { data, error } = vecchie.error ? vecchie : await dbq('esporta per Claude', supa.from('claude_richieste').upsert(nuove.map(r => ({ ...r, creata_il: adesso })), { onConflict: 'user_id,contatto_id', ignoreDuplicates: true }).select('id'));
  if (error) return false;
  if ((data || []).length < nuove.length) { await clLeggi(true); clAggiorna(); return 'pronta'; }
  const altre = solo ? CL.richieste.filter(r => r.contatto_id !== solo) : [];
  CL.richieste = [...altre, ...nuove.map(r => ({ contatto_id: r.contatto_id, risposta_il: null, creata_il: adesso }))];
  clAggiorna(); clLeggi(true);
  return true;
}

function foglioImporta(copiata) {
  const n = CL.richieste.length;
  const { velo, chiudi } = clFoglio(`<h3>Claude prepara ${n === 1 ? '1 persona' : `${n} persone`}</h3><p class="pr-aiuto" id="cl-stato">${copiata ? 'Copiato: ora si incolla nel progetto.' : clStato()}</p>
    <ol class="ri-passi"><li>Nella chat del progetto incolla e invia</li><li>Quando Claude ha finito, torna qui e importa</li></ol>
    <button class="primario" id="cl-importa">Importa da Claude</button><button class="link pr-solo" id="cl-copia">Copia di nuovo</button>
    <div class="pr-sotto"><button class="link" id="cl-daccapo">Ricomincia</button><button class="link cl-chiudi">Chiudi</button></div>`);
  let frase = fraseClaude();   // «Copia di nuovo»: i nomi di chi aspetta ancora la risposta, letti intanto (la copia deve stare dentro il tocco)
  clRighe(CL.richieste.filter(r => !r.risposta_il).map(r => r.contatto_id)).then(l => { frase = fraseClaude((l || []).map(c => c.nome)); }).catch(() => {});
  velo.querySelector('#cl-copia').onclick = () => copiaTesto(frase, 'Copiato');
  velo.querySelector('#cl-daccapo').onclick = async () => {   // si tolgono solo le richieste senza risposta; quelle pronte restano da importare
    if (!await chiediConferma('Ricominciare?', 'Le richieste ancora senza risposta si tolgono. Le risposte pronte restano da importare.', 'Ricomincia')) return;
    const { error } = await dbq('togli richieste per Claude', supa.from('claude_richieste').delete().eq('user_id', ST.utente.id).is('risposta', null));
    if (error) return mostraToast('Non riuscito: riprova.');
    await clLeggi(true);
    chiudi(); clAggiorna();
    aggiornaTutteLeRighe();
    if (CL.richieste.length) foglioImporta(); else if (n > 1) foglioEsporta();
  };
  const tasto = velo.querySelector('#cl-importa');
  tasto.onclick = async () => {
    tasto.disabled = true;
    const { data, error } = await dbq('importa da Claude', supa.rpc('claude_importa'));
    tasto.disabled = false;
    if (error) return mostraToast('Non importate: riprova.');
    const nuove = data || [];
    await clLeggi(true);
    if (!nuove.length) { velo.querySelector('#cl-stato').textContent = CL.richieste.length ? clStato() : 'Le risposte sono già nelle schede.'; return; }
    LS.risposte = null;
    await fattiInScheda(nuove);
    chiudi(); clAggiorna();
    if (LS.contatto && document.getElementById('sezione') && nuove.some(r => r.contatto_id === LS.contatto.id)) { LS.sezione = 'azioni'; disegnaScheda(); }   // nella scheda aperta si vede subito
    const una = nuove.length === 1 && await rigaPerPrompt(nuove[0].contatto_id);
    aggiornaTutteLeRighe();
    if (una) return leggiRisposta(nuove[0], una);   // una sola: si apre da leggere, pronta per chiamare
    foglioImportate(nuove);
  };
}
async function foglioImportate(nuove) {
  const righe = await clRighe(nuove.map(r => r.contatto_id)) || [], nomeDi = r => (righe.find(c => c.id === r.contatto_id) || {}).nome || 'Nella scheda', n = nuove.length, m = CL.richieste.length;
  const { velo } = clFoglio(`<h3>${n === 1 ? '1 risposta salvata' : `${n} risposte salvate`}</h3><p class="pr-aiuto">${n === 1 ? 'È nella scheda della persona.' : 'Ognuna è nella scheda della persona.'} Al tocco si apre, pronta per chiamare.${m ? ` ${m === 1 ? 'Ne manca ancora 1' : `Ne mancano ancora ${m}`}.` : ''}</p>
    ${nuove.map((r, i) => `<button class="cl-riga cl-letta" data-cl-leggi="${i}"><i>✦</i><span><b>${esc(nomeDi(r))}</b><small>${esc(MB21Lista.inBreve(r.testo))}</small></span></button>`).join('')}
    <div class="pr-sotto"><span></span><button class="link cl-chiudi">Chiudi</button></div>`);
  velo.querySelectorAll('[data-cl-leggi]').forEach(b => { b.onclick = () => { const r = nuove[b.dataset.clLeggi]; leggiRisposta(r, righe.find(c => c.id === r.contatto_id)); }; });
}
// Le domande dell'ultima preparazione di Claude, se è degli ultimi 14 giorni; arrivano mentre il foglietto è già aperto (senza rete non compaiono)
async function domandePerTelefonata(contattoId) {
  try {
    const { data, error } = await dbq('domande di Claude', supa.from('claude_risposte').select('testo, creata_il').eq('contatto_id', contattoId).gte('creata_il', new Date(Date.now() - 14 * 86400000).toISOString()).order('creata_il', { ascending: false }).limit(1));
    return error || !data || !data[0] ? [] : MB21Lista.informazioniMancanti(data[0].testo).slice(0, 3).map(x => x.domanda);
  } catch (e) { return []; }
}
async function clLeggiDi(contattoId) {   // «Leggi la risposta» nella card di Oggi
  const r = clRispostaDi(contattoId);
  if (r) leggiRisposta(r, await rigaPerPrompt(contattoId));
}
