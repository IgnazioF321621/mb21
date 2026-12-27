// MB21 · pagina Lista Nomi: elenco e filtri, scheda contatto (Dati · Azioni · Coach Yes · Onboarding · Segni Vitali; le Vendite in pagina-vendite.js),
// Nuovo Contatto / Modifica. Spostata da index.html il 17/09 (pausa di sistemazione, richiesta di Ignazio), come admin.js
// e pagina-dashboard.js. Nessun cambiamento di funzionamento. La logica da provare con node resta in lista.js.
// Usa ciò che definisce index.html (supa, dbq, ST, PS, esc, mostraToast, visto, vediTutti, idVisti, mostraTab…);
// alcune sue definizioni servono anche alle altre pagine (LS, eAdmin, apriContattoDa, rigaPortato…).
// Si carica prima dello script della pagina: solo definizioni.
// ── LISTA NOMI (Fase 2) ──────────────────────────────────
// Copia della tab Lista Nomi di Glide (docs/MB21_v3_Lista_come_e.md) con le decisioni di Ignazio del 14/09.
// La logica pura sta in lista.js; qui lettura/scrittura e disegno.
const BLOCCO = 40;                                    // card disegnate per volta, scorrendo se ne aggiungono
const LS = { righe: [], targhe: {}, coppie: null, filtro: 'lista', ordine: 'az', esporta: null, testo: '', fascia: null, ordinePrima: null, mostrate: BLOCCO, contatto: null, sezione: 'dati', utenteMb21: {}, usoApp: null };
const eAdmin = () => ST.utente && ST.utente.ruolo === 'Admin';

// La prima pagina da sola (chi ha pochi nomi finisce lì); se è piena, le altre cinque alla volta: l'Admin ha oltre 6.000 nomi (6 MB) e le richieste
// una dopo l'altra erano il tempo più lungo (Ignazio 02/10: «tutto molto lento nel registrare azioni e nell'aprire il nome»)
async function leggiLista() {
  const righe = await leggiListaPagine(eAdmin() ? await utentiLettura() : null);
  LS.letta = Date.now(); LS.chiave = chiaveLettura();   // ogni lettura intera rinfresca la copia in memoria (listaFresca), per la persona guardata
  return righe;
}
// Lista Nomi L8b (Ignazio 23/10): l'Admin legge solo i nomi che guarda, non più tutte le ~8.300 schede. Con una persona scelta nel Partner Select
// (o nessuna: sé stesso) solo i suoi; con «Tutti» i suoi più quelli delle persone che usano l'app con lui: gli utenti con accesso attivo e non
// eliminati, letti dai dati (mai scritti nel codice). Cambiando persona la copia si rilegge (`LS.chiave`). Una scheda di un altro partner aperta
// da Agenda, Report o Mappa si rilegge a parte, una riga sola (apriContattoDa → aggiornaRiga). Nessuna modifica al database: è il filtro della lettura.
const chiaveLettura = () => (eAdmin() ? (vediTutti() ? 'tutti' : visto().id) : '');
async function utentiLettura() {
  if (!vediTutti()) return [visto().id];
  const { data, error } = await dbq('chi usa l\'app', supa.from('utenti').select('id').eq('accesso_attivo', true).is('eliminato_il', null));
  if (error) throw error;
  return [...new Set([ST.utente.id, ...(data || []).map(u => u.id)])];
}
// Lista Nomi L8 (Ignazio 23/10): le colonne di `contatti_lista` che l'app usa, scritte una per una al posto di `*`: via l'icona della fase (fase_icona),
// che nessuna pagina usa. Valgono per la lettura a pagine (l'Admin) e per la riga riletta; i partner leggono con `lista_nomi()` (nel database, com'è).
// Nota 080: in fondo `account_cliente_dal`, dalla migrazione 20261024123812 (si applica PRIMA del codice: senza, questa lettura non riesce)
// Nota Pagine 091 (Ignazio 25/10): via `contatti_fatti` (si conta aprendo la scheda, `datiPersonaExtra`); in fondo `da_rubrica` (migrazione 20261025063200,
// anche lei PRIMA del codice). Le stesse colonne le dà `lista_nomi()` ai partner (migrazione 20261025063300).
const COLONNE_LISTA = 'id, user_id, nome, professione, fascia_eta, citta, telefono, categoria, area, brand, referral_di, note, rientro_il, glide_id, creato_il, aggiornato_il, in_coda_dal, categoria_prec, '
  + 'onb_amway, onb_ordine, onb_n21, onb_sogno, onb_starter_pack, onb_lista_start, onb_role_play, onb_contatti, onb_pack_ds, onb_bbs, onb_wes, onb_cep, onb_primo_pm, onb_primo_abo, '
  + 'partner, ultima_area, ultima_modalita, ultimo_tipo, ultima_fase, ultima_il, account_cliente_dal, da_rubrica';
// nota 196: «Partner ⏸ Inattivo» (eInattivoVista, index.html); dove la funzione non c'è (prove a pezzi) la categoria resta quella scritta
const inattivoQui = c => typeof eInattivoVista === 'function' && eInattivoVista(c);
// nota 197: gli id delle schede con il codice Amway, per i filtri «Partner» ed «Ex» (MB21Lista.FILTRI); senza la lettura, i filtri di prima
const nomeCatQui = (c, senza = 'Senza categoria') => (typeof nomeCategoriaElenco === 'function' ? nomeCategoriaElenco(c, senza) : (c && c.categoria ? MB21Lista.nomeCategoria(c.categoria) : senza));
const codiciQui = () => (typeof SCHEDE_CON_CODICE !== 'undefined' ? SCHEDE_CON_CODICE.ids : null);
async function leggiListaPagine(utenti) {   // `utenti` (L8b, solo per l'Admin): di chi leggere i nomi
  if (typeof leggiSchedeConCodice === 'function') leggiSchedeConCodice();   // nota 196: chi è «Partner ⏸ Inattivo» (una lettura per sessione)
  const pagina = k => { const q = supa.from('contatti_lista').select(COLONNE_LISTA); return dbq('lettura lista', (utenti ? q.in('user_id', utenti) : q).order('id').range(k * 1000, k * 1000 + 999)); };
  const prima = await pagina(0);
  if (prima.error) throw prima.error;
  const righe = [...prima.data];
  if (prima.data.length < 1000) return righe;
  for (let k = 1; ; k += 5) {
    const pagine = await Promise.all([0, 1, 2, 3, 4].map(i => pagina(k + i)));
    for (const p of pagine) { if (p.error) throw p.error; righe.push(...p.data); }
    if (pagine[4].data.length < 1000) return righe;
  }
}
// La Lista letta si tiene in memoria per 10 minuti (nota 015 / 013, registri di Supabase): toccare il tab Lista, tornare da una scheda o da Agenda
// non rilegge più tutto. Si rilegge intera se: sono passati 10 minuti, `LS.righe` è stata svuotata (nuovo contatto, import, collegamento: segnale già usato
// da tutta l'app), si esce dall'app o si tocca «Aggiorna i nomi». Dopo un'azione cambia solo la riga (`aggiornaRiga`).
const LISTA_FRESCA_MS = 10 * 60000;
const listaFresca = () => LS.righe.length > 0 && !!LS.letta && Date.now() - LS.letta < LISTA_FRESCA_MS && !!LS.usoApp && LS.chiave === chiaveLettura();   // L8b: della persona guardata
// Dopo un'azione cambia solo quella persona (fase, coda): si rilegge la sua riga e non tutta la Lista. Con la Lista non ancora letta non fa niente
// (la leggerà chi la apre); se qualcosa non va la si svuota, e si rilegge intera come prima.
async function aggiornaRiga(id) {
  if (!LS.righe.length || !id) return;
  const { data, error } = await dbq('riga della lista', supa.from('contatti_lista').select(COLONNE_LISTA).eq('id', id).maybeSingle());
  if (error) { LS.righe = []; return; }
  const i = LS.righe.findIndex(x => x.id === id);
  if (!data) { if (i >= 0) LS.righe.splice(i, 1); return; }
  if (LS.usoApp && INVITO_APP) data.app = LS.usoApp[id] || null;
  if (i >= 0) LS.righe[i] = data; else LS.righe.push(data);
}

// Targhette BBS · WES · CEP della Lista: biglietti per eventi non ancora passati, periodi CEP, coppie collegate.
// Se la lettura non riesce la Lista si apre lo stesso, senza targhette colorate.
// Lista Nomi L8 (Ignazio 23/10): prima i due eventi in corso (BBS e WES, poche righe), poi SOLO i biglietti di quei due eventi e i CEP non chiusi:
// prima si leggevano tutti i biglietti e tutti i CEP, oltre le 1000 righe che il database dà per richiesta, e all'Admin qualche targhetta mancava a caso.
async function leggiTarghe() {
  const oggi = MB21Coda.oggiRoma();
  const [bbs, wes] = await Promise.all([dbq('targhe BBS', supa.from('bbs').select('data')), dbq('targhe Wes', supa.from('wes').select('data, giorno'))]);
  if (bbs.error || wes.error) return {};
  const attivi = { bbs: MB21Lista.eventoAttivo(bbs.data), wes: MB21Lista.eventoAttivo(wes.data) };
  const eventi = [attivi.bbs, attivi.wes].filter(Boolean);
  const [big, cep, coppie] = await Promise.all([
    eventi.length ? dbq('targhe biglietti', supa.from('biglietti').select('contatto_id, tipo, evento, contatto, compagno, ospiti').in('evento', eventi).limit(10000)) : { data: [], error: null },
    dbq('targhe CEP', supa.from('cep').select('contatto_id, dal, uscito_il').or(`uscito_il.is.null,uscito_il.gte.${oggi}`).limit(5000)),
    dbq('targhe coppie', supa.from('contatti').select('id, compagno_id, compagno_nome')
      .or('compagno_id.not.is.null,compagno_nome.not.is.null').limit(5000)),
  ]);
  if (big.error || cep.error || coppie.error) return {};
  LS.coppie = {};
  for (const r of coppie.data) LS.coppie[r.id] = r;
  return MB21Lista.targhePerContatto(big.data, cep.data, coppie.data, oggi, attivi);
}
// Il CEP per codice (nota 069) sulle targhette appena lette: la stessa funzione dopo la lettura intera e dopo aver collegato una coppia (L8: prima,
// dopo la coppia, il CEP delle altre schede con lo stesso codice si spegneva fino alla lettura intera seguente)
async function conCepPerCodice(targhe) {
  const cd = await dbq('codici delle schede', supa.from('contatti').select('id, codice_amway').not('codice_amway', 'is', null).is('eliminato_il', null).limit(5000));
  return !cd.error && Array.isArray(cd.data) ? MB21Lista.cepPerCodice(targhe, cd.data) : targhe;
}

// Schede che sono utenti dell'app (`schede_utenti_app`: aggancio Amway o collegamento dell'Admin) con ultimo uso e nomi in lista:
// targhetta 📱 sulle card e nella scheda, parola «app» in Cerca (cantiere 20 lavoro 4). Se la lettura non riesce, niente targhette.
// Lista Nomi L3 (Ignazio 23/10): spento con lo stesso interruttore dell'invito (INVITO_APP), finché non c'è un team: niente lettura,
// niente targhetta sulle card e nella scheda. (L1b: «app» in Cerca non è più una parola nascosta.)
async function leggiUsoApp() {
  if (!INVITO_APP) { LS.usoApp = {}; return; }
  const { data, error } = await dbq('schede utenti app', supa.rpc('schede_utenti_app'));
  LS.usoApp = {};
  for (const u of error ? [] : data) LS.usoApp[u.contatto_id] = { ultimo_uso: u.ultimo_uso, nomi: u.nomi };
  segnaApp();
}
function segnaApp() { if (LS.usoApp && INVITO_APP) for (const r of LS.righe) r.app = LS.usoApp[r.id] || null; }

// Una lettura sola (Pagine 029 / Fondamenta 031, 07/10/2026: ogni richiesta costa ~2,6 KB di registro su Supabase): la funzione `lista_nomi()`
// (migrazione 20261007190000) restituisce lista, targhette e utenti dell'app in UNA richiesta al posto di 7 (15 per l'Admin). Gira con i permessi
// di chi chiama: gli stessi dati delle letture separate. Se la funzione manca (prima del rilascio) o fallisce, si rilegge come prima.
// L'Admin NO (Regia, 07/10 sera: «lentissima»): le regole di accesso gli danno tutte le 8.300 schede anche se guarda solo la sua lista (il filtro è
// nell'app), e una risposta unica da 8 MB costa 2,3 s sul database contro ~1 s delle pagine da 1.000 lette 5 per volta in parallelo: per lui restano
// le letture di prima. Per un partner (fino a ~3.000 nomi, 0,2 s) la funzione è più veloce e fa una richiesta sola.
async function leggiTuttoLista() {
  if (eAdmin()) return Promise.all([leggiLista(), leggiTarghe(), leggiUsoApp()]);
  const { data, error } = await dbq('lista in una lettura', supa.rpc('lista_nomi'));
  if (error || !data || !Array.isArray(data.righe)) return Promise.all([leggiLista(), leggiTarghe(), leggiUsoApp()]);
  const oggi = MB21Coda.oggiRoma();
  LS.coppie = {};
  for (const r of data.coppie) LS.coppie[r.id] = r;
  const targhe = MB21Lista.targhePerContatto(data.biglietti, data.cep, data.coppie, oggi, { bbs: MB21Lista.eventoAttivo(data.bbs), wes: MB21Lista.eventoAttivo(data.wes) });
  LS.usoApp = {};
  for (const u of data.uso_app) LS.usoApp[u.contatto_id] = { ultimo_uso: u.ultimo_uso, nomi: u.nomi };
  LS.letta = Date.now();
  return [data.righe, targhe];
}

// Lista Nomi L7 (Ignazio 23/10): una funzione sola per leggere TUTTA la Lista — nomi, targhette BBS · WES · CEP, coppie, codici — usata dalla Lista
// e da `apriContattoDa` (una scheda aperta da Agenda, Dashboard, Report o Mappa prima della Lista): prima lì si leggevano solo i nomi, e per 10 minuti
// le targhette restavano spente e «Coppia con …» mancava. Per un partner è anche una richiesta in meno (`lista_nomi()` invece di pagine + utenti dell'app).
async function leggiTuttaLaLista() {
  [LS.righe, LS.targhe] = await leggiTuttoLista(); LS.letta = Date.now(); LS.chiave = chiaveLettura();
  if (typeof AL !== 'undefined') AL.nomi = null;   // letta tutta: niente altri nomi da rileggere (pagina-allinea.js)
  LS.targhe = await conCepPerCodice(LS.targhe);   // nota 069: il CEP va per codice (una lettura leggera, solo i codici)
  segnaApp();
}

// I nomi della Lista per i fogli di scelta e le ricerche (Lista Nomi L9): la copia già letta; se non c'è ancora, la si legge una volta (leggiTuttaLaLista)
async function nomiDellaLista() {
  if (!LS.righe.length) await leggiTuttaLaLista();
  return LS.righe;
}

// ── Un nome nuovo, da qualsiasi strada (Lista Nomi L9, Ignazio 23/10: «quattro strade per aggiungere un nome») ──
// Il «+» della Lista, «Scegli dalla tua lista» (Agenda) e la Cerchia del Benvenuto salvano con la stessa funzione: l'avviso dei doppioni
// «Salvo lo stesso?» (stesso nome o stesso numero, archiviati compresi), il salvataggio, la riga nuova nella copia della Lista (compare subito).
// La rubrica salva a blocchi e tiene il suo controllo sui numeri (preparaImport), sulla stessa Lista.
// Nota Pagine 259: accanto a ogni doppione il perché («stesso numero, nome diverso»…), così si sa cosa cercare nella Lista
const testoDoppioni = (doppi, utenteId, cerco = {}) => `Attenzione: ${utenteId === ST.utente.id ? 'tra i tuoi nomi' : 'tra i nomi di questo partner'} c'è già ${doppi.slice(0, 3).map(d => `${d.nome}${d.telefono ? ' · ' + d.telefono : ''} (${MB21Lista.motivoDoppione(d, cerco)})`).join(', ')}.`;
// «Salvo lo stesso?» del nome nuovo con, sotto ogni doppione, un tasto che porta alla scheda che c'è già (nota 259): `apri` = il nome del tasto
// («Apri la scheda», o «Scegli questa» per l'appuntamento); senza, la domanda di sempre. → true (salva) · false (annulla) · { esistente: riga }
function chiediDoppioni(doppi, utenteId, cerco, apri) {
  if (!apri) return chiediConferma('Salvo lo stesso?', testoDoppioni(doppi, utenteId, cerco), 'Salva lo stesso');
  return new Promise(risolvi => {
    const velo = document.createElement('div');
    velo.className = 'velo';
    velo.style.zIndex = 30;   // sopra il modulo del nome nuovo
    const chi = utenteId === ST.utente.id ? 'Tra i tuoi nomi' : 'Tra i nomi di questo partner';
    velo.innerHTML = `<div class="foglio"><h3>Salvo lo stesso?</h3><p>${chi} c'è già:</p>
      ${doppi.slice(0, 3).map((d, i) => `<div class="riquadro" style="margin:8px 0;padding:10px 12px"><b>${esc(d.nome)}</b>${d.telefono ? ' · ' + esc(d.telefono) : ''}
        <div class="sotto" style="margin:2px 0 6px">${esc(MB21Lista.motivoDoppione(d, cerco))}</div><button type="button" class="link" data-doppione="${i}">${esc(apri)}</button></div>`).join('')}
      <button class="primario" id="cf-si">Salva lo stesso</button>
      <button class="link" id="cf-no">Annulla</button></div>`;
    document.body.appendChild(velo);
    const fine = v => { velo.remove(); risolvi(v); };
    velo.onclick = e => { if (e.target === velo) fine(false); };
    velo.querySelector('#cf-no').onclick = () => fine(false);
    velo.querySelector('#cf-si').onclick = () => fine(true);
    velo.querySelectorAll('[data-doppione]').forEach(b => b.onclick = () => fine({ esistente: doppi[+b.dataset.doppione] }));
  });
}
// i nomi uguali: dalla Lista già letta; se non c'è (la Cerchia, all'inizio), due letture piccole con la stessa regola
async function doppioniDi({ nome, telefono, utenteId }) {
  if (LS.righe.length) return MB21Lista.trovaDoppioni(LS.righe, { nome, telefono, utenteId });
  const cerche = [];
  if (telefono) cerche.push(supa.from('contatti').select('id, user_id, nome, telefono').eq('user_id', utenteId).is('eliminato_il', null).eq('telefono', telefono).limit(5));
  if (!/[%_*\\,()]/.test(nome)) cerche.push(supa.from('contatti').select('id, user_id, nome, telefono').eq('user_id', utenteId).is('eliminato_il', null).ilike('nome', nome).limit(5));
  const trovati = (await Promise.all(cerche.map(q => dbq('doppioni', q)))).flatMap(r => (r.error ? [] : r.data || []));
  return MB21Lista.trovaDoppioni(trovati, { nome, telefono, utenteId });
}
// → { riga } (salvato: id, user_id, nome, telefono, categoria) · { annullato: true } · { annullato: true, esistente } (nota 259: scelto il doppione) · { errore }
async function salvaNomeNuovo(riga, { apri } = {}) {
  const doppi = await doppioniDi({ nome: riga.nome, telefono: riga.telefono, utenteId: riga.user_id });
  if (doppi.length) {
    const r = await chiediDoppioni(doppi, riga.user_id, { nome: riga.nome, telefono: riga.telefono }, apri);
    if (r && r.esistente) return { annullato: true, esistente: r.esistente };
    if (!r) return { annullato: true };
  }
  const { data, error } = await dbq('nuovo contatto', supa.from('contatti').insert(riga).select('id, user_id, nome, telefono, categoria').single());
  if (error || !data) return { errore: error || true };
  await aggiornaRiga(data.id);
  return { riga: data };
}

async function apriLista() {
  LS.contatto = null;
  const veste = typeof vesteLista === 'function' ? vesteLista : html => html;   // «La rotta» (Ignazio 25/12/2026, pagina-lista-rotta.js)
  app.innerHTML = veste(`<h1>Lista Nomi</h1><div class="vuoto">Carico i nomi…</div>`);
  try {
    const toccati = typeof AL !== 'undefined' && !!AL.nomi;   // nomi cambiati su un altro dispositivo (pagina-allinea.js)
    if (!listaFresca()) await leggiTuttaLaLista(); else if (toccati) await rileggiNomi();
    segnaApp();
    await caricaCatalogo(toccati);   // «Da catalogare» del partner visto (nota 019): se c'è già, non rilegge niente
    await caricaCompleta(toccati);   // «Da completare» (nota Fondamenta 016): chi è senza sesso, una lettura piccola
    if (typeof leggiSchedeConCodice === 'function') await leggiSchedeConCodice();   // nota 197: il partner inattivo nel filtro «Partner» (la lettura della 196, una per sessione)
  } catch (e) {
    // L7 (Ignazio 23/10): sotto l'avviso il bottone «Riprova», che rifà la lettura (prima si toccava di nuovo il tab)
    app.innerHTML = veste(`<h1>Lista Nomi</h1><div class="avviso">Non riesco a caricare i nomi. Controlla la connessione e riprova.</div>
      <button class="primario" id="ls-riprova">Riprova</button>`) + versione();
    document.getElementById('ls-riprova').onclick = apriLista;
    return;
  }
  if (LS.apriContatto) {   // da un avviso «…?apri=lista&contatto=<id>&sezione=sharing» (cantiere 40): la scheda già aperta
    const id = LS.apriContatto; LS.apriContatto = null;
    if (LS.righe.find(x => x.id === id)) return apriScheda(id);
  }
  // nota Pagine 200 (Ignazio 27/11: «se mi sposto in altre pagine e poi ritorno in lista, mi deve ritrovare la scheda aperta… e non partire dalla A»):
  // la scheda aperta dalla Lista e lasciata per un'altra pagina si riapre, con la barretta e il punto dell'elenco di allora (filtro, ricerca e ordine
  // restano in LS). Toccando «Lista» stando sulla scheda, invece, come «‹ Lista Nomi»: l'elenco al punto di quel nome. Se il nome non c'è più, si
  // parte normalmente. Solo in memoria: chiusa e riaperta l'app, si riparte dall'elenco.
  const u = LS.ultimaScheda, chiudi = LS.chiudiScheda;
  LS.chiudiScheda = false;
  if (u && LS.righe.some(x => x.id === u.id)) {
    LS.giro = u.giro; LS.scrollLista = u.scroll; LS.mostrate = Math.max(LS.mostrate, u.mostrate || BLOCCO);
    if (!chiudi) return apriScheda(u.id, { giro: true });
    disegnaLista(); return window.scrollTo(0, u.scroll || 0);
  }
  disegnaLista();
}
// nota 200: la scheda che si vede adesso è quella aperta dalla Lista (il tab «Lista» allora la chiude, index.html)
const schedaRicordataAperta = () => ST.tab === 'lista' && !!LS.contatto && !LS.ritorno && !!LS.ultimaScheda && LS.ultimaScheda.id === LS.contatto.id;

// Nomi di chi è scelto nel Partner Select (un partner o l'elenco di «Tutti»)
const utentiLista = () => (vediTutti() ? idVisti() : visto().id);

function coloreCategoria(c) { return COLORI[c] || 'var(--unlinked)'; }
// Targhetta NEW: contatto creato dentro l'app negli ultimi 30 giorni (richiesta di Ignazio 16/09)
function nuovoBadge(r) { return MB21Lista.eNuovo(r, MB21Coda.oggiRoma()) ? ' <span class="badge new">nuovo</span>' : ''; }

// I 4 bottoni per sentire il contatto senza spostarsi (Ignazio 18/09): gli stessi ovunque — scheda, coda, conferme, riordini, Agenda.
// Accesi solo con un numero che inizia per «+» (i numeri dubbi dell'import no), altrimenti spenti: nelle card il numero non si scrive più.
// Disegni dei quattro bottoni (cantiere 30, proposta B scelta da Ignazio il 18/09): WhatsApp e Telegram sono i loghi ufficiali
// (Simple Icons, CC0), cornetta e fumetto vengono da Tabler Icons (MIT). Scritti qui dentro: niente siti esterni, funziona offline.
const ICONE_CONTATTA = {
  call: '<svg class="ic-call" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2"/></svg>',
  sms: '<svg class="ic-sms" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1"/></svg>',
  whatsapp: '<svg class="ic-wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>',
  telegram: '<svg class="ic-tg" viewBox="0 0 24 24" aria-hidden="true"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>',
};

// Dal cantiere 34 i bottoni per contattare usano le icone a tratto, ognuna con il suo colore (quella di Telegram è provvisoria, di Code: da chiedere a Design)
const ICONE_TRATTO = { call: 'contatto', sms: 'messaggio', whatsapp: 'whatsapp', telegram: 'telegram' };
// Il numero da chiamare, una regola sola per i 4 tasti e la cornetta della card (Lista Nomi L3): solo un numero che inizia per «+», senza spazi; altrimenti null
const numeroDaChiamare = telefono => (telefono && telefono.startsWith('+') ? telefono.replace(/[^0-9+]/g, '') : null);
// `soloScrivere` (L10, i compleanni dell'Agenda): solo SMS, WhatsApp e Telegram, senza la cornetta.
// `testo` (gli auguri dei compleanni, 27/12/2026): il messaggio già scritto nella chat, da cambiare prima di inviare; senza, la chat si apre vuota come sempre
function contattaHtml(telefono, soloScrivere, testo = '') {
  const tel = numeroDaChiamare(telefono);
  // nota 251: WhatsApp e Telegram sul computer nel programma (whatsapp://, tg://: niente scheda), sul telefono una scheda nuova come prima
  const link = (href, icona, testo) => `<a href="${esc(href)}" class="ct-${icona} ${tel ? '' : 'spento'}" ${href.startsWith('http') ? schedaFuori(icona) : ''}>${ICONE_TRATTO[icona] ? ic(ICONE_TRATTO[icona]) : ICONE_CONTATTA[icona]}<span>${testo}</span></a>`;
  return `<div class="contatta${soloScrivere ? ' tre' : ''}">${soloScrivere ? '' : link('tel:' + (tel || ''), 'call', 'Chiama')}${link(MB21Lista.linkSms(tel, testo), 'sms', 'SMS')}${link(MB21Lista.linkWhatsApp(tel, testo, sulComputer()), 'whatsapp', 'WhatsApp')}${link(MB21Lista.linkTelegram(tel, sulComputer(), testo), 'telegram', 'Telegram')}</div>`;
}

function disegnaLista() {
  LS.ultimaScheda = null;   // nota 200: si vede l'elenco, nessuna scheda da ritrovare
  if (LS.filtro === 'all') LS.filtro = 'lista';   // dal cantiere 15 «All» = Partner Select «Tutti»
  const f = MB21Lista.FILTRI[LS.filtro];
  const conti = MB21Lista.contaFiltri(LS.righe, { utenteId: utentiLista(), admin: eAdmin(), codici: codiciQui() });
  const quanti = (k) => `<span>${conti[k].toLocaleString('it-IT')}</span>`;
  const chip = (k) => `<button data-filtro="${k}" class="${LS.filtro === k ? 'scelto' : ''}">${MB21Lista.FILTRI[k].etichetta} ${quanti(k)}</button>`;
  const altriScelto = f.altri ? `Altri: ${f.etichetta} ${quanti(LS.filtro)} ▾` : 'Altri ▾';
  // cantiere 30: parte alta compatta e ferma in alto (scorrono solo i nomi); «+» tondo come in Agenda
  // v5 (nota 095, Regia 26/10): la parte alta ferma diventa la testata verde della Lista Nomi, con dentro gli stessi pezzi (stessi id): il conto dei nomi,
  // il titolo, il chip del Partner Select al posto della fascia, il feedback, «+», la ricerca e i filtri.
  // Nota Pagine 143 (Ignazio 29/10): nella prima riga «‹ Oggi» come Agenda, Mappa, Training e Clienti, al posto del conto dei nomi (lo dice già la pila «Lista»)
  const v5 = typeof OGGI_V5 !== 'undefined' && OGGI_V5, rotta = typeof listaRotta === 'function' && listaRotta();
  app.innerHTML = rotta ? rlPagina(conti) : `
    <div class="ls-testa${v5 ? ' v5-testa l5' : ''}"${v5 ? ' style="--zc:var(--z-lista)"' : ''}>
      ${v5 ? testataV5({ sinistra: '<button class="v5-indietro" id="v5-indietro">‹ Oggi</button>', titolo: 'Lista Nomi',   // nota 112: le due righe di tutte le testate
        comandi: `${chipPartnerSelect()}<button class="v5-piu" id="nuovo" aria-label="Nuovo contatto">${ic('piu')}</button>` })
        : `<div class="ag-testa"><h1>Lista Nomi</h1>
        <button class="ag-piu" id="nuovo" aria-label="Nuovo contatto">+</button></div>
      ${partnerSelect()}`}
      <div class="cerca">
        <input id="cerca" type="search" placeholder="Nome, numero, professione o località" value="${esc(LS.testo)}" autocomplete="off">
        <button id="svuota" ${LS.testo ? '' : 'hidden'} aria-label="Svuota">${ic('chiudi')}</button>
      </div>
      <div class="chips">
        ${chip('lista')}${chip('prospect')}${chip('partner')}${chip('clienti')}
        <button id="altri" class="${f.altri ? 'scelto' : ''}">${altriScelto}</button>
      </div>
    </div>
    ${catalogoRigaHtml()}${completaRigaHtml()}
    <div id="elenco"></div>
    <div id="fondo"></div>
    ${versione()}`;
  const rigaCat = document.getElementById('lista-catalogo');
  if (rigaCat) rigaCat.onclick = () => { ST.vistaCatalogo = true; window.scrollTo(0, 0); disegnaCatalogo(); };   // «Da catalogare» (ex Dashboard, 01/10)
  const rigaCompleta = document.getElementById('lista-completa');
  if (rigaCompleta) rigaCompleta.onclick = () => { window.scrollTo(0, 0); disegnaDaCompletare(); };
  collegaPartnerSelect();
  const fb = document.getElementById('o5-feedback'); if (fb) fb.onclick = () => foglioSegnala();   // v5: il feedback nella testata
  const indietro = document.getElementById('v5-indietro');   // nota 143: come Agenda e Mappa
  if (indietro) indietro.onclick = () => { ST.tab = 'oggi'; LS.ritorno = null; vaiAlPrimoLivello(); mostraTab(); window.scrollTo(0, 0); };
  const nuovo = document.getElementById('nuovo');
  if (nuovo) nuovo.onclick = scegliAggiungi;   // nuovo contatto o tutta la rubrica (pagina-rubrica.js)
  app.querySelectorAll('.chips button[data-filtro]').forEach(b => b.onclick = () => { LS.filtro = b.dataset.filtro; LS.mostrate = BLOCCO; disegnaLista(); });
  document.getElementById('altri').onclick = scegliAltri;
  const cerca = document.getElementById('cerca');
  cerca.oninput = () => {
    LS.testo = cerca.value; LS.mostrate = BLOCCO;
    document.getElementById('svuota').hidden = !LS.testo;
    disegnaElenco();
  };
  document.getElementById('svuota').onclick = () => { LS.testo = ''; disegnaLista(); };
  disegnaElenco();
  if (rotta) rlCollega();
}

// ── DA COMPLETARE (nota Fondamenta 016, Ignazio 31/10: «se ci sono dubbi, creiamo uno spazio in cui, uno per uno, vedo i dubbi») ──
// Il sesso si è scritto in automatico dal nome di battesimo e la città dal vecchio file; restano le schede senza: una domanda per volta, un tocco.
// Niente campi nuovi: si mostrano le schede con il campo vuoto. «Salta» vale finché non si riapre l'app (`ST.completa.saltati`).
// La Lista non ha il sesso: si leggono solo gli id di chi non l'ha (una lettura piccola, una volta per persona guardata).
async function caricaCompleta(rifai) {   // `rifai`: come in caricaCatalogo; i «Salta» restano
  const suo = ST.completa && ST.completa.di === visto().id ? ST.completa : null;
  if (suo && !rifai) return;
  if (!suo) ST.completa = null;
  if (vediTutti() || ST.offline) return;
  const { data, error } = await dbq('schede senza sesso', supa.from('contatti').select('id').eq('user_id', visto().id).is('sesso', null).is('eliminato_il', null));
  if (error || (suo && document.getElementById('dc-salta'))) return;   // senza la riga la Lista va lo stesso
  ST.completa = { di: visto().id, senzaSesso: new Set(data.map(r => r.id)), saltati: suo ? suo.saltati : new Set() };
}
const codaCompleta = () => (ST.completa ? MB21Lista.daCompletare(LS.righe, { utenteId: ST.completa.di, ...ST.completa }) : []);
function completaRigaHtml() {
  const coda = codaCompleta();
  if (!coda.length) return '';
  const sesso = coda.filter(x => x.campo === 'sesso').length, citta = coda.length - sesso;
  const sotto = [sesso ? `Sesso: ${sesso.toLocaleString('it-IT')}` : '', citta ? `Città: ${citta.toLocaleString('it-IT')}` : ''].filter(Boolean).join(' · ');
  return `<div class="ls-catalogo">${rigaApribile('lista-completa', 'catalogare', 'persona', 'Da completare', sotto, false, coda.length)}</div>`;
}
function disegnaDaCompletare() {
  const coda = codaCompleta(), d = coda[0];
  const r = d && LS.righe.find(x => x.id === d.id);
  const indietro = `${rigaSuHtml('<button class="indietro" id="indietro">‹ Lista Nomi</button>')}<h1>Da completare</h1>`;   // nota 162: le frecce in alto
  if (!r) {
    app.innerHTML = `${indietro}<div class="vuoto">Per ora è tutto completo. ${ic('complimenti')}</div>${versione()}`;
    document.getElementById('indietro').onclick = () => { window.scrollTo(0, 0); disegnaLista(); };
    return;
  }
  const chi = [r.professione, r.citta, nomeCatQui(r, '')].filter(Boolean).join(' · ');
  const scelte = d.campo === 'sesso'
    ? `<div class="bottoni">${MB21Lista.SESSI.map(([v, t]) => `<button data-valore="${v}">${esc(t)}</button>`).join('')}</div>`
    : `<div class="bottoni">${MB21Lista.cittaFrequenti(LS.righe, r.user_id).map(c => `<button data-valore="${esc(c)}">${esc(c)}</button>`).join('')}</div>
       <div class="campo" style="margin-top:12px"><label>Altra città</label><input id="dc-citta" type="text" autocomplete="off" placeholder="Es. Catania"></div>
       <button class="primario" id="dc-salva" disabled>Salva la città</button>`;
  app.innerHTML = `${indietro}<div class="sotto" style="margin-bottom:8px">Ne ${coda.length === 1 ? 'resta 1' : `restano ${coda.length.toLocaleString('it-IT')}`}</div>
    <div class="card" style="padding:16px"><div class="nome" style="font-size:19px;font-weight:700">${esc(r.nome)}</div>${chi ? `<div class="luogo">${esc(chi)}</div>` : ''}
      <p style="margin:14px 0 0;font-weight:600">${d.campo === 'sesso' ? 'È un uomo o una donna?' : 'Di che città è?'}</p>${scelte}
      <div class="cat-comandi"><button class="link" id="dc-scheda">${ic('persona')} Apri contatto</button><button class="link" id="dc-salta">Salta</button></div>
    </div>${versione()}`;
  document.getElementById('indietro').onclick = () => { window.scrollTo(0, 0); disegnaLista(); };
  document.getElementById('dc-scheda').onclick = () => apriScheda(r.id);
  document.getElementById('dc-salta').onclick = () => { ST.completa.saltati.add(r.id + ':' + d.campo); disegnaDaCompletare(); };
  app.querySelectorAll('.bottoni button[data-valore]').forEach(b => b.onclick = () => salvaCompleta(r, d.campo, b.dataset.valore));
  const campo = document.getElementById('dc-citta'), salva = document.getElementById('dc-salva');
  if (campo) {
    campo.oninput = () => { salva.disabled = !campo.value.trim(); };
    salva.onclick = () => salvaCompleta(r, 'citta', campo.value.trim());
  }
}
// L'elenco dei comuni (dati/comuni.json, ~150 kB) si legge solo la prima volta che si salva una città; senza rete la città resta come è scritta
let comuniLetti = null, comuniPronti = null;   // nota 174: `comuniPronti` = l'elenco già arrivato (i suggerimenti della Località)
const leggiComuni = () => (comuniLetti = comuniLetti || fetch('dati/comuni.json').then(r => (r.ok ? r.json() : null)).catch(() => null)
  .then(c => { if (!c) comuniLetti = null; return c; }));
// Un tocco = un campo scritto (solo se è ancora vuoto), con «Annulla» nel messaggio, come in «Da catalogare»
async function salvaCompleta(r, campo, valore) {
  app.querySelectorAll('.card button').forEach(b => { b.disabled = true; });
  if (campo === 'citta') valore = MB21Lista.cittaConProvincia(valore, await leggiComuni());   // «Scicli» → «Scicli (RG)», come le altre schede
  const scrivi = v => dbq('completa ' + campo, supa.from('contatti').update({ [campo]: v, aggiornato_il: new Date().toISOString() }).eq('id', r.id));
  const { error } = await scrivi(valore);
  if (error) { mostraToast('Non salvato: controlla la connessione e riprova.'); return disegnaDaCompletare(); }
  if (campo === 'sesso') ST.completa.senzaSesso.delete(r.id); else await aggiornaRiga(r.id);
  disegnaDaCompletare();
  mostraToast(`${r.nome} · ${campo === 'sesso' ? MB21Lista.nomeScelta(MB21Lista.SESSI, valore) : valore}`, async () => {
    const { error: e } = await scrivi(null);
    if (e) return mostraToast('Annullamento non riuscito: riprova.');
    if (campo === 'sesso') ST.completa.senzaSesso.add(r.id); else await aggiornaRiga(r.id);
    disegnaDaCompletare();
    mostraToast('Annullato');
  }, () => salvaCompleta(r, campo, valore));
}

// I nomi che la Lista mostra adesso (filtro, ricerca, ordine): l'elenco e, dalla nota 158, la barretta «‹ Precedente · Successivo ›» della scheda
// Nota Pagine 261: «Tutti» ha anche gli archiviati, ma «Scarica nomi e numeri» parte come prima, senza (con la pillola «Archiviati» o con Cerca ci sono)
// `fascia`: il tempo scelto nel cielo dei nomi (pagina-lista-rotta.js); non vale mentre si cerca, perché i suoi tasti lì non si vedono
const nomiDellElenco = () => MB21Lista.filtraContatti(LS.righe, { filtro: LS.filtro, testo: LS.testo, utenteId: utentiLista(), admin: eAdmin(), oggi: MB21Coda.oggiRoma(), fascia: LS.testo.trim() ? null : LS.fascia, orbite: typeof rlOrbite === 'function' ? rlOrbite() : 'ultima', ordine: LS.ordine, codici: codiciQui(), senzaArchiviati: !!LS.esporta });
function disegnaElenco() {
  const trovati = nomiDellElenco();
  const elenco = document.getElementById('elenco');
  if (!elenco) return;
  // Lista Nomi L2 (Ignazio 23/10): niente più lettere A-Z (per un nome c'è Cerca); il file per l'altro programma, «Scarica nomi e numeri», solo per l'Admin
  // L7 (Ignazio 23/10): «Aggiorna i nomi» in alto, accanto al conto (prima in fondo all'elenco: con tanti nomi non ci si arrivava)
  const aggiorna = '<button class="link ls-aggiorna" id="ls-aggiorna">Aggiorna i nomi</button>';
  // con una fascia di tempo scelta (pagina-lista-rotta.js) si torna a tutti i nomi anche da qui, non solo ritoccando il suo tasto
  const tutti = LS.fascia && !LS.testo.trim() && !LS.esporta ? '<button class="link" id="rl-tutti">Vedi tutti</button>' : '';
  const ordina = `<div class="ls-ordina"><span>${trovati.length.toLocaleString('it-IT')} ${trovati.length === 1 ? 'nome' : 'nomi'} · ${tutti ? tutti + ' · ' : ''}${aggiorna}</span>
    <span>${LS.esporta || !eAdmin() ? '' : `<button id="esporta">${ic('file')} Scarica nomi e numeri</button> · `}<button id="ordina">Ordina: ${MB21Lista.ORDINI[LS.ordine]} ▾</button></span></div>`;
  elenco.innerHTML = trovati.length
    ? ordina + trovati.slice(0, LS.mostrate).map(cardNome).join('')
    : `<div class="vuoto">${LS.testo ? 'Nessun nome trovato.' : 'Nessun nome qui.'}${LS.testo.trim() && !soloGuardo() ? `<button class="link ls-aggiungi-cercato" id="aggiungi-cercato">${ic('piu')} Aggiungi «${esc(LS.testo.trim())}» alla Lista</button>` : ''}${tutti}${aggiorna}</div>`;
  if (tutti) document.getElementById('rl-tutti').onclick = () => rlScegliFascia(LS.fascia);
  // «Aggiorna i nomi»: rilegge tutta la Lista (e «Da catalogare», L5)
  document.getElementById('ls-aggiorna').onclick = () => { LS.righe = []; LS.letta = 0; ST.catalogo = null; ST.completa = null; apriLista(); };
  // Lista Nomi L1 (Ignazio 23/10): Cerca senza risultati → un tocco apre il modulo del nuovo contatto con il nome già scritto
  const aggiungiCercato = document.getElementById('aggiungi-cercato');
  if (aggiungiCercato) aggiungiCercato.onclick = () => apriModulo(null, { nome: LS.testo.trim() });
  elenco.querySelectorAll('.cn').forEach(c => {
    c.onclick = e => {
      if (LS.esporta) { if (!e.target.closest('.menu')) { spuntaEsporta(c.dataset.id); c.classList.toggle('spuntata', sceltoEsporta(c.dataset.id)); barraEsporta(trovati); } return; }
      if (!e.target.closest('a, .menu, .chiama')) apriScheda(c.dataset.id, { daLista: true });
    };
  });
  const esportaB = document.getElementById('esporta');
  if (esportaB) esportaB.onclick = () => { LS.esporta = { modo: 'tutti', eccezioni: new Set() }; disegnaElenco(); };
  barraEsporta(trovati);
  if (typeof rlLettere === 'function') rlLettere(trovati);   // la striscia delle lettere accanto all'elenco
  if (typeof rlCerca === 'function') rlCerca();   // «La rotta»: mentre si cerca o si scelgono i nomi da scaricare, il cielo lascia il posto all'elenco
  elenco.querySelectorAll('.cn .menu').forEach(b => b.onclick = () => menuCard(b.dataset.id));
  elenco.querySelectorAll('.cn button.chiama').forEach(b => b.onclick = () => diPerche('telefono'));   // L3: la cornetta spenta dice perché
  const ordinaB = document.getElementById('ordina');
  if (ordinaB) ordinaB.onclick = async () => {
    const v = await sceltaDa('Ordina i nomi', Object.keys(MB21Lista.ORDINI).map(k => ({ etichetta: (LS.ordine === k ? '✓ ' : '') + MB21Lista.ORDINI[k], k })));
    if (!v) return;
    LS.ordine = v.k; LS.ordinePrima = null;
    LS.mostrate = BLOCCO; window.scrollTo(0, 0); disegnaElenco();
  };
  // caricamento a blocchi: quando il fondo entra nello schermo, altre card
  const fondo = document.getElementById('fondo');
  if (LS.osservatore) LS.osservatore.disconnect();
  if (trovati.length > LS.mostrate) {
    LS.osservatore = new IntersectionObserver(voci => {
      if (voci.some(v => v.isIntersecting)) { LS.mostrate += BLOCCO; disegnaElenco(); }
    }, { rootMargin: '400px' });
    LS.osservatore.observe(fondo);
  }
}

// ── Esporta (MB Project → Lista Nomi, Ignazio 25/09): un file Excel nel modello dell'altro programma con i nomi che si vedono
// (pillola, Cerca, ordine) MA scelti uno a uno: partono tutti spuntati, si toglie chi non serve; «Nessuno» per partire da zero.
// Lista Nomi L2 (Ignazio 23/10): si chiama «Scarica nomi e numeri» e lo vede solo l'Admin; nella barra una riga dice cosa fa il tocco;
// la cornetta della card è spenta (il tocco spunta, non chiama); dopo il download lo stesso foglio «Il file è pronto» di «Scarica la mia lista».
// LS.esporta = { modo: 'tutti' | 'nessuno', eccezioni: Set di id } → scelto = (modo tutti) diverso da (è un'eccezione)
const sceltoEsporta = id => !!LS.esporta && ((LS.esporta.modo === 'tutti') !== LS.esporta.eccezioni.has(id));
function spuntaEsporta(id) { const e = LS.esporta.eccezioni; if (e.has(id)) e.delete(id); else e.add(id); }

function barraEsporta(trovati) {
  let barra = document.getElementById('ls-esporta');
  if (!LS.esporta) { if (barra) barra.remove(); return; }
  const scelti = trovati.filter(r => sceltoEsporta(r.id));
  if (!barra) { barra = document.createElement('div'); barra.id = 'ls-esporta'; barra.className = 'ls-esporta'; document.getElementById('elenco').after(barra); }
  const n = scelti.length.toLocaleString('it-IT');
  barra.innerHTML = `<div class="ls-esporta-aiuto">${LS.esporta.modo === 'tutti' ? 'Tocca un nome per toglierlo' : 'Tocca un nome per sceglierlo'}${LS.filtro === 'lista' && !LS.testo.trim() ? ' · archiviati esclusi' : ''}${LS.fascia && !LS.testo.trim() ? ` · solo «${rlNomeFascia(LS.fascia)}»` : ''}</div><div class="ls-esporta-riga"><button class="link" id="esp-tutti">Tutti</button><button class="link" id="esp-nessuno">Nessuno</button><button class="link" id="esp-annulla">Annulla</button></div>
    <button class="primario" id="esp-scarica" ${scelti.length ? '' : 'disabled'}>${scelti.length ? `Scarica ${n} ${scelti.length === 1 ? 'nome' : 'nomi'}` : 'Scegli almeno un nome'}</button>`;
  barra.querySelector('#esp-tutti').onclick = () => { LS.esporta = { modo: 'tutti', eccezioni: new Set() }; disegnaElenco(); };
  barra.querySelector('#esp-nessuno').onclick = () => { LS.esporta = { modo: 'nessuno', eccezioni: new Set() }; disegnaElenco(); };
  barra.querySelector('#esp-annulla').onclick = () => { LS.esporta = null; disegnaElenco(); };
  barra.querySelector('#esp-scarica').onclick = () => scaricaEsporta(scelti);
}

// Il file si prepara sul telefono e si scarica con la funzione di «Scarica la mia lista» (scarica-lista.js), poi il foglio «Il file è pronto»
function scaricaEsporta(scelti) {
  const etichetta = [MB21Lista.FILTRI[LS.filtro].etichetta, LS.testo.trim() || (LS.fascia && typeof rlNomeFascia === 'function' ? rlNomeFascia(LS.fascia) : '')].filter(Boolean).join(' ');
  const nome = MB21Esporta.nomeFile(etichetta, MB21Coda.oggiRoma());
  scaricaFile(MB21Esporta.xlsxBytes(MB21Esporta.righeEsporta(scelti)), nome);
  foglioFilePronto(nome, `${scelti.length.toLocaleString('it-IT')} ${scelti.length === 1 ? 'nome' : 'nomi'}.`);
  LS.esporta = null; disegnaElenco();
}

// BBS · WES · CEP accanto al nome nella testata della scheda (Ignazio 18/09: al Cliente in alto servono i Brand, non i Segni Vitali):
// per i Partner sempre (grigie se spente), per gli altri solo se almeno una è accesa.
const segniInAlto = (categoria, t) => categoria === 'Partner' || !!(t && (t.bbs || t.wes || t.cep));

// Targhette sulla card: 📱 se ha l'app; BBS · WES · CEP solo quelle accese, per tutte le categorie (nota Pagine 070, Ignazio 24/10: le grigie
// sulle card spariscono; cambia la regola del 18/09 «una sola regola per card e testata». In testata e in Mappa restano tutte e tre, e per l'Admin si toccano)
function targheCard(r) {
  const t = LS.targhe && LS.targhe[r.id];
  const segni = targheHtml(t, null, { accese: true }), acc = targaAccountHtml(r.categoria, r.account_cliente_dal);
  return r.app || segni || acc ? `<span class="sv-targhe">${targaAppHtml(r.app)}${acc}${segni}</span>` : '';
}
// Nota Pagine 080, punto 2 (Ignazio 24/10, «C»): la targhetta «Account» di un Cliente con account, uguale sulla card della Lista (scheda chiusa, dal dato
// della Lista) e nella testata della scheda aperta (dal dato letto con accountDi, se c'è; se no da quello della Lista)
const targaAccountHtml = (categoria, dal) => (categoria === 'Cliente' && dal ? '<span class="sv-targa account">Account</span>' : '');
const accountDellaScheda = c => (LS.account && LS.account.id === c.id ? LS.account.dal : c.account_cliente_dal);

// «Coppia con …» sulla card: nome della scheda collegata (se visibile) o scritto a mano
function coppiaCard(r) {
  const cp = LS.coppie && LS.coppie[r.id];
  if (!cp) return '';
  const altra = cp.compagno_id && LS.righe.find(x => x.id === cp.compagno_id);
  const nome = altra ? altra.nome : cp.compagno_nome;
  return nome ? `<div class="prof">Coppia con ${esc(nome)}</div>` : '';
}

// Nota Pagine 036 (Ignazio 07/10): con «Tutti» accanto al nome, tra parentesi quadre, di chi è il nome («Mario Rossi [Carolina]»)
function diChiCard(r) {
  if (!vediTutti()) return '';
  const p = PS.persone.find(x => x.id === r.user_id);
  const chi = p ? String(p.nome || nomeDi(p)).trim() : '';
  return chi ? ` <span class="cn-dichi">[${esc(chi)}]</span>` : '';
}

// Card che parla (cantiere 30, lavoro 4; disegno approvato da Ignazio il 18/09): nome · frase («Fermo da 10 mesi · telefonata»,
// 📅 se è in programma) · professione · cornetta per chiamare. Gli altri bottoni stanno nei tre puntini (`menuCard`).
// Lista Nomi L1 (Ignazio 23/10): sulla card solo la professione; l'area si vede aprendo la scheda.
function cardNome(r) {
  const frase = typeof rlFrase === 'function' ? rlFrase(r) : MB21Lista.fraseCard(r, MB21Coda.oggiRoma());   // con le orbite per prossima azione dice quella
  const sotto = r.professione || '';
  const tel = LS.esporta ? null : numeroDaChiamare(r.telefono);   // stessa regola dei 4 tasti (L3); in Esporta spenta (L2)
  // La prima riga è tutta del nome (Ignazio 19/09: con «nuovo» e le targhette accanto «si vede solo il nome e non si capisce»):
  // «nuovo» e le targhette hanno una riga loro, sotto la professione (scelta «B» tra due prove, tools/design/confronto_card.html):
  // nome, frase e professione si leggono per intero; la card di chi ha le targhette è un po' più alta.
  // «archiviato» (nota 012): la card si riconosce anche quando esce in una ricerca dalla Lista; dal menu «…» c'è «Ripristina»
  // nota 197: il partner inattivo (nota 196) ha il colore del Partner e la pillola «⏸ Inattivo», come nella sua scheda
  const inattivo = typeof inattivoQui === 'function' && inattivoQui(r);
  const segni = (r.categoria === 'Archiviato' ? '<span class="badge arch">archiviato</span>' : '') + (inattivo ? '<span class="pill-inattivo">⏸ Inattivo</span>' : '') + nuovoBadge(r) + targheCard(r);
  return `
    <div class="cn ${classeCat(inattivo ? 'Partner' : r.categoria)} ${LS.esporta && sceltoEsporta(r.id) ? 'spuntata' : ''}" data-id="${esc(r.id)}">
      ${LS.esporta ? `<span class="cn-spunta" aria-hidden="true">${ic('fatto')}</span>` : `<span class="cn-pastiglia">${esc(iniziali(r.nome))}</span>`}
      <div class="dentro">
        <div class="nome">${esc(r.nome)}${diChiCard(r)}</div>
        <div class="frase">${frase.futuro ? ic('agenda') + ' ' : ''}${esc(frase.testo)}</div>
        ${sotto ? `<div class="prof">${esc(sotto)}</div>` : ''}
        ${segni ? `<div class="cn-segni">${segni}</div>` : ''}
        ${coppiaCard(r)}
      </div>
      ${tel || LS.esporta ? `<a class="chiama ${tel ? '' : 'spento'}" href="tel:${esc(tel || '')}" aria-label="Chiama">${ic('contatto')}</a>`
        : `<button class="chiama spento" aria-label="Chiama: perché è spenta">${ic('contatto')}</button>`}
      <button class="menu" data-id="${esc(r.id)}" aria-label="Menu">${ic('puntini')}</button>
    </div>`;
}

// Foglio con un elenco di voci; restituisce la voce scelta (o null)
// `sopra`: un pezzo di pagina da mostrare sopra le voci (es. i bottoni per contattare); toccare un suo link chiude il foglio
// Con tante voci il foglio scorre (`alto`, 25/09: i titoli di un progetto in «Sposta sotto un altro titolo» di MB Plan)
// voci: { etichetta, icona?, tono?, pericolo? } e, per gli elenchi ad albero (Partner Select, «Gli ultimi
// 12 mesi»), `rientro` (livelli sotto la radice: sposta la voce a destra con ↳) e `nota` (una riga piccola sotto il nome)
// Scheda contatto S7 (Ignazio 22/10): le scelte compaiono AL CENTRO della pagina, in tutti i punti (una funzione sola: «+ Nuova azione», menu della
// card, «Non ora», rubrica…); se sono tante scorrono dentro il foglio. Dalla nota 088 al centro ci sono tutti i fogli, con la regola di .velo.
function sceltaDa(titolo, voci, sopra) {
  return new Promise(risolvi => {
    const velo = document.createElement('div');
    velo.className = 'velo';
    velo.innerHTML = `<div class="foglio alto"><h3>${esc(titolo)}</h3>${sopra || ''}<div class="altri-voci">
      ${voci.map((v, i) => `<button data-i="${i}" class="${v.pericolo ? 'pericolo' : ''} ${v.tono ? 'tono-' + v.tono : ''} ${v.rientro ? 'rientrata' : ''}" ${v.rientro ? `style="--rientro:${Math.min(v.rientro, 5)}"` : ''}>${v.icona ? ic(v.icona) : ''}${v.rientro ? '<i class="ramo">↳</i>' : ''}${v.nota && v.tono ? `<span class="voce-nota">${esc(v.etichetta)}<small class="nota-ramo">${esc(v.nota)}</small></span>` : esc(v.etichetta) + (v.nota ? `<small class="nota-ramo">${esc(v.nota)}</small>` : '')}</button>`).join('')}
      </div><button class="link" id="scelta-no">Annulla</button></div>`;
    document.body.appendChild(velo);
    const chiudi = v => { velo.remove(); risolvi(v); };
    velo.onclick = e => { if (e.target === velo) chiudi(null); };
    velo.querySelector('#scelta-no').onclick = () => chiudi(null);
    velo.querySelectorAll('.foglio > .contatta a').forEach(a => a.addEventListener('click', () => chiudi(null)));
    velo.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => chiudi(voci[Number(b.dataset.i)]));
  });
}

async function scegliAltri() {
  const conti = MB21Lista.contaFiltri(LS.righe, { utenteId: utentiLista(), admin: eAdmin(), codici: codiciQui() });
  // Lista Nomi L1 (Ignazio 23/10): sotto «Non collegato» la riga piccola che spiega, come nel modulo.
  // L5: via «Senza categoria»: per i nomi senza categoria la strada è una sola, «Da catalogare» in cima alla Lista
  const v = await sceltaDa('Altri', ['ex', 'unlinked', 'archiviati'].map(k => ({ etichetta: `${MB21Lista.FILTRI[k].etichetta} · ${conti[k].toLocaleString('it-IT')}`, k,
    nota: k === 'unlinked' ? MB21Lista.SPIEGA_CATEGORIA.Unlinked.toLowerCase() : null })));
  if (!v) return;
  LS.filtro = v.k; LS.mostrate = BLOCCO; disegnaLista();
}

// Tre puntini della card: in alto i 4 bottoni per contattare (Ignazio 18/09: sulla card resta solo la cornetta), sotto le azioni
async function menuCard(id) {
  const r = LS.righe.find(x => x.id === id);
  if (!r) return;
  // in Esporta il tocco sulla card spunta e non apre: la scheda si apre da qui (Ignazio 27/09), e al ritorno si ritrova tutto com'era
  const apri = LS.esporta ? [{ etichetta: 'Apri la scheda', icona: 'persona', tono: 'blu', fai: () => apriScheda(r.id, { daLista: true }) }] : [];
  // Lista Nomi L3 (Ignazio 23/10): con «Tutti» una riga fissa nel foglio al posto dell'avviso a ogni apertura (va via con il Partner Select)
  const guardo = soloLettura();
  const voci = [...apri, ...(guardo ? [] : [{ etichetta: 'Modifica i dati', icona: 'modifica', tono: 'blu', fai: () => apriDatiDi(r) }, ...comandiContatto(r)])];
  const v = await sceltaDa(r.nome, voci, contattaHtml(r.telefono) + (guardo ? `<p class="scelta-nota">${esc(MB21Perche.perche('tutti'))}</p>` : ''));
  if (v) v.fai();
}

async function ricaricaERidisegna() {
  if (LS.contatto) await aggiornaRiga(LS.contatto.id);   // la scheda aperta: basta la sua riga
  if (!LS.righe.length) { try { LS.righe = await leggiLista(); } catch (e) { return mostraToast('Non riesco a ricaricare i nomi.'); } }
  segnaApp();
  if (LS.contatto) {
    LS.contatto = LS.righe.find(x => x.id === LS.contatto.id) || null;
    return LS.contatto ? disegnaScheda() : disegnaLista();
  }
  disegnaLista();
}

// «Archivia» ed «Elimina» sono due cose diverse e stanno tutte e due ovunque (cantiere 33, decisione 3): nei tre puntini
// della card; dentro la scheda «Elimina» è in fondo a Modifica (e «Archivia» è la categoria Archiviato del modulo). Archivia = messo da parte, domani si ripristina;
// Elimina = via dalla lista (archivio compreso), il lavoro fatto resta nei numeri. Lista Nomi L1 (Ignazio 23/10): sotto le due voci una riga piccola con la differenza.
function comandiContatto(r) {
  return [r.categoria === 'Archiviato' ? { etichetta: 'Ripristina', icona: 'aggiorna', tono: 'verde', fai: () => ripristina(r) }
    : { etichetta: 'Archivia', nota: 'lo metti da parte, si ripristina', icona: 'archiviato', tono: 'ambra', fai: () => archivia(r) },
    { etichetta: 'Elimina', nota: 'sparisce dalla lista', icona: 'elimina', tono: 'rosso', pericolo: true, fai: () => elimina(r) }];
}

async function archivia(r) {
  const { error } = await dbq('archivia', supa.rpc('archivia_contatto', { p_contatto: r.id }));
  if (error) return mostraToast('Non archiviato: riprova.');
  // dal 04/10 (nota 046) «Archivia» toglie dall'Agenda le azioni ancora da fare (con una copia): si dice, e «Annulla» rimette tutto com'era
  mostraToast(`${r.nome} spostato in Archiviati · le azioni da fare escono dall'Agenda`, () => ripristina(r), () => archivia(r));
  if (LS.contatto) LS.contatto = null;
  await aggiornaRiga(r.id);   // nota 068: la riga in memoria prende subito la categoria nuova
  ricaricaERidisegna();
}

async function ripristina(r) {
  const { error } = await dbq('ripristina', supa.rpc('ripristina_contatto', { p_contatto: r.id }));
  if (error) return mostraToast('Non ripristinato: riprova.');
  mostraToast(`${r.nome} ripristinato`);
  await aggiornaRiga(r.id);   // nota 068
  ricaricaERidisegna();
}

// Elimina (cantiere 33): la scheda non si cancella, prende il segno `eliminato_il` (`elimina_contatto`): sparisce da lista,
// archivio, ricerca e coda; se ne vanno solo appuntamenti e telefonate non ancora fatti; il lavoro fatto resta e conta.
// Biglietti dal mese in corso e CEP attivo restano nei Segni Vitali: li toglie solo l'Admin, con la spunta nella conferma.
// «Annulla» nell'avviso rimette tutto com'era (`annulla_elimina_contatto`); dopo, dall'app non si recupera più.
async function elimina(r, dopo) {   // `dopo` ridisegna chi l'ha chiamata (dalla Dashboard: «Da catalogare», 24/09)
  const mese = MB21Lista.meseEvento(MB21Coda.oggiRoma());
  const [big, cep] = await Promise.all([
    dbq('biglietti di chi si elimina', supa.from('biglietti').select('tipo, evento').eq('contatto_id', r.id).gte('evento', mese).order('evento')),
    dbq('CEP di chi si elimina', supa.from('cep').select('id').eq('contatto_id', r.id).is('uscito_il', null)),
  ]);
  if (big.error || cep.error) return mostraToast('Non riesco a controllare biglietti e CEP: riprova.');
  const segni = [...big.data.map(b => `biglietto ${b.tipo} ${MB21Lista.etichettaEvento(b.evento)}`), ...(cep.data.length ? ['CEP attivo'] : [])];
  const testo = 'Sparisce dalla lista e dall\'archivio. Il lavoro già fatto resta nei tuoi numeri.'
    + (segni.length ? ` Ha ${segni.join(' · ')}: ${segni.length > 1 ? 'restano' : 'resta'} nei Segni Vitali${cep.data.length ? ' (il CEP non scade da solo)' : ''}.` : '');
  const si = await chiediConferma(`Eliminare ${r.nome} dalla lista?`, testo, 'Elimina', true,
    segni.length && eAdmin() ? `Togli anche ${segni.join(' e ')}` : '');
  if (!si) return;
  // nota Pagine 221: il nome dove la Lista resta dopo (quello subito dopo, o quello prima se era l'ultimo), con lo stesso filtro, ricerca e ordine
  const v = dopo ? null : MB21Lista.viciniInLista(nomiDellElenco().map(x => x.id), r.id), vicino = v && (v.dopo || v.prima);
  const { error } = await dbq('elimina', supa.rpc('elimina_contatto', { p_contatto: r.id, p_togli_segni: !!si.spunta }));
  if (error) return mostraToast('Non eliminato: riprova.');
  LS.contatto = null;
  // nota Pagine 068 (feedback del 20/10, «non mi fa eliminare i doppioni»): il nome eliminato esce subito dai nomi in memoria; prima restava
  // a video finché la Lista non si rileggeva, e un secondo «Elimina» sullo stesso nome diceva «Non eliminato: riprova»
  await aggiornaRiga(r.id);
  await (dopo || ricaricaERidisegna)(true);   // `dopo(true)`: eliminato (L5: «Da catalogare» lo toglie dalla sua copia)
  if (!dopo) vaiAlNome(vicino);   // nota 221
  // nota Pagine 162: in «Da catalogare» è la freccia «indietro» (e «avanti» lo rielimina, con la sua conferma)
  segnaAzione(`${r.nome} eliminato`, async () => {
    const { error } = await dbq('annulla elimina', supa.rpc('annulla_elimina_contatto', { p_contatto: r.id }));
    if (error) { mostraToast('Non annullato: riprova.'); return false; }
    await aggiornaRiga(r.id);   // e con «Annulla» torna subito
    await (dopo || ricaricaERidisegna)(false);   // `dopo(false)`: di nuovo in lista
    if (!dopo) vaiAlNome(r.id);   // nota 221: e la Lista resta lì, sul nome che torna
  }, () => elimina(r, dopo));
}
// Nota Pagine 221 (Ignazio 29/11/2026: «quando si elimina un nome, la lista torna al primo nome della A e poi bisogna scorrere fino al nome interessato»): dopo
// «Elimina» (dalla scheda o dai tre puntini) e dopo la sua freccia ↶ la Lista si porta sul nome giusto, con lo stesso filtro, ricerca e ordine. Prima la Lista
// si ridisegnava dall'alto: dalla scheda la pagina era in cima (la scheda si apre dall'alto) e nessuno la riportava al punto di prima. Se il nome sta oltre le card
// già disegnate (a blocchi di BLOCCO) se ne disegnano abbastanza. Solo con l'elenco della Lista sullo schermo.
function vaiAlNome(id) {
  if (!id || LS.contatto || !document.getElementById('elenco')) return;
  const i = nomiDellElenco().findIndex(x => x.id === id);
  if (i < 0) return;
  if (i >= LS.mostrate) { LS.mostrate = Math.ceil((i + 1) / BLOCCO) * BLOCCO; disegnaElenco(); }
  const c = [...document.querySelectorAll('#elenco .cn[data-id]')].find(x => x.dataset.id === id);
  if (c) c.scrollIntoView({ block: 'center' });
}

// ── Scheda contatto ──
// `daLista`: aperta toccando un nome della Lista → la barretta per il nome prima e dopo (nota 158); `giro`: un passo della barretta (l'elenco e il punto
// della Lista da cui si è partiti restano quelli)
function apriScheda(id, { daLista = false, giro = false } = {}) {
  LS.contatto = LS.righe.find(x => x.id === id);
  if (!LS.contatto) return;
  LS.sezione = MB21Lista.sezioneIniziale(LS.contatto);
  if (LS.apriSezione) { if (sezioniPer(LS.contatto).some(([k]) => k === LS.apriSezione)) LS.sezione = LS.apriSezione; LS.apriSezione = null; }   // chiesta da un avviso o dalla Dashboard
  LS.dopoCategoria = null; LS.azioni = null; LS.azAperta = null; LS.note = null; LS.sv = null; LS.vendite = null; LS.avvio = null; LS.account = null; LS.accountLettura = null; LS.stessoOrdine = null; LS.promptDati = null; LS.risposte = null;
  if (!giro) {
    LS.scrollLista = ST.tab === 'lista' && !LS.ritorno ? window.scrollY : 0;   // per tornare al punto della Lista da cui si è aperta
    LS.giro = daLista ? nomiDellElenco().map(r => r.id) : null;   // nota 158: l'elenco di quel momento, nello stesso ordine
  }
  // nota 200: la scheda aperta dalla Lista (anche con la barretta) si ricorda, con il punto dell'elenco, per ritrovarla tornando in Lista
  if (ST.tab === 'lista' && !LS.ritorno) LS.ultimaScheda = { id, scroll: LS.scrollLista, giro: LS.giro, mostrate: LS.mostrate };
  window.scrollTo(0, 0);
  disegnaScheda();
}

function sezioniPer(c) {
  // Verifica Scheda contatto S4 (Ignazio 22/10): «Coach Yes» non è più una linguetta: le note stanno in un riquadro dentro «Azioni»
  const base = [['dati', 'Dati'], ['azioni', 'Azioni'],
    ...(MB21Lista.haVendite(c, LS.vendite) ? [['vendite', 'Vendite']] : []),
    // «Sharing» (cantiere 40): il percorso delle tracce è per candidati e partner (come in Glide), non per Ex e Archiviati
    ...(MB21Sharing.perChiDi(c) ? [['sharing', 'Sharing']] : []),
    // nota 098 (Ignazio 26/10: «i segni vitali che non servono a niente in un cliente»): un Cliente non ha la linguetta «Segni Vitali»
    ...(c.categoria === 'Cliente' ? [] : [['segni', 'Segni Vitali']])];
  // La linguetta «Onboarding» dei Partner non c'è più (cantiere 31, Ignazio 18/09: «recuperiamo spazio»): i passi si aprono dalla riga «🚀 Avvio» in testata
  return base;
}

// V4 (Verifica Vendite, Ignazio 22/10/2026, strada B): «Ha un account cliente: ordina da solo» al posto dell'attesa «Ordina da solo» (note 043 e
// Azioni 025): niente domanda «ha ordinato?» dopo 7 giorni né riquadro in Dashboard. Il dato è `contatti.account_cliente_dal` (da quando ordina dal suo
// account); si segna da «Modifica»; in testata la riga «Cliente con account · dal …» con «Togli» (Lista Nomi L1b, Ignazio 23/10: l'etichetta
// «Cliente con account» al posto di «Ha un account cliente: ordina da solo», ovunque; stesso dato). Una lettura per scheda, solo per i Clienti.
async function leggiAccountCliente(id) {
  const { data, error } = await dbq('account cliente', supa.from('contatti').select('account_cliente_dal').eq('id', id).maybeSingle());
  return error ? undefined : (data && data.account_cliente_dal) || null;   // undefined = non letto (senza rete, o prima della migrazione)
}
// Nota Pagine 078 (difetto corretto, 24/10): il dato «Cliente con account» di una scheda, con UNA lettura condivisa. La testata (mostraAccountCliente) e il
// modulo vendita aspettano la stessa: prima, da «Vendita! La registri adesso?», il modulo partiva subito dopo apriScheda e trovava LS.account vuoto.
// Se la testata non l'ha fatta partire (la riga non c'è), la fa il modulo. → la data (o null) · undefined se non si è potuta leggere.
function accountDi(c) {
  if (LS.account && LS.account.id === c.id) return Promise.resolve(LS.account.dal);
  if (LS.accountLettura && LS.accountLettura.id === c.id) return LS.accountLettura.promessa;
  const promessa = leggiAccountCliente(c.id).then(dal => {
    if (dal !== undefined && LS.contatto && LS.contatto.id === c.id) LS.account = { id: c.id, dal };
    if (LS.accountLettura && LS.accountLettura.promessa === promessa) LS.accountLettura = null;
    return dal;
  });
  LS.accountLettura = { id: c.id, promessa };
  return promessa;
}
async function mostraAccountCliente(c) {
  if (!document.getElementById('account-posto')) return;
  if (!LS.account || LS.account.id !== c.id) {
    const dal = await accountDi(c);
    if (dal === undefined || LS.contatto !== c) return;
    LS.account = { id: c.id, dal };
  }
  const qui = document.getElementById('account-posto');
  if (!qui) return;
  // Nota Pagine 079 (Ignazio 24/10): via «Togli» (accanto all'ordine confondeva: «Cliente con account» si cambia solo da Modifica, Sì/No). Sotto, la riga
  // «Ultimo ordine gg/mm · brand · lo risenti il gg/mm/aaaa» (l'ultima vendita già letta dalla scheda e `rientro_il`; ognuna solo se c'è) e il tasto
  // «+ Ha ordinato sul sito», che apre il modulo vendita di sempre già pronto con l'ultima vendita (haOrdinatoSulSito). account_cliente_dal non si sposta.
  const u = (LS.vendite || [])[0];
  const sotto = [u ? `Ultimo ordine ${MB21Lista.data(u.data).slice(0, 5)} · ${u.brand}` : '', c.rientro_il ? `lo risenti il ${MB21Lista.data(c.rientro_il)}` : ''].filter(Boolean).join(' · ');
  qui.innerHTML = LS.account.dal ? `<div class="ao-riga"><div class="ao-testo"><span class="ao-ic">${ic('vendite')}</span>
    <span><b>Cliente con account · dal ${esc(MB21Lista.data(LS.account.dal))}</b>${sotto ? `<small>${esc(sotto.charAt(0).toUpperCase() + sotto.slice(1))}</small>` : ''}</span></div>
    ${vediTutti() || ST.offline ? '' : `<div class="ao-tasti"><button type="button" id="account-ordinato">${ic('piu')} Ha ordinato sul sito</button></div>`}</div>` : '';
  const ordinato = document.getElementById('account-ordinato');
  if (ordinato) ordinato.onclick = () => haOrdinatoSulSito(c);
  if (LS.sv && LS.sv.id === c.id) mostraTarghe(LS.sv);   // 080: la targhetta «Account» della testata con il dato appena letto
}
// «+ Ha ordinato sul sito» (nota Pagine 079): il modulo vendita di sempre, già pronto con brand, prodotto e VP dell'ultima vendita (con accanto «come l'ordine
// del …»: si correggono) e la data di oggi (si sceglie); per il cliente con account è «Ordine pagato sul sito». Si apre sulla linguetta Vendite.
async function haOrdinatoSulSito(c) {
  if (soloGuardo()) return;
  const u = ((await venditeDellaScheda(c)) || [])[0];
  if (LS.contatto !== c) return;
  LS.sezione = 'vendite'; disegnaScheda();
  moduloVendita(null, u ? { brand: u.brand, prodotto: u.prodotto, vp: u.vp, vpDi: u.data } : {});
}
// Avvio del Partner (cantiere 31). «Avvio concluso» e la data di ingresso (file Amway → `squadra`) non sono nella vista della Lista:
// si leggono all'apertura della scheda di un Partner. LS.avvio = { id, concluso (giorno o null), ingresso (giorno o null) }
// Riga dell'avvio nella testata, sotto «Usa l'app» (Ignazio 18/09: si deve capire senza entrare in una sezione, e al posto della
// linguetta Onboarding): aperto → passi fatti e prossimo passo; concluso → «✅ Avvio concluso · fatti/14». Il tocco apre i 14 passi
// (sezione `onboarding`, senza linguetta); un secondo tocco li richiude e torna alla sezione con cui si apre la scheda.
function mostraAvvio(c) {
  const posto = document.getElementById('avvio-posto');
  if (!posto || !LS.avvio || LS.avvio.id !== c.id || c.categoria !== 'Partner') return;
  const { fatti, totale } = MB21Lista.contatoreOnboarding(c), prossimo = MB21Lista.prossimoPasso(c);
  const stato = LS.avvio.concluso ? [ic('fatto'), 'Avvio concluso'] : LS.avvio.pausa ? [ic('pausa'), 'Avvio in pausa'] : [ic('avvio'), 'Avvio'];
  posto.innerHTML = `<button class="app-riga" id="avvio-riga"><span class="ico">${stato[0]}</span>
    <div>${stato[1]} · ${fatti}/${totale}${LS.avvio.concluso || LS.avvio.pausa ? '' : `<small>${prossimo ? 'Prossimo passo: ' + esc(prossimo.nome) : 'Tutti i passi sono fatti'}</small>`}</div><span class="freccia">${LS.sezione === 'onboarding' ? '⌄' : '›'}</span></button>`;
  document.getElementById('avvio-riga').onclick = () => {
    LS.sezione = LS.sezione === 'onboarding' ? MB21Lista.sezioneIniziale(c) : 'onboarding';
    disegnaScheda();
  };
}
async function avvioDellaScheda(c) {
  if (LS.avvio && LS.avvio.id === c.id) return null;   // già letto
  const { data, error } = await dbq('avvio', supa.from('contatti').select('avvio_concluso_il, avvio_in_pausa_dal, codice_amway').eq('id', c.id).maybeSingle());
  if (error || !data) return null;
  const sq = await dbq('squadra', supa.from('squadra').select('partner_id, nome, data_ingresso'));
  const p = sq.error ? null : MB21Mappa.partnerDellaScheda({ nome: c.nome, codice_amway: data.codice_amway }, sq.data);
  // Quale scheda vale per «Partner da avviare» (lavoro 2): quella dello sponsor o del primo upline che ce l'ha (`avvio_del_ramo`).
  // Se non è questa (il partner ha la scheda in due liste) la sezione lo dice: i passi segnati qui lì non si vedono.
  let altra = null, sa = null, perche = null;
  if (p) {
    // cantiere 32: `avvio_del_team()` = { ramo: `avvio_del_ramo()` tale e quale, perche: le voci di «Perché iniziare» dei partner del ramo }
    const team = await dbq('avvio del Team', supa.rpc('avvio_del_team'));
    const riga = team.error || !team.data ? null : (team.data.ramo || []).find(r => r.partner_id === p.partner_id);
    if (riga && riga.contatto_id !== c.id) altra = { id: riga.contatto_id, lista: riga.lista, mia: riga.user_id === ST.utente.id || eAdmin() };
    sa = (riga && riga.sa) || null;   // lavoro 4: quello che l'app sa già di lui, per le proposte 💡
    perche = (riga && team.data.perche && team.data.perche[p.partner_id]) || null;   // quello che ha scelto nel benvenuto, sotto il primo passo
  }
  if (!LS.contatto || LS.contatto.id !== c.id) return null;
  return (LS.avvio = { id: c.id, concluso: data.avvio_concluso_il || null, pausa: data.avvio_in_pausa_dal || null, ingresso: (p && p.data_ingresso) || null, altra, sa, perche });
}

// Nota Pagine 228 (Ignazio 02/12/2026: «apriamo tutto anche a [la partner] … tutto va per tutte e due»): nella testata delle schede Partner, sotto
// «🚀 Avvio», la riga «Prompt». Il tocco apre l'elenco dei prompt (tabella `prompt_templates`, letta una volta sola); scelto un prompt si vede il testo
// già compilato con i dati del partner (MB21Lista.datiPrompt: Mappa Amway, volumi, azioni con lui), si può ritoccare e «Copia» lo mette negli appunti
// da incollare in Claude. Nessuna chiamata a servizi esterni. Se la tabella non c'è (o è vuota) la riga non compare.
// Nota Pagine 232: il PLAT corto delle tracce BSM [IF] e dei capitoli dei libri [IF] (tabella `n21_plat`), letto una volta per sessione;
// tabella assente, spenta o vuota → niente materiale, il prompt si copia come prima
async function leggiPlat() {
  if (LS.plat) return LS.plat;
  const { data, error } = await dbq('materiale N21', supa.from('n21_plat').select('id, tipo, oratore, titolo, capitolo, bsm, temi, plat, aggiornata_il').eq('attivo', true));
  if (error || !data) return [];   // non si tiene: la prossima volta si rilegge
  return (LS.plat = data);
}
// Nota Pagine 247 (Ignazio 07/12/2026, «A»): il PLAT intero di una riga (colonna `plat_intero`), letto solo quando la si sceglie in «Basati su una
// traccia» e tenuto sulla riga (una lettura per traccia per sessione). Colonna vuota, assente o lettura non riuscita → resta il PLAT corto.
async function leggiPlatIntero(r) {
  if (!r || r.plat_intero !== undefined) return r;
  const { data, error } = await supa.from('n21_plat').select('plat_intero').eq('id', r.id).maybeSingle();
  r.plat_intero = error || !data ? null : data.plat_intero || null;
  return r;
}
async function leggiPrompt() {
  if (LS.prompt) return LS.prompt;
  const { data, error } = await dbq('prompt', supa.from('prompt_templates').select('codice, titolo, categoria, testo, ordine').eq('attivo', true).order('ordine'));
  if (error || !data) return [];   // non si tiene: la prossima volta si rilegge
  return (LS.prompt = data.slice().sort((a, b) => (a.ordine || 0) - (b.ordine || 0)));
}
// Nota Pagine 229: anche nelle schede Prospect, con i prompt del suo momento (MB21Lista.statoPrompt: mai contattato → «Il primo contatto»;
// no, rimandato o «Non ora» → «Riprendere un no» e «Perché ha detto no»; in corso, dalla nota 230 → «Prepara la telefonata» e «Il primo contatto»).
// Le schede Partner come nella 228.
const statoPromptDi = c => MB21Lista.statoPrompt(c, MB21Coda.oggiRoma());
// Nota Pagine 238 (Ignazio 06/12/2026, «ok riga»): la riga «Prompt» (e «Incolla la risposta di Claude») è una sola, in tre posti: la scheda
// (#prompt-posto, con gli id di sempre), il foglio dell'impegno in Agenda (foglioEvento) e la pagina della persona aperta da Oggi
// (pagina-dashboard.js); negli ultimi due il posto è un elemento con data-prompt-posto="<id del contatto>" (mettiRigaPrompt).
function mostraPrompt(c) { rigaPromptIn(document.getElementById('prompt-posto'), c, true); }
function rigaPromptIn(posto, c, scheda) {
  const stato = c ? statoPromptDi(c) : null;
  if (!posto || !stato) return;
  leggiPrompt().then(tutte => {
    const qui = scheda ? document.getElementById('prompt-posto') : posto, voci = MB21Lista.vociPrompt(tutte, stato);
    if (!qui || !qui.isConnected || !voci.length || (scheda && (!LS.contatto || LS.contatto.id !== c.id))) return;
    const sotto = stato === 'mai' ? 'Come fare il primo contatto: da copiare in Claude, già con i suoi dati'
      : stato === 'no' ? 'Per riprendere il suo no: da copiare in Claude, già con i suoi dati'
        : stato === 'corso' ? 'Per la prossima chiamata: da copiare in Claude, già con i suoi dati'
        : stato === 'altri' ? 'Per riprendere la relazione: da copiare in Claude, già con i suoi dati'   // nota 249
        : `${voci.length} tracce da copiare in Claude, già con i suoi dati`;
    const cp = copiatoDi(c);   // nota 235: il prompt appena copiato → la riga per incollare la risposta di Claude
    const rc = !cp && clConChat(c) ? clRichiestaDi(c.id) : null;   // chi ha la chat del progetto: la risposta si importa, non si incolla
    const id = k => (scheda ? ` id="${k}"` : '');
    qui.innerHTML = `<button class="app-riga"${id('prompt-riga')} data-pr="apri"><span class="ico">${ic('lampo')}</span>
      <div>Prompt<small>${sotto}</small></div><span class="freccia">›</span></button>`
      + (cp ? `<button class="app-riga"${id('prompt-incolla')} data-pr="incolla"><span class="ico">↩︎</span>
      <div>Risposta di Claude<small>${esc(cp.titolo)} · copiato ${esc(quandoCopiato(cp.il))}</small></div><span class="freccia">›</span></button>` : '')
      + (rc ? `<button class="app-riga" data-pr="importa"><span class="ico">↩︎</span>
      <div>Importa da Claude<small>${rc.risposta_il ? 'La risposta è pronta' : 'La risposta non è ancora pronta'}</small></div><span class="freccia">›</span></button>` : '');
    if (rc) qui.querySelector('[data-pr="importa"]').onclick = () => foglioImporta();
    qui.querySelector('[data-pr="apri"]').onclick = () => foglioPrompt(c);
    if (cp) qui.querySelector('[data-pr="incolla"]').onclick = () => foglioIncolla(c, cp);
  }).catch(() => {});
}
// Dal foglio dell'impegno e dalla pagina della persona: la riga della Lista di quella persona, già in memoria o letta (una riga sola; tenuta un minuto,
// perché il foglio dell'impegno si ridisegna). `categoria` se si sa già: per gli Archiviati niente riga e niente lettura (dalla nota 249 le altre categorie
// hanno «Riprendere la relazione»).
let RIGA_PROMPT = null;
async function rigaPerPrompt(contattoId) {   // la riga della Lista, già in memoria o letta (null se non c'è)
  let c = LS.righe.find(x => x.id === contattoId);
  if (!c && RIGA_PROMPT && RIGA_PROMPT.c.id === contattoId && Date.now() - RIGA_PROMPT.il < 60000) c = RIGA_PROMPT.c;
  if (!c) {
    const { data, error } = await dbq('riga della lista', supa.from('contatti_lista').select(COLONNE_LISTA).eq('id', contattoId).maybeSingle());
    if (error || !data) return null;
    c = data; RIGA_PROMPT = { c, il: Date.now() };
  }
  return c;
}
async function mettiRigaPrompt(posto, contattoId, categoria) {
  if (!posto || !contattoId || categoria === 'Archiviato') return;
  const c = await rigaPerPrompt(contattoId);
  if (c) rigaPromptIn(posto, c, false);
}
// Nota Pagine 257 (Ignazio 11/12/2026, «A»): «Prompt» nel foglio della telefonata (foglioAzione, index.html) apre subito i prompt pronti per quella persona,
// gli stessi della riga Prompt della scheda (foglioPrompt). Senza prompt per il suo momento lo dice.
async function foglioPromptDi(contattoId) {
  const c = contattoId ? await rigaPerPrompt(contattoId) : null;
  if (!c) return mostraToast('Prompt non caricati: riprova.');
  const stato = statoPromptDi(c), voci = stato ? MB21Lista.vociPrompt(await leggiPrompt(), stato) : [];
  if (!voci.length) return mostraToast(c.categoria === 'Archiviato' ? 'Per un nome archiviato non ci sono prompt' : 'Per questa persona adesso non ci sono prompt');
  return foglioPrompt(c);
}
// dopo «Copia» e dopo «Salva nella scheda»: la riga si aggiorna dove si vede (compare o sparisce «Incolla la risposta di Claude»)
function aggiornaRighePrompt(c) {
  document.querySelectorAll('[data-rt-prepara]').forEach(b => { if (b.dataset.rtPrepara === c.id) b.querySelector('span').textContent = rtPreparaTesto(c.id); });   // Oggi
  mostraPrompt(c);
  document.querySelectorAll('[data-prompt-posto]').forEach(p => { if (p.dataset.promptPosto === c.id) rigaPromptIn(p, c, false); });
}
// Le righe «Prompt» che si vedono adesso (scheda, impegno, persona), dopo una lettura delle richieste a Claude
async function aggiornaTutteLeRighe() {
  if (LS.contatto && document.getElementById('sezione')) mostraPrompt(LS.contatto);
  for (const p of document.querySelectorAll('[data-prompt-posto]')) {
    const c = await rigaPerPrompt(p.dataset.promptPosto);
    if (c && p.isConnected) rigaPromptIn(p, c, false);
  }
}
// I dati del partner per i segnaposto: si leggono al primo tocco, una volta per scheda (LS.promptDati)
let PROMPT_AMWAY = null;   // nota 244: partner Amway, squadra e volumi dell'ultima scheda letta (livelloPromptDi)
// Se una lettura non riesce lancia l'errore (26/12/2026): meglio fermarsi che dare a Claude un prompt senza il momento delicato o senza la storia
const letteTutte = (...r) => { if (r.some(x => x && x.error)) throw new Error('dati non letti'); };
// `so` = «Quello che so» com'è letto; `rifai(so)` = gli stessi dati con quello cambiato, senza rileggere (si copia dentro il tocco)
const conRifai = (contatto, azioni, oggi, adesso, fa) => ({ ...fa(contatto), ultima: MB21Lista.ultimaVolta(azioni, oggi, adesso), noto: MB21Lista.giaNoto(contatto), so: contatto.quello_che_so || null, sesso: contatto.sesso || null, rifai: so => fa({ ...contatto, quello_che_so: so }) });
async function datiPromptDi(c) {
  if (LS.promptDati && LS.promptDati.id === c.id) { if (LS.promptDati.amway) PROMPT_AMWAY = LS.promptDati.amway; return LS.promptDati.dati; }
  const oggi = MB21Coda.oggiRoma(), adesso = new Date().toISOString();
  if (c.categoria !== 'Partner') {   // nota 229: la scheda, il tipo di lavoro (non è nella Lista) e le sue azioni; dalla nota 249 anche Clienti, Ex e le altre
    const [sch, az] = await Promise.all([
      dbq('lavoro del contatto', supa.from('contatti').select('lavoro, sesso, compleanno, quello_che_so').eq('id', c.id).maybeSingle()),   // nota 236: anche il sesso (non è nella Lista); nota 253: compleanno e «Quello che so»
      dbq('azioni del contatto', supa.from('azioni').select('tipo_azione, modalita, esito, inizio, completata, senza_ora, note, punti, riflessione').eq('contatto_id', c.id).order('inizio', { ascending: false }).limit(30)),
    ]);
    letteTutte(sch, az);
    const contatto = { ...c, ...(sch.data || {}), lavoro: sch.data ? sch.data.lavoro : null, sesso: sch.data ? sch.data.sesso : null }, azioni = az.error ? [] : az.data;
    // nota 249: con i pezzi di «Riprendere la relazione» (categoria, ultimo contatto, contatti recenti, note)
    const dati = conRifai(contatto, azioni, oggi, adesso, x => ({ ...MB21Lista.datiPromptProspect({ contatto: x, azioni, oggi, adesso }), ...MB21Lista.datiRelazione({ contatto: x, azioni, oggi, adesso }) }));
    if (LS.contatto && LS.contatto.id === c.id) LS.promptDati = { id: c.id, dati };
    return dati;
  }
  const [sch, sq, az] = await Promise.all([
    dbq('codice del partner', supa.from('contatti').select('codice_amway, sesso, note, lavoro, compleanno, quello_che_so').eq('id', c.id).maybeSingle()),   // nota 237: anche sesso e nota della scheda; nota 253: «Quello che so»
    dbq('squadra', supa.from('squadra').select('partner_id, sponsor_id, nome, data_ingresso')),
    dbq('azioni del partner', supa.from('azioni').select('tipo_azione, modalita, esito, inizio, completata, punti, riflessione, note').eq('contatto_id', c.id).order('inizio', { ascending: false }).limit(30)),
  ]);
  letteTutte(sch, sq, az);
  const squadra = sq.error ? [] : sq.data || [];
  const p = squadra.length ? MB21Mappa.partnerDellaScheda({ nome: c.nome, codice_amway: sch.data && sch.data.codice_amway }, squadra) : null;
  let volumi = [], traguardo = null;
  if (p) {
    const [vo, ut] = await Promise.all([
      dbq('volumi del partner', supa.from('volumi_mese').select('mese, vpp, vpg, bonus, clienti, ordini, al_livello_successivo').eq('partner_id', p.partner_id)),
      // il prossimo traguardo lo salva l'app di chi la usa; lo legge solo l'Admin (regole di `utenti`)
      eAdmin() ? dbq('traguardo del partner', supa.from('utenti').select('prossimo_traguardo').eq('partner_id', p.partner_id).limit(1)) : Promise.resolve({ data: [] }),
    ]);
    letteTutte(vo, ut);
    volumi = vo.error ? [] : vo.data || [];
    traguardo = !ut.error && ut.data && ut.data[0] ? ut.data[0].prossimo_traguardo : null;
  }
  const sponsor = p && p.sponsor_id ? squadra.find(x => x.partner_id === p.sponsor_id) : null;
  const mio = (visto() || {}).partner_id || (ST.utente && ST.utente.partner_id);
  const contatto = { ...c, sesso: sch.data ? sch.data.sesso : null, note: sch.data && sch.data.note != null ? sch.data.note : c.note,
    lavoro: sch.data ? sch.data.lavoro : null, compleanno: sch.data ? sch.data.compleanno : null, quello_che_so: sch.data ? sch.data.quello_che_so : null };   // nota 253
  const dati = conRifai(contatto, az.data, oggi, adesso, x => ({ ...MB21Lista.datiPrompt({ nome: c.nome, partner: p, sponsor: sponsor ? MB21Mappa.nomeLeggibile(sponsor.nome) : '', volumi,
    azioni: az.error ? [] : az.data, traguardo, generazione: p ? MB21Lista.generazioneDi(squadra, p.partner_id, mio) : null,
    oggi, adesso, contatto: x }), ...MB21Lista.datiRelazione({ contatto: x, azioni: az.error ? [] : az.data, oggi, adesso }) }));   // nota 249
  PROMPT_AMWAY = { id: c.id, p, squadra, volumi };   // nota 244: per «Verso il prossimo livello» (livelloPromptDi)
  if (LS.contatto && LS.contatto.id === c.id) LS.promptDati = { id: c.id, dati, amway: PROMPT_AMWAY };
  return dati;
}
// Nota Pagine 244 (Ignazio 06/12/2026, «A»): i pezzi del prompt «Verso il prossimo livello» (storico, livello, Segni Vitali, prime linee col nome).
// Si leggono solo quando si sceglie quel prompt: i volumi del ramo dall'inizio dell'anno di performance (settembre), i Piani Marketing del ramo e i segni
// del ramo (la stessa lettura della Mappa). Il conto è quello del Check (MB21Check.livelliDelPartner) sul partner_id della scheda: vale anche per chi non
// usa l'app. Senza file Amway per lui i pezzi restano vuoti e a Claude arrivano come «non noto».
async function livelloPromptDi(c, tutto) {   // `tutto`: anche qui una lettura non riuscita ferma («Esporta per Claude», dove il testo non si vede)
  const oggi = MB21Coda.oggiRoma(), mese = Number(oggi.slice(0, 4) + oggi.slice(5, 7));
  const a = PROMPT_AMWAY && PROMPT_AMWAY.id === c.id ? PROMPT_AMWAY : null;
  if (!a || !a.p) return MB21Lista.testiLivello({ volumi: [], lv: null, oggi });
  const anno = Math.floor(mese / 100), inizio = (mese % 100 >= 9 ? anno : anno - 1) * 100 + 9;
  const [vo, pm, g] = await Promise.all([
    dbq('volumi del ramo', supa.from('volumi_mese').select('partner_id, mese, vpp, vpg, bonus, al_livello_successivo, dimensioni_gruppo').gte('mese', inizio)),
    dbq('Piani Marketing del ramo', supa.rpc('pm_del_ramo', { da: inizio })),
    leggiSegniGrezzi().catch(e => { if (tutto) throw e; return null; }),
  ]);
  if (tutto) letteTutte(vo, pm);
  let segni = null;
  try { segni = g ? MB21Mappa.segniAl(g, a.p.partner_id, oggi, visto().id) : null; } catch (e) { segni = null; }
  const lv = vo.error ? null : MB21Check.livelliDelPartner({ pid: a.p.partner_id, mese, squadra: a.squadra, volumi: vo.data || [], segni, pm: pm.error ? null : pm.data || [] });
  return MB21Lista.testiLivello({ volumi: a.volumi, lv, oggi });
}
// Da Oggi (26/12/2026): il primo prompt del suo momento già aperto, senza elenco («‹ Altri prompt» resta); con un prompt già copiato, la risposta da incollare
async function preparaDi(contattoId) {
  const c = await rigaPerPrompt(contattoId);
  if (!c) return mostraToast('Prompt non caricati: riprova.');
  const cp = copiatoDi(c);
  if (cp) return foglioIncolla(c, cp);
  if (clConChat(c) && clRichiestaDi(c.id)) return foglioImporta();
  const stato = statoPromptDi(c), voci = stato ? MB21Lista.vociPrompt(await leggiPrompt(), stato) : [];
  if (!voci.length) return mostraToast('Per questa persona adesso non ci sono prompt');
  return foglioPrompt(c, c.categoria !== 'Partner');
}
// Uguali per «Prepara» e per «Esporta per Claude» (pagina-claude.js)
const datiPerVoce = (voce, dati) => (voce.codice === 'perche_no' ? { ...dati, note: String(dati.note || '').replace(/\n- Da scoprire,[^\n]*/, '') } : dati);   // qui si rilegge un incontro: niente domande da suggerire
// nota 232; nota 249: «Riprendere la relazione» fuori dai Partner come per i Prospect (niente Training avanzato)
const platPerVoce = (plat, voce, c) => MB21Lista.scegliPlat(plat, voce.codice, voce.categoria === 'Prospect' || (voce.categoria === 'Tutti' && c.categoria !== 'Partner'));
const PR_BOZZE = new Map();   // le caselle che non restano nella scheda si ritrovano per oggi, finché l'app è aperta
async function foglioPrompt(c, subito) {
  await clLeggi();   // si sa se ha la chat del progetto anche entrando dalla scheda, senza passare da Oggi
  const voci = MB21Lista.vociPrompt(await leggiPrompt(), statoPromptDi(c)), conChat = clConChat(c);
  if (conChat && (clRichiestaDi(c.id) || {}).risposta_il) { foglioImporta(); return mostraToast(CL_PRONTA); }   // un prompt nuovo non la sostituirebbe
  // con un prompt solo (nota 229, «Il primo contatto») si apre subito, senza elenco
  const scelta = voci.length === 1 || (subito && voci.length) ? { voce: voci[0] } : await sceltaDa('Quale prompt?', voci.map(v => ({ etichetta: v.titolo, voce: v })));
  if (!scelta) return;
  let letti;
  try { await SCRIVO_SO; letti = await datiPromptDi(c); } catch (e) { return mostraToast('Dati non letti: riprova.'); }
  const livello = scelta.voce.codice === 'verso_livello' ? await livelloPromptDi(c) : {};   // nota 244
  // nota 239: ogni [DA COMPILARE] scritto nel prompt è un campo con le sue scelte a tendina (prompt_voci); i prompt senza campi restano come prima
  const { marcato, campi } = MB21Lista.campiPrompt(scelta.voce.testo);
  // le caselle già scritte tornano al loro posto; il resto di «Quello che so» va nelle note del prompt
  let so = letti.so;   // com'è nella scheda, con quello che si è salvato da qui
  const ricordate = MB21Lista.caselleRicordate(campi, so, letti.sesso);
  const datiCon = x => ({ ...datiPerVoce(scelta.voce, letti.rifai(MB21Lista.caselleRicordate(campi, x, letti.sesso).so)), ...livello });
  const dati = datiCon(so), testo = MB21Lista.riempiPrompt(MB21Lista.compilaPrompt(marcato, dati), ricordate.valori);
  const plat = platPerVoce(await leggiPlat(), scelta.voce, c);
  const ultima = RISPOSTE_CLAUDE ? (await leggiRisposte(c))[0] || null : null;   // nota 235: letta prima, così «Copia» resta un tocco solo
  const pv = campi.length ? await vociPromptDi(scelta.voce.codice, c) : null;
  // Ignazio 27/12/2026: niente da compilare. A chi non si sente da tanto una domanda facoltativa, che è la casella «L'ultima cosa che so…»; le altre caselle
  // sono chiuse sotto «Vuoi aggiungere altro?». Per i Partner resta tutto com'era
  const scrive = !soloLettura() && !ST.offline, corto = c.categoria !== 'Partner', chiede = corto && scrive && letti.ultima.vecchio;
  const nNovita = campi.findIndex(f => MB21Lista.eNovita(f.campo)), sola = chiede ? MB21Lista.caselleRicordate([{ n: 0, campo: MB21Lista.CASELLA_NOVITA }], so, letti.sesso) : null;
  const aScelte = !!pv || corto, altre = pv ? campi.length - (chiede && nNovita >= 0 ? 1 : 0) : 0;
  // nota 236: le parti da scrivere lasciate vuote arrivano a Claude come «non noto»; quelle da incollare (follow_up) restano come prima
  const vuoti = testo.split(MB21Lista.DA_COMPILARE).length - 1, daIncollare = (testo.match(/\[DA INCOLLARE[^\]]*\]/g) || []).length;
  const aiuto = corto ? '' : pv ? ' Scegli quello che sai, anche più d\'una voce: quello che lasci vuoto arriva a Claude come «non noto».'
    : aScelte ? '' : (vuoti ? ` ${vuoti === 1 ? 'Una parte da scrivere' : vuoti + ' parti da scrivere'} (tra parentesi quadre): se ${vuoti === 1 ? 'la lasci' : 'le lasci'}, a Claude arriva «non noto».` : '')
    + (daIncollare ? ` ${daIncollare === 1 ? 'Una parte da incollare' : daIncollare + ' parti da incollare'} (tra parentesi quadre): qui${conChat ? '' : ' o dopo, in Claude'}.` : '');
  // nota 246: la riga 📚 dice cosa entra con «Copia»: la traccia scelta, se c'è, se no il materiale automatico di sempre
  let traccia = null;
  const rigaPlat = () => (traccia ? `📚 Con la copia imposto tutto su: ${esc(MB21Lista.nomeTraccia(traccia))}`
    : `📚 Con la copia aggiungo il materiale N21: ${plat.map(r => esc(r.oratore + ' «' + (r.tipo === 'libro' && r.capitolo ? r.titolo + ', ' + r.capitolo : r.titolo) + '»')).join(' · ')}`);
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto"><h3>${ic('lampo')} ${esc(scelta.voce.titolo)}</h3>
    <p class="pr-aiuto">Con i dati di ${esc(c.nome)}.${aiuto}</p>
    ${aScelte ? `<div id="pr-scelte">${corto ? `${chiede ? `<label class="pr-chiede">Sai qualcosa di nuovo su ${esc(c.nome)}?${novitaHtml(c.nome, sola.valori[0] || '')}</label>` : ''}${giaHtml(letti.ultima, letti.noto)}<details class="pr-altro"${altre ? '' : ' hidden'}><summary>Vuoi aggiungere altro? Facoltativo</summary><div id="pr-campi"></div></details>` : '<div id="pr-campi"></div>'}</div><button class="link pr-intero" id="pr-intero">Vedi il testo intero ›</button>` : ''}
    <textarea class="pr-testo" id="pr-testo" rows="14"${aScelte ? ' hidden' : ''}>${esc(testo)}</textarea>
    <div id="pr-traccia"></div>
    <p class="pr-plat" id="pr-plat"${plat.length ? '' : ' hidden'}>${rigaPlat()}</p>
    <button class="primario" id="pr-claude">${ic('copia')} ${conChat ? 'Copia per Claude' : 'Copia e apri Claude'}</button>${conChat ? '' : '<button class="link pr-solo" id="pr-copia">Copia soltanto</button>'}<div class="pr-sotto">${voci.length > 1 ? '<button class="link" id="pr-altri">‹ Altri prompt</button>' : '<span></span>'}<button class="link" id="pr-chiudi">Chiudi</button></div></div>`;
  document.body.appendChild(velo);
  let sc = null;
  const valori = () => { const v = sc ? [...sc.valori()] : []; if (chiede && nNovita >= 0) v[nNovita] = righe[0].el.value.trim(); return v; };
  // quello che è cambiato rispetto alla scheda: la domanda facoltativa e le caselle che restano
  const righe = chiede ? [{ el: velo.querySelector('[data-pr-novita]'), voce: { domanda: sola.nomi[0] }, salvato: (sola.valori[0] || '').trim() }] : [];
  const caselle = campi.filter((f, i) => scrive && MB21Lista.casellaResta(f.campo) && !(chiede && i === nNovita)).map(f => ({ n: f.n, voce: { domanda: ricordate.nomi[f.n] }, salvato: (ricordate.valori[f.n] || '').trim() }));
  const cambi = () => [...righe.map(x => ({ x, v: x.el.value.trim() })), ...(sc ? caselle.map(x => ({ x, v: (valori()[x.n] || '').trim().slice(0, MB21Lista.maxRisposta(x.voce.domanda)) })) : [])]
    .filter(y => y.v !== y.x.salvato).map(y => ({ ...y, cambio: { risposta: { d: y.x.voce.domanda, r: y.v } } }));
  let salvo = Promise.resolve(true), fatti = 0;
  const salva = parla => (salvo = salvo.then(async () => {   // una alla volta; quello che non riesce si riprova al giro dopo
    let ok = true;
    for (const y of cambi()) {
      if (!await scriviQuelloCheSo(c.id, y.cambio)) { ok = false; break; }
      y.x.salvato = y.v; so = MB21Lista.cambiaQuelloCheSo(so, y.cambio); fatti++;
    }
    if (!ok) mostraToast('Non salvato: controlla la connessione e riprova.');
    else if (fatti && parla) mostraToast('Salvato nella scheda');
    return ok;
  }));
  const bozza = f => [ST.oggi, c.id, scelta.voce.codice, f.campo].join('|');
  const nascosta = () => { if (document.visibilityState === 'hidden') salva(); };
  document.addEventListener('visibilitychange', nascosta);
  const chiudi = () => {
    document.removeEventListener('visibilitychange', nascosta);
    if (sc) valori().forEach((v, n) => { if (!MB21Lista.casellaResta(campi[n].campo)) PR_BOZZE.set(bozza(campi[n]), v); });
    salva(true);   // l'avviso solo alla fine: prima coprirebbe «Copia»
    velo.remove();
  };
  velo.onclick = e => { if (e.target === velo) chiudi(); };
  velo.querySelector('#pr-chiudi').onclick = chiudi;
  if (aScelte) velo.querySelector('#pr-scelte').addEventListener('focusout', e => { if (e.target.tagName === 'INPUT' && velo.isConnected) salva(); });
  righe.forEach(x => { x.el.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); x.el.blur(); } }; });
  if (voci.length > 1) velo.querySelector('#pr-altri').onclick = () => { chiudi(); foglioPrompt(c); };
  const t = velo.querySelector('#pr-testo');
  const tutte = await leggiPlat();
  sceltaTraccia(velo.querySelector('#pr-traccia'), tutte, plat, r => {
    traccia = r;
    leggiPlatIntero(r);   // nota 247: il PLAT intero arriva mentre si guarda il foglio, pronto per «Copia»
    const riga = velo.querySelector('#pr-plat');
    riga.innerHTML = rigaPlat(); riga.hidden = !traccia && !plat.length;
  });
  const gia = campi.map(f => (MB21Lista.casellaResta(f.campo) ? ricordate.valori[f.n] : PR_BOZZE.get(bozza(f))) || '');
  sc = pv ? campiAScelta(velo.querySelector('#pr-campi'), scelta.voce, campi, dati, pv, c, gia, chiede ? nNovita : -1) : null;
  // il testo con quello che è scritto adesso, anche se non è ancora salvato
  const testoOra = () => MB21Lista.riempiPrompt(MB21Lista.compilaPrompt(marcato, datiCon(cambi().reduce((x, y) => MB21Lista.cambiaQuelloCheSo(x, y.cambio), so))), sc ? valori() : {});
  if (aScelte) velo.querySelector('#pr-intero').onclick = () => {
    // il testo intero, con le scelte dentro: si può ritoccare a mano, e allora «Copia» copia questo; «‹ Torna alle scelte» lo rifà dalle scelte
    const aperto = !t.hidden;
    if (!aperto) t.value = testoOra();
    t.hidden = aperto; velo.querySelector('#pr-scelte').hidden = !aperto;
    velo.querySelector('#pr-intero').textContent = aperto ? 'Vedi il testo intero ›' : '‹ Torna alle scelte';
  };
  // il testo da copiare, con le scelte delle tendine (nota 239), «non noto» (236), l'ultima risposta e la richiesta di «In breve» (235), la traccia (246)
  const pronto = () => {
    if (aScelte && t.hidden) t.value = testoOra();
    const scritto = MB21Lista.nonNoto(t.value);
    const daCopiare = RISPOSTE_CLAUDE ? MB21Lista.testoDaCopiare(scritto, plat, ultima, traccia) : MB21Lista.conPlat(scritto, plat, traccia);
    return daCopiare;
  };
  const copiato = () => {
    if (RISPOSTE_CLAUDE) ricordaCopiato(c, traccia ? { ...scelta.voce, titolo: `${scelta.voce.titolo} · con «${traccia.tipo === 'libro' && traccia.capitolo ? traccia.capitolo : traccia.titolo}»` } : scelta.voce);
    if (RISPOSTE_CLAUDE) aggiornaRighePrompt(c);   // nota 238: anche nel foglio dell'impegno e nella pagina della persona
  };
  // Ignazio 26/12/2026 («miglioro il copia e incolla»): un tocco copia e apre Claude; qui resta già aperto il foglio che aspetta la risposta.
  // La copia è immediata (copiaSubito) perché la pagina passa in secondo piano; se il telefono non lascia, Claude non si apre e si copia come prima.
  const aspetta = async () => { if (!await salva()) return; const cp = copiatoDi(c); chiudi(); if (cp && !soloLettura()) foglioIncolla(c, cp); };
  velo.querySelector('#pr-claude').onclick = async () => {
    if (traccia && traccia.plat_intero === undefined) { await leggiPlatIntero(traccia); return mostraToast('La traccia è pronta: tocca di nuovo.'); }
    const testo = pronto();
    // Con la chat del progetto (Ignazio 26/12/2026: «non mi deve aprire l'app sul web, l'app sarà già aperta»): si copia soltanto, la risposta si importa
    if (conChat) {
      if (/\[DA INCOLLARE/.test(testo)) {   // a Claude arriva da solo: dopo non si può più completare
        if (aScelte && t.hidden) velo.querySelector('#pr-intero').click();
        t.focus();
        return mostraToast('Prima si incolla il testo che manca, al posto di [DA INCOLLARE].');
      }
      if (testo.length > 60000) return mostraToast('Testo troppo lungo: scegli una traccia più corta.');
      const tasto = velo.querySelector('#pr-claude'), copiata = copiaSubito(fraseClaude([c.nome]));
      tasto.disabled = true;
      if (!await salva()) { tasto.disabled = false; return; }
      const riuscito = await clManda([{ user_id: c.user_id, contatto_id: c.id, prompt_codice: scelta.voce.codice, prompt_titolo: scelta.voce.titolo, testo }], c.id);
      tasto.disabled = false;
      if (!riuscito) return mostraToast('Non riuscito: riprova.');
      chiudi(); aggiornaRighePrompt(c);
      foglioImporta(copiata && riuscito === true);
      return riuscito === 'pronta' ? mostraToast(CL_PRONTA) : undefined;
    }
    if (copiaSubito(testo)) { apriClaude(); copiato(); return aspetta(); }
    if (await copiaTesto(testo, 'Prompt copiato: ora apri Claude')) { copiato(); aspetta(); }
  };
  if (!conChat) velo.querySelector('#pr-copia').onclick = async () => {
    if (traccia && traccia.plat_intero === undefined) await leggiPlatIntero(traccia);   // nota 247: «Copia» toccato prima che arrivasse
    const daCopiare = pronto();
    if (await copiaTesto(daCopiare, 'Prompt copiato: incollalo in Claude', daCopiare === t.value && !t.hidden ? t : null, 'Il testo è selezionato: tieni premuto e scegli «Copia»') && await salva()) chiudi();
    copiato();
  };
}
// Prima di «Copia» (Ignazio 27/12/2026, «Il giro completo»): una domanda sola, facoltativa, per chi non si sente da più di sei mesi, e quello che Claude ha già
const novitaHtml = (chi, valore) => `<input class="pr-novita" data-pr-novita value="${esc(valore)}" maxlength="${MB21Lista.maxRisposta('')}" aria-label="${esc(`Sai qualcosa di nuovo su ${chi}?`)}" placeholder="Se no, si lascia vuoto" autocomplete="off" enterkeyhint="done">`;
const ultimaVoltaTesto = u => (u.quando ? `${u.quando} · ${u.esito}` : 'Ancora nessuna telefonata con un esito');
const giaHtml = (u, noto) => `<div class="pr-gia"><b>Claude ha già</b><p>Ultima volta: ${esc(ultimaVoltaTesto(u))}</p>${u.nota ? `<p>${u.notaDel ? `Nota del ${u.notaDel}: ` : ''}«${esc(u.nota)}»</p>` : ''}${noto.length ? `<p>${esc(noto.join(' · '))}</p>` : ''}</div>`;
const CLAUDE_NUOVA = 'https://claude.ai/new';   // una chat nuova; il testo non va mai nell'indirizzo (ci sono dati di persone)
const apriClaude = () => window.open(CLAUDE_NUOVA, '_blank', 'noopener');
// Copia senza attese, dentro il tocco: serve quando subito dopo si apre un'altra app. true se è riuscita
function copiaSubito(testo) {
  const t = document.createElement('textarea');
  t.value = testo; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
  document.body.appendChild(t);
  let ok = false;
  try { t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, testo.length); ok = document.execCommand('copy'); } catch (e) { ok = false; }
  t.remove();
  return ok;
}

// ── Nota Pagine 246 (Ignazio 07/12/2026, «A»: nel prompt va solo la traccia scelta): «Basati su una traccia» ──
// Nel foglio di ogni prompt (Prospect e Partner) una tendina (tendina5Html) per scegliere una riga di n21_plat: in cima la ricerca (oratore, titolo,
// capitolo, temi, categoria; MB21Lista.cercaTracce), poi «Consigliate per questo prompt» (le stesse di scegliPlat), le tracce per oratore e i libri
// coi capitoli (MB21Lista.gruppiTracce; un tocco sul libro apre i capitoli). «Nessuna: come oggi» toglie la scelta. Nessuna lettura nuova: il materiale
// è già in memoria (leggiPlat). `quando(r)` riceve la scelta (null = nessuna).
function sceltaTraccia(posto, tutte, consigliate, quando) {
  if (!posto) return;
  const L = MB21Lista, perId = new Map((tutte || []).map(r => [String(r.id), r]));
  const g = L.gruppiTracce(tutte);
  if (!g.quante && !g.libri.length) return;
  const st = { scelta: null, aperta: false, cerca: '', libro: null };
  // `sotto` = dentro il suo gruppo: sotto l'oratore solo «titolo», sotto il libro solo il capitolo
  const voce = (r, sotto) => `<button type="button" data-tr="${esc(r.id)}" class="${st.scelta === r ? 'scelto' : ''}"><span>${esc(sotto ? (r.tipo === 'libro' ? r.capitolo || r.titolo : `«${r.titolo}»`) : r.tipo === 'libro' ? L.nomeTraccia(r) : `${r.oratore} — «${r.titolo}»`)}${
    (r.temi || []).length ? `<small>${esc(r.temi.join(' · '))}</small>` : ''}</span>${st.scelta === r ? '<b>✓</b>' : ''}</button>`;
  const testa = t => `<div class="pr-tr-gruppo">${esc(t)}</div>`;
  const elenco = () => {
    if (st.cerca.trim()) {
      const trovate = L.cercaTracce(tutte, st.cerca);
      return testa(trovate.length ? `Trovate ${trovate.length}${trovate.length === 40 ? ' (le prime 40)' : ''}` : 'Nessuna traccia con queste parole') + trovate.map(r => voce(r)).join('');
    }
    return `<button type="button" data-tr="" class="${st.scelta ? '' : 'scelto'}"><span>Nessuna: come oggi</span>${st.scelta ? '' : '<b>✓</b>'}</button>`
      + ((consigliate || []).length ? testa('Consigliate per questo prompt') + consigliate.map(r => voce(r)).join('') : '')
      + (g.quante ? testa(`Tracce BSM (${g.quante})`) + g.tracce.map(o => `<div class="pr-tr-oratore">${esc(o.oratore)}</div>` + o.righe.map(r => voce(r, true)).join('')).join('') : '')
      + (g.libri.length ? testa(`Libri (${g.libri.length})`) + g.libri.map(l => `<button type="button" data-tr-libro="${esc(l.titolo)}" class="pr-tr-libro"><span>«${esc(l.titolo)}» · ${esc(l.autore)}<small>${l.capitoli.length} capitoli</small></span><b>${st.libro === l.titolo ? '⌄' : '›'}</b></button>`
        + (st.libro === l.titolo ? l.capitoli.map(r => voce(r, true)).join('') : '')).join('') : '');
  };
  const collegaElenco = () => {
    posto.querySelectorAll('[data-tr]').forEach(b => { b.onclick = () => {
      st.scelta = b.dataset.tr ? perId.get(b.dataset.tr) || null : null; st.aperta = false; disegna(); quando(st.scelta);
    }; });
    posto.querySelectorAll('[data-tr-libro]').forEach(b => { b.onclick = () => {
      st.libro = st.libro === b.dataset.trLibro ? null : b.dataset.trLibro;
      const e = posto.querySelector('.pr-tr-elenco'); e.innerHTML = elenco(); collegaElenco();
    }; });
  };
  const disegna = () => {
    const sunto = st.scelta ? `<b>${esc(L.nomeTraccia(st.scelta))}</b>` : '<small>Nessuna: come oggi</small>';
    const dentro = `<div class="pr-tr-cerca"><input type="search" data-tr-cerca placeholder="Cerca per oratore, titolo o tema" autocomplete="off" value="${esc(st.cerca)}"></div><div class="pr-tr-elenco">${elenco()}</div>`;
    posto.innerHTML = `<div class="campo pr-campo"><label>Basati su una traccia</label>${tendina5Html(sunto, dentro, '', st.aperta)}</div>`;
    posto.querySelector('[data-tnd5]').onclick = () => { st.aperta = !st.aperta; disegna(); };
    const i = posto.querySelector('[data-tr-cerca]');
    i.oninput = () => { st.cerca = i.value; const e = posto.querySelector('.pr-tr-elenco'); e.innerHTML = elenco(); collegaElenco(); };
    collegaElenco();
  };
  disegna();
}

// ── Nota Pagine 239 (Ignazio 06/12/2026, «si» al disegno a tendina): le scelte dei prompt ──
// Ogni campo [DA COMPILARE] è una riga a tendina (tendina5Html, la stessa delle altre scelte): si spuntano anche più voci (la tendina resta aperta,
// si chiude toccando la riga), in fondo sempre «Scrivo io» con una riga da scrivere. Le voci stanno in `prompt_voci` (migrazione 20261206182800),
// una lettura piccola all'apertura del foglio. Solo l'Admin aggiunge («＋ Tienilo come voce», dopo «Scrivo io») e toglie (la ✕ sulla voce, con
// «Annulla»): la regola è anche nel database. La partner, dopo «Scrivo io», ha «Segnala che manca»: una riga in `segnalazioni` (motivo 'idea')
// che Ignazio legge in Admin › Segnalazioni. Un campo senza voci (es. «Il suo obiettivo, con parole sue») è solo la riga da scrivere.
// Senza la tabella (prima del rilascio) ogni campo è solo la riga da scrivere.
const VOCI_PROMPT = { righe: null, il: 0 };
async function leggiVociPrompt() {
  if (VOCI_PROMPT.righe && Date.now() - VOCI_PROMPT.il < 60 * 1000) return VOCI_PROMPT.righe;
  const { data, error } = await dbq('voci dei prompt', supa.from('prompt_voci').select('id, codice, campo, testo, ordine, creata_il, tolta_il').is('tolta_il', null));
  VOCI_PROMPT.righe = error || !Array.isArray(data) ? [] : data; VOCI_PROMPT.il = Date.now();
  return VOCI_PROMPT.righe;
}
async function vociPromptDi(codice, c) {
  const righe = await leggiVociPrompt();
  let evento = '';
  if (righe.some(v => v.codice === codice && v.testo.trim() === MB21Lista.VOCE_EVENTO && !v.tolta_il)) {
    // il prossimo SdS/OPEN nell'Agenda di chi ha il contatto (nei prossimi 60 giorni)
    const da = new Date().toISOString(), a = new Date(Date.now() + 60 * 86400000).toISOString();
    const { data } = await dbq('prossimo evento', supa.from('spazi').select('tipo, nome, inizio').eq('user_id', c.user_id || ST.utente.id).eq('tipo', 'SdS/OPEN').gte('inizio', da).lt('inizio', a).order('inizio').limit(5));
    evento = MB21Lista.eventoAgenda(data || [], da);
  }
  return { evento };
}
function campiAScelta(posto, voce, campi, dati, pv, c, gia, salta = -1) {   // `gia`: quello che era già scritto in ogni casella (27/12/2026); `salta`: la casella chiesta sopra
  const L = MB21Lista, admin = eAdmin();
  const st = campi.map(f => ({ ...f, etichetta: L.compilaPrompt(f.campo, dati), scelte: [], scritto: '', scrivo: false, aperta: false }));
  const vociDi = f => L.vociCampo(VOCI_PROMPT.righe, voce.codice, f.campo, dati, pv.evento);
  st.forEach((f, i) => { if (gia && gia[i]) { Object.assign(f, L.dividiCampo(gia[i], vociDi(f).map(v => v.testo))); f.scrivo = !!f.scritto; } });
  const disegna = () => {
    posto.innerHTML = st.map((f, i) => {
      if (i === salta) return '';
      const vv = vociDi(f);
      const riga = `<input class="pr-scrivi" data-pr-scrivi="${f.n}" maxlength="${/parole esatte/.test(f.campo) ? 600 : L.MAX_VOCE * 2}" autocomplete="off" placeholder="Scrivi qui" value="${esc(f.scritto)}">`;
      if (!vv.length) return `<div class="campo pr-campo"><label>${esc(f.etichetta)}</label>${riga}</div>`;
      f.scelte = f.scelte.filter(x => vv.some(v => v.testo === x));
      const sunto = [...f.scelte, f.scrivo && f.scritto.trim() ? '«' + f.scritto.trim() + '»' : ''].filter(Boolean);
      const voceHtml = v => { const s = f.scelte.includes(v.testo);
        return `<button type="button" data-pr-voce="${f.n}" data-testo="${esc(v.testo)}" class="${s ? 'scelto' : ''}"><span>${esc(v.testo)}</span>${s ? '<b>✓</b>' : ''}${
          admin && v.id ? `<i class="voce-via" role="button" data-pr-via="${esc(v.id)}" aria-label="Togli ${esc(v.testo)}">${ic('chiudi')}</i>` : ''}</button>`; };
      const dentro = vv.map(voceHtml).join('') + `<button type="button" data-pr-io="${f.n}" class="${f.scrivo ? 'scelto' : ''}"><span>${ic('modifica')} Scrivo io</span>${f.scrivo ? '<b>✓</b>' : ''}</button>`;
      return `<div class="campo pr-campo" data-pr-campo="${f.n}"><label>${esc(f.etichetta)}</label>${tendina5Html(sunto.length ? `<b>${esc(sunto.join(' · '))}</b>` : '<small>Non noto · scegli</small>', dentro, '', f.aperta)}
        ${f.scrivo ? riga + (admin ? `<button class="link pr-azione" data-pr-tieni="${f.n}">${ic('piu')} Tienilo come voce</button>` : `<button class="link pr-azione" data-pr-segnala="${f.n}">${ic('segnala')} Segnala che manca</button>`) : ''}</div>`;
    }).join('');
    collega();
  };
  const campo = el => st[Number(el.dataset.prVoce ?? el.dataset.prIo ?? el.dataset.prScrivi ?? el.dataset.prTieni ?? el.dataset.prSegnala)];
  const collega = () => {
    posto.querySelectorAll('.pr-campo').forEach(box => { const b = box.querySelector('[data-tnd5]'); if (b) b.onclick = () => { const f = st[Number(box.dataset.prCampo)]; f.aperta = !f.aperta; disegna(); }; });
    posto.querySelectorAll('[data-pr-voce]').forEach(b => { b.onclick = () => {
      const f = campo(b), x = b.dataset.testo;
      f.scelte = f.scelte.includes(x) ? f.scelte.filter(y => y !== x) : [...f.scelte, x];
      disegna();
    }; });
    posto.querySelectorAll('[data-pr-io]').forEach(b => { b.onclick = () => {
      const f = campo(b); f.scrivo = !f.scrivo; f.aperta = false; disegna();
      if (f.scrivo) { const i = posto.querySelector(`[data-pr-scrivi="${f.n}"]`); if (i) i.focus(); }
    }; });
    posto.querySelectorAll('[data-pr-scrivi]').forEach(i => { i.oninput = () => { campo(i).scritto = i.value; }; });
    posto.querySelectorAll('[data-pr-via]').forEach(x => { x.onclick = ev => { if (ev && ev.stopPropagation) ev.stopPropagation(); togliVoce(x.dataset.prVia); }; });
    posto.querySelectorAll('[data-pr-tieni]').forEach(b => { b.onclick = () => tieniVoce(campo(b)); });
    posto.querySelectorAll('[data-pr-segnala]').forEach(b => { b.onclick = () => segnalaVoce(campo(b), b); });
  };
  const togliVoce = async id => {
    const v = (VOCI_PROMPT.righe || []).find(y => y.id === id);
    if (!v || !eAdmin()) return;
    const { error } = await dbq('togli voce', supa.from('prompt_voci').update({ tolta_il: new Date().toISOString() }).eq('id', id));
    if (error) return mostraToast('Non tolta: riprova.');
    VOCI_PROMPT.righe = VOCI_PROMPT.righe.filter(y => y.id !== id);
    disegna();
    mostraToast('Voce tolta, per tutti e due', async () => {
      const { error: e2 } = await dbq('rimetti voce', supa.from('prompt_voci').update({ tolta_il: null }).eq('id', id));
      if (e2) return mostraToast('Non rimessa: riprova.');
      VOCI_PROMPT.righe.push({ ...v, tolta_il: null });
      if (posto.isConnected) disegna();
    });
  };
  const tieniVoce = async f => {
    const testo = String(f.scritto || '').replace(/\s+/g, ' ').trim();
    if (!testo) return mostraToast('Scrivi prima la frase.');
    if (testo.length > L.MAX_VOCE) return mostraToast(`Troppo lunga per una voce: al massimo ${L.MAX_VOCE} caratteri.`);
    if (!eAdmin()) return;
    if (!vociDi(f).some(v => v.testo === testo)) {
      const ordine = Math.max(0, ...(VOCI_PROMPT.righe || []).filter(v => v.codice === voce.codice && v.campo === f.campo).map(v => v.ordine || 0)) + 10;
      const { data, error } = await dbq('nuova voce', supa.from('prompt_voci').insert({ codice: voce.codice, campo: f.campo, testo, ordine }).select('id, codice, campo, testo, ordine, creata_il, tolta_il').single());
      if (error) return mostraToast('Non aggiunta: riprova.');
      VOCI_PROMPT.righe.push(data && data.id ? data : { id: '', codice: voce.codice, campo: f.campo, testo, ordine, tolta_il: null });
    }
    f.scelte = [...f.scelte.filter(x => x !== testo), testo]; f.scritto = ''; f.scrivo = false;
    disegna();
    mostraToast('Aggiunta: ora è una voce, per tutti e due');
  };
  const segnalaVoce = async (f, b) => {
    const frase = String(f.scritto || '').trim();
    if (!frase) return mostraToast('Scrivi prima la frase che manca.');
    const S = MB21Segnala;
    const riga = S.riga({ id: S.nuovoId(n => crypto.getRandomValues(new Uint8Array(n))), userId: ST.utente.id, motivo: 'idea',
      testo: MB21Lista.testoVoceMancante(voce.titolo, f.etichetta, frase), dove: { pagina: ST.tab, fogli: ['Prompt › ' + voce.titolo] }, versione: APP_VERSION });
    b.disabled = true;
    const { error } = await dbq('segnala voce', supa.from('segnalazioni').insert(riga));
    if (error) { b.disabled = false; return mostraToast('Non segnalata: riprova.'); }
    b.textContent = 'Segnalata a Ignazio ✓';
    mostraToast('Segnalata a Ignazio. La tua frase va lo stesso nel prompt.');
  };
  disegna();
  return { valori: () => st.map(f => L.valoreCampo(f.scelte, f.scrivo || !vociDi(f).length ? f.scritto : '')) };
}

// ── Nota Pagine 235 (Ignazio 05/12/2026, «ok» alla proposta): «Incolla la risposta di Claude» ──
// Dopo «Copia» sotto «Prompt» compare «↩︎ Incolla la risposta di Claude» (il prompt copiato si ricorda su questo telefono per 24 ore);
// il foglio ha «Incolla» (legge gli appunti) e il riquadro come riserva; «Salva nella scheda» scrive in claude_risposte (solo database).
// Nella scheda le risposte sono card «✦ Claude · prompt» in «Azioni», al loro posto per data, con la riga «In breve», «Leggi tutto» ed «Elimina».
// Non sono azioni: non cambiano ultima azione, conti né il prompt proposto. Interruttore: RISPOSTE_CLAUDE = false spegne riga, card e aggiunte
// al testo copiato (le risposte restano nel database).
const RISPOSTE_CLAUDE = true;
const CHIAVE_COPIATO = 'mb21_prompt_copiato';
const tastiIncolla = () => (/Mac/.test(navigator.userAgent) ? '⌘V' : 'Ctrl+V');
async function leggiRisposte(c, tutto) {
  if (!RISPOSTE_CLAUDE) return [];
  if (LS.risposte && LS.risposte.id === c.id) return LS.risposte.righe;
  const { data, error } = await dbq('risposte di Claude', supa.from('claude_risposte')
    .select('id, prompt_codice, prompt_titolo, testo, creata_il').eq('contatto_id', c.id).order('creata_il', { ascending: false }).limit(20));
  if (tutto && error) throw new Error('risposte non lette');
  const righe = error || !data ? [] : data;
  if (LS.contatto && LS.contatto.id === c.id) LS.risposte = { id: c.id, righe };
  return righe;
}
function ricordaCopiato(c, voce) {
  try { localStorage.setItem(CHIAVE_COPIATO, JSON.stringify({ id: c.id, codice: voce.codice, titolo: voce.titolo, il: new Date().toISOString() })); } catch (e) {}
}
function copiatoDi(c) {
  if (!RISPOSTE_CLAUDE) return null;
  if (clConChat(c)) return null;   // la sua risposta si importa (pagina-claude.js)
  try {
    const cp = JSON.parse(localStorage.getItem(CHIAVE_COPIATO) || 'null');
    return cp && cp.id === c.id && Date.now() - new Date(cp.il).getTime() < 24 * 3600 * 1000 ? cp : null;
  } catch (e) { return null; }
}
function dimenticaCopiato() { try { localStorage.removeItem(CHIAVE_COPIATO); } catch (e) {} }
function quandoCopiato(iso) {
  const giorno = new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Rome' });
  const ora = new Date(iso).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' });
  return (giorno === MB21Coda.oggiRoma() ? 'oggi' : 'il ' + MB21Lista.data(iso, true)) + ' alle ' + ora;
}
function foglioIncolla(c, cp) {
  if (soloGuardo()) return;
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto"><h3>↩︎ Risposta di Claude</h3>
    <p class="pr-aiuto">Per ${esc(c.nome)} · «${esc(cp.titolo)}» · ${esc(quandoCopiato(cp.il))}. </p>
    <ol class="ri-passi"><li>In Claude incolla e invia</li><li>Copia la sua risposta</li><li>Torna qui e tocca il tasto${sulComputer() ? `, o premi ${tastiIncolla()}` : ''}</li></ol>
    <button class="primario" id="ri-incolla">Incolla e salva</button>
    <textarea class="pr-testo" id="ri-testo" rows="5" placeholder="La risposta va qui" hidden></textarea>
    <button class="primario" id="ri-salva" hidden>Salva nella scheda</button>
    <div class="pr-sotto"><button class="link" id="ri-claude">Apri Claude ›</button><button class="link" id="ri-chiudi">Chiudi</button></div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => { velo.remove(); document.removeEventListener('paste', incollato); };
  const t = velo.querySelector('#ri-testo');
  velo.onclick = e => { if (e.target === velo) chiudi(); };
  velo.querySelector('#ri-chiudi').onclick = chiudi;
  velo.querySelector('#ri-claude').onclick = apriClaude;
  const prendi = testo => {
    if (!testo || !testo.trim()) return mostraToast('Negli appunti non c\'è testo: copia la risposta in Claude.');
    if (testo.includes(MB21Lista.RICHIESTA_IN_BREVE)) return mostraToast('Negli appunti c\'è ancora il prompt: copia la risposta di Claude.');
    t.value = testo;
    salva();
  };
  // Un punto solo dove incollare (Ignazio 26/12/2026): il riquadro esce soltanto se il dispositivo non lascia leggere gli appunti
  velo.querySelector('#ri-incolla').onclick = async () => {
    let testo;
    try { testo = await navigator.clipboard.readText(); } catch (e) {
      t.hidden = false; velo.querySelector('#ri-incolla').hidden = true; t.focus();
      return mostraToast(sulComputer() ? `Premi ${tastiIncolla()} per incollare.` : 'Tieni premuto nel riquadro e scegli «Incolla».');
    }
    prendi(testo);
  };
  function incollato(e) {   // ⌘V in qualsiasi punto del foglio; nel riquadro si incolla come sempre
    if (!velo.isConnected) return document.removeEventListener('paste', incollato);
    const sopra = [...document.querySelectorAll('.velo')].pop();   // un altro foglio aperto sopra, o un campo («Segnala»): non è la risposta
    if (!t.hidden || sopra !== velo || (e.target.closest && e.target.closest('input, textarea, [contenteditable]'))) return;
    e.preventDefault(); prendi(e.clipboardData && e.clipboardData.getData('text/plain'));
  }
  document.addEventListener('paste', incollato);
  // incollando a mano nel riquadro compare «Salva nella scheda»
  t.oninput = () => { velo.querySelector('#ri-salva').hidden = !t.value.trim(); };
  let staSalvando = false;
  const salva = async () => {
    if (staSalvando) return;
    const testo = t.value.trim();
    if (!testo) return mostraToast('Incolla prima la risposta di Claude.');
    if (testo.length > MB21Lista.MAX_RISPOSTA) return mostraToast('Troppo lunga: al massimo 8.000 caratteri.');
    if (testo.includes(MB21Lista.RICHIESTA_IN_BREVE)) return mostraToast('Questo è il prompt: qui va la risposta di Claude.');
    staSalvando = true;
    const { data, error } = await dbq('salva risposta di Claude', supa.from('claude_risposte')
      .insert({ user_id: c.user_id, contatto_id: c.id, prompt_codice: cp.codice, prompt_titolo: cp.titolo, testo }).select('id').single());
    staSalvando = false;
    if (error) return mostraToast('Non salvata: riprova.');
    dimenticaCopiato();
    LS.risposte = null;
    aggiornaRighePrompt(c);   // nota 238
    if (typeof clLeggi === 'function') clLeggi(true);   // Oggi: «Leggi la risposta», e «Esporta» non la conta più
    chiudi();
    if (!data || !data.id) mostraToast('Risposta salvata nella scheda.');   // se si apre da leggere lo dice già il foglio, senza coprire i tasti
    if (LS.contatto && LS.contatto.id === c.id) { LS.sezione = 'azioni'; disegnaScheda(); }   // la si vede subito, in «Azioni»
    fattiInScheda([{ contatto_id: c.id, testo }]);
    if (data && data.id) leggiRisposta({ id: data.id, prompt_titolo: cp.titolo, testo, creata_il: new Date().toISOString() }, c);   // 26/12: e si legge, pronta per chiamare
  };
  velo.querySelector('#ri-salva').onclick = salva;
}
// `c` (26/12/2026): appena salvata, con il nome e «Chiama» in fondo, senza passare dalla scheda
function leggiRisposta(r, c) {
  const tel = c ? numeroDaChiamare(c.telefono) : '';
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto"><h3>✦ Claude · ${esc(r.prompt_titolo)}</h3>
    <p class="pr-aiuto">${c ? esc(c.nome) + ' · salvata nella scheda' : esc(quandoNota(r.creata_il))}</p>
    <div class="ri-testo">${MB21Lista.rispostaHtml(r.testo)}</div>
    ${tel ? contattaHtml(c.telefono) : ''}
    <div class="pr-sotto">${soloLettura() ? '<span></span>' : `<button class="link" id="ri-elimina" style="color:var(--rosso)">Elimina</button>${c && !ST.offline ? '<button class="link" id="ri-rifai">Prepara di nuovo</button>' : ''}`}<button class="link" id="ri-chiudi">Chiudi</button></div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove(), rifai = velo.querySelector('#ri-rifai');
  if (rifai) rifai.onclick = () => { chiudi(); foglioPrompt(c, c.categoria !== 'Partner'); };   // Ignazio 27/12/2026: con la risposta già pronta non c'era modo di rifarla da qui
  velo.onclick = e => { if (e.target === velo) chiudi(); };
  velo.querySelector('#ri-chiudi').onclick = chiudi;
  const el = velo.querySelector('#ri-elimina');
  if (el) el.onclick = () => { chiudi(); eliminaRisposta(r); };
}
async function eliminaRisposta(r) {
  if (soloGuardo()) return;
  if (!await chiediConferma('Eliminare questa risposta di Claude?', 'Non si può tornare indietro.', 'Elimina', true)) return;
  const { error } = await dbq('elimina risposta di Claude', supa.from('claude_risposte').delete().eq('id', r.id));
  if (error) return mostraToast('Non eliminata: riprova.');
  LS.risposte = null;
  mostraToast('Risposta eliminata.');
  if (typeof clLeggi === 'function') clLeggi(true);   // Oggi: torna «Prepara»
  if (LS.contatto && document.getElementById('sezione')) sezioneAzioni();
}

function disegnaScheda() {
  const c = LS.contatto;
  app.innerHTML = vesteScheda(`
    ${rigaSuHtml(`<button class="indietro" id="indietro">‹ ${LS.ritorno === 'oggi' ? 'Oggi' : LS.ritorno === 'mappa' ? 'Mappa' : LS.ritorno === 'catalogo' ? 'Da catalogare' : LS.ritorno === 'check' ? 'Check' : LS.ritorno === 'agenda' ? 'Agenda' : LS.ritorno === 'vendite' ? 'Vendite' : LS.ritorno ? 'Report' : 'Lista Nomi'}</button>`)}`, `
    <div class="testata ${classeCat(inattivoQui(c) ? 'Partner' : c.categoria)}">${scCielo(c)}
      <div class="corpo">
        <div class="alto">
          <span class="ts-pastiglia">${esc(iniziali(c.nome))}</span>
          <div class="ts-chi">
            <div class="cat">${esc(c.categoria ? (inattivoQui(c) ? 'Partner' : MB21Lista.nomeCategoria(c.categoria)) : 'Senza categoria')}${inattivoQui(c) ? '<span class="pill-inattivo">⏸ Inattivo</span>' : ''}</div>
            <h1>${esc(c.nome)}${nuovoBadge(c)}<span class="sv-targhe" id="sv-targhe">${targaAppHtml(c.app)}${targaAccountHtml(c.categoria, accountDellaScheda(c))}${segniInAlto(c.categoria, null) ? targheHtml(null) : ''}</span></h1>
            <div class="sotto" style="margin:0">${esc(c.telefono || '')}</div>${scQuando(c)}
          </div>
        </div>
        ${contattaHtml(c.telefono)}
        ${eAdmin() && c.user_id !== ST.utente.id ? `<div class="sotto" style="margin:10px 0 0">Nome di ${esc(c.partner)}</div>` : ''}
        <div class="vn-brand-testata" id="vn-brand-testata"></div>
        ${c.categoria === 'Partner' ? '<span id="invita-posto"></span><span id="avvio-posto"></span><span id="prompt-posto"></span>' : ''}
        ${c.categoria === 'Cliente' ? '<div id="account-posto"></div>' : ''}
        ${c.categoria !== 'Partner' && c.categoria !== 'Archiviato' ? '<span id="prompt-posto"></span>' : ''}
      </div>
    </div>
    <div id="scheda-cose"></div>
    `, `<div class="sezioni">${sezioniPer(c).map(([k, t]) => `<button data-s="${k}" class="${LS.sezione === k ? 'scelto' : ''}">${t}</button>`).join('')}</div>
    <div id="sezione"></div>`, `
    ${versione()}${giroHtml(c)}`);
  app.querySelectorAll('[data-giro]').forEach(b => { b.onclick = () => vaiNelGiro(b.dataset.giro); });
  document.getElementById('indietro').onclick = () => {
    const daId = LS.contatto && LS.contatto.id;
    eseguiDopoScheda(daId);   // il processo lasciato a metà (dopo lo Sharing del Piano Marketing) riprende
    LS.contatto = null;
    if (!LS.ritorno) { disegnaLista(); return window.scrollTo(0, LS.scrollLista || 0); }
    if (LS.ritorno === 'mappa') { LS.ritorno = null; ST.tab = 'mappa'; return mostraTab(); }
    // torna a «Da catalogare» dalla copia in memoria, con quella persona com'è adesso (L5: prima si ricaricava tutta la Dashboard)
    if (LS.ritorno === 'catalogo') { LS.ritorno = null; ST.vistaCatalogo = true; allineaCatalogo(daId); window.scrollTo(0, 0); return disegnaCatalogo(); }
    if (LS.ritorno === 'check') { LS.ritorno = null; ST.tab = 'check'; return mostraTab(); }   // dai «prossimi passi» del Check (27/09)
    if (LS.ritorno === 'agenda') { LS.ritorno = null; ST.tab = 'agenda'; return mostraTab(); }
    if (LS.ritorno === 'vendite') { LS.ritorno = null; ST.tab = 'vendite'; return mostraTab(); }   // nota 098: dalla pagina Vendite   // dallo Sharing dopo un Piano Marketing fissato da MB Plan (01/10)
    if (LS.ritorno === 'oggi') {   // torna alla Dashboard, ricaricata (coda e Da catalogare)
      LS.ritorno = null; ST.tab = 'oggi'; ST.aperta = null;
      document.querySelectorAll('#tab button').forEach(b => b.classList.toggle('attiva', b.dataset.tab === 'oggi'));
      return caricaOggi();
    }
    ST.tab = 'report'; RP.vista = LS.ritorno === 'griglia' ? 'griglia' : 'report'; LS.ritorno = null;
    document.querySelectorAll('#tab button').forEach(b => b.classList.toggle('attiva', b.dataset.tab === 'report'));
    RP.vista === 'griglia' ? disegnaGriglia() : disegnaReport();
  };
  mostraInvito(c);
  mostraAvvio(c);
  mostraPrompt(c);
  mostraAccountCliente(c);
  app.querySelectorAll('.sezioni button[data-s]').forEach(b => b.onclick = () => { LS.sezione = b.dataset.s; disegnaScheda(); });
  if (LS.sv && LS.sv.id === c.id) mostraTarghe(LS.sv);
  else segniDellaScheda(c).then(mostraTarghe).catch(() => {});
  // Una lettura delle vendite per ogni scheda: accende le targhette Brand della testata; e per chi non è Cliente
  // ma ha già delle vendite fa comparire la sezione «Vendite».
  const senzaSezione = !MB21Lista.haVendite(c, LS.vendite);
  venditeDellaScheda(c).then(v => {
    if (!v || LS.contatto !== c) return;
    if (senzaSezione && v.length) return disegnaScheda();
    mostraBrand(c, v);
    if (LS.account && LS.account.id === c.id && LS.account.dal) mostraAccountCliente(c);   // 079: «Ultimo ordine …» appena le vendite ci sono
  }).catch(() => {});
  // Avvio del Partner: appena letto si disegna la riga in testata; con i passi aperti si ridisegna (giorni dall'ingresso e tasto)
  if (c.categoria === 'Partner') avvioDellaScheda(c).then(a => {
    if (a && LS.sezione === 'onboarding') disegnaScheda();
    else mostraAvvio(c);
  }).catch(() => {});
  coseDellaScheda(c);
  ({ dati: sezioneDati, azioni: sezioneAzioni, coach: sezioneAzioni, onboarding: sezioneOnboarding, segni: sezioneSegni, vendite: sezioneVendite, sharing: sezioneSharing }[LS.sezione] || sezioneDati)();
}

// Nota Pagine 158 (Ignazio 31/10, «perfetto» sulla foto scorri4_158.png): aperta la scheda dalla Lista, in fondo una pastiglia piccola
// «‹ Precedente · 12 di 340 · Successivo ›», senza nomi, uguale su iPhone, iPad e Mac; i tasti si spengono al primo e all'ultimo nome.
// Segue i nomi che la Lista mostrava (LS.giro); «‹ Lista» torna alla Lista com'era (filtro, ricerca, punto). Da Agenda, Oggi, Mappa… non c'è.
// Nota Pagine 163 (Ignazio 01/11, «ok» sulla foto giro_163.png): la stessa pastiglia sotto la persona aperta di «Da catalogare»; lì `giro` = i nomi
// dell'elenco (disegnaCatalogo) e i tasti li collega la pagina. Le frecce ← → della tastiera toccano i tasti, quindi valgono anche lì.
function giroHtml(c, giro = LS.giro && !LS.ritorno ? LS.giro : null) {
  const v = giro ? MB21Lista.viciniInLista(giro, c.id) : null;
  if (!v || v.di < 2) return '';
  const tasto = (id, testo, freccia) => `<button type="button" data-giro="${esc(id || '')}"${id ? '' : ' disabled'}>${testo}<kbd>${freccia}</kbd></button>`;
  return `<div class="ls-giro-spazio"></div><div class="ls-giro" aria-label="Il nome prima e dopo nella Lista">${tasto(v.prima, '‹ Precedente', '←')}<span>${v.n.toLocaleString('it-IT')} di ${v.di.toLocaleString('it-IT')}</span>${tasto(v.dopo, 'Successivo ›', '→')}</div>`;
}
function vaiNelGiro(id) {
  if (!id || !LS.righe.some(x => x.id === id)) return;
  eseguiDopoScheda(LS.contatto && LS.contatto.id);   // come «‹ Lista»: il processo lasciato a metà su questa scheda riprende
  apriScheda(id, { giro: true });
}
// Le frecce ← → della tastiera (Mac, iPad con tastiera): come i tasti della pastiglia; mai mentre si scrive in un campo o con un foglio aperto
document.addEventListener('keydown', e => {
  if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  if (e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (document.querySelector('.velo')) return;
  const tasti = document.querySelectorAll('.ls-giro [data-giro]'), b = tasti[e.key === 'ArrowLeft' ? 0 : 1];
  if (!b || b.disabled) return;
  e.preventDefault();
  b.click();
});

// Le cose da fare collegate a questa persona (cantiere 41, Ignazio 23/09: quello che fai in MB Plan si ritrova nella scheda).
// Sotto la testata, prima delle linguette, per ogni categoria (S5, nota 072: anche archiviati e senza categoria): le aperte (e le fatte oggi, grigie), la spunta, il tocco apre il foglio della cosa
// (lo stesso di MB Plan), e «+ Una cosa da fare» per aggiungerne una già collegata, da fare oggi.
async function coseDellaScheda(c) {
  return cosePersonaHtml(c, { posto: document.getElementById('scheda-cose'), ancora: () => LS.contatto === c, ridisegna: () => coseDellaScheda(c) });
}
// Le cose della persona: aperte e fatte oggi (stessa lettura). Il riquadro della scheda della Lista; con `dentro` (scheda v5, nota 098: dentro «Prossimo»)
// solo l'elenco e «+ Una cosa da fare», senza riquadro né titolo. `ancora()`: la scheda è ancora quella (se no non si disegna); `ridisegna`: dopo una
// spunta, un cambio o una cosa nuova; `leggi` (facoltativo): chi legge da sé le righe (la scheda v5 le tiene in memoria). La Lista si comporta come prima.
async function cosePersonaHtml(c, { posto, ancora, ridisegna, dentro = false, leggi }) {
  if (!posto) return;
  const oggi = MB21Coda.oggiRoma();
  const { data, error } = leggi ? await leggi() : await dbq('cose da fare della scheda', supa.from('cose_da_fare').select('*, contatti(nome, categoria)').eq('contatto_id', c.id)
    .or(`fatto_il.is.null,giorno.gte.${oggi}`).order('giorno').order('ordine'));
  if (error || !ancora() || !posto.isConnected) return;
  const cose = (data || []).filter(x => !x.fatto_il || x.giorno === oggi)
    .sort((x, y) => (x.fatto_il ? 1 : 0) - (y.fatto_il ? 1 : 0) || (x.giorno < y.giorno ? -1 : x.giorno > y.giorno ? 1 : 0));
  const gg = g => `${Number(g.slice(8))}/${Number(g.slice(5, 7))}`;
  const quando = x => {
    const scala = x.scala || 'giorno';
    if (!x.giorno) return 'nel progetto';   // una riga di progetto senza giorno (24/09: prima gg(null) rompeva il riquadro)
    if (scala !== 'giorno') return { settimana: 'questa settimana', mese: 'questo mese', periodo: 'questo periodo WES', anno: "quest'anno" }[scala] || '';
    if (x.giorno < oggi) return `da ${gg(x.giorno)}`;
    if (x.giorno === oggi) return 'oggi' + (x.ora ? ' · ' + String(x.ora).slice(0, 5) : '');
    return (x.giorno === MB21Agenda.spostaGiorno(oggi, 1) ? 'domani' : gg(x.giorno)) + (x.ora ? ' · ' + String(x.ora).slice(0, 5) : '');
  };
  // Verifica Scheda contatto S2 (Ignazio 22/10): niente riquadro sempre aperto; una riga «+ Una cosa da fare» che al tocco apre il campo,
  // e l'elenco solo se ci sono cose. Il campo resta aperto su questa scheda per scriverne un'altra (LS.coseAperto).
  const disegna = () => {
    if (!ancora() || !posto.isConnected) return;
    const aperto = LS.coseAperto === c.id;
    const piu = aperto
      ? `<form class="ag-cosa-nuova" id="sc-cosa-nuova"><input type="text" placeholder="${esc(MB21Agenda.SEGNAPOSTO_COMPITO)}" autocomplete="off"><button type="submit" aria-label="Aggiungi">${ic('piu')}</button></form>`
      : `<button class="link" id="sc-cosa-piu">+ Un compito</button>`;
    const elenco = cose.map(x => `<div class="cosa${x.fatto_il ? ' fatta' : ''}" data-cosa="${esc(x.id)}">
      <button class="spunta" aria-label="${x.fatto_il ? 'Fatta: rimetti da fare' : 'Fatta'}">${x.fatto_il ? ic('fatto') : ''}</button>
      <button class="testo"><span>${esc(x.testo)}</span><small>${esc([quando(x), typeof nomeProgetto === 'function' ? nomeProgetto(x) : ''].filter(Boolean).join(' · '))}</small></button></div>`).join('');
    posto.innerHTML = dentro ? `<div class="ag-foglio scheda-cose dentro">${elenco}${piu}</div>`
      : cose.length ? `<div class="riquadro ag-foglio scheda-cose"><h2 class="ag-sez">Compiti</h2>${elenco}${piu}</div>`
      : aperto ? `<div class="riquadro ag-foglio scheda-cose">${piu}</div>` : piu;
    posto.querySelectorAll('.cosa[data-cosa]').forEach(r => {
      const x = cose.find(y => y.id === r.dataset.cosa);
      r.querySelector('.spunta').onclick = () => { if (!soloGuardo()) spuntaCosa(x, { ridisegna, giorno: oggi }); };
      r.querySelector('.testo').onclick = () => foglioCosa(x, oggi, { ridisegna, dallaScheda: true });
    });
    const apri = document.getElementById('sc-cosa-piu');
    if (apri) apri.onclick = () => { if (soloGuardo()) return; LS.coseAperto = c.id; disegna(); const campo = document.querySelector('#sc-cosa-nuova input'); if (campo) campo.focus(); };
    const form = document.getElementById('sc-cosa-nuova');
    if (form) form.onsubmit = async ev => {
      ev.preventDefault();
      if (soloGuardo()) return;
      const testo = MB21Agenda.testoCosa(form.querySelector('input').value); if (typeof avvisaSeLungo === 'function') avvisaSeLungo(form.querySelector('input').value);
      if (!testo) return;
      // la cosa è del proprietario della scheda (l'Admin su una scheda di un partner la mette nel suo MB Plan)
      const { error } = await dbq('nuova cosa da fare', supa.from('cose_da_fare').insert({ user_id: c.user_id, testo, giorno: oggi, scala: 'giorno', contatto_id: c.id }));
      if (error) return mostraToast('Non salvato: riprova.');
      await ridisegna();
      const campo = document.querySelector('#sc-cosa-nuova input');
      if (campo) campo.focus();   // si continua a scrivere la prossima
    };
  };
  disegna();
}

// ── Vendite ── sezione «Vendite», modulo «Nuova vendita», «Ordine fatto» e targhette Brand sono in pagina-vendite.js

// Scheda di un Partner: riga «📱 Usa l'app · ultimo uso … · N nomi in lista» (e niente «Invita») se la persona è già utente
// dell'app (cantiere 20 lavoro 4: al posto di «✅ Utente MB21»), altrimenti «🔗 Invita nell'app».
// Lo dice il database (`e_utente_mb21`): 'amway' = codice Amway della scheda → email nel file Amway → utente con quella email
// (Ignazio 17/09; niente nome, niente solo codice: la coppia lo condivide); 'collegato' = a mano dall'Admin (`collega_utente_mb21`),
// per chi non si aggancia così (es. il compagno/a senza codice). Risposta ricordata per scheda finché la Lista resta aperta.
// Verifica Scheda contatto S1 (Ignazio 22/10): «Invita nell'app», «Usa l'app · ultimo uso · N nomi» e «Collega all'utente» servono a un team
// che oggi non c'è: spenti con un interruttore, come AVVISI_TEAM (il codice resta; la lettura e_utente_mb21 non parte). Si riaccende con true.
const INVITO_APP = false;
async function mostraInvito(c) {
  const posto = document.getElementById('invita-posto');
  if (!INVITO_APP || !posto) return;
  if (!(c.id in LS.utenteMb21)) {
    const { data, error } = await dbq('utente MB21?', supa.rpc('e_utente_mb21', { p_contatto: c.id }));
    if (error) return;   // in dubbio niente: si riprova riaprendo la scheda
    LS.utenteMb21[c.id] = data || null;
  }
  if (LS.contatto !== c || !posto.isConnected) return;
  const come = LS.utenteMb21[c.id];
  const collega = eAdmin() ? `<button class="link" id="collega-mb21" style="display:block">${come === 'collegato' ? ic('chiudi') + ' Scollega dall\'utente' : ic('collega') + ' È già utente dell\'app: collega'}</button>` : '';
  const uso = c.app || (LS.usoApp && LS.usoApp[c.id]);
  const dettaglio = uso ? `ultimo uso ${MB21Mappa.etichettaUso(uso.ultimo_uso, MB21Coda.oggiRoma())} · ${uso.nomi} nomi in lista` : 'ultimo uso non disponibile';
  posto.innerHTML = come
    ? `<div class="app-riga"><span class="ico">${ic('app')}</span><div>Usa l'app<small>${esc(dettaglio)}</small></div></div>${come === 'collegato' ? collega : ''}`
    : `<button class="link" id="invita-app">${ic('collega')} Invita nell'app</button>${collega}`;
  const inv = document.getElementById('invita-app');
  if (inv) inv.onclick = () => foglioLinkInvito({ da: c.user_id, nome: c.nome, telefono: c.telefono });
  const col = document.getElementById('collega-mb21');
  if (col) col.onclick = () => collegaUtenteMb21(c, come === 'collegato');
}

// Admin: collega la scheda a un utente dell'app (menu degli utenti non eliminati) o la scollega
async function collegaUtenteMb21(c, scollega) {
  let utente = null;
  if (!scollega) {
    const { data, error } = await dbq('utenti dell\'app', supa.from('utenti').select('id, nome_cognome, email').is('eliminato_il', null).order('nome_cognome'));
    if (error) return mostraToast('Non riesco a leggere gli utenti: riprova.');
    utente = await sceltaDa(`${c.nome} è quale utente?`, data.map(u => ({ etichetta: `${u.nome_cognome} · ${u.email}`, u })));
    if (!utente) return;
  }
  const { error } = await dbq('collega utente MB21', supa.rpc('collega_utente_mb21', { p_contatto: c.id, p_utente: scollega ? null : utente.u.id }));
  if (error) return mostraToast('Non salvato: riprova.');
  delete LS.utenteMb21[c.id];
  await leggiUsoApp();   // targhetta 📱 e riga «Usa l'app» aggiornate
  disegnaScheda();
  mostraToast(scollega ? `${c.nome} scollegato` : `${c.nome} = ${utente.u.nome_cognome}`);
}

function sezioneDati() {
  const c = LS.contatto;
  disegnaDati(c, LS.datiExtra && LS.datiExtra.id === c.id ? LS.datiExtra : null);
  riquadroCoppia(c);
  datiPersonaExtra(c);
}

// ── «Quello che so di lui/lei» (nota Pagine 253, Ignazio 10/12/2026; nota Pagine 254, stesso giorno: «semplificare la scheda, togliendo "cosa so"…
// un flusso di inserimento di notizie… se io non conosco il fatto che in "cosa so" ci sono altre voci, non le compilerò mai. Quindi tutte le voci
// dovrebbero essere visibili»). Un campo solo nel database (`contatti.quello_che_so`, letto con i dati personali in `datiPersonaExtra`), che va nel
// blocco {{note_persona}} dei prompt (MB21Lista.testoQuelloCheSo). Le sue voci stanno nella seconda parte dei Dati, ognuna una riga sempre in vista,
// mescolate ai dati personali nell'ordine deciso con Ignazio (disegnaDati). Dal 20/12/2026 (Ignazio: «raggruppare tutto il comparto famiglia e separarlo
// con una linea»; «al posto di "famiglia" metti "relazione"… al posto di "relazione" metti "connessione"»): Connessione · Sesso · Età · Compleanno ·
// Località · Professione e Tipo di lavoro — linea (senza titolo: Ignazio 20/12, «altrimenti dovremmo mettere la spiegazione in ogni blocco»): Relazione (Sposato/a…) · Figli e Quanti nella stessa cella · Note sulla famiglia — linea —
// Interessi / Hobby · Sogno / Motivazione · Personalità · Orari · Freno / Dubbio · Altro · Momento delicato · Parlare di lavoro. Niente contatore.
// La riga di una voce scritta (Famiglia, Interessi…) vuota = voce non saputa: nel prompt diventa una domanda suggerita.
// Un cambio di «Quello che so» si salva come gli altri dati (salvaDato: «Salvato · Annulla»); il prompt della scheda si rilegge
// Il cambio si applica ai dati riletti adesso, uno per volta (27/12/2026): quello che ha scritto un altro dispositivo, o una risposta breve, resta.
// → { prima: il cambio per tornare indietro } oppure null se non è riuscito
let SCRIVO_SO = Promise.resolve();
function scriviQuelloCheSo(id, cambio) {
  const fa = async () => {
    const { data, error } = await dbq('quello che so', supa.from('contatti').select('quello_che_so').eq('id', id).maybeSingle());
    if (error || !data) return null;
    const nuovo = MB21Lista.cambiaQuelloCheSo(data.quello_che_so, cambio), prima = MB21Lista.cambioInverso(data.quello_che_so, cambio);
    if (cambio.fatti && JSON.stringify(nuovo) === JSON.stringify(MB21Lista.cambiaQuelloCheSo(data.quello_che_so, {}))) return { prima, cambiato: false };   // c'erano già
    const { error: e } = await dbq('salva quello che so', supa.from('contatti').update({ quello_che_so: nuovo, aggiornato_il: new Date().toISOString() }).eq('id', id));
    if (e) return null;
    LS.promptDati = null;
    if (LS.datiExtra && LS.datiExtra.id === id) LS.datiExtra.quello_che_so = nuovo;
    if (LS.contatto && LS.contatto.id === id && LS.sezione === 'dati') disegnaDati(LS.contatto, LS.datiExtra && LS.datiExtra.id === id ? LS.datiExtra : null);
    return { prima, cambiato: true };
  };
  return (SCRIVO_SO = SCRIVO_SO.then(fa, fa).catch(() => null));
}
// Le risposte appena arrivate: i fatti di «Per la scheda» vanno sotto i titoli dei Dati, in coda a quello che c'è (Ignazio 27/12/2026). «Annulla» li toglie
async function fattiInScheda(risposte) {
  const fatti = (risposte || []).map(r => ({ id: r.contatto_id, fatti: MB21Lista.fattiPerScheda(r.testo) })).filter(x => x.fatti.length), scritti = [];
  let falliti = 0;
  for (const x of fatti) { const r = await scriviQuelloCheSo(x.id, { fatti: x.fatti }); if (!r) falliti++; else if (r.cambiato) scritti.push({ id: x.id, prima: r.prima }); }
  if (falliti) return mostraToast('Risposta salvata, ma i Dati non sono aggiornati: i fatti sono in fondo alla risposta.');
  if (scritti.length) mostraToast(scritti.length === 1 ? 'Aggiornati anche i Dati della scheda' : `Aggiornati anche i Dati di ${scritti.length} persone`, async () => {
    for (const x of scritti) if (!await scriviQuelloCheSo(x.id, x.prima)) { mostraToast('Non annullato: riprova.'); return false; }
  });
}
async function salvaQuelloCheSo(c, cambio) {
  const ex = LS.datiExtra && LS.datiExtra.id === c.id ? LS.datiExtra : null;
  if (!ex || soloGuardo()) return;
  const L = MB21Lista, uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (uguali(L.quelloCheSo(L.cambiaQuelloCheSo(ex.quello_che_so, cambio)), L.quelloCheSo(ex.quello_che_so))) return;
  const r = await scriviQuelloCheSo(c.id, cambio);
  if (!r) { if (LS.contatto && LS.contatto.id === c.id && LS.sezione === 'dati') disegnaDati(LS.contatto, ex); return mostraToast('Non salvato: controlla la connessione e riprova.'); }
  mostraToast('Salvato', async () => {   // «Annulla» rimette solo questa voce
    if (await scriviQuelloCheSo(c.id, r.prima)) return;
    mostraToast('Non annullato: riprova.');
    return false;
  }, () => salvaQuelloCheSo(c, cambio));
}

// ── La sezione Dati (nota Pagine 160, Ignazio 31/10: «nel momento in cui la scheda è creata, la modifica va fatta direttamente nella sezione Dati,
// in cui ci sono tutte le voci… la voce "Modifica" sopra non serve») ──
// Seguito (Ignazio 31/10, vista online: «troppo dispersiva… un misto tra quello che c'era prima e questo»; «così va decisamente meglio» sulla foto
// docs/prototipi/misto_160.png): UN riquadro come prima, etichetta piccola e valore su due colonne, tutte le voci del vecchio «Modifica» (anche le
// vuote, «aggiungi»), niente titoli di gruppo: una riga sottile tra i dati dell'attività, quelli personali e la coppia; in fondo «Elimina dalla lista».
// I campi scritti sembrano testo e si scrivono sul posto; le scelte (categoria, area, età, sesso, lavoro, compleanno) si leggono come testo con ▾ e al
// tocco aprono lì sotto le pastiglie; «i tasti toccati prendono il colore della categoria e, se non è catalogato, è un grigio» (il riquadro ha la
// classe della categoria: --cat). Ogni campo si salva da solo quando lo lasci (salvaDato → salvaContatto, il salvataggio di prima) con
// «Salvato · Annulla». Nome e telefono: i doppioni come prima; la categoria chiede conferma con una frase semplice. Con «Tutti» nel Partner Select
// (soloGuardo) si legge soltanto. Compleanno, sesso e lavoro arrivano con `datiPersonaExtra` (seconda passata): finché non ci sono dicono «Carico…».
function disegnaDati(c, extra) {
  const box = document.getElementById('sezione');
  if (!box) return;
  const L = MB21Lista, guardo = soloGuardo(), spento = guardo ? ' disabled' : '', vuoto = guardo ? '—' : 'aggiungi', freccia = guardo ? '' : ' <em>▾</em>';
  const conStorico = (lista, v) => (v && !lista.includes(v) ? [...lista, v] : lista);   // valori storici fuori elenco (es. «36-45») restano
  // nota Pagine 176 (Ignazio 02/11, «si va bene» su dati_175.png): a scheda chiusa anche i dati scritti sono pastiglie nella tinta della categoria, tranne le Note;
  // toccati (o col Tab) si scrivono come prima. Nota 178 (Ignazio 02/11: «praticamente, taglia il nome»): la pastiglia è il testo (`dt-testo`, va a capo e si
  // legge sempre intero). Nota 179 (feedback della partner 02/11, Safari sul Mac: «non mi fa inserire il nominativo»): il campo da scrivere non si nasconde più
  // (Safari col Tab salta i bottoni, e il campo nascosto non si raggiungeva): sta sopra la pastiglia, trasparente, e prende tocco e Tab; scrivendo si vede lui
  // (lo stile, `.dt-con-testo`). Un campo vuoto è il campo da scrivere, come prima.
  const pastigliaTesto = (k, v) => (v && k !== 'note' ? `<span class="dt-val dt-testo" data-dt-mostra="${k}" aria-hidden="true">${esc(v)}</span>` : '');
  // Nota Pagine 241 (Ignazio 06/12, «A»): la nota è un riquadro di più righe che si allunga scrivendo (fino a MB21Lista.MAX_NOTA_PERSONA), con il conto sotto
  const testo = (k, etichetta, v, { max, pieno, lista, tipo } = {}) => `<div class="dt-campo${pieno ? ' dt-pieno' : ''}${v && k !== 'note' ? ' dt-con-testo' : ''}"><small>${etichetta}</small>${pastigliaTesto(k, v)}${k === 'note'
    ? `<textarea class="dt-in dt-nota" data-dt="note" rows="2" placeholder="${vuoto}"${max ? ` maxlength="${Math.max(max, (v || '').length)}"` : ''}${spento}>${esc(v || '')}</textarea><div class="conta" data-dt-conta="note"></div>`
    : `<input class="dt-in" data-dt="${k}"${tipo ? ` type="${tipo}"` : ''} value="${esc(v || '')}" placeholder="${vuoto}"${max ? ` maxlength="${Math.max(max, (v || '').length)}"` : ''}${lista ? ` list="${lista}"` : ''}${spento}>`}</div>`;
  // una scelta: il valore scritto con ▾ (a scheda chiusa la pastiglia nella tinta della categoria); al tocco (collegaDati) si apre sotto il campo da scrivere
  // con le voci. Nota Pagine 174 (Ignazio 02/11, «si ok» su scelte_174.png: «man mano che scrivi ti compare quello che ti serve… ci clicchi e lo scegli»,
  // poi «poter scendere con le frecce nella lista»): prima si apriva una fila di pastiglie; ora si scrive subito e le voci si filtrano; frecce e Invio.
  const valore = (k, t, prima = '') => `<button type="button" class="dt-val${t ? '' : ' dt-vuota'}" data-dt-apri="${k}" tabindex="0"${spento}>${prima}${esc(t || vuoto)}${freccia}</button>`;
  const scrivi = k => `<div class="dt-scegli" data-dt-fila="${k}" hidden><input class="dt-scrivi" data-dt-scrivi="${k}" autocomplete="off" autocapitalize="off" placeholder="scrivi o scegli"><div class="dt-sugg" data-dt-sugg="${k}" role="listbox"></div></div>`;
  const pastiglie = (k, etichetta, voci, v, attesa) => `<div class="dt-campo" id="dt-${k}"><small>${etichetta}</small>${attesa ? '<span class="dt-carico">Carico…</span>'
    : `${valore(k, (voci.find(x => x[0] === v) || [])[1])}${scrivi(k)}`}</div>`;
  const tel = L.separaTelefono(c.telefono);
  const categorie = conStorico(L.CATEGORIE, c.categoria);
  const x = L.interesseDa(c.area);
  const miei = LS.righe.filter(r => r.user_id === c.user_id && r.id !== c.id);
  const fatti = extra && extra.contatti_fatti != null ? String(extra.contatti_fatti) : '';
  const codice = extra && extra.codice_amway;
  // la categoria: le pastiglie col colore di ognuna; «Nuova azione» senza categoria (S5c) la apre già, con l'avviso
  const categoria = `<div class="dt-campo${LS.dopoCategoria ? ' dt-pieno' : ''}" id="dt-cat"><small>Categoria</small>${LS.dopoCategoria ? '<div class="avviso" style="margin:4px 0 8px">Per segnare un\'azione serve la categoria: sceglila qui.</div>' : ''}
    ${valore('cat', c.categoria ? ((typeof eInattivoVista === 'function' && eInattivoVista(c)) ? 'Partner · ⏸ Inattivo' : L.nomeCategoria(c.categoria)) : '', c.categoria ? `<i class="mc-pallino ${classeCat((typeof eInattivoVista === 'function' && eInattivoVista(c)) ? 'Partner' : c.categoria)}"></i>` : '')}${scrivi('cat')}</div>`;
  const compleanno = `<div class="dt-campo" id="dt-comp"><small>Compleanno</small>${!extra ? '<span class="dt-carico">Carico…</span>' : `${valore('comp', MB21Rubrica.compleannoScritto(extra.compleanno))}${scrivi('comp')}`}</div>`;   // nota 174: «12/3/2000» o «12 marzo»
  // nota 254: le voci di «Quello che so» (una riga ciascuna, sempre in vista; finché i dati personali non arrivano «Carico…»)
  const q = L.quelloCheSo(extra && extra.quello_che_so), nomeSo = k => (L.COSA_SO.find(x => x[0] === k) || [])[1];
  const sa = (k, pieno = true) => (!extra ? `<div class="dt-campo${pieno ? ' dt-pieno' : ''}"><small>${nomeSo(k)}</small><span class="dt-carico">Carico…</span></div>`
    : testo('so_' + k, nomeSo(k), q.so[k] || '', { max: L.maxCosaSo(k), pieno }));
  const account = c.categoria === 'Cliente' ? `<div class="dt-campo dt-pieno" id="dt-account"><small>Cliente con account</small><span class="dt-carico">Carico…</span></div>` : '';
  const html = `<div id="dati-riquadro"><div class="riquadro dt ${classeCat(typeof eInattivoVista === 'function' && eInattivoVista(c) ? 'Partner' : c.categoria)}">
      ${testo('nome', 'Nominativo', c.nome, { pieno: true })}
      ${testo('telefono', 'Telefono', c.telefono ? `${tel.prefisso} ${tel.numero}` : '', { tipo: 'tel' })}
      ${categoria}
      ${account}
      ${testo('referral_di', 'Contatto e/o Incaricato di', c.referral_di, { lista: 'dt-ref-nomi' })}<datalist id="dt-ref-nomi">${miei.map(r => `<option value="${esc(r.nome)}">`).join('')}</datalist>
      ${pastiglie('interesse', 'Area di interesse', [['Attività', 'Attività'], ['Prodotti', 'Prodotti']], x.interesse)}
      ${x.interesse === 'Prodotti' ? `<div class="dt-campo" id="dt-quali"><small>Quali prodotti?</small>${valore('quali', L.nomiProdotti(x.quali))}${scrivi('quali')}</div>` : ''}
      ${testo('note', 'Note', c.note, { max: MB21Lista.MAX_NOTA_PERSONA, pieno: true })}${typeof tagFilaHtml === 'function' ? tagFilaHtml(c.note) : ''}
      ${codice ? `<div class="dt-campo"><small>Codice Amway</small><button type="button" class="codice-copia" data-copia-codice="${esc(codice)}" aria-label="Copia il codice Amway ${esc(codice)}">${esc(codice)}${ic('copia')}</button></div>` : ''}
      ${fatti ? `<div class="dt-campo"><small>Contatti fatti</small><span class="dt-fisso">${fatti}</span></div>` : ''}
      <div class="dt-sep"></div>
      ${pastiglie('relazione', 'Connessione', L.vociRelazione(extra && extra.sesso, q.relazione), q.relazione, !extra)}
      ${pastiglie('sesso', 'Sesso', L.SESSI, extra && extra.sesso, !extra)}
      ${pastiglie('fascia_eta', 'Età', conStorico(L.FASCE_ETA, c.fascia_eta).map(v => [v, v]), c.fascia_eta)}
      ${compleanno}
      ${pastiglie('citta', 'Località', c.citta ? [[c.citta, c.citta]] : [], c.citta)}<div></div>
      ${testo('professione', 'Professione', c.professione, { max: 40 })}
      ${pastiglie('lavoro', 'Tipo di lavoro', L.LAVORI, extra && extra.lavoro, !extra)}
      <div class="dt-sep"></div>
      ${pastiglie('fam_stato', 'Relazione', L.vociStatoFamiglia(extra && extra.sesso), q.famiglia_stato, !extra)}
      <div class="dt-campo dt-due" data-dt-cella>${pastiglie('figli', 'Figli', L.FIGLI, q.figli, !extra)}${q.figli === 'si' ? pastiglie('figli_quanti', 'Quanti', L.QUANTI_FIGLI, q.figli_quanti) : ''}</div>
      ${!extra ? '<div class="dt-campo dt-pieno"><small>Note sulla famiglia</small><span class="dt-carico">Carico…</span></div>' : testo('so_famiglia', 'Note sulla famiglia', q.so.famiglia || '', { max: L.MAX_COSA_SO, pieno: true })}
      <div class="dt-sep"></div>
      ${sa('interessi')}
      ${sa('sogno')}
      <div class="dt-campo" id="dt-pers"><small>Personalità</small>${!extra ? '<span class="dt-carico">Carico…</span>' : `${valore('pers', L.nomiPersonalita(q.personalita, extra.sesso))}${scrivi('pers')}`}</div>
      ${sa('orari', false)}
      ${sa('dubbi')}
      ${sa('altro')}
      ${q.risposte.filter(x => !L.casellaResta(x.d)).map(x => testo('ris_' + L.chiaveDomanda(x.d), esc(x.d), x.r, { max: L.maxRisposta(x.d), pieno: true })).join('')}
      ${pastiglie('delicato', 'Momento delicato', [['si', 'Sì'], ['no', 'No']], q.delicato === true ? 'si' : q.delicato === false ? 'no' : null, !extra)}
      ${pastiglie('parla', 'Parlare di lavoro', L.PARLARE_LAVORO, q.lavoro, !extra)}
      ${q.delicato ? testo('delicato_nota', 'Nota breve', q.delicato_nota, { max: L.MAX_DELICATO, pieno: true }) : ''}
      <div class="dt-sep"></div>
      <div id="coppia" class="dt-pieno"></div></div>
    ${guardo ? '' : `<button type="button" class="link elimina-qui" id="dt-elimina">${ic('elimina')} Elimina dalla lista</button>`}</div>`;
  // la coppia (riquadroCoppia) ha il suo posto e si disegna da sé: ridisegnando i Dati resta com'era; e il campo in cui si sta scrivendo resta
  // com'è (con quello che c'è scritto e il cursore), anche quando i dati personali arrivano mentre si scrive
  const coppia = document.getElementById('coppia'), vecchio = document.getElementById('dati-riquadro');
  const attivo = vecchio && vecchio.contains && document.activeElement && vecchio.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement : null;
  const chiave = attivo && (attivo.dataset.dt ? `[data-dt="${attivo.dataset.dt}"]` : null);
  box.innerHTML = html;   // la sezione è solo questo riquadro
  const posto = document.getElementById('coppia');
  if (coppia && posto && coppia !== posto && posto.replaceWith) posto.replaceWith(coppia);
  collegaDati(c, extra);
  const di = chiave && document.querySelector('#dati-riquadro ' + chiave);
  if (di && !di.disabled) { di.value = attivo.value; di.focus(); if (attivo.selectionStart != null && di.setSelectionRange) try { di.setSelectionRange(attivo.selectionStart, attivo.selectionEnd); } catch (e) { /* select */ } }
}

// I tocchi della sezione Dati: ogni campo salva solo sé stesso (salvaDato)
function collegaDati(c, extra) {
  const radice = document.getElementById('dati-riquadro');
  if (!radice) return;
  const copia = radice.querySelector('[data-copia-codice]');
  if (copia) copia.onclick = () => copiaCodice(copia.dataset.copiaCodice);
  if (soloGuardo()) return;
  const q = s => radice.querySelector(s), domande = MB21Lista.quelloCheSo(extra && extra.quello_che_so).risposte.map(x => x.d);   // com'erano quando si è disegnato
  radice.querySelectorAll('.dt-in').forEach(el => {
    el.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } };   // anche nella nota (nota 241): Invio salva, il testo va a capo da sé
    if (el.tagName === 'TEXTAREA') { const conta = radice.querySelector(`[data-dt-conta="${el.dataset.dt}"]`); allungaNota(el, conta); el.addEventListener('input', () => allungaNota(el, conta)); }
    // nota 178-179: la pastiglia segue quello che si scrive (lasciando il campo si vede già il testo nuovo)
    const mostra = radice.querySelector(`[data-dt-mostra="${el.dataset.dt}"]`);
    if (mostra) el.oninput = () => { if (el.value.trim()) mostra.innerHTML = esc(el.value.trim()); };
    el.onchange = () => {
      const k = el.dataset.dt, v = el.value.trim();
      if (k === 'nome') { if (!v) { el.value = c.nome; return mostraToast('Il nome non può restare vuoto'); } return salvaDato(c, { nome: v }); }
      if (k === 'telefono') return salvaDato(c, { telefono: MB21Lista.componiTelefono('+39', el.value) });   // «+41…» o «0041…» scritti: quel prefisso
      if (k.startsWith('so_')) return salvaQuelloCheSo(c, { so: { [k.slice(3)]: v } });   // nota 253: vuota = tolta
      if (k.startsWith('ris_')) { const x = domande.find(y => 'ris_' + MB21Lista.chiaveDomanda(y) === k); return x && salvaQuelloCheSo(c, { risposta: { d: x, r: v } }); }   // «Informazioni che mancano» (27/12/2026)
      if (k === 'delicato_nota') return salvaQuelloCheSo(c, { delicato_nota: v });
      return salvaDato(c, { [k]: v || null });
    };
  });
  // Nota Pagine 174: le scelte si scrivono. Ogni campo ha le sue voci ([[valore, nome, nota]], filtrate da ciò che si scrive) e cosa fa quando se ne sceglie una;
  // Ignazio 21/12/2026: niente più riga «Togli» in fondo: si tocca di nuovo la voce già scelta («scelto» accanto) e la scelta si toglie (non per la
  // Categoria, che non resta vuota: `togli: false`). Frecce su e giù tra le voci, Invio sceglie quella accesa, Esc chiude; lasciando il campo si chiude.
  // La Località accetta anche una città fuori elenco («Scrivi … così com'è», con la provincia se è un comune italiano).
  const L = MB21Lista, x = L.interesseDa(c.area), comp = extra && extra.compleanno, qcs = L.quelloCheSo(extra && extra.quello_che_so);
  const tutte = (lista, v) => (v && !lista.some(y => y[0] === v) ? [...lista, [v, v]] : lista);   // valori storici fuori elenco restano scegliibili
  const CAMPI = {
    cat: { voci: () => tutte(L.categorieInOrdine(L.CATEGORIE).map(k => [k, L.nomeCategoria(k)]), c.categoria), v: c.categoria, togli: false,
      sceglie: async v => { if (v === c.categoria) return; if (!await chiediConferma(`Categoria: ${L.nomeCategoria(v)}?`, fraseCategoria(c, v), 'Cambia')) return; return salvaDato(c, { categoria: v }); } },
    interesse: { voci: () => [['Attività', 'Attività'], ['Prodotti', 'Prodotti']], v: x.interesse, sceglie: v => salvaDato(c, { area: v ? L.areaDa(v, '') || null : null }) },
    // Ignazio 21/12/2026: più prodotti insieme; un tocco accende o spegne quello toccato, «scelto» accanto a quelli già presi; salvato, l'elenco si riapre
    // (così si tocca subito il prodotto dopo; si chiude toccando la riga o fuori)
    quali: { voci: () => L.QUALI_PRODOTTI.map(([k, nome]) => [k, nome, x.quali.includes(k) ? 'scelto' : '']), v: null, togli: false,
      sceglie: async v => {
        if (!v) return;
        const ora = LS.righe.find(y => y.id === c.id) || c;
        await salvaDato(c, { area: L.areaDa('Prodotti', L.sceltaProdotti(L.interesseDa(ora.area).quali, v)) || null });
        const riapri = document.querySelector('#dt-quali [data-dt-apri="quali"]');
        if (riapri && riapri.onclick) riapri.onclick();
      } },
    fascia_eta: { voci: () => tutte(L.FASCE_ETA.map(y => [y, y]), c.fascia_eta), v: c.fascia_eta, sceglie: v => salvaDato(c, { fascia_eta: v || null }) },
    sesso: { voci: () => L.SESSI, v: extra && extra.sesso, sceglie: v => salvaDato(c, { sesso: v || null }) },
    lavoro: { voci: () => L.LAVORI, v: extra && extra.lavoro, sceglie: v => salvaDato(c, { lavoro: v || null }) },
    comp: { v: comp, voci: t => { const k = MB21Rubrica.compleannoDaTesto(t); if (!k || k === 'errore') return []; const d = MB21Rubrica.dataCompleanno(k); return [[d, MB21Rubrica.compleannoScritto(d)]]; },
      vuote: 'Scrivi la data: «12/3» o «12/3/2000»', sceglie: v => salvaDato(c, { compleanno: v || null }) },
    // nota 253: «Quello che so di lui/lei»
    relazione: { voci: () => L.vociRelazione(extra && extra.sesso, qcs.relazione), v: qcs.relazione, sceglie: v => salvaQuelloCheSo(c, { relazione: v }) },
    // Famiglia a scelte (Ignazio 20/12/2026): Sposato/a · Convivente · Fidanzato/a · Single · Separato/a · Vedovo/a secondo il Sesso; Figli Sì/No; Quanti solo con «Sì»
    fam_stato: { voci: () => L.vociStatoFamiglia(extra && extra.sesso), v: qcs.famiglia_stato, sceglie: v => salvaQuelloCheSo(c, { famiglia_stato: v }) },
    figli: { voci: () => L.FIGLI, v: qcs.figli, sceglie: v => salvaQuelloCheSo(c, { figli: v }) },
    figli_quanti: { voci: () => L.QUANTI_FIGLI, v: qcs.figli_quanti, sceglie: v => salvaQuelloCheSo(c, { figli_quanti: v }) },
    parla: { voci: () => L.PARLARE_LAVORO, v: qcs.lavoro, sceglie: v => salvaQuelloCheSo(c, { lavoro: v }) },
    pers: { voci: () => L.PERSONALITA.map(([k]) => [k, L.nomePersonalita(k, extra && extra.sesso), qcs.personalita.includes(k) ? (qcs.personalita[0] === k ? 'scelta · principale' : 'scelta') : '']),
      v: null, togli: false, sceglie: v => v && salvaQuelloCheSo(c, { personalita: L.sceltaPersonalita(qcs.personalita, v) }) },
    delicato: { voci: () => [['si', 'Sì'], ['no', 'No']], v: qcs.delicato === true ? 'si' : qcs.delicato === false ? 'no' : null,
      sceglie: v => salvaQuelloCheSo(c, { delicato: v === 'si' ? true : v === 'no' ? false : null }) },
    citta: { v: c.citta, libera: true, voci: t => L.cittaSuggerite(t, L.cittaFrequenti(LS.righe, c.user_id), comuniPronti),
      sceglie: async v => salvaDato(c, { citta: v ? L.cittaConProvincia(v, await leggiComuni()) : null }) },
  };
  if (q('[data-dt-scrivi="citta"]')) leggiComuni().then(cc => { comuniPronti = cc; });   // l'elenco dei comuni (~150 kB), una volta, per i suggerimenti della Località
  // la tendina aperta prende tutta la riga: la sua casella, e la cella che la contiene quando sono due voci in una (Figli e Quanti, `data-dt-cella`)
  const allarga = (f, si) => { const p = f.parentElement; if (!p) return; p.style.gridColumn = si ? '1 / -1' : ''; p.style.flexBasis = si ? '100%' : '';
    const cella = p.parentElement; if (cella && cella.hasAttribute && cella.hasAttribute('data-dt-cella')) cella.style.gridColumn = si ? '1 / -1' : ''; };
  const chiudiTutti = () => radice.querySelectorAll('[data-dt-fila]').forEach(f => { f.hidden = true; allarga(f, false); });
  radice.querySelectorAll('[data-dt-scrivi]').forEach(inp => {
    const k = inp.dataset.dtScrivi, campo = CAMPI[k], fila = q(`[data-dt-fila="${k}"]`), lista = q(`[data-dt-sugg="${k}"]`);
    if (!campo || !fila || !lista) return;
    let voci = [], acceso = 0;
    const disegna = () => {
      const t = inp.value;
      voci = typeof campo.voci === 'function' && campo.voci.length ? campo.voci(t) : L.vociScritte(campo.voci(), t);
      const togli = campo.togli !== false;
      if (togli && campo.v) voci = voci.map(y => (y[0] === campo.v ? [y[0], y[1], 'scelto'] : y));   // anche sulla città «la usi già»: si vede che è quella scelta
      if (campo.libera && t.trim()) voci = [...voci, [t.trim(), `Scrivi «${t.trim()}» così com'è`, '', 'scritta']];
      acceso = Math.min(acceso, Math.max(0, voci.length - 1));
      lista.innerHTML = voci.length ? voci.map(([v, nome, nota], i) => `<button type="button" role="option" tabindex="-1" data-dt-voce="${i}" class="${i === acceso ? 'acceso' : ''}${v === campo.v && v ? ' scelta' : ''}"><span>${esc(nome)}</span>${nota ? `<small>${esc(nota)}</small>` : ''}</button>`).join('')
        : `<div class="dt-sugg-vuoto">${esc(campo.vuote || 'Nessuna voce: prova con altre lettere')}</div>`;
      lista.querySelectorAll('[data-dt-voce]').forEach(b => { b.onclick = () => scegli(Number(b.dataset.dtVoce)); });
    };
    // la voce già scelta, toccata di nuovo, toglie la scelta (non la riga «Scrivi … così com'è» della Località); con Invio no (dal controllo: un Invio di
    // troppo sulla voce accesa non deve cancellare), la scelta resta com'è
    const scegli = (i, tocco = true) => { const v = voci[i]; chiudiTutti(); if (!v) return; const stessa = campo.togli !== false && campo.v && v[0] === campo.v && !v[3];
      if (stessa && !tocco) return; return campo.sceglie(stessa ? null : v[0] || null); };
    inp.oninput = () => { acceso = 0; disegna(); };
    inp.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (e.preventDefault) e.preventDefault(); acceso = (acceso + (e.key === 'ArrowDown' ? 1 : -1) + voci.length) % Math.max(1, voci.length); disegna(); }
      else if (e.key === 'Enter') { if (e.preventDefault) e.preventDefault(); if (voci.length) return scegli(acceso, false); }
      else if (e.key === 'Escape') chiudiTutti();
    };
    inp.onblur = () => setTimeout(() => { if (document.activeElement !== inp) { fila.hidden = true; allarga(fila, false); } }, 200);   // il tocco su una voce arriva prima
    const apri = radice.querySelector(`[data-dt-apri="${k}"]`);
    if (apri) apri.onclick = () => {
      const era = !fila.hidden;
      chiudiTutti();
      if (era) return;
      fila.hidden = false;
      allarga(fila, true);
      inp.value = ''; acceso = 0; disegna(); inp.focus();
    };
    // Nota Pagine 175 (Ignazio 02/11: «se attraverso la tab si arrivava alla voce e si iniziava a scrivere, iniziava la tendina»): sulla scelta raggiunta col
    // Tab basta scrivere: si apre il campo con quel tasto già scritto e le voci; le voci non prendono il Tab (tabindex -1), quindi un altro Tab passa al campo dopo
    if (apri) apri.onkeydown = e => {
      if (!e.key || e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.preventDefault) e.preventDefault();
      if (fila.hidden) apri.onclick();
      inp.value = e.key; acceso = 0; disegna(); inp.focus();
    };
    if (k === 'cat' && LS.dopoCategoria) { fila.hidden = false; allarga(fila, true); disegna(); }   // S5c: già aperta
  });
  // «Cliente con account» (V4, nota 080): Sì/No e «Dal» (mai nel futuro), letto una volta (accountDi, lo stesso della testata)
  if (q('#dt-account')) accountDi(c).then(dal => {
    const posto = document.getElementById('dt-account');
    if (dal === undefined || !posto || LS.contatto !== c) return;
    posto.innerHTML = `<small>Cliente con account</small><div class="dt-pil"><button type="button" data-acc="si" class="${dal ? 'si' : ''}">Sì</button><button type="button" data-acc="no" class="${dal ? '' : 'si'}">No</button></div>
      ${dal ? `<div style="margin-top:8px"><small>Dal</small><input type="date" data-acc-dal value="${esc(dal)}" max="${MB21Coda.oggiRoma()}"></div>
      <div class="vn-aiuto">Ordina dal suo account quando vuole: nessuna telefonata di riordino.</div>` : ''}`;   // nota 258: la frase solo con «Sì»
    posto.querySelectorAll('[data-acc]').forEach(x => { x.onclick = () => {
      const si = x.dataset.acc === 'si';
      if (si === !!dal) return;
      return salvaDato(c, { account_cliente_dal: si ? MB21Coda.oggiRoma() : null });
    }; });
    const d = posto.querySelector('[data-acc-dal]');
    if (d) d.onchange = () => {
      if (!d.value || d.value === dal) return;
      if (d.value > MB21Coda.oggiRoma()) { d.value = dal; return mostraToast('Cliente con account: la data «dal» non può essere nel futuro'); }
      return salvaDato(c, { account_cliente_dal: d.value });
    };
  });
  const el = q('#dt-elimina');
  if (el) el.onclick = () => elimina(c);   // «Elimina» (prima in fondo a Modifica): stessa funzione dei tre puntini
}

// La frase della domanda quando cambia la categoria: cosa succede, a parole (le stesse cose di prima, nota 094 M1)
function fraseCategoria(c, nuova) {
  const nome = MB21Lista.nomeCategoria;
  if (nuova === 'Archiviato') return `${c.nome} va negli Archiviati: le azioni da fare escono dall'Agenda. Si ripristina quando vuoi.`;
  if (c.categoria === 'Archiviato') return `${c.nome} torna nella Lista: tornano le azioni da fare e il giorno in cui risentirlo.`;
  if (!c.categoria) return `${c.nome} entra nella Lista come ${nome(nuova)}: lo risenti da domani.`;
  return `${c.nome} passa da ${nome(c.categoria)} a ${nome(nuova)}.`;
}

// Un campo della sezione Dati salvato (salvaContatto) con «Salvato · Annulla»; Annulla rimette com'era. Nome, telefono e categoria cambiano anche la
// testata: si ridisegna la scheda; gli altri campi restano come sono scritti (niente letture in più).
async function salvaDato(c, cambi) {
  if (soloGuardo()) return;
  c = LS.righe.find(x => x.id === c.id) || c;   // la riga com'è adesso (dopo un salvataggio la copia del tocco è vecchia)
  const ex = LS.datiExtra && LS.datiExtra.id === c.id ? LS.datiExtra : {};
  const vecchio = k => (k === 'account_cliente_dal' ? (LS.account && LS.account.id === c.id ? LS.account.dal : null) : ['compleanno', 'sesso', 'lavoro', 'quello_che_so'].includes(k) ? ex[k] || null : c[k] ?? null);
  const prima = Object.fromEntries(Object.keys(cambi).map(k => [k, vecchio(k)]));
  if (Object.keys(cambi).every(k => JSON.stringify(cambi[k] ?? null) === JSON.stringify(prima[k]))) return;   // nota 253: anche «Quello che so» (un oggetto)
  const r = await salvaContatto(c, cambi);
  if (r.annullato || r.errore) {   // «Salvo lo stesso?» → no, o niente rete: la scheda torna com'è salvata
    if (r.errore) mostraToast(r.errore === 'categoria' ? 'Dati salvati, la categoria no: riprova.' : 'Non salvato: controlla la connessione e riprova.');
    return dopoDato(c, cambi, true);
  }
  const ora = LS.righe.find(x => x.id === c.id) || c;
  if (r.archiviare) mostraToast(`${ora.nome} spostato in Archiviati · le azioni da fare escono dall'Agenda`, () => ripristina({ id: c.id, nome: ora.nome }));
  else if (r.ripristinare) mostraToast(`${ora.nome} ripristinato`);
  else mostraToast('Salvato', r.catalogo ? undefined : async () => {
    // nota 162: con la freccia si può annullare anche dopo un po': solo se i campi della Lista sono ancora quelli salvati qui
    const chiavi = Object.keys(cambi).filter(k => k in c);
    if (chiavi.length) {
      const { data: ora2, error: e1 } = await dbq('dato adesso', supa.from('contatti').select(chiavi.join(', ')).eq('id', c.id).maybeSingle());
      if (e1) return mostraToast('Non annullato: riprova.');
      if (!ora2 || chiavi.some(k => (ora2[k] ?? null) !== (cambi[k] ?? null))) return mostraToast('Non si può annullare: nel frattempo è cambiato.');
    }
    const s = await salvaContatto(LS.righe.find(x => x.id === c.id) || c, prima, { senzaDoppioni: true });
    if (s.errore) mostraToast('Non annullato: riprova.');
    await dopoDato(c, prima, true);
    if (s.errore) return false;
  }, () => salvaDato(c, cambi));
  await dopoDato(c, cambi);
  if (r.invito) domandaInvito({ ...ora });
  if ('categoria' in cambi && LS.dopoCategoria === 'azione' && MB21Agenda.tipiPer(ora.categoria).length && LS.contatto && LS.contatto.id === c.id) { LS.dopoCategoria = null; azionePiu(); }
}
// dopo un salvataggio (o un «Annulla»): la copia in memoria e la sezione com'è adesso
async function dopoDato(c, cambi, rileggi = false) {
  if (rileggi) await aggiornaRiga(c.id);
  if (LS.datiExtra && LS.datiExtra.id === c.id) for (const k of ['compleanno', 'sesso', 'lavoro', 'quello_che_so']) if (k in cambi) LS.datiExtra[k] = cambi[k];
  if ('quello_che_so' in cambi) LS.promptDati = null;   // nota 253: anche dopo «Annulla» il prompt si rilegge
  if ('account_cliente_dal' in cambi) LS.account = { id: c.id, dal: cambi.account_cliente_dal ?? null };
  if (!LS.contatto || LS.contatto.id !== c.id) return;
  LS.contatto = LS.righe.find(x => x.id === c.id) || LS.contatto;
  const chiavi = Object.keys(cambi);
  if (rileggi || chiavi.some(k => ['nome', 'telefono', 'categoria'].includes(k))) return disegnaScheda();
  // scritti sul posto: restano come sono. Nota Pagine 177 (Ignazio 02/11: «scrivo la località e poi faccio Invio, mi rimane sul vecchio nome»): dalla 174 Località
  // e Compleanno sono scelte (la pastiglia col valore), quindi si ridisegnano come le altre scelte; qui restano solo i campi scritti
  if (chiavi.every(k => ['referral_di', 'note', 'professione'].includes(k))) {
    for (const k of chiavi) { const el = document.querySelector(`#dati-riquadro [data-dt="${k}"]`); if (el && el !== document.activeElement) { el.value = LS.contatto[k] || ''; if (el.tagName === 'TEXTAREA') allungaNota(el, document.querySelector(`#dati-riquadro [data-dt-conta="${k}"]`)); const m = document.querySelector(`#dati-riquadro [data-dt-mostra="${k}"]`); if (m && el.value) m.innerHTML = esc(el.value); } }   // nota 241: la nota si rifà alta quanto il testo
    return;
  }
  disegnaDati(LS.contatto, LS.datiExtra && LS.datiExtra.id === c.id ? LS.datiExtra : null);
  if ('account_cliente_dal' in cambi) mostraAccountCliente(LS.contatto);
}

// Copia il codice negli appunti; se il telefono non lo lascia fare, il codice resta scritto nel messaggio (si legge e si scrive a mano)
async function copiaCodice(codice) {
  try { await navigator.clipboard.writeText(codice); mostraToast(`Codice ${codice} copiato`); }
  catch (e) { mostraToast(`Codice Amway: ${codice}`); }
}

// Compleanno (cantiere 30, Ignazio 18/09: «domani potremmo mandare messaggi di auguri»), sesso e lavoro (cantiere 40): la vista della Lista
// non li ha, si leggono da `contatti` quando si apre «Dati», come la coppia. Senza rete restano fuori.
// Nota Pagine 091 (b), Ignazio 25/10: anche «Contatti fatti» (prima la vista lo contava per ogni nome a ogni lettura della Lista: per l'Admin ~8.300 conti);
// la stessa regola della vista di prima e di Report e Griglia: telefonate con un esito in cui si è parlato (No Risposta e Telefono spento no, Riordino solo se fatto).
const contaContattiFatti = id => dbq('contatti fatti', supa.from('azioni').select('id', { count: 'exact', head: true }).eq('contatto_id', id).eq('tipo_azione', 'Contatto')
  .not('esito', 'is', null).not('esito', 'in', '("No Risposta","Telefono spento")').or('esito.neq.Riordino,completata.is.true'));
async function datiPersonaExtra(c) {
  const [{ data, error }, fatti] = await Promise.all([
    dbq('dati personali', supa.from('contatti').select('compleanno, sesso, lavoro, codice_amway, quello_che_so').eq('id', c.id).maybeSingle()),   // + il codice Amway (nota 031), «Quello che so» (nota 253)
    contaContattiFatti(c.id),
  ]);
  if (error || !data || LS.contatto !== c || LS.sezione !== 'dati') return;
  LS.datiExtra = { id: c.id, ...data, ...(fatti.error || fatti.count == null ? {} : { contatti_fatti: fatti.count }) };
  disegnaDati(c, LS.datiExtra);
}

// Coppia (cantiere 18, Ignazio 16/09): marito, moglie o compagno/a per qualsiasi contatto.
// Scheda della lista collegata nei due sensi (`collega_compagno`) oppure nome e telefono a mano.
// Con la scheda collegata i Segni Vitali della coppia valgono per tutte e due.
async function riquadroCoppia(c) {
  let SV;
  try { SV = await segniDellaScheda(c); } catch (e) { return; }
  const box = document.getElementById('coppia');
  if (!box || LS.contatto !== c || LS.sezione !== 'dati') return;
  const a = SV.ana;
  const chi = SV.compagno
    ? `<button class="sv-link" id="cp-apri">${esc(SV.compagno.nome)} ›</button>`
    : a.compagno_nome || a.compagno_telefono
      ? `<span>${esc(a.compagno_nome || '')}${a.compagno_telefono ? ` <small class="sotto">${esc(a.compagno_telefono)}</small>` : ''}</span>`
      : '<span class="sotto" style="margin:0">—</span>';
  const presente = SV.compagno || a.compagno_nome || a.compagno_telefono;
  box.innerHTML = `<div class="riquadro sv-comp"><span class="sotto" style="margin:0">Coppia con</span>${chi}
    <button class="sv-piu" id="cp-cambia">${presente ? 'Cambia' : 'Collega'}</button></div>`;

  const apri = document.getElementById('cp-apri');
  if (apri) apri.onclick = () => apriContattoDa(SV.compagno.id, LS.ritorno);

  const cambia = document.getElementById('cp-cambia');
  if (cambia) cambia.onclick = async () => {
    if (soloGuardo()) return;
    const scelta = await scegliScheda({ titolo: 'Coppia con', userId: c.user_id, escludi: c.id,
      mano: presente ? 'Non è in lista (o togli il collegamento): scrivo nome e telefono' : 'Non è in lista: scrivo nome e telefono' });
    if (!scelta) return;
    if (scelta === 'mano') {
      const v = await moduloSemplice('Coppia con (non in lista)', [
        { k: 'nome', etichetta: 'Nome e cognome (vuoto = nessuno)', tipo: 'text', valore: a.compagno_nome || '' },
        { k: 'telefono', etichetta: 'Telefono', tipo: 'tel', valore: a.compagno_telefono || '' },
      ], { persona: c });
      if (!v) return;
      if (SV.compagno) {
        const { error } = await dbq('scollega compagno', supa.rpc('collega_compagno', { p_contatto: c.id, p_compagno: null }));
        if (error) return mostraToast('Non salvato: riprova.');
      }
      const { error } = await dbq('salva compagno', supa.from('contatti')
        .update({ compagno_nome: v.nome.trim() || null, compagno_telefono: v.telefono.trim() || null }).eq('id', c.id));
      if (error) return mostraToast('Non salvato: riprova.');
      mostraToast(v.nome.trim() || v.telefono.trim() ? 'Salvato' : 'Collegamento tolto');
    } else {
      const { error } = await dbq('collega compagno', supa.rpc('collega_compagno', { p_contatto: c.id, p_compagno: scelta.id }));
      if (error) return mostraToast('Non collegato: riprova.');
      mostraToast(`Coppia con ${scelta.nome}`);
    }
    LS.sv = null; LS.svLettura = null; LS.coppie = null;   // la coppia è cambiata: si rilegge
    leggiTarghe().then(conCepPerCodice).then(t => { LS.targhe = t; }).catch(() => {});   // L8: con il CEP per codice, come la lettura intera
    riquadroCoppia(c);
    segniDellaScheda(c).then(mostraTarghe).catch(() => {});
  };
}

// Azioni della scheda col criterio di Glide (cantiere 22 lavoro 3, Ignazio 17/09): un'azione nasce «da completare»,
// si chiude con l'esito (stessi bottoni dell'Agenda, `chiudiAppuntamento` → poi «Fissa il prossimo appuntamento»),
// niente interruttore Completato a mano: completata = ha l'esito. Per correggere resta Modifica.
async function sezioneAzioni() {
  const c = LS.contatto;
  const box = document.getElementById('sezione');
  // Niente riquadro FASE (Ignazio 24/09: «residuo di Glide»): dove si è con la persona lo dice la prima card, l'ultima azione con il suo esito.
  // Un archiviato si lavora come gli altri (Ignazio 05/10 sera: «si possono servire»): è solo fuori dalla Lista senza ricerca e dalla coda.
  const piuHtml = '<button class="primario piu-sezione" id="azione-piu">' + ic('piu') + ' Nuova azione</button>';
  if (!LS.azioni) {
    box.innerHTML = piuHtml + '<div class="vuoto">Carico le azioni…</div>';   // solo alla prima lettura: aprire una riga (S3) non fa saltare la pagina
    // anche le azioni in cui questo contatto ha portato qualcuno (portato_da), con il nome dell'altra persona
    const { data, error } = await dbq('lettura azioni', supa.from('azioni')
      .select('id, user_id, contatto_id, portato_da, categoria, tipo_azione, modalita, esito, area, ospite, note, inizio, fine, completata, data_scelta, riflessione, creato_il, contatti(nome)')
      .or(`contatto_id.eq.${c.id},portato_da.eq.${c.id}`).order('inizio', { ascending: false, nullsFirst: false }));
    if (error) { box.innerHTML = piuHtml + '<div class="avviso">Non riesco a caricare le azioni.</div>'; return; }
    LS.azioni = await aggiungiPortatoDa(data.filter(a => a.portato_da !== c.id || a.contatto_id !== c.id));
  }
  if (!COACH_YES) LS.note = [];   // S6: coach spento (conformità): niente righe gialle e nessuna lettura; le note restano nel database
  else if (!LS.note) {   // le note del coach, tra le azioni (S6); se l'elenco Coach Yes già letto dice che non ce ne sono, niente lettura
    if (typeof CY !== 'undefined' && CY.letta && CY.di === c.user_id && !CY.ids.has(c.id)) LS.note = [];
    else {
      const { data, error } = await dbq('lettura note', supa.from('coach_note')
        .select('id, tipo_azione, testo, scritta_il').eq('contatto_id', c.id).eq('user_id', c.user_id).order('scritta_il', { ascending: false }));
      LS.note = error ? null : data;
    }
  }
  const risposte = await leggiRisposte(c);   // nota 235: le risposte di Claude, card tra le azioni al loro posto per data
  if (LS.sezione !== 'azioni' && LS.sezione !== 'coach') return;
  // il promemoria «Ti eri detto…» (cantiere 42): dalle azioni appena lette, lo stesso riquadro di MB Plan e della coda,
  // dentro l'azione ancora da completare (Ignazio 24/09: «aggiungilo anche nella scheda»)
  RICORDI[c.id] = MB21Coach.ricordi(LS.azioni.filter(a => a.contatto_id === c.id))[c.id] || null;
  PRIME_VOLTE[c.id] = !LS.azioni.some(a => a.contatto_id === c.id && a.esito);   // mai chiamato: la riga di preparazione prima della prima telefonata
  await batteriaCoach('preparazione_incontro');
  // Card stretta (Ignazio 24/09, «nel telefono è tutto molto lungo»): riga 1 tipo · modalità con la data a destra, riga 2 area · esito · nota.
  // Azione già chiusa: il blocco degli esiti resta vuoto e «Cambia esito» sta nella riga dei comandi; al tocco il blocco si apre lì sopra.
  // S6: l'azione chiusa aperta al tocco ha la ⌃ per richiuderla dentro la card, accanto alla data (niente più riga del titolo sopra)
  // Nota Pagine 131 (Ignazio 28/10, «ok»: «io metterei la data sempre come prima cosa»): anche nella card aperta la data viene per prima, piccola come nelle righe
  // Nota Pagine 144 (Ignazio 29/10): un'azione che aspetta l'esito (anche il PM «Fatto» col risultato da dare) resta una card aperta, senza ⌃
  const daDare = a => a.contatto_id === c.id && MB21Agenda.esitoDaDare(a, FATTO_APERTO.has(a.id));
  const testa = (titolo, a) => `<div class="testa"><div class="t"><small class="az-data">${esc(MB21Lista.data(a.inizio, true))}</small>${titolo}</div><div class="q">${a.esito && !daDare(a) ? `<button class="az-su" data-az-apri="${esc(a.id)}" aria-label="Richiudi">⌃</button>` : ''}</div></div>`;
  const dettagli = parti => { const p = parti.filter(Boolean); return p.length ? `<div class="s">${p.join(' · ')}</div>` : ''; };
  const link = (attr, id, testo, rosso) => `<button class="link" ${attr}="${esc(id)}"${rosso ? ' style="color:var(--rosso)"' : ''}>${testo}</button>`;
  // Verifica Scheda contatto S3 (Ignazio 22/10): un'azione già chiusa (con l'esito) è UNA riga «data · tipo · esito ›»; al tocco si apre
  // la card di sempre (Modifica, Elimina, Cambia esito, note), con la ⌃ dentro (S6). L'azione ancora da fare resta aperta.
  const rigaChiusa = a => {
    const tipo = a.contatto_id !== c.id ? `Ha portato ${a.contatti ? a.contatti.nome : '—'}` : [a.tipo_azione, a.modalita].filter(Boolean).join(' · ');
    return `<button class="azione az-riga" data-az-apri="${esc(a.id)}"><small>${esc(MB21Lista.data(a.inizio, true))}</small>`
      + `<span>${esc([tipo, a.esito ? MB21Agenda.nomePasso(a.esito) : ''].filter(Boolean).join(' · '))}</span><em>›</em></button>`;
  };
  // S6 (Ignazio 22/10): ogni nota del coach è una riga gialla «Coach Yes · tipo ›» in mezzo alle azioni, al suo posto per data (scritta_il)
  const rigaNota = n => `<button class="azione az-riga az-coach" data-nota="${esc(n.id)}"><small>${esc(MB21Lista.data(n.scritta_il, true))}</small>`
    + `<span>Coach Yes · ${esc(n.tipo_azione || 'Nota')}</span><em>›</em></button>`;
  const cardClaude = r => `<div class="azione az-claude"><div class="testa"><div class="t"><small class="az-data">${esc(MB21Lista.data(r.creata_il, true))}</small>✦ Claude · ${esc(r.prompt_titolo)}</div></div>`
    + `<div class="s">${esc(MB21Lista.inBreve(r.testo))}</div><div class="comandi">${link('data-claude-leggi', r.id, 'Leggi tutto')}${soloLettura() ? '' : link('data-claude-elimina', r.id, 'Elimina', true)}</div></div>`;
  const voci = MB21Lista.azioniENote(LS.azioni, [...(LS.note || []), ...risposte.map(r => ({ claude: r, scritta_il: r.creata_il }))]);
  box.innerHTML = piuHtml + (LS.note === null ? '<div class="avviso">Non riesco a caricare le note del coach.</div>' : '')
    + (voci.length ? `<div class="arancio ${classeCat(c.categoria)}">${voci.map(v => v.nota ? (v.nota.claude ? cardClaude(v.nota.claude) : rigaNota(v.nota))
      : v.azione.esito && !daDare(v.azione) && LS.azAperta !== v.azione.id ? rigaChiusa(v.azione) : cardAzione(v.azione)).join('')}</div>` : '<div class="vuoto">Nessuna azione.</div>');
  function cardAzione(a) {
    if (a.contatto_id !== c.id) return `
    <div class="azione">
      ${testa(`${ic('squadra')} Ha portato ${esc(a.contatti ? a.contatti.nome : '—')}`, a)}
      ${dettagli([esc(a.tipo_azione || ''), esc(a.modalita || ''), a.esito ? `<b>${esc(MB21Agenda.nomePasso(a.esito))}</b>` : ''])}
      <div class="comandi"><span class="stato-az"></span>${link('data-modifica-azione', a.id, 'Modifica')}</div>
    </div>`;
    const blocco = bloccoEsiti(a, c.categoria);
    const chiusa = blocco.includes('data-apri-esiti');
    return `
    <div class="azione">
      ${testa(esc([a.tipo_azione, a.modalita].filter(Boolean).join(' · ')), a)}
      ${dettagli([esc(a.area || ''), a.esito ? `<b>${esc(MB21Agenda.nomePasso(a.esito))}</b>` : '', esc(a.note || '')])}
      ${a.ospite ? `<div class="s">Ospite: ${esc(a.ospite)}</div>` : ''}
      ${a.portatoNome && a.portato_da !== c.id ? `<div class="s">${rigaPortato(a.portatoNome)}</div>` : ''}
      ${a.esito ? '' : ricordoHtml(c.id, c.nome)}
      ${a.esito || a.tipo_azione !== 'Contatto' || (a.modalita && a.modalita !== 'Telefonata') ? preparaPresentazioneHtml(a) : preparaChiamataHtml(c.id)}
      ${chiusa ? `<div class="blocco-esiti" data-blocco="${esc(a.id)}"></div>` : blocco}
      <div class="comandi">${statoAzione(a)}${chiusa ? link('data-cambia-esito', a.id, 'Cambia esito') : ''}${MB21Agenda.eConsegna(a) ? '' : link('data-modifica-azione', a.id, 'Modifica')}${link('data-elimina-azione', a.id, 'Elimina', true)}</div>
    </div>`;
  }
  box.querySelectorAll('[data-nota]').forEach(b => b.onclick = () => leggiNota(LS.note.find(n => n.id === b.dataset.nota), quandoNota));
  box.querySelectorAll('[data-claude-leggi]').forEach(b => b.onclick = () => leggiRisposta(risposte.find(r => r.id === b.dataset.claudeLeggi)));
  box.querySelectorAll('[data-claude-elimina]').forEach(b => b.onclick = () => eliminaRisposta(risposte.find(r => r.id === b.dataset.claudeElimina)));
  box.querySelectorAll('[data-az-apri]').forEach(b => b.onclick = () => { LS.azAperta = LS.azAperta === b.dataset.azApri ? null : b.dataset.azApri; sezioneAzioni(); });
  const piu = document.getElementById('azione-piu');
  if (piu) piu.onclick = azionePiu;
  const dopo = async () => { LS.azioni = null; await ricaricaERidisegna(); };
  // nota 144: dopo un esito si torna alla stessa azione (un PM del 2021 sta in fondo all'elenco): se aspetta ancora il risultato la si porta in vista
  const dopoDi = id => async () => { LS.azScorri = id; await dopo(); };
  const collega = div => collegaEsiti(div, LS.azioni.find(x => x.id === div.dataset.blocco), c, dopoDi(div.dataset.blocco));
  box.querySelectorAll('.blocco-esiti[data-blocco]').forEach(collega);
  box.querySelectorAll('[data-cambia-esito]').forEach(b => b.onclick = () => {   // stesso blocco dell'Agenda, aperto sul posto
    const a = LS.azioni.find(x => x.id === b.dataset.cambiaEsito);
    const vuoto = box.querySelector(`.blocco-esiti[data-blocco="${a.id}"]`);
    if (!vuoto) return;
    vuoto.outerHTML = bloccoEsiti(a, c.categoria, true);
    b.remove();
    collega(box.querySelector(`.blocco-esiti[data-blocco="${a.id}"]`));
  });
  box.querySelectorAll('[data-modifica-azione]').forEach(b => b.onclick = () => foglioAzione(b.dataset.modificaAzione, { dopo: async () => { LS.azioni = null; await ricaricaERidisegna(); } }));
  box.querySelectorAll('[data-elimina-azione]').forEach(b => b.onclick = () => { if (!soloGuardo()) eliminaAppuntamento(LS.azioni.find(x => x.id === b.dataset.eliminaAzione), dopo); });
  if (LS.azScorri) {   // nota 144: l'azione appena toccata, se aspetta ancora il risultato, si porta in vista
    const az = LS.azioni.find(x => x.id === LS.azScorri), qui = az && daDare(az) ? box.querySelector(`.blocco-esiti[data-blocco="${az.id}"]`) : null;
    LS.azScorri = null;
    if (qui && qui.scrollIntoView) qui.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

// «＋ Nuova azione» (Ignazio 17/09, allora «Azione +»): apre subito «Nuovo appuntamento» con la persona già scelta e tutti i tipi della sua categoria.
// Gli esiti rapidi della coda restano in Dashboard.
async function azionePiu() {
  if (soloGuardo()) return;
  const c = LS.contatto;
  // S5c (nota Pagine 072, Ignazio 22/10: «se non hai dati, bisogna partire dai dati e dalla categoria; eventualmente poi azioni»): senza categoria
  // si apre la sezione Dati con la categoria da scegliere (nota 160; prima «Modifica»); scelta una categoria, prosegue da sola con «Nuova azione». Senza: niente.
  if (!MB21Agenda.tipiPer(c.categoria).length) return apriModulo(c, { poiAzione: true });
  // S6 (Ignazio 22/10: la nota del coach di solito viene prima dell'azione): la prima scelta è «Nota del coach», poi i tipi di sempre
  if (COACH_YES) {
    const v = await sceltaDa('Nuova azione', [{ id: 'nota', etichetta: 'Nota del coach (prima dell\'azione)', icona: 'libro' },
      { id: 'azione', etichetta: 'Telefonata, Piano Marketing, Follow Up…', icona: 'agenda' }]);
    if (!v) return;
    if (v.id === 'nota') return notaCoach(null);
  }
  const creato = await nuovoAppuntamento({ contatto: { id: c.id, nome: c.nome, categoria: c.categoria }, resta: true });
  if (!creato) return;
  LS.azioni = null;
  await ricaricaERidisegna();
  tracciaDiApertura(creato, c, null);   // un Piano Marketing a un candidato: «Hai condiviso la traccia di apertura?» (01/10)
  mostraToast(MB21Agenda.avvisoFissato(creato), async () => {   // una telefonata scelta a mano (nota 012): «in coda», non «fissato»
    await dbqAvvisa('annulla nuovo', supa.from('azioni').delete().eq('id', creato.id), 'Annullamento non riuscito: controlla la connessione e riprova.');
    LS.azioni = null;
    await ricaricaERidisegna();
  });
}

const TIPI_COACH = ['Contatto', 'Piano Marketing', 'Follow Up', 'Appuntamento', 'Counseling', 'Avvio', 'Consulenza PRD'];

// Le note del coach (S4, poi S6 Ignazio 22/10): righe gialle tra le azioni; si scrivono da «+ Nuova azione» → «Nota del coach». Il segno Coach Yes
// accanto al nome (coda, Agenda) apre il suo foglio come prima (foglioCoachYes in index.html). Tutto dietro COACH_YES (index.html).
const quandoNota = iso => new Date(iso).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function leggiNota(n, quando) {
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto mc">
    <div class="mc-testa ${classeCat(LS.contatto && LS.contatto.categoria)}"><span class="ts-pastiglia">${ic('libro')}</span>
      <div><small>Nota del Coach</small><b>${esc(quando(n.scritta_il))}</b></div>
      <button id="chiudi" aria-label="Chiudi">${ic('chiudi')}</button></div>
    <div class="riquadro mc-g" style="margin-top:14px">
      ${n.tipo_azione ? `<p class="sotto" style="margin:0 0 8px">${esc(n.tipo_azione)}</p>` : ''}
      <div class="testo-nota">${typeof testoConTag === 'function' ? testoConTag(n.testo) : esc(n.testo)}</div></div>
    ${soloGuardo() ? '' : `<button class="link elimina-qui" id="elimina-nota">${ic('elimina')} Elimina nota</button>`}
    <div class="mc-fondo"><button class="link" id="chiudi2">Chiudi</button><button class="primario" id="modifica-nota">Modifica</button></div>
  </div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = e => { if (e.target === velo) chiudi(); };
  velo.querySelector('#chiudi').onclick = chiudi;
  velo.querySelector('#chiudi2').onclick = chiudi;
  velo.querySelector('#modifica-nota').onclick = () => { chiudi(); notaCoach(n); };
  const el = velo.querySelector('#elimina-nota');
  if (el) el.onclick = () => { chiudi(); eliminaNota(n); };
}

// Nota Pagine 033 (feedback di Fiammetta, 06/10/2026): la nota del Coach si cancella, dalla lettura o da «Modifica nota», dopo una conferma
async function eliminaNota(n) {
  if (soloGuardo()) return;
  if (!await chiediConferma('Eliminare questa nota?', 'Non si può tornare indietro.', 'Elimina', true)) return;
  const { error } = await dbq('elimina nota coach', supa.from('coach_note').delete().eq('id', n.id));
  if (error) return mostraToast('Non eliminata: riprova.');
  LS.note = null;
  if (typeof CY !== 'undefined') CY.letta = 0;   // il segnale Coach Yes sparisce se era l'ultima
  mostraToast('Nota eliminata.');
  disegnaScheda();
}

async function notaCoach(n) {
  if (soloGuardo()) return;
  const valori = await moduloSemplice(n ? 'Modifica nota' : 'Nuova nota Coach', [
    { k: 'tipo', etichetta: 'Tipo di azione', tipo: 'select', opzioni: TIPI_COACH, valore: n ? n.tipo_azione : 'Contatto' },
    { k: 'testo', etichetta: 'Testo', tipo: 'textarea', valore: n ? n.testo : '', obbligatorio: true, manca: 'Scrivi la nota', righe: 10 },
  ], { persona: LS.contatto, ...(n ? { elimina: 'Elimina nota' } : {}) });
  if (!valori) return;
  if (valori === 'elimina') return eliminaNota(n);
  const riga = { tipo_azione: valori.tipo, testo: valori.testo.trim() };
  const q = n ? supa.from('coach_note').update(riga).eq('id', n.id)
    : supa.from('coach_note').insert({ ...riga, contatto_id: LS.contatto.id, user_id: LS.contatto.user_id });
  const { error } = await dbq('nota coach', q);
  if (error) return mostraToast('Non salvata: riprova.');
  LS.note = null;
  if (typeof CY !== 'undefined') CY.letta = 0;   // nota 001: il segnale Coach Yes si rilegge
  disegnaScheda();
}

function sezioneOnboarding() {
  const c = LS.contatto;
  const box = document.getElementById('sezione');
  const fermo = false;   // fino al 05/10 un archiviato aveva l'Avvio bloccato; ora si lavora come gli altri
  const disegna = () => {
    const { fatti, totale } = MB21Lista.contatoreOnboarding(c);
    const prossimo = MB21Lista.prossimoPasso(c), a = LS.avvio && LS.avvio.id === c.id ? LS.avvio : null;
    const perche = Object.fromEntries(MB21Lista.proposteAvvio(c, a && a.sa).map(p => [p.col, p.perche]));   // l'app propone, chi spunta decide
    const entrato = a && a.ingresso ? `Ingresso in Amway: ${MB21Lista.data(a.ingresso)} · ${MB21Lista.entratoDa(a.ingresso, MB21Coda.oggiRoma())}` : '';
    box.innerHTML = `
      <div class="riquadro"><div style="display:flex;justify-content:space-between;font-weight:700">
        <span>Passi di base per il successo</span><span id="conta-onb">${fatti}/${totale}</span></div>
        <div class="barra"><div style="width:${Math.round(fatti / totale * 100)}%"></div></div>
        <div class="avvio-prossimo">${prossimo ? `${ic('prossimo')} Prossimo passo: <b>${esc(prossimo.nome)}</b> <small>${esc(prossimo.descr)}</small>` : ic('complimenti') + ' Tutti i passi sono fatti'}</div>
        ${entrato ? `<div class="sotto" style="margin:4px 0 0">${esc(entrato)}</div>` : ''}</div>
      ${a && a.altra ? `<div class="avviso">Per «Partner da avviare» vale la scheda nella lista di <b>${esc(a.altra.lista || 'un upline')}</b> (lo sponsor, seguendo la mappa Amway): i passi segnati qui lì non si vedono.
        ${a.altra.mia ? '<button class="link" id="avvio-altra" style="display:block;padding:6px 0 0">Apri quella scheda ›</button>' : ''}</div>` : ''}
      <div class="riquadro">${MB21Lista.PASSI_ONBOARDING.map(([col, nome, descr]) => `
        <label class="interruttore"><span><b>${esc(nome)}</b><small>${esc(descr)}</small>${col === 'onb_sogno' && a ? percheIniziareHtml(a.perche) : ''}${perche[col] ? `<small class="avvio-proposta">${ic('propone')} L'app propone: ${esc(perche[col])}</small>` : ''}</span>
          <input type="checkbox" data-passo="${col}" ${c[col] ? 'checked' : ''} ${fermo ? 'disabled' : ''}></label>`).join('')}
      </div>
      ${fermo || !a ? '' : a.concluso
        ? `<div class="riquadro"><b>${ic('fatto')} Avvio concluso il ${MB21Lista.data(a.concluso)}</b>
            <div class="sotto" style="margin:4px 0 8px">Non è più tra i partner da avviare. I passi restano qui.</div>
            <button class="link" id="avvio-riapri" style="padding:0">Riapri l'avvio</button></div>`
        : a.pausa
        ? `<div class="riquadro"><b>${ic('pausa')} Avvio in pausa dal ${MB21Lista.data(a.pausa)}</b>
            <div class="sotto" style="margin:4px 0 8px">Fermo per ora: non è tra i partner da avviare, lo ritrovi in fondo a quella pagina. I passi restano qui.</div>
            <button class="link" id="avvio-riprendi" style="padding:0">${ic('riprendi')} Riprendi l'avvio</button>
            ${MB21Lista.pausaLunga({ avvio_in_pausa_dal: a.pausa }, MB21Coda.oggiRoma()) ? `<div class="sotto" style="margin:10px 0 4px">In pausa da più di un anno: alla ripresa l'avvio si rifà da capo.</div>
              <button class="link" id="avvio-dacapo" style="padding:0">${ic('aggiorna')} Riprendi da capo (i 14 passi tornano da fare)</button>` : ''}</div>`
        : `<div class="riquadro"><button class="primario" id="avvio-concludi">${ic('fatto')} Avvio concluso</button>
            <div class="sotto" style="margin:8px 0 12px">Quando il partner cammina da solo: la riga in alto diventa «${ic('fatto')} Avvio concluso». Si può sempre riaprire.</div>
            <button class="link" id="avvio-pausa" style="padding:0">${ic('pausa')} Metti in pausa</button>
            <div class="sotto" style="margin:4px 0 0">Se per ora è fermo: esce dai partner da avviare finché non lo riprendi. Chi si è ritirato davvero cambia categoria nei «Dati».</div></div>`}`;
    // campo: 'concluso' (avvio_concluso_il) o 'pausa' (avvio_in_pausa_dal); giorno vuoto = riaperto / ripreso
    const segna = async (campo, giorno) => {
      if (soloGuardo()) return;
      const colonna = campo === 'pausa' ? 'avvio_in_pausa_dal' : 'avvio_concluso_il';
      const { error } = await dbq('avvio ' + campo, supa.from('contatti').update({ [colonna]: giorno }).eq('id', c.id));
      if (error) return mostraToast('Non salvato: riprova.');
      LS.avvio = { ...LS.avvio, [campo]: giorno };
      if (giorno) LS.sezione = MB21Lista.sezioneIniziale(c);
      disegnaScheda();
      const cosa = campo === 'pausa' ? (giorno ? 'in pausa' : 'ripreso') : (giorno ? 'concluso' : 'riaperto');
      mostraToast(`Avvio di ${c.nome} ${cosa}`, giorno ? () => segna(campo, null) : null);
    };
    const altraScheda = document.getElementById('avvio-altra');
    if (altraScheda) altraScheda.onclick = async () => {
      await apriContattoDa(a.altra.id, LS.ritorno);
      if (LS.contatto && LS.contatto.id === a.altra.id) { LS.sezione = 'onboarding'; disegnaScheda(); }
    };
    const concludi = document.getElementById('avvio-concludi'), riapri = document.getElementById('avvio-riapri');
    if (concludi) concludi.onclick = () => segna('concluso', MB21Coda.oggiRoma());
    if (riapri) riapri.onclick = () => segna('concluso', null);
    const pausa = document.getElementById('avvio-pausa'), riprendi = document.getElementById('avvio-riprendi');
    if (pausa) pausa.onclick = () => segna('pausa', MB21Coda.oggiRoma());
    if (riprendi) riprendi.onclick = () => segna('pausa', null);
    // Riprendi da capo (pausa di più di un anno): toglie la pausa e spegne i 14 passi; Annulla rimette tutto com'era
    const dacapo = document.getElementById('avvio-dacapo');
    if (dacapo) dacapo.onclick = async () => {
      if (soloGuardo()) return;
      const prima = { avvio_in_pausa_dal: a.pausa, ...Object.fromEntries(MB21Lista.PASSI_ONBOARDING.map(([col]) => [col, c[col] === true])) };
      const metti = async (campi, annulla) => {
        const { error } = await dbq('avvio da capo', supa.from('contatti').update(campi).eq('id', c.id));
        if (error) return mostraToast('Non salvato: riprova.');
        const { avvio_in_pausa_dal, ...passi } = campi;
        Object.assign(c, passi);
        const riga = LS.righe.find(x => x.id === c.id);
        if (riga) Object.assign(riga, passi);
        LS.avvio = { ...LS.avvio, pausa: avvio_in_pausa_dal };
        disegnaScheda();
        mostraToast(annulla ? `Avvio di ${c.nome} ripreso da capo: 14 passi da fare` : `Avvio di ${c.nome}: rimesso com'era`, annulla ? () => metti(prima, false) : null);
      };
      metti({ avvio_in_pausa_dal: null, ...MB21Lista.PASSI_SPENTI() }, true);
    };
    box.querySelectorAll('[data-passo]').forEach(i => i.onchange = async () => {
      if (soloGuardo()) { i.checked = !i.checked; return; }
      const col = i.dataset.passo;
      const { error } = await dbq('onboarding', supa.from('contatti').update({ [col]: i.checked }).eq('id', c.id));
      if (error) { i.checked = !i.checked; return mostraToast('Non salvato: riprova.'); }
      c[col] = i.checked;
      const riga = LS.righe.find(x => x.id === c.id);
      if (riga) riga[col] = i.checked;
      disegna();
      mostraAvvio(c);
    });
  };
  disegna();
}

// Segni Vitali sulla persona (cantiere 18): compagno/a, biglietti BBS e WES, CEP.
// Compagno/a: una scheda della lista collegata nei due sensi (`collega_compagno`) oppure nome e telefono a mano.
// Con la scheda collegata i biglietti e il CEP della coppia si vedono e si modificano da tutte e due le schede.
// Biglietti, CEP e date dei BBS li scrive solo l'Admin; il compagno/a chi può modificare il contatto.
// Nome per un confronto esatto senza maiuscole (ilike senza caratteri jolly)
const nomeEsatto = nome => String(nome || '').trim().replace(/[\\%_]/g, x => '\\' + x);

// Nota 094 S1: con la scheda ufficiale (un'altra, quella del codice Amway) biglietti e CEP si leggono da quella, così scheda e Mappa accendono le stesse luci;
// per scrivere resta il rimando (SV.ufficiale). SV.persona = la scheda dei segni (questa, o l'ufficiale); SV.idsBig / SV.idsCep = le schede lette.
// S3: le date di BBS e WES dalla lettura comune (nota 081), non più a ogni scheda.
async function caricaSegni(c, giaUfficiale = false) {
  const { data: ana, error } = await dbq('compagno', supa.from('contatti')
    .select('compagno_id, compagno_nome, compagno_telefono, codice_amway').eq('id', c.id).maybeSingle());
  if (error || !ana) throw error || new Error('contatto');
  // Regola di Ignazio (16/09): i Segni Vitali di una persona si scrivono su una scheda sola.
  // Per un partner vale la scheda col codice Amway: se è un'altra (stesso nome, altra lista) questa rimanda lì
  let ufficiale = null;
  if (eAdmin() && c.user_id !== ST.utente.id) {
    // Scelta A di Ignazio (16/09): con le schede a cascata i Segni Vitali di un partner si scrivono sulla scheda nella lista dell'Admin
    let q = supa.from('contatti').select('id').eq('user_id', ST.utente.id).neq('id', c.id);
    q = ana.codice_amway ? q.eq('codice_amway', ana.codice_amway) : q.not('codice_amway', 'is', null).ilike('nome', nomeEsatto(c.nome));
    const r = await dbq('scheda dell\'Admin', q.limit(1));
    if (r.data && r.data.length) ufficiale = { id: r.data[0].id, user_id: ST.utente.id, lista: ST.utente.nome };
  } else if (!ana.codice_amway) {
    const r = await dbq('scheda col codice', supa.from('contatti').select('id, user_id, utenti(nome)')
      .not('codice_amway', 'is', null).neq('id', c.id).ilike('nome', nomeEsatto(c.nome)).limit(1));
    if (r.data && r.data.length) ufficiale = { id: r.data[0].id, user_id: r.data[0].user_id, lista: r.data[0].utenti ? r.data[0].utenti.nome : '' };
  }
  if (ufficiale && !giaUfficiale) {   // S1: i segni sono quelli della scheda ufficiale (una volta sola: quella ha il codice)
    const U = await caricaSegni({ id: ufficiale.id, nome: c.nome, user_id: ufficiale.user_id }, true);
    return { ...U, id: c.id, ufficiale };
  }
  let compagno = null;
  if (ana.compagno_id) {
    const r = await dbq('scheda del compagno', supa.from('contatti').select('id, nome, categoria').eq('id', ana.compagno_id).is('eliminato_il', null).maybeSingle());
    compagno = r.data || null;
  }
  const ids = [c.id, compagno && compagno.id].filter(Boolean);
  // nota 069 (Ignazio 22/10/2026: «il CEP è unico perché va per codice»): il CEP si legge anche dalle altre schede con lo stesso codice Amway
  // (il caso del 22/10: il CEP era segnato su una sola delle schede con quel codice); i biglietti restano della persona
  let idsCep = ids;
  if (ana.codice_amway) {
    const sc = await dbq('schede con lo stesso codice', supa.from('contatti').select('id').eq('codice_amway', ana.codice_amway).is('eliminato_il', null));
    if (!sc.error && Array.isArray(sc.data)) idsCep = [...new Set([...ids, ...sc.data.map(x => x.id)])];
  }
  const [big, cep, bbs, wes] = await Promise.all([
    dbq('biglietti', supa.from('biglietti').select('*').in('contatto_id', ids)),
    dbq('cep', supa.from('cep').select('*').in('contatto_id', idsCep).order('dal', { ascending: false })),
    lettaComune('bbs'),
    lettaComune('wes'),
  ]);
  if (big.error || cep.error || bbs.error || wes.error) throw big.error || cep.error || bbs.error || wes.error;
  return { id: c.id, persona: c.id, idsBig: ids, idsCep, ana, compagno, ufficiale, biglietti: big.data, cep: cep.data, cepNuovo: false,
    date: { BBS: bbs.data.map(x => x.data), WES: wes.data.map(x => x.data) },
    attivi: { bbs: MB21Lista.eventoAttivo(bbs.data), wes: MB21Lista.eventoAttivo(wes.data) } };
}

// Targhetta 📱 dell'app, bianca e senza colore (cantiere 20 lavoro 4): uso = { ultimo_uso } dell'utente, vuoto = non ha l'app.
// Stessa targhetta in Mappa, card della Lista e scheda contatto.
function targaAppHtml(uso) {
  return uso ? `<span class="sv-targa app" title="Ultimo uso dell'app">${ic('app')} ${MB21Mappa.etichettaUso(uso.ultimo_uso, MB21Coda.oggiRoma())}</span>` : '';
}
// t: accese sì/no · numeri (facoltativo): un numero scritto dentro la targhetta se sopra zero (nota 094 S4: la Mappa non lo usa più, lo scrive fuori)
// opz (nota Pagine 070): accese = solo quelle accese (le card della Lista) · tasto = per l'Admin si toccano (`toccaTarga`), chi = codice della riga della Mappa
function targheHtml(t, numeri, opz = {}) {
  return ['wes', 'bbs', 'cep'].filter(k => !opz.accese || (t && t[k])).map(k => {   // nota 098 (Ignazio 26/10): WES · BBS · CEP, in quest'ordine in tutta l'app
    const testo = `${k.toUpperCase()}${numeri && numeri[k] ? ' ' + numeri[k] : ''}`, on = t && t[k] ? 'on' : '';
    return opz.tasto
      ? `<button class="sv-targa tasto ${k} ${on}" data-targa="${k}"${opz.chi ? ` data-chi="${esc(opz.chi)}"` : ''} aria-label="${k.toUpperCase()}: ${on ? 'chi ce l\'ha' : k === 'cep' ? 'è abbonato?' : 'ha il biglietto?'}">${testo}</button>`
      : `<span class="sv-targa ${k} ${on}">${testo}</span>`;
  }).join('');
}
// Le targhette si toccano solo dove l'Admin può scrivere (con Partner Select «Tutti» si guarda soltanto)
const targheDaToccare = () => eAdmin() && !soloLettura();
// Acceso/spento dai segni letti della scheda (S6: ognuno con il SUO posto sul biglietto); anche la card del compagno/a collegato, con il suo
const targheDellaPersona = (SV, id) => MB21Lista.targheSegni(SV.biglietti, SV.cep, MB21Coda.oggiRoma(), SV.attivi, b => b.contatto_id === id);
const targheDi = SV => targheDellaPersona(SV, SV.persona);
function ricordaTarghe(SV) {
  const t = targheDi(SV);
  LS.targhe = LS.targhe || {};
  LS.targhe[SV.id] = t;
  if (SV.compagno) LS.targhe[SV.compagno.id] = targheDellaPersona(SV, SV.compagno.id);
  return t;
}
function mostraTarghe(SV) {
  const el = document.getElementById('sv-targhe');
  if (!SV || !LS.contatto || SV.id !== LS.contatto.id) return;
  const t = ricordaTarghe(SV);
  if (!el) return;
  el.innerHTML = targaAppHtml(INVITO_APP ? LS.contatto.app || (LS.usoApp && LS.usoApp[SV.id]) : null) + targaAccountHtml(LS.contatto.categoria, accountDellaScheda(LS.contatto))
    + (segniInAlto(LS.contatto.categoria, t) ? targheHtml(t, null, { tasto: targheDaToccare() }) : '');
  // nota 070: dalla testata lo stesso foglio della Mappa; dopo, testata e linguetta «Segni Vitali» (se aperta) si ridisegnano con i segni nuovi
  el.querySelectorAll('[data-targa]').forEach(b => { b.onclick = () => toccaTarga(LS.contatto, b.dataset.targa, S => {
    if (!LS.contatto || LS.contatto.id !== S.id) return;
    mostraTarghe(S);
    if (LS.sezione === 'segni') sezioneSegni();
  }); });
}
function segniDellaScheda(c) {   // una lettura sola per scheda: targhette e sezione la condividono
  if (LS.sv && LS.sv.id === c.id) return Promise.resolve(LS.sv);
  if (LS.svLettura && LS.svLettura.id === c.id) return LS.svLettura.promessa;
  const promessa = caricaSegni(c).then(SV => { if (LS.contatto && LS.contatto.id === c.id) LS.sv = SV; return SV; })
    .finally(() => { if (LS.svLettura && LS.svLettura.promessa === promessa) LS.svLettura = null; });
  LS.svLettura = { id: c.id, promessa };
  return promessa;
}

// ── Nota Pagine 070 (Ignazio 24/10/2026: biglietti BBS · WES · CEP senza una squadra che li segna) ──
// Per l'Admin le targhette della Mappa e della testata della scheda sono tasti, con questa sola funzione. Grigia → il foglio «Ha il biglietto?»
// (lo stesso della Dashboard e del Profilo: lui, compagno/a, ospiti) o, per il CEP, «È abbonato al CEP?»; accesa → chi ce l'ha e «Togli».
// Acceso o spento lo dice la lettura fresca della scheda (caricaSegni, la stessa della linguetta «Segni Vitali», che resta per i mesi passati), non il colore
// sullo schermo. c = { id, nome, user_id } della scheda · k = 'bbs' | 'wes' | 'cep' · dopo(SV) ridisegna chi ha chiamato (Lista e Check si allineano da soli).
// opz.fresca (nota 094 S3, dalla Mappa): la lettura sempre fresca, anche se la scheda è ancora in memoria
async function toccaTarga(c, k, dopo, opz = {}) {
  if (!c || !eAdmin() || soloGuardo()) return;
  let SV;
  try { SV = !opz.fresca && LS.contatto && LS.contatto.id === c.id ? await segniDellaScheda(c) : await caricaSegni(c); } catch (e) { return mostraToast('Segni Vitali non caricati: riprova.'); }
  if (SV.ufficiale) {   // la regola del 16/09: i segni di un partner si scrivono su una scheda sola, quella col codice Amway nella lista dell'Admin
    if (await chiediConferma('I Segni Vitali si scrivono su una scheda sola', `Quella di ${c.nome} collegata al codice Amway, nella lista di ${SV.ufficiale.lista || 'un altro partner'}.`, 'Apri quella scheda')) {
      await apriContattoDa(SV.ufficiale.id, LS.contatto && LS.contatto.id === c.id ? LS.ritorno : 'mappa');
    }
    return;
  }
  const L = MB21Lista, oggi = MB21Coda.oggiRoma(), t = targheDi(SV);
  const fatto = testo => {
    if (testo) mostraToast(testo);   // dopo «Ha il biglietto?» il «Biglietto segnato» lo dice già rispondiBiglietto
    if (LS.sv && LS.sv.id === SV.id && LS.sv !== SV) LS.sv = null;   // la scheda, se si riapre, rilegge
    ricordaTarghe(SV);   // la card nella Lista Nomi
    dopo(SV);
  };
  const velo = document.createElement('div');
  velo.className = 'velo';
  const chiudi = () => velo.remove();
  const apri = html => { velo.innerHTML = `<div class="foglio">${html}</div>`; document.body.appendChild(velo); velo.onclick = e => { if (e.target === velo) chiudi(); }; };

  if (k === 'cep') {
    if (!t.cep) {
      const mese = new Date(oggi + 'T12:00:00Z').toLocaleDateString('it-IT', { month: 'long', timeZone: 'UTC' });
      if (!await chiediConferma('È abbonato al CEP?', `L'abbonamento audio. ${c.nome}: la targhetta si accende dal 1° di ${mese}. Quando non rinnova, la tocchi di nuovo e «Non ha rinnovato».`, 'Sì, accendi il CEP')) return;
      const p = L.cepDaAccendere(SV.cep, oggi), errore = L.controllaPeriodoCep(SV.cep, { id: p.id || null, dal: p.dal, uscito_il: null });
      if (errore) return mostraToast(errore + ': guarda in «Segni Vitali» nella scheda');
      const riga = { uscito_il: null, aggiornato_il: new Date().toISOString() };
      const { data, error } = await dbq('accendo il CEP dalla targhetta', p.id ? supa.from('cep').update(riga).eq('id', p.id).select().single()
        : supa.from('cep').insert({ ...riga, contatto_id: c.id, dal: p.dal }).select().single());
      if (error) return mostraToast('Non salvato: riprova.');
      SV.cep = [data, ...SV.cep.filter(x => x.id !== data.id)].sort((a, b) => b.dal.localeCompare(a.dal));
      return fatto('CEP acceso');
    }
    const via = L.cepDaTogliere(SV.cep, oggi);
    apri(`<h3>${ic('fatto')} CEP · ${esc(c.nome)}</h3>
      <p>Abbonato ${esc(L.descrizioneCep(SV.cep, oggi).replace(' · abbonato fino', ', fino'))}.</p>
      <p class="sotto" style="margin:0">${via.elimina ? 'Il periodo è cominciato questo mese: «Non ha rinnovato» lo cancella.' : `«Non ha rinnovato» lo chiude al ${esc(L.data(via.uscito_il))}: i mesi passati restano.`}</p>
      <div class="due"><button class="link" id="tg-via" style="color:var(--rosso)">Non ha rinnovato</button><button class="link" id="tg-no">Chiudi</button></div>`);
    velo.querySelector('#tg-no').onclick = chiudi;
    velo.querySelector('#tg-via').onclick = async e => {
      e.target.disabled = true;
      const { error } = await dbq('tolgo il CEP dalla targhetta', via.elimina ? supa.from('cep').delete().eq('id', via.id)
        : supa.from('cep').update({ uscito_il: via.uscito_il, aggiornato_il: new Date().toISOString() }).eq('id', via.id));
      if (error) { e.target.disabled = false; return mostraToast('Non tolto: riprova.'); }
      SV.cep = via.elimina ? SV.cep.filter(x => x.id !== via.id) : SV.cep.map(x => (x.id === via.id ? { ...x, uscito_il: via.uscito_il } : x));
      chiudi(); fatto('CEP chiuso');
    };
    return;
  }

  const tipo = k.toUpperCase(), evento = SV.attivi[k];
  if (!evento) return mostraToast(`Nessun ${tipo} in vendita: le date si aggiungono nella pagina Admin`);
  segnaBiglietto(c, SV, tipo, evento, fatto);
}

// Nota 094 S2 e S6: il biglietto di una persona per un evento, un foglio solo (la domanda della Dashboard e del Profilo, domandaBigliettoHtml) dalla
// targhetta e da «+ Biglietto» della linguetta. I tasti «Personale» e «Compagno/a» (più gli ospiti) si accendono ognuno da solo; con il biglietto già
// segnato si vedono come sono e si corregge con «Salva» (prima: «toglilo e segnalo di nuovo»); «Togli il biglietto» toglie solo il posto di questa persona.
// Il biglietto della coppia è uno per evento: sta sulla scheda di chi lo aveva già (questa o quella del compagno/a collegato), se no su questa.
// fatto(testo) ridisegna chi ha aperto il foglio.
async function segnaBiglietto(c, SV, tipo, evento, fatto) {
  const L = MB21Lista, altro = SV.compagno ? SV.compagno.id : null;
  const suoi = SV.biglietti.filter(b => b.tipo === tipo && b.evento === evento && (b.contatto_id === c.id || (altro && b.contatto_id === altro)));
  const mio = suoi.find(b => b.contatto_id === c.id), suo = altro ? suoi.find(b => b.contatto_id === altro) : null;
  const personale = suoi.some(b => L.postoSuo(b, b.contatto_id === c.id));
  const delCompagno = suoi.some(b => (altro ? L.postoSuo(b, b.contatto_id === altro) : b.compagno));
  const giaSegnato = suoi.some(b => L.postiBiglietto(b));
  const velo = document.createElement('div');
  velo.className = 'velo';
  const chiudi = () => velo.remove();
  velo.innerHTML = `<div class="foglio">${domandaBigliettoHtml({ tipo, evento, chi: c.nome, compagno: SV.compagno ? SV.compagno.nome : SV.ana.compagno_nome,
    personale: giaSegnato ? personale : true, conCompagno: delCompagno, ospiti: suoi.reduce((n, b) => n + (Number(b.ospiti) || 0), 0), modifica: giaSegnato }, 'pf-domanda')}</div>`;
  document.body.appendChild(velo);
  velo.onclick = e => { if (e.target === velo) chiudi(); };
  const aggiorna = righe => { SV.biglietti = [...SV.biglietti.filter(b => !suoi.includes(b)), ...righe]; };
  const salva = async x => {
    if (x.contatto && !personale && !await bigliettoNonDoppio(c, SV, tipo, evento)) return null;
    const riga = { contatto: x.contatto, compagno: x.compagno, ospiti: x.ospiti };
    // sulla scheda del compagno/a i due posti si leggono al contrario (il suo «Personale» è il «Compagno/a» di questa persona)
    const r = await dbq('biglietto', mio ? supa.from('biglietti').update(riga).eq('id', mio.id).select().single()
      : suo ? supa.from('biglietti').update({ contatto: x.compagno, compagno: x.contatto, ospiti: x.ospiti }).eq('id', suo.id).select().single()
      : supa.from('biglietti').insert({ contatto_id: c.id, tipo, evento, ...riga }).select().single());
    if (r.error) return { error: { message: r.error.code === '23505' ? 'Questo biglietto c\'è già' : 'Non salvato: riprova.' } };
    if (mio && suo) {   // due biglietti della coppia per lo stesso evento (di prima): resta quello di questa scheda, con tutto
      const via = await dbq('biglietto doppio della coppia', supa.from('biglietti').delete().eq('id', suo.id));
      if (via.error) { aggiorna([r.data, suo]); return { error: { message: 'Non salvato del tutto: riprova.' } }; }
    }
    aggiorna([r.data]);
    return { error: null };
  };
  collegaDomandaBiglietto(velo, ok => { chiudi(); if (ok !== false) fatto(''); }, salva);
  const togli = velo.querySelector('[data-togli]');
  if (togli) togli.onclick = async () => {
    togli.disabled = true;
    const restano = [];
    for (const b of suoi) {
      const campo = b.contatto_id === c.id ? 'contatto' : altro ? 'compagno' : null;
      if (!campo || !b[campo]) { restano.push(b); continue; }
      const dopo = { ...b, [campo]: false };
      const r = dopo.contatto || dopo.compagno
        ? await dbq('tolgo un posto dal biglietto', supa.from('biglietti').update({ [campo]: false }).eq('id', b.id).select().single())
        : await dbq('tolgo il biglietto', supa.from('biglietti').delete().eq('id', b.id));   // nessuno dei due: via anche gli ospiti
      if (r.error) { togli.disabled = false; aggiorna([...restano, ...suoi.slice(suoi.indexOf(b))]); return mostraToast('Non tolto: riprova.'); }
      if (r.data) restano.push(r.data);
    }
    aggiorna(restano);
    chiudi(); fatto('Biglietto tolto');
  };
}
// Chi c'è su un biglietto, a parole: «Persona A · Persona C · 2 ospiti» (la coppia collegata, o il compagno/a scritto a mano)
function personeDelBiglietto(c, SV, b) {
  const suo = b.contatto_id === c.id ? c.nome : SV.compagno && SV.compagno.id === b.contatto_id ? SV.compagno.nome : '';
  const altro = SV.compagno ? (b.contatto_id === c.id ? SV.compagno.nome : c.nome) : SV.ana.compagno_nome || 'compagno/a';
  return [b.contatto ? suo : '', b.compagno ? altro : '', b.ospiti ? `${b.ospiti} ospit${b.ospiti === 1 ? 'e' : 'i'}` : ''].filter(Boolean).join(' · ');
}
// Stessa persona (stesso nome) con un biglietto per questo evento in un'altra scheda: si avvisa (Ignazio 16/09). true = si va avanti.
// La usano «+ Biglietto» della linguetta «Segni Vitali» e le targhette (nota 070).
async function bigliettoNonDoppio(c, SV, tipo, evento) {
  const doppi = await dbq('biglietti con lo stesso nome', supa.from('biglietti').select('contatto_id, contatti!inner(nome, utenti(nome))')
    .eq('tipo', tipo).eq('evento', evento).ilike('contatti.nome', nomeEsatto(c.nome)).limit(5));
  const altrove = (doppi.data || []).filter(x => !SV.biglietti.some(b => b.contatto_id === x.contatto_id));
  if (!altrove.length) return true;
  const liste = [...new Set(altrove.map(x => (x.contatti && x.contatti.utenti ? x.contatti.utenti.nome : 'un altro partner')))].join(', ');
  return chiediConferma('Lo aggiungo lo stesso?', `${c.nome} ha già un biglietto ${tipo} ${MB21Lista.etichettaEvento(evento)} nella lista di ${liste}.`, 'Aggiungi');
}

// Foglio per scegliere una scheda della lista di `userId` (compagno/a, partner della Mappa).
// opz: { titolo, sottotitolo, userId, escludi, mano (testo del bottone «non è in lista») }. Restituisce {id, nome} · 'mano' · null
function scegliScheda(opz) {
  return new Promise(risolvi => {
    const velo = document.createElement('div');
    velo.className = 'velo';
    velo.innerHTML = `<div class="foglio alto">
      <div class="testa-foglio"><h3>${esc(opz.titolo)}</h3><button id="sc-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
      ${opz.sottotitolo ? `<p>${esc(opz.sottotitolo)}</p>` : ''}
      <div class="campo"><label>Cerca nella lista</label><input id="sc-cerca" type="search" placeholder="Nome o cognome" autocomplete="off"></div>
      <div id="sc-elenco" class="sc-elenco"></div>
      ${opz.mano ? `<button class="link" id="sc-mano" style="width:100%">${esc(opz.mano)}</button>` : ''}</div>`;
    document.body.appendChild(velo);
    const chiudi = v => { velo.remove(); risolvi(v); };
    velo.querySelector('#sc-x').onclick = () => chiudi(null);
    if (opz.mano) velo.querySelector('#sc-mano').onclick = () => chiudi('mano');
    const input = velo.querySelector('#sc-cerca'), elenco = velo.querySelector('#sc-elenco');
    // Lista Nomi L9 (Ignazio 23/10): la ricerca sola (MB21Lista.cercaNomi, la regola di Cerca) sulla copia della Lista, invece di leggere il database a ogni tasto
    // (prima solo il nome, con ilike); gli eliminati non ci sono. Se la Lista non è ancora in memoria la si legge una volta.
    let righe = null;
    const pronti = nomiDellaLista().then(x => { righe = x; }, () => { righe = []; });
    input.oninput = async () => {
      const testo = input.value.trim();
      if (!testo) { elenco.innerHTML = ''; return; }
      if (!righe) { elenco.innerHTML = '<div class="sotto">Carico i nomi…</div>'; await pronti; if (input.value.trim() !== testo) return; }
      const data = MB21Lista.cercaNomi(righe, { testo, utenteId: opz.userId, max: 15 }).filter(r => r.id !== opz.escludi);
      elenco.innerHTML = data.length
        ? data.map(r => `<button data-id="${esc(r.id)}"><b>${esc(r.nome)}</b> <small>${esc([nomeCatQui(r), MB21Lista.segnoOmonimi(r, data)].filter(Boolean).join(' · '))}</small></button>`).join('')   // nota 156
        : '<div class="sotto">Nessun nome trovato</div>';
      elenco.querySelectorAll('[data-id]').forEach(b => b.onclick = () => chiudi(data.find(r => r.id === b.dataset.id)));
    };
    setTimeout(() => input.focus(), 50);
  });
}

async function sezioneSegni() {
  const c = LS.contatto;
  const box = document.getElementById('sezione');
  let SV;
  if (!(LS.sv && LS.sv.id === c.id)) box.innerHTML = '<div class="vuoto">Carico…</div>';
  try { SV = await segniDellaScheda(c); } catch (e) {
    if (LS.contatto === c) box.innerHTML = '<div class="vuoto">Segni Vitali non caricati: riprova.</div>';
    return;
  }
  if (LS.contatto !== c || LS.sezione !== 'segni') return;
  // Nota 094 S7: chi non può segnare (un partner, o l'Admin con «Tutti» nel Partner Select: come le targhette) vede i tasti spenti e una riga sola
  const puoSegnare = targheDaToccare();
  const dis = puoSegnare ? '' : 'disabled';
  const primo = n => String(n || '').trim().split(/\s+/)[0] || '';
  const breve = d => MB21Lista.etichettaEvento(d);
  const nomeDi = id => (id === c.id ? c.nome : SV.compagno && SV.compagno.id === id ? SV.compagno.nome : '');
  // l'altra persona della coppia rispetto a chi ha il biglietto
  const altroDi = b => SV.compagno
    ? (b.contatto_id === c.id ? SV.compagno.nome : c.nome)
    : SV.ana.compagno_nome || (b.compagno ? 'Compagno/a' : '');

  const riquadroEventi = tipo => {
    const k = tipo.toLowerCase();
    const miei = SV.biglietti.filter(b => b.tipo === tipo).sort((a, b) => b.evento.localeCompare(a.evento));
    return `<div class="riquadro"><div class="sv-testa"><span class="sv-pill ${k}">${tipo}</span>
        ${dis ? '' : `<button class="sv-piu" data-piu="${tipo}">+ Biglietto</button>`}</div>
      ${miei.map(b => `<div class="sv-ev" data-big="${esc(b.id)}">
        <span class="quando">${esc(breve(b.evento))}</span>
        <button class="sv-chip ${k} ${b.contatto ? 'on' : ''}" data-campo="contatto" ${dis}>${esc(primo(nomeDi(b.contatto_id)))}</button>
        ${altroDi(b) ? `<button class="sv-chip ${k} ${b.compagno ? 'on' : ''}" data-campo="compagno" ${dis}>${esc(primo(altroDi(b)))}</button>` : ''}
        <label class="sv-osp">+<input type="number" min="0" max="50" data-campo="ospiti" value="${b.ospiti}" ${dis}>ospiti</label>
      </div>`).join('') || '<div class="sotto" style="margin:0">Nessun biglietto</div>'}
    </div>`;
  };

  // CEP a periodi (si esce e si rientra). Ogni periodo si salva col suo bottone:
  // salvando a ogni cambio, mentre si scrive l'anno «0002» sembrava già una data
  // Periodo aperto (cantiere 20, Ignazio 17/09): solo «dal» e il bottone «Non ha rinnovato», che chiude il periodo
  // alla fine del mese prima (il CEP si paga il 1°). Chiuso o nuovo: le due date, correggibili a mano
  const bloccoCep = p => { const aperto = !!p.id && !p.uscito_il; return `<div class="sv-ev" data-cep="${esc(p.id || 'nuovo')}">
      <input type="date" data-k="dal" value="${esc(p.dal || '')}" ${dis} aria-label="Abbonato dal">
      ${aperto ? (dis ? '' : '<button class="sv-piu" data-cep-esci>Non ha rinnovato</button>') : `<span class="sotto" style="margin:0">→</span>
      <input type="date" data-k="uscito_il" value="${esc(p.uscito_il || '')}" ${dis} aria-label="Uscito il">`}
      ${dis ? '' : `<button class="sv-ico" data-cep-salva aria-label="Salva">${ic('fatto')}</button><button class="sv-ico no" data-cep-togli aria-label="${p.id ? 'Elimina' : 'Annulla'}">${ic('chiudi')}</button>`}
    </div>${p.segnato_da ? `<div class="sotto" style="margin:-2px 0 8px">${ic('app')} acceso dal partner, dal suo Profilo${p.aggiornato_il ? ' il ' + esc(MB21Lista.data(p.aggiornato_il)) : ''}</div>` : ''}`; };   // cantiere 25 bis
  const riquadroCep = () => {
    return `<div class="riquadro"><div class="sv-testa"><span class="sv-pill cep">CEP</span>
        <small class="sotto" style="margin:0">${esc(MB21Lista.descrizioneCep(SV.cep, MB21Coda.oggiRoma()))}</small>
        ${dis || SV.cepNuovo ? '' : '<button class="sv-piu" id="sv-cep-nuovo">+ Periodo</button>'}</div>
      ${SV.cepNuovo ? bloccoCep({}) : ''}${SV.cep.map(bloccoCep).join('')}
</div>`;   // senza periodi la riga in testa dice «Mai abbonato» (S5)
  };

  const disegna = () => {
    const a = SV.ana;
    if (SV.ufficiale) {   // partner con la scheda ufficiale in un'altra lista: qui non si scrive
      box.innerHTML = `<div class="riquadro"><div class="sotto" style="margin:0 0 8px">I Segni Vitali di ${esc(c.nome)} si scrivono su una scheda sola, quella collegata al codice Amway.</div>
        <button class="sv-link" id="sv-ufficiale">Scheda della lista di ${esc(SV.ufficiale.lista || 'un altro partner')} ›</button></div>`;
      document.getElementById('sv-ufficiale').onclick = async () => {
        await apriContattoDa(SV.ufficiale.id, LS.ritorno);
        if (LS.contatto && LS.contatto.id === SV.ufficiale.id) { LS.sezione = 'segni'; disegnaScheda(); }
      };
      return;
    }
    const conCep = c.categoria === 'Partner' || (SV.compagno && SV.compagno.categoria === 'Partner') || SV.cep.length;
    // S5 (Ignazio 25/10: «come CEP mettiamo abbonamento audio»): in cima cosa vuol dire ogni segno; S7: la frase sul compagno/a solo a chi segna
    box.innerHTML = `<div class="sotto" style="margin:0 0 8px">WES e BBS: i biglietti degli eventi · CEP: l'abbonamento audio</div>
      ${!puoSegnare ? '<div class="sotto" style="margin:0 0 8px">I biglietti e il CEP li segna l\'Admin</div>'
        : SV.compagno || a.compagno_nome ? '' : '<div class="sotto" style="margin:0 0 8px">Per i biglietti della coppia collega il compagno/a in Dati.</div>'}
      ${riquadroEventi('WES')}${riquadroEventi('BBS')}${conCep ? riquadroCep() : ''}`;   // nota 098 (Ignazio 26/10): WES · BBS · CEP, in quest'ordine in tutta l'app
    mostraTarghe(SV);
    collega();
  };

  const collega = () => {
    // S2: «+ Biglietto» apre la stessa domanda della targhetta (segnaBiglietto) e propone solo l'evento in vendita e quelli dopo (prima anche i passati)
    box.querySelectorAll('[data-piu]').forEach(b => b.onclick = async () => {
      if (soloGuardo()) return;
      const tipo = b.dataset.piu, inVendita = SV.attivi[tipo.toLowerCase()];
      const eventi = inVendita ? [...new Set(SV.date[tipo].map(MB21Lista.meseEvento))].filter(d => d >= inVendita).sort() : [];
      if (!eventi.length) return mostraToast(`Nessun ${tipo} in vendita: le date si aggiungono nella pagina Admin`);
      let evento = eventi[0];
      if (eventi.length > 1) {
        const v = await sceltaDa(`Biglietto ${tipo} · quale?`, eventi.map(d => ({ etichetta: `${tipo} ${MB21Lista.etichettaEvento(d)}`, k: d })));
        if (!v) return;
        evento = v.k;
      }
      segnaBiglietto(c, SV, tipo, evento, testo => {
        if (testo) mostraToast(testo);
        ricordaTarghe(SV);
        if (LS.contatto === c) { mostraTarghe(SV); if (LS.sezione === 'segni') disegna(); }
      });
    });

    const salvaBiglietto = async (el, campo, valore) => {
      if (soloGuardo()) return disegna();
      const b = SV.biglietti.find(x => x.id === el.closest('[data-big]').dataset.big);
      if (!MB21Lista.postiBiglietto({ ...b, [campo]: valore })) {   // niente posti: il biglietto si toglie
        if (!await chiediConferma(`Tolgo il biglietto ${b.tipo} ${MB21Lista.etichettaEvento(b.evento)}?`, '', 'Togli', true)) return disegna();
        const { error } = await dbq('togli biglietto', supa.from('biglietti').delete().eq('id', b.id));
        if (error) { mostraToast('Non salvato: riprova.'); return disegna(); }
        SV.biglietti = SV.biglietti.filter(x => x.id !== b.id); return disegna();
      }
      const { error } = await dbq('salva biglietto', supa.from('biglietti').update({ [campo]: valore }).eq('id', b.id));
      if (error) mostraToast('Non salvato: riprova.'); else b[campo] = valore;
      disegna();
    };
    box.querySelectorAll('[data-big] button[data-campo]').forEach(el => el.onclick = () =>
      salvaBiglietto(el, el.dataset.campo, !el.classList.contains('on')));
    box.querySelectorAll('[data-big] input[data-campo]').forEach(el => el.onchange = () =>
      salvaBiglietto(el, 'ospiti', Math.min(50, Math.max(0, Math.round(Number(el.value) || 0)))));

    const nuovoCep = document.getElementById('sv-cep-nuovo');
    if (nuovoCep) nuovoCep.onclick = () => { if (!soloGuardo()) { SV.cepNuovo = true; disegna(); } };
    if (!dis) box.querySelectorAll('[data-cep]').forEach(blocco => {
      const id = blocco.dataset.cep === 'nuovo' ? null : blocco.dataset.cep;
      const salvaCep = async uscita => {
        if (soloGuardo()) return;
        const campoUscita = blocco.querySelector('[data-k="uscito_il"]');
        const p = { id, dal: blocco.querySelector('[data-k="dal"]').value, uscito_il: uscita || (campoUscita && campoUscita.value) || null };
        const errore = MB21Lista.controllaPeriodoCep(SV.cep, p);
        if (errore) return mostraToast(errore);
        const riga = { dal: p.dal, uscito_il: p.uscito_il, aggiornato_il: new Date().toISOString() };
        const { data, error } = await dbq('salva CEP', id
          ? supa.from('cep').update(riga).eq('id', id).select().single()
          : supa.from('cep').insert({ ...riga, contatto_id: c.id }).select().single());
        if (error) return mostraToast('Non salvato: riprova.');
        SV.cep = [data, ...SV.cep.filter(x => x.id !== id)].sort((a, b) => b.dal.localeCompare(a.dal));
        if (!id) SV.cepNuovo = false;
        mostraToast(uscita ? `CEP chiuso al ${MB21Lista.data(uscita)}` : 'CEP salvato'); disegna();
      };
      blocco.querySelector('[data-cep-salva]').onclick = () => salvaCep(null);
      const esci = blocco.querySelector('[data-cep-esci]');
      if (esci) esci.onclick = () => salvaCep(MB21Lista.dataUscitaCep(blocco.querySelector('[data-k="dal"]').value, MB21Coda.oggiRoma()));
      blocco.querySelector('[data-cep-togli]').onclick = async () => {
        if (!id) { SV.cepNuovo = false; return disegna(); }
        if (soloGuardo() || !await chiediConferma('Elimino questo periodo di CEP?', '', 'Elimina', true)) return;
        const { error } = await dbq('togli CEP', supa.from('cep').delete().eq('id', id));
        if (error) return mostraToast('Non eliminato: riprova.');
        SV.cep = SV.cep.filter(x => x.id !== id); disegna();
      };
    });
  };

  disegna();
}

// Foglio con pochi campi (azione, nota). Restituisce {k: valore} o null.
// opz.elimina = testo del bottone «Elimina» in fondo (risolve con 'elimina'); opz.persona = { nome, categoria } di chi riguarda (nota 094 M3:
// in testa solo se chi apre il modulo la passa, non più l'ultima scheda aperta). Un campo obbligatorio dice cosa manca sul «Salva» spento
// (f.manca, M4, come nel modulo contatto); f.vuoto = la voce «Scegli …» di un menu, che vale come vuota.
function moduloSemplice(titolo, campi, opz = {}) {
  return new Promise(risolvi => {
    const velo = document.createElement('div');
    velo.className = 'velo';
    // forma `mc` come gli altri moduli (cantiere 34): testa con la persona, campi in un riquadro, «Annulla · Salva» fermi in fondo
    const p = opz.persona || null;
    velo.innerHTML = `<div class="foglio alto mc">
      <div class="mc-testa ${classeCat(p && p.categoria)}"><span class="ts-pastiglia">${p ? esc(iniziali(p.nome)) : ic('modifica')}</span>
        <div><small>${esc(titolo)}</small><b>${p ? esc(p.nome) : ''}</b></div>
        <button id="chiudi" aria-label="Chiudi">${ic('chiudi')}</button></div>
      <div class="riquadro mc-g" style="margin-top:14px">
      ${campi.map(f => `<div class="campo"><label>${esc(f.etichetta)}</label>${
        f.tipo === 'select' ? `<select data-k="${f.k}">${f.opzioni.map(o => typeof o === 'string' ? `<option ${o === f.valore ? 'selected' : ''}>${esc(o)}</option>`
          : `<optgroup label="${esc(o.gruppo)}">${o.voci.map(v => `<option ${v === f.valore ? 'selected' : ''}>${esc(v)}</option>`).join('')}</optgroup>`).join('')}</select>`
        : f.tipo === 'textarea' ? `<textarea data-k="${f.k}" rows="${f.righe || 3}">${esc(f.valore)}</textarea>`
        : `<input data-k="${f.k}" type="${f.tipo}" value="${esc(f.valore)}">`}</div>`).join('')}
      </div>
      ${opz.elimina ? `<button class="link elimina-qui" id="elimina">${ic('elimina')} ${esc(opz.elimina)}</button>` : ''}
      <div class="mc-fondo"><button class="link" id="no">Annulla</button><button class="primario" id="si">Salva</button></div>
    </div>`;
    document.body.appendChild(velo);
    const chiudi = v => { velo.remove(); risolvi(v); };
    if (opz.elimina) velo.querySelector('#elimina').onclick = () => chiudi('elimina');
    velo.querySelector('#chiudi').onclick = () => chiudi(null);
    velo.querySelector('#no').onclick = () => chiudi(null);
    const valori = () => { const v = {}; velo.querySelectorAll('[data-k]').forEach(el => { v[el.dataset.k] = el.value; }); return v; };
    const manca = v => { const f = campi.find(f => f.obbligatorio && (!String(v[f.k] || '').trim() || v[f.k] === f.vuoto)); return f ? f.manca || `Manca: ${f.etichetta}` : ''; };
    const si = velo.querySelector('#si');
    const controlla = () => { const m = manca(valori()); si.disabled = !!m; si.textContent = m || 'Salva'; };
    velo.querySelectorAll('[data-k]').forEach(el => { el.addEventListener('input', controlla); el.addEventListener('change', controlla); });
    controlla();
    si.onclick = () => {
      const v = valori();
      if (manca(v)) return;
      chiudi(v);
    };
  });
}

// Nota 098 (Ignazio 27/10, «sì»): «Interesse» in due scelte (Attività oppure Prodotti; con Prodotti «Quali prodotti?»). Scrivono nel menu nascosto #f-area,
// lo stesso di prima: il salvataggio non cambia (MB21Lista.areaDa). Un valore vecchio fuori elenco resta nel menu nascosto finché non si cambia.
function campoInteresse(area, opz, conStorico) {
  const L = MB21Lista, x = L.interesseDa(area);
  return `<div class="campo"><label>Area di interesse</label><select id="f-area" hidden>${opz(conStorico(L.AREE, area), area, '—')}</select>
      <select id="f-int"><option value="">—</option>${['Attività', 'Prodotti'].map(v => `<option${x.interesse === v ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="campo" id="f-quali-campo"${x.interesse === 'Prodotti' ? '' : ' hidden'}><label>Quali prodotti? <small class="sotto" style="margin:0">(anche più di uno)</small></label><div id="f-quali">${tendinaProdottiHtml(x.quali)}</div></div>`;
}
// Ignazio 21/12/2026: «Quali prodotti?» è una tendina (la stessa delle altre scelte del modulo) in cui si spuntano anche più prodotti; resta aperta
// finché non si tocca la riga. Chiusa dice i prodotti scelti («eSpring, Nutrilite»).
function tendinaProdottiHtml(scelti, aperta = false) {
  const L = MB21Lista;
  return tendina5Html(scelti.length ? `<b>${esc(L.nomiProdotti(scelti))}</b>` : '<small>Scegli</small>', L.QUALI_PRODOTTI.map(([v, t]) =>
    `<button type="button" data-quali="${esc(v)}"${scelti.includes(v) ? ' class="scelto"' : ''}><span>${esc(t)}</span>${scelti.includes(v) ? '<b>✓</b>' : ''}</button>`).join(''), '', aperta);
}
function collegaInteresse(radice, poi = () => {}) {
  const q = s => radice.querySelector(s), int = q('#f-int'), quali = q('#f-quali'), area = q('#f-area'), campo = q('#f-quali-campo');
  if (!int || !quali || !area) return;
  let scelti = MB21Lista.interesseDa(area.value).quali;
  const scrivi = () => {
    campo.hidden = int.value !== 'Prodotti';
    const v = MB21Lista.areaDa(int.value, scelti);
    if (v && ![...area.options].some(o => o.value === v)) area.appendChild(new Option(v, v));
    area.value = v;
    poi();
  };
  const collega = () => {
    collegaTendine5(quali);
    quali.querySelectorAll('[data-quali]').forEach(b => { b.onclick = () => {
      scelti = MB21Lista.sceltaProdotti(scelti, b.dataset.quali);
      quali.innerHTML = tendinaProdottiHtml(scelti, true);
      collega(); scrivi();
    }; });
  };
  collega();
  int.onchange = scrivi;
}

// ── Nuovo Contatto / Modifica (stessi 9 campi di Glide, stesso ordine) ──
// poi.poiAzione (S5c): salvato con una categoria, si apre «Nuova azione»; poi.nome (L1): il nome già scritto, da Cerca; poi.categoria: quella già scelta;
// poi.salvato(riga) / poi.chiuso(): per chi apre il modulo da fuori la Lista (nota 094 M7, l'appuntamento dell'Agenda) e ci torna
function apriModulo(c, poi = {}) {
  if (c) return apriDatiDi(c, poi);   // nota 160: una scheda che c'è già si cambia nella sezione Dati; il modulo resta per il nome nuovo
  if (soloGuardo()) { if (poi.chiuso) poi.chiuso(); return; }
  const nuovo = !c;
  const tel = MB21Lista.separaTelefono(c && c.telefono);
  // «Contatto e/o Incaricato di»: nomi della lista del partner proprietario (nuovo contatto = partner scelto nel Partner Select)
  const proprietario = c ? c.user_id : visto().id;
  const miei = LS.righe.filter(r => r.user_id === proprietario && (!c || r.id !== c.id));
  const opz = (lista, valore, vuoto) => (vuoto ? `<option value="">${vuoto}</option>` : '') +
    lista.map(o => `<option ${o === valore ? 'selected' : ''}>${esc(o)}</option>`).join('');
  // valori storici fuori elenco (es. fascia «36-45») restano sceglibili in modifica
  const conStorico = (lista, v) => v && !lista.includes(v) ? [...lista, v] : lista;
  const prefissi = conStorico(MB21Lista.PREFISSI.map(p => p[0]), tel.prefisso);
  const max = (base, v) => Math.max(base, (v || '').length);
  // i dati personali, uno per chiave: l'ORDINE lo dà MB21Lista.DATI_PERSONA (lo stesso della sezione Dati)
  const campiPersona = {
    // nota 094 M8: nomi a parole semplici (Età, Dipendente o autonomo?, Interesse); i campi e i valori salvati sono gli stessi
    fascia_eta: `<div class="campo"><label>Età</label><select id="f-eta">${opz(conStorico(MB21Lista.FASCE_ETA, c && c.fascia_eta), c && c.fascia_eta, '—')}</select></div>`,
    sesso: `<div class="campo"><label>Sesso <small class="sotto" style="margin:0">(per le tracce da condividere)</small></label><select id="f-sesso"><option value="">—</option>${MB21Lista.SESSI.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>`,
    lavoro: `<div class="campo"><label>Tipo di lavoro <small class="sotto" style="margin:0">(serve per la traccia dopo il Piano Marketing)</small></label><select id="f-lavoro"><option value="">—</option>${MB21Lista.LAVORI.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>`,
    compleanno: `<div class="campo"><label>Compleanno <small class="sotto" style="margin:0">(l'anno se lo sai)</small></label><div class="f-comp">
      <select id="f-cg"><option value="">Giorno</option>${Array.from({ length: 31 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select>
      <select id="f-cm"><option value="">Mese</option>${MB21Rubrica.MESI.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select>
      <input id="f-ca" inputmode="numeric" maxlength="4" placeholder="Anno"></div></div>`,
    professione: `<div class="campo"><label>Professione</label><input id="f-prof" placeholder="Mansione (Settore)" maxlength="${max(40, c && c.professione)}" value="${esc(c ? c.professione || '' : '')}"><div class="conta" data-conta="f-prof"></div></div>`,
    citta: `<div class="campo"><label>Località</label><input id="f-citta" placeholder="Città (Prov)" maxlength="${max(40, c && c.citta)}" value="${esc(c ? c.citta || '' : '')}"><div class="conta" data-conta="f-citta"></div></div>`
  };
  const velo = document.createElement('div');
  velo.className = 'velo';
  if (poi.salvato) velo.style.zIndex = 30;   // M7: sopra la scelta del contatto dell'Agenda (25)
  // Il modulo (cantiere 34, prova approvata da Ignazio il 19/09: tools/design/confronto_modulo.html): in testa chi è, tre gruppi con un titoletto
  // (Chi è · Dati personali · Per l'attività), la categoria (a pastiglie fino al 28/10, ora a tendina: nota 127), «Annulla · Salva» fermi in fondo. I campi e i loro id sono quelli di prima:
  // il menu della categoria c'è ancora, nascosto, e la tendina scrive lì, così il salvataggio non cambia.
  // Nota Pagine 127 (Ignazio 28/10/2026: «nella scheda Contatto… mi escono ancora tutte le categorie da cliccare. Non la leggo a tendina»): la Categoria
  // del modulo Nuovo / Modifica contatto è la tendina del Nuovo appuntamento e di «Modifiche» (sel5 + tendina5): chiusa dice la scelta col suo pallino,
  // aperta l'elenco con ✓ e, sotto «Non collegato», cosa vuol dire. I tre tasselli di «Da catalogare» in Oggi restano (scelta «A»).
  const tendinaCategoria = tendinaCategoriaHtml;
  // Lista Nomi L4 (Ignazio 23/10): nel nuovo contatto niente «Archiviato» (resta in Modifica)
  const categorie = MB21Lista.categorieInOrdine(conStorico(MB21Lista.CATEGORIE, c && c.categoria)).filter(k => !nuovo || k !== 'Archiviato');   // in ordine alfabetico (Ignazio 21/12/2026)
  const campoNome = `<div class="campo"><label>Nominativo <small>Obbligatorio</small></label><input id="f-nome" placeholder="Nome Cognome" value="${esc(c ? c.nome : poi.nome || '')}"><div id="f-arch" class="f-arch" hidden></div></div>`;
  const campoTel = `<div class="campo"><label>Telefono</label><div class="telefono-campo">
      <select id="f-prefisso">${prefissi.map(p => { const n = MB21Lista.PREFISSI.find(x => x[0] === p); return `<option value="${p}" ${p === (tel.prefisso || '+39') ? 'selected' : ''}>${p}${n ? ' ' + n[1] : ''}</option>`; }).join('')}</select>
      <input id="f-tel" type="tel" inputmode="tel" placeholder="(es.) 33x xxxxxxx" value="${esc(tel.numero)}"></div></div>`;
  const campoCat = `<div class="campo"><label>Categoria <small>Obbligatorio</small></label><select id="f-cat" hidden>${opz(categorie, c ? c.categoria : poi.categoria, 'Scegli qualcosa')}</select>
      <div id="f-cat-tnd">${tendinaCategoria(categorie, c ? c.categoria : poi.categoria)}</div></div>`;
  // Nota Pagine 080 (Ignazio 24/10: «non è un cliente da oggi, è un cliente da anni»): con «Sì» la data «dal» si vede e si cambia (mai nel futuro)
  const campoAccount = `<div class="campo" id="f-account-campo"><label>Cliente con account</label>
      <div class="vn-quando"><button type="button" data-account="si">Sì</button><button type="button" data-account="no">No</button></div>
      <div id="f-account-dal-posto" style="margin-top:8px"><label>Dal</label><input id="f-account-dal" type="date" max="${MB21Coda.oggiRoma()}">
      <div class="vn-aiuto">Ordina dal suo account quando vuole: nessuna telefonata di riordino.</div></div></div>`;   // nota 258: la frase sta col «Dal», quindi si vede solo con «Sì»
  const datiPersona = `<h4 class="mc-t">Dati personali</h4><div class="riquadro mc-g">
    ${MB21Lista.DATI_PERSONA.map(([k]) => campiPersona[k]).join('\n')}
    </div>`;
  const altriAttivita = `<div class="campo"><label>Contatto e/o Incaricato di</label><input id="f-ref" list="f-ref-nomi" placeholder="—" value="${esc(c ? c.referral_di || '' : '')}">
      <datalist id="f-ref-nomi">${miei.map(r => `<option value="${esc(r.nome)}">`).join('')}</datalist></div>
    ${campoInteresse(c && c.area, opz, conStorico)}
    <div class="campo"><label>Note</label><textarea id="f-note" class="nota-lunga" rows="2" maxlength="${max(MB21Lista.MAX_NOTA_PERSONA, c && c.note)}">${esc(c ? c.note || '' : '')}</textarea><div class="conta" data-conta="f-note"></div></div>`;   // nota 241
  // Lista Nomi L4 (Ignazio 23/10): un contatto NUOVO mostra subito nome, telefono e categoria (con «Ha un account cliente», che si vede solo per un Cliente);
  // il resto sta nella riga chiusa «Altre informazioni». Dalla nota 160 il modulo è solo per il nome nuovo: una scheda che c'è già si cambia nei Dati.
  const corpo = `<div class="riquadro mc-g" style="margin-top:14px">${campoNome}${campoTel}${campoCat}${campoAccount}</div>
    <details class="mc-altri"><summary>Altre informazioni</summary>${datiPersona}<h4 class="mc-t">Per l'attività</h4><div class="riquadro mc-g">${altriAttivita}</div></details>`;
  velo.innerHTML = `<div class="foglio alto mc">
    <div class="mc-testa ${classeCat(c ? c.categoria : poi.categoria)}" id="mc-testa"><span class="ts-pastiglia">${c ? esc(iniziali(c.nome)) : ic('persona')}</span>
      <div><small>Aggiungi un nuovo contatto${esc(aNome())}</small><b>Nuovo nome</b></div><button id="chiudi" aria-label="Chiudi">${ic('chiudi')}</button></div>
    ${nuovo ? '<p class="sotto mc-basta">bastano nome, telefono e categoria: il resto quando vuoi</p>' : ''}
    ${corpo}
    <div class="mc-fondo"><button class="link" id="annulla">Annulla</button><button class="primario" id="invia" disabled>Salva</button></div>
  </div>`;
  document.body.appendChild(velo);
  const $ = id => velo.querySelector('#' + id);
  const chiudi = () => velo.remove();
  const lascia = () => { chiudi(); if (poi.chiuso) poi.chiuso(); };
  $('chiudi').onclick = lascia;
  $('annulla').onclick = lascia;
  // la tendina della categoria (nota Pagine 127) scrive nel menu nascosto e avvisa il modulo, come se si fosse scelto dal menu; scelta una, si richiude
  const collegaCategoria = () => {
    collegaTendine5($('f-cat-tnd'));
    $('f-cat-tnd').querySelectorAll('[data-cat]').forEach(b => b.onclick = () => {
      $('f-cat').value = b.dataset.cat;
      $('f-cat-tnd').innerHTML = tendinaCategoria(categorie, b.dataset.cat);
      collegaCategoria();
      $('mc-testa').className = 'mc-testa ' + classeCat(b.dataset.cat);
      $('f-cat').dispatchEvent(new Event('change'));
    });
  };
  collegaCategoria();
  const controlla = () => {
    // Lista Nomi L4 (Ignazio 23/10): finché manca qualcosa, il bottone spento dice cosa (come «Scegli almeno un nome» in Scarica nomi e numeri)
    const manca = !$('f-nome').value.trim() ? 'Scrivi il nome' : !$('f-cat').value ? 'Scegli la categoria' : '';
    $('invia').disabled = !!manca; $('invia').textContent = manca || 'Salva';
    velo.querySelectorAll('[data-conta]').forEach(d => contaLettere($(d.dataset.conta), d));   // L1: il conto solo nelle ultime 10 lettere
    allungaNota($('f-note'));   // nota 241: la nota si allunga scrivendo
    avvisaArchiviati();
  };
  // Nuovo nome che c'è già tra gli archiviati (nota 012, Ignazio 05/10): mentre si scrive, sotto il nome «C'è già Carla Verdi tra gli archiviati»
  // con «Ripristina» a un tocco (chiude il modulo e rimette la scheda com'era: stessa funzione del menu «…»). In modifica non serve.
  const avvisaArchiviati = () => {
    const box = $('f-arch');
    if (!box || !nuovo) return;
    const uguali = MB21Lista.archiviatiUguali(LS.righe, { nome: $('f-nome').value, telefono: MB21Lista.componiTelefono($('f-prefisso').value, $('f-tel').value), utenteId: proprietario });
    box.hidden = !uguali.length;
    if (!uguali.length) { box.innerHTML = ''; return; }
    box.innerHTML = uguali.slice(0, 3).map(d => `<div>C'è già <b>${esc(d.nome)}</b>${d.telefono ? ' · ' + esc(d.telefono) : ''} tra gli archiviati. <button type="button" class="link" data-ripristina="${esc(d.id)}">Ripristina</button></div>`).join('');
    box.querySelectorAll('[data-ripristina]').forEach(b => { b.onclick = () => { const d = uguali.find(x => x.id === b.dataset.ripristina); chiudi(); ripristina(d); }; });
  };
  velo.querySelectorAll('input, select, textarea').forEach(el => { el.oninput = controlla; el.onchange = controlla; });   // textarea: la nota (nota 241)
  collegaInteresse(velo, controlla);   // nota 098: Interesse in due scelte; dopo la riga sopra, che altrimenti ne prende il posto (dal controllo, 21/12/2026)
  const altre = velo.querySelector('.mc-altri'); if (altre) altre.addEventListener('toggle', () => allungaNota($('f-note')));   // aperte «Altre informazioni», la nota si vede intera
  controlla();
  // Compleanno (cantiere 30): la Lista non ce l'ha, si legge da `contatti` all'apertura del modulo. Finché non è stato letto
  // (o se la lettura non riesce) il salvataggio NON lo tocca: meglio non poterlo cambiare che cancellarlo per sbaglio.
  // Il sesso (cantiere 40) segue la stessa regola: si legge da `contatti` e si salva solo se è stato letto
  // Nota 094 M2: finché la lettura non arriva i tre campi sono spenti con «Carico…» (prima si potevano toccare e la lettura ci scriveva sopra);
  // se non arriva restano spenti con «Non caricati: riapri per cambiarli».
  let compleannoLetto = nuovo;
  const DA_LEGGERE = ['f-cg', 'f-cm', 'f-ca', 'f-sesso', 'f-lavoro'];
  // V4 Vendite (Ignazio 22/10): «Ha un account cliente: ordina da solo», solo per i Clienti (contatti.account_cliente_dal). Come il compleanno:
  // si legge a parte (o dalla scheda aperta) e il salvataggio lo tocca solo se è stato letto e se è cambiato; «Sì» tiene la data di prima o mette oggi.
  const account = { letto: nuovo, prima: null, si: false };
  const segnaAccount = () => {
    $('f-account-campo').style.display = $('f-cat').value === 'Cliente' && account.letto ? '' : 'none';
    velo.querySelectorAll('[data-account]').forEach(b => b.classList.toggle('scelto', (b.dataset.account === 'si') === account.si));
    $('f-account-dal-posto').style.display = account.si ? '' : 'none';   // 080: la data solo con «Sì»
    if (account.si && !$('f-account-dal').value) $('f-account-dal').value = account.prima || MB21Coda.oggiRoma();   // la data salvata, o oggi se è nuovo
  };
  velo.querySelectorAll('[data-account]').forEach(b => b.onclick = () => { account.si = b.dataset.account === 'si'; segnaAccount(); });
  $('f-cat').addEventListener('change', segnaAccount);
  segnaAccount();
  // Un numero incollato con il prefisso («+39 338 1234567», «0039…») non resta «+39» accanto a «+39…»: il prefisso va nella casella del prefisso,
  // nel campo resta il numero (nota 080). Il salvataggio comunque lo componeva giusto; era solo la vista che sembrava doppia.
  $('f-citta').addEventListener('input', () => { leggiComuni(); }, { once: true });   // l'elenco dei comuni arriva mentre si scrive, non al Salva
  $('f-tel').addEventListener('input', () => {
    const v = $('f-tel').value;
    if (!/^\s*(\+|00)/.test(v)) return;
    const intero = MB21Lista.componiTelefono('+39', v);
    const { prefisso, numero } = intero ? MB21Lista.separaTelefono(intero) : {};
    const casella = $('f-prefisso');
    if (prefisso && numero && [...casella.options].some(o => o.value === prefisso)) { casella.value = prefisso; $('f-tel').value = numero; }
  });
  $('invia').onclick = async () => {
    const telefono = MB21Lista.componiTelefono($('f-prefisso').value, $('f-tel').value);
    const riga = {
      nome: $('f-nome').value.trim(), telefono, fascia_eta: $('f-eta').value || null,
      professione: $('f-prof').value.trim() || null, citta: $('f-citta').value.trim() || null,
      categoria: $('f-cat').value, referral_di: $('f-ref').value.trim() || null,
      area: $('f-area').value || null, note: $('f-note').value.trim() || null,
    };
    // Località con la provincia (nota Fondamenta 016, Ignazio 31/10 «sì, in automatico»): la stessa regola di «Da completare»; l'elenco si legge solo
    // se la città non ha già le parentesi (frazioni, estero e città non trovate restano come scritte)
    if (riga.citta && !/[()]/.test(riga.citta)) riga.citta = MB21Lista.cittaConProvincia(riga.citta, await leggiComuni());
    const compleanno = MB21Rubrica.compleannoDalModulo($('f-cg').value, $('f-cm').value, $('f-ca').value);
    if (compleanno === 'errore') return mostraToast('Compleanno: scegli giorno e mese di una data che esiste (l\'anno di 4 cifre, se lo sai)');
    if (account.letto && riga.categoria === 'Cliente') {   // V4: solo se letto e cambiato (prima della migrazione la colonna non si tocca)
      // 080: con «Sì» la data scritta (vuota: quella di prima, o oggi), mai nel futuro; si salva solo se cambia
      const dal = account.si ? $('f-account-dal').value || account.prima || MB21Coda.oggiRoma() : null;
      if (dal && dal > MB21Coda.oggiRoma()) return mostraToast('Cliente con account: la data «dal» non può essere nel futuro');
      if (dal !== account.prima) riga.account_cliente_dal = dal;
    }
    if (compleannoLetto) { riga.compleanno = MB21Rubrica.dataCompleanno(compleanno); riga.sesso = $('f-sesso').value || null; riga.lavoro = $('f-lavoro').value || null; }
    riga.user_id = proprietario;
    $('invia').disabled = true;
    const esito = await salvaNomeNuovo(riga, { apri: poi.salvato ? 'Scegli questa' : 'Apri la scheda' });   // L9: doppioni, salvataggio, riga nuova nella Lista
    if (esito.esistente) {   // nota 259: invece del doppione, la scheda che c'è già (per l'appuntamento: quella persona)
      chiudi();
      const gia = LS.righe.find(x => x.id === esito.esistente.id) || esito.esistente;
      if (poi.salvato) return poi.salvato(gia);
      return apriContattoDa(gia.id, ['agenda', 'oggi'].includes(ST.tab) ? ST.tab : null);
    }
    if (esito.annullato) { $('invia').disabled = false; return; }
    if (esito.errore) { $('invia').disabled = false; return mostraToast('Non salvato: controlla la connessione e riprova.'); }
    chiudi();
    mostraToast(`${riga.nome} aggiunto`);
    if (poi.salvato) return poi.salvato(esito.riga);   // M7: si torna a chi ha aperto il modulo (l'appuntamento)
    // M5: salvato un nome nuovo, si apre subito la sua scheda (se la riga non c'è, la Lista si rilegge come prima)
    if (LS.righe.some(x => x.id === esito.riga.id)) { LS.ritorno = null; apriScheda(esito.riga.id); }
    else ricaricaERidisegna();
    if (riga.categoria === 'Partner') domandaInvito({ ...riga, user_id: proprietario });
  };
}

// La tendina della Categoria (nota Pagine 127): chiusa dice la scelta col suo pallino, aperta l'elenco con ✓ e, sotto «Non collegato», cosa vuol dire.
// Nel modulo del nome nuovo (la sezione Dati, dal seguito della nota 160, ha le pastiglie col colore della categoria) e, dalla nota Pagine 161, nella card
// aperta di «Da catalogare»: lì `voce(k, i)` dà gli attributi del tasto (data-cataloga…), il nome scritto («Archivia») e la classe («no»: in rosso).
function tendinaCategoriaHtml(categorie, scelta, voce = k => ({ attr: `data-cat="${esc(k)}"` })) {
  const pallino = k => `<i class="mc-pallino ${classeCat(k)}"></i>`;
  const voci = categorie.map((k, i) => { const v = voce(k, i), classe = [k === scelta ? 'scelto' : '', v.classe || ''].filter(Boolean).join(' ');
    return `<button type="button" class="${classe}" ${v.attr}><span>${pallino(k)}${esc(v.nome || MB21Lista.nomeCategoria(k))}${MB21Lista.SPIEGA_CATEGORIA[k] ? `<small>${esc(MB21Lista.SPIEGA_CATEGORIA[k])}</small>` : ''}</span>${k === scelta ? '<b>✓</b>' : ''}</button>`; }).join('');
  const nome = k => esc(MB21Lista.nomeCategoria(k));
  return tendina5Html(categorie.includes(scelta) ? `<b>${pallino(scelta)}${nome(scelta)}</b>` : '<small>Scegli la categoria</small>', voci);
}

// Nota 160: le porte di «Modifica» (i tre puntini della Lista, «Nuova azione» senza categoria) aprono la sezione Dati della scheda.
// `poi.poiAzione` (S5c): sopra la categoria «Per segnare un'azione serve la categoria»; scelta, si apre «Nuova azione».
function apriDatiDi(c, poi = {}) {
  if (!LS.contatto || LS.contatto.id !== c.id) { LS.apriSezione = 'dati'; apriScheda(c.id, { daLista: ST.tab === 'lista' && !LS.ritorno }); }
  if (!LS.contatto || LS.contatto.id !== c.id) return;
  LS.dopoCategoria = poi.poiAzione ? 'azione' : null;
  LS.sezione = 'dati';
  disegnaScheda();
}

// Il salvataggio di una scheda che c'è già (nota 160: prima stava dentro «Modifica»; ora lo usa la sezione Dati, un campo alla volta).
// `cambi` = i campi cambiati. Come prima: la località con la provincia (nota Fondamenta 016); i doppioni se cambiano nome o telefono
// («Salvo lo stesso?»); la categoria con la funzione giusta (nota 094 M1: Archiviato = `archivia_contatto`, da Archiviato = `ripristina_contatto`
// e poi la categoria scelta, da senza categoria = `cataloga_contatto`); la riga della Lista riletta.
// → { ok, archiviare, ripristinare, catalogo, invito } · { annullato } · { errore: true | 'categoria' }
async function salvaContatto(c, cambi, { senzaDoppioni = false } = {}) {
  const riga = { ...cambi };
  if (riga.citta && !/[()]/.test(riga.citta)) riga.citta = MB21Lista.cittaConProvincia(riga.citta, await leggiComuni());
  if (!senzaDoppioni && (riga.nome || riga.telefono)) {
    const doppi = MB21Lista.trovaDoppioni(LS.righe, { nome: riga.nome || '', telefono: riga.telefono || '', utenteId: c.user_id, escludiId: c.id });
    if (doppi.length && !await chiediConferma('Salvo lo stesso?', testoDoppioni(doppi, c.user_id, { nome: riga.nome || c.nome, telefono: riga.telefono || c.telefono }), 'Salva lo stesso')) return { annullato: true };
  }
  const cat = 'categoria' in riga ? riga.categoria : c.categoria;
  const archiviare = 'categoria' in riga && cat === 'Archiviato' && c.categoria !== 'Archiviato';
  const ripristinare = 'categoria' in riga && c.categoria === 'Archiviato' && cat !== 'Archiviato';
  const catalogo = 'categoria' in riga && !archiviare && !ripristinare && !c.categoria && !!cat;
  const dati = { ...riga };
  if (archiviare || ripristinare || catalogo) delete dati.categoria;   // la categoria la cambia dopo la funzione giusta
  if (Object.keys(dati).length) {
    const { error } = await dbq('modifica contatto', supa.from('contatti').update({ ...dati, aggiornato_il: new Date().toISOString() }).eq('id', c.id));
    if (error) return { errore: true };
  }
  let errCat = null;
  if (catalogo) ({ error: errCat } = await dbq('cataloga', supa.rpc('cataloga_contatto', { p_contatto: c.id, p_categoria: cat })));
  else if (archiviare) ({ error: errCat } = await dbq('archivia', supa.rpc('archivia_contatto', { p_contatto: c.id })));
  else if (ripristinare) {
    ({ error: errCat } = await dbq('ripristina', supa.rpc('ripristina_contatto', { p_contatto: c.id })));
    // tornato com'era: se si è scelta un'altra categoria, si cambia (senza categoria di prima: `cataloga_contatto`, rientro domani)
    if (!errCat && cat !== c.categoria_prec) ({ error: errCat } = await dbq('categoria dopo il ripristino', c.categoria_prec
      ? supa.from('contatti').update({ categoria: cat, aggiornato_il: new Date().toISOString() }).eq('id', c.id)
      : supa.rpc('cataloga_contatto', { p_contatto: c.id, p_categoria: cat })));
  }
  await aggiornaRiga(c.id);   // la riga della Lista com'è adesso (L7)
  if (errCat) return { errore: 'categoria' };
  return { ok: true, archiviare, ripristinare, catalogo, invito: 'categoria' in riga && cat === 'Partner' && c.categoria !== 'Partner' };
}

// «Portato da» uguale dappertutto (decisione di Ignazio 15/09): Agenda, Report, Griglia PM, scheda contatto.
// Aggiunge `portatoNome` alle azioni con portato_da (una lettura sola dei nomi). Senza rete i nomi restano vuoti.
async function aggiungiPortatoDa(azioni) {
  let ids = [...new Set(azioni.map(a => a.portato_da).filter(Boolean))];
  if (!ids.length) return azioni;
  const nomi = {};
  // da MB Plan i nomi arrivano già con apri_agenda() (`PRE.dati.portato_da`, pagina-dashboard.js): si chiedono alla rete solo quelli che mancano
  if (typeof PRE !== 'undefined' && PRE.dati && Array.isArray(PRE.dati.portato_da)) {
    for (const x of PRE.dati.portato_da) nomi[x.id] = x.nome;
    ids = ids.filter(id => nomi[id] === undefined);
  }
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await dbq('nomi portato da', supa.from('contatti').select('id, nome').in('id', ids.slice(i, i + 200)));
    for (const x of data || []) nomi[x.id] = x.nome;
  }
  for (const a of azioni) a.portatoNome = nomi[a.portato_da] || null;
  return azioni;
}
const rigaPortato = nome => nome ? `${ic('squadra')} Portato da ${esc(nome)}` : '';

// (La spunta del passo dell'Avvio dopo l'esito di un incontro, cantiere 48, la fa ora la funzione `chiudi_azione` del database insieme alla chiusura: nota 045, 03/10.)
// la scheda e l'elenco già letti restano allineati (senza rileggere)
function passoInCache(contattoId, col, valore) {
  for (const r of [LS.contatto, ...(LS.righe || [])]) if (r && r.id === contattoId) r[col] = valore;
}

// Il processo lasciato a metà mentre si guarda la scheda (dopo «Sì» a «Hai condiviso la traccia di apertura?»): quando si torna indietro (o si cambia
// pagina) riprende, una volta sola e solo per quella persona, entro mezz'ora.
function eseguiDopoScheda(contattoId) {
  const d = LS.dopo;
  LS.dopo = null;
  if (d && (!contattoId || d.id === contattoId) && Date.now() - d.quando < 30 * 60000) setTimeout(d.fn, 600);
}
