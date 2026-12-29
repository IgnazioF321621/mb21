// MB21 · MB Plan (l'Agenda, cantiere 41): la pagina — foglio del giorno, Settimana, Mese, Anno (P9, 23/10: niente più Periodo WES),
// cose da fare (ognuna legata a una persona o al Team, LdS, Network 21, Amway: dal 05/10/2026 niente più Modelli personali né Progetti), Timeline, cerca, trascinamento. Spostata così com'era da index.html il 23/09/2026 (Ignazio:
// «ok procedi»), codice identico. Si carica prima dello script della pagina: solo definizioni e ascolti, che usano le
// funzioni di index.html (supa, dbq, esc, ic, mostraToast, versione…) soltanto quando partono.
// Le regole pure stanno in agenda.js (MB21Agenda), le prove in tools/banco/prova_agenda*.js.

// ── AGENDA (Fase 4) ──────────────────────────────────────
// Giornata a linea del tempo (brief Fase 4): striscia di 7 giorni, appuntamenti del giorno in ordine d'ora,
// telefonate del giorno, appuntamenti passati senza esito, [+] nuovo appuntamento. Logica pura in agenda.js.
// Appuntamenti = righe di `azioni` con tipo ≠ Contatto (per data inizio) + Contatti con data scelta (dalla coda).
const LIMITE_SENZA_ESITO = 50;   // quanti «senza esito» si leggono; se sono tanti «Da chiudere» dice «N+» (nota 021; P3: non più in una pastiglia)
const AG = { telAperti: new Set(), giorno: null, settimana: [], azioni: [], passati: [], aperta: null, telefonate: null, vista: null, portato: null, cose: [], legame: null, filtro: '' };


// Attesa ed errori con gli stessi colori della pagina («La rotta»), senza il lampo bianco
const vesteAgenda = html => (typeof agRotta === 'function' && agRotta() ? `<div class="rt rt-ag ${aspettoAdesso()}">${html}</div>` : html);
async function apriAgenda(giorno) {
  // nota Pagine 215 (Ignazio 29/11: dai Giorni il tocco «mi riporta nella schermata giorno»): nella vista Giorni un giorno già tra le colonne non le sposta
  // (dopo un foglio, un esito o uno spostamento nello stesso tratto si resta con le stesse colonne); un giorno fuori le fa partire da lì, come prima
  if (AG.vista === 'giorni' && giorno && AG.giorno && giorno > AG.giorno && giorno < MB21Agenda.spostaGiorno(AG.giorno, quantiGiorni())) giorno = AG.giorno;
  AG.giorno = giorno || AG.giorno || MB21Coda.oggiRoma();
  AG.oggiVisto = MB21Coda.oggiRoma();   // il giorno di Roma in cui è stata disegnata: serve a capire se al ritorno nell'app è passata la notte
  const mia = AG.richiesta = (AG.richiesta || 0) + 1;   // due aperture ravvicinate: disegna solo l'ultima (nota 021)
  if (!AG.vista) AG.vista = vistaSalvata();   // cantiere 37: si riapre come l'hai lasciata
  if (vistaSezione()) AG.giorno = AG.oggiVisto;   // nota 218: Prossimi, Compiti e Da chiudere partono sempre da oggi
  // nota Pagine 215: «Carico l'Agenda…» solo se MB Plan non è già sullo schermo (qualsiasi vista: il titolo .sc-titolo c'è in tutte). Prima guardava solo la
  // striscia della settimana del Giorno: nei Giorni e nella Settimana, dopo ogni trascinamento, la pagina (con le frecce ↶ ↷) spariva per la rilettura
  if (!app.querySelector('.ag-settimana, .sc-titolo')) app.innerHTML = vesteAgenda(`<h1>Agenda</h1><div class="vuoto">Carico l'Agenda…</div>`);
  try { await caricaAgenda(); }
  catch (e) {
    console.error('[MB21] MB Plan', e);
    app.innerHTML = vesteAgenda(`<h1>Agenda</h1><div class="avviso">Non riesco a caricare l'Agenda. Controlla la connessione e riprova.<br><small>${esc(String(e && e.message || e))}</small></div>${versione()}`);
    return;
  }
  if (mia !== AG.richiesta) return;
  // se il disegno si rompe, la pagina lo dice invece di restare su «Carico…» (22/09: pagina ferma senza spiegazione)
  try { disegnaAgenda(); }
  catch (e) {
    console.error('[MB21] MB Plan disegno', e);
    app.innerHTML = vesteAgenda(`<h1>Agenda</h1><div class="avviso">L'Agenda non riesce a disegnare la pagina.<br><small>${esc(String(e && e.message || e))}</small></div>${versione()}`);
  }
}

// Tornando nell'app (nota 021, Ignazio 04/10: «apre sempre su oggi e si aggiorna da sola»): se è passata la notte MB Plan va su oggi,
// se no resta sul giorno guardato; in tutti e due i casi rilegge, così si vedono le spunte fatte dall'altro telefono. Non tocca niente
// se si sta scrivendo (un foglio aperto o un campo con del testo) né se si è stati via meno di mezzo minuto.
let agNascostaDal = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { agNascostaDal = Date.now(); return; }
  if (!agNascostaDal || Date.now() - agNascostaDal < 30000) return;
  agNascostaDal = 0;
  if (!ST.utente || ST.tab !== 'agenda' || !AG.giorno) return;
  if (document.querySelector('.velo')) return;
  const f = document.activeElement;
  if (f && f.tagName && /^(INPUT|TEXTAREA)$/.test(f.tagName) && f.value) return;
  const oggi = MB21Coda.oggiRoma();
  AG.lettaAlle = 0;   // al ritorno si rilegge comunque (le spunte dell'altro telefono), anche dentro i 15 minuti della memoria
  apriAgenda(AG.oggiVisto && AG.oggiVisto !== oggi ? oggi : AG.giorno);
});

// Riaprire MB Plan entro 15 minuti (Ignazio 05/10: «portiamo a 15») sullo stesso giorno, per la stessa persona, senza nessuna scrittura nel frattempo, riusa quello che ha già letto
// (note 013/017, registri Supabase): prima ogni tocco sul tab, o ogni ritorno da una scheda, rifaceva le 10-12 richieste.
const AG_FRESCA_MS = 15 * 60000;
const chiaveAgenda = () => `${visto().id}|${vediTutti() ? 'tutti' : ''}|${AG.giorno}|${AG.vista}|${AG.tutteLeCose ? 1 : 0}`;
const agendaFresca = () => !!AG.lettaAlle && AG.lettaChiave === chiaveAgenda() && Date.now() - AG.lettaAlle < AG_FRESCA_MS
  && (typeof SCRITTURE === 'undefined' || SCRITTURE.ultima < AG.lettaAlle);
// Una lettura per schermata (Pagine 029 / Fondamenta 031, 07/10/2026): `apri_agenda()` (migrazione 20261007210000) restituisce in UNA richiesta le 12-14
// letture dell'apertura di MB Plan. Usa `PRE.dati` e `letta` di pagina-dashboard.js: ogni lettura chiede prima lì e, se la chiave manca o la funzione non
// c'è ancora, fa la sua richiesta come prima. Con «Tutti» non si usa. Alla fine (anche in errore) `PRE.dati` si svuota: le letture dopo tornano alla rete.
async function caricaAgenda() {
  try { await caricaAgendaLetture(); } finally { PRE.dati = null; }
}
async function caricaAgendaLetture() {
  const A = MB21Agenda;
  if (agendaFresca()) return;
  AG.lettaAlle = 0;
  AG.settimana = A.settimana(AG.giorno);
  // si legge la settimana E la griglia del mese (6 settimane): servono i pallini del mese nella colonna destra (22/09)
  const griglia0 = A.settimana(AG.giorno.slice(0, 8) + '01')[0], griglia1 = A.spostaGiorno(griglia0, 42);
  // Modello Woday, fase 2: la vista Giorni (fino a 4 giorni dopo AG.giorno) è già dentro la griglia del mese, che arriva sempre almeno al 5° giorno dopo la fine del mese
  const da = A.isoDaRoma(griglia0 < AG.settimana[0] ? griglia0 : AG.settimana[0], '00:00');
  const a = A.isoDaRoma(griglia1 > A.spostaGiorno(AG.settimana[6], 1) ? griglia1 : A.spostaGiorno(AG.settimana[6], 1), '00:00');
  const oggi = MB21Coda.oggiRoma(), adesso = new Date().toISOString();
  const ids = idVisti();   // Partner Select (lavoro 3): il partner scelto, o tutti
  // Solo gli ultimi 12 mesi (Ignazio 04/10, nota 021): le non fatte del passato e le cose di mese, settimana e periodo più vecchie di un anno
  // non si leggono più a ogni apertura; «Vedi tutto» in fondo al foglio le carica (AG.tutteLeCose). Le cose dell'anno sono poche e restano sempre.
  const limite = AG.tutteLeCose ? null : A.spostaGiorno(oggi, -366), dal = limite ? `,giorno.gte.${limite}` : '';
  const coseDa = griglia0 < AG.settimana[0] ? griglia0 : AG.settimana[0], coseA = griglia1 > AG.settimana[6] ? griglia1 : AG.settimana[6];
  AG.lettiDa = null;   // nota 184: i giorni letti (appuntamenti, spazi, ricevuti), [lettiDa, lettiA): si scrivono a lettura finita
  PRE.dati = null;
  const di = chiGuardo();
  if (!vediTutti()) try {
    const { data, error } = await dbq('Agenda in una lettura', supa.rpc('apri_agenda', { p_utente: visto().id, p_giorno: AG.giorno, p_da: da, p_a: a,
      p_cose_da: coseDa, p_cose_a: coseA, p_limite: limite, p_spazi: vediSpazi(), p_oggi: oggi }));
    if (!error && data && typeof data === 'object' && Array.isArray(data.appuntamenti) && di === chiGuardo()) PRE.dati = data;
  } catch (e) { PRE.dati = null; }
  const richieste = [
    letta('appuntamenti', 'agenda appuntamenti', () => supa.from('azioni').select(CAMPI_AZIONE).in('user_id', ids).neq('tipo_azione', 'Contatto').gte('inizio', da).lt('inizio', a)),
    // Contatti: richiami/appuntamenti dati dalla coda (data scelta) e telefonate programmate dall'Agenda (non completate)
    letta('contatti', 'agenda contatti', () => supa.from('azioni').select(CAMPI_AZIONE).in('user_id', ids).eq('tipo_azione', 'Contatto')
      .or(`and(data_scelta.gte."${da}",data_scelta.lt."${a}"),and(data_scelta.is.null,completata.eq.false,inizio.gte."${da}",inizio.lt."${a}")`)),
    letta('senza_esito', 'agenda senza esito', () => supa.from('azioni').select(CAMPI_AZIONE).in('user_id', ids).neq('tipo_azione', 'Contatto').eq('completata', false).lt('inizio', adesso).order('inizio', { ascending: false }).limit(LIMITE_SENZA_ESITO)),
  ];
  const conferme = AG.giorno === oggi ? Promise.all([caricaConferme(), caricaRiordini(oggi)]) : null;   // cantiere 29: stesso elenco del riquadro in Dashboard
  if (vediTutti()) { /* telefonate e rientri sono di un partner */ }
  else if (AG.giorno === oggi) richieste.push(letta('stato', 'stato di oggi', () => supa.rpc('stato_oggi', guardoAltri() ? { p_utente: visto().id } : {})));
  else if (AG.giorno > oggi) richieste.push(letta('rientri', 'rientri del giorno', () => supa.from('contatti_coda').select('id, nome, categoria').eq('user_id', visto().id).eq('rientro_il', AG.giorno).order('nome').limit(300)));
  // Cose da fare (cantiere 41): quelle della settimana più tutte le non fatte del passato (si riportano a oggi).
  // Con «Tutti» niente: sono un foglio personale, non un elenco di squadra.
  const cose = vediTutti() ? null : letta('cose', 'cose da fare', () => supa.from('cose_da_fare').select('*, contatti(nome, categoria)').eq('user_id', visto().id)
    .or(`and(giorno.gte.${coseDa},giorno.lte.${coseA}),and(giorno.lt.${oggi},fatto_il.is.null${dal}),and(scala.eq.mese${dal}),and(scala.eq.settimana${dal}),and(scala.eq.periodo${dal}),scala.eq.anno`));   // + le cose del mese e della settimana   // le spunte Core del mese vivono sul primo del mese
  // c'è qualcosa di più vecchio che non si legge? (solo se serve il «Vedi tutto»; una chiamata leggera, senza righe; da apri_agenda arriva il numero)
  const vecchie = vediTutti() || !limite ? null : letta('cose_vecchie', 'cose più vecchie', () => supa.from('cose_da_fare').select('id', { count: 'exact', head: true }).eq('user_id', visto().id)
    .lt('giorno', limite).is('fatto_il', null).is('progetto_id', null).is('modello_id', null).is('core', null).in('scala', ['giorno', 'settimana', 'mese', 'periodo']))
    .then(r => (r.count === undefined ? { count: Number(r.data) || 0, error: r.error } : r));
  const [app1, ric, pas, tel] = await Promise.all(richieste);
  await conferme;
  // gli spazi della settimana preparati prima («Modello appuntamenti settimanale», 27/09): solo l'Admin, per ora
  const spazi = vediSpazi() ? letta('spazi', 'spazi', () => supa.from('spazi').select('*').eq('user_id', visto().id).gte('inizio', da).lt('inizio', a).order('inizio')) : null;
  // gli impegni ricevuti da altri (nota 027): mai con «Tutti»; se la funzione non c'è ancora o non risponde, l'Agenda si apre senza di loro
  const ricevuti = vediTutti() ? null : guardoAltri() ? dbq('impegni ricevuti', chiediRicevuti(da, a)) : letta('ricevuti', 'impegni ricevuti', () => chiediRicevuti(da, a));   // apri_agenda dà quelli di chi è entrato
  const [cd, sp, vc, rc] = await Promise.all([cose, spazi, vecchie, ricevuti, caricaFrontali(), caricaCoachYes(), AG.giorno === oggi ? caricaCompleanni(oggi) : null]);   // nota 001: chi ha una nota Coach Yes, letto una volta ogni 15 minuti; L10: i compleanni di oggi, una volta al giorno
  AG.cosePiuVecchie = !!(vc && !vc.error && vc.count > 0);
  AG.spazi = sp && !sp.error ? sp.data : [];   // se la lettura non riesce, MB Plan si apre lo stesso, senza spazi
  AG.ricevuti = rc && !rc.error && Array.isArray(rc.data) ? rc.data : [];
  for (const r of [app1, ric, pas, tel, cd]) if (r && r.error) throw r.error;
  // una telefonata scelta a mano senza orario (nota 012) sta solo in coda, in Dashboard: in Agenda entra quando ha un'ora o quando è fatta (allora l'ora è quella)
  AG.azioni = MB21Agenda.azioniAgenda([...app1.data, ...ric.data]);   // la stessa regola del riquadro AGENDA di Oggi (nota 098)
  AG.senzaOra = ric.data.filter(a => a.senza_ora && a.scelta_a_mano && !a.completata);   // Ignazio 28/11/2026: si vedono in cima al loro giorno (Giorni, Settimana)
  AG.passati = pas.data;
  // il promemoria «Ti eri detto…» (cantiere 42) per gli impegni ancora da fare e i richiami dalla coda: si legge insieme al resto
  const ricordi = caricaRicordi([...AG.azioni, ...AG.passati].filter(e => !e.esito || (e.tipo_azione === 'Contatto' && e.data_scelta)).map(e => e.contatto_id));
  AG.cose = cd ? cd.data.map(MB21Agenda.senzaPeriodo) : [];   // P9: le cose del vecchio Periodo WES stanno nel Mese del loro giorno
  const w = await letta('wes', 'WES', () => supa.from('wes').select('data, giorno').order('data'));
  AG.wes = w.error ? [] : w.data;
  if (AG.vista === 'anno') { const y = AG.giorno.slice(0, 4); await caricaIntervallo(`${y}-01-01`, `${Number(y) + 1}-01-01`); }
  await aggiungiPortatoDa([...AG.azioni, ...AG.passati]);
  // Un giorno che deve venire (Ignazio 27/09): in coda contano solo le persone che quel giorno non hanno già un orario
  // fissato (un messaggio alle 10:30 si vede già tra gli impegni); toccando la pillola si vedono i nomi, non la Dashboard di oggi.
  const conOrario = new Set(MB21Agenda.eventiDelGiorno(AG.azioni, AG.giorno).map(e => e.contatto_id));
  AG.telefonate = !tel ? null : AG.giorno === oggi ? { oggi: true, ...tel.data } : { oggi: false, inCoda: (tel.data || []).filter(c => !conOrario.has(c.id)) };
  await ricordi;
  AG.lettiDa = A.partiRoma(da).giorno; AG.lettiA = A.partiRoma(a).giorno;   // nota 184: il foglio del «+» sa quali giorni ha già
  AG.lettaChiave = chiaveAgenda(); AG.lettaAlle = Date.now();   // letta adesso: per 15 minuti, senza scritture, non si rilegge
}

// ── Come si guarda l'Agenda (cantiere 37): «orario» (la griglia del giorno), «settimana», «elenco».
// La scelta si ricorda sul telefono: chi lavora a orario riapre a orario.
// Dal cantiere 41 (pagina formato NotePlan) le viste sono due: «giorno» (il foglio del giorno, con la griglia a orario
// nel cassetto «Timeline») e «settimana» (sette colonne). «orario» ed «elenco» salvati prima valgono come «giorno».
// Agenda P9 (Ignazio 23/10, «4 con anno»): quattro viste. Una vista «periodo» salvata prima sul telefono non c'è più: si apre il Giorno.
const VISTE = ['giorno', 'giorni', 'settimana', 'mese', 'anno'];
const CHIAVE_VISTA = 'mb21-agenda-vista';
// Ogni scala ha la sua icona e il suo colore (Ignazio 23/09): Giorno verde · Settimana blu · Mese viola · Anno arancio
const SCALE_MENU = [['giorno', 'Giorno', 'scala-giorno'], ['giorni', 'Giorni', 'scala-settimana'], ['settimana', 'Settimana', 'scala-settimana'], ['mese', 'Mese', 'scala-mese'], ['anno', 'Anno', 'scala-anno']];
const ALT_ORA = 58;        // quanto è alta un'ora nella griglia del giorno (px)
const ALT_ORA_SETT = 42;   // nella settimana: compressa, ma un impegno di mezz'ora resta leggibile
// Modello Woday, fase 2 (Ignazio 28/11/2026): la vista «Giorni», da 2 a 5 giorni affiancati a orario; quanti si ricorda sul dispositivo (3 la prima volta)
const CHIAVE_GIORNI = 'mb21-agenda-giorni';
function quantiGiorni() { try { const n = Number(localStorage.getItem(CHIAVE_GIORNI)); if (n >= 2 && n <= 5) return n; } catch (e) {} return 3; }
function vistaSalvata() {
  try { const v = localStorage.getItem(CHIAVE_VISTA); if (VISTE.includes(v) || SEZIONI_WD.includes(v)) return v; } catch (e) {}   // nota 218: anche le sezioni
  return 'giorno';
}
function cambiaVista(v) {
  AG.vista = v;
  try { localStorage.setItem(CHIAVE_VISTA, v); if (VISTE.includes(v)) localStorage.setItem(CHIAVE_VISTA_CAL, v); } catch (e) {}   // nota 218: l'ultima scala del Calendario
  AG.portato = null;   // la griglia si riposiziona su «adesso»
  // si ricarica: l'Anno legge i suoi dati solo nel caricamento (prima si apriva senza puntini: Ignazio 23/09)
  apriAgenda(AG.giorno);
}

// I richiami del giorno in una riga di pastiglie corte **sopra** la giornata (Ignazio 21/09: in fondo alla griglia non si guardavano più).
// Verifica Agenda P2 (Ignazio 23/10): oggi UNA pastiglia «Chi sento oggi? N» al posto di contatti, riordini e conferme: porta all'elenco
// unico della Dashboard («Chi sento oggi?», tappe 5-8). N = le righe ancora aperte di `elencoDiOggi()` (lo stesso conto della Dashboard);
// se la Dashboard non è ancora stata letta oggi il numero non c'è. Un giorno che deve venire: «N in coda» com'era (apre i nomi).
// La veste de «La rotta» (Ignazio 25/12/2026): pagina-agenda-rotta.js, se c'è ed è accesa
const inRotta = () => typeof agRotta === 'function' && agRotta();
function richiamiAgenda(oggi) {
  const voci = [];
  const t = AG.telefonate;
  if (t ? t.oggi : AG.giorno === oggi) {   // `t.oggi` lo mette caricaAgenda quando il giorno aperto è oggi
    const e = typeof elencoDiOggi === 'function' && ST.risultato && ST.oggi === oggi ? elencoDiOggi() : null;
    const n = e ? e.totale - e.fatti : null;
    if (n !== 0) voci.push(['ag-chi-sento', 'telefonate', 'telefonate', `Chi sento oggi?${n ? ` <b>${n}</b>` : ''}`]);
  } else if (t && t.inCoda && t.inCoda.length) voci.push(['ag-in-coda', 'telefonate', 'telefonate', `<b>${t.inCoda.length}</b> in coda`]);
  // P3 (Ignazio 23/10): «N senza esito» non sta più qui: gli appuntamenti senza esito sono in «Da chiudere» del Programma della settimana
  if (!voci.length) return '';
  if (typeof agRotta === 'function' && agRotta()) return raRichiami(voci);
  return `<div class="ag-rich">${voci.map(([id, tinta, icona, testo]) =>
    `<button id="${id}" class="${tinta}">${ic(icona)}<span>${testo}</span></button>`).join('')}</div>`;
}

// Ignazio 28/11/2026: nel Giorno, sotto le pillole, le telefonate scelte a mano senza orario di quel giorno (le stesse che Giorni e Settimana mettono
// in cima alla colonna); il tocco apre la telefonata, con «Metti un orario»
function senzaOraGiornoHtml() {
  const l = MB21Agenda.senzaOraDelGiorno(AG.senzaOra, AG.giorno);
  const m = a => MB21Agenda.contattoDiModo(a.modalita);   // nota 225: il segno e la parola del modo (✆ telefonata, ✉ messaggio, 🗣️ di persona)
  return l.length ? `<div class="ag-so-giorno">${l.map(a => `<button type="button" class="ag-so" data-so="${esc(a.id)}" title="${esc(m(a).nome)} senza orario"><i aria-hidden="true">${m(a).segno}</i><span>${esc((a.contatti && a.contatti.nome) || m(a).nome)} · senza orario</span></button>`).join('')}</div>` : '';
}

// ── Compie gli anni (Lista Nomi L10, Ignazio 23/10): nell'Agenda di oggi, sotto «Chi sento oggi?», chi compie gli anni con i bottoni per scrivere
// (SMS, WhatsApp, Telegram); il nome apre la scheda. Una lettura leggera al giorno per persona (i compleanni non stanno nella Lista): si tiene in
// memoria per quel giorno e quella persona (Partner Select); con «Tutti» niente. Se la lettura non riesce, l'Agenda si apre lo stesso, senza.
const chiaveCompleanni = oggi => `${visto().id}|${oggi}`;
async function caricaCompleanni(oggi) {
  if (vediTutti() || (AG.compleanni && AG.compleanni.chiave === chiaveCompleanni(oggi))) return;
  const righe = [], id = visto().id;
  for (let da = 0; da < 20000; da += 1000) {
    const { data, error } = await dbq('compleanni', supa.from('contatti').select('id, nome, telefono, categoria, compleanno').eq('user_id', id)
      .not('compleanno', 'is', null).is('eliminato_il', null).order('id').range(da, da + 999));
    if (error || !data) return;
    righe.push(...data);
    if (data.length < 1000) break;
  }
  AG.compleanni = { chiave: chiaveCompleanni(oggi), righe: MB21Lista.compieOggi(righe, oggi) };
}
function compleanniHtml(oggi) {
  const c = AG.giorno === oggi && !vediTutti() && AG.compleanni && AG.compleanni.chiave === chiaveCompleanni(oggi) ? AG.compleanni.righe : [];
  if (!c.length) return '';
  const scritti = compleanniScritti(oggi);
  return `<div class="ag-compleanni">${c.map(r => compleannoHtml(r, scritti.includes(r.id))).join('')}</div>`;
}
// Ignazio 25/12/2026: una riga stretta per persona (nome a sinistra, i tre tasti a destra); toccato un tasto per scrivere, la card si chiude e per quel giorno
// resta solo il nome, che apre sempre la scheda. L'app sa che si è aperto il messaggio, non se è partito. Vale su tutti i dispositivi (segni, pagina-allinea.js), solo i codici.
// Gli auguri già scritti (Ignazio 27/12/2026: «un messaggio preimpostato e simpatico di auguri, uguale per tutti», «anche il nome»): lo stesso testo col nome di
// battesimo (la prima parola di `nome`; se manca, senza); si aprono nella chat e si cambiano lì prima di inviare.
function auguri(nome) {
  const n = String(nome || '').trim().split(/\s+/)[0];
  return `Tanti auguri di buon compleanno${n ? ', ' + n : ''}! Festeggia alla grande! 🎉🎂🥂 un abbraccio e bacio grande 😘`;
}
function compleannoHtml(r, scritto) {
  const nome = `<button type="button" class="ag-comp-nome" data-compleanno="${esc(r.id)}">`;
  return scritto ? `<div class="ag-compleanno chiusa">${nome}${ic('compleanno')}<b>${esc(r.nome)}</b></button></div>`
    : `<div class="ag-compleanno">${nome}<span class="ag-comp-segno ${classeCat(r.categoria)}">${ic('compleanno')}</span><span><b>${esc(r.nome)}</b><small>Compie gli anni</small></span></button>${contattaHtml(r.telefono, true, auguri(r.nome))}</div>`;
}
const compleanniScritti = oggi => Object.keys(segniDi('compleanno|', oggi));
function segnaCompleannoScritto(id, oggi) { mettiSegni(['compleanno|' + id], 1, oggi); }
function collegaCompleanni() {
  app.querySelectorAll('.ag-compleanno').forEach(card => {
    const nome = card.querySelector('[data-compleanno]'), id = nome.dataset.compleanno, giorno = AG.giorno;
    nome.onclick = () => apriContattoDa(id, 'agenda');   // L10: il nome apre la scheda
    card.querySelectorAll('.contatta a:not(.spento)').forEach(a => { a.onclick = () => {
      segnaCompleannoScritto(id, giorno);
      const r = ((AG.compleanni && AG.compleanni.righe) || []).find(x => x.id === id);
      if (r && !guardoUno()) setTimeout(() => { if (card.isConnected) { card.outerHTML = compleannoHtml(r, true); collegaCompleanni(); } }, 400);   // dopo che il telefono ha aperto il messaggio
    }; });
  });
}

// Chi torna in coda in un giorno che deve venire, senza un orario fissato (27/09): i nomi, e la scheda a un tocco.
// Quel giorno le stesse persone saranno nella Dashboard, tra quelle da contattare.
function codaDelGiorno() {
  const lista = (AG.telefonate && AG.telefonate.inCoda) || [];
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto"><div class="testa-foglio"><h3>In coda ${esc(titoloGiorno(AG.giorno, MB21Coda.oggiRoma()).toLowerCase())}</h3><button id="cg-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
    <div class="vn-aiuto">${lista.length === 1 ? 'Questa persona torna' : 'Queste persone tornano'} da contattare quel giorno, senza un orario fissato. Quel giorno ${lista.length === 1 ? 'la trovi' : 'le trovi'} in Oggi, nei Contatti del giorno.</div>
    <div class="cg-lista">${lista.map(c => `<button data-contatto="${esc(c.id)}"><span class="ts-pastiglia ${classeCat(c.categoria)}">${esc(iniziali(c.nome))}</span><span>${esc(c.nome)}<small>${esc(c.categoria ? MB21Lista.nomeCategoria(c.categoria) : '')}</small></span>${ic('freccia')}</button>`).join('')}</div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('#cg-x').onclick = chiudi;
  velo.querySelectorAll('[data-contatto]').forEach(b => { b.onclick = () => { chiudi(); apriContattoDa(b.dataset.contatto); }; });
}

// ── Le cose da fare del giorno (cantiere 41): «Da fare», una lista sola, ognuna legata a chi o a cosa serve ──
// Dal 05/10/2026 (Ignazio) MB Plan ha solo «Da fare»: via i Modelli personali e i Progetti. Agenda P8 (Ignazio 23/10): il tipo (una persona
// della lista, Team, LdS, Network 21, Amway) è FACOLTATIVO, si sceglie dalla pastiglia «Tipo ▾» accanto al campo ed è solo un'etichetta (non
// manda niente a nessuno); sulla riga c'è la sua pastiglia colorata, senza tipo niente. Via la fila di pastiglie e il filtro in cima.
// Chi decide cosa si vede in che giorno è MB21Agenda.coseDelGiorno: una cosa non fatta ieri si vede oggi con «da <giorno>».
// Una riga: la spunta tonda, il testo e sotto la pastiglia del legame con, se ci sono, l'ora e «da GG/MM».
// Ignazio 28/11/2026 (scelta «Raccolte in N fatte ▸»): nel Da fare (Giorno, Settimana, Mese, Anno) le cose fatte non stanno più nell'elenco: in fondo
// una riga «N fatte ▸» le mostra con un tocco (per ritrovarle o rimetterle da fare). Aperta o chiusa si ricorda per scala finché si resta nell'app.
function righeCoseHtml(cose, sotto, chiave) {
  const aperte = cose.filter(c => !c.fatto_il), fatte = cose.filter(c => c.fatto_il), su = !!(AG.fatteAperte && AG.fatteAperte[chiave]);
  return aperte.map(c => rigaCosaHtml(c, 'data-cosa', sotto(c))).join('')
    + (fatte.length ? `<button type="button" class="ag-fatte" data-fatte="${esc(chiave)}" aria-expanded="${su}">${fatte.length === 1 ? '1 fatta' : `${fatte.length} fatte`} ${su ? '▾' : '▸'}</button>${su ? fatte.map(c => rigaCosaHtml(c, 'data-cosa', sotto(c))).join('') : ''}` : '');
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', ev => {
  const b = ev.target && ev.target.closest && ev.target.closest('.ag-fatte[data-fatte]');
  if (!b) return;
  AG.fatteAperte = { ...(AG.fatteAperte || {}), [b.dataset.fatte]: !(AG.fatteAperte && AG.fatteAperte[b.dataset.fatte]) };
  disegnaAgenda();
});
function rigaCosaHtml(c, attr, riportata) {
  const sotto = [oraDurata(c), riportata || '', c.ripeti ? '↻ ' + ((MB21Agenda.RIPETIZIONI.find(x => x[0] === c.ripeti) || [])[1] || '').toLowerCase() : ''].filter(Boolean).join(' · ');
  return `<div class="cosa${c.fatto_il ? ' fatta' : ''}" ${attr}="${esc(c.id)}">
      <button class="spunta" aria-label="${c.fatto_il ? 'Fatta: rimetti da fare' : 'Fatta'}">${c.fatto_il ? ic('fatto') : ''}</button>
      <button class="testo"><span>${testoConTag(c.testo)}</span><small class="cosa-sotto">${legamePastiglia(c)}${sotto ? `<em>${esc(sotto)}</em>` : ''}</small></button>
    </div>`;
}
// Il campo per aggiungere (P8, uguale in Giorno, Settimana, Mese, Anno e nella scala sopra): il testo e, accanto, «Tipo ▾» (facoltativo;
// resta quello dell'ultima cosa scritta, per averne di seguito dello stesso tipo). Invio o «+» salvano, con o senza tipo.
function nuovaCosaHtml(scala, segnaposto) {
  return `<form class="ag-cosa-nuova" data-scala="${scala}">
    <div class="ag-cosa-riga"><input type="text" placeholder="${esc(segnaposto)}" autocomplete="off">${tipoPastigliaHtml(AG.legame)}<button type="submit" aria-label="Aggiungi">${ic('piu')}</button></div></form>`;
}

function foglioHtml(oggi) {
  const A = MB21Agenda;
  const tutte = A.coseDelGiorno(AG.cose, AG.giorno, oggi), cose = tutte;   // P8: niente più filtro
  const gg = g => `${Number(g.slice(8))}/${Number(g.slice(5, 7))}`;
  const nomeGiorno = AG.giorno === oggi ? 'oggi' : AG.giorno === A.spostaGiorno(oggi, 1) ? 'domani' : titoloGiorno(AG.giorno, oggi).toLowerCase();
  const restano = tutte.filter(c => !c.fatto_il).length;
  let h = '<div class="ag-foglio">' + scalaSopraHtml('settimana', oggi);
  h += `<section class="ag-sezione ag-dafare"><h2 class="ag-sez"><span>Compiti ${esc(nomeGiorno)}</span><small class="ag-sez-conto">${restano ? `${restano} da fare` : tutte.length ? 'tutto fatto' : ''}</small></h2>
    <div class="ag-sezione-dentro">${righeCoseHtml(cose, c => (c.riportata ? `da ${gg(c.riportata)}` : ''), 'giorno')
      || '<p class="ag-dafare-vuoto">Nessun compito. Scrivi qui sotto il primo.</p>'}
      ${nuovaCosaHtml('giorno', MB21Agenda.SEGNAPOSTO_COMPITO)}</div></section>`;
  if (AG.cosePiuVecchie && !AG.tutteLeCose) h += '<button class="link" id="ag-vedi-tutto">Ci sono compiti più vecchi di un anno · Vedi tutto</button>';
  h += '</div>';
  return h;
}

const CHIAVE_SEZIONI_CHIUSE = 'mb21-sezioni-chiuse';
function sezioniChiuse() { try { const v = JSON.parse(localStorage.getItem(CHIAVE_SEZIONI_CHIUSE) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function cambiaSezione(chiave) {
  const ora = sezioniChiuse(), dopo = ora.includes(chiave) ? ora.filter(x => x !== chiave) : [...ora, chiave];
  try { localStorage.setItem(CHIAVE_SEZIONI_CHIUSE, JSON.stringify(dopo)); } catch (e) {}
  disegnaAgenda();
}

// La scala sopra, ripiegata in cima al foglio, come NotePlan (Ignazio 23/09: «su NotePlan rimaneva sempre la scritta»):
// nel Giorno la settimana, nella Settimana il mese. C'è SEMPRE, anche vuota («niente da fare»); chiusa all'inizio.
// Un tocco la apre sul posto: le voci dei modelli di quella scala, le sue cose da fare (spunta, tocco = foglio), il campo
// «Aggiungi alla settimana/al mese» e «Apri la Settimana ›». Aperta/chiusa si ricorda sul dispositivo (chiave «su-<scala>»).
function scalaSopraHtml(scala, oggi) {
  const A = MB21Agenda, inizio = inizioScalaMB(scala, AG.giorno);
  const cose = A.coseDellaScala(AG.cose, scala, inizio, inizioScalaMB(scala, oggi));
  const restano = cose.filter(c => !c.fatto_il).length;
  const chiave = 'su-' + scala, aperta = sezioniChiuse().includes(chiave);   // qui la chiave salvata vuol dire «aperta»
  const nome = scala === 'mese' ? A.titoloMese(inizio) : (() => {
    const g6 = A.spostaGiorno(inizio, 6), m = x => A.titoloMese(x).split(' ')[0].toLowerCase();
    return `Settimana ${A.numeroSettimana(inizio)} · ${Number(inizio.slice(8))}${inizio.slice(5, 7) === g6.slice(5, 7) ? '' : ' ' + m(inizio)}–${Number(g6.slice(8))} ${m(g6)}`;
  })();
  return `<section class="ag-sopra sc-${scala}${aperta ? ' aperta' : ''}">
    <button class="ag-sopra-testa" data-chiudi-sez="${chiave}" aria-expanded="${aperta}">${ic('freccia')}${ic(scala === 'mese' ? 'scala-mese' : 'scala-settimana')}<b>${esc(nome)}</b><small>${restano ? `${restano} da fare` : 'niente da fare'}</small></button>
    ${aperta ? `<div class="ag-sopra-dentro">
      ${righeCoseHtml(cose, c => (c.riportata ? (scala === 'mese' ? 'dal mese prima' : `da sett. ${A.numeroSettimana(c.riportata)}`) : ''), 'sopra-' + scala)}
      ${nuovaCosaHtml(scala, `Aggiungi ${scala === 'mese' ? 'al mese' : 'alla settimana'}…`)}
      <button class="link ag-sopra-apri" data-apri-scala="${scala}">Apri ${scala === 'mese' ? 'il Mese' : 'la Settimana'} ›</button></div>` : ''}
  </section>`;
}

// La card degli impegni del giorno, come NotePlan: una riga per impegno, pallino della categoria · titolo · orario a pastiglia.
function impegniHtml(eventi, opz) {
  const A = MB21Agenda;
  const spazi = spaziDelGiorno(AG.giorno);   // gli spazi «da riempire» stanno in mezzo agli impegni, al loro orario
  const ricevuti = ricevutiDelGiornoMB(AG.giorno);   // e gli impegni ricevuti da altri (nota 027)
  if (!eventi.length && !spazi.length && !ricevuti.length) return `<div class="ag-impegni vuota">Nessun impegno. Tocca <b>+</b> o apri la Timeline.</div>`;
  const righe = eventi.map(e => {
    const r = A.riga(e, opz), cat = (e.contatti && e.contatti.categoria) || e.categoria;
    return { t: Date.parse(e.quando || e.inizio), h: `<button class="ag-imp${e.completata ? ' fatta' : ''}" data-evento="${esc(e.id)}"><i class="${classeCat(cat)}"></i><span>${esc(r.titolo)}${e.tipo_azione === 'Contatto' && !e.completata ? segnoCoach(e.contatto_id, (e.contatti || {}).nome) : ''}${e.portatoNome ? `<small>${rigaPortato(e.portatoNome)}</small>` : ''}</span><b>${esc(A.orario(e))}${e.confermato_il && !e.completata ? ' 👍' : ''}</b></button>` };
  }).concat(spazi.map(x => ({ t: Date.parse(x.inizio), h: rigaSpazioHtml(x) })), ricevuti.map(x => ({ t: Date.parse(x.inizio), h: rigaRicevutoHtml(x) })));
  return `<div class="ag-impegni">${righe.sort((x, y) => x.t - y.t).map(x => x.h).join('')}</div>`;
}

// Il titolo del giorno: «Oggi, mar 22 set» · «Domani, mer 23 set» · «gio 24 set»
function titoloGiorno(giorno, oggi) {
  const A = MB21Agenda;
  const d = new Date(giorno + 'T12:00:00Z');
  const breve = `${A.GIORNI_SETTIMANA[A.giornoSettimana(giorno) - 1].toLowerCase()} ${Number(giorno.slice(8))} ${A.titoloMese(giorno).slice(0, 3).toLowerCase()}`;
  if (giorno === oggi) return `Oggi, ${breve}`;
  if (giorno === A.spostaGiorno(oggi, 1)) return `Domani, ${breve}`;
  if (giorno === A.spostaGiorno(oggi, -1)) return `Ieri, ${breve}`;
  return breve.charAt(0).toUpperCase() + breve.slice(1);
}

// La pastiglia «Tipo ▾» dei campi dei Compiti («Nuovo compito…») (P8): lo scelto vale per tutti i campi della pagina e resta per la cosa dopo
function collegaLegamiNuova(radice) {
  radice.querySelectorAll('.ag-cosa-nuova [data-tipo-cosa]').forEach(b => { b.onclick = async () => {
    AG.legame = await scegliTipo(AG.legame);
    radice.querySelectorAll('.ag-cosa-nuova [data-tipo-cosa]').forEach(x => segnaTipo(x, AG.legame));
  }; });
}

// Salva la cosa scritta in un campo dei Compiti («Nuovo compito…») (P8) nella scala del campo; una funzione sola per i Da fare delle pagine e per «3 · Da fare»
async function aggiungiCosa(form, extra = {}) {   // nota 220: `extra` (per esempio { ripeti: 'giorno' } da «+ Un'abitudine»)
  const A = MB21Agenda, campo = form.querySelector('input');
  const testo = A.testoCosa(campo.value);
  if (!testo) return null;
  const campi = A.campiLegame(AG.legame) || { contatto_id: null, legato_a: null };   // P8 (23/10): il tipo è facoltativo (prima obbligatorio, 05/10)
  avvisaSeLungo(campo.value);
  const scala = form.dataset.scala || 'giorno';
  const ordine = AG.cose.reduce((m, c) => Math.max(m, c.ordine || 0), 0) + 1;
  const { data, error } = await dbq('nuova cosa da fare', supa.from('cose_da_fare').insert({ user_id: visto().id, testo, giorno: inizioScalaMB(scala, AG.giorno), scala, ordine, ...campi, ...extra }).select('*, contatti(nome, categoria)').single());
  if (error) return null;
  AG.cose.push(data);
  return data;
}
function collegaCose(oggi) {
  const A = MB21Agenda;
  collegaLegamiNuova(app);
  app.querySelectorAll('.ag-foglio .ag-cosa-nuova').forEach(form => {
    const campo = form.querySelector('input');
    form.onsubmit = async ev => {
      ev.preventDefault();
      const scala = form.dataset.scala || 'giorno';
      if (!await aggiungiCosa(form)) return;
      disegnaAgenda();
      const c2 = app.querySelector(`.ag-cosa-nuova[data-scala="${scala}"] input`);
      if (c2) c2.focus();   // si continua a scrivere la prossima, senza ritoccare il campo
    };
  });
  // la spunta (tonda) e il testo di ogni riga: sono figli diretti della riga `.cosa[data-cosa]`
  const dellaRiga = el => AG.cose.find(x => x.id === el.parentElement.dataset.cosa);
  app.querySelectorAll('.ag-foglio .cosa[data-cosa] .spunta').forEach(b => { const c = dellaRiga(b); if (c) b.onclick = () => spuntaCosa(c); });
  app.querySelectorAll('.ag-foglio .cosa[data-cosa] .testo').forEach(b => { const c = dellaRiga(b); if (c) b.onclick = () => foglioCosa(c, oggi); });
  app.querySelectorAll('[data-chiudi-sez]').forEach(b => { b.onclick = () => cambiaSezione(b.dataset.chiudiSez); });
  app.querySelectorAll('[data-apri-scala]').forEach(b => { b.onclick = () => cambiaVista(b.dataset.apriScala); });
}

// La riga piccola sotto una cosa da fare nelle liste di Settimana, Mese, Anno e della scala sopra: le parti non
// vuote separate da « · » (la riportata)
const sottoCosa = parti => { const s = parti.filter(Boolean).join(' · '); return s ? `<small>${esc(s)}</small>` : ''; };
// Il tipo di una riga: scelto con i tre bottoni, oppure scritto all'inizio come in NotePlan («1. » numerato, «- » o «• »
// puntini, «[] » «☐ » «- [ ] » da fare, «- [x] » e «✓ » fatte). La lettura è MB21Agenda.leggiRiga (con le prove, 24/09).
// Una riga più lunga del massimo si accorcia, ma lo si dice (Ignazio 24/09: col dettato la fine si perdeva in silenzio)
function avvisaSeLungo(testo, max = MB21Agenda.MAX_COSA) {
  if (MB21Agenda.testoTroppoLungo(testo, max)) mostraToast(`Testo lungo: tenute le prime ${max} lettere`);
}
// Spuntare = fatta oggi (o nel giorno che stai guardando): una cosa riportata da ieri, spuntata, resta nel giorno in cui l'hai fatta.
// `opz.ridisegna` e `opz.giorno`: dalla scheda del contatto (23/09) si ridisegna la scheda, non MB Plan, e la fatta va su oggi
async function spuntaCosa(c, opz = {}) {
  const ridisegna = opz.ridisegna || disegnaAgenda;
  const prima = { fatto_il: c.fatto_il, giorno: c.giorno };
  const dopo = c.fatto_il ? { fatto_il: null } : { fatto_il: new Date().toISOString(), giorno: inizioScalaMB(c.scala || 'giorno', opz.giorno || AG.giorno) };
  const prossima = dopo.fatto_il ? MB21Agenda.prossimaRipetizione(c, MB21Coda.oggiRoma()) : null;   // una cosa che si ripete (05/10)
  const { error } = await dbq('cosa da fare', supa.from('cose_da_fare').update(dopo).eq('id', c.id));
  if (error) return;
  Object.assign(c, dopo);
  const nuova = prossima ? await creaProssima(c, prossima) : null;
  ridisegna();
  if (dopo.fatto_il) mostraToast(nuova ? `Fatta ✓ · tornerà ${dataLunga(nuova.giorno)}` : 'Fatta ✓', async () => {
    const r = await dbq('cosa da fare', supa.from('cose_da_fare').update(prima).eq('id', c.id));
    if (r.error) return;
    Object.assign(c, prima);
    if (nuova && nuova.id) {   // l'Annulla toglie anche la copia appena nata
      await dbq('ripetizione', supa.from('cose_da_fare').delete().eq('id', nuova.id));
      AG.cose = AG.cose.filter(x => x.id !== nuova.id);
    }
    ridisegna();
  });
}
// La copia per la prossima volta: stesso testo, legame, ora e ripetizione, aperta, nel giorno calcolato. Se c'è già una uguale aperta in quel
// giorno (spunta, toglie la spunta, spunta di nuovo) non se ne fa un'altra. Rende la riga nuova ({ giorno } anche senza id se c'era già).
async function creaProssima(c, p) {
  const ce = await dbq('ripetizione già c\'è', supa.from('cose_da_fare').select('id').eq('user_id', c.user_id).eq('testo', c.testo).eq('giorno', p.giorno).eq('scala', p.scala).is('fatto_il', null).limit(1));
  if (ce.error) return null;
  if (ce.data && ce.data.length) return { giorno: p.giorno };
  const riga = { user_id: c.user_id, testo: c.testo, giorno: p.giorno, scala: p.scala, ordine: c.ordine || 0, contatto_id: c.contatto_id || null, legato_a: c.legato_a || null,
    ora: c.ora || null, durata: c.durata || null, ripeti: c.ripeti };
  const { data, error } = await dbq('ripetizione', supa.from('cose_da_fare').insert(riga).select('*, contatti(nome, categoria)').single());
  if (error || !data) return null;
  if (typeof AG !== 'undefined' && Array.isArray(AG.cose)) AG.cose.push(data);
  return { ...data, giorno: p.giorno };
}

// ── Il tipo di una cosa (Ignazio 05/10/2026, «Per chi è»; Agenda P8 23/10: facoltativo, una pastiglia «Tipo ▾» con l'elenco) ──
// `l` = { tipo, nome, contatto_id? } (tipo: 'persona' o una chiave di MB21Agenda.LEGAMI) o null.
// Il tocco su una pastiglia: Team, LdS, Network 21, Amway danno subito il legame; «Una persona» apre la lista (solo Prospect, Partner, Cliente).
// Rende il legame nuovo, oppure quello di prima se si rinuncia.
async function sceglieLegame(chiave, prima) {
  if (chiave !== 'persona') return { tipo: chiave, nome: (MB21Agenda.LEGAMI.find(x => x[0] === chiave) || [])[1] };
  const x = await sceltaContatto('A chi si riferisce', '');
  if (!x) return prima;
  // nota 197: il partner segnato inattivo (nota 196) si collega come un Partner
  if (!['Prospect', 'Partner', 'Cliente'].includes(x.categoria) && !(typeof eInattivoVista === 'function' && eInattivoVista(x))) { mostraToast('Si collega solo a un Prospect, Partner o Cliente'); return prima; }
  return { tipo: 'persona', nome: x.nome, contatto_id: x.id, categoria: x.categoria };
}
// La pastiglia piccola sulla riga di una cosa: il nome della persona o Team / LdS / Network 21 / Amway; senza tipo niente (P8: prima «Da collegare»)
function legamePastiglia(c) {
  const l = MB21Agenda.legameDi(c);
  return l ? `<span class="lg-pastiglia lg-${esc(l.tipo)}">${l.tipo === 'persona' ? ic('persona') + ' ' : ''}${esc(l.nome)}</span>` : '';
}
// La pastiglia «Tipo ▾» (P8, Ignazio 23/10): una sola, con il tipo scelto o «Tipo». Il tocco apre l'elenco (scegliTipo). Uguale nel campo e nel foglio.
const classeTipo = l => `lg-tipo${l ? ' scelto lg-' + esc(l.tipo) : ''}`;
const testoTipo = l => `${l ? (l.tipo === 'persona' ? ic('persona') + ' ' : '') + esc(l.nome) : 'Tipo'} ▾`;
const tipoPastigliaHtml = l => `<button type="button" class="${classeTipo(l)}" data-tipo-cosa aria-label="Tipo">${testoTipo(l)}</button>`;
const segnaTipo = (b, l) => { b.className = classeTipo(l); b.innerHTML = testoTipo(l); };   // si cambia la pastiglia sul posto: il testo scritto nel campo resta
// L'elenco del tipo: Team, LdS, Network 21, Amway, «Una persona…» (apre la scelta dai contatti come prima) e, se un tipo c'è, «Nessun tipo».
// Rende il tipo nuovo (null = nessuno), oppure quello di prima se si rinuncia.
async function scegliTipo(prima) {
  // Ignazio 28/11/2026: «una persona deve essere la prima scelta in alto» (vale per tutti i campi «Tipo ▾», stessa funzione ovunque)
  const voci = [{ k: 'persona', etichetta: 'Una persona…', icona: 'persona' }, ...MB21Agenda.LEGAMI.map(([k, n]) => ({ k, etichetta: n })), ...(prima ? [{ k: 'nessuno', etichetta: 'Nessun tipo' }] : [])];
  const v = await sceltaDa('Che tipo è?', voci);
  if (!v) return prima;
  if (v.k === 'nessuno') return null;
  return sceglieLegame(v.k, prima);
}

// Il foglio di una cosa da fare: si corregge il testo, si cambia per chi è, si manda a domani, si elimina. È un `foglio alto` (revisione 25/09): più alto
// dello schermo scorre; prima sull'iPhone la parte alta (titolo e testo) restava tagliata fuori.
function foglioCosa(c, oggi, opz = {}) {
  const ridisegna = opz.ridisegna || disegnaAgenda;
  const A = MB21Agenda;
  if (c.scala === 'periodo') Object.assign(c, A.senzaPeriodo(c));   // P9: dalla scheda arriva la riga del database; qui è una cosa del Mese
  // Rimasta indietro (Ignazio 24/09): non fatta e con il giorno prima dell'inizio della sua scala di oggi. Si calcola qui,
  // perché il foglio si apre anche dalla riga salvata (giorno, scheda del contatto, Cerca), che «riportata» non ce l'ha:
  // prima diceva la data vecchia e le frecce di Settimana/Mese partivano da lì.
  const scalaR = c.scala || 'giorno';
  const rip = !c.fatto_il && c.giorno && c.giorno < inizioScalaMB(scalaR, oggi) ? c.giorno : null;
  // Settimana e Mese (Ignazio 23/09): si sceglie la settimana (o il mese) e, volendo, un giorno preciso dentro;
  // con il giorno la cosa diventa del Giorno (scala giorno), senza resta della settimana/del mese.
  // solo con il giorno (24/09): una riga senza giorno ma con la scala «settimana» faceva fallire il foglio (spostaGiorno(null))
  const sposta = c.giorno && ['settimana', 'mese'].includes(c.scala) ? {
    inizio: rip ? inizioScalaMB(c.scala, oggi) : c.giorno, giorno: null,
    giorni() { return c.scala === 'mese' ? Array.from({ length: 31 }, (_, i) => A.spostaGiorno(this.inizio, i)).filter(g => g.slice(0, 7) === this.inizio.slice(0, 7)) : Array.from({ length: 7 }, (_, i) => A.spostaGiorno(this.inizio, i)); },
    nome() {
      if (c.scala === 'mese') return A.titoloMese(this.inizio);
      const g = this.giorni(), m = x => A.titoloMese(x).split(' ')[0].toLowerCase();
      return `Settimana ${A.numeroSettimana(this.inizio)} · ${Number(g[0].slice(8))}${g[0].slice(5, 7) === g[6].slice(5, 7) ? '' : ' ' + m(g[0])}–${Number(g[6].slice(8))} ${m(g[6])}`;
    },
    quando() {
      if (c.fatto_il) return `Fatta · ${this.nome()}`;
      if (rip) return c.scala === 'mese' ? `Da fare dal mese di ${A.titoloMese(rip).toLowerCase()}, ancora aperta` : `Da fare dalla settimana ${A.numeroSettimana(rip)}, ancora aperta`;
      return c.scala === 'mese' ? `Da fare nel mese di ${A.titoloMese(this.inizio).toLowerCase()}` : `Da fare nella ${this.nome().replace('Settimana', 'settimana')}`;
    },
  } : null;
  // Le scorciatoie per spostare, come NotePlan (Ignazio 23/09): Oggi · Domani · Settimana prossima (· Mese prossimo);
  // un tocco sposta e chiude. «Settimana prossima» / «Mese prossimo» la fanno diventare una cosa di quella scala (senza ora).
  const inProgramma = !!c.giorno;
  const scalaC = c.scala || 'giorno', domaniG = A.spostaGiorno(oggi, 1);
  const settProssima = A.spostaGiorno(A.inizioScala('settimana', oggi), 7), meseProssimo = A.meseAccanto(oggi.slice(0, 8) + '01', 1);
  const rapide = c.fatto_il || !['giorno', 'settimana', 'mese'].includes(scalaC) ? [] : [
    ['oggi', 'Oggi', { scala: 'giorno', giorno: oggi }], ['domani', 'Domani', { scala: 'giorno', giorno: domaniG }],
    ...(inProgramma ? [] : [['questa-sett', 'Questa settimana', { scala: 'settimana', giorno: A.inizioScala('settimana', oggi), ora: null, durata: null }]]),
    ['settimana', 'Settimana prossima', { scala: 'settimana', giorno: settProssima, ora: null, durata: null }],
    ...(inProgramma ? [] : [['questo-mese', 'Questo mese', { scala: 'mese', giorno: oggi.slice(0, 8) + '01', ora: null, durata: null }]]),
    ['mese', 'Mese prossimo', { scala: 'mese', giorno: meseProssimo, ora: null, durata: null }],
  ].filter(([, , d]) => !(d.scala === scalaC && d.giorno === (rip ? (scalaC === 'giorno' ? oggi : inizioScalaMB(scalaC, oggi)) : c.giorno)))
    .filter(([k]) => !inProgramma || k !== 'mese' || scalaC === 'mese' || scalaC === 'settimana');
  let lg = A.legameDi(c); if (lg && lg.tipo === 'persona') lg = { ...lg, contatto_id: c.contatto_id };   // il legame che si sta scegliendo; si salva con «Salva»
  const ripetizioni = c.giorno ? A.ripetizioniPer(scalaC) : [];   // solo per le cose del Giorno, della Settimana e del Mese
  let ripetiScelta = c.ripeti || '';
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto"><h3>Compito${esc(aNome())}</h3>
    <div class="campo"><textarea id="fc-testo" rows="3">${esc(c.testo)}</textarea></div>
    ${opz.dallaScheda ? '' : `<div class="campo"><label>Tipo <small>facoltativo</small></label><div id="fc-legame">${tipoPastigliaHtml(lg)}</div>
      ${c.contatto_id ? `<button type="button" class="link" id="fc-apri-contatto">${ic('persona')} Apri la scheda di ${esc((c.contatti && c.contatti.nome) || 'questa persona')} ›</button>` : ''}</div>`}
    <p class="fc-quando">${!c.giorno ? '' : sposta ? esc(sposta.quando()) : rip ? `Da fare dal ${esc(dataLunga(rip))}, ancora aperta` : c.fatto_il ? `Fatta ${esc(dataLunga(c.giorno))}` : `Da fare ${esc(dataLunga(c.giorno))}`}</p>
    ${sposta ? `<div class="campo"><label>${ic(c.scala === 'mese' ? 'scala-mese' : 'scala-settimana')} ${c.scala === 'mese' ? 'Mese' : 'Settimana'}</label>
      <div class="fc-scala"><button type="button" class="freccia" id="fc-sc-prima" aria-label="Prima">‹</button><b id="fc-sc-nome"></b><button type="button" class="freccia" id="fc-sc-dopo" aria-label="Dopo">›</button></div>
      <label style="margin-top:10px">${ic('scala-giorno')} Giorno <small>facoltativo</small></label>
      ${c.scala === 'mese' ? '<input type="date" id="fc-sc-giorno">' : '<div id="fc-sc-giorni"></div>'}
      <div class="vn-aiuto" id="fc-sc-aiuto"></div></div>` : ''}
    ${!c.giorno || (c.scala || 'giorno') === 'giorno' ? `<div class="campo"><label>${ic('orario')} Giorno e ora <small>l'ora è facoltativa</small></label>
      <div class="ag-due-campi"><input type="date" id="fc-giorno" value="${esc(rip ? oggi : (c.giorno || ''))}"><input type="time" id="fc-ora" value="${esc(c.ora ? String(c.ora).slice(0, 5) : '')}"></div>
      ${pilloleDurata('fc-durate', c.durata || 30, c.ora ? String(c.ora).slice(0, 5) : '')}
      <div class="vn-aiuto">Occupa quell'ora nella Timeline, tratteggiata: non è un appuntamento e non conta da nessuna parte.${c.ora ? ' <button type="button" class="link" id="fc-togli-ora">Togli l\'ora</button>' : ''}</div></div>` : ''}
    ${ripetizioni.length && !c.fatto_il ? `<div class="campo"><label>↻ Si ripete <small>quando la spunti, ricompare da sola</small></label>${tendinaSceltaHtml([['', 'Mai'], ...ripetizioni], ripetiScelta || '', 'data-ripeti', 'fc-ripeti')}</div>` : ''}
    ${rapide.length ? `<div class="campo"><label>${ic('agenda')} ${inProgramma ? 'Sposta a' : 'Metti in programma'} <small>con un tocco</small></label><div class="ag-scelte" id="fc-rapide">${rapide.map(([k, t]) => `<button type="button" data-rapida="${k}">${t}</button>`).join('')}</div></div>` : ''}
    <button class="primario" id="fc-salva">Salva</button>
    <div class="fc-comandi">${c.fatto_il || ['giorno', 'settimana', 'mese'].includes(c.scala || 'giorno') ? '' : `<button class="link" id="fc-domani">${ic('agenda')} ${c.scala === 'anno' ? "Sposta all'anno dopo" : 'Sposta a domani'}</button>`}
    <button class="link elimina-qui" id="fc-elimina">Elimina</button></div>
    <button class="link" id="fc-no">Annulla</button></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('#fc-no').onclick = chiudi;
  const postoLegame = velo.querySelector('#fc-legame');
  const collegaLegame = () => {
    if (!postoLegame) return;
    postoLegame.querySelectorAll('[data-tipo-cosa]').forEach(b => { b.onclick = async () => { lg = await scegliTipo(lg); segnaTipo(b, lg); }; });
  };
  collegaLegame();
  if (sposta) {
    const nome = velo.querySelector('#fc-sc-nome'), aiuto = velo.querySelector('#fc-sc-aiuto');
    const pillole = velo.querySelector('#fc-sc-giorni'), data = velo.querySelector('#fc-sc-giorno');
    const aggiorna = () => {
      nome.textContent = sposta.nome();
      const g = sposta.giorni();
      if (pillole) {
        // nota 192 punto 2: il giorno a tendina; «Senza giorno» al posto del secondo tocco che lo toglieva
        pillole.innerHTML = tendinaSceltaHtml([['', 'Senza giorno'], ...g.map((x, i) => [x, `${A.GIORNI[i]} ${Number(x.slice(8))}`])], sposta.giorno || '', 'data-g');
        collegaTendine5(pillole);
        pillole.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => { sposta.giorno = b.dataset.g || null; aggiorna(); }; });
      }
      if (data) { data.min = g[0]; data.max = g[g.length - 1]; data.value = sposta.giorno || ''; }
      aiuto.textContent = sposta.giorno ? `Diventa una cosa di ${dataLunga(sposta.giorno)}: la trovi in quel Giorno.` : `Senza giorno resta tra le cose ${c.scala === 'mese' ? 'del mese' : 'della settimana'}.`;
    };
    const muovi = passo => { sposta.inizio = c.scala === 'mese' ? A.meseAccanto(sposta.inizio, passo) : A.spostaGiorno(sposta.inizio, 7 * passo); sposta.giorno = null; aggiorna(); };
    velo.querySelector('#fc-sc-prima').onclick = () => muovi(-1);
    velo.querySelector('#fc-sc-dopo').onclick = () => muovi(1);
    if (data) data.onchange = () => { sposta.giorno = data.value && sposta.giorni().includes(data.value) ? data.value : null; aggiorna(); };
    aggiorna();
  }
  const cambia = async dopo => {
    const { error } = await dbq('cosa da fare', supa.from('cose_da_fare').update(dopo).eq('id', c.id));
    if (error) return mostraToast('Non salvato: riprova.');   // prima il foglio restava fermo senza dire niente (23/09)
    Object.assign(c, dopo);
    chiudi();
    ridisegna();
  };
  let durata = c.durata || 30;
  collegaPilloleDurata(velo, 'fc-durate', () => { const o = velo.querySelector('#fc-ora'); return o && o.value; }, d => { durata = d; });
  collegaTendine5(velo);   // nota 192 punto 2: «Si ripete» e i giorni a tendina
  velo.querySelectorAll('#fc-ripeti [data-ripeti]').forEach(b => { b.onclick = () => { ripetiScelta = b.dataset.ripeti; segnaSceltaTendina(b); }; });
  const apriC = velo.querySelector('#fc-apri-contatto');
  if (apriC) apriC.onclick = () => { chiudi(); apriContattoDa(c.contatto_id); };
  const togli = velo.querySelector('#fc-togli-ora');
  if (togli) togli.onclick = () => cambia({ ora: null, durata: null });
  velo.querySelector('#fc-salva').onclick = () => {
    const testo = A.testoCosa(velo.querySelector('#fc-testo').value); avvisaSeLungo(velo.querySelector('#fc-testo').value);
    if (!testo) return mostraToast('Scrivi cosa c\'è da fare');
    const campoOra = velo.querySelector('#fc-ora'), campoGiorno = velo.querySelector('#fc-giorno');
    const dopo = { testo };
    if (ripetizioni.length && !c.fatto_il && ripetiScelta !== (c.ripeti || '')) dopo.ripeti = ripetiScelta || null;
    if (!opz.dallaScheda) {
      const campi = A.campiLegame(lg) || { contatto_id: null, legato_a: null };   // P8: si può anche togliere il tipo
      if (campi.contatto_id !== (c.contatto_id || null) || campi.legato_a !== (c.legato_a || null)) {
        Object.assign(dopo, campi);
        dopo.contatti = campi.contatto_id ? { nome: lg.nome, categoria: lg.categoria || (c.contatti && c.contatti.categoria) } : null;
      }
    }
    if (sposta) Object.assign(dopo, sposta.giorno ? { scala: 'giorno', giorno: sposta.giorno } : { giorno: sposta.inizio });
    if (campoOra && campoOra.value) {
      if (!campoGiorno.value || A.controllaGiorno(campoGiorno.value)) return mostraToast('Scegli il giorno');
      Object.assign(dopo, { ora: campoOra.value, durata, giorno: campoGiorno.value }, scalaC === 'giorno' ? {} : { scala: 'giorno' });
    } else if (campoGiorno && campoGiorno.value && campoGiorno.value !== (rip ? oggi : c.giorno)) {
      // solo il giorno, senza ora (Ignazio 23/09: dal 29 al 24 e restava sul 29)
      if (A.controllaGiorno(campoGiorno.value)) return mostraToast('Scegli il giorno');
      dopo.giorno = campoGiorno.value;
      if (scalaC !== 'giorno') dopo.scala = 'giorno';   // un giorno preciso: la riga è del Giorno (24/09)
    }
    // senza giorno la scala è sempre «giorno»
    if (!('giorno' in dopo ? dopo.giorno : c.giorno) && (dopo.scala || c.scala || 'giorno') !== 'giorno') dopo.scala = 'giorno';
    cambiaCosa(dopo);
  };
  // `contatti` è solo per lo schermo (la riga letta con il nome): nel database vanno i due campi del legame
  const cambiaCosa = async dopo => {
    const { contatti, ...perDb } = dopo;
    const { error } = await dbq('cosa da fare', supa.from('cose_da_fare').update(perDb).eq('id', c.id));
    if (error) return mostraToast('Non salvato: riprova.');
    Object.assign(c, dopo);
    chiudi();
    ridisegna();
  };
  velo.querySelectorAll('#fc-rapide [data-rapida]').forEach(b => { b.onclick = () => cambia({ ...rapide.find(([k]) => k === b.dataset.rapida)[2] }); });
  const domani = velo.querySelector('#fc-domani');
  if (domani && c.scala === 'anno') domani.onclick = () => cambia({ giorno: `${Number((rip ? oggi : c.giorno).slice(0, 4)) + 1}-01-01` });
  else if (domani) domani.onclick = () => cambia({ giorno: A.spostaGiorno(rip ? oggi : c.giorno, 1) });
  velo.querySelector('#fc-elimina').onclick = async () => {
    const { error } = await dbq('cosa da fare', supa.from('cose_da_fare').delete().eq('id', c.id));
    if (error) return;
    AG.cose = AG.cose.filter(x => x.id !== c.id);
    chiudi();
    ridisegna();
  };
}

// «Da seguire» nell'Agenda (nota 098): si apre e si chiude sul posto; i tasti delle tracce e del mio percorso sono gli stessi di prima, ridisegnano l'Agenda.
// Le letture sono quelle di sempre (all'apertura dell'app, con Oggi); se l'Agenda è la prima pagina aperta, si fanno qui una volta.
function collegaDaSeguireAgenda() {
  const seguire = document.getElementById('dash-seguire');
  if (seguire) seguire.onclick = () => { DSG.aperto = !DSG.aperto; disegnaAgenda(); };
  const oggi = MB21Coda.oggiRoma();
  if (typeof collegaTracce === 'function') collegaTracce(async () => { await caricaTracceDaControllare(oggi); disegnaAgenda(); });
  if (typeof collegaMioPercorso === 'function') collegaMioPercorso(disegnaAgenda);
  if (typeof TRC !== 'undefined' && TRC.letteIl !== oggi && !vediTutti() && AG.giorno === oggi) {
    TRC.letteIl = oggi;
    Promise.all([caricaTracceDaControllare(oggi), caricaMioPercorso()]).then(() => { if (ST.tab === 'agenda' && AG.vista === 'giorno') disegnaAgenda(); });
  }
}

// ── v5, secondo giro (nota Pagine 098, Ignazio «sì» 26/10, proposta A): il Giorno in quattro gruppi, dalla cosa più urgente ──
// Da chiudere (gli impegni passati senza esito: AG.passati, la lettura «senza_esito» di sempre) · In programma (gli impegni del giorno, Elenco o Timeline)
// · Da fare (le cose del giorno, con «+ Una cosa da fare») · Da seguire (tracce e mio percorso). Ogni gruppo si apre e si chiude (chiave «g5-…»
// in sezioniChiuse: qui vuol dire chiuso). Fogli, esiti, salvataggi e letture sono quelli di prima: cambia solo come sono messi. Solo con la veste v5.
const giornoV5 = () => typeof OGGI_V5 !== 'undefined' && OGGI_V5;
// v5 sul telefono (nota 098, Ignazio 26/10: «ancora lateralmente ci sono le due frecce»): niente linguette ai lati. Il menu di sinistra aveva la ricerca
// (ora la lente nella testata, foglioCercaAgenda) e il Programma della settimana (nel «+», «Programmare la settimana» c'era già); il mese piccolo e la
// Timeline della destra stanno nella vista Mese e nell'interruttore Elenco · Timeline. Sul computer (tre colonne) e senza la veste, tutto come prima.
const senzaLinguette = () => giornoV5() && !largo();
const CHIAVE_MODO_PROGRAMMA = 'mb21-agenda-programma';   // l'ultima scelta Elenco · Timeline, sul dispositivo
function modoProgramma() { try { return localStorage.getItem(CHIAVE_MODO_PROGRAMMA) === 'timeline' ? 'timeline' : 'elenco'; } catch (e) { return 'elenco'; } }
// L'interruttore Elenco · Timeline: lo stesso nel Giorno (in «In programma») e in testa alla Settimana; una scelta sola, ricordata sul dispositivo
function interruttoreProgramma(modo) {
  return `<div class="a5-modo" role="group" aria-label="Come vedere gli impegni">${[['elenco', 'Elenco'], ['timeline', 'Timeline']].map(([k, t]) => `<button data-a5-modo="${k}"${k === modo ? ' class="scelto" aria-pressed="true"' : ' aria-pressed="false"'}>${t}</button>`).join('')}</div>`;
}
// La Timeline dentro la pagina (Giorno e Settimana v5): una scatola che scorre, portata all'ora di adesso o al primo impegno; il tasto «Ora» non serve
function portaCronoV5() {
  app.querySelectorAll('.a5-crono #ag-vai-ora').forEach(v => { v.hidden = true; });
  const crono = app.querySelector('.a5-crono'), rif = crono && (crono.querySelector('.ag-adesso') || crono.querySelector('.ag-ev') || crono.querySelector('.ag-sev'));
  if (rif) crono.scrollTop = Math.max(0, rif.offsetTop - 120);
}
function gruppoV5(chiave, colore, titolo, n, dentro, destra = '') {
  const chiuso = sezioniChiuse().includes('g5-' + chiave);
  return `<section class="a5-gr a5-${chiave}${chiuso ? ' chiuso' : ''}" style="--gc:${colore}"><div class="a5-gr-testa">
    <button class="a5-gr-apri" data-chiudi-sez="g5-${chiave}" aria-expanded="${!chiuso}"><b>${titolo} · ${n}</b><span>${chiuso ? '›' : '⌄'}</span></button>${chiuso ? '' : destra}</div>
    ${chiuso ? '' : `<div class="a5-gr-dentro">${dentro}</div>`}</section>`;
}
// «ieri 18:00», «oggi 10:00», «23/10 18:00»
function quandoChiudereV5(e, oggi) {
  const A = MB21Agenda, g = A.partiRoma(e.inizio);
  const giorno = g.giorno === oggi ? 'oggi' : g.giorno === A.spostaGiorno(oggi, -1) ? 'ieri' : `${Number(g.giorno.slice(8))}/${Number(g.giorno.slice(5, 7))}`;
  return `${giorno} ${g.ora}`;
}
function daChiudereV5(oggi) {
  if (AG.giorno !== oggi) return [];
  return MB21Agenda.incontri((AG.passati || []).filter(a => !a.esito)).sort((x, y) => (x.inizio < y.inizio ? 1 : x.inizio > y.inizio ? -1 : 0));   // nota 109
}
function giornoV5Html(eventi, opz, oggi) {
  const A = MB21Agenda, tre = largo();
  let h = '';
  const chiudere = daChiudereV5(oggi);
  if (chiudere.length) {
    const n = (AG.passati || []).length >= LIMITE_SENZA_ESITO ? `${chiudere.length}+` : chiudere.length;
    h += gruppoV5('chiudere', '#C2410C', 'Da chiudere', n, chiudere.map(a => `<button class="ag-imp" data-chiudere="${esc(a.id)}"><i class="${classeCat((a.contatti && a.contatti.categoria) || a.categoria)}"></i><span>${esc(A.riga(a, opz).titolo)}</span><b>${esc(quandoChiudereV5(a, oggi))} ›</b></button>`).join(''));
  }
  // In programma: quello già in «Da chiudere» non si ripete nell'Elenco (nella Timeline sì: lì si guarda l'ora)
  // il conto è quello di MB21Agenda.programmaDelGiorno, lo stesso del riquadro AGENDA di Oggi (nota 098)
  const gia = new Set(chiudere.flatMap(a => (a._persone || [a]).map(x => x.id)));
  const prog = A.programmaDelGiorno({ azioni: AG.azioni, spazi: spaziDelGiorno(AG.giorno).map(s => ({ inizio: s.inizio, titolo: MB21Spazi.titolo(s) })),
    ricevuti: vediTutti() ? [] : AG.ricevuti, giorno: AG.giorno, fuori: gia, opz });
  const elenco = prog.eventi, quanti = prog.voci.length;
  const modo = tre ? 'elenco' : modoProgramma();   // sul computer la Timeline sta già nella colonna destra
  const interruttore = tre ? '' : interruttoreProgramma(modo);
  h += gruppoV5('programma', 'var(--z-agenda)', 'In programma', quanti, modo === 'timeline' ? `<div class="a5-crono">${grigliaGiorno(eventi, opz)}</div>` : impegniHtml(elenco, opz), interruttore);
  return h + compitiV5(oggi) + daSeguireV5(oggi);
}
function compitiV5(oggi) {
  const A = MB21Agenda;
  // Da fare: solo le cose del giorno (MB21Agenda.coseDelGiorno, come prima) e «+ Una cosa da fare» che apre il campo di sempre. Niente settimana
  // ripiegata in cima (Ignazio 26/10: «dove c'è il giorno compaiono i da fare del giorno»): quelle della settimana stanno nella Settimana
  const cose = A.coseDelGiorno(AG.cose, AG.giorno, oggi), restano = cose.filter(c => !c.fatto_il).length;
  const gg = g => `${Number(g.slice(8))}/${Number(g.slice(5, 7))}`;
  const piu = AG.cosaAperta === AG.giorno ? nuovaCosaHtml('giorno', MB21Agenda.SEGNAPOSTO_COMPITO) : '<button class="link a5-cosa-piu" id="a5-cosa-piu">+ Un compito</button>';
  return gruppoV5('fare', '#1F7A30', 'Compiti', restano, `<div class="ag-foglio">${righeCoseHtml(cose, c => (c.riportata ? `da ${gg(c.riportata)}` : ''), 'giorno')}${piu}
    ${AG.cosePiuVecchie && !AG.tutteLeCose ? '<button class="link" id="ag-vedi-tutto">Ci sono compiti più vecchi di un anno · Vedi tutto</button>' : ''}</div>`);
}
function daSeguireV5(oggi) {
  // Da seguire (oggi): le tracce condivise e il mio percorso, gli stessi pezzi e tasti di prima (pagina-sharing.js)
  const tracce = AG.giorno === oggi && typeof tracceHtml === 'function' ? tracceHtml() : '', percorso = AG.giorno === oggi && typeof mioPercorsoHtml === 'function' ? mioPercorsoHtml() : '';
  return !tracce && !percorso ? '' : gruppoV5('seguire', '#7C3AED', 'Da seguire', TRC.righe.length + (MIO.righe || []).filter(r => !r.ascoltata).length, `<div class="da-seguire">${tracce}${percorso}</div>`);
}
function collegaGiornoV5(eventi) {
  app.querySelectorAll('[data-chiudere]').forEach(b => { b.onclick = () => {
    const e = (AG.passati || []).find(x => x.id === b.dataset.chiudere);
    if (e) foglioEvento(MB21Agenda.eventiDelGiorno([e], MB21Agenda.partiRoma(e.inizio).giorno)[0] || e);   // lo stesso foglio di «Da chiudere» del Programma
  }; });
  const piu = app.querySelector('#a5-cosa-piu');
  if (piu) piu.onclick = () => { AG.cosaAperta = AG.giorno; disegnaAgenda(); const c = app.querySelector('.ag-cosa-nuova[data-scala="giorno"] input'); if (c) c.focus(); };
  portaCronoV5();
}

function disegnaAgenda() {
  if (typeof accendiTab === 'function') accendiTab();   // nella barra «Progetti» o «MB Plan» (25/09)
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma();
  const eventi = A.incontri(A.eventiDelGiorno(AG.azioni, AG.giorno));   // nota 109: un incontro con più persone, una riga
  const opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };   // con «Tutti» il nome del partner su ogni riga
  const punti = A.puntiGiorni(conRicevuti(AG.azioni, AG.ricevuti), AG.settimana);   // nota 195: anche i ricevuti
  const conCose = giorniConCose(AG.cose, oggi);
  if (AG.vista === 'prossimi') return disegnaProssimi();   // nota 218: le sezioni nuove
  if (AG.vista === 'compiti') return disegnaCompiti();
  if (AG.vista === 'chiudere') return disegnaChiudere();
  if (AG.vista === 'feedback') return disegnaFeedback();   // nota 219
  if (AG.vista === 'tag') return disegnaTag();   // nota 220
  if (AG.vista === 'abitudini') return disegnaAbitudini();
  if (AG.vista === 'mese') return disegnaMese();
  if (AG.vista === 'settimana') return disegnaSettimana();
  if (AG.vista === 'giorni') return disegnaGiorni();
  if (AG.vista === 'anno') return disegnaAnno();
  // P4 (Ignazio 23/10): la data si scrive una volta sola. La prima riga è quella di tutte le viste (testaScala: «Oggi» se serve, «+»);
  // la scelta del giorno sta sul titolo «Oggi, ven 23 ott ▾» (stesso id ag-scegli, stessa ruota delle date). L'anno solo se non è quello di oggi.
  const titoloG = titoloGiorno(AG.giorno, oggi) + (AG.giorno.slice(0, 4) !== oggi.slice(0, 4) ? ' ' + AG.giorno.slice(0, 4) : '');
  const striscia = `<div class="ag-settimana">
      <button class="freccia" id="ag-prima" aria-label="Settimana prima">‹</button>
      ${AG.settimana.map((g, i) => {
        const p = punti[g] || { punti: [], tanti: false, quanti: 0 };
        const dice = p.quanti === 1 ? '1 impegno' : `${p.quanti} impegni`;
        return `<button class="ag-giorno ${g === AG.giorno ? 'scelto' : ''} ${g === oggi ? 'oggi' : ''}" data-giorno="${g}" aria-label="${Number(g.slice(8))} · ${p.quanti ? dice : 'libero'}">
          <small>${A.GIORNI[i]}</small><b class="cc-n">${Number(g.slice(8))}${anelloCose(conCose, g)}</b>
          <span class="ag-punti">${p.punti.map(c => `<i class="${classeCat(c)}"></i>`).join('')}${p.tanti ? `<i class="tanti ${classeCat(null)}"></i>` : ''}</span></button>`;
      }).join('')}
      <button class="freccia" id="ag-dopo" aria-label="Settimana dopo">›</button>
    </div>`;
  let html = `
    ${testaScala(AG.giorno !== oggi, striscia)}
    <h1 class="ag-titolo sc-giorno sc-titolo">${ic('scala-giorno')}<button class="ag-mese ag-titolo-giorno">${esc(titoloG)} ▾<input type="date" id="ag-scegli" value="${AG.giorno}"></button></h1>
    ${partnerSelectAgenda()}`;
  const rotta = inRotta();   // «La rotta»: il cielo della giornata, la cosa che conta adesso e poi gli stessi gruppi (giornoRottaHtml)
  if (!rotta) html += richiamiAgenda(oggi) + compleanniHtml(oggi);   // L10: chi compie gli anni oggi
  if (!rotta) html += senzaOraGiornoHtml();   // Ignazio 28/11/2026: le telefonate senza orario del giorno
  const tre = largo();   // l'Agenda a tre colonne (schermo largo); la Settimana è già uscita sopra (disegnaSettimana)
  if (rotta) {
    const corpo = giornoRottaHtml(eventi, opz, oggi);
    html = html.replace(/<h1 class="ag-titolo[\s\S]*?<\/h1>/, x => `<div class="ra-testa">${x}${RA.conto ? `<span class="ra-conto">${RA.conto}</span>` : ''}</div>`) + corpo;
  } else if (giornoV5()) html += giornoV5Html(eventi, opz, oggi);   // v5 (nota 098): i quattro gruppi; la Timeline è nel gruppo «In programma», niente cassetto
  else {
    // la pagina formato NotePlan (cantiere 41): gli impegni in una card, sotto il foglio del giorno, in fondo il cassetto «Timeline»
    html += impegniHtml(eventi, opz);
    html += foglioHtml(oggi);
    // nota 098 (Ignazio 26/10: «nell'agenda… tutto ciò che riguarda una tempistica, una data»): «Da seguire» (tracce condivise e il mio percorso), lo stesso
    // blocco che stava in Oggi e poi in Contatti del giorno, in fondo al Giorno di oggi; stessi tasti e stesse letture (fatte all'apertura dell'app)
    if (AG.giorno === oggi && typeof daSeguireHtml === 'function') html += daSeguireHtml();
    if (!tre) html += `<button class="ag-cronologia" id="ag-cronologia">${ic('orario')} Timeline <span>${eventi.length ? `${eventi.length} ${eventi.length === 1 ? 'impegno' : 'impegni'}` : 'giornata libera'}</span>${ic('freccia')}</button>`;
  }
  // Telefono e iPad in verticale (Ignazio 22/09): due linguette a metà dei bordi, come la freccetta di NotePlan —
  // a sinistra il menu, a destra il mese e la Timeline; si aprono anche trascinando il dito dal bordo.
  if (!tre && !senzaLinguette()) html += `<button class="mb-linguetta sx" id="mb-ling-sx" aria-label="Apri il menu dell'Agenda">${ic('freccia')}</button>`
    + (AG.vista === 'giorno' ? `<button class="mb-linguetta dx" id="mb-ling-dx" aria-label="Apri il mese e la Timeline">${ic('freccia')}</button>` : '');
  if (tre) html = `<div class="mb-3col"><aside class="mb-lato ag-lato">${menuAgendaHtml()}</aside><section class="mb-centro">${html}</section>
    <aside class="mb-destra">${meseHtml(AG.giorno, oggi)}<div class="mb-crono"><div class="mb-crono-titolo">${ic('orario')} Timeline</div>${grigliaGiorno(eventi, opz)}</div></aside></div>`;
  scriviAgenda(html);   // nota 218: con la barra delle sezioni, se c'è posto
  collegaAgenda(eventi);
  collegaCose(oggi);
  collegaDaSeguireAgenda();
  if (giornoV5()) collegaGiornoV5(eventi);
  if (rotta) { raCollega(); raMuovi(); }
  if (!tre) {
    const sx = document.getElementById('mb-ling-sx'), dx = document.getElementById('mb-ling-dx');
    if (sx) sx.onclick = menuAgenda;
    if (dx) dx.onclick = () => pannelloDestro(eventi, opz);
  }
  if (tre) {
    collegaMenuAgenda(app, () => {});
    app.querySelectorAll('.mb-mese [data-giorno]').forEach(b => { b.onclick = () => { AG.aperta = null; AG.portato = null; apriAgenda(b.dataset.giorno); }; });
    app.querySelectorAll('.mb-mese [data-mese]').forEach(b => { b.onclick = () => { const m = A.spostaGiorno(AG.giorno.slice(0, 8) + '01', Number(b.dataset.mese) < 0 ? -1 : 32); apriAgenda(m.slice(0, 8) + '01'); }; });
    const vai = app.querySelector('#ag-vai-ora'); if (vai) vai.remove();
    const crono = app.querySelector('.mb-crono'), rif = crono && (crono.querySelector('.ag-adesso') || crono.querySelector('.ag-ev'));
    if (rif) crono.scrollTop = Math.max(0, rif.offsetTop - 120);
  }
}
// ── Il foglio del MESE (cantiere 41, vista C; Ignazio 22/09): il calendario grande con i pallini e i primi impegni
// scritti (su schermo largo), sotto le cose da fare del mese. Il Modulo Core sta nel menu, qui no.
function disegnaMese() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma();
  const opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const mese0 = AG.giorno.slice(0, 8) + '01', inizio = A.settimana(mese0)[0];
  const giorni = Array.from({ length: 42 }, (_, i) => A.spostaGiorno(inizio, i)).filter((g, i) => i < 35 || g.slice(0, 7) === mese0.slice(0, 7));
  const punti = A.puntiGiorni(conRicevuti(AG.azioni, AG.ricevuti), giorni, 4);   // nota 195: anche i ricevuti
  const cose = A.coseDelMese(AG.cose, mese0, oggi.slice(0, 8) + '01');
  const conCose = giorniConCose(AG.cose, oggi);
  const nomeMese = g => A.titoloMese(g).split(' ')[0].toLowerCase();
  const tre = largo();
  // il mese si scrive una volta sola (Ignazio 22/09): il titolo grande con ‹ › e, toccandolo, la scelta della data
  let html = `${testaScala(mese0 !== oggi.slice(0, 8) + '01')}
    <div class="mm-testa sc-mese"><button class="freccia" id="mm-prima" aria-label="Mese prima">‹</button><h1 class="ag-titolo sc-titolo">${ic('scala-mese')}<button class="ag-mese mm-titolo">${esc(A.titoloMese(AG.giorno))} ▾<input type="date" id="ag-scegli" value="${AG.giorno}"></button></h1><button class="freccia" id="mm-dopo" aria-label="Mese dopo">›</button></div>
    ${partnerSelectAgenda()}
    <div class="mm-griglia">${A.GIORNI_SETTIMANA.map(g => `<b>${g}</b>`).join('')}
      ${giorni.map(g => {
        const p = punti[g] || { punti: [], tanti: false };
        const ev = A.incontri(A.eventiDelGiorno(AG.azioni, g));   // nota 109
        // nota 195: nelle righe del giorno anche gli impegni ricevuti, in ordine di ora con gli appuntamenti
        const righeMese = [...ev.map(e => ({ t: Date.parse(e.quando || e.inizio), h: `${esc(A.orario(e).split('–')[0])} ${esc(A.riga(e, opz).titolo.split(' · ').pop())}` })),
          ...ricevutiDelGiornoMB(g).map(r => ({ t: Date.parse(r.inizio), h: `${esc(A.orario(r).split('–')[0])} ${esc(A.titoloRicevuto(r))}` }))].sort((x, y) => x.t - y.t);
        return `<button class="mm-g${g.slice(0, 7) !== mese0.slice(0, 7) ? ' altro' : ''}${g === oggi ? ' oggi' : ''}${g === AG.giorno ? ' scelto' : ''}" data-giorno="${g}">
          <span class="mm-n">${Number(g.slice(8))}${anelloCose(conCose, g)}</span>
          <span class="ag-punti">${p.punti.map(c => `<i class="${classeCat(c)}"></i>`).join('')}${p.tanti ? `<i class="tanti ${classeCat(null)}"></i>` : ''}</span>
          ${righeMese.slice(0, 2).map(x => `<span class="mm-e">${x.h}</span>`).join('')}${righeMese.length > 2 ? `<span class="mm-e">+${righeMese.length - 2}</span>` : ''}
        </button>`;
      }).join('')}</div>
    <div class="ag-foglio">${elencoDaFareHtml(senzaLinguette() ? 'Compiti' : 'Compiti di questo mese', cose, 'mese', g => `da ${nomeMese(g)}`)}
    </div>`;
  if (!tre) html += senzaLinguette() ? '' : `<button class="mb-linguetta sx" id="mb-ling-sx" aria-label="Apri il menu dell'Agenda">${ic('freccia')}</button>`;
  else html = `<div class="mb-3col mese"><aside class="mb-lato ag-lato">${menuAgendaHtml()}</aside><section class="mb-centro">${html}</section></div>`;
  scriviAgenda(html);   // nota 218: con la barra delle sezioni, se c'è posto
  collegaAgenda([]);
  collegaCose(oggi);
  if (tre) collegaMenuAgenda(app, () => {});
  const sx = document.getElementById('mb-ling-sx'); if (sx) sx.onclick = menuAgenda;
  const vaiMese = n => { AG.aperta = null; apriAgenda(A.meseAccanto(mese0, n)); };
  const mp = document.getElementById('mm-prima'), md = document.getElementById('mm-dopo');
  if (mp) mp.onclick = () => vaiMese(-1);
  if (md) md.onclick = () => vaiMese(1);
  // nota 183 (Ignazio 04/11, «A»): il tocco sul giorno apre il foglio del «+» per quel giorno; il tocco sul numero apre la pagina del giorno, come prima
  // nota 185: due tocchi sul giorno aprono il giorno (toccoODoppio)
  app.querySelectorAll('.mm-g').forEach(b => {
    toccoODoppio(b, ev => {
      const sulNumero = ev.target && ev.target.closest && ev.target.closest('.mm-n');
      if (!sulNumero) return foglioAggiungi({ giorno: b.dataset.giorno });
      apriIlGiorno(b.dataset.giorno);
    }, () => apriIlGiorno(b.dataset.giorno));
  });
}

// Il primo giorno della scala: giorno, lunedì, primo del mese, primo dell'anno
function inizioScalaMB(scala, giorno) {
  if (scala === 'giorno') return giorno;
  return MB21Agenda.inizioScala(scala, giorno);
}

// ── L'Anno è un'AGENDA, non numeri (Ignazio 22/09: «noi ci basiamo su un calendario, se no ripetiamo il
// Report»): mesi piccoli con un puntino nei giorni in cui c'è stato (o ci sarà) lavoro, i WES segnati, le cose da fare.
// I puntini: tutte le azioni con giorno nell'intervallo (anche le telefonate fatte dalla coda) e i richiami con giorno scelto.
async function caricaIntervallo(da, a) {
  const A = MB21Agenda, ids = idVisti();
  const isoDa = A.isoDaRoma(da, '00:00'), isoA = A.isoDaRoma(a, '00:00');
  const tutte = async (cosa, fai) => {   // oltre le 1000 righe il database risponde a pagine
    const righe = [];
    for (let da0 = 0; da0 < 20000; da0 += 1000) {
      const { data, error } = await dbq(cosa, fai().range(da0, da0 + 999));
      if (error || !data) { mostraToast('Alcuni impegni del mese non si sono caricati: riapri la pagina per riprovare.'); break; }
      righe.push(...data);
      if (data.length < 1000) break;
    }
    return righe;
  };
  const campi = 'id, tipo_azione, esito, inizio, data_scelta, completata, categoria, contatti(categoria)';
  const [perInizio, perScelta] = await Promise.all([
    tutte('puntini', () => supa.from('azioni').select(campi).in('user_id', ids).gte('inizio', isoDa).lt('inizio', isoA)),
    tutte('puntini richiami', () => supa.from('azioni').select(campi).in('user_id', ids).eq('tipo_azione', 'Contatto').gte('data_scelta', isoDa).lt('data_scelta', isoA)),
  ]);
  const visti = new Map();
  for (const x of [...perInizio, ...perScelta]) visti.set(x.id, x);
  AG.lunghe = [...visti.values()].filter(x => !A.eRichiamo(x));   // nota 098: i «Richiamare» non sono impegni dell'Agenda (stanno nei Contatti del giorno)
  // nota 195: gli impegni ricevuti dell'anno, per i pallini (una lettura, solo quando si apre l'Anno; mai con «Tutti»)
  AG.ricevutiAnno = [];
  if (!vediTutti()) { const rc = await dbq('impegni ricevuti dell\'anno', chiediRicevuti(isoDa, isoA)); if (!rc.error && Array.isArray(rc.data)) AG.ricevutiAnno = rc.data; }
  // le cose da fare aperte dell'intervallo, per il cerchietto verde dei mesi piccoli (23/09)
  AG.coseLunghe = [];
  if (!vediTutti()) {
    const { data, error } = await dbq('cose da fare del periodo', supa.from('cose_da_fare').select('id, giorno, scala, fatto_il, modello_id').eq('user_id', visto().id).is('fatto_il', null).is('modello_id', null).is('progetto_id', null).gte('giorno', da).lt('giorno', a));   // le righe dei progetti sono già tutte in AG.cose (passo 3: un cantiere finito ha fatto_il vuoto)
    if (!error && data) AG.coseLunghe = data;
  }
}
// Un mese piccolo: il nome (apre il Mese), i giorni (aprono il Giorno) con i puntini, oggi e i WES evidenziati
function meseMiniHtml(mese0, oggi, punti, conCose) {
  const A = MB21Agenda;
  const inizio = A.settimana(mese0)[0];
  const wes = (AG.wes || []).find(w => w.data === mese0);
  let h = `<div class="mn"><button class="mn-titolo" data-mese="${mese0}">${esc(A.titoloMese(mese0))}${wes ? '<span class="mn-wes">WES</span>' : ''}</button><div class="mn-griglia">${A.GIORNI.map(g => `<small>${g}</small>`).join('')}`;
  for (let i = 0; i < 42; i++) {
    const g = A.spostaGiorno(inizio, i);
    if (i >= 35 && g.slice(0, 7) !== mese0.slice(0, 7)) break;
    if (g.slice(0, 7) !== mese0.slice(0, 7)) { h += '<span></span>'; continue; }
    const p = punti[g] || { punti: [] };
    const eWes = wes && wes.giorno === g;
    h += `<button data-giorno="${g}" class="${g === oggi ? 'oggi' : ''}${eWes ? ' wes' : ''}" aria-label="${Number(g.slice(8))}${p.quanti ? ` · ${p.quanti} impegni` : ''}${eWes ? ' · WES' : ''}"><span class="cc-n">${Number(g.slice(8))}${anelloCose(conCose, g)}</span><span class="ag-punti">${p.punti.slice(0, 3).map(c => `<i class="${classeCat(c)}"></i>`).join('')}</span></button>`;
  }
  return h + '</div></div>';
}
function mesiMiniHtml(mesi, oggi) {
  const A = MB21Agenda;
  const giorni = mesi.flatMap(m => Array.from({ length: 31 }, (_, i) => A.spostaGiorno(m, i)).filter(g => g.slice(0, 7) === m.slice(0, 7)));
  const punti = A.puntiGiorni(conRicevuti(AG.lunghe, AG.ricevutiAnno), giorni, 3);   // nota 195: anche i ricevuti dell'anno
  const conCose = giorniConCose([...(AG.cose || []), ...(AG.coseLunghe || [])], oggi);
  return `<div class="mn-mesi">${mesi.map(m => meseMiniHtml(m, oggi, punti, conCose)).join('')}</div>`;
}
function collegaMesiMini() {
  // nota 183 (Ignazio 04/11, «A»): il tocco su tutto il giorno, numero compreso, apre il foglio del «+» per quel giorno; il giorno si apre da «Apri il giorno ›»
  app.querySelectorAll('.mn [data-giorno]').forEach(b => toccoODoppio(b, () => foglioAggiungi({ giorno: b.dataset.giorno }), () => apriIlGiorno(b.dataset.giorno)));   // nota 185: due tocchi aprono il giorno
  app.querySelectorAll('.mn-titolo[data-mese]').forEach(b => { b.onclick = () => { AG.vista = 'mese'; apriAgenda(b.dataset.mese); }; });
}
// L'elenco «Da fare» di una scala (mese, settimana, anno): le righe con il loro legame e il campo «Per chi è?» + testo
function elencoDaFareHtml(titolo, cose, scala, riportataDi) {
  return `<h2 class="ag-sez"><span>${esc(titolo)}</span></h2>
      ${righeCoseHtml(cose, c => (c.riportata ? riportataDi(c.riportata) : ''), scala)}
      ${nuovaCosaHtml(scala, MB21Agenda.SEGNAPOSTO_COMPITO)}`;
}
// Il foglio con titolo e frecce, mesi piccoli e le cose da fare della scala: quello dell'Anno
function foglioScalaHtml({ testaHtml, titolo, prima, dopo, sopra, mesi, scala, titoloCose, cose, riportataDi, oggi }) {
  return `${testaHtml}<div class="mm-testa sc-${scala}"><button class="freccia" id="sc-prima" aria-label="Prima"${prima ? '' : ' disabled'}>‹</button><h1 class="ag-titolo sc-titolo">${ic('scala-anno')}<button class="ag-mese mm-titolo">${esc(titolo)} ▾<input type="date" id="ag-scegli" value="${AG.giorno}"></button></h1><button class="freccia" id="sc-dopo" aria-label="Dopo"${dopo ? '' : ' disabled'}>›</button></div>
    ${partnerSelectAgenda()}${sopra || ''}${mesiMiniHtml(mesi, oggi)}
    <div class="ag-foglio">${elencoDaFareHtml(titoloCose, cose, scala, riportataDi)}
    </div>`;
}
function montaScala(html, prima, dopo) {
  const tre = largo();
  if (!tre) html += senzaLinguette() ? '' : `<button class="mb-linguetta sx" id="mb-ling-sx" aria-label="Apri il menu dell'Agenda">${ic('freccia')}</button>`;
  else html = `<div class="mb-3col mese"><aside class="mb-lato ag-lato">${menuAgendaHtml()}</aside><section class="mb-centro">${html}</section></div>`;
  scriviAgenda(html);   // nota 218: con la barra delle sezioni, se c'è posto
  collegaAgenda([]);
  collegaCose(MB21Coda.oggiRoma());
  if (tre) collegaMenuAgenda(app, () => {});
  const sx = document.getElementById('mb-ling-sx'); if (sx) sx.onclick = menuAgenda;
  const p = document.getElementById('sc-prima'), d = document.getElementById('sc-dopo');
  if (p && prima) p.onclick = () => apriAgenda(prima);
  if (d && dopo) d.onclick = () => apriAgenda(dopo);
  collegaMesiMini();
}
// La prima riga di TUTTE le viste (P4, Ignazio 23/10: una funzione sola al posto di quattro copie): lo spazio invisibile che spinge a destra
// «Oggi» (solo se non si guarda oggi, questa settimana, questo mese…) e il «+». Scritta come function (LEZIONI: la «pagina bianca»).
// v5 (nota 095, Regia 25/10 sera): sul telefono la prima riga diventa la testata blu dell'Agenda (testaAgendaV5, pagina-oggi.js), con dentro gli stessi
// tasti «Oggi» e «+» (stessi id) e, nel Giorno, la striscia della settimana (`dentro`); sotto, l'Agenda resta quella di adesso. Solo la veste.
function testaScala(mostraOggi, dentro = '') {
  if (typeof OGGI_V5 !== 'undefined' && OGGI_V5 && !largo()) return testaAgendaV5(mostraOggi, dentro);
  return `<div class="ag-testa np"><span class="ag-menu-posto" style="flex:1"></span>
    ${mostraOggi ? '<button class="ag-oggi" id="ag-oggi">Oggi</button>' : ''}
    <button class="ag-piu" id="ag-nuovo" aria-label="Nuovo appuntamento">+</button></div>${dentro}`;
}
// v5: il Partner Select sta nella testata (chip «Tu ▾»); la fascia grande resta solo senza la veste nuova (computer, o OGGI_V5 spento)
const partnerSelectAgenda = () => (typeof OGGI_V5 !== 'undefined' && OGGI_V5 && !largo() ? '' : partnerSelect());

// ── L'ANNO (Ignazio 22/09): un calendario classico, gennaio → dicembre, i 12 mesi piccoli, i WES e gli obiettivi dell'anno
function disegnaAnno() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma();
  const y = Number(AG.giorno.slice(0, 4));
  const mesi = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}-01`);
  const html = foglioScalaHtml({ testaHtml: testaScala(Number(oggi.slice(0, 4)) !== y), oggi, titolo: String(y), prima: `${y - 1}-01-01`, dopo: `${y + 1}-01-01`,
    mesi, scala: 'anno', titoloCose: "Obiettivi e compiti dell'anno", cose: A.coseDellaScala(AG.cose, 'anno', `${y}-01-01`, `${oggi.slice(0, 4)}-01-01`),
    riportataDi: g => `dal ${g.slice(0, 4)}` });
  montaScala(html, `${y - 1}-01-01`, `${y + 1}-01-01`);
}

// ── Il foglio della SETTIMANA (cantiere 41, vista D; Ignazio 22/09): sette righe, una per giorno, con gli impegni
// compatti; sotto le cose da fare della settimana; la griglia a sette colonne a orario a destra (Mac) o nella linguetta.
// Le righe corte di un impegno (ora e nome), le stesse nell'elenco della Settimana e nel foglio del «+» aperto da un giorno (nota 184)
function rigaSsEvento(e, opz) {
  const A = MB21Agenda, cat = (e.contatti && e.contatti.categoria) || e.categoria;
  return `<span class="ss-riga${e.completata ? ' fatta' : ''}"><i class="${classeCat(cat)}"></i><em>${esc(A.orario(e).split('–')[0])}</em>${esc(A.riga(e, opz).titolo)}</span>`;
}
const rigaSsSpazio = x => `<span class="ss-riga ss-spazio" style="--tinta:${coloreSpazio(x.tipo)}"><i></i><em>${MB21Spazi.orario(x).ora}</em>${esc(MB21Spazi.titolo(x))}${MB21Spazi.daRiempire(x.tipo) ? ' · da riempire' : ''}</span>`;
const rigaSsRicevuto = x => `<span class="ss-riga ss-ricevuto"><i></i><em>${esc(MB21Agenda.orario(x).split('–')[0])}</em>${esc(MB21Agenda.titoloRicevuto(x))}</span>`;
function giorniSettimanaHtml(opz, oggi) {
  const A = MB21Agenda;
  return `<div class="ss-giorni">${AG.settimana.map((g, i) => {
    const ev = A.incontri(A.eventiDelGiorno(AG.azioni, g));   // nota 109
    const cose = A.coseDelGiorno(AG.cose, g, oggi);   // le cose da fare di quel giorno, sotto gli impegni (come i riferimenti di NotePlan)
    const coseHtml = cose.map(c => `<span class="ss-riga ss-cosa${c.fatto_il ? ' fatta' : ''}"><i></i>${c.ora ? `<em>${esc(String(c.ora).slice(0, 5))}</em>` : ''}${esc(c.testo)}</span>`).join('')
      + spaziDelGiorno(g).map(rigaSsSpazio).join('')
      + ricevutiDelGiornoMB(g).map(rigaSsRicevuto).join('');
    return `<button class="ss-g${g === oggi ? ' oggi' : ''}" data-apri="${g}"><span class="ss-data"><small>${A.GIORNI_SETTIMANA[i]}</small><b>${Number(g.slice(8))}</b></span>
      <span class="ss-ev">${ev.length ? ev.map(e => rigaSsEvento(e, opz)).join('') : (coseHtml ? '' : '<span class="ss-libera">giornata libera</span>')}${coseHtml}</span></button>`;
  }).join('')}</div>`;
}
// v5 (Ignazio 26/10: «nel titolo evitiamo il numero della settimana, mettiamo soltanto inizio e fine»): «21–27 set», «26 ott – 1 nov»,
// con anni diversi «29 dic 2026 – 4 gen 2027»
function periodoBreve(lun, dom) {
  const m = g => MB21Agenda.titoloMese(g).slice(0, 3).toLowerCase(), n = g => Number(g.slice(8));
  if (lun.slice(0, 4) !== dom.slice(0, 4)) return `${n(lun)} ${m(lun)} ${lun.slice(0, 4)} – ${n(dom)} ${m(dom)} ${dom.slice(0, 4)}`;
  return lun.slice(5, 7) === dom.slice(5, 7) ? `${n(lun)}–${n(dom)} ${m(dom)}` : `${n(lun)} ${m(lun)} – ${n(dom)} ${m(dom)}`;
}
function disegnaSettimana() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma();
  const opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const lun = AG.settimana[0], dom = AG.settimana[6];
  const nomeMese = g => A.titoloMese(g).split(' ')[0].toLowerCase();
  const periodo = lun.slice(5, 7) === dom.slice(5, 7) ? `${Number(lun.slice(8))}–${Number(dom.slice(8))} ${nomeMese(dom)}` : `${Number(lun.slice(8))} ${nomeMese(lun)} – ${Number(dom.slice(8))} ${nomeMese(dom)}`;
  const cose = A.coseDellaScala(AG.cose, 'settimana', lun, A.inizioScala('settimana', oggi));
  const tre = largo();
  const colonnaSett = senzaLinguette() && modoProgramma() === 'timeline' && pianificaInColonna(7);   // fase 3 Woday
  let html = `${testaScala(!AG.settimana.includes(oggi))}
    <div class="mm-testa sc-settimana"><button class="freccia" id="ag-prima" aria-label="Settimana prima">‹</button><h1 class="ag-titolo sc-titolo">${ic('scala-settimana')}<button class="ag-mese mm-titolo">${senzaLinguette() ? esc(periodoBreve(lun, dom)) : `Settimana ${A.numeroSettimana(lun)} · ${esc(periodo)}`} ▾<input type="date" id="ag-scegli" value="${AG.giorno}"></button></h1><button class="freccia" id="ag-dopo" aria-label="Settimana dopo">›</button></div>
    ${partnerSelectAgenda()}
    ${senzaLinguette() ? `<div class="a5-modo-riga">${colonnaSett ? '' : pianificaTastoHtml()}${interruttoreProgramma(modoProgramma())}</div>` : ''}
    ${richiamiAgenda(oggi)}
    ${senzaLinguette() && modoProgramma() === 'timeline' ? pianificaLayout(colonnaSett, `<div class="a5-crono s5">${grigliaSettimana(opz)}</div>`) : giorniSettimanaHtml(opz, oggi)}
    ${colonnaSett ? '' : `<div class="ag-foglio">${scalaSopraHtml('mese', oggi)}${elencoDaFareHtml(senzaLinguette() ? 'Compiti' : 'Compiti di questa settimana', cose, 'settimana', g => `da sett. ${A.numeroSettimana(g)}`)}
    </div>`}`;   // nota Pagine 224 (Ignazio 29/11: «visto che i compiti sono di lato a dx in calendario, li dobbiamo togliere da sotto»): con la colonna «Pianifica» a lato (3 · Compiti) sotto la griglia niente Compiti né riga del mese
  const griglia = `<div class="mb-crono ss-destra"><div class="mb-crono-titolo">${ic('agenda')} La settimana a orario</div>${grigliaSettimana(opz)}</div>`;
  // v5 (Ignazio 26/10): niente linguette; la settimana a orario è la Timeline dell'interruttore in testa (Elenco = la Settimana di sempre)
  if (!tre) html += senzaLinguette() ? '' : `<button class="mb-linguetta sx" id="mb-ling-sx" aria-label="Apri il menu dell'Agenda">${ic('freccia')}</button><button class="mb-linguetta dx" id="mb-ling-dx" aria-label="Apri la settimana a orario">${ic('freccia')}</button>`;
  else html = `<div class="mb-3col"><aside class="mb-lato ag-lato">${menuAgendaHtml()}</aside><section class="mb-centro">${html}</section><aside class="mb-destra">${griglia}</aside></div>`;
  scriviAgenda(html);   // nota 218: con la barra delle sezioni, se c'è posto
  collegaAgenda([]);
  collegaCose(oggi);
  if (tre) { collegaMenuAgenda(app, () => {}); collegaGrigliaSettimana(app, () => {}); }
  if (app.querySelector('.a5-crono')) { collegaGrigliaSettimana(app, () => {}); portaCronoV5(); }   // v5: la Timeline della settimana nella pagina, stessi tocchi
  if (senzaLinguette()) montaPianifica(AG.settimana, colonnaSett);   // fase 3 Woday: la colonna o il tasto «Pianifica»
  const sx = document.getElementById('mb-ling-sx'); if (sx) sx.onclick = menuAgenda;
  const dx = document.getElementById('mb-ling-dx');
  if (dx) dx.onclick = () => {
    const velo = document.createElement('div');
    velo.className = 'velo lato destra';
    velo.innerHTML = `<div class="mb-pannello">${griglia}</div>`;
    document.body.appendChild(velo);
    const chiudi = () => velo.remove();
    velo.onclick = ev => { if (ev.target === velo) chiudi(); };
    collegaGrigliaSettimana(velo, chiudi);
  };
  app.querySelectorAll('.ss-g').forEach(b => { b.onclick = () => { AG.vista = 'giorno'; AG.aperta = null; AG.portato = null; apriAgenda(b.dataset.apri); }; });
}
// ── Modello Woday, fase 2 (Ignazio 28/11/2026): la vista GIORNI, da 2 a 5 giorni affiancati a orario a partire dal giorno scelto.
// È la griglia della Settimana (grigliaSettimana) con meno colonne, quindi più larghe: stessi tocchi (blocco → impegno, vuoto → «+» a quell'ora,
// nome del giorno → il giorno), stesso trascinamento degli appuntamenti anche da un giorno all'altro. Le frecce vanno avanti e indietro di N giorni;
// 2 · 3 · 4 · 5 sotto il titolo cambia quanti giorni (si ricorda sul dispositivo).
function disegnaGiorni() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), n = quantiGiorni();
  const giorni = Array.from({ length: n }, (_, i) => A.spostaGiorno(AG.giorno, i));
  const opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const colonna = pianificaInColonna(n);   // fase 3: la colonna «Pianifica la settimana» accanto alla griglia (iPad orizzontale e Mac; iPad verticale con 2 giorni)
  const html = `${testaScala(!giorni.includes(oggi))}
    <div class="mm-testa sc-giorni"><button class="freccia" id="sc-prima" aria-label="${n} giorni prima">‹</button><h1 class="ag-titolo sc-titolo">${ic('scala-settimana')}<button class="ag-mese mm-titolo">${esc(periodoBreve(giorni[0], giorni[n - 1]))} ▾<input type="date" id="ag-scegli" value="${AG.giorno}"></button></h1><button class="freccia" id="sc-dopo" aria-label="${n} giorni dopo">›</button></div>
    ${partnerSelectAgenda()}
    <div class="gg-riga">${colonna ? '' : pianificaTastoHtml()}<div class="gg-quanti" role="group" aria-label="Quanti giorni vedere">${[2, 3, 4, 5].map(k => `<button data-quanti="${k}"${k === n ? ' class="scelto" aria-pressed="true"' : ' aria-pressed="false"'}>${k}</button>`).join('')}</div></div>
    ${richiamiAgenda(oggi)}
    ${pianificaLayout(colonna, `<div class="a5-crono s5 gg-crono">${grigliaSettimana({ ...opz, cose: true }, giorni)}</div>`)}`;
  montaScala(html, A.spostaGiorno(AG.giorno, -n), A.spostaGiorno(AG.giorno, n));
  collegaGrigliaSettimana(app, () => {});
  portaCronoV5();
  montaPianifica(giorni, colonna);
  app.querySelectorAll('[data-quanti]').forEach(b => { b.onclick = () => {
    try { localStorage.setItem(CHIAVE_GIORNI, b.dataset.quanti); } catch (e) {}
    disegnaGiorni();
  }; });
}
// ── Nota Pagine 218 (Ignazio 29/11/2026, «mi piace molto», modello Woday): le SEZIONI dell'Agenda ──
// Oggi (il Giorno di oggi) · Prossimi 7 giorni · Calendario (l'ultima scala guardata: Giorno, Giorni 2-5, Settimana, Mese, Anno, come prima) · Compiti
// (in colonne) · Da chiudere. Sul Mac e sull'iPad in orizzontale (≥ 1000 px) stanno nella barra a sinistra, con «Cerca… ⌘K»; sull'iPhone e sull'iPad
// in verticale in una fila di pastiglie nella testata blu. Prossimi e Compiti sono viste nuove (AG.vista 'prossimi', 'compiti', 'chiudere'): leggono quello
// che l'Agenda legge già per oggi (nessuna lettura in più) e si trascinano: un impegno o un compito su un altro giorno, un compito su un'altra colonna.
const SEZIONI_WD = ['prossimi', 'compiti', 'abitudini', 'feedback', 'chiudere', 'tag'];   // nota 219: + Feedback · nota 220: + Abitudini e Tag
const CHIAVE_VISTA_CAL = 'mb21-agenda-vista-cal';   // l'ultima scala del Calendario, per tornarci dalla sezione «Calendario»
const vistaSezione = () => SEZIONI_WD.includes(AG.vista);
const barraLato = () => giornoV5() && typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(min-width: 1000px)').matches;
function vistaCalendario() { try { const v = localStorage.getItem(CHIAVE_VISTA_CAL); if (VISTE.includes(v)) return v; } catch (e) {} return 'settimana'; }
function sezioneAttiva() {
  if (vistaSezione()) return AG.vista;
  return AG.vista === 'giorno' && AG.giorno === MB21Coda.oggiRoma() ? 'oggi' : 'calendario';
}
const daChiudereTutti = () => MB21Agenda.incontri((AG.passati || []).filter(a => !a.esito)).sort((x, y) => (x.inizio < y.inizio ? -1 : x.inizio > y.inizio ? 1 : 0));
function vociSezioni() {
  const chiudere = daChiudereTutti().length, col = vediTutti() ? null : MB21Agenda.colonneCompiti(AG.cose, MB21Coda.oggiRoma());
  const compiti = col ? col.oggi.length + col.settimana.length + col.mese.length : 0;
  return [['oggi', 'Oggi', 'scala-giorno', ''], ['prossimi', 'Prossimi 7 giorni', 'prossimo', ''], ['calendario', 'Calendario', 'agenda', ''],
    ['compiti', 'Compiti', 'fatto', compiti || ''],
    ['abitudini', 'Abitudini', 'fiamma', AB.righe && !vediTutti() ? MB21Agenda.abitudini(AB.righe, MB21Coda.oggiRoma()).filter(a => !a.fattaOra).length || '' : ''], ['feedback', 'Feedback', 'messaggio', FB.righe && !vediTutti() ? MB21Agenda.riepilogoFeedback(MB21Agenda.incontri(FB.righe)).daScrivere.length || '' : ''], ['chiudere', 'Da chiudere', 'orario', chiudere ? (chiudere >= LIMITE_SENZA_ESITO ? `${chiudere}+` : chiudere) : ''],
    ['tag', 'Tag', 'catalogare', '']];   // nota 220
}
// iPhone e iPad in verticale: la fila di pastiglie nella testata (testaAgendaV5, pagina-oggi.js)
function sezioniWdHtml() {
  if (barraLato() || inRotta()) return '';   // «La rotta»: le sezioni sono le tessere in fondo (raAltro)
  const su = sezioneAttiva();
  return `<div class="wd-chips" role="tablist" aria-label="Sezioni dell'Agenda">${vociSezioni().map(([k, t, i, n]) =>
    `<button data-wd-sezione="${k}"${k === su ? ' class="scelta" aria-selected="true"' : ''}>${ic(i)}<span>${esc(k === 'prossimi' ? 'Prossimi' : t)}</span>${n ? `<b>${n}</b>` : ''}</button>`).join('')}</div>`;
}
// Mac e iPad in orizzontale: la barra a sinistra. La testata blu resta in cima, larga come prima; sotto, barra e pagina affiancate.
function barraWdHtml() {
  const su = sezioneAttiva();
  return `<button class="wd-cerca" id="wd-cerca">${ic('cerca')}<span>Cerca…</span><kbd>⌘K</kbd></button>
    ${vociSezioni().map(([k, t, i, n]) => `<button class="wd-voce${k === su ? ' scelta' : ''}${k === 'chiudere' && n ? ' rossa' : ''}" data-wd-sezione="${k}">${ic(i)}<span>${esc(t)}</span>${n ? `<b>${n}</b>` : ''}</button>`).join('')}`;
}
// Tutte le viste scrivono la pagina da qui: poi, se c'è posto, la barra a sinistra (i tasti li collega collegaAgenda, come quelli della testata)
function scriviAgenda(html) {
  const rotta = inRotta();
  app.innerHTML = rotta ? `<div class="rt rt-ag ${aspettoAdesso()} ra-v-${AG.vista}">${html}${barraLato() ? '' : raAltro()}</div>${versione()}` : html + versione();
  if (rotta) coloreBarra();
  if (!barraLato()) return;
  const radice = rotta ? app.querySelector('.rt-ag') : app;
  const testa = [...radice.children].find(x => x.classList.contains('v5-testa'));
  const lay = document.createElement('div');
  lay.className = 'wd-lay' + (vistaSezione() ? ' wd-sez' : '');
  lay.innerHTML = `<aside class="wd-barra" aria-label="Sezioni dell'Agenda">${barraWdHtml()}</aside><div class="wd-centro"></div>`;
  const centro = lay.lastElementChild;
  [...radice.children].filter(x => x !== testa && !x.classList.contains('versione')).forEach(x => centro.appendChild(x));
  if (rotta && testa) [testa.querySelector('.ag-settimana'), testa.querySelector('.a5-scale')].forEach(x => { if (x) centro.prepend(x); });   // le scale e i giorni stanno sopra quello che comandano
  if (testa) testa.after(lay); else radice.prepend(lay);
}
function vaiSezione(k) {
  const oggi = MB21Coda.oggiRoma();
  AG.portato = null; AG.aperta = null;
  if (k === 'calendario') return cambiaVista(vistaCalendario());
  AG.vista = k === 'oggi' ? 'giorno' : k;
  try { localStorage.setItem(CHIAVE_VISTA, AG.vista); if (k === 'oggi') localStorage.setItem(CHIAVE_VISTA_CAL, 'giorno'); } catch (e) {}
  window.scrollTo(0, 0);
  apriAgenda(oggi);
}
function collegaSezioni(radice) {
  radice.querySelectorAll('[data-wd-sezione]').forEach(b => { b.onclick = () => vaiSezione(b.dataset.wdSezione); });
  const c = radice.querySelector('#wd-cerca'); if (c) c.onclick = foglioCercaAgenda;
  const fila = radice.querySelector('.wd-chips'), scelta = fila && fila.querySelector('.scelta');   // la pastiglia scelta si vede sempre
  if (scelta) fila.scrollLeft = Math.max(0, scelta.getBoundingClientRect().left - fila.getBoundingClientRect().left + fila.scrollLeft - 16);
}
// ⌘K (Ctrl+K) apre la ricerca dell'Agenda, come in Woday
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('keydown', ev => {
  if (!(ev.metaKey || ev.ctrlKey) || String(ev.key).toLowerCase() !== 'k' || typeof ST === 'undefined' || ST.tab !== 'agenda' || document.querySelector('.velo')) return;
  ev.preventDefault(); foglioCercaAgenda();
});
// girando l'iPad (o allargando la finestra del Mac) barra ↔ pastiglie
if (typeof window !== 'undefined' && window.matchMedia) {
  const mq = window.matchMedia('(min-width: 1000px)');
  const cambia = () => { if (typeof ST !== 'undefined' && ST.tab === 'agenda' && AG.giorno && !document.querySelector('.velo')) disegnaAgenda(); };
  if (mq.addEventListener) mq.addEventListener('change', cambia); else if (mq.addListener) mq.addListener(cambia);
}
const titoloSezione = (titolo, sotto) => `<div class="wd-titolo"><h1 class="ag-titolo sc-titolo">${esc(titolo)}</h1>${sotto ? `<small>${esc(sotto)}</small>` : ''}</div>`;
const nienteCompitiTutti = () => '<div class="vuoto">I Compiti sono di una persona: nel «Tu ▾» in alto scegli te o un partner.</div>';
const rigaImpWd = (e, opz, g) => {
  const A = MB21Agenda, r = A.riga(e, opz), cat = (e.contatti && e.contatti.categoria) || e.categoria;
  return `<button class="ag-imp${e.completata ? ' fatta' : ''}" data-evento="${esc(e.id)}" data-wd-giorno="${g}"${A.siTrascina(e) && !vediTutti() ? ' data-wd-sposta="1"' : ''}><i class="${classeCat(cat)}"></i><span>${esc(r.titolo)}</span><b>${esc(A.orario(e))}</b></button>`;
};
const sottoCosaWd = (c, oggi) => (c.giorno && c.giorno !== oggi && (!c.scala || c.scala === 'giorno') ? (c.giorno < oggi ? `da ${Number(c.giorno.slice(8))}/${Number(c.giorno.slice(5, 7))}` : giornoBreve(c.giorno).toLowerCase()) : '');

// Prossimi 7 giorni: oggi e i sei dopo, un riquadro per giorno con gli impegni (anche spazi e impegni ricevuti) e i compiti del giorno
function disegnaProssimi() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const giorni = Array.from({ length: 7 }, (_, i) => A.spostaGiorno(oggi, i)).filter(g => !AG.lettiA || g < AG.lettiA);
  const tutti = [];
  const giornoHtml = g => {
    const prog = A.programmaDelGiorno({ azioni: AG.azioni, ricevuti: vediTutti() ? [] : AG.ricevuti, giorno: g, opz });
    tutti.push(...prog.eventi);
    const righe = prog.eventi.map(e => ({ t: Date.parse(e.quando || e.inizio), h: rigaImpWd(e, opz, g) }))
      .concat(spaziDelGiorno(g).map(x => ({ t: Date.parse(x.inizio), h: rigaSpazioHtml(x) })), ricevutiDelGiornoMB(g).map(x => ({ t: Date.parse(x.inizio), h: rigaRicevutoHtml(x) })))
      .sort((x, y) => x.t - y.t);
    const cose = vediTutti() ? [] : A.coseDelGiorno(AG.cose, g, oggi).filter(c => !c.fatto_il);
    const n = righe.length + cose.length;
    const nome = g === oggi ? `Oggi · ${giornoBreve(g).toLowerCase()}` : g === A.spostaGiorno(oggi, 1) ? `Domani · ${giornoBreve(g).toLowerCase()}` : titoloGiorno(g, oggi);
    return `<section class="a5-gr wd-giorno" style="--gc:${g === oggi ? 'var(--z-agenda)' : 'var(--testo-soft)'}" data-wd-posto="g:${g}">
      <div class="a5-gr-testa"><button class="a5-gr-apri" data-vai="${g}"><b>${esc(nome)}</b><span>${n || ''}</span></button></div>
      <div class="a5-gr-dentro">${righe.length ? `<div class="ag-impegni">${righe.map(x => x.h).join('')}</div>` : ''}
      ${cose.length ? `<div class="ag-foglio">${cose.map(c => rigaCosaHtml(c, 'data-wd-cosa', c.riportata ? `da ${Number(c.riportata.slice(8))}/${Number(c.riportata.slice(5, 7))}` : '')).join('')}</div>` : ''}
      ${n ? '' : '<p class="wd-vuoto">Giornata libera</p>'}</div></section>`;
  };
  const corpo = giorni.map(giornoHtml).join('');
  scriviAgenda(`${testaScala(false)}${titoloSezione('Prossimi 7 giorni', 'Trascina un impegno o un compito su un altro giorno')}${partnerSelectAgenda()}<div class="wd-vista wd-prossimi">${corpo}</div>`);
  collegaAgenda(tutti);
  collegaVistaWd(oggi);
}
// Compiti in colonne: Oggi · Questa settimana · Questo mese · Fatti ▸ (MB21Agenda.colonneCompiti); in ognuna «+ Un compito» di quella scala
function disegnaCompiti() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma();
  let corpo;
  if (vediTutti()) corpo = nienteCompitiTutti();
  else {
    const col = A.colonneCompiti(AG.cose, oggi), su = !!(AG.fatteAperte && AG.fatteAperte.wd);
    const colonna = (k, titolo, cose, scala) => `<section class="wd-col" data-wd-posto="c:${k}"><h2><span>${esc(titolo)}</span><b>${cose.length || ''}</b></h2>
      <div class="ag-foglio">${cose.map(c => rigaCosaHtml(c, 'data-wd-cosa', sottoCosaWd(c, oggi))).join('')}
      ${AG.cosaAperta === 'wd-' + k ? nuovaCosaHtml(scala, scala === 'giorno' ? MB21Agenda.SEGNAPOSTO_COMPITO : `Un compito per ${scala === 'mese' ? 'questo mese' : 'questa settimana'}…`) : `<button class="link wd-piu" data-wd-piu="${k}">+ Un compito</button>`}</div></section>`;
    corpo = `<div class="wd-colonne">${colonna('oggi', 'Oggi', col.oggi, 'giorno')}${colonna('settimana', 'Questa settimana', col.settimana, 'settimana')}${colonna('mese', 'Questo mese', col.mese, 'mese')}
      <section class="wd-col fatti" data-wd-posto="c:fatti"><h2><button class="wd-fatti" data-wd-fatti="1" aria-expanded="${su}">Fatti ${su ? '▾' : '▸'}</button><b>${col.fatti.length || ''}</b></h2>
      <div class="ag-foglio">${su ? col.fatti.map(c => rigaCosaHtml(c, 'data-wd-cosa', '')).join('') : ''}</div></section></div>`;
  }
  scriviAgenda(`${testaScala(false)}${titoloSezione('Compiti', vediTutti() ? '' : 'Trascina un compito su un\'altra colonna per cambiargli il giorno')}${partnerSelectAgenda()}<div class="wd-vista wd-compiti">${corpo}</div>`);
  collegaAgenda([]);
  collegaCose(oggi);   // «+ Un compito»: il campo di sempre (aggiungiCosa), con la scala della colonna
  collegaVistaWd(oggi);
  app.querySelectorAll('[data-wd-piu]').forEach(b => { b.onclick = () => { AG.cosaAperta = 'wd-' + b.dataset.wdPiu; disegnaCompiti(); const c = app.querySelector('.wd-col .ag-cosa-nuova input'); if (c) c.focus(); }; });
  const f = app.querySelector('[data-wd-fatti]'); if (f) f.onclick = () => { AG.fatteAperte = { ...(AG.fatteAperte || {}), wd: !(AG.fatteAperte && AG.fatteAperte.wd) }; disegnaCompiti(); };
}
// Da chiudere: tutti gli appuntamenti passati senza esito (gli stessi di «Da chiudere» del Giorno e del Programma), i più vecchi in alto
function disegnaChiudere() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const lista = daChiudereTutti();
  const corpo = lista.length ? `<div class="ag-impegni">${lista.map(a => `<button class="ag-imp" data-chiudere="${esc(a.id)}"><i class="${classeCat((a.contatti && a.contatti.categoria) || a.categoria)}"></i><span>${esc(A.riga(a, opz).titolo)}</span><b>${esc(quandoChiudereV5(a, oggi))} ›</b></button>`).join('')}</div>`
    : '<div class="vuoto">Niente da chiudere: tutti gli appuntamenti passati hanno il loro esito.</div>';
  scriviAgenda(`${testaScala(false)}${titoloSezione('Da chiudere', lista.length ? 'Tocca un appuntamento per dire com\'è andata' : '')}${partnerSelectAgenda()}<div class="wd-vista wd-chiudere">${corpo}</div>`);
  collegaAgenda([]);
  collegaGiornoV5([]);   // [data-chiudere] apre «Com'è andata?» (foglioEvento), come nel Giorno
}
function collegaVistaWd(oggi) {
  const cosa = el => AG.cose.find(x => x.id === el.parentElement.dataset.wdCosa);
  app.querySelectorAll('.wd-vista .cosa[data-wd-cosa] .spunta').forEach(b => { const c = cosa(b); if (c) b.onclick = () => spuntaCosa(c, { giorno: c.giorno > oggi ? c.giorno : oggi }); });
  app.querySelectorAll('.wd-vista .cosa[data-wd-cosa] .testo').forEach(b => { const c = cosa(b); if (c) b.onclick = () => foglioCosa(c, oggi); });
}

// ── Nota Pagine 219 (Ignazio 29/11/2026, modello Woday: al posto delle note, «feedback post appuntamento per un continuo e costante miglioramento») ──
// Una domanda sola, «Cosa faresti meglio la prossima volta?», per gli appuntamenti chiusi (non le telefonate), sempre e solo i propri. Si salva in
// azioni.riflessione con la chiave 'migliorare' (MB21Agenda.conFeedback: le risposte del coach di prima restano). Si scrive: dopo l'esito, in un foglio
// piccolo che si apre da solo (FEEDBACK_DOPO_ESITO; «Salta» lo chiude) · nel foglio dell'appuntamento chiuso («Il tuo feedback») · nella sezione Feedback.
const FEEDBACK_DOPO_ESITO = true;
const FB = { righe: null, chiave: null };
const mioAppuntamento = e => !!e && !!ST.utente && e.user_id === ST.utente.id && e.tipo_azione !== 'Contatto';
// Il foglio della domanda. Rende il testo salvato, '' se tolto, null se chiuso senza salvare.
function foglioFeedback(e, esito) {
  const A = MB21Agenda, gruppo = e._persone && e._persone.length > 1 ? e._persone : [e];
  const prima = A.feedbackDi(e.riflessione).migliorare, nome = gruppo.map(x => (x.contatti && x.contatti.nome) || '').filter(Boolean).join(', ');
  return new Promise(risolvi => {
    const velo = document.createElement('div');
    velo.className = 'velo';
    velo.innerHTML = `<div class="foglio fb-foglio"><div class="testa-foglio"><h3>Com'è andata${nome ? ' con ' + esc(nome) : ''}?</h3><button id="fb-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
      <p class="fb-sotto">${esc(e.tipo_azione)}${esito || e.esito ? ' · ' + esc(esito || e.esito) : ''}</p>
      <label class="fb-domanda" for="fb-testo">${esc(A.DOMANDA_FEEDBACK)}</label>
      <textarea id="fb-testo" rows="3" placeholder="Per esempio: fare più domande prima di presentare">${esc(prima)}</textarea>
      <div class="fb-tasti"><button class="secondario" id="fb-salta">${prima ? 'Chiudi' : 'Salta'}</button><button class="primario" id="fb-salva">Salva</button></div></div>`;
    document.body.appendChild(velo);
    const campo = velo.querySelector('#fb-testo');
    // il tocco su un tasto non toglie il cursore dal campo: chiudendo la tastiera il foglio scenderebbe e il tocco finirebbe altrove (nota 088)
    velo.querySelectorAll('.fb-tasti button, #fb-x').forEach(b => b.addEventListener('mousedown', ev => ev.preventDefault()));
    let finito = false;
    const fine = v => { if (finito) return; finito = true; velo.remove(); risolvi(v); };
    velo.onclick = ev => { if (ev.target === velo) fine(null); };
    velo.querySelector('#fb-x').onclick = () => fine(null);
    velo.querySelector('#fb-salta').onclick = () => fine(null);
    velo.querySelector('#fb-salva').onclick = async () => {
      const t = campo.value.trim();
      if (t === prima) return fine(null);
      const esiti = await Promise.all(gruppo.map(x => dbq('feedback', supa.from('azioni').update({ riflessione: A.conFeedback(x.riflessione, t) }).eq('id', x.id))));
      if (esiti.some(r => r.error)) return mostraToast('Non salvato: controlla la connessione e riprova.');
      for (const x of [...gruppo, e]) x.riflessione = A.conFeedback(x.riflessione, t);
      const in_ag = (AG.azioni || []).filter(x => gruppo.some(y => y.id === x.id));
      for (const x of in_ag) x.riflessione = A.conFeedback(x.riflessione, t);
      FB.righe = null;
      mostraToast(t ? 'Feedback salvato' : 'Feedback tolto');
      fine(t);
    };
    setTimeout(() => { try { campo.focus(); } catch (_) {} }, 50);
  });
}
// Dopo l'esito (chiudiAppuntamento in index.html, al posto del coach quando è spento): solo i propri appuntamenti, non le telefonate
function chiediFeedback(e, esito) {
  if (!FEEDBACK_DOPO_ESITO || !mioAppuntamento(e)) return null;
  return foglioFeedback(e, esito);
}
// Nel foglio dell'appuntamento chiuso: «Il tuo feedback» con il testo o la domanda, il tocco lo scrive o lo cambia
function feedbackEventoHtml(e) {
  if (!e.esito || !mioAppuntamento(e)) return '';
  const f = MB21Agenda.feedbackDi(e.riflessione);
  return `<button class="fe-feedback${f.migliorare ? '' : ' vuoto'}" id="fe-feedback"><small>${ic('messaggio')} Il tuo feedback</small>
    <span>${f.migliorare ? testoConTag(f.migliorare) : esc(MB21Agenda.DOMANDA_FEEDBACK)}</span><em>${f.migliorare ? 'Cambia' : 'Scrivi'} ›</em></button>`;
}
// La sezione Feedback: gli appuntamenti chiusi degli ultimi 30 giorni (una lettura piccola quando si apre, solo le colonne che servono)
async function leggiFeedback() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), chiave = `${visto().id}|${oggi}|${typeof SCRITTURE !== 'undefined' ? SCRITTURE.ultima : 0}`;
  if (FB.righe && FB.chiave === chiave) return FB.righe;
  const { data, error } = await dbq('feedback', supa.from('azioni').select('id, user_id, tipo_azione, modalita, esito, inizio, fine, riflessione, contatto_id, categoria, contatti(nome, categoria)')
    .eq('user_id', visto().id).neq('tipo_azione', 'Contatto').not('esito', 'is', null).gte('inizio', A.isoDaRoma(A.spostaGiorno(oggi, -30), '00:00'))
    .lt('inizio', new Date().toISOString()).order('inizio', { ascending: false }).limit(200));
  if (error) return null;
  FB.chiave = chiave;
  return (FB.righe = (data || []).filter(a => a.esito && a.tipo_azione !== 'Contatto'));
}
async function disegnaFeedback() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), opz = { mioId: visto().id, admin: eAdmin() };
  const testa = `${testaScala(false)}${titoloSezione('Feedback', 'Ultimi 30 giorni · per migliorare a ogni appuntamento')}${partnerSelectAgenda()}`;
  if (vediTutti()) { scriviAgenda(`${testa}<div class="vuoto">Il feedback è di una persona: nel «Tu ▾» in alto scegli te o un partner.</div>`); return collegaAgenda([]); }
  if (!FB.righe) { scriviAgenda(`${testa}<div class="vuoto">Leggo gli appuntamenti chiusi…</div>`); collegaAgenda([]); }
  const righe = await leggiFeedback();
  if (AG.vista !== 'feedback') return;
  if (!righe) { scriviAgenda(`${testa}<div class="avviso">Non riesco a leggere i feedback. Controlla la connessione e riprova.</div>`); return collegaAgenda([]); }
  const incontri = A.incontri(righe.map(x => ({ ...x, quando: x.inizio })));
  const R = A.riepilogoFeedback(incontri), mio = !(typeof soloGuardo === 'function' && soloGuardo()) && visto().id === (ST.utente && ST.utente.id);
  const quando = a => quandoChiudereV5(a, oggi);
  const pill = a => `<span class="fb-esito">${esc(a.esito)}</span>`;
  const riga = a => `<button class="ag-imp" data-fb="${esc(a.id)}"${mio ? '' : ' disabled'}><i class="${classeCat((a.contatti && a.contatti.categoria) || a.categoria)}"></i><span>${esc(A.riga(a, opz).titolo)}</span><b>${esc(quando(a))}</b></button>`;
  const carta = a => { const f = A.feedbackDi(a.riflessione);
    return `<button class="fb-carta" data-fb="${esc(a.id)}"${mio ? '' : ' disabled'}><span class="fb-chi"><i class="${classeCat((a.contatti && a.contatti.categoria) || a.categoria)}"></i><b>${esc(A.riga(a, opz).titolo)}</b><small>${esc(quando(a))}</small></span>${pill(a)}
      <small class="fb-q">${esc(A.DOMANDA_FEEDBACK)}</small><span class="fb-a">${testoConTag(f.migliorare)}</span>${f.prossima ? `<small class="fb-q">Per la prossima volta</small><span class="fb-a">${esc(f.prossima)}</span>` : ''}</button>`; };
  const max = R.obiezioni.length ? R.obiezioni[0].n : 1;
  const corpo = `<div class="fb-conti"><div><b>${R.chiusi}</b><small>appuntamenti chiusi</small></div><div><b>${R.scritti.length}</b><small>con feedback</small></div><div class="${R.daScrivere.length ? 'rosso' : ''}"><b>${R.daScrivere.length}</b><small>da scrivere</small></div></div>
    ${R.obiezioni.length ? `<section class="a5-gr" style="--gc:var(--gr-azione)"><div class="a5-gr-testa"><b class="fb-tit">Obiezioni sentite</b></div><div class="a5-gr-dentro">${R.obiezioni.slice(0, 5).map(o => `<div class="fb-ob"><span>${esc(o.testo)}</span><i style="width:${Math.round(o.n / max * 100)}%"></i><b>${o.n}</b></div>`).join('')}</div></section>` : ''}
    ${R.daScrivere.length ? `<section class="a5-gr" style="--gc:var(--pericolo)"><div class="a5-gr-testa"><b class="fb-tit">Da scrivere · ${R.daScrivere.length}</b></div><div class="a5-gr-dentro"><div class="ag-impegni">${R.daScrivere.map(riga).join('')}</div></div></section>` : ''}
    ${R.scritti.length ? `<div class="c5-gruppo">Scritti · ${R.scritti.length}</div>${R.scritti.map(carta).join('')}` : ''}
    ${R.chiusi ? '' : '<div class="vuoto">Negli ultimi 30 giorni non ci sono appuntamenti chiusi.</div>'}`;
  scriviAgenda(`${testa}<div class="wd-vista wd-feedback">${corpo}</div>`);
  collegaAgenda([]);
  app.querySelectorAll('[data-fb]').forEach(b => { b.onclick = async () => {
    const a = incontri.find(x => x.id === b.dataset.fb);
    if (!a) return;
    const t = await foglioFeedback(a);
    if (t !== null) disegnaFeedback();
  }; });
}

// ── Nota Pagine 220 (Ignazio 29/11/2026, modello Woday): i TAG ──
// Un tag è una #parola nel testo di un compito o nelle note di un appuntamento (MB21Agenda.tagDi): nessun campo nuovo. Nelle righe dei compiti e
// nelle note si vede come una pastiglia; il tocco su una pastiglia (fuori dai fogli) apre la sezione Tag su quel tag. La sezione legge, quando si apre,
// i compiti e gli appuntamenti con un # nel testo (una lettura piccola, solo della persona guardata) e li tiene finché non si scrive qualcosa.
const TG = { righe: null, chiave: null };
const testoConTag = t => esc(t).replace(MB21Agenda.RE_TAG, (m, prima, tag) => `${prima}<span class="tag" data-tag="${esc(tag.toLowerCase())}">#${tag}</span>`);
// nota Pagine 226: sotto un campo che si scrive (le note della scheda) i tag che contiene, come pastiglie da toccare; '' se non ce ne sono
const tagFilaHtml = t => { const g = MB21Agenda.tagDi(t); return g.length ? `<div class="tag-fila">${g.map(x => `<span class="tag" data-tag="${esc(x)}">#${esc(x)}</span>`).join(' ')}</div>` : ''; };
async function leggiTag() {
  const chiave = `${visto().id}|${MB21Coda.oggiRoma()}|${typeof SCRITTURE !== 'undefined' ? SCRITTURE.ultima : 0}`;
  if (TG.righe && TG.chiave === chiave) return TG.righe;
  // nota Pagine 226: una lettura sola, tag_di (migrazione 20261202111100), con tutti i testi liberi che hanno un «#»; se la funzione non c'è ancora,
  // le due letture di prima (compiti e note degli appuntamenti)
  const t = await dbq('tag ovunque', supa.rpc('tag_di', { p_utente: visto().id }));
  let r;
  if (!t.error && t.data && Array.isArray(t.data.cose)) r = { ...t.data, cose: t.data.cose.map(MB21Agenda.senzaPeriodo) };
  else {
    const [cose, azioni] = await Promise.all([
      dbq('tag nei compiti', supa.from('cose_da_fare').select('*, contatti(nome, categoria)').eq('user_id', visto().id).is('core', null).is('modello_id', null).is('progetto_id', null)
        .ilike('testo', '%#%').order('creato_il', { ascending: false }).limit(300)),
      dbq('tag negli appuntamenti', supa.from('azioni').select('id, user_id, tipo_azione, modalita, esito, inizio, fine, completata, note, punti, riflessione, contatto_id, categoria, data_scelta, contatti(nome, categoria)')
        .eq('user_id', visto().id).ilike('note', '%#%').order('inizio', { ascending: false }).limit(200)),
    ]);
    if (cose.error || azioni.error) return null;
    r = { cose: (cose.data || []).map(MB21Agenda.senzaPeriodo), azioni: azioni.data || [] };
  }
  TG.chiave = chiave;
  return (TG.righe = r);
}
function vaiTag(tag) {
  AG.tag = tag;
  vaiSezione('tag');
}
// Nota Pagine 226: la sezione raccoglie i tag di tutti i testi liberi (MB21Agenda.vociTag), a gruppi che dicono dove stanno; un'abitudine una volta sola, con la serie.
async function disegnaTag() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), opz = { mioId: visto().id, admin: eAdmin() };
  const testa = `${testaScala(false)}${titoloSezione('Tag', 'Scrivi una #parola in un compito, nelle note, nei punti, nel feedback…')}${partnerSelectAgenda()}`;
  if (vediTutti()) { scriviAgenda(`${testa}<div class="vuoto">I tag sono di una persona: nel «Tu ▾» in alto scegli te o un partner.</div>`); return collegaAgenda([]); }
  if (!TG.righe) { scriviAgenda(`${testa}<div class="vuoto">Cerco i tag…</div>`); collegaAgenda([]); }
  const r = await leggiTag();
  if (AG.vista !== 'tag') return;
  if (!r) { scriviAgenda(`${testa}<div class="avviso">Non riesco a leggere i tag. Controlla la connessione e riprova.</div>`); return collegaAgenda([]); }
  const voci = A.vociTag(r, oggi), tutti = A.riepilogoVoci(voci);
  if (!tutti.some(x => x.tag === AG.tag)) AG.tag = tutti.length ? tutti[0].tag : null;
  const quandoCosa = c => !c.giorno ? 'senza giorno' : c.scala === 'mese' ? A.titoloMese(c.giorno) : c.scala === 'settimana' ? `settimana ${A.numeroSettimana(c.giorno)}` : titoloGiorno(c.giorno, oggi);
  const quandoAz = a => { const p = A.partiRoma(a.tipo_azione === 'Contatto' && a.data_scelta ? a.data_scelta : a.inizio); return `${titoloGiorno(p.giorno, oggi)} · ${p.ora}`; };
  const dove = v => { const d = A.doveTag(v, AG.tag); return d ? `<small class="tg-dove">${esc(d)}</small>` : ''; };
  const persona = x => (x.contatti && x.contatti.nome) || x.nome || '—';
  const riga = v => {
    const x = v.riga;
    if (v.gruppo === 'compiti') return rigaCosaHtml(x, 'data-tg-cosa', quandoCosa(x));
    if (v.gruppo === 'abitudini') return rigaCosaHtml(x.aperta, 'data-tg-cosa', `🔥 ${x.serie} di fila`);
    if (v.gruppo === 'appuntamenti') return `<button class="ag-imp${x.completata ? ' fatta' : ''}" data-tg-ev="${esc(x.id)}"><i class="${classeCat((x.contatti && x.contatti.categoria) || x.categoria)}"></i><span>${esc(A.riga(x, opz).titolo)}${dove(v)}</span><b>${esc(quandoAz(x))}</b></button>`;
    if (v.gruppo === 'spazi') { const o = MB21Spazi.orario(x); return `<button class="ag-imp" data-tg-sp="${esc(x.id)}"><i class="cat-nessuna"></i><span>${testoConTag(MB21Spazi.titolo(x))}${dove(v)}</span><b>${esc(`${titoloGiorno(o.giorno, oggi)} · ${o.ora}`)}</b></button>`; }
    if (v.gruppo === 'persone') return `<button class="ag-imp" data-tg-persona="${esc(x.contatto_id || '')}"><i class="${classeCat(x.contatti && x.contatti.categoria)}"></i><span>${esc(persona(x))}${dove(v)}<small class="tg-testo">${testoConTag(v.parti[0][1])}</small></span><b>›</b></button>`;
    if (v.gruppo === 'libri') return `<div class="ag-imp tg-solo"><i class="cat-nessuna"></i><span>${esc(x.libro || 'Libro')}<small class="tg-testo">${testoConTag(x.note_libro)}</small></span><b>${esc(titoloGiorno(x.data, oggi))}</b></div>`;
    return `<div class="ag-imp tg-solo"><i class="cat-nessuna"></i><span>${testoConTag(x.testo)}<small class="tg-dove">${esc(x.modello ? 'Modello «' + x.modello + '»' : 'Modelli personali')}</small></span></div>`;
  };
  let corpo;
  if (!tutti.length) corpo = `<div class="vuoto">Ancora nessun tag. Scrivi per esempio «Chiamare Luca #squadra» in un compito, nelle note o nei punti da trattare: qui ritrovi insieme tutto quello che ha #squadra.</div>`;
  else {
    const scelte = voci.filter(v => v.tag.includes(AG.tag));
    const gruppo = ([k, titolo]) => {
      let g = scelte.filter(v => v.gruppo === k);
      if (!g.length) return '';
      if (k === 'compiti') g = g.sort((x, y) => (!x.riga.fatto_il) !== (!y.riga.fatto_il) ? (x.riga.fatto_il ? 1 : -1)   // da fare: i più vicini prima · fatti: gli ultimi prima
        : x.riga.fatto_il ? String(y.riga.giorno || '').localeCompare(String(x.riga.giorno || '')) : String(x.riga.giorno || '9').localeCompare(String(y.riga.giorno || '9')));
      const conto = k === 'compiti' ? `${g.filter(v => !v.riga.fatto_il).length} da fare` : String(g.length);
      const dentro = k === 'compiti' || k === 'abitudini' ? `<div class="ag-foglio">${g.map(riga).join('')}</div>` : `<div class="ag-impegni">${g.map(riga).join('')}</div>`;
      return `<section class="a5-gr" style="--gc:${k === 'compiti' || k === 'abitudini' ? 'var(--z-agenda)' : 'var(--gr-azione)'}"><div class="a5-gr-testa"><b class="fb-tit">${esc(titolo)} · ${esc(conto)}</b></div><div class="a5-gr-dentro">${dentro}</div></section>`;
    };
    corpo = `<div class="tg-fila">${tutti.map(x => `<button class="tg-pill${x.tag === AG.tag ? ' scelta' : ''}" data-tg="${esc(x.tag)}">#${esc(x.tag)}<b>${x.n}</b></button>`).join('')}</div>
      ${A.GRUPPI_TAG.map(gruppo).join('')}`;
  }
  scriviAgenda(`${testa}<div class="wd-vista wd-tag">${corpo}</div>`);
  collegaAgenda([]);
  app.querySelectorAll('[data-tg]').forEach(b => { b.onclick = () => { AG.tag = b.dataset.tg; disegnaTag(); }; });
  const cosa = el => (r.cose || []).find(x => x.id === el.parentElement.dataset.tgCosa);
  const guardo = typeof soloGuardo === 'function' && soloGuardo();
  const ridisegna = () => { TG.chiave = null; disegnaAgenda(); };   // dopo una scrittura da qui si rilegge
  app.querySelectorAll('.wd-tag .cosa[data-tg-cosa] .spunta').forEach(b => { const c = cosa(b); if (c && !guardo) b.onclick = () => spuntaCosa(c, { giorno: c.giorno && c.giorno > oggi ? c.giorno : oggi, ridisegna }); });
  app.querySelectorAll('.wd-tag .cosa[data-tg-cosa] .testo').forEach(b => { const c = cosa(b); if (c) b.onclick = () => foglioCosa(c, oggi, { ridisegna }); });
  app.querySelectorAll('[data-tg-ev]').forEach(b => { b.onclick = async () => {   // come dal Cerca: il Giorno dell'appuntamento, con il suo foglio
    const a = (r.azioni || []).find(x => x.id === b.dataset.tgEv);
    if (!a) return;
    const g = A.partiRoma(a.tipo_azione === 'Contatto' && a.data_scelta ? a.data_scelta : a.inizio).giorno;
    AG.vista = 'giorno'; AG.aperta = a.id; AG.portato = null;
    await apriAgenda(g);
    const e = AG.azioni.find(x => x.id === a.id);
    if (e) foglioEvento(A.eventiDelGiorno([e], g)[0] || e);
  }; });
  app.querySelectorAll('[data-tg-sp]').forEach(b => { b.onclick = async () => {   // nota 226: lo spazio, nel suo Giorno, con il suo foglio
    const x = (r.spazi || []).find(y => y.id === b.dataset.tgSp);
    if (!x) return;
    AG.vista = 'giorno'; AG.aperta = null; AG.portato = null;
    await apriAgenda(MB21Spazi.orario(x).giorno);
    if ((AG.spazi || []).some(y => y.id === x.id)) foglioSpazio(x.id);
  }; });
  app.querySelectorAll('[data-tg-persona]').forEach(b => { b.onclick = () => { if (b.dataset.tgPersona) apriContattoDa(b.dataset.tgPersona, 'agenda'); }; });   // nota 226: la scheda
}
// Il tocco su un tag in una riga (non dentro un foglio): la sezione Tag su quel tag. Prima degli altri ascolti, così non apre anche il compito.
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', ev => {
  const t = ev.target && ev.target.closest && ev.target.closest('.tag[data-tag]');
  if (!t || t.closest('.velo') || typeof ST === 'undefined') return;
  ev.preventDefault(); ev.stopPropagation();
  // nota 226: anche fuori da MB Plan (scheda contatto, Sharing, I miei libri): si passa alla sezione Tag
  if (ST.tab !== 'agenda') { AG.tag = t.dataset.tag; AG.vista = 'tag'; AG.aperta = null; AG.portato = null; ST.tab = 'agenda'; if (typeof LS !== 'undefined') LS.ritorno = null; return mostraTab(); }
  vaiTag(t.dataset.tag);
}, true);

// ── Nota Pagine 220: le ABITUDINI (Ignazio 29/11/2026: «Sì, aggiungi "Ogni giorno"») ──
// Un'abitudine è un compito che si ripete (Ogni giorno · Ogni settimana · Ogni mese, «↻ Si ripete» nel foglio del compito): spuntato, ricompare da solo.
// La sezione le mostra tutte, con la spunta di oggi, la serie 🔥 (giorni, settimane o mesi di fila: MB21Agenda.abitudini) e gli ultimi 7 pallini.
// «+ Un'abitudine» scrive un compito di oggi che si ripete ogni giorno. Una lettura piccola quando si apre: i compiti che si ripetono degli ultimi 120 giorni.
const AB = { righe: null, chiave: null };
async function leggiAbitudini() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), chiave = `${visto().id}|${oggi}|${typeof SCRITTURE !== 'undefined' ? SCRITTURE.ultima : 0}`;
  if (AB.righe && AB.chiave === chiave) return AB.righe;
  const { data, error } = await dbq('abitudini', supa.from('cose_da_fare').select('*, contatti(nome, categoria)').eq('user_id', visto().id).not('ripeti', 'is', null)
    .is('core', null).is('modello_id', null).is('progetto_id', null).gte('giorno', A.spostaGiorno(oggi, -120)).order('giorno', { ascending: false }).limit(600));
  if (error) return null;
  AB.chiave = chiave;
  return (AB.righe = data || []);
}
const PERIODO_AB = { giorno: ['giorno', 'giorni'], settimana: ['settimana', 'settimane'], mese: ['mese', 'mesi'] };
// Gli ultimi 7 giorni (settimane, mesi), il più vecchio a sinistra: pieno se fatta
function pallinAbitudine(a, oggi) {
  const A = MB21Agenda, r = a.ripeti, fatti = new Set(a.fatte.map(g => (r === 'giorno' ? g : A.inizioScala(r, g))));
  const passo = (p, n) => (r === 'settimana' ? A.spostaGiorno(p, -7 * n) : r === 'mese' ? A.meseAccanto(p, -n) : A.spostaGiorno(p, -n));
  const ora = r === 'giorno' ? oggi : A.inizioScala(r, oggi);
  const nome = p => (r === 'giorno' ? A.GIORNI_SETTIMANA[A.giornoSettimana(p) - 1].charAt(0) : r === 'mese' ? A.titoloMese(p).charAt(0) : String(A.numeroSettimana(p)));
  return `<span class="ab-pallini" aria-hidden="true">${[6, 5, 4, 3, 2, 1, 0].map(n => { const p = passo(ora, n);
    return `<i class="${fatti.has(p) ? 'si' : ''}${n === 0 ? ' ora' : ''}"><b>${esc(nome(p))}</b></i>`; }).join('')}</span>`;
}
async function disegnaAbitudini() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma();
  const testa = `${testaScala(false)}${titoloSezione('Abitudini', 'Un compito che si ripete: spuntalo e torna da solo')}${partnerSelectAgenda()}`;
  if (vediTutti()) { scriviAgenda(`${testa}<div class="vuoto">Le abitudini sono di una persona: nel «Tu ▾» in alto scegli te o un partner.</div>`); return collegaAgenda([]); }
  if (!AB.righe) { scriviAgenda(`${testa}<div class="vuoto">Leggo le abitudini…</div>`); collegaAgenda([]); }
  const righe = await leggiAbitudini();
  if (AG.vista !== 'abitudini') return;
  if (!righe) { scriviAgenda(`${testa}<div class="avviso">Non riesco a leggere le abitudini. Controlla la connessione e riprova.</div>`); return collegaAgenda([]); }
  const tutte = A.abitudini(righe, oggi), guardo = typeof soloGuardo === 'function' && soloGuardo();
  const fatteOra = tutte.filter(a => a.fattaOra).length;
  const riga = a => {
    const per = PERIODO_AB[a.ripeti] || PERIODO_AB.giorno, nomeRip = ((A.RIPETIZIONI.find(x => x[0] === a.ripeti) || [])[1] || '').toLowerCase();
    const serie = a.serie ? `🔥 ${a.serie} ${a.serie === 1 ? per[0] : per[1]} di fila` : 'Si comincia';
    return `<div class="cosa ab-riga${a.fattaOra ? ' fatta' : ''}" data-ab="${esc(a.aperta.id)}">
      <button class="spunta" aria-label="${a.fattaOra ? 'Fatta' : 'Fatta oggi'}"${a.fattaOra || guardo ? ' disabled' : ''}>${a.fattaOra ? ic('fatto') : ''}</button>
      <button class="testo"><span>${testoConTag(a.testo)}</span><small><em class="ab-serie${a.serie ? ' accesa' : ''}">${esc(serie)}</em> · ↻ ${esc(nomeRip)}</small></button>
      ${pallinAbitudine(a, oggi)}</div>`;
  };
  const nuova = guardo ? '' : `<form class="ag-cosa-nuova ab-nuova" data-scala="giorno"><div class="ag-cosa-riga"><input type="text" placeholder="Un'abitudine di ogni giorno… (per esempio: Leggere 15 minuti)" autocomplete="off">${tipoPastigliaHtml(AG.legame)}<button type="submit" aria-label="Aggiungi">${ic('piu')}</button></div></form>`;
  const corpo = tutte.length
    ? `<div class="fb-conti"><div><b>${tutte.length}</b><small>${tutte.length === 1 ? 'abitudine' : 'abitudini'}</small></div><div><b>${fatteOra}</b><small>fatte</small></div><div><b>${Math.max(0, ...tutte.map(a => a.serie))}</b><small>🔥 la serie più lunga</small></div></div>
      <section class="a5-gr" style="--gc:var(--z-agenda)"><div class="a5-gr-dentro"><div class="ag-foglio">${tutte.map(riga).join('')}${nuova}</div></div></section>`
    : `<div class="vuoto">Ancora nessuna abitudine. Scrivine una qui sotto: torna ogni giorno, e qui vedi la serie 🔥 dei giorni di fila. Anche un compito che hai già diventa un'abitudine: nel suo foglio, «↻ Si ripete».</div>
      <section class="a5-gr" style="--gc:var(--z-agenda)"><div class="a5-gr-dentro"><div class="ag-foglio">${nuova}</div></div></section>`;
  scriviAgenda(`${testa}<div class="wd-vista wd-abitudini">${corpo}</div>`);
  collegaAgenda([]);
  collegaLegamiNuova(app);
  const di = el => tutte.find(a => a.aperta.id === el.closest('[data-ab]').dataset.ab);
  const ridisegna = () => { AB.chiave = null; disegnaAgenda(); };   // dopo una scrittura da qui si rilegge (senza «Leggo…»: le righe di prima restano a vista)
  app.querySelectorAll('.ab-riga .spunta:not([disabled])').forEach(b => { const a = di(b); if (a) b.onclick = () => spuntaCosa(a.aperta, { giorno: oggi, ridisegna }); });
  app.querySelectorAll('.ab-riga .testo').forEach(b => { const a = di(b); if (a) b.onclick = () => foglioCosa(a.aperta, oggi, { ridisegna }); });
  const form = app.querySelector('.ab-nuova');
  if (form) form.onsubmit = async ev => {
    ev.preventDefault();
    if (!await aggiungiCosa(form, { ripeti: 'giorno' })) return;
    AB.chiave = null;
    await disegnaAbitudini();
    const c2 = app.querySelector('.ab-nuova input'); if (c2) c2.focus();
  };
}
// Il trascinamento delle viste nuove: dito fermo 450 ms (iPhone, iPad), sul Mac premi e trascina. Si lascia su un giorno (Prossimi) o su una colonna (Compiti).
const WD = { t: null };
function wdPresa(ev) {
  if (typeof ST === 'undefined' || ST.tab !== 'agenda' || !vistaSezione() || document.querySelector('.velo') || vediTutti() || (typeof soloGuardo === 'function' && soloGuardo())) return null;
  const el = ev.target.closest && ev.target.closest('.wd-vista .cosa[data-wd-cosa], .wd-vista .ag-imp[data-wd-sposta]');
  if (!el || ev.target.closest('.spunta')) return null;
  return el;
}
function wdPosto(x, y) {
  const el = document.elementFromPoint(x, y), p = el && el.closest && el.closest('[data-wd-posto]');
  return p ? { el: p, chi: p.dataset.wdPosto } : null;
}
function wdInizia() {
  const t = WD.t, f = t.el.cloneNode(true);
  f.classList.add('pn-fantasma', 'wd-fantasma'); f.classList.remove('presa'); f.removeAttribute('data-wd-cosa'); f.removeAttribute('data-evento');
  f.style.width = Math.min(260, t.el.offsetWidth) + 'px';
  document.body.appendChild(f);
  t.el.classList.add('presa'); document.body.classList.add('sto-trascinando');
  Object.assign(t, { avviato: true, fantasma: f });
  try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
  wdMuovi(t.x, t.y);
}
function wdMuovi(x, y) {
  const t = WD.t; t.x = x; t.y = y;
  if (!t.avviato) return;
  if (y < 90) window.scrollBy(0, -14); else if (y > window.innerHeight - 110) window.scrollBy(0, 14);   // vicino al bordo la pagina scorre (iPhone: le colonne sono una sotto l'altra)
  t.fantasma.style.left = (x - 30) + 'px'; t.fantasma.style.top = (y - 20) + 'px';
  if (t.acceso) t.acceso.classList.remove('pn-bersaglio');
  t.posto = wdPosto(x, y);
  t.acceso = t.posto ? t.posto.el : null;
  if (t.acceso) t.acceso.classList.add('pn-bersaglio');
}
async function wdLascia() {
  const t = WD.t; WD.t = null;
  if (!t) return;
  clearTimeout(t.timer);
  if (!t.avviato) return;
  TR.dopoClic = Date.now();   // il clic che segue il rilascio non apre il foglio
  t.fantasma.remove(); t.el.classList.remove('presa'); if (t.acceso) t.acceso.classList.remove('pn-bersaglio');
  document.body.classList.remove('sto-trascinando');
  if (!t.posto) return;
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), [tipo, dove] = t.posto.chi.split(':');
  if (t.el.dataset.wdCosa) {
    const c = AG.cose.find(x => x.id === t.el.dataset.wdCosa);
    if (!c) return;
    if (dove === 'fatti') return c.fatto_il ? null : spuntaCosa(c, { giorno: c.giorno > oggi ? c.giorno : oggi });
    const col = A.colonneCompiti(AG.cose, oggi);
    const dopo = tipo === 'g' ? { giorno: dove, scala: 'giorno', fatto_il: null }
      : dove === 'oggi' ? { giorno: oggi, scala: 'giorno', fatto_il: null }
      : dove === 'settimana' ? { giorno: col.lun, scala: 'settimana', ora: null, fatto_il: null }
      : { giorno: col.mese0, scala: 'mese', ora: null, fatto_il: null };
    if (tipo === 'g' && dove < oggi) return mostraToast('Questo giorno è già passato');
    const prima = { giorno: c.giorno, scala: c.scala || 'giorno', ora: c.ora || null, fatto_il: c.fatto_il || null };
    if (Object.keys(dopo).every(k => (dopo[k] || null) === (prima[k] || null))) return;   // lasciato dov'era
    const scrivi = v => dbq('sposta compito', supa.from('cose_da_fare').update(v).eq('id', c.id));
    if ((await scrivi(dopo)).error) return mostraToast('Non spostato: controlla la connessione e riprova.');
    Object.assign(c, dopo);
    const dove2 = tipo === 'g' ? giornoBreve(dove).toLowerCase() : { oggi: 'oggi', settimana: 'questa settimana', mese: 'questo mese' }[dove];
    azioneDaRifare(`«${c.testo}»: ${dove2}`, async () => {
      if ((await scrivi(prima)).error) { mostraToast('Annullamento non riuscito: controlla la connessione e riprova.'); return false; }
      Object.assign(c, prima); disegnaAgenda();
    }, async () => { if ((await scrivi(dopo)).error) return false; Object.assign(c, dopo); }, disegnaAgenda);
    return disegnaAgenda();
  }
  // un impegno (Prossimi): stesso orario, un altro giorno; lo spostamento di sempre (eseguiSposta, con «Annulla»)
  if (tipo !== 'g') return;
  const e = eventoDaBlocco(t.el.dataset.evento, t.el.dataset.wdGiorno);
  if (!e) return;
  const p = A.partiRoma(e.tipo_azione === 'Contatto' && e.data_scelta ? e.data_scelta : e.inizio);
  if (p.giorno === dove) return;
  if (A.controllaGiorno(dove)) return mostraToast(A.controllaGiorno(dove));
  return eseguiSposta(e, dove, p.ora, durataDi(e), async () => { await apriAgenda(oggi); });
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('touchstart', ev => {
    const el = wdPresa(ev); if (!el || ev.touches.length > 1) return;
    const t = ev.touches[0];
    WD.t = { el, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, avviato: false, timer: setTimeout(() => { if (WD.t && WD.t.el === el) wdInizia(); }, 450) };
  }, { passive: true });
  document.addEventListener('touchmove', ev => {
    const p = WD.t; if (!p) return;
    const t = ev.touches[0];
    if (!p.avviato) { if (Math.abs(t.clientX - p.x0) > 8 || Math.abs(t.clientY - p.y0) > 8) { clearTimeout(p.timer); WD.t = null; } return; }   // scorre la pagina
    ev.preventDefault();
    wdMuovi(t.clientX, t.clientY);
  }, { passive: false });
  document.addEventListener('touchend', () => { if (WD.t) wdLascia(); });
  document.addEventListener('touchcancel', () => { if (WD.t) { WD.t.posto = null; wdLascia(); } });
  document.addEventListener('mousedown', ev => {
    if (ev.button !== 0 || (ev.sourceCapabilities && ev.sourceCapabilities.firesTouchEvents)) return;
    const el = wdPresa(ev); if (!el) return;
    WD.t = { el, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, avviato: false, mouse: true };
  });
  document.addEventListener('mousemove', ev => {
    const p = WD.t; if (!p || !p.mouse) return;
    if (!ev.buttons) { WD.t = null; return; }
    if (!p.avviato) { if (Math.abs(ev.clientX - p.x0) + Math.abs(ev.clientY - p.y0) < 6) return; p.x = ev.clientX; p.y = ev.clientY; wdInizia(); }
    ev.preventDefault();
    wdMuovi(ev.clientX, ev.clientY);
  });
  document.addEventListener('mouseup', () => { if (WD.t && WD.t.mouse) wdLascia(); });
}
// ── Modello Woday, fase 3 (Ignazio 28/11/2026, «ok, proviamo così»): «Pianifica la settimana», un metodo solo per programmare e pianificare ──
// Due passi: «1 · Spazi» è «Programmare la settimana» di sempre (preparaSettimana: PM, Consulenze, serate, Telefonate); «2 · Persone» è nuovo: chi ha il
// rientro scaduto da poco o nei prossimi giorni (MB21Agenda.daPianificare, la stessa regola del riquadro in Oggi), le cose da fare senza ora dei giorni
// guardati e gli spazi ancora vuoti. Dove sta: in colonna accanto alla griglia (Giorni e Settimana a orario) sull'iPad in orizzontale e sul Mac (≥ 1000 px)
// e sull'iPad in verticale con 2 giorni; altrove (iPhone, iPad verticale con più giorni) un tasto «Pianifica · N» apre lo stesso elenco in un foglio.
// In colonna una persona o una cosa si trascina sulla griglia (dito fermo 450 ms; Mac: premi e trascina); dappertutto un tocco su un nome chiede «Dove lo
// metti?». Una persona lasciata su uno spazio da riempire fa «Metti un nome» (o «Aggiungi persone» sulle Telefonate); su un'ora libera apre il modulo
// dell'appuntamento con il nome, il giorno e l'ora già messi: si sceglie lì se è una telefonata, un PM… e si salva con le regole di sempre. Una cosa da
// fare lasciata su un'ora prende quel giorno e quell'ora («Annulla» la rimette senza ora). «Chi sento oggi?» non cambia: lì si fa, qui si decide quando.
const PN = { chiave: null, letta: 0, dati: null, attesa: null, tocco: null, dopo: 0 };
const PN_FRESCA_MS = 15 * 60000;
const pnScritta = () => (typeof SCRITTURE !== 'undefined' ? SCRITTURE.ultima : 0);   // l'ultima scrittura (index.html): dopo, si rilegge
function pianificaInColonna(n) {
  if (typeof window === 'undefined' || !window.matchMedia || vediTutti()) return false;
  return window.matchMedia('(min-width: 1000px)').matches || (n <= 2 && window.matchMedia('(min-width: 700px)').matches);
}
// le persone da pianificare: due letture piccole (la coda da oggi − 14 a oggi + 6, chi ha già un orario), tenute 15 minuti finché non c'è una scrittura
async function leggiDaPianificare() {
  if (vediTutti()) return null;
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), chiave = `${visto().id}|${oggi}`;
  if (PN.dati && PN.chiave === chiave && PN.letta > pnScritta() && Date.now() - PN.letta < PN_FRESCA_MS) return PN.dati;
  if (PN.attesa && PN.attesa.chiave === chiave) return PN.attesa.p;
  const p = (async () => {
    const r = await dbq('da pianificare', supa.from('contatti_coda').select('id, nome, categoria, rientro_il, ultima_fase, contattato, riordino_programmato').eq('user_id', visto().id)
      .eq('contattato', true).gte('rientro_il', A.spostaGiorno(oggi, -A.PIANIFICA_INDIETRO)).lte('rientro_il', A.spostaGiorno(oggi, A.PIANIFICA_AVANTI)).order('rientro_il').limit(300));
    if (!r || r.error) return null;
    const ids = r.data.map(x => x.id), da = A.isoDaRoma(oggi, '00:00');
    let occupati = [];
    if (ids.length) {
      const o = await dbq('già in agenda', supa.from('azioni').select('contatto_id').in('contatto_id', ids).eq('completata', false).or(`inizio.gte."${da}",data_scelta.gte."${da}"`).limit(1000));
      if (o && !o.error) occupati = o.data.map(x => x.contatto_id);
    }
    PN.dati = { ...A.daPianificare(r.data, oggi, occupati), oggi }; PN.chiave = chiave; PN.letta = Date.now();
    return PN.dati;
  })();
  PN.attesa = { chiave, p };
  try { return await p; } finally { if (PN.attesa && PN.attesa.p === p) PN.attesa = null; }
}
const pnCoseSenzaOra = giorni => { const oggi = MB21Coda.oggiRoma();
  return giorni.filter(g => g >= oggi).flatMap(g => MB21Agenda.coseDelGiorno(AG.cose, g, oggi).filter(c => !c.ora && !c.fatto_il && c.id).map(c => ({ ...c, perGiorno: g }))); };
const pnSpaziVuoti = () => { const S = MB21Spazi, adesso = new Date().toISOString();
  return (AG.spazi || []).filter(x => (S.daRiempire(x.tipo) || S.PERSONE_DOPO[x.tipo]) && x.inizio >= adesso && AG.settimana.includes(S.orario(x).giorno))
    .sort((x, y) => (x.inizio < y.inizio ? -1 : 1)); };
// «3 · Da fare» (Ignazio 28/11/2026: «la voce Da Fare che esiste già in MB … in Pianifica la settimana con 3»): il «Da fare» della settimana di sempre
// (MB21Agenda.coseDellaScala, lo stesso elenco sotto la Settimana) ancora da fare, più le cose dei giorni guardati senza ora
const pnCoseSettimana = () => { const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), lun = AG.settimana[0];
  return lun ? A.coseDellaScala(AG.cose, 'settimana', lun, A.inizioScala('settimana', oggi)).filter(c => !c.fatto_il && c.id) : []; };
const pnQuanti = (d, giorni) => (d ? d.totale : 0) + pnCoseSenzaOra(giorni).length + pnCoseSettimana().length;
function pianificaTastoHtml() { return vediTutti() ? '' : `<button class="pn-tasto" id="pn-apri">${ic('scala-settimana')}<span>Pianifica</span><b id="pn-quanti"></b></button>`; }
const pianificaLayout = (colonna, griglia) => (colonna ? `<div class="pn-lay"><aside class="pn-col" aria-label="Pianifica la settimana"><div class="pn-attesa">Leggo chi c'è da pianificare…</div></aside><div class="pn-griglia">${griglia}</div></div>` : griglia);
function pianificaHtml(d, giorni, inFoglio) {
  const A = MB21Agenda, S = MB21Spazi, oggi = MB21Coda.oggiRoma(), mese = g => A.titoloMese(g).slice(0, 3).toLowerCase();
  const quando = g => (g === oggi ? 'rientro oggi' : g < oggi ? `rientro ${Number(g.slice(8))} ${mese(g)}` : `rientro ${giornoBreve(g).toLowerCase()}`);
  const man = inFoglio ? '<em>›</em>' : '<em class="pn-man" aria-hidden="true">⋮⋮</em>';
  const persona = r => `<button type="button" class="pn-card" data-pn-persona="${esc(r.id)}"><i class="pn-av ${classeCat(r.categoria)}">${esc(iniziali(r.nome))}</i><span class="pn-t"><b>${esc(r.nome || '—')}</b><small>${esc(MB21Lista.nomeCategoria(r.categoria))} · ${esc(quando(r.rientro_il))}</small></span>${man}</button>`;
  const cosa = (c, sotto) => `<button type="button" class="pn-card pn-cosa" data-pn-cosa="${esc(c.id)}"><i class="pn-av pn-spunta" aria-hidden="true">✓</i><span class="pn-t"><b>${esc(c.testo)}</b><small>${esc(sotto)}</small></span>${man}</button>`;
  const MAX = 8, gruppo = (tit, n, righe, classe = '', resto = '') => (n ? `<div class="pn-grp ${classe}"><span>${esc(tit)}</span><span>${n}</span></div>${righe}${resto}` : '');
  const passo = PN.passo === 'fare' || PN.passo === 'spazi' ? PN.passo : 'persone';
  const cose = pnCoseSenzaOra(giorni), sett = pnCoseSettimana(), spazi = pnSpaziVuoti();
  let corpo;
  if (passo === 'spazi') {   // Ignazio 28/11/2026: «1 · Spazi» è un passo come gli altri: gli spazi di questi giorni e «Programma questi giorni»
    const tutti = (AG.spazi || []).filter(x => giorni.includes(S.orario(x).giorno)).sort((x, y) => (x.inizio < y.inizio ? -1 : 1));
    corpo = gruppo('Spazi di questi giorni', tutti.length, tutti.map(x => { const o = S.orario(x); return `<button type="button" class="pn-card pn-spazio" data-pn-spazio="${esc(x.id)}" style="--tinta:${coloreSpazio(x.tipo)}"><span class="pn-t"><b>${esc(S.cortoLargo(x.tipo))} · ${esc(giornoBreve(o.giorno).toLowerCase())} alle ${esc(o.ora)}</b><small>${S.daRiempire(x.tipo) ? 'da riempire' : S.PERSONE_DOPO[x.tipo] ? 'aggiungi persone' : esc(S.titolo(x))}</small></span><em>›</em></button>`; }).join(''))
      + (!tutti.length ? '<p class="pn-vuoto">Nessuno spazio in questi giorni.</p>' : '')
      + `<button type="button" class="pn-programma" data-pn-programma>${ic('scala-settimana')}<span>Programma ${giorni.length === 7 ? 'la settimana' : 'questi giorni'}</span></button>`;
  } else if (passo === 'fare') {
    corpo = gruppo('Compiti di questa settimana', sett.length, sett.map(c => cosa(c, (A.legameDi(c) || { nome: 'questa settimana' }).nome)).join(''))
      + gruppo('Nei giorni, senza ora', cose.length, cose.map(c => cosa(c, c.perGiorno === oggi ? 'oggi' : giornoBreve(c.perGiorno).toLowerCase())).join(''))
      + (!sett.length && !cose.length ? '<p class="pn-vuoto">Nessun compito da mettere in agenda. Scrivilo qui sotto: va nei «Compiti» della settimana.</p>' : '')
      + `<div class="pn-nuova">${nuovaCosaHtml('settimana', MB21Agenda.SEGNAPOSTO_COMPITO)}</div>`;
  } else {
    corpo = !d ? '<div class="pn-attesa">Non riesco a leggere chi c\'è da pianificare: riprova tra poco.</div>'
      : gruppo('Rientro scaduto', d.scaduti.length, d.scaduti.slice(0, MAX).map(persona).join(''), 'rosso', d.scaduti.length > MAX ? `<p class="pn-resto">E altri ${d.scaduti.length - MAX}: li ripropone anche «Chi sento oggi?»</p>` : '')
      + gruppo('Rientro nei prossimi giorni', d.prossimi.length, d.prossimi.map(persona).join(''))
      + gruppo('Spazi ancora vuoti', spazi.length, spazi.map(x => { const o = S.orario(x); return `<button type="button" class="pn-card pn-spazio" data-pn-spazio="${esc(x.id)}" style="--tinta:${coloreSpazio(x.tipo)}"><span class="pn-t"><b>${esc(S.cortoLargo(x.tipo))} · ${esc(giornoBreve(o.giorno).toLowerCase())} alle ${esc(o.ora)}</b><small>${S.daRiempire(x.tipo) ? 'da riempire' : 'aggiungi persone'}</small></span><em>›</em></button>`; }).join(''));
    if (d && !d.totale && !spazi.length) corpo += '<p class="pn-vuoto">Nessuna persona da mettere in agenda: la settimana è a posto.</p>';
  }
  const nFare = cose.length + sett.length, nPers = d ? d.totale : 0;
  const tab = (k, t, n) => `<button type="button" data-pn-passo="${k}"${passo === k ? ' class="scelto" aria-pressed="true"' : ' aria-pressed="false"'}>${t}${n ? ` <i>${n}</i>` : ''}</button>`;
  return `<div class="pn-testa"><h2>Pianifica la settimana</h2><p>${inFoglio ? 'Tocca e scegli dove metterlo' : 'Trascina sull\'agenda, o tocca'}</p></div>
    <div class="pn-passi" role="group" aria-label="Passi">${tab('spazi', '1 · Spazi', 0)}${tab('persone', '2 · Persone', nPers)}${tab('fare', '3 · Compiti', nFare)}</div>
    <div class="pn-elenco">${corpo}</div>`;
}
// disegna la colonna (o il numero sul tasto) quando arrivano i dati; i tocchi sono gli stessi in colonna e nel foglio
function montaPianifica(giorni, colonna) {
  if (vediTutti()) return;
  const disegnata = AG.giorno, vista = AG.vista;
  const metti = d => {
    if (AG.giorno !== disegnata || AG.vista !== vista) return;   // nel frattempo si è cambiato giorno o vista
    const col = app.querySelector('.pn-col'), n = app.querySelector('#pn-quanti');
    if (col) { col.innerHTML = pianificaHtml(d, giorni, false); collegaPianifica(col, giorni, () => {}, () => metti(PN.dati)); }
    if (n) n.textContent = d ? String(pnQuanti(d, giorni) || '') : '';
  };
  const apri = app.querySelector('#pn-apri');
  if (apri) apri.onclick = async () => foglioPianifica(giorni, await leggiDaPianificare());
  const fresca = PN.dati && PN.chiave === `${visto().id}|${MB21Coda.oggiRoma()}` && PN.letta > pnScritta() ? PN.dati : null;
  if (fresca) metti(fresca); else leggiDaPianificare().then(metti, () => metti(null));
  if (AG.apriPianifica) { AG.apriPianifica = false; if (!colonna && apri) apri.click(); }   // da Oggi, «N da pianificare»
}
function foglioPianifica(giorni, d) {
  const velo = document.createElement('div');
  velo.className = 'velo';
  const chiudi = () => velo.remove();
  const disegna = () => {
    velo.innerHTML = `<div class="foglio alto pn-foglio"><div class="testa-foglio"><span></span><button id="pn-x" aria-label="Chiudi">${ic('chiudi')}</button></div>${pianificaHtml(d, giorni, true)}</div>`;
    velo.querySelector('#pn-x').onclick = chiudi;
    collegaPianifica(velo, giorni, chiudi, disegna);
  };
  disegna();
  document.body.appendChild(velo);
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
}
const pnPersona = id => { const d = PN.dati; return d ? [...d.scaduti, ...d.prossimi].find(r => r.id === id) : null; };
const pnCosa = id => (AG.cose || []).find(c => c.id === id);
function collegaPianifica(radice, giorni, chiudi, ridisegna) {
  const oggi = MB21Coda.oggiRoma(), su = (sel, fn) => radice.querySelectorAll(sel).forEach(b => { b.onclick = ev => { if (Date.now() - PN.dopo < 500) return; fn(b, ev); }; });
  su('[data-pn-programma]', () => { chiudi(); preparaSettimana(giorni.length === 7 ? undefined : giorni); });
  su('[data-pn-passo]', b => { if (PN.passo !== b.dataset.pnPasso) { PN.passo = b.dataset.pnPasso; if (ridisegna) ridisegna(); } });
  // «3 · Da fare»: il campo di sempre del Da fare della settimana (stessa funzione di collegaCose); salvata, la cosa compare nell'elenco
  collegaLegamiNuova(radice);
  radice.querySelectorAll('.pn-nuova .ag-cosa-nuova').forEach(form => { form.onsubmit = async ev => {
    ev.preventDefault();
    if (await aggiungiCosa(form) && ridisegna) { ridisegna(); const c2 = radice.querySelector('.pn-nuova .ag-cosa-nuova input'); if (c2) c2.focus(); }
  }; });
  su('[data-pn-persona]', b => { const r = pnPersona(b.dataset.pnPersona); if (r) { chiudi(); dovePersona(r); } });
  su('[data-pn-cosa]', b => { const c = pnCosa(b.dataset.pnCosa); if (c) { chiudi(); foglioCosa(c, oggi); } });
  su('[data-pn-spazio]', b => { chiudi(); foglioSpazio(b.dataset.pnSpazio); });
}
// «Dove lo metti?»: gli spazi ancora vuoti della settimana, un giorno e un'ora a scelta, la scheda
async function dovePersona(r) {
  const S = MB21Spazi, spazi = pnSpaziVuoti(), contatto = { id: r.id, nome: r.nome, categoria: r.categoria };
  const k = await foglioStrade(`Dove metti ${r.nome || '—'}?`, `${MB21Lista.nomeCategoria(r.categoria)} · rientro ${Number(r.rientro_il.slice(8))}/${r.rientro_il.slice(5, 7)}`, [
    ...spazi.map(x => { const o = S.orario(x); return { k: 's:' + x.id, icona: 'scala-settimana', tinta: coloreSpazio(x.tipo), titolo: `${S.TIPI[x.tipo].nome} · ${giornoBreve(o.giorno)} alle ${o.ora}`, sotto: S.daRiempire(x.tipo) ? 'Lo spazio è da riempire: diventa il suo appuntamento' : 'Si aggiunge alla sessione di telefonate' }; }),
    { k: 'ora', icona: 'orario', tinta: 'var(--z-agenda)', titolo: 'Scegli giorno e ora', sotto: 'Telefonata, Piano Marketing, Appuntamento… con il nome già messo' },
    { k: 'scheda', icona: 'persona', tinta: 'var(--testo-soft)', titolo: 'Apri la scheda', sotto: 'Per vedere le ultime volte prima di decidere' }]);
  if (!k) return;
  if (k === 'scheda') return apriContattoDa(r.id, 'agenda');
  if (k === 'ora') return nuovoAppuntamento({ giorno: AG.giorno < MB21Coda.oggiRoma() ? MB21Coda.oggiRoma() : AG.giorno, contatto });
  const x = (AG.spazi || []).find(s => 's:' + s.id === k);
  if (x) mettiNelloSpazio(x, contatto);
}
// lo stesso di «Metti un nome» / «Aggiungi persone» del foglio dello spazio (foglioSpazio), con la persona già scelta
function mettiNelloSpazio(x, contatto) {
  const S = MB21Spazi, o = S.orario(x), dopo = S.PERSONE_DOPO[x.tipo];
  if (dopo) return nuovoAppuntamento({ giorno: o.giorno, ora: o.ora, tipo: dopo.tipo, modalita: dopo.modalita, durata: o.durata, spazio: x, contatto, titolo: S.nome(x.tipo), sottotitolo: `${dataLunga(o.giorno)} alle ${o.ora}: con chi la fai?` });
  return nuovoAppuntamento({ giorno: o.giorno, ora: o.ora, tipo: x.tipo, durata: o.durata, spazio: x, contatto, titolo: S.nome(x.tipo), sottotitolo: `${dataLunga(o.giorno)} alle ${o.ora}` });
}
// dove cade il dito: lo spazio sotto (solo per una persona) o il giorno e l'ora della griglia, al quarto d'ora
function pnBersaglio(x, y, persona, telefonata) {
  const el = document.elementFromPoint(x, y);
  // Ignazio 28/11/2026: una telefonata senza orario lasciata nella riga in cima a un altro giorno cambia solo giorno e resta senza orario
  const riga = telefonata && el && el.closest && el.closest('.ag-sett-so');
  if (riga) { const ore = riga.parentElement.querySelector('.ag-ore[data-giorni]'), cols = ore ? ore.dataset.giorni.split(',') : [], r = riga.getBoundingClientRect();
    const col = Math.max(0, Math.min(cols.length - 1, Math.floor((x - r.left) / r.width * cols.length)));
    return cols.length ? { giorno: cols[col], soloGiorno: true } : null; }
  const ore = el && el.closest && el.closest('.ag-ore[data-giorni]');
  if (!ore) return null;
  const A = MB21Agenda, sp = persona && el.closest('[data-spazio-id]'), x0 = sp && (AG.spazi || []).find(s => s.id === sp.dataset.spazioId);
  if (x0 && (MB21Spazi.daRiempire(x0.tipo) || MB21Spazi.PERSONE_DOPO[x0.tipo])) { const o = MB21Spazi.orario(x0); return { spazio: x0, el: sp, giorno: o.giorno, ora: o.ora }; }
  const cols = ore.dataset.giorni.split(','), r = ore.getBoundingClientRect(), col = Math.max(0, Math.min(cols.length - 1, Math.floor((x - r.left) / r.width * cols.length)));
  const min = A.alQuarto(Number(ore.dataset.da) + (y - r.top) / Number(ore.dataset.alt || ALT_ORA_SETT) * 60);
  return { giorno: cols[col], ora: A.daMinuti(Math.max(0, Math.min(1425, min))) };
}
function pnInizia(card, x, y) {
  const persona = !!card.dataset.pnPersona, telefonata = !!card.dataset.so;
  const f = card.cloneNode(true);
  f.classList.add('pn-fantasma'); f.removeAttribute('data-pn-persona'); f.removeAttribute('data-pn-cosa'); f.removeAttribute('data-so');
  f.insertAdjacentHTML('beforeend', '<small class="pn-dove"></small>');
  document.body.appendChild(f);
  card.classList.add('presa');
  document.body.classList.add('sto-trascinando');
  Object.assign(PN.tocco, { avviato: true, fantasma: f, persona, telefonata, larga: card.offsetWidth });
  f.style.width = Math.min(240, card.offsetWidth) + 'px';
  pnMuovi(x, y);
}
function pnMuovi(x, y) {
  const t = PN.tocco, f = t.fantasma;
  f.style.left = (x - 30) + 'px'; f.style.top = (y - 22) + 'px';
  if (t.acceso) t.acceso.classList.remove('pn-bersaglio');
  const b = t.bersaglio = pnBersaglio(x, y, t.persona, t.telefonata);
  t.acceso = b && b.el ? b.el : null;
  if (t.acceso) t.acceso.classList.add('pn-bersaglio');
  f.querySelector('.pn-dove').textContent = !b ? '' : b.soloGiorno ? `→ ${giornoBreve(b.giorno).toLowerCase()}, senza orario` : `→ ${b.spazio ? MB21Spazi.cortoLargo(b.spazio.tipo) + ' ' : ''}${giornoBreve(b.giorno).toLowerCase()} alle ${b.ora}`;
}
async function pnLascia() {
  const t = PN.tocco; PN.tocco = null;
  if (!t) return;
  clearTimeout(t.timer);
  if (!t.avviato) return;
  PN.dopo = Date.now();
  t.fantasma.remove(); t.card.classList.remove('presa'); if (t.acceso) t.acceso.classList.remove('pn-bersaglio');
  document.body.classList.remove('sto-trascinando');
  const b = t.bersaglio, A = MB21Agenda;
  if (!b) return;
  if (A.controllaGiorno(b.giorno)) return mostraToast(A.controllaGiorno(b.giorno));
  if (b.giorno < MB21Coda.oggiRoma()) return mostraToast('Questo giorno è già passato');
  if (t.persona) {
    const r = pnPersona(t.card.dataset.pnPersona);
    if (!r) return;
    const contatto = { id: r.id, nome: r.nome, categoria: r.categoria };
    return b.spazio ? mettiNelloSpazio(b.spazio, contatto) : nuovoAppuntamento({ giorno: b.giorno, ora: b.ora, contatto });
  }
  if (t.telefonata) return posaTelefonata(t.card.dataset.so, b);
  const c = pnCosa(t.card.dataset.pnCosa);
  if (!c) return;
  // una cosa del «Da fare» della settimana diventa una cosa di quel giorno (scala «giorno»), con l'ora; «Annulla» la rimette com'era
  const prima = { giorno: c.giorno, ora: c.ora || null, scala: c.scala || 'giorno' };
  const { error } = await dbq('cosa da fare', supa.from('cose_da_fare').update({ giorno: b.giorno, ora: b.ora, scala: 'giorno' }).eq('id', c.id));
  if (error) return mostraToast('Non salvato: riprova.');
  await apriAgenda(AG.giorno);
  mostraToast(`«${c.testo}»: ${giornoBreve(b.giorno).toLowerCase()} alle ${b.ora}`, async () => {
    await dbqAvvisa('annulla ora', supa.from('cose_da_fare').update(prima).eq('id', c.id), 'Non annullato: controlla la connessione e riprova.');
    await apriAgenda(AG.giorno);
  });
}
// Ignazio 28/11/2026 («deve essere tutto sempre trascinabile»): la telefonata senza orario in cima al giorno (Giorni, Settimana) si trascina con lo stesso
// gesto delle carte della colonna. Su un'ora: prende quel giorno e quell'ora ed entra nella griglia (non è più «senza orario», come «Metti un orario»);
// nella riga in cima a un altro giorno: cambia solo giorno e resta senza orario. Si salva sulla riga di `azioni`, con «Annulla».
async function posaTelefonata(id, b) {
  const A = MB21Agenda, a = (AG.senzaOra || []).find(x => x.id === id);
  if (!a) return;
  const ora = b.soloGiorno ? '00:00' : b.ora, inizio = A.isoDaRoma(b.giorno, ora);
  if (b.soloGiorno && A.partiRoma(a.inizio).giorno === b.giorno) return;   // lasciata dov'era
  const dura = (a.fine && Date.parse(a.fine) > Date.parse(a.inizio) ? Math.round((Date.parse(a.fine) - Date.parse(a.inizio)) / 60000) : 0) || A.durataPredefinita('Contatto');
  const nuovo = { inizio, fine: new Date(Date.parse(inizio) + dura * 60000).toISOString(), senza_ora: !!b.soloGiorno };
  const prima = { inizio: a.inizio, fine: a.fine, senza_ora: true };
  const { error } = await dbq('sposta telefonata', supa.from('azioni').update(nuovo).eq('id', a.id));
  if (error) return mostraToast('Non spostata: controlla la connessione e riprova.');
  const nome = (a.contatti && a.contatti.nome) || A.contattoDiModo(a.modalita).nome;   // nota 225
  await apriAgenda(AG.giorno);
  mostraToast(b.soloGiorno ? `${nome}: ${giornoBreve(b.giorno).toLowerCase()}, senza orario` : `${nome}: ${giornoBreve(b.giorno).toLowerCase()} alle ${ora}`, async () => {
    await dbqAvvisa('annulla telefonata', supa.from('azioni').update(prima).eq('id', a.id), 'Non annullato: controlla la connessione e riprova.');
    await apriAgenda(AG.giorno);
  });
}
// ── Modello Woday, fase 4 (Ignazio 28/11/2026): CREA TRASCINANDO. Sul vuoto della Timeline del Giorno (#ag-tocca) e delle colonne di Giorni e
// Settimana (.ag-colonna[data-vai]) si trascina da un'ora all'altra (Mac: premi e trascina; dito: fermo 450 ms poi trascina, se no la pagina scorre):
// un riquadro dice «15:00 – 16:30»; lasciando si apre il foglio del «+» (foglioAggiungi) con giorno, inizio e durata, e il modulo li ha già.
// Il tocco solo e i due tocchi fanno quello di prima. A scatti di 15 minuti, almeno 15; i giorni passati no.
const NU = { t: null };
const nuMinuti = (ore, y) => { const r = ore.getBoundingClientRect(); return Math.max(0, Math.min(1440, MB21Agenda.alQuarto(Number(ore.dataset.da) + (y - r.top) / Number(ore.dataset.alt || ALT_ORA) * 60))); };
function nuDa(ev) {
  if (typeof ST === 'undefined' || ST.tab !== 'agenda' || vediTutti() || !ev.target.closest) return null;
  const el = ev.target.closest('.ag-ore > .ag-colonna[data-vai], .ag-ore > #ag-tocca');
  return el ? { el, ore: el.parentElement } : null;
}
function nuInizia(t) {
  const cols = t.ore.dataset.giorni ? t.ore.dataset.giorni.split(',') : null;
  t.giorno = cols ? t.el.dataset.vai : AG.giorno;
  t.m0 = nuMinuti(t.ore, t.y0);
  const box = t.box = document.createElement('div');
  box.className = 'ag-nuovo';
  if (cols) { const i = cols.indexOf(t.giorno), n = cols.length; box.style.left = `calc(${i * 100 / n}% + 1px)`; box.style.width = `calc(${100 / n}% - 2px)`; }
  box.innerHTML = '<b></b>';
  t.ore.appendChild(box);
  t.avviato = true;
  document.body.classList.add('sto-trascinando');
  try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
  nuMuovi(t.y);
}
function nuMuovi(y) {
  const t = NU.t; if (!t || !t.box) return;
  const m1 = nuMinuti(t.ore, y);
  let da = Math.min(t.m0, m1), a = Math.max(t.m0, m1);
  if (a - da < 15) a = Math.min(1440, da + 15);
  if (a - da < 15) da = a - 15;
  t.da = da; t.a = a;
  const alt = Number(t.ore.dataset.alt || ALT_ORA), da0 = Number(t.ore.dataset.da);
  t.box.style.top = Math.round((da - da0) / 60 * alt) + 'px'; t.box.style.height = Math.max(8, Math.round((a - da) / 60 * alt) - 2) + 'px';
  t.box.querySelector('b').textContent = `${MB21Agenda.daMinuti(da)} – ${MB21Agenda.daMinuti(a)}`;
}
function nuLascia() {
  const t = NU.t; NU.t = null;
  if (!t) return;
  clearTimeout(t.timer);
  if (!t.avviato) return;
  TR.dopoClic = Date.now();   // il clic che segue non deve aprire anche il foglio del tocco
  if (t.box) t.box.remove();
  document.body.classList.remove('sto-trascinando');
  if (t.annulla || t.da == null) return;
  if (t.giorno < MB21Coda.oggiRoma()) return mostraToast('Questo giorno è già passato');
  foglioAggiungi({ giorno: t.giorno, ora: MB21Agenda.daMinuti(t.da), durata: t.a - t.da });
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('touchstart', ev => {
    const d = nuDa(ev); if (!d || ev.touches.length > 1) return;
    const p = ev.touches[0];
    NU.t = { ...d, x0: p.clientX, y0: p.clientY, y: p.clientY, avviato: false, timer: setTimeout(() => { if (NU.t && !NU.t.avviato) nuInizia(NU.t); }, 450) };
  }, { passive: true });
  document.addEventListener('touchmove', ev => {
    const t = NU.t; if (!t) return;
    const p = ev.touches[0]; t.y = p.clientY;
    if (!t.avviato) { if (Math.abs(p.clientX - t.x0) > 8 || Math.abs(p.clientY - t.y0) > 8) { clearTimeout(t.timer); NU.t = null; } return; }   // scorre la pagina
    ev.preventDefault();
    nuMuovi(p.clientY);
  }, { passive: false });
  document.addEventListener('touchend', () => { const t = NU.t; if (t && t.avviato && t.da == null) t.annulla = true; if (t) nuLascia(); });   // fermo e lasciato senza trascinare: niente
  document.addEventListener('touchcancel', () => { if (NU.t) { NU.t.annulla = true; nuLascia(); } });
  document.addEventListener('mousedown', ev => {
    if (ev.button !== 0 || (ev.sourceCapabilities && ev.sourceCapabilities.firesTouchEvents)) return;
    const d = nuDa(ev); if (!d) return;
    NU.t = { ...d, x0: ev.clientX, y0: ev.clientY, y: ev.clientY, avviato: false, mouse: true };
  });
  document.addEventListener('mousemove', ev => {
    const t = NU.t; if (!t || !t.mouse) return;
    if (ev.buttons === 0) return nuLascia();
    t.y = ev.clientY;
    if (!t.avviato) { if (Math.abs(ev.clientY - t.y0) < 6) return; nuInizia(t); }
    ev.preventDefault();
    nuMuovi(ev.clientY);
  });
  document.addEventListener('mouseup', () => { const t = NU.t; if (t && t.mouse) nuLascia(); });
}
// i gesti: dalle carte della colonna (nel foglio dell'iPhone si tocca e basta) e dalle telefonate senza orario in cima ai giorni
if (typeof document !== 'undefined' && document.addEventListener) {
  const carta = ev => (typeof ST !== 'undefined' && ST.tab === 'agenda' && ev.target.closest ? ev.target.closest('.pn-lay .pn-card[data-pn-persona], .pn-lay .pn-card[data-pn-cosa], .ag-sett-so .ag-so[data-so]') : null);
  document.addEventListener('touchstart', ev => {
    const card = carta(ev); if (!card || ev.touches.length > 1) return;
    const t = ev.touches[0];
    PN.tocco = { card, x0: t.clientX, y0: t.clientY, avviato: false, timer: setTimeout(() => { if (PN.tocco && PN.tocco.card === card) pnInizia(card, PN.tocco.x, PN.tocco.y); }, 450), x: t.clientX, y: t.clientY };
  }, { passive: true });
  document.addEventListener('touchmove', ev => {
    const p = PN.tocco; if (!p) return;
    const t = ev.touches[0]; p.x = t.clientX; p.y = t.clientY;
    if (!p.avviato) { if (Math.abs(t.clientX - p.x0) > 8 || Math.abs(t.clientY - p.y0) > 8) { clearTimeout(p.timer); PN.tocco = null; } return; }   // scorre la colonna
    ev.preventDefault();
    pnMuovi(t.clientX, t.clientY);
  }, { passive: false });
  document.addEventListener('touchend', () => { if (PN.tocco) pnLascia(); });
  document.addEventListener('touchcancel', () => { const p = PN.tocco; if (p && p.avviato) { p.bersaglio = null; } if (p) pnLascia(); });
  document.addEventListener('mousedown', ev => { if (ev.button !== 0 || (PN.tocco && !PN.tocco.mouse)) return; const card = carta(ev); if (!card) return; PN.tocco = { card, x0: ev.clientX, y0: ev.clientY, avviato: false, mouse: true }; ev.preventDefault(); });
  document.addEventListener('mousemove', ev => {
    const p = PN.tocco; if (!p || !p.mouse) return;
    if (!p.avviato) { if (Math.abs(ev.clientX - p.x0) + Math.abs(ev.clientY - p.y0) > 6) pnInizia(p.card, ev.clientX, ev.clientY); return; }
    pnMuovi(ev.clientX, ev.clientY);
  });
  document.addEventListener('mouseup', () => { const p = PN.tocco; if (p && p.mouse) pnLascia(); });
}
// Nota Pagine 185 (Ignazio 04/11: «cliccando sul giorno due volte, si va alla pagina del giorno specifico»): un tocco solo fa quello di prima,
// due tocchi vicini aprono il giorno. Il tocco solo aspetta DOPPIO_MS per sapere se ne arriva un secondo (così il foglio non si apre al primo dei due);
// vale per il dito (iPhone, iPad: `touch-action: manipulation` toglie lo zoom del doppio tocco) e per il clic del Mac. Una funzione sola per Settimana, Mese e Anno.
const DOPPIO_MS = 300;
function toccoODoppio(el, singolo, doppio) {
  el.onclick = ev => {
    if (el._attesa) { clearTimeout(el._attesa); el._attesa = null; return doppio(); }
    const dati = { clientY: ev && ev.clientY, target: ev && ev.target };   // il punto del primo tocco (l'ora nella Settimana)
    el._attesa = setTimeout(() => { el._attesa = null; singolo(dati); }, DOPPIO_MS);
  };
}
const apriIlGiorno = g => { AG.vista = 'giorno'; AG.aperta = null; AG.portato = null; apriAgenda(g); };
// I tocchi della griglia a sette colonne: un blocco apre il suo giorno e l'impegno, il vuoto di una colonna apre il foglio del «+» a quell'ora (nota 183),
// il nome del giorno in cima alla colonna apre il giorno (nota 183, la stessa regola del numero nel Mese e nell'Anno)
function collegaGrigliaSettimana(radice, prima) {
  const A = MB21Agenda;
  segnaBordi(radice);   // Woday fase 5
  // nota 195: un impegno ricevuto apre il suo foglio («Partecipi?»), come nel Giorno
  radice.querySelectorAll('.ag-sev[data-ricevuto]').forEach(b => { b.onclick = ev => { ev.stopPropagation(); const r = ricevutoDaChiave(b.dataset.ricevuto); if (r) { prima(); foglioRicevuto(r); } }; });
  const neiGiorni = AG.vista === 'giorni';
  radice.querySelectorAll('.ag-sev:not([data-ricevuto])').forEach(b => {
    b.onclick = async ev => {
      ev.stopPropagation(); prima();
      if (b.dataset.tel) AG.telAperti.add(b.dataset.tel);   // nota 212: il blocco «3 tel.» apre il giorno con le telefonate già aperte
      const g = b.dataset.giorno || b.dataset.vai, id = b.dataset.evento;
      // Nota Pagine 215 (Ignazio 29/11: «se io tocco il contatto, l'appuntamento, mi riporta nella schermata giorno, pur essendo in quella dei giorni»): nei
      // Giorni si resta nei Giorni, stesso giorno e stesse colonne, come nel Giorno: l'appuntamento apre il suo foglio, il blocco telefonate si apre al suo
      // posto, lo spazio apre il suo foglio, il compito con l'ora si spunta. «N impegni» (molti) apre il giorno come prima; la Settimana come prima (nota 183).
      if (neiGiorni) {
        if (b.dataset.tel) return disegnaAgenda();
        if (b.dataset.spazioId) return foglioSpazio(b.dataset.spazioId);
        const c = b.dataset.cosaSev && (AG.cose || []).find(x => x.id === b.dataset.cosaSev);
        if (c) return spuntaCosa(c);
        const e = id && AG.azioni.find(x => x.id === id);
        if (e) return foglioEvento(A.eventiDelGiorno([e], g)[0] || e);
      }
      AG.vista = 'giorno'; AG.aperta = id || null; AG.portato = null;
      await apriAgenda(g);
      const e = id && AG.azioni.find(x => x.id === id);
      if (e) foglioEvento(A.eventiDelGiorno([e], g)[0] || e);
    };
  });
  // nota 183 (Ignazio 04/11: «la stessa possibilità deve essere data nella schermata settimana»): il vuoto di una colonna apre il foglio del «+» con quel
  // giorno e l'ora toccata, al quarto d'ora, come nella Timeline del giorno (prima apriva il giorno)
  radice.querySelectorAll('.ag-so[data-so]').forEach(b => { b.onclick = ev => { ev.stopPropagation(); if (Date.now() - PN.dopo < 500) return; prima(); foglioAzione(b.dataset.so, { ritorno: null, dopo: () => apriAgenda() }); }; });   // la telefonata senza orario: «Metti un orario»
  radice.querySelectorAll('[data-testa-giorno]').forEach(b => { b.onclick = () => { prima(); AG.vista = 'giorno'; AG.portato = null; AG.aperta = null; apriAgenda(b.dataset.testaGiorno); }; });
  radice.querySelectorAll('.ag-colonna[data-vai]').forEach(b => {
    toccoODoppio(b, ev => {
      const ore = b.parentElement, riquadro = ore.getBoundingClientRect();
      const minuti = A.alQuarto(Number(ore.dataset.da) + (ev.clientY - riquadro.top) / Number(ore.dataset.alt || ALT_ORA_SETT) * 60);
      prima();
      foglioAggiungi({ giorno: b.dataset.vai, ora: A.daMinuti(Math.max(0, Math.min(1425, minuti))) });
    }, () => { prima(); apriIlGiorno(b.dataset.vai); });   // nota 185: due tocchi sulla colonna aprono il giorno
  });
}

// Il pannello di destra sul telefono / iPad in verticale: il mese con i pallini e sotto la Timeline, come la terza colonna del Mac
function pannelloDestro(eventi, opz) {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma();
  const velo = document.createElement('div');
  velo.className = 'velo lato destra';
  velo.innerHTML = `<div class="mb-pannello">${meseHtml(AG.giorno, oggi)}<div class="mb-crono"><div class="mb-crono-titolo">${ic('orario')} Timeline</div>${grigliaGiorno(eventi, opz)}</div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  const vai = velo.querySelector('#ag-vai-ora'); if (vai) vai.remove();
  velo.querySelectorAll('.mb-mese [data-giorno]').forEach(b => { b.onclick = () => { chiudi(); AG.aperta = null; AG.portato = null; apriAgenda(b.dataset.giorno); }; });
  velo.querySelectorAll('.mb-mese [data-mese]').forEach(b => { b.onclick = () => { chiudi(); const m = A.spostaGiorno(AG.giorno.slice(0, 8) + '01', Number(b.dataset.mese) < 0 ? -1 : 32); apriAgenda(m.slice(0, 8) + '01'); }; });
  collegaGriglia(velo, eventi, chiudi);
  const crono = velo.querySelector('.mb-crono'), rif = crono && (crono.querySelector('.ag-adesso') || crono.querySelector('.ag-ev'));
  if (rif) crono.scrollTop = Math.max(0, rif.offsetTop - 120);
}
// Trascinare il dito dal bordo apre il pannello di quel lato (solo in MB Plan, solo a una colonna)
if (typeof document !== 'undefined' && document.addEventListener) {
  let x0 = null, y0 = null;
  document.addEventListener('touchstart', ev => {
    const t = ev.touches[0]; x0 = null;
    if (ST.tab !== 'agenda' || largo() || document.querySelector('.velo')) return;
    if (t.clientX < 24 || t.clientX > window.innerWidth - 24) { x0 = t.clientX; y0 = t.clientY; }
  }, { passive: true });
  document.addEventListener('touchend', ev => {
    if (x0 == null) return;
    const t = ev.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0, da = x0;
    x0 = null;
    if (Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)) return;
    if (da < 24 && dx > 0) { const b = document.getElementById('mb-ling-sx'); if (b) b.click(); }
    else if (da > window.innerWidth - 24 && dx < 0) { const b = document.getElementById('mb-ling-dx'); if (b) b.click(); }
  }, { passive: true });
}
// ── Riordinare le cose da fare trascinandole, come NotePlan (Ignazio 23/09) ──
// Telefono e iPad: dito fermo mezzo secondo sulla riga, poi su e giù. Mac: si preme e si trascina (dopo pochi pixel).
// Si sposta solo dentro la stessa sezione e tra righe dello stesso tipo (cose con cose, voci del modello con voci);
// le fatte e quelle che si spuntano da sole non si spostano. Lasciando, il nuovo ordine si salva (`ordine`).
// Il tocco breve resta com'era: il cerchio spunta, il testo apre il foglio.
const TR = { riga: null, attr: null, avviato: false, timer: null, x0: 0, y0: 0, dopoClic: 0, blocco: null };
// Nella Timeline (Ignazio 23/09: «la cosa più importante»): i blocchi tratteggiati (cose da fare e voci dei modelli con l'ora)
// si trascinano su e giù a scatti di 15 minuti; lasciando si salva la nuova ora nella cosa (quel giorno) o nella voce del
// modello (tutti i giorni). Gli appuntamenti veri non si trascinano.
function bloccoDa(ev) {
  const bl = bloccoDaEl(ev.target);
  if (bl) segnaBordo(bl, ev);
  return bl;
}
function bloccoDaEl(target) {
  if (typeof ST === 'undefined' || ST.tab !== 'agenda') return null;
  const ev = { target };
  const sp = ev.target.closest && ev.target.closest('.ag-ore .ag-sev.ag-spazio[data-spazio-id]');
  if (sp) return bloccoSpazio(sp);
  const tg = ev.target.closest && ev.target.closest('.ag-ore [data-tel]');
  if (tg) return bloccoTelefonate(tg);   // nota 212
  const ap = ev.target.closest && ev.target.closest('.ag-ore .ag-ev[data-evento], .ag-ore .ag-sev[data-evento]');
  if (ap) return bloccoAppuntamento(ap);
  const el = ev.target.closest && ev.target.closest('.ag-ore .ag-ev.ag-cosa[data-cosa-blocco]');
  if (!el) return null;
  const ore = el.closest('.ag-ore');
  return { el, ore, top0: parseFloat(el.style.top) || 0, alt: Number(ore.dataset.alt) || ALT_ORA, da: Number(ore.dataset.da) || 0 };
}
// Modello Woday, fase 1 (Ignazio 28/11/2026): anche gli appuntamenti si trascinano, nel Giorno su e giù e nella Settimana anche da un giorno all'altro,
// con lo stesso gesto delle cose da fare (dito fermo 450 ms; Mac: premi e trascina) e a scatti di 15 minuti. Si trascina solo quello che il foglio
// permette di spostare (MB21Agenda.siTrascina) e si salva con la stessa funzione del «Sposta» (eseguiSposta): conferma da rifare, riga della coda che segue,
// avviso a chi lo riceve se è condiviso, «Annulla». Un blocco che raccoglie più impegni nella Settimana («molti») non si trascina: si apre il giorno.
const eventoDaBlocco = (id, g) => MB21Agenda.incontri(MB21Agenda.eventiDelGiorno(AG.azioni, g)).find(x => x.id === id);
const durataDi = e => (e.tipo_azione === 'Contatto' && e.data_scelta) || !e.fine || !(Date.parse(e.fine) > Date.parse(e.inizio)) ? 0 : Math.round((Date.parse(e.fine) - Date.parse(e.inizio)) / 60000);
function bloccoAppuntamento(el) {
  const sett = el.classList.contains('ag-sev'), g = sett ? el.dataset.giorno : AG.giorno;
  const e = g && eventoDaBlocco(el.dataset.evento, g);
  if (!MB21Agenda.siTrascina(e)) return null;
  const ore = el.closest('.ag-ore');
  return { el, ore, e, sett, giorno: g, top0: parseFloat(el.style.top) || 0, alt: Number(ore.dataset.alt) || ALT_ORA, da: Number(ore.dataset.da) || 0 };
}
// Ignazio 28/11/2026 (dopo la prova della fase 3): anche gli spazi della settimana (PM, Telefonate, SdS/OPEN, serate di squadra: quelli tratteggiati,
// senza una persona sola) si trascinano nei Giorni e nella Settimana, di ora e di giorno, con lo stesso gesto degli appuntamenti. Si salva come
// «Cambia giorno e ora» di foglioSpazio (solo `inizio`, la durata resta), con «Annulla». Gli impegni ricevuti da altri restano fermi (sono di chi li ha fatti).
function bloccoSpazio(el) {
  if (vediTutti() || (typeof soloGuardo === 'function' && soloGuardo())) return null;
  const x = (AG.spazi || []).find(y => y.id === el.dataset.spazioId), ore = el.closest('.ag-ore');
  if (!x || !ore) return null;
  return { el, ore, spazio: x, sett: true, giorno: el.dataset.vai || MB21Spazi.orario(x).giorno, top0: parseFloat(el.style.top) || 0, alt: Number(ore.dataset.alt) || ALT_ORA, da: Number(ore.dataset.da) || 0 };
}
// Nota Pagine 216: un trascinamento si rifà con la freccia «↷» rifacendo la stessa scrittura (`scrivi`, false = non riuscita, lo dice lei); rifatto,
// torna nella freccia «↶» con lo stesso annullamento. `ridisegna` dopo, come la nota 215 (la freccia è pronta prima della rilettura).
function azioneDaRifare(testo, annulla, scrivi, ridisegna) {
  const rifai = async () => { if ((await scrivi()) === false) return; mostraToast(testo, annulla, rifai); await ridisegna(); };
  return mostraToast(testo, annulla, rifai);
}
async function finePosaSpazio(b, velo) {
  const A = MB21Agenda, S = MB21Spazi, x = b.spazio, ora = A.daMinuti(b.min), g = b.giorno, o = S.orario(x);
  if (g === o.giorno && ora === o.ora) return ridisegnaDopoBlocco(velo);   // lasciato dov'era
  const prima = x.inizio, inizio = A.isoDaRoma(g, ora);
  const { error } = await dbq('sposta spazio', supa.from('spazi').update({ inizio }).eq('id', x.id));
  if (error) { mostraToast('Non spostato: controlla la connessione e riprova.'); return ridisegnaDopoBlocco(velo); }
  x.inizio = inizio;
  ridisegnaDopoBlocco(velo);
  azioneDaRifare(`${S.titolo(x)}: ${giornoBreve(g).toLowerCase()} alle ${ora}`, async () => {
    const { error: e2 } = await dbqAvvisa('annulla sposta spazio', supa.from('spazi').update({ inizio: prima }).eq('id', x.id), 'Annullamento non riuscito: controlla la connessione e riprova.');
    if (!e2) x.inizio = prima;
    disegnaAgenda();
    if (e2) return false;
  }, async () => {
    const { error: e3 } = await dbqAvvisa('rifai sposta spazio', supa.from('spazi').update({ inizio }).eq('id', x.id));
    if (e3) return false;
    x.inizio = inizio;
  }, disegnaAgenda);
}
// Nota Pagine 212: il blocco «3 telefonate» si trascina tutto insieme (nel Giorno su e giù, in Giorni e Settimana anche di giorno): ogni telefonata
// si sposta degli stessi minuti, la durata resta; «Annulla» le rimette tutte com'erano. Aperto col tocco, ognuna si trascina da sola come sempre.
function bloccoTelefonate(el) {
  if (vediTutti() || (typeof soloGuardo === 'function' && soloGuardo())) return null;
  const sett = el.classList.contains('ag-sev'), g = sett ? el.dataset.giorno : AG.giorno, ids = (el.dataset.telIds || '').split(',').filter(Boolean);
  const tel = ids.map(id => AG.azioni.find(x => x.id === id)).filter(Boolean);
  if (tel.length !== ids.length || !tel.every(MB21Agenda.siTrascina)) return null;
  const ore = el.closest('.ag-ore');
  return { el, ore, tel, sett, giorno: g, top0: parseFloat(el.style.top) || 0, alt: Number(ore.dataset.alt) || ALT_ORA, da: Number(ore.dataset.da) || 0 };
}
async function finePosaTelefonate(b, velo) {
  const A = MB21Agenda, primo = A.partiRoma(b.tel[0].inizio), sposta = b.min - A.inMinuti(primo.ora);
  if (b.giorno === primo.giorno && !sposta) return ridisegnaDopoBlocco(velo);   // lasciato dov'era
  if (A.controllaGiorno(b.giorno)) { mostraToast(A.controllaGiorno(b.giorno)); return ridisegnaDopoBlocco(velo); }
  const prima = b.tel.map(t => ({ id: t.id, inizio: t.inizio, fine: t.fine, confermato_il: t.confermato_il || null }));
  const dopo = b.tel.map(t => {
    const p = A.partiRoma(t.inizio), m = Math.max(0, Math.min(1439, A.inMinuti(p.ora) + sposta)), inizio = A.isoDaRoma(b.giorno, A.daMinuti(m));
    return { id: t.id, inizio, fine: t.fine ? new Date(Date.parse(inizio) + (Date.parse(t.fine) - Date.parse(t.inizio))).toISOString() : null, confermato_il: null };
  });
  const scrivi = righe => Promise.all(righe.map(r => dbq('sposta telefonate', supa.from('azioni').update({ inizio: r.inizio, fine: r.fine, confermato_il: r.confermato_il }).eq('id', r.id))));
  if (velo) velo.remove();
  if ((await scrivi(dopo)).some(r => r.error)) { mostraToast('Non spostate: controlla la connessione e riprova.'); return apriAgenda(AG.giorno); }
  azioneDaRifare(`${b.tel.length} telefonate: ${giornoBreve(b.giorno).toLowerCase()} dalle ${A.partiRoma(dopo[0].inizio).ora}`, async () => {
    if ((await scrivi(prima)).some(r => r.error)) { mostraToast('Annullamento non riuscito: controlla la connessione e riprova.'); await apriAgenda(AG.giorno); return false; }
    await apriAgenda(AG.giorno);
  }, async () => {   // nota 216: «↷» le rimette dove le avevi trascinate
    if ((await scrivi(dopo)).some(r => r.error)) { mostraToast('Non spostate: controlla la connessione e riprova.'); return false; }
  }, () => apriAgenda(AG.giorno));   // nota 215: la freccia ↶ pronta prima della rilettura
  await apriAgenda(AG.giorno);
}
async function finePosaAppuntamento(b, velo) {
  const A = MB21Agenda, e = b.e, ora = A.daMinuti(b.min), g = b.giorno;
  const prima = A.partiRoma(e.tipo_azione === 'Contatto' && e.data_scelta ? e.data_scelta : e.inizio);
  if (g === prima.giorno && ora === prima.ora) return ridisegnaDopoBlocco(velo);   // lasciato dov'era
  if (A.controllaGiorno(g)) { mostraToast(A.controllaGiorno(g)); return ridisegnaDopoBlocco(velo); }
  if (velo) velo.remove();
  AG.aperta = null;
  // si resta nella vista e nel giorno guardati (nella Settimana si vede il blocco nella colonna nuova); «Annulla» ridisegna lo stesso
  return eseguiSposta(e, g, ora, durataDi(e), async () => { await apriAgenda(AG.giorno); });
}
function minutiBlocco(b, top) { return b.da + Math.round(top / b.alt * 60 / 15) * 15; }
function muoviBlocco(y, x) {
  const b = TR.blocco, A = MB21Agenda;
  if (b.bordo) return muoviBordo(b, y);
  if (b.sett && x != null) {   // la colonna sotto il dito dice il giorno (le colonne sono larghe uguali: 7 nella Settimana, 2-5 nei Giorni)
    const cols = (b.ore.dataset.giorni || '').split(',').filter(Boolean), n = cols.length || 7;
    const r = b.ore.getBoundingClientRect(), col = Math.max(0, Math.min(n - 1, Math.floor((x - r.left) / r.width * n)));
    const g = cols.length ? cols[col] : AG.settimana[col];
    if (g) { b.giorno = g; b.el.style.left = `calc(${col * 100 / n}% + 1px)`; }
  }
  const alto = parseFloat(b.el.style.height) || 20, max = (parseFloat(b.ore.style.height) || 0) - alto;
  const m = Math.max(b.da, minutiBlocco(b, Math.min(Math.max(0, b.top0 + (y - TR.y0)), Math.max(0, max))));
  b.min = m;
  b.el.style.top = Math.round((m - b.da) / 60 * b.alt) + 'px';
  const eti = b.el.querySelector('small') || b.el.querySelector('b');
  if (!eti) return;   // un blocco bassissimo della Settimana non ha scritte
  if (!b.testo0) b.testo0 = eti.textContent;
  eti.textContent = A.daMinuti(m) + (eti.tagName === 'B' ? ' · ' + b.testo0 : '');
}
async function fineBlocco() {
  const b = TR.blocco; TR.blocco = null;
  clearTimeout(TR.timer);
  document.body.classList.remove('sto-trascinando');
  if (!b || !TR.avviato) { TR.avviato = false; return; }
  TR.avviato = false; TR.dopoClic = Date.now();
  b.el.classList.remove('trascina');
  const A = MB21Agenda, id = b.el.dataset.cosaBlocco, velo = b.el.closest('.velo');
  if (b.bordo) return fineBordo(b, velo);
  if (b.min == null) return;
  if (b.spazio) return finePosaSpazio(b, velo);
  if (b.tel) return finePosaTelefonate(b, velo);   // nota 212
  if (b.e) return finePosaAppuntamento(b, velo);
  const ora = A.daMinuti(b.min);
  if (id.startsWith('spazio-')) {   // uno spazio da riempire: si sposta e basta (27/09)
    const x = (AG.spazi || []).find(y => y.id === id.slice(7));
    if (!x || MB21Spazi.orario(x).ora === ora) return ridisegnaDopoBlocco(velo);
    const inizio = A.isoDaRoma(AG.giorno, ora);
    const { error } = await dbq('sposta spazio', supa.from('spazi').update({ inizio }).eq('id', x.id));
    if (error) { mostraToast('Ora non salvata: riprova.'); return ridisegnaDopoBlocco(velo); }
    const primaS = x.inizio;
    x.inizio = inizio;
    ridisegnaDopoBlocco(velo);
    // nota Pagine 215: anche lo spazio spostato nel Giorno si annulla con la freccia ↶ (prima il messaggio era senza «Annulla»), come in Giorni e Settimana
    return azioneDaRifare(`${MB21Spazi.titolo(x)}: alle ${ora}`, async () => {
      const { error: e2 } = await dbqAvvisa('annulla sposta spazio', supa.from('spazi').update({ inizio: primaS }).eq('id', x.id), 'Annullamento non riuscito: controlla la connessione e riprova.');
      if (e2) return false;
      x.inizio = primaS;
      disegnaAgenda();
    }, async () => {
      const { error: e3 } = await dbqAvvisa('rifai sposta spazio', supa.from('spazi').update({ inizio }).eq('id', x.id));
      if (e3) return false;
      x.inizio = inizio;
    }, disegnaAgenda);
  }
  const vero = id.replace(/^cosa-/, '');
  const x = AG.cose.find(c => c.id === vero);
  if (!x || String(x.ora || '').slice(0, 5) === ora) return ridisegnaDopoBlocco(velo);
  const { error } = await dbq('ora', supa.from('cose_da_fare').update({ ora }).eq('id', vero));
  if (error) { mostraToast('Ora non salvata: riprova.'); return ridisegnaDopoBlocco(velo); }
  x.ora = ora;
  mostraToast(`${x.testo}: alle ${ora}`);
  ridisegnaDopoBlocco(velo);
}
// Modello Woday, fase 5 (Ignazio 29/11/2026, nota Pagine 209): la durata si cambia tirando il bordo in basso del blocco, in Giorno, Giorni e
// Settimana. Prima la durata si cambiava solo dal modulo («Modifica», «Cambia giorno e ora»). Stesso gesto dello spostamento (dito fermo 450 ms;
// Mac: premi e trascina), ma preso sul bordo in basso: l'inizio resta, la fine va a scatti di 15 minuti (almeno 15 minuti). Vale per quello che
// si trascina già (appuntamenti con una fine, spazi, cose da fare con l'ora); si salva come lo spostamento, con «Annulla».
function durataBlocco(bl) {
  const A = MB21Agenda;
  if (bl.e) {
    const d = durataDi(bl.e), p = A.partiRoma(bl.e.inizio);
    return d > 0 && p.giorno === bl.giorno && !A.controllaGiorno(bl.giorno) ? { ora: p.ora, durata: d } : null;
  }
  const id = bl.el.dataset.cosaBlocco || '';
  const x = bl.spazio || (id.startsWith('spazio-') ? (AG.spazi || []).find(y => y.id === id.slice(7)) : null);
  if (x) { const o = MB21Spazi.orario(x); return o.ora && o.durata > 0 ? { ora: o.ora, durata: o.durata, spazio: x } : null; }
  const c = id && (AG.cose || []).find(y => y.id === id.replace(/^cosa-/, ''));
  return c && c.ora ? { ora: String(c.ora).slice(0, 5), durata: Number(c.durata) || 30, cosa: c } : null;
}
// il bordo preso: gli ultimi pixel del blocco (più larghi col dito), mai più di 4 decimi del blocco
function segnaBordo(bl, ev) {
  const t = ev.touches && ev.touches[0], y = t ? t.clientY : ev.clientY, r = bl.el.getBoundingClientRect();
  if (y == null || y < r.bottom - Math.min(t ? 14 : 8, r.height * 0.4)) return;
  const d = durataBlocco(bl);
  if (!d) return;
  Object.assign(bl, { bordo: true, ora0: d.ora, durata0: d.durata, cima: MB21Agenda.inMinuti(d.ora), alto0: parseFloat(bl.el.style.height) || r.height, cosa: d.cosa, spazioB: d.spazio });
}
// il segno del bordo (una lineetta in basso) sui blocchi che si allungano; il Mac mostra la freccia su e giù sopra il bordo
function segnaBordi(radice) {
  radice.querySelectorAll('.ag-ore .ag-ev, .ag-ore .ag-sev').forEach(el => {
    const bl = bloccoDaEl(el);
    el.classList.toggle('si-allunga', !!(bl && durataBlocco(bl)) && el.offsetHeight >= 22);
  });
}
// Nota Pagine 212 (29/11/2026): il bordo si ferma ai limiti del database (spazi.durata 5-720, cose_da_fare.durata 5-600): oltre, il salvataggio
// era rifiutato e l'app diceva «Durata non salvata: controlla la connessione». Gli appuntamenti non hanno un limite.
const DURATA_MAX_BORDO = { spazio: 720, cosa: 600 };
const durataMaxBordo = b => (b.spazioB ? DURATA_MAX_BORDO.spazio : b.cosa ? DURATA_MAX_BORDO.cosa : Infinity);
function muoviBordo(b, y) {
  const A = MB21Agenda, gap = b.durata0 / 60 * b.alt - b.alto0;
  const fondo = b.da + (parseFloat(b.ore.style.height) || b.ore.getBoundingClientRect().height) / b.alt * 60;
  const fine = Math.max(b.cima + 15, Math.min(1440, fondo, b.cima + durataMaxBordo(b), Math.round((b.cima + b.durata0 + (y - TR.y0) / b.alt * 60) / 15) * 15));
  b.fine = fine;
  b.el.style.height = Math.max(11, Math.round((fine - b.cima) / 60 * b.alt - gap)) + 'px';
  const eti = b.el.querySelector('small') || b.el.querySelector('b');
  if (!eti) return;
  if (!b.testo0) b.testo0 = eti.textContent;
  eti.textContent = `${b.ora0} – ${A.daMinuti(fine)}` + (eti.tagName === 'B' ? ' · ' + b.testo0 : '');
}
async function fineBordo(b, velo) {
  const A = MB21Agenda, durata = b.fine != null ? b.fine - b.cima : b.durata0, fineOra = A.daMinuti(Math.min(1440, b.cima + durata));
  if (durata === b.durata0) return ridisegnaDopoBlocco(velo);   // lasciato com'era
  if (b.e) {
    if (velo) velo.remove();
    AG.aperta = null;
    return eseguiSposta(b.e, b.giorno, b.ora0, durata, async () => { await apriAgenda(AG.giorno); }, `Ora dalle ${b.ora0} alle ${fineOra}`);
  }
  const tab = b.spazioB ? 'spazi' : 'cose_da_fare', x = b.spazioB || b.cosa, prima = x.durata;
  const nome = b.spazioB ? MB21Spazi.titolo(x) : x.testo;
  const { error } = await dbq('durata', supa.from(tab).update({ durata }).eq('id', x.id));
  if (error) { mostraToast('Durata non salvata: controlla la connessione e riprova.'); return ridisegnaDopoBlocco(velo); }
  x.durata = durata;
  ridisegnaDopoBlocco(velo);
  azioneDaRifare(`${nome}: dalle ${b.ora0} alle ${fineOra}`, async () => {
    const { error: e2 } = await dbqAvvisa('annulla durata', supa.from(tab).update({ durata: prima == null ? null : prima }).eq('id', x.id), 'Annullamento non riuscito: controlla la connessione e riprova.');
    if (!e2) x.durata = prima;
    disegnaAgenda();
    if (e2) return false;
  }, async () => {
    const { error: e3 } = await dbqAvvisa('rifai durata', supa.from(tab).update({ durata }).eq('id', x.id));
    if (e3) return false;
    x.durata = durata;
  }, disegnaAgenda);
}
// dopo lo spostamento si ridisegna la pagina; se la Timeline era nel pannello (telefono/iPad) si riapre com'era
function ridisegnaDopoBlocco(velo) {
  const eventi = MB21Agenda.incontri(MB21Agenda.eventiDelGiorno(AG.azioni, AG.giorno)), opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const lato = velo && velo.classList.contains('lato');
  if (velo) velo.remove();
  disegnaAgenda();
  if (velo) lato ? pannelloDestro(eventi, opz) : foglioCronologia(eventi, opz);
}
// Si riordinano le cose da fare non fatte della stessa lista (le fatte stanno in fondo e non si spostano)
function righeTrascinabili(riga) {
  return [...riga.parentElement.children].filter(x => x.classList.contains('cosa') && x.hasAttribute('data-cosa') && !x.classList.contains('fatta'));
}
function iniziaTrascina() {
  TR.avviato = true;
  TR.riga.classList.add('trascina');
  document.body.classList.add('sto-trascinando');
  try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
}
function muoviTrascina(y) {
  const altre = righeTrascinabili(TR.riga).filter(x => x !== TR.riga);
  const prima = altre.find(x => { const r = x.getBoundingClientRect(); return y < r.top + r.height / 2; });
  if (prima) { if (TR.riga.nextElementSibling !== prima) prima.before(TR.riga); }
  else if (altre.length) {
    const ultima = altre[altre.length - 1];
    if (ultima.nextElementSibling !== TR.riga) ultima.after(TR.riga);
  }
}
async function fineTrascina() {
  clearTimeout(TR.timer);
  const { riga, avviato } = TR;
  TR.riga = null; TR.avviato = false;
  document.body.classList.remove('sto-trascinando');
  if (!riga || !avviato) return;
  riga.classList.remove('trascina');
  TR.dopoClic = Date.now();   // il clic che segue il rilascio non deve aprire il foglio
  const ids = righeTrascinabili(riga).map(x => x.getAttribute('data-cosa'));
  const cambiate = [];
  ids.forEach((id, i) => { const x = AG.cose.find(y => y.id === id); if (x && x.ordine !== i + 1) { x.ordine = i + 1; cambiate.push(x); } });
  if (!cambiate.length) return;
  const esiti = await Promise.all(cambiate.map(x => dbq('ordine', supa.from('cose_da_fare').update({ ordine: x.ordine }).eq('id', x.id))));
  if (esiti.some(r => r.error)) { mostraToast('Ordine non salvato: riprova.'); return apriAgenda(AG.giorno); }
  disegnaAgenda();
}
function rigaDa(ev) {
  if (typeof ST === 'undefined' || ST.tab !== 'agenda' || document.querySelector('.velo')) return null;
  const riga = ev.target.closest && ev.target.closest('.ag-foglio .cosa');
  if (!riga || ev.target.closest('.spunta') || !riga.hasAttribute('data-cosa') || riga.classList.contains('fatta') || righeTrascinabili(riga).length < 2) return null;   // la spunta non trascina
  return { riga };
}
if (typeof document !== 'undefined' && document.addEventListener) {
  // dito: pressione lunga
  document.addEventListener('touchstart', ev => {
    const bl = bloccoDa(ev);
    if (bl) {
      const t = ev.touches[0];
      Object.assign(TR, { riga: null, blocco: bl, avviato: false, x0: t.clientX, y0: t.clientY });
      clearTimeout(TR.timer);
      TR.timer = setTimeout(() => { if (TR.blocco) { TR.avviato = true; bl.el.classList.add('trascina'); document.body.classList.add('sto-trascinando'); try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {} } }, 450);
      return;
    }
    const r = rigaDa(ev); if (!r) return;
    const t = ev.touches[0];
    Object.assign(TR, r, { avviato: false, x0: t.clientX, y0: t.clientY });
    clearTimeout(TR.timer);
    TR.timer = setTimeout(() => { if (TR.riga) iniziaTrascina(); }, 450);
  }, { passive: true });
  document.addEventListener('touchmove', ev => {
    if (TR.blocco) {
      const t = ev.touches[0];
      if (!TR.avviato) { if (Math.abs(t.clientX - TR.x0) > 8 || Math.abs(t.clientY - TR.y0) > 8) { clearTimeout(TR.timer); TR.blocco = null; } return; }
      ev.preventDefault();
      return muoviBlocco(t.clientY, t.clientX);
    }
    if (!TR.riga) return;
    const t = ev.touches[0];
    if (!TR.avviato) { if (Math.abs(t.clientX - TR.x0) > 8 || Math.abs(t.clientY - TR.y0) > 8) { clearTimeout(TR.timer); TR.riga = null; } return; }   // scorre la pagina
    ev.preventDefault();   // mentre si trascina la pagina sta ferma
    muoviTrascina(t.clientY);
  }, { passive: false });
  document.addEventListener('touchend', () => { if (TR.blocco) fineBlocco(); else if (TR.riga) fineTrascina(); });
  document.addEventListener('touchcancel', () => { if (TR.blocco) fineBlocco(); else if (TR.riga) fineTrascina(); });
  // mouse e trackpad: si preme e si trascina
  document.addEventListener('mousedown', ev => {
    if (ev.button !== 0 || ev.sourceCapabilities && ev.sourceCapabilities.firesTouchEvents) return;
    const bl = bloccoDa(ev);
    if (bl) { Object.assign(TR, { riga: null, blocco: bl, avviato: false, x0: ev.clientX, y0: ev.clientY }); return; }
    const r = rigaDa(ev); if (!r) return;
    Object.assign(TR, r, { avviato: false, x0: ev.clientX, y0: ev.clientY });
  });
  document.addEventListener('mousemove', ev => {
    if (!TR.blocco && !ev.buttons) {   // Woday fase 5: sopra il bordo di un blocco che si allunga, la freccia su e giù
      const el = ev.target.closest && ev.target.closest('.si-allunga');
      if (el) { const r = el.getBoundingClientRect(); el.style.cursor = ev.clientY >= r.bottom - Math.min(8, r.height * 0.4) ? 'ns-resize' : ''; }
    }
    if (TR.blocco) {
      if (ev.buttons === 0) return fineBlocco();
      if (!TR.avviato) { if (Math.abs(ev.clientY - TR.y0) < 6 && !(TR.blocco.sett && Math.abs(ev.clientX - TR.x0) >= 6)) return; TR.avviato = true; TR.blocco.el.classList.add('trascina'); document.body.classList.add('sto-trascinando'); }
      ev.preventDefault();
      return muoviBlocco(ev.clientY, ev.clientX);
    }
    if (!TR.riga) return;
    if (ev.buttons === 0) { if (TR.avviato) fineTrascina(); else TR.riga = null; return; }   // il tasto è già stato lasciato
    if (!TR.avviato) { if (Math.abs(ev.clientY - TR.y0) < 6) return; iniziaTrascina(); }
    ev.preventDefault();
    muoviTrascina(ev.clientY);
  });
  document.addEventListener('mouseup', () => { if (TR.blocco) fineBlocco(); else if (TR.riga) fineTrascina(); });
  document.addEventListener('click', ev => { if (Date.now() - TR.dopoClic < 400) { ev.preventDefault(); ev.stopPropagation(); } }, true);
}
// Cambiando la larghezza della finestra (Mac: finestra stretta ↔ larga) la pagina si ridisegna nel formato giusto
if (typeof window !== 'undefined' && window.matchMedia) {
  let eraLargo = largo();
  window.addEventListener('resize', () => { const ora = largo(); if (ora !== eraLargo) { eraLargo = ora; if (ST.tab === 'agenda' && AG.giorno) disegnaAgenda(); } }, { passive: true });
}

// Il menu ☰ dell'Agenda, come la colonna sinistra di NotePlan: le scale del tempo (per ora funzionano Giorno e
// Settimana; Mese e Anno arrivano col lavoro 6) e i modelli.
// ── Cerca in MB Plan: impegni per nome della persona o per tipo (PM, Follow Up, Counseling, telefonata, esito),
// e le cose da fare scritte a mano. Di chi è scelto nel Partner Select (l'Admin con «Tutti» vede tutto).
// Prima i prossimi (da adesso in avanti), poi i passati dal più recente; al massimo 50.
let CERCA_GIRO = 0;
// Cercando «team», «lds», «network», «amway» compaiono anche le cose legate a quel gruppo (oltre a quelle col testo scritto così)
function legameDaParola(t) {
  const p = String(t).toLowerCase().replace(/\s+/g, '');
  return p === 'team' ? 'Team' : p === 'lds' ? 'LdS' : (p === 'network21' || p === 'network' || p === 'n21') ? 'N21' : p === 'amway' ? 'Amway' : null;
}
async function cercaMB(testo, box, chiudi) {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), adesso = new Date().toISOString();
  const t = String(testo || '').replace(/[,()*%\\]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^piani\b/i, 'piano');
  const giro = ++CERCA_GIRO;
  if (t.length < 2) { box.innerHTML = ''; return; }
  box.innerHTML = '<div class="mb-vuoto">Cerco…</div>';
  const ids = idVisti();
  const [perNome, perTipo, cose] = await Promise.all([
    dbq('cerca per nome', supa.from('azioni').select('*, contatti!inner(nome, categoria, telefono), utenti!azioni_user_id_fkey(nome, nome_cognome)').in('user_id', ids).ilike('contatti.nome', `%${t}%`).order('inizio', { ascending: false }).limit(60)),
    dbq('cerca per tipo', supa.from('azioni').select(CAMPI_AZIONE).in('user_id', ids).or(`tipo_azione.ilike.*${t}*,modalita.ilike.*${t}*,esito.ilike.*${t}*${t[0] === '#' ? `,note.ilike.*${t}*` : ''}`).order('inizio', { ascending: false }).limit(60)),
    dbq('cerca nelle cose da fare', supa.from('cose_da_fare').select('*, contatti(nome, categoria)').in('user_id', ids).is('core', null).is('modello_id', null).is('progetto_id', null).or(`testo.ilike.*${t}*${legameDaParola(t) ? `,legato_a.eq.${legameDaParola(t)}` : ''}`).order('giorno', { ascending: false }).limit(20)),
  ]);
  if (giro !== CERCA_GIRO) return;
  if (perNome.error && perTipo.error) { box.innerHTML = '<div class="mb-vuoto">Non riesco a cercare: riprova.</div>'; return; }
  const visti = new Map();
  for (const a of [...(perNome.data || []), ...(perTipo.data || [])]) {
    const quando = a.tipo_azione === 'Contatto' && a.data_scelta ? a.data_scelta : a.inizio;
    if (quando && !visti.has(a.id)) visti.set(a.id, { ...a, quando });
  }
  const tutti = [...visti.values()];
  const prossimi = tutti.filter(a => a.quando >= adesso).sort((x, y) => (x.quando < y.quando ? -1 : 1));
  const passati = tutti.filter(a => a.quando < adesso).sort((x, y) => (x.quando < y.quando ? 1 : -1));
  const elenco = [...prossimi, ...passati].slice(0, 50);
  const opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const quandoCosa = c => !c.giorno ? 'senza giorno' : c.scala === 'mese' ? A.titoloMese(c.giorno) : c.scala === 'settimana' ? `settimana ${A.numeroSettimana(c.giorno)}` : titoloGiorno(c.giorno, oggi);
  const righe = elenco.map(a => {
    const p = A.partiRoma(a.quando), cat = (a.contatti && a.contatti.categoria) || a.categoria;
    // una telefonata già fatta nel giorno non c'è (MB Plan mostra solo i richiami aperti): il tocco apre la scheda della persona (Ignazio 03/10)
    const daScheda = a.tipo_azione === 'Contatto' && a.completata && a.contatto_id;
    return `<button class="mb-ris" data-giorno="${p.giorno}" data-evento="${esc(a.id)}"${daScheda ? ` data-scheda="${esc(a.contatto_id)}"` : ''}><i class="${classeCat(cat)}"></i><span><b>${esc(A.riga(a, opz).titolo)}</b><small>${esc(titoloGiorno(p.giorno, oggi))} · ${esc(p.ora)}${a.esito ? ' · ' + esc(a.esito) : ''}</small></span></button>`;
  }).join('') + (cose.data || []).map(A.senzaPeriodo).map(c => `<button class="mb-ris cosa-r" data-cosa-giorno="${c.giorno || ''}" data-cosa-id="${esc(c.id)}" data-cosa-scala="${esc(c.scala || 'giorno')}"><i class="${c.fatto_il ? 'fatta' : ''}"></i><span><b>${esc(c.testo)}</b><small>Da fare · ${esc((MB21Agenda.legameDi(c) || { nome: 'da collegare' }).nome)} · ${esc(quandoCosa(c))}${c.fatto_il ? ' · fatta' : ''}</small></span></button>`).join('');
  const quanti = elenco.length + (cose.data || []).length;
  box.innerHTML = quanti ? `<div class="mb-ris-conto">${tutti.length > 50 ? 'Primi 50 risultati: scrivi qualcosa di più preciso' : `${quanti} ${quanti === 1 ? 'risultato' : 'risultati'}`}</div>${righe}` : '<div class="mb-vuoto">Nessun risultato.</div>';
  box.querySelectorAll('.mb-ris[data-evento]').forEach(b => { b.onclick = async () => {
    chiudi();
    if (b.dataset.scheda) return apriContattoDa(b.dataset.scheda, 'agenda');
    const g = b.dataset.giorno, id = b.dataset.evento;
    AG.vista = 'giorno'; AG.aperta = id; AG.portato = null;
    await apriAgenda(g);
    const e = AG.azioni.find(x => x.id === id);
    if (e) foglioEvento(A.eventiDelGiorno([e], g)[0] || e);
  }; });
  box.querySelectorAll('.mb-ris[data-cosa-giorno]').forEach(b => { b.onclick = () => {
    chiudi();
    if (!b.dataset.cosaGiorno) return;
    const sc = b.dataset.cosaScala;
    AG.vista = sc === 'mese' || sc === 'settimana' ? sc : 'giorno'; AG.aperta = null; AG.portato = null;
    apriAgenda(b.dataset.cosaGiorno);
  }; });
}

// La ricerca dell'Agenda: la stessa nel menu e, nella v5 sul telefono, nel foglio della lente (foglioCercaAgenda); tocchi e risultati di cercaMB
const cercaAgendaHtml = () => `<form class="mb-cerca" role="search"><input type="search" placeholder="Cerca un nome, un PM…" value="${esc(AG.cerca || '')}" autocomplete="off" aria-label="Cerca nell'Agenda"></form>
    <div class="mb-risultati"></div>`;
function foglioCercaAgenda() {
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto ag-cerca-foglio"><div class="testa-foglio"><h3>Cerca nell'Agenda</h3><button id="cr-cerca-x" aria-label="Chiudi">${ic('chiudi')}</button></div>${cercaAgendaHtml()}</div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('#cr-cerca-x').onclick = chiudi;
  collegaMenuAgenda(velo, chiudi);   // solo la ricerca: gli altri tasti del menu qui non ci sono
  const campo = velo.querySelector('.mb-cerca input'); if (campo) campo.focus();
}
// Il menu è lo stesso nel cassetto ☰ (telefono) e nella colonna sinistra fissa (schermo largo, «MB Plan» a tre colonne).
function menuAgendaHtml() {
  return `<div class="ag-lato-titolo">Agenda</div>
    ${cercaAgendaHtml()}
    ${SCALE_MENU.map(([k, nome, icona]) => { const c = VISTE.includes(k); return `<button data-scala="${k}" class="sc-${k}${(AG.vista || 'giorno') === k ? ' si' : ''}${c ? '' : ' presto'}">${ic(icona)}<span>${esc(nome)}</span><small>${c ? '' : 'presto'}</small></button>`; }).join('')}
    ${vediSpazi() ? programmaSettimanaHtml() : ''}
`;
}
// La card «Programma della settimana» (Ignazio 27/09: «la settimana messa là la devo andare a cercare»): al posto del Modulo Core
// (che resta dal Check), sempre a portata da ogni vista. La settimana è quella che si sta guardando. Dal 28/09 subito sotto
// Giorno…Anno: in fondo alla colonna di sinistra (ferma, con un'altezza massima) sull'iPad di Fiammetta restava tagliata.
// Nota Pagine 004 (Ignazio 06/10/2026): nella card solo quello che deve ancora venire; in alto «Da chiudere» (passati senza esito, finché non si chiudono);
// in fondo la riga chiusa «Fatti e passati · N» che si apre sul posto: un tocco su un appuntamento apre la stessa scheda «Com'è andata?» (foglioEvento).
function programmaSettimanaHtml() {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), lun = AG.settimana[0], dom = AG.settimana[6];
  const p = MB21Spazi.programma(AG.settimana, AG.azioni, AG.spazi, MB21Coda.adesso());
  // P3 (Ignazio 23/10): «Da chiudere» è l'unico posto degli appuntamenti passati senza esito, anche delle settimane prima (AG.passati, i più
  // recenti LIMITE_SENZA_ESITO): prima stavano anche nella pastiglia «N senza esito» della testata. I più vecchi in alto.
  const giaQui = new Set(p.daChiudere.map(a => a.id));
  const daChiudere = A.incontri([...p.daChiudere, ...(AG.passati || []).filter(a => !a.esito && !giaQui.has(a.id))]).sort((x, y) => (x.inizio < y.inizio ? -1 : x.inizio > y.inizio ? 1 : 0));
  const quantiChiudere = (AG.passati || []).length >= LIMITE_SENZA_ESITO ? `${daChiudere.length}+` : daChiudere.length;
  const mese = g => A.titoloMese(g).slice(0, 3).toLowerCase();
  const opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const riga = (a, rossa) => { const g = A.partiRoma(a.inizio);
    return `<button class="mb-prog-app${rossa ? ' da-chiudere' : ''}" data-prog-evento="${esc(a.id)}"><span><b>${esc(A.riga(a, opz).titolo)}</b><small>${esc(titoloGiorno(g.giorno, oggi))} alle ${esc(g.ora)} · ${esc(a.esito || (rossa ? 'senza esito' : 'fatto'))}</small></span><em>›</em></button>`; };
  const vuoto = dom < oggi ? 'Settimana finita.' : p.preparata || p.fatti.length ? 'Niente altro in programma questa settimana.'
    : 'Non ancora preparata: con «Aggiungi» ci metti i Piani Marketing, le Consulenze e gli incontri della settimana.';
  const aperti = !!AG.fattiAperti;
  return `<div class="mb-programma"><div class="mb-prog-testa">${ic('scala-settimana')}<span><b>Programma della settimana</b><small>Settimana ${A.numeroSettimana(lun)} · ${Number(lun.slice(8))} ${mese(lun)} – ${Number(dom.slice(8))} ${mese(dom)}</small></span></div>
    ${daChiudere.length ? `<div class="mb-prog-chiudere"><div class="mb-prog-tit">Da chiudere · ${quantiChiudere}</div>${daChiudere.map(a => riga(a, true)).join('')}</div>` : ''}
    ${p.righe.length ? `<ul>${p.righe.map(r => `<li style="--tinta:${coloreSpazio(r.tipo)}"><i></i>${esc(r.testo)}</li>`).join('')}</ul>` : `<p>${vuoto}</p>`}
    ${p.fatti.length ? `<button class="mb-prog-fatti" data-cmd="fatti" aria-expanded="${aperti}"><span>Fatti e passati<i>${A.incontri(p.fatti).length}</i></span><span>${aperti ? '⌄' : '›'}</span></button>
      <div class="mb-prog-elenco"${aperti ? '' : ' hidden'}>${A.incontri(p.fatti).map(a => riga(a, false)).join('')}</div>` : ''}
    ${dom >= oggi ? `<button data-cmd="prepara" class="mb-prog-bottone">${ic('piu')}<span>Aggiungi</span></button>` : ''}</div>`;
}
function collegaMenuAgenda(radice, chiudi) {
  // la ricerca (Ignazio 22/09): un nome, un tipo («piano marketing», «PM», «counseling»), le cose da fare
  const form = radice.querySelector('.mb-cerca'), box = radice.querySelector('.mb-risultati');
  if (form && box) {
    const campo = form.querySelector('input');
    let attesa = null;
    const via = () => { AG.cerca = campo.value; clearTimeout(attesa); attesa = setTimeout(() => cercaMB(campo.value, box, chiudi), 300); };
    campo.oninput = via;
    form.onsubmit = ev => { ev.preventDefault(); clearTimeout(attesa); cercaMB(campo.value, box, chiudi); };
    if (AG.cerca) cercaMB(AG.cerca, box, chiudi);
  }
  // solo i bottoni del menu: anche i campi «Aggiungi…» dei fogli hanno data-scala, e sul Mac (tre colonne) il clic
  // sul campo ridisegnava la pagina e non si riusciva a scrivere (Ignazio 23/09)
  radice.querySelectorAll('button[data-scala]').forEach(b => { b.onclick = () => {
    if (!VISTE.includes(b.dataset.scala)) return mostraToast('Il foglio di questa scala arriva presto');
    chiudi(); cambiaVista(b.dataset.scala);
  }; });
  const prepara = radice.querySelector('[data-cmd="prepara"]'); if (prepara) prepara.onclick = () => { chiudi(); foglioAggiungi(); };   // nota 005: lo stesso foglio del «+»
  // nota 004: «Fatti e passati» si apre e si chiude sul posto; un appuntamento apre «Com'è andata?» per cambiare l'esito
  const fatti = radice.querySelector('[data-cmd="fatti"]');
  if (fatti) fatti.onclick = () => {
    AG.fattiAperti = !AG.fattiAperti;
    fatti.setAttribute('aria-expanded', String(AG.fattiAperti));
    fatti.lastElementChild.textContent = AG.fattiAperti ? '⌄' : '›';
    const el = radice.querySelector('.mb-prog-elenco'); if (el) el.hidden = !AG.fattiAperti;
  };
  radice.querySelectorAll('[data-prog-evento]').forEach(b => { b.onclick = () => {
    const e = [...(AG.azioni || []), ...(AG.passati || [])].find(x => x.id === b.dataset.progEvento);   // P3: anche quelli delle settimane prima
    if (!e) return;
    chiudi();
    foglioEvento(MB21Agenda.eventiDelGiorno([e], MB21Agenda.partiRoma(e.inizio).giorno)[0] || e);
  }; });
}
function menuAgenda() {
  const velo = document.createElement('div');
  velo.className = 'velo lato';
  velo.innerHTML = `<div class="ag-lato">${menuAgendaHtml()}</div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  collegaMenuAgenda(velo, chiudi);
}

// Schermo largo (Mac, iPad orizzontale): MB Plan a tre colonne come NotePlan — menu · foglio del giorno · mese e Timeline
// sempre aperta. Sul telefono resta una colonna (menu nel ☰, Timeline nel cassetto).
// Nota Pagine 100 (Ignazio 27/10, «sì perfetto»): con la veste v5 l'Agenda è quella nuova a tutte le larghezze (su iPad in orizzontale una partner
// vedeva quella vecchia: «Non ho l'agenda aggiornata»); le tre colonne restano solo senza la v5. Lo spazio in più lo usa lo stile (index.html, nota 100).
function largo() { return !(typeof OGGI_V5 !== 'undefined' && OGGI_V5) && typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(min-width: 1000px)').matches; }   // function, non const: la usa anche il codice che parte al caricamento (pagina bianca del 22/09)
// Il mese a griglia per la colonna destra: si tocca un giorno per aprirlo (i pallini della settimana stanno nella striscia)
// I giorni con cose da fare ancora aperte (Ignazio 23/09: «sul giorno non vedo nessun riferimento»): un cerchietto verde
// vuoto accanto al numero, uguale ovunque — striscia della settimana, mese grande, mese piccolo, mesi dell'Anno.
// Come nel foglio: una cosa non fatta di un giorno passato sta su oggi. `lista` = AG.cose (+ AG.coseLunghe per l'Anno).
function giorniConCose(lista, oggi) {
  const si = new Set();
  for (const c of lista || []) {
    if (c.fatto_il || !MB21Agenda.daMBPlan(c) || (c.scala && c.scala !== 'giorno') || !c.giorno) continue;
    si.add(c.giorno < oggi ? oggi : c.giorno);
  }
  return si;
}
const anelloCose = (si, g) => (si.has(g) ? '<i class="mm-cose" title="Compiti aperti"></i>' : '');

function meseHtml(giorno, oggi) {
  const A = MB21Agenda;
  const primo = giorno.slice(0, 8) + '01';
  const inizio = A.settimana(primo)[0];
  const punti = A.puntiGiorni(conRicevuti(AG.azioni, AG.ricevuti), Array.from({ length: 42 }, (_, i) => A.spostaGiorno(inizio, i)), 3);   // i pallini come nella striscia (22/09); nota 195: anche i ricevuti
  const conCose = giorniConCose(AG.cose, oggi);
  let h = `<div class="mb-mese"><div class="mb-mese-testa"><button class="freccia" data-mese="-1" aria-label="Mese prima">‹</button><b>${esc(A.titoloMese(giorno))}</b><button class="freccia" data-mese="1" aria-label="Mese dopo">›</button></div>
    <div class="mb-mese-griglia">${A.GIORNI_SETTIMANA.map(g => `<small>${g}</small>`).join('')}`;
  for (let i = 0; i < 42; i++) {
    const g = A.spostaGiorno(inizio, i);
    if (i >= 35 && g.slice(0, 7) !== giorno.slice(0, 7)) break;
    const p = punti[g] || { punti: [], tanti: false };
    h += `<button data-giorno="${g}" class="${g.slice(0, 7) !== giorno.slice(0, 7) ? 'altro' : ''}${g === giorno ? ' scelto' : ''}${g === oggi ? ' oggi' : ''}"><span class="cc-n">${Number(g.slice(8))}${anelloCose(conCose, g)}</span><span class="ag-punti">${p.punti.map(c => `<i class="${classeCat(c)}"></i>`).join('')}${p.tanti ? `<i class="tanti ${classeCat(null)}"></i>` : ''}</span></button>`;
  }
  return h + '</div></div>';
}

// Il cassetto «Timeline» che si tira su dal basso: la giornata a orario (la stessa griglia di prima), si tocca
// un'ora libera per fissare, un blocco per aprirlo.
function foglioCronologia(eventi, opz) {
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto crono">
    <div class="testa-foglio"><h3>Timeline</h3><button id="cr-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
    ${grigliaGiorno(eventi, opz)}</div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('#cr-x').onclick = chiudi;
  const vai = velo.querySelector('#ag-vai-ora'); if (vai) vai.remove();
  collegaGriglia(velo, eventi, chiudi);
  const rif = velo.querySelector('.ag-adesso') || velo.querySelector('.ag-ev');
  const foglio = velo.querySelector('.foglio');
  if (rif) foglio.scrollTop = Math.max(0, rif.offsetTop - 160);
}

// I tocchi sulla griglia a orario: il vuoto apre il foglio del «+» con quell'ora (nota 183; prima l'appuntamento diretto), il blocco apre il foglio dell'impegno.
// Una funzione sola per tutte le Timeline del giorno: Giorno, pannello di destra, Timeline a tutto foglio.
function collegaGriglia(radice, eventi, prima) {
  const A = MB21Agenda;
  segnaBordi(radice);   // Woday fase 5
  const tocca = radice.querySelector('#ag-tocca');
  if (tocca) tocca.onclick = ev => {
    if (vediTutti()) return mostraToast('Con «Tutti» scegli prima il partner nel Partner Select');
    const ore = tocca.parentElement, riquadro = ore.getBoundingClientRect();
    const minuti = A.alQuarto(Number(ore.dataset.da) + (ev.clientY - riquadro.top) / ALT_ORA * 60);
    if (prima) prima();
    foglioAggiungi({ giorno: AG.giorno, ora: A.daMinuti(minuti) });
  };
  radice.querySelectorAll('.ag-ev').forEach(b => {
    const e = eventi.find(x => x.id === b.dataset.evento);
    if (e) b.onclick = () => { if (prima) prima(); AG.aperta = e.id; foglioEvento(e); };
  });
  // nota 212: il tocco sul blocco «3 telefonate» le apre una per una, al loro posto (ognuna si apre e si trascina da sola)
  radice.querySelectorAll('.ag-ev[data-tel]').forEach(b => { b.onclick = () => { AG.telAperti.add(b.dataset.tel); ridisegnaDopoBlocco(b.closest('.velo')); }; });
  // le cose da fare con l'ora: il tocco sul blocco la spunta (o toglie la spunta)
  const perId = new Map(coseConOra(AG.giorno).map(x => [x.id, x]));
  radice.querySelectorAll('[data-cosa-blocco]').forEach(b => {
    const x = perId.get(b.dataset.cosaBlocco);
    if (x) b.onclick = () => { if (prima) prima(); spuntaCosa(x._cosa.cosa); };
  });
  radice.querySelectorAll('[data-spazio]').forEach(b => { b.onclick = () => { if (prima) prima(); foglioSpazio(b.dataset.spazio); }; });
  radice.querySelectorAll('[data-ricevuto]').forEach(b => { b.onclick = () => { if (prima) prima(); const r = ricevutoDaChiave(b.dataset.ricevuto); if (r) foglioRicevuto(r); }; });
  portaInVista();
  aggiornaVaiOra();
}

// ── La griglia del giorno, come il Calendario di iPhone ───────────────────────
// Le ore a sinistra, ogni impegno alto quanto dura; chi si accavalla sta affiancato, così un doppio
// appuntamento alla stessa ora si vede subito. Si tocca un'ora libera per fissare lì.
// Dare un'ora alle cose da fare (time blocking, Ignazio 23/09): le cose da fare e le voci dei Modelli personali con l'ora
// diventano blocchi nella Timeline, tratteggiati col cerchietto (non sono appuntamenti: niente persona, esito o conti).
// le stesse pillole degli appuntamenti (MB21Agenda.DURATE: 15 · 30 · 45 min · 1 ora), più «Altra…» con l'ora di fine a mano
const DURATE_COSA = MB21Agenda.DURATE;
function pilloleDurata(id, durata, oraInizio) {
  const altra = !DURATE_COSA.some(([m]) => m === durata);
  const fine = oraInizio && durata ? MB21Agenda.daMinuti(Math.min(1439, MB21Agenda.inMinuti(oraInizio) + durata)) : '';
  // nota 192 punto 2: la durata nella tendina (tendinaSceltaHtml), stesse voci e stesso data-durata
  return `${tendinaSceltaHtml([...DURATE_COSA.map(([m, t]) => [m, t]), ['altra', 'Altra…']], altra ? 'altra' : durata, 'data-durata', id)}
    <div class="fc-fine"${altra ? '' : ' hidden'}><label>Finisce alle <input type="time" data-fine="${id}" value="${esc(fine)}"></label></div>`;
}
// la durata scelta: una pillola, oppure «Altra…» con l'ora di fine (differenza dall'ora d'inizio, almeno 5 minuti)
function collegaPilloleDurata(radice, id, campoOra, cambia) {
  const box = radice.querySelector('#' + id), fine = radice.querySelector(`[data-fine="${id}"]`);
  if (!box) return;
  collegaTendine5(box.parentElement);   // nota 192: la durata è una tendina
  box.querySelectorAll('[data-durata]').forEach(b => { b.onclick = () => {
    segnaSceltaTendina(b);
    fine.parentElement.parentElement.hidden = b.dataset.durata !== 'altra';
    if (b.dataset.durata !== 'altra') cambia(Number(b.dataset.durata));
  }; });
  fine.onchange = () => {
    const ora = campoOra() || '';
    if (!ora || !fine.value) return;
    const d = MB21Agenda.inMinuti(fine.value) - MB21Agenda.inMinuti(ora);
    if (d < 5) return mostraToast('L\'ora di fine deve venire dopo l\'inizio');
    cambia(d);
  };
}
function coseConOra(giorno) {
  const A = MB21Agenda;
  const blocco = (id, testo, ora, durata, fatto, ref) => {
    const inizio = A.isoDaRoma(giorno, String(ora).slice(0, 5));
    return { id, tipo_azione: 'Cosa', inizio, quando: inizio, fine: new Date(Date.parse(inizio) + (durata || 30) * 60000).toISOString(), testo, fatto, _cosa: ref };
  };
  return (AG.cose || []).filter(c => c.giorno === giorno && c.ora && A.daMBPlan(c) && (c.scala || 'giorno') === 'giorno')
    .map(c => blocco('cosa-' + c.id, c.testo, c.ora, c.durata, !!c.fatto_il, { cosa: c }));
}
const oraDurata = x => x.ora ? `${String(x.ora).slice(0, 5)}${x.durata ? ` · ${x.durata >= 60 && x.durata % 60 === 0 ? x.durata / 60 + (x.durata === 60 ? ' ora' : ' ore') : x.durata + ' min'}` : ''}` : '';

function grigliaGiorno(eventi, opz) {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma();
  const blocchiCose = [...coseConOra(AG.giorno), ...spaziComeBlocchi(AG.giorno), ...ricevutiComeBlocchi(AG.giorno)];
  const d = A.disposizioneGiorno([...A.raggruppaTelefonate(eventi, AG.telAperti), ...blocchiCose]);   // nota 212: le telefonate vicine in un blocco solo
  const dVeri = A.disposizioneGiorno(eventi);   // l'avviso «si accavallano» guarda solo gli appuntamenti veri
  const y = m => Math.round((m - d.da) / 60 * ALT_ORA);
  const altezza = y(d.a);
  let h = '';
  // L'avviso esce solo per un doppione VERO: due impegni della stessa persona. Con «Tutti» l'Admin guarda
  // più agende insieme, e allora si dice anche di chi sono (Ignazio 21/09: «in Tutti non deve uscire»).
  if (dVeri.sovrapposti) {
    const chi = [...new Set(dVeri.blocchi.filter(b => b.doppio).map(b => b.ev.utenti && (b.ev.utenti.nome || b.ev.utenti.nome_cognome)).filter(Boolean))];
    const diChi = vediTutti() && chi.length ? ` di ${chi.join(' e ')}` : '';
    h += `<div class="ag-doppi">${ic('attenzione')} ${dVeri.sovrapposti} impegni${esc(diChi)} si accavallano: controlla che sia voluto.</div>`;
  }
  h += `<div class="ag-griglia"><div class="ag-ore" data-da="${d.da}" data-alt="${ALT_ORA}" style="height:${altezza}px">`;
  h += `<button class="ag-libero" id="ag-tocca" aria-label="Aggiungi qualcosa a quest'ora"></button>`;
  for (let m = d.da; m <= d.a; m += 60) {
    h += `<div class="ag-lin" style="top:${y(m)}px"><b>${m === 1440 ? '24' : m / 60}</b></div>`;
    if (m + 30 < d.a) h += `<div class="ag-mezza" style="top:${y(m + 30)}px"></div>`;
  }
  // l'invito «＋ libero» dentro i buchi da un'ora in su: fa capire che il vuoto si tocca.
  // I buchi si contano sui blocchi come si vedono (mai più bassi di 20 minuti), se no l'invito finirebbe sotto una telefonata.
  const buchi = [];
  let punto = d.da;
  for (const b of d.blocchi) {
    if (b.cima - punto >= 60) buchi.push({ da: punto, a: b.cima });
    punto = Math.max(punto, b.cima + b.alta);
  }
  if (d.a - punto >= 60) buchi.push({ da: punto, a: d.a });
  for (const f of buchi) {
    const alto = y(f.a) - y(f.da) - 6;
    if (alto < 50) continue;
    const dalle = A.daMinuti(Math.ceil(f.da / 15) * 15);
    h += `<div class="ag-invito" style="top:${y(f.da) + 3}px;height:${alto}px">${ic('piu')} ${f.a >= 1440 ? `dalle ${dalle} libero` : `${dalle} – ${A.daMinuti(f.a)} libero`}</div>`;
  }
  for (const b of d.blocchi) {
    const e = b.ev, larga = 100 / b.colonne, sin = b.col * larga;
    const alto = Math.max(18, y(b.cima + b.alta) - y(b.cima) - 3);
    if (e._telefonate) {   // nota 212: «3 telefonate», il tocco le apre una per una, si trascina tutto insieme
      const nomi = e._telefonate.map(t => ((t.contatti && t.contatti.nome) || '—').split(' ')[0]).join(', ');
      h += `<button class="ag-ev ag-tel${alto < 26 ? ' bassa' : ''}" data-tel="${esc(e.id)}" data-tel-ids="${esc(e._telefonate.map(t => t.id).join(','))}" aria-label="${e._telefonate.length} telefonate ${esc(A.orario(e))}: ${esc(nomi)}. Tocca per aprirle"
        style="top:${y(b.cima)}px;height:${alto}px;left:calc(${sin}% + 2px);width:calc(${larga}% - 6px)"><span class="bar"></span><b>✆ ${e._telefonate.length} telefonate${alto < 32 ? ` · ${esc(nomi)}` : ''}</b>${alto < 32 ? '' : `<small>${esc(A.orario(e))} · ${esc(nomi)}</small>`}</button>`;
      continue;
    }
    if (e._ricevuto) {   // un impegno ricevuto da un altro (nota 027): pieno, non si trascina; il tocco apre il suo foglio
      h += `<button class="ag-ev ag-ricevuto${e._ricevuto.risposta === 'non_ci_sono' ? ' noci' : ''}${alto < 26 ? ' bassa' : ''}" data-ricevuto="${esc(A.chiaveRicevuto(e._ricevuto))}" aria-label="${esc(A.titoloRicevuto(e._ricevuto))}"
        style="top:${y(b.cima)}px;height:${alto}px;left:calc(${sin}% + 2px);width:calc(${larga}% - 6px)"><b>${esc(e.testo)}</b>${alto < 32 ? '' : `<small>${esc(A.orario(e))} · da ${esc(e._ricevuto.da_nome || '—')}</small>`}</button>`;
      continue;
    }
    if (e._spazio) {   // uno spazio da riempire (27/09): tratteggiato col colore del tipo, si trascina; il tocco apre il suo foglio
      h += `<button class="ag-ev ag-cosa ag-spazio${alto < 26 ? ' bassa' : ''}" data-cosa-blocco="${esc(e.id)}" data-spazio="${esc(e._spazio.id)}" aria-label="${esc(e.testo)}, ${esc(sottoSpazio(e._spazio))}"
        style="--tinta:${coloreSpazio(e._spazio.tipo)};top:${y(b.cima)}px;height:${alto}px;left:calc(${sin}% + 2px);width:calc(${larga}% - 6px)"><b>${esc(e.testo)}</b>${alto < 32 ? '' : `<small>${esc(A.orario(e))}${MB21Spazi.daRiempire(e._spazio.tipo) ? ' · da riempire' : ''}</small>`}</button>`;
      continue;
    }
    if (e._cosa) {   // una cosa da fare con l'ora: tratteggiata, col cerchietto; il tocco la spunta
      const lgc = A.legameDi(e._cosa.cosa);   // il colore del legame (05/10): Team verde, LdS viola, Network 21 blu, Amway arancio, persona grigio
      h += `<button class="ag-ev ag-cosa${lgc ? ' lg-' + esc(lgc.tipo) : ''}${e.fatto ? ' fatta' : ''}${alto < 26 ? ' bassa' : ''}" data-cosa-blocco="${esc(e.id)}" aria-label="${esc(e.testo)}${lgc ? ', ' + esc(lgc.nome) : ''}${e.fatto ? ', fatta' : ''}"
        style="top:${y(b.cima)}px;height:${alto}px;left:calc(${sin}% + 2px);width:calc(${larga}% - 6px)"><i></i><b>${esc(e.testo)}</b>${alto < 32 ? '' : `<small>${esc(A.orario(e))}</small>`}</button>`;
      continue;
    }
    const dallaCoda = e.tipo_azione === 'Contatto' && !!e.data_scelta;
    // Con «Tutti» il nome del partner non va davanti al titolo (nella colonna stretta mangerebbe il nome
    // della persona: «[Fiammetta] Telefonata · Bru…», visto sui dati veri il 21/09): sta in piccolo sotto,
    // insieme all'ora. Se il blocco è troppo basso per la riga piccola, allora resta davanti.
    const suo = opz.admin && opz.mioId !== e.user_id && e.utenti ? (e.utenti.nome || e.utenti.nome_cognome) : '';
    const bassoDavvero = alto < 32;
    const r = A.riga(e, suo && !bassoDavvero ? { mioId: null, admin: false } : opz);
    const cat = (e.contatti && e.contatti.categoria) || e.categoria;
    const sotto = [suo, A.orario(e)].filter(Boolean).join(' · ') + (e.confermato_il && !e.completata ? ' · 👍' : '');
    h += `<button class="ag-ev ${classeCat(cat)}${alto < 26 ? ' bassa' : ''}${e.completata ? ' fatta' : ''}${dallaCoda ? ' dacoda' : ''}${AG.aperta === e.id ? ' scelta' : ''}" data-evento="${esc(e.id)}"
      style="top:${y(b.cima)}px;height:${alto}px;left:calc(${sin}% + 2px);width:calc(${larga}% - 6px)">
      <span class="bar"></span><b>${esc(r.titolo)}</b>${bassoDavvero ? '' : `<small>${esc(sotto)}</small>`}</button>`;
  }
  let adessoDentro = false;
  if (AG.giorno === oggi) {
    const ora = A.inMinuti(A.partiRoma(new Date().toISOString()).ora);
    adessoDentro = ora >= d.da && ora <= d.a;
    if (adessoDentro) h += `<div class="ag-adesso" style="top:${y(ora)}px"><i></i><b>${A.daMinuti(ora)}</b></div>`;
  }
  h += `</div></div>`;
  if (adessoDentro) h += `<button class="ag-vai-ora" id="ag-vai-ora">${ic('orario')} Ora</button>`;
  return h;
}

// Il testo di un blocco della settimana (nota 170): il tipo in grassetto e sotto chi (o il nome della serata); basso: su una riga sola; bassissimo: niente
// Nota Pagine 227: `largo` (facoltativo) = il nome da mostrare quando il blocco è largo abbastanza («Lista e Contatti»), `tipo` quello dei blocchi stretti
// («Lista»): li scrive tutti e due e lo stile sceglie secondo la larghezza del blocco (@container in index.html). Senza `largo` come prima.
const nomeSev = (tipo, largo) => (largo && largo !== tipo ? `<b class="sev-nome"><span class="sev-largo">${esc(largo)}</span><span class="sev-corto">${esc(tipo)}</span></b>` : `<b>${esc(tipo)}</b>`);
const testoSev = (tipo, chi, alto, largo) => (alto < 14 ? '' : alto < 26 ? `<span>${nomeSev(tipo, largo)}${chi ? ' ' + esc(chi) : ''}</span>`
  : `<span>${nomeSev(tipo, largo)}</span>${chi ? `<span>${esc(chi)}</span>` : ''}`);
// ── La settimana intera: sette colonne, il colpo d'occhio su dove sei pieno e dove sei libero ──
function grigliaSettimana(opz, colonne = AG.settimana) {   // colonne: i giorni da mostrare (la Settimana: 7; la vista Giorni, fase 2 Woday: 2-5)
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), nCol = colonne.length;
  const lettera = g => A.GIORNI[(new Date(g + 'T12:00:00Z').getUTCDay() + 6) % 7];
  const giorni = colonne.map(g => ({ g, d: A.disposizioneGiorno(A.raggruppaTelefonate(A.incontri(A.eventiDelGiorno(AG.azioni, g)), AG.telAperti), { minimoMinuti: 30, oraDa: 24, oraA: 0 }) }));   // nota 109; nota 212: telefonate vicine in un blocco
  // Le ore della griglia (nota 213): dalle 8 alle 22 come il Giorno, più larghe se c'è qualcosa prima o dopo (MB21Agenda.oreUtili)
  // gli spazi da riempire (27/09): tratteggiati sopra la griglia; contano anche per decidere quali ore mostrare
  const spaziSett = colonne.map(g => spaziDelGiorno(g).map(x => { const o = MB21Spazi.orario(x); return { x, cima: A.inMinuti(o.ora), alta: o.durata }; }));
  // nota 195: gli impegni ricevuti (la stessa regola del Giorno, ricevutiDelGiornoMB) come blocchi pieni con «da [nome]»; contano anche per le ore da mostrare
  const ricSett = colonne.map(g => ricevutiDelGiornoMB(g).map(r => { const cima = A.inMinuti(A.partiRoma(r.inizio).ora);
    const dura = r.fine ? Math.round((Date.parse(r.fine) - Date.parse(r.inizio)) / 60000) : 60; return { r, cima, alta: Math.max(15, Math.min(1440 - cima, dura || 60)) }; }));
  // fase 3 Woday: nella vista Giorni anche le cose da fare con l'ora (tratteggiate, come nella Timeline del Giorno); la Settimana resta com'era
  const coseSett = colonne.map(g => (opz && opz.cose ? MB21Agenda.coseDelGiorno(AG.cose, g, oggi).filter(c => c.ora && !c.fatto_il)
    .map(c => { const cima = A.inMinuti(String(c.ora).slice(0, 5)); return { c, cima, alta: Math.max(15, Math.min(1440 - cima, Number(c.durata) || 30)) }; }) : []));
  const tutti = [...giorni.flatMap(x => x.d.blocchi), ...spaziSett.flat(), ...ricSett.flat(), ...coseSett.flat()];
  const { da, a } = A.oreUtili(tutti);
  const y = m => Math.round((m - da) / 60 * ALT_ORA_SETT);
  const quanti = giorni.reduce((n, x) => n + x.d.blocchi.length, 0) + spaziSett.flat().length + ricSett.flat().length;
  let h = `<div class="ag-sett-testa">${giorni.map(({ g, d }, i) =>
    `<button type="button" class="${g === oggi ? 'oggi' : ''} ${g === AG.giorno ? 'scelto' : ''}" data-testa-giorno="${g}" aria-label="Apri il giorno ${Number(g.slice(8))}">${lettera(g)}<b>${Number(g.slice(8))}</b></button>`).join('')}</div>`;   // nota 183: il nome del giorno apre il giorno
  // Ignazio 28/11/2026: le telefonate senza orario del giorno, in cima alla colonna (come le giornate intere): nella griglia non hanno un posto
  const senzaOra = colonne.map(g => A.senzaOraDelGiorno(AG.senzaOra, g));
  if (senzaOra.some(x => x.length)) h += `<div class="ag-sett-so">${senzaOra.map(l => `<div>${l.map(a => { const mo = A.contattoDiModo(a.modalita), n = (a.contatti && a.contatti.nome) || mo.nome;   // nota 225
    return `<button type="button" class="ag-so" data-so="${esc(a.id)}" title="${esc(mo.nome)} senza orario · ${esc(n)}"><i aria-hidden="true">${mo.segno}</i><span>${esc(nCol > 5 ? n.split(' ')[0] : n)}</span></button>`; }).join('')}</div>`).join('')}</div>`;
  h += `<div class="ag-griglia sett${nCol < 7 ? ' pochi' : ''}"><div class="ag-ore" data-da="${da}" data-alt="${ALT_ORA_SETT}" data-giorni="${colonne.join(',')}" style="height:${y(a)}px">`;
  for (let m = da; m <= a; m += 60) {
    h += `<div class="ag-lin" style="top:${y(m)}px"><b>${m === 1440 ? '24' : m / 60}</b></div>`;
  }
  giorni.forEach(({ g, d }, i) => {
    const larga = 100 / nCol, sinG = i * larga;
    h += `<button class="ag-colonna ag-libero${g === oggi ? ' oggi' : ''}${g === AG.giorno ? ' scelto' : ''}" data-vai="${g}" aria-label="Aggiungi qualcosa il giorno ${Number(g.slice(8))} a quest'ora" style="left:${sinG}%;width:${larga}%"></button>`;
    // i blocchi che si accavallano si uniscono in uno solo che dice quanti sono: nella colonna stretta
    // della settimana due nomi diventerebbero «G.» e «N.», che non si leggono (Ignazio 21/09)
    const gruppi = new Map();
    for (const b of d.blocchi) {
      const chi = gruppi.get(b.gruppo) || [];
      chi.push(b);
      gruppi.set(b.gruppo, chi);
    }
    // Nota Pagine 170 (Ignazio 01/11: gli spazi erano vuoti e i PM dicevano solo il nome; «nel calendario Apple sono tutte perfette»): ogni blocco dice cos'è,
    // in breve per la colonna stretta: il tipo in grassetto («PM», «LdS», «SdS/OPEN») e sotto i nomi (solo il primo nome di ognuno) o il nome della serata
    // («da riempire» per gli spazi dei PM); con un blocco basso, tutto su una riga. `testoSev` è la regola sola per appuntamenti e spazi.
    for (const b of spaziSett[i]) h += `<button class="ag-sev ag-spazio" data-vai="${g}" data-spazio-id="${esc(b.x.id)}" style="--tinta:${coloreSpazio(b.x.tipo)};top:${y(b.cima)}px;height:${Math.max(11, y(b.cima + b.alta) - y(b.cima) - 2)}px;left:calc(${sinG}% + 1px);width:calc(${larga}% - 2px)"
      aria-label="${MB21Spazi.orario(b.x).ora} ${esc(MB21Spazi.titolo(b.x))}${MB21Spazi.daRiempire(b.x.tipo) ? ' da riempire' : ''}">${testoSev(MB21Spazi.TIPI[b.x.tipo].corto, MB21Spazi.daRiempire(b.x.tipo) ? 'da riempire' : MB21Spazi.pulisciNome(b.x.nome) || '', y(b.cima + b.alta) - y(b.cima) - 2, MB21Spazi.cortoLargo(b.x.tipo))}</button>`;
    for (const b of coseSett[i]) h += `<button class="ag-sev ag-cosa-sev${b.c.fatto_il ? ' fatta' : ''}" data-vai="${g}" data-cosa-sev="${esc(b.c.id)}" style="top:${y(b.cima)}px;height:${Math.max(11, y(b.cima + b.alta) - y(b.cima) - 2)}px;left:calc(${sinG}% + 1px);width:calc(${larga}% - 2px)"
      aria-label="${esc(String(b.c.ora).slice(0, 5))} ${esc(b.c.testo)}">${testoSev(String(b.c.ora).slice(0, 5), b.c.testo, Math.max(11, y(b.cima + b.alta) - y(b.cima) - 2))}</button>`;   // fase 3
    for (const b of ricSett[i]) h += `<button class="ag-sev ag-ricevuto${b.r.risposta === 'non_ci_sono' ? ' noci' : ''}" data-ricevuto="${esc(A.chiaveRicevuto(b.r))}" style="top:${y(b.cima)}px;height:${Math.max(11, y(b.cima + b.alta) - y(b.cima) - 2)}px;left:calc(${sinG}% + 1px);width:calc(${larga}% - 2px)"
      aria-label="${esc(A.orario(b.r))} ${esc(A.titoloRicevuto(b.r))}">${testoSev(b.r.titolo, 'da ' + String(b.r.da_nome || '—').split(' ')[0], Math.max(11, y(b.cima + b.alta) - y(b.cima) - 2))}</button>`;   // nota 195
    for (const chi of gruppi.values()) {
      const cima = Math.min(...chi.map(b => b.cima)), giu = Math.max(...chi.map(b => b.cima + b.alta));
      const alto = Math.max(11, y(giu) - y(cima) - 2);
      if (chi.length > 1) {
        const ore = A.daMinuti(cima);
        h += `<button class="ag-sev molti" data-vai="${g}" style="top:${y(cima)}px;height:${alto}px;left:calc(${sinG}% + 1px);width:calc(${larga}% - 2px)"
          aria-label="${chi.length} impegni dalle ${ore}, apri il giorno"><span class="barre">${chi.slice(0, 3).map(b =>
            `<i class="${classeCat((b.ev.contatti && b.ev.contatti.categoria) || b.ev.categoria)}"></i>`).join('')}</span><b>${chi.length}</b></button>`;
        continue;
      }
      const b = chi[0], e = b.ev;
      if (e._telefonate) {   // nota 212: un blocco «3 tel.»; il tocco apre il giorno con le telefonate aperte, si trascina tutto insieme (anche di giorno)
        h += `<button class="ag-sev ag-tel" data-tel="${esc(e.id)}" data-tel-ids="${esc(e._telefonate.map(t => t.id).join(','))}" data-giorno="${g}"
          style="top:${y(b.cima)}px;height:${alto}px;left:calc(${sinG}% + 1px);width:calc(${larga}% - 2px)"
          aria-label="${e._telefonate.length} telefonate ${esc(A.orario(e))}"><span class="bar"></span>${testoSev(`✆ ${e._telefonate.length} tel.`, e._telefonate.map(t => ((t.contatti && t.contatti.nome) || '—').split(' ')[0]).join(', '), alto)}</button>`;
        continue;
      }
      const cat = (e.contatti && e.contatti.categoria) || e.categoria;
      const nome = (e.contatti && e.contatti.nome) || '—';
      h += `<button class="ag-sev ${classeCat(cat)}${e.completata ? ' fatta' : ''}" data-evento="${esc(e.id)}" data-giorno="${g}"
        style="top:${y(b.cima)}px;height:${alto}px;left:calc(${sinG}% + 1px);width:calc(${larga}% - 2px)"
        aria-label="${esc(A.orario(e))} ${esc(A.riga(e, { mioId: null, admin: false }).titolo)}"><span class="bar"></span>${testoSev(A.tipoCorto(e.tipo_azione), (e._persone || [e]).map(p => ((p.contatti && p.contatti.nome) || '—').split(' ')[0]).join(', '), alto)}</button>`;
    }
  });
  if (colonne.includes(oggi)) {
    const ora = A.inMinuti(A.partiRoma(new Date().toISOString()).ora);
    if (ora >= da && ora <= a) h += `<div class="ag-adesso" style="top:${y(ora)}px"><i></i></div>`;
  }
  h += `</div></div>`;
  if (!quanti) h += `<div class="ag-sett-vuoto">${nCol < 7 ? 'Giorni liberi' : 'Settimana libera'}. Tocca un'ora per aggiungere qualcosa.</div>`;
  else {
    // il riassunto della settimana: che lavoro c'è, non solo quando (qui il colore è quello del TIPO di lavoro)
    // nota 170: con gli incontri e gli spazi della settimana («1 SdS/OPEN · 2 Incontri LdS»), dopo gli appuntamenti; gli incontri con più persone una volta
    const conto = A.contaPerTipo(A.incontri(AG.azioni), colonne);
    const perTipo = {};
    for (const x of spaziSett.flat()) perTipo[x.x.tipo] = (perTipo[x.x.tipo] || 0) + 1;
    const spaziConto = Object.entries(perTipo).map(([t, n]) => ({ quanti: n, colore: coloreSpazio(t),
      nome: MB21Spazi.daRiempire(t) ? `${MB21Spazi.TIPI[t].corto} da riempire` : n === 1 ? MB21Spazi.TIPI[t].nome : MB21Spazi.TIPI[t].plurale }));   // «1 PM da riempire», accanto a «5 PM»
    const nRic = ricSett.flat().length;   // nota 195: anche gli impegni ricevuti, «1 ricevuto»
    const ricConto = nRic ? [{ quanti: nRic, colore: '#5b6b8c', nome: nRic === 1 ? 'ricevuto' : 'ricevuti' }] : [];
    h += `<div class="ag-conto">${[...conto, ...spaziConto, ...ricConto].map(c => `<span style="--tinta:${c.colore}"><i></i>${c.quanti} ${esc(c.nome)}</span>`).join('')}</div>`;
  }
  return h;
}

// La linea rossa di «adesso» scende da sola ogni minuto: si sposta e basta, senza rifare la pagina
// (ridisegnare chiuderebbe quello che si sta facendo).
setInterval(() => {
  const linea = document.querySelector('.ag-adesso'), ore = document.querySelector('.ag-ore[data-da]');
  if (!linea || !ore) return;
  const A = MB21Agenda;
  const adesso = A.inMinuti(A.partiRoma(new Date().toISOString()).ora);
  const da = Number(ore.dataset.da);
  linea.style.top = Math.round((adesso - da) / 60 * (Number(ore.dataset.alt) || ALT_ORA)) + 'px';
  const eti = linea.querySelector('b');
  if (eti) eti.textContent = A.daMinuti(adesso);
}, 60000);

// Il bottone «Ora» si mostra solo quando la linea rossa di adesso non è più sullo schermo, come nel
// Calendario di iPhone. Gli ascolti si mettono una volta sola (disegnaAgenda passa di qui di continuo).
function aggiornaVaiOra() {
  const b = document.getElementById('ag-vai-ora');
  if (!b) return;
  const linea = document.querySelector('.ag-adesso');
  if (!linea) { b.classList.remove('si'); return; }
  const y = linea.getBoundingClientRect().top;
  const inVista = y > 70 && y < window.innerHeight - 90;
  b.classList.toggle('si', !inVista);
}
window.addEventListener('scroll', aggiornaVaiOra, { passive: true });
window.addEventListener('resize', aggiornaVaiOra, { passive: true });

// Porta la griglia sotto gli occhi: su oggi all'altezza di adesso, sugli altri giorni al primo impegno.
// Si fa una volta sola per giorno e vista, se no la pagina saltellerebbe a ogni tocco.
function portaInVista(morbido) {
  if (AG.vista !== 'settimana') return;   // nel foglio del giorno la griglia sta nel cassetto: la pagina non si sposta
  if (app.querySelector('.a5-crono')) return;   // v5: la griglia sta in una scatola che scorre da sé (portaCronoV5): la pagina non salta
  const segno = AG.vista + '|' + AG.giorno;
  if (AG.portato === segno) return;
  AG.portato = segno;
  const rif = app.querySelector('.ag-adesso') || app.querySelector('.ag-ev') || app.querySelector('.ag-sev');
  if (!rif) return;
  const y = rif.getBoundingClientRect().top + window.scrollY - 150;
  window.scrollTo({ top: Math.max(0, y), behavior: morbido ? 'smooth' : 'auto' });
  setTimeout(aggiornaVaiOra, morbido ? 700 : 0);
}

// (dal 21/09 i bottoni dentro l'appuntamento non ci sono più: le due icone servono alle voci del Profilo)
// La «G» di Google (Ignazio 17/09: «invece dell'emoji usiamo la G di Google»), disegnata in linea: nessun file da scaricare
const ICONA_G = `<svg width="16" height="16" viewBox="0 0 48 48" style="vertical-align:-3px;margin-right:2px" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.5 13.7 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.1 38 46.5 31.8 46.5 24.5z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-8-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l8-6.2z"/><path fill="#34A853" d="M24 48c6.3 0 11.7-2.1 15.6-5.7l-7.7-6c-2.1 1.4-4.8 2.3-7.9 2.3-6.2 0-11.5-4.2-13.4-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"/></svg>`;
// Icona del Calendario Apple: quella vera dell'app Calendario del Mac (icone/calendario-apple-32.png; Ignazio 21/09: «trova anche l'icona corretta»)
const ICONA_CAL = `<img src="icone/calendario-apple-32.png" width="16" height="16" alt="" style="vertical-align:-3px;margin-right:2px">`;

// ── Punti da trattare e link della chiamata (nota Pagine 026, Ignazio 05/10) ──
// Lo stesso riquadro dentro l'appuntamento (card dell'elenco e foglio della griglia) e nel foglio di una serata Team/LdS/OPEN:
// righe spuntabili (una sola forma, scelta di Ignazio), «+ Aggiungi un punto», «→ Da fare» sul punto non trattato (va in MB Plan
// legato alla stessa persona o allo stesso gruppo), e il link della chiamata online, che diventa il bottone «Entra nella chiamata».
// Si salva direttamente da qui (campi `punti` e `link` di azioni/spazi), senza passare dal foglio «Modifica». Le regole stanno in agenda.js.
const PUNTI_APERTI = new Set(), LINK_APERTI = new Set();   // gli id in cui si sta scrivendo (il riquadro chiuso mostra solo i due bottoni)
// un indirizzo scritto dentro un punto si può toccare
const testoConLink = t => testoConTag(t).replace(/https?:\/\/[^\s<"]+/g, m => `<a href="${m}" target="_blank" rel="noopener">${m}</a>`);   // nota 220: anche i #tag
function puntiHtml(ogg, tabella) {
  const A = MB21Agenda;
  if (!A.conPunti(ogg, tabella)) return '';
  const punti = A.puntiDi(ogg), link = A.linkChiamata(ogg.link), legame = A.campiLegame(A.legamePunti(ogg, tabella));
  // «Dove» (Ignazio 05/10): il link se è online → «Entra nella chiamata»; il posto se dal vivo → si apre nelle Mappe
  const chiamata = link ? `<a class="pt-link" href="${esc(link)}" target="_blank" rel="noopener">${ic('chiamata')} Entra nella chiamata</a>`
    : ogg.luogo ? `<a class="pt-link pt-luogo" href="${esc(A.linkMappa(ogg.luogo))}" target="_blank" rel="noopener">${ic('mappa')} ${esc(ogg.luogo)}</a>` : '';
  const campoLink = LINK_APERTI.has(ogg.id)
    ? `<form class="pt-nuovo pt-link-campo" data-pt-link><input placeholder="Link di Zoom/Meet, oppure hotel, sala, indirizzo…" value="${esc(A.testoDove(ogg))}" autocomplete="off" maxlength="${A.MAX_LINK}"><button type="submit">Salva</button></form>`
    : `<button type="button" class="link" data-pt-link-apri>${link || ogg.luogo ? `${ic('modifica')} Cambia dove` : `${ic('piu')} Dove si fa`}</button>`;
  if (!punti.length && !PUNTI_APERTI.has(ogg.id))
    return `<div class="pt chiuso" data-pt="${esc(ogg.id)}">${chiamata}<div class="pt-comandi"><button type="button" class="link" data-pt-apri>${ic('piu')} Punti da trattare</button>${campoLink}</div></div>`;
  const righe = punti.map((r, i) => `<div class="pt-riga${r.fatto ? ' fatta' : ''}">
      <button type="button" class="spunta" data-pt-spunta="${i}" aria-label="${r.fatto ? 'Trattato: rimetti da trattare' : 'Trattato'}">${r.fatto ? ic('fatto') : ''}</button>
      <span class="pt-testo">${testoConLink(r.t)}</span>
      ${!r.fatto && legame ? `<button type="button" class="pt-dafare" data-pt-dafare="${i}" title="Passa ai Compiti">→ Compiti</button>` : ''}
      <button type="button" class="pt-togli" data-pt-togli="${i}" aria-label="Togli il punto">${ic('chiudi')}</button></div>`).join('');
  return `<div class="pt" data-pt="${esc(ogg.id)}">${chiamata}
    <div class="pt-testa"><b>Punti da trattare</b>${punti.length ? `<small>${esc(A.contoPunti(punti))}</small>` : ''}</div>${righe}
    ${punti.length < A.MAX_PUNTI ? `<form class="pt-nuovo" data-pt-nuovo><input type="text" placeholder="Aggiungi un punto" autocomplete="off" maxlength="${A.MAX_PUNTO}"><button type="submit" aria-label="Aggiungi">${ic('piu')}</button></form>` : ''}
    <div class="pt-comandi">${campoLink}</div></div>`;
}
// `ridisegna()` rifà chi mostra il riquadro (l'elenco, il foglio dell'impegno, il foglio della serata)
function collegaPunti(el, ogg, tabella, ridisegna) {
  const A = MB21Agenda;
  const blocco = el.querySelector(`[data-pt="${ogg.id}"]`);
  if (!blocco) return;
  // l'oggetto mostrato può essere una copia: si aggiorna anche quello nella lista dell'Agenda
  const localmente = campi => { Object.assign(ogg, campi); const o = (tabella === 'spazi' ? AG.spazi : AG.azioni || []).find(x => x.id === ogg.id); if (o && o !== ogg) Object.assign(o, campi); };
  const salva = async campi => {
    const prima = { punti: ogg.punti, link: ogg.link, luogo: ogg.luogo };
    localmente(campi);
    const { error } = await dbq('punti da trattare', supa.from(tabella).update(campi).eq('id', ogg.id));
    if (error) { localmente(prima); mostraToast('Non salvato: controlla la connessione e riprova.'); return false; }
    ridisegna();
    return true;
  };
  const coiPunti = p => ({ punti: p.length ? p : null });
  const su = (sel, fn) => blocco.querySelectorAll(sel).forEach(b => { b.onclick = () => fn(b); });
  su('[data-pt-apri]', () => { PUNTI_APERTI.add(ogg.id); ridisegna(); });
  su('[data-pt-link-apri]', () => { LINK_APERTI.add(ogg.id); ridisegna(); });
  su('[data-pt-spunta]', b => salva(coiPunti(A.spuntaPunto(A.puntiDi(ogg), Number(b.dataset.ptSpunta)))));
  su('[data-pt-togli]', async b => {
    const punti = A.puntiDi(ogg), i = Number(b.dataset.ptTogli), tolto = punti[i];
    if (await salva(coiPunti(A.togliPunto(punti, i)))) mostraToast('Punto tolto', () => salva(coiPunti(punti)));
    return tolto;
  });
  // il punto non trattato passa al «Da fare» di oggi, legato alla stessa persona o allo stesso gruppo (nota ✅ 025); con «Annulla» torna qui
  su('[data-pt-dafare]', async b => {
    const punti = A.puntiDi(ogg), i = Number(b.dataset.ptDafare), r = punti[i];
    const campi = A.campiLegame(A.legamePunti(ogg, tabella));
    if (!r || !campi) return;
    const ordine = (AG.cose || []).reduce((m, c) => Math.max(m, c.ordine || 0), 0) + 1;
    const { data, error } = await dbq('punto nel Da fare', supa.from('cose_da_fare').insert({ user_id: visto().id, testo: r.t, giorno: MB21Coda.oggiRoma(), scala: 'giorno', ordine, ...campi }).select('*, contatti(nome, categoria)').single());
    if (error) return mostraToast('Non messo nei Compiti: controlla la connessione e riprova.');
    if (data && data.id && AG.cose) AG.cose.push(data);
    await salva(coiPunti(A.togliPunto(punti, i)));
    mostraToast(`«${r.t}» è nei Compiti di oggi`, async () => {
      if (data && data.id) { await dbq('annulla punto nel Da fare', supa.from('cose_da_fare').delete().eq('id', data.id)); if (AG.cose) AG.cose = AG.cose.filter(c => c.id !== data.id); }
      salva(coiPunti(punti));
    });
  });
  blocco.querySelectorAll('form[data-pt-link]').forEach(form => {
    form.onsubmit = async ev => {
      ev.preventDefault();
      LINK_APERTI.delete(ogg.id);
      salva(A.doveDa(form.querySelector('input').value));   // link se è online, posto se dal vivo, vuoto toglie
    };
  });
  blocco.querySelectorAll('form[data-pt-nuovo]').forEach(form => {
    form.onsubmit = async ev => {
      ev.preventDefault();
      const nuovi = A.aggiungiPunto(A.puntiDi(ogg), form.querySelector('input').value);
      if (!nuovi) return;
      PUNTI_APERTI.add(ogg.id);
      if (await salva(coiPunti(nuovi))) { const c2 = el.querySelector(`[data-pt="${ogg.id}"] form[data-pt-nuovo] input`); if (c2) c2.focus(); }   // si continua col prossimo
    };
  });
}

// ── Impegni condivisi (nota Pagine 027, Ignazio 05/10) ──
// CHI ORGANIZZA: un appuntamento con un Partner che usa l'app si condivide con lui («Condividi con Laura», funzione `condividi_azione`); una serata
// Team/LdS/OPEN la condivide solo l'Admin con tutto il Team o con una Linea (campi `condiviso_con` · `linea_codice` di `spazi`). «Vedono anche i
// punti?» sì/no. Chi organizza vede i nomi e il conto delle risposte (`risposte_impegno`): «Partecipano 6 · Non possono 2 · Senza risposta 4»: due liste con i nomi, solo per lui.
// CHI RICEVE: l'impegno compare nella sua Agenda (impegni del giorno, Settimana, Timeline) con «da Ignazio», in sola lettura, con il link della
// chiamata e, se condivisi, i punti; risponde «Partecipo / Non posso» (tabella `impegni_risposte`). All'apertura dell'app un pop-up
// «Hai un nuovo appuntamento» per quelli non ancora visti. Niente avvisi push: l'avviso lo dà il suo calendario (funzione `calendario`).
const ricevutiDelGiornoMB = g => (vediTutti() ? [] : MB21Agenda.ricevutiDelGiorno(AG.ricevuti, g));
// Nota Pagine 195 (feedback di Ignazio 18/11: «gli appuntamenti inviati da [la partner] a cui partecipo nell'agenda giorno compaiono, in visione settimana no,
// verifica in tutte le sezioni»): la regola sola è quella del Giorno, ricevutiDelGiornoMB (tutti gli impegni ricevuti del giorno, qualunque risposta; «Non posso»
// più chiaro). Per i pallini (striscia, Mese, mesi piccoli, Anno) gli stessi impegni diventano finte azioni della categoria «Ricevuto», col loro colore.
const ricevutiPerPunti = lista => (vediTutti() ? [] : (lista || []).map(r => ({ id: 'ricevuto-' + r.origine + '-' + r.id, tipo_azione: 'Ricevuto', inizio: r.inizio, categoria: 'Ricevuto', _ricevuto: r })));
const conRicevuti = (azioni, ricevuti) => [...(azioni || []), ...ricevutiPerPunti(ricevuti)];
const giornoOraRicevuto = r => `${dataLunga(MB21Agenda.partiRoma(r.inizio).giorno)} · ${MB21Agenda.orario(r)}`;
// la riga nella card degli impegni e nell'elenco della settimana: pallino pieno grigio-blu, «da Ignazio» sotto, la risposta se c'è
function rigaRicevutoHtml(r) {
  const A = MB21Agenda;
  return `<button class="ag-imp ric-imp${r.risposta === 'non_ci_sono' ? ' noci' : ''}" data-ricevuto="${esc(A.chiaveRicevuto(r))}"><i></i><span>${esc(r.titolo)}<small>da ${esc(r.da_nome || '—')}${r.risposta ? ' · ' + esc(A.nomeRisposta(r.risposta)) : ' · nuovo'}</small></span><b>${esc(A.orario(r))}</b></button>`;
}
// i blocchi della Timeline, come gli spazi ma pieni e senza trascinamento
function ricevutiComeBlocchi(g) {
  return ricevutiDelGiornoMB(g).map(r => ({ id: 'ricevuto-' + r.origine + '-' + r.id, tipo_azione: 'Ricevuto', inizio: r.inizio, quando: r.inizio, fine: r.fine, testo: r.titolo, _ricevuto: r }));
}
const ricevutoDaChiave = k => (AG.ricevuti || []).find(r => MB21Agenda.chiaveRicevuto(r) === k);
// la risposta di chi riceve (visto, ci sono / non ci sono): una riga sola per persona e impegno, si riscrive intera
async function rispondiImpegno(r, risposta) {
  if (guardoUno()) return risposta ? !mentreGuardo() : true;   // né la risposta né il «visto» al suo posto
  const adesso = new Date().toISOString();
  const riga = { origine: r.origine, impegno_id: r.id, utente_id: visto().id, visto_il: r.visto_il || adesso, risposta: risposta || r.risposta || null, risposto_il: risposta ? adesso : null };
  const { error } = await dbq('risposta impegno', supa.from('impegni_risposte').upsert(riga, { onConflict: 'origine,impegno_id,utente_id' }));
  if (error) { mostraToast('Non salvato: controlla la connessione e riprova.'); return false; }
  r.visto_il = riga.visto_il; if (risposta) r.risposta = risposta;
  return true;
}
const puntiSolaLetturaHtml = r => {
  const punti = MB21Agenda.puntiDi(r);
  if (!punti.length) return '';
  // in sola lettura: niente cerchietti da spuntare (li spunta chi organizza; Ignazio 05/10: «non capisco questa card»): un elenco con • e ✓
  return `<div class="pt pt-lettura"><div class="pt-testa"><b>Punti da trattare</b><small>li spunta chi organizza</small></div>${punti.map(p => `<div class="pt-riga${p.fatto ? ' fatta' : ''}"><span class="pt-segno">${p.fatto ? '✓' : '•'}</span><span class="pt-testo">${testoConLink(p.t)}</span></div>`).join('')}</div>`;
};
// le due risposte; nel pop-up anche «Decido dopo» accanto (Ignazio 05/10): toglie la riga dal pop-up senza salvare niente, l'impegno resta «nuovo»
// nota 192 punto 2 (Ignazio 11/11, «A»): la risposta nella tendina (stesse chiavi e stesso attributo, quindi stessi tocchi e stesso salvataggio)
const rispostaBottoniHtml = (r, attr, conDopo) => `<div class="ric-risposta">${tendinaSceltaHtml([...MB21Agenda.RISPOSTE, ...(conDopo ? [['dopo', 'Decido dopo']] : [])], r.risposta || '', attr)}</div>`;
// Il foglio di un impegno ricevuto: cosa, da chi, quando, «Entra nella chiamata», i punti (sola lettura), «Partecipi? Partecipo / Non posso».
// Agenda P7 (Ignazio 23/10): è l'UNICO foglio dell'impegno ricevuto, dall'Agenda e all'apertura dell'app. `serie` (all'apertura): { pos, tot, poi }:
// in cima «Hai un nuovo appuntamento · 1 di 2», accanto alle risposte anche «Decido dopo»; «Decido dopo», la X o un tocco fuori non salvano niente
// e passano al prossimo (`poi`, chiamato mentre questo si chiude, così la fila dell'apertura aspetta la fine della serie); dopo la risposta non si
// ridisegna l'Agenda (la pagina sotto resta quella che era). Aprirlo lo segna visto, come prima: «nuovo» ora vuol dire «senza risposta».
function foglioRicevuto(r, serie) {
  const A = MB21Agenda;
  const velo = document.createElement('div');
  velo.className = 'velo';
  document.body.appendChild(velo);
  let chiuso = false;
  const chiudi = () => { if (chiuso) return; chiuso = true; velo.remove(); if (serie) serie.poi(); };
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  const disegna = () => {
    velo.innerHTML = `<div class="foglio alto ric-foglio">
      ${serie ? `<p class="ric-serie">Hai un nuovo appuntamento${serie.tot > 1 ? ` · ${serie.pos} di ${serie.tot}` : ''}</p>` : ''}
      <div class="testa-foglio"><h3>${esc(r.titolo)}</h3><button id="ri-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
      <p>${esc(giornoOraRicevuto(r))}</p>
      <div class="vn-aiuto">Te lo ha mandato <b>${esc(r.da_nome || '—')}</b>: sta nella tua Agenda e nel tuo calendario.</div>
      ${r.origine === 'spazio' ? percheHtml(MB21Perche.codiceRicevuto(r.tipo)) : percheHtml('ricevuto_azione', { nome: r.da_nome })}
      ${r.link ? `<a class="pt-link" href="${esc(r.link)}" target="_blank" rel="noopener">${ic('chiamata')} Entra nella chiamata</a>`
        : r.luogo ? `<a class="pt-link pt-luogo" href="${esc(A.linkMappa(r.luogo))}" target="_blank" rel="noopener">${ic('mappa')} ${esc(r.luogo)}</a>` : ''}
      ${puntiSolaLetturaHtml(r)}
      <div class="campo"><label>${A.conOspiti(r) ? 'Conferma della presenza' : 'Partecipi?'}</label>${rispostaBottoniHtml(r, 'data-ri-risposta', !!serie)}</div>
      ${ospitiHtml(r)}</div>`;
    velo.querySelector('#ri-x').onclick = chiudi;
    collegaTendine5(velo);   // nota 192: la risposta a tendina
    velo.querySelectorAll('[data-ri-risposta]').forEach(b => { b.onclick = async () => {
      const k = b.dataset.riRisposta;
      if (k === 'dopo') return chiudi();
      if (!(await rispondiImpegno(r, k))) return;
      // la SdS/OPEN (nota 047): con «Partecipo» il foglio resta aperto, per scrivere subito gli ospiti (nella serie la X porta al prossimo)
      if (A.conOspiti(r) && k === 'ci_sono') { if (r.ospiti === undefined) await leggiOspiti(r); if (!serie) mostraToast('Segnato: partecipi'); return disegna(); }
      if (serie) return chiudi();   // il messaggio è uno solo, alla fine della serie
      chiudi(); await apriAgenda(AG.giorno); mostraToast(k === 'ci_sono' ? 'Segnato: partecipi' : 'Segnato: non puoi');
    }; });
    collegaOspiti(velo, r, disegna);
  };
  disegna();
  if (!r.visto_il) rispondiImpegno(r, null);
  if (A.conOspiti(r)) leggiOspiti(r).then(() => { if (velo.isConnected) disegna(); });
}
// ── Gli ospiti della SdS/OPEN (nota Pagine 047, Ignazio 11/10/2026): chi partecipa scrive i nomi di chi porta, anche più tardi riaprendo
// la serata; stanno nella sua riga di `impegni_risposte` (campo `ospiti`). Stesso blocco nel foglio della serata e nel pop-up.
async function leggiOspiti(r) {
  if (r.ospiti) return r.ospiti;
  const { data, error } = await dbq('ospiti', supa.from('impegni_risposte').select('ospiti').eq('origine', r.origine).eq('impegno_id', r.id).eq('utente_id', visto().id).maybeSingle());
  r.ospiti = !error && data && Array.isArray(data.ospiti) ? data.ospiti : [];
  return r.ospiti;
}
function ospitiHtml(r) {
  if (!MB21Agenda.conOspiti(r) || r.risposta !== 'ci_sono') return '';
  const lista = r.ospiti || [];
  return `<div class="campo osp"><label>Ospiti${lista.length ? ` <small>${lista.length}</small>` : ''}</label>
    <div class="vn-aiuto">${esc(MB21Agenda.FRASE_OSPITI)}</div>
    ${lista.length ? `<div class="osp-nomi">${lista.map((n, i) => `<span class="sp-chip">${esc(n)}<button type="button" data-osp-togli="${i}" aria-label="Togli ${esc(n)}">${ic('chiudi')}</button></span>`).join('')}</div>` : ''}
    <div class="sp-nome-riga"><input data-osp-nome maxlength="60" autocomplete="off" placeholder="Nome e cognome dell'ospite"><button type="button" data-osp-ok>Aggiungi</button></div></div>`;
}
function collegaOspiti(el, r, ridisegna) {
  const salva = async lista => {
    if (mentreGuardo()) return;
    const prima = r.ospiti;
    r.ospiti = lista;
    const { error } = await dbq('salva ospiti', supa.from('impegni_risposte').update({ ospiti: lista }).eq('origine', r.origine).eq('impegno_id', r.id).eq('utente_id', visto().id));
    if (error) { r.ospiti = prima; mostraToast('Non salvato: controlla la connessione e riprova.'); }
    ridisegna();
  };
  const campo = el.querySelector('[data-osp-nome]');
  const aggiungi = () => {
    const lista = MB21Agenda.aggiungiOspite(r.ospiti, campo.value);
    if (lista.length === (r.ospiti || []).length) { campo.value = ''; return; }
    salva(lista);
  };
  const ok = el.querySelector('[data-osp-ok]');
  if (ok) ok.onclick = aggiungi;
  if (campo) campo.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); aggiungi(); } };
  el.querySelectorAll('[data-osp-togli]').forEach(b => { b.onclick = () => salva((r.ospiti || []).filter((_, i) => i !== Number(b.dataset.ospTogli))); });
}
// All'apertura dell'app (index.html, codaApertura): gli impegni ricevuti ancora senza risposta, da oggi in avanti, uno alla volta nello stesso
// foglio dell'Agenda (P7: prima un foglio a righe a parte). Alla fine un messaggio solo; se si è in Agenda, la si ridisegna. Mai con «Tutti».
async function controllaImpegniNuovi() {
  if (!ST.utente || !ST.utente.id || vediTutti()) return;
  const A = MB21Agenda, adesso = new Date();
  const { data, error } = await dbq('impegni nuovi', supa.rpc('impegni_ricevuti', { p_da: new Date(adesso.getTime() - 86400000).toISOString(), p_a: new Date(adesso.getTime() + 366 * 86400000).toISOString() }));
  if (error || !Array.isArray(data)) return;
  const nuovi = A.ricevutiNuovi(data, adesso.toISOString());
  let i = 0;
  const apri = () => foglioRicevuto(nuovi[i], { pos: i + 1, tot: nuovi.length, poi: () => {
    i++;
    if (i < nuovi.length) return apri();   // il prossimo si apre mentre si chiude questo
    const risposte = nuovi.map(r => r.risposta).filter(Boolean);
    if (risposte.length) mostraToast(risposte.every(x => x === 'ci_sono') ? 'Segnato: partecipi. Lo trovi in Agenda'
      : risposte.every(x => x === 'non_ci_sono') ? 'Segnato: non puoi' : 'Risposte segnate: le trovi in Agenda');
    if (risposte.length && ST.tab === 'agenda') apriAgenda(AG.giorno);
  } });
  if (nuovi.length) apri();
}
// ── Nota Pagine 107 (Ignazio 27/10, «sì così», poi «sì così» al riquadro unico): un solo «Condividi con [nome]» nel foglio dell'appuntamento ──
// «Come ▾»: Nell'app MB21 (condividi_azione: la trova nella sua Agenda e nel suo calendario; solo un Partner, finché non è condiviso) · Telegram · WhatsApp
// (solo con il telefono della scheda); per Telegram e WhatsApp «Cosa aggiungo? ▾» (anche più di una: Dove, Note, Punti da trattare; i punti a scelta ogni
// volta) e il testo già scritto (tipo, giorno, ora e durata sempre); un tasto solo, «Condividi». WhatsApp apre la chat con il testo; Telegram non lo
// permette verso una persona: il testo si copia e si apre la sua chat (apriTelegramCon, admin.js, come per gli inviti). Già condiviso nell'app: la riga con la
// risposta e «Non condividere più». Le scelte scendono come nel modulo (note 105-107). Niente dati nuovi.
const MODI_CONDIVIDI = [['app', 'Nell\'app MB21', 'la trova nella sua Agenda e nel suo calendario'], ['telegram', 'Telegram', 'il messaggio già scritto: lo incolli nella sua chat'],
  ['whatsapp', 'WhatsApp', 'il messaggio già scritto nella sua chat']];
function testoAppuntamento(e, cosa) {
  const A = MB21Agenda, nome = String((e.contatti && e.contatti.nome) || '').trim().split(/\s+/)[0];
  const righe = [`Ciao${nome ? ' ' + nome : ''}! Ti confermo il nostro appuntamento:`, `📅 ${e.modalita || e.tipo_azione} · ${dataLunga(A.partiRoma(e.inizio).giorno)}, ${A.orario(e)}`];
  if (cosa.has('dove') && (e.link || e.luogo)) righe.push(`📍 Dove: ${e.link || e.luogo}`);
  if (cosa.has('note') && e.note) righe.push(`📝 Note: ${e.note}`);
  if (cosa.has('punti') && (e.punti || []).length) righe.push('✅ Punti da trattare:', ...e.punti.map(p => `• ${p.t}`));
  return righe.join('\n');
}
// Chi usa davvero MB21 (Ignazio 27/10: «la usano solo io e una partner»): utente_del_contatto, cioè un utente con l'accesso attivo, collegato alla scheda o con il
// suo codice. Una lettura per persona e per sessione; «Nell'app MB21» (e «la trova nella sua Agenda e nel suo calendario») compare solo per loro.
const USA_APP = new Map(), USA_APP_SI = new Set();
function usaLApp(contattoId) {
  if (!contattoId) return Promise.resolve(false);
  if (!USA_APP.has(contattoId)) USA_APP.set(contattoId, Promise.resolve(dbq('usa l\'app', supa.rpc('utente_del_contatto', { p_contatto: contattoId })))
    .then(r => { const si = !!(r && !r.error && r.data); if (si) USA_APP_SI.add(contattoId); return si; }, () => false));
  return USA_APP.get(contattoId);
}
// `preset` (dal Salva del modulo, foglioCondividi): { come, cosa } scelti nel modulo
function collegaCondividi(el, e, preset) {
  const posto = el.querySelector(`[data-condividi="${e.id}"]`);
  if (!posto) return;
  const A = MB21Agenda, tel = numeroDaChiamare(e.contatti && e.contatti.telefono), partner = A.puoCondividereAzione(e);
  // nota 201: un appuntamento con un Partner condiviso non vuol dire più che il Partner usa l'app (può essere «Manda anche a» l'altro utente): lo dice
  // solo utente_del_contatto (usaLApp, una lettura per persona e per sessione)
  const voci = [['dove', 'Dove', !!(e.link || e.luogo)], ['note', 'Note', !!e.note], ['punti', 'Punti da trattare', !!(e.punti || []).length]].filter(v => v[2]);
  const st = { cosa: preset && preset.cosa ? new Set(preset.cosa) : new Set(voci.filter(v => v[0] !== 'punti').map(v => v[0])), come: (preset && preset.come) || null, aperta: null, risposte: null, di: undefined };
  let app = partner && USA_APP_SI.has(e.contatto_id);
  if (partner && !app && !USA_APP.has(e.contatto_id)) usaLApp(e.contatto_id).then(si => { if (si) { app = true; if (!preset) st.come = null; disegna(); } });
  if (!tel && !app && !partner) { posto.innerHTML = ''; return; }   // né chi usa l'app né un numero con il prefisso: niente da condividere
  const tendina = (nome, testo, righe) => `<div class="campo"><label>${nome === 'come' ? 'Come' : 'Cosa aggiungo?'}</label><button type="button" class="sel5${st.aperta === nome ? ' aperto' : ''}" data-condividi-apri="${nome}">${testo}<em>${st.aperta === nome ? '⌃' : '▾'}</em></button>
    ${st.aperta === nome ? `<div class="ag-scelte tendina5">${righe}</div>` : ''}</div>`;
  const disegna = () => {
    if (!tel && !app) { posto.innerHTML = ''; return; }   // un Partner che non usa l'app e senza telefono: niente
    if (st.di !== e.condiviso_con) { st.di = e.condiviso_con; st.risposte = null; }   // condiviso o tolto: la risposta si rilegge
    const modi = MODI_CONDIVIDI.filter(([k]) => (k === 'app' ? app && !e.condiviso_con : !!tel));
    if (!modi.some(x => x[0] === st.come)) st.come = (modi[0] || [])[0] || null;
    const nome = esc(nomePersona(e)), modo = MODI_CONDIVIDI.find(x => x[0] === st.come);
    const sunto = voci.filter(v => st.cosa.has(v[0])).map(v => v[1]).join(' · ');
    const stato = !app && !SENZA_APP.has(e.id) ? '' : e.condiviso_con
      ? `<div class="pt-testa"><b>Condiviso con ${nome}</b>${puntiCondivisi() ? `<small>${e.punti_condivisi ? 'vede anche i punti' : 'senza i punti'}</small>` : ''}</div>
        <div class="cd-risposte" data-cd-risposte>${st.risposte == null ? '…' : st.risposte}</div>
        <div class="pt-comandi">${puntiCondivisi() ? `<button type="button" class="link" data-cd-punti="${e.punti_condivisi ? '0' : '1'}">${e.punti_condivisi ? 'Nascondi i punti' : 'Fai vedere i punti'}</button>` : ''}<button type="button" class="link" data-cd-togli>Non condividere più</button></div>`
      : SENZA_APP.has(e.id) ? `<div class="pt-testa"><b>${nome} non usa ancora MB21</b></div><div class="pt-comandi"><button type="button" class="link" data-cd-invita>${ic('invito')} Invitalo nell'app</button></div>` : '';
    posto.innerHTML = `<div class="riquadro mc-g manda5 cd"${partner ? ` data-cd="${esc(e.id)}"` : ''}><b>Condividi con ${nome}</b>${stato}
      ${modi.length ? tendina('come', `<b>${esc(modo[1])}</b>`, modi.map(([k, n, sotto]) => `<button type="button" data-condividi-come="${k}" class="${k === st.come ? 'scelto' : ''}"><span>${esc(n)}<small>${esc(sotto)}</small></span>${k === st.come ? '<b>✓</b>' : ''}</button>`).join('')) : ''}
      ${st.come && st.come !== 'app' && voci.length ? tendina('cosa', sunto ? `<b>${esc(sunto)}</b>` : '<small>Niente</small>', voci.map(v => `<button type="button" data-condividi-cosa="${v[0]}" class="${st.cosa.has(v[0]) ? 'scelto' : ''}"><span>${v[1]}</span>${st.cosa.has(v[0]) ? '<b>✓</b>' : ''}</button>`).join('')) : ''}
      ${st.come ? `<button type="button" class="primario" ${st.come === 'app' ? 'data-cd-con' : 'data-condividi-via'}>${ic(st.come === 'app' ? 'condividi' : st.come)} Condividi</button>` : ''}</div>`;
    posto.querySelectorAll('[data-condividi-apri]').forEach(b => { b.onclick = () => { st.aperta = st.aperta === b.dataset.condividiApri ? null : b.dataset.condividiApri; disegna(); }; });
    posto.querySelectorAll('[data-condividi-come]').forEach(b => { b.onclick = () => { st.come = b.dataset.condividiCome; st.aperta = null; disegna(); }; });
    posto.querySelectorAll('[data-condividi-cosa]').forEach(b => { b.onclick = () => { const k = b.dataset.condividiCosa; if (st.cosa.has(k)) st.cosa.delete(k); else st.cosa.add(k); disegna(); }; });   // più di una: resta aperta
    const via = posto.querySelector('[data-condividi-via]');
    if (via) via.onclick = () => {
      const testo = testoAppuntamento(e, st.cosa);
      if (st.come === 'whatsapp') apriFuori(MB21Lista.linkWhatsApp(tel, testo, sulComputer()), 'whatsapp');   // nota 251: sul computer il programma WhatsApp
      else apriTelegramCon(tel, testo);
    };
    if (partner) legaCondivisioneAzione(posto, e, disegna, st);   // condiviso o tolto: si ridisegna il riquadro (la lista dell'Agenda la aggiorna «localmente»)
  };
  disegna();
}

// ── Nota Pagine 194 (feedback di Ignazio 17/11: «deve poter spuntare … anche da mettere nel mio calendario e quindi da poter essere accettato da me»;
// «l'app la usiamo solo io e [la partner]»): un appuntamento con un prospect o un cliente (che non può riceverlo: condividi_azione è solo per un Partner con l'app)
// si manda anche all'altro utente con l'app della stessa linea, sponsor o sponsorizzato diretto (funzioni nuove altro_in_linea e condividi_azione_con).
// Stesso campo condiviso_con: chi riceve lo trova in Agenda e nel calendario e risponde «Partecipi?». Una persona sola per appuntamento. Una lettura per sessione.
const ALTRO_LINEA = { letto: null, v: null };
function altroInLinea() {
  if (!ALTRO_LINEA.letto) ALTRO_LINEA.letto = Promise.resolve(dbq('altro in linea', supa.rpc('altro_in_linea')))
    .then(r => { ALTRO_LINEA.v = (r && !r.error && Array.isArray(r.data) && r.data[0]) || null; return ALTRO_LINEA.v; }, () => null);
  return ALTRO_LINEA.letto;
}
// Nota Pagine 201 (Ignazio 28/11: «la possibilità di condividere con [la partner] qualsiasi tipologia di appuntamento con qualsiasi tipo di persona»): anche
// con un Partner. Non quando la persona dell'appuntamento usa l'app (con due soli utenti è l'altro stesso): lì c'è già «Condividi con» nell'app, niente doppione.
const puoMandareAnche = e => !!e && !!e.contatto_id && e.tipo_azione !== 'Contatto' && !e.data_scelta && !(MB21Agenda.puoCondividereAzione(e) && USA_APP_SI.has(e.contatto_id));
async function collegaMandaAnche(el, e) {
  const posto = el.querySelector(`[data-anche="${e.id}"]`);
  if (!posto || !puoMandareAnche(e) || (typeof guardoAltri === 'function' && guardoAltri())) return;
  if (MB21Agenda.puoCondividereAzione(e)) await usaLApp(e.contatto_id);   // nota 201: un Partner con l'app ha «Condividi con» nell'app
  const altro = await altroInLinea();
  if (!altro || !puoMandareAnche(e) || (e.condiviso_con && e.condiviso_con !== altro.id)) { posto.innerHTML = ''; return; }
  const nome = esc(altro.nome);
  const disegna = () => {
    const mandato = e.condiviso_con === altro.id;
    posto.innerHTML = `<div class="riquadro mc-g manda5 cd"><b>${mandato ? `Mandato anche a ${nome}` : `Manda anche a ${nome}`}</b>
      ${mandato ? `<div class="cd-risposte" data-cd-risposte>…</div><div class="pt-comandi"><button type="button" class="link" data-anche="togli">Non mandarlo più</button></div>`
        : `<p class="na5-aiuto" style="margin:4px 0 8px">Lo trova nella sua Agenda e nel suo calendario e ti dice se partecipa.</p><button type="button" class="primario" data-anche="manda">${ic('condividi')} Manda a ${nome}</button>`}</div>`;
    posto.querySelectorAll('button[data-anche]').forEach(b => { b.onclick = () => manda(b.getAttribute('data-anche') === 'manda'); });
    if (mandato) mostraRisposte(posto, 'azione', e.id, e);
  };
  const manda = async si => {
    const { data, error } = await dbq('manda anche', supa.rpc('condividi_azione_con', { p_azione: e.id, p_utente: si ? altro.id : null }));
    if (error || !data || data.esito !== 'ok') return mostraToast(data && data.esito === 'gia_condiviso' ? 'È già condiviso con un\'altra persona' : 'Non salvato: controlla la connessione e riprova.');
    const campi = { condiviso_con: si ? altro.id : null, punti_condivisi: false };
    Object.assign(e, campi); const o = (AG.azioni || []).find(x => x.id === e.id); if (o && o !== e) Object.assign(o, campi);
    disegna();
    mostraToast(si ? `Mandato a ${altro.nome}: lo trova nella sua Agenda` : `Non più mandato a ${altro.nome}`);
  };
  disegna();
}

// ── chi organizza: il riquadro «Condividi» ──
// Note 103 e 104 (Ignazio 27/10): i punti non si condividono più (PUNTI_CONDIVISI in index.html): via «Vede anche i punti?» e «Fai vedere i punti»
const puntiCondivisi = () => typeof PUNTI_CONDIVISI !== 'undefined' && PUNTI_CONDIVISI;
const nomePersona = e => (e.contatti && e.contatti.nome) || 'la persona';
const SENZA_APP = new Set();   // le azioni la cui persona non usa ancora MB21 (lo dice `condividi_azione`): si scrive e si offre l'invito (Ignazio 05/10)
// le risposte di chi riceve, scritte a parole con i nomi (si leggono dopo, senza fermare il disegno)
// `azione` (nota 077): l'appuntamento, per la stessa regola delle Conferme (rispostaValida): «Non può» data prima dell'ultimo «Sposta» è da ridare
async function mostraRisposte(el, origine, id, azione) {
  const A = MB21Agenda, dove = el.querySelector('[data-cd-risposte]');
  if (!dove) return;
  const { data, error } = await dbq('risposte impegno', supa.rpc('risposte_impegno', { p_origine: origine, p_id: id }));
  if (error || !Array.isArray(data)) { dove.innerHTML = ''; return; }
  const n = A.nomiPerRisposta(data), c = A.contoRisposte(data);
  if (origine === 'azione') { dove.innerHTML = data.length ? `${esc(data[0].nome)}: <b>${esc(A.nomeRispostaDiLui(azione ? A.rispostaValida(data[0], azione) : data[0].risposta))}</b>` : ''; return; }
  // due liste con i nomi (Ignazio 05/10): chi partecipa e chi non può; sotto, piccolo, chi non ha risposto
  const gruppo = (titolo, nomi, cl) => `<div class="${cl}"><b>${esc(titolo)} ${nomi.length}</b>${nomi.length ? ': ' + esc(nomi.join(', ')) : ''}</div>`;
  // gli ospiti (nota 047): chi organizza legge le righe di tutti (regola di accesso dell'Admin); se non si leggono, i nomi restano senza
  const o = await dbq('ospiti della serata', supa.from('impegni_risposte').select('utente_id, ospiti').eq('origine', 'spazio').eq('impegno_id', id).not('ospiti', 'is', null));
  const di = Object.fromEntries((!o.error && Array.isArray(o.data) ? o.data : []).map(x => [x.utente_id, x.ospiti || []]));
  const osp = A.ospitiPerChiOrganizza(data, di);
  if (osp.totale) n.ci_sono = osp.nomi;
  dove.innerHTML = `${osp.totale ? `<div class="cd-si"><b>Ospiti ${osp.totale}</b></div>` : ''}${gruppo('Partecipano', n.ci_sono, 'cd-si')}${gruppo('Non possono', n.non_ci_sono, 'cd-no')}${gruppo('Senza risposta', n.senza, 'cd-senza')}`; void c;
}
// Dopo il Salva del modulo (nota 107, Ignazio 27/10: «salva e poi apre subito i messaggi da mandare, uno per persona»): il foglio con lo stesso riquadro
// «Condividi con [nome]» per ogni persona a cui va un messaggio, con «Come» e «Cosa aggiungo?» già scelti nel modulo: un tocco su «Condividi» per persona
// (il telefono vuole un tocco per ogni chat che si apre). `azioni` = [{ ...riga dell'appuntamento, id, contatti: { nome, categoria, telefono }, come }].
function foglioCondividi(azioni, cosa) {
  if (!azioni || !azioni.length) return;
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto mc"><div class="mc-testa"><span class="ts-pastiglia">${ic('condividi')}</span><div><small>Appuntamento salvato</small><b>Manda il messaggio</b></div><button id="fc-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
    <p class="na5-aiuto" style="margin:12px 4px 0">${azioni.length === 1 ? 'Tocca «Condividi»: si apre la sua chat.' : 'Tocca «Condividi» per ognuno: si apre la sua chat.'}</p>
    ${azioni.map(e => `<div data-condividi="${esc(e.id)}"></div>`).join('')}
    <div class="mc-fondo"><button class="primario" id="fc-fatto" style="grid-column: 1 / -1; width: 100%">Fatto</button></div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.querySelector('#fc-x').onclick = chiudi;
  velo.querySelector('#fc-fatto').onclick = chiudi;
  for (const e of azioni) collegaCondividi(velo, e, { come: e.come, cosa });
}
// i tocchi della condivisione nell'app, dentro il riquadro unico (nota 107): `st.risposte` tiene la risposta letta, così aprire una scelta non la rilegge
function legaCondivisioneAzione(el, e, ridisegna, st) {
  const blocco = el.querySelector(`[data-cd="${e.id}"]`);
  if (!blocco) return;
  const localmente = campi => { Object.assign(e, campi); const o = (AG.azioni || []).find(x => x.id === e.id); if (o && o !== e) Object.assign(o, campi); };
  const chiama = async (con, punti, toast) => {
    const { data, error } = await dbq('condividi azione', supa.rpc('condividi_azione', { p_azione: e.id, p_con: con, p_punti: punti }));
    const r = data || {};
    if (error || !r.esito) return mostraToast('Non salvato: controlla la connessione e riprova.');
    if (r.esito === 'non_usa_app') { SENZA_APP.add(e.id); ridisegna(); return mostraToast(`${nomePersona(e)} non usa ancora MB21: puoi invitarlo nell'app`); }
    SENZA_APP.delete(e.id);
    if (r.esito === 'se_stesso') return mostraToast('Questo appuntamento è con te stesso');
    if (r.esito !== 'ok') return mostraToast('Non è un tuo appuntamento');
    localmente(con ? { condiviso_con: r.utente || e.condiviso_con, punti_condivisi: !!punti } : { condiviso_con: null, punti_condivisi: false });
    ridisegna();
    if (toast) mostraToast(toast);
  };
  const su = (sel, fn) => blocco.querySelectorAll(sel).forEach(b => { b.onclick = () => fn(b); });
  su('[data-cd-con]', () => chiama(true, false, `Condiviso con ${nomePersona(e)}: lo trova nella sua Agenda e nel suo calendario`));
  su('[data-cd-punti]', b => chiama(true, b.dataset.cdPunti === '1', b.dataset.cdPunti === '1' ? `${nomePersona(e)} vede anche i punti` : 'I punti restano solo tuoi'));
  su('[data-cd-togli]', () => chiama(false, false, 'Non più condiviso'));
  // il link per registrarsi (lo stesso della scheda: foglioLinkInvito, cantiere 32)
  su('[data-cd-invita]', () => foglioLinkInvito({ da: visto().id, nome: nomePersona(e), telefono: e.contatti && e.contatti.telefono }));
  if (e.condiviso_con && st.risposte == null) mostraRisposte(blocco, 'azione', e.id, e).then(() => { const d = blocco.querySelector('[data-cd-risposte]'); if (d) st.risposte = d.innerHTML; });
}
// la serata di gruppo (solo l'Admin): con chi, la Linea (uno dei suoi frontali, da `squadra`), i punti sì/no, le risposte con i nomi
function condivisioneSpazioHtml(s) {
  const A = MB21Agenda;
  if (!CONDIVIDI_SPAZI || !A.puoCondividereSpazio(s, eAdmin())) return '';   // nota 173: negli incontri di gruppo niente «Condividi con»
  const con = s.condiviso_con || '';
  if (!CONDIVISIONE_LINEE) {
    // P5b (Ignazio 23/10): «Nessuno» e una pastiglia per ognuna delle persone del gruppo che usano l'app; le serate già mandate si leggono con le
    // parole nuove: «la riceve: [nome]» (il nome dal codice salvato) o, per una mandata a tutto il Team, i nomi di chi usa l'app
    const persone = personeAppDelGruppo();
    const nomeDi = c => (persone.find(p => p.partner_id === c) || {}).nome
      || (AG.ramo && typeof MB21Mappa !== 'undefined' ? MB21Mappa.nomeLeggibile((AG.ramo.squadra.find(x => x.partner_id === c) || {}).nome || '') : '') || 'una persona';
    const chi = con === 'team' ? persone.map(p => p.nome).join(', ') || 'chi usa l\'app' : con === 'linea' ? nomeDi(s.linea_codice) : '';
    return `<div class="cd" data-cd="${esc(s.id)}"><div class="pt-testa"><b>Condividi con</b>${con ? `<small>la riceve: ${esc(chi)}${s.punti_condivisi && puntiCondivisi() ? ' · vede i punti' : ''}</small>` : ''}</div>
    <div class="ag-scelte"><button type="button" data-cd-con="" class="${con ? '' : 'scelto'}">Nessuno</button>${persone.map(p => `<button type="button" data-cd-persona="${esc(p.partner_id)}" class="${con === 'linea' && s.linea_codice === p.partner_id ? 'scelto' : ''}">${esc(p.nome)}</button>`).join('')}</div>
    ${con && puntiCondivisi() ? `<div class="campo"><label>Vede anche i punti?</label><div class="ag-scelte"><button type="button" data-cd-punti="1" class="${s.punti_condivisi ? 'scelto' : ''}">Sì</button><button type="button" data-cd-punti="0" class="${s.punti_condivisi ? '' : 'scelto'}">No</button></div></div><div class="cd-risposte" data-cd-risposte>…</div>` : ''}</div>`;
  }
  const frontali = AG.frontali || [];
  // nota 005: il codice salvato può essere di una persona dentro la Linea: la Linea è il suo frontale
  const frontale = !s.linea_codice || frontali.some(f => f.partner_id === s.linea_codice) || !AG.ramo ? s.linea_codice
    : A.frontaleDi(AG.ramo.squadra, s.linea_codice, ST.utente.partner_id) || s.linea_codice;
  return `<div class="cd" data-cd="${esc(s.id)}"><div class="pt-testa"><b>Condividi con</b>${con ? `<small>${con === 'team' ? 'tutto il Team' : 'una Linea'}${s.punti_condivisi && puntiCondivisi() ? ' · vedono i punti' : ''}</small>` : ''}</div>
    <div class="ag-scelte">${A.CONDIVISIONI_SPAZIO.map(([k, n]) => `<button type="button" data-cd-con="${k}" class="${con === k ? 'scelto' : ''}">${esc(n)}</button>`).join('')}</div>
    ${con === 'linea' ? `<div class="campo"><label>Quale Linea? <small>una delle tue Prime Linee</small></label><div class="ag-scelte">${frontali.length ? frontali.map(f => `<button type="button" data-cd-linea="${esc(f.partner_id)}" class="${frontale === f.partner_id ? 'scelto' : ''}">${esc(f.nome)}</button>`).join('') : '<span class="vn-aiuto">Nessuna Prima Linea nella Mappa.</span>'}</div></div>${frontale && AG.ramo ? parteLineaHtml(frontale, s.linea_codice, AG.ramo.squadra) : ''}` : ''}
    ${con && puntiCondivisi() ? `<div class="campo"><label>Vedono anche i punti?</label><div class="ag-scelte"><button type="button" data-cd-punti="1" class="${s.punti_condivisi ? 'scelto' : ''}">Sì</button><button type="button" data-cd-punti="0" class="${s.punti_condivisi ? '' : 'scelto'}">No</button></div></div><div class="cd-risposte" data-cd-risposte>…</div>` : ''}</div>`;
}
function collegaCondivisioneSpazio(el, s, ridisegna) {
  const blocco = el.querySelector(`[data-cd="${s.id}"]`);
  if (!blocco) return;
  const salva = async campi => {
    const prima = { condiviso_con: s.condiviso_con, linea_codice: s.linea_codice, punti_condivisi: s.punti_condivisi };
    Object.assign(s, campi);
    const { error } = await dbq('condividi spazio', supa.from('spazi').update(campi).eq('id', s.id));
    if (error) { Object.assign(s, prima); return mostraToast('Non salvato: controlla la connessione e riprova.'); }
    ridisegna();
  };
  const su = (sel, fn) => blocco.querySelectorAll(sel).forEach(b => { b.onclick = () => fn(b); });
  su('[data-cd-con]', b => { const k = b.dataset.cdCon || null; if (k !== (s.condiviso_con || null)) salva({ condiviso_con: k, linea_codice: k === 'linea' ? s.linea_codice || null : null, punti_condivisi: k && puntiCondivisi() ? !!s.punti_condivisi : false }); });
  su('[data-cd-linea]', b => salva({ linea_codice: b.dataset.cdLinea }));
  su('[data-cd-persona]', b => salva({ condiviso_con: 'linea', linea_codice: b.dataset.cdPersona, punti_condivisi: puntiCondivisi() && !!s.punti_condivisi }));   // P5b: a una persona con l'app
  // nota 005: una persona dentro la Linea (lei e chi sta sotto); di nuovo, o il frontale, per tutta la Linea
  su('[data-parte]', b => {
    const frontale = (AG.frontali || []).some(f => f.partner_id === s.linea_codice) ? s.linea_codice : MB21Agenda.frontaleDi(AG.ramo.squadra, s.linea_codice, ST.utente.partner_id) || s.linea_codice;
    salva({ linea_codice: parteDopoTocco(frontale, s.linea_codice, b.dataset.parte) || frontale });
  });
  if ((s.condiviso_con === 'linea' || !CONDIVISIONE_LINEE) && AG.ramo === undefined) caricaRamoApp().then(() => { if (AG.ramo) ridisegna(); });   // la Mappa (e chi ha l'app), letta una volta
  su('[data-cd-punti]', b => salva({ punti_condivisi: b.dataset.cdPunti === '1' }));
  if (s.condiviso_con) mostraRisposte(blocco, 'spazio', s.id);
}
// i frontali dell'Admin (per «Una Linea»): si leggono una volta, dalla Mappa (`squadra`, chi ha come sponsor il suo codice)
async function caricaFrontali() {
  if (!CONDIVISIONE_LINEE || AG.frontali !== undefined || !eAdmin() || !ST.utente || !ST.utente.partner_id) return;   // P5b: con l'interruttore spento non serve
  const { data, error } = await letta('frontali', 'frontali', () => supa.from('squadra').select('partner_id, nome').eq('sponsor_id', ST.utente.partner_id).order('nome'));   // da MB Plan arriva con apri_agenda()
  // i nomi come nella Mappa, «Ignazio Fiorito» (il file Amway li ha «FIORITO, IGNAZIO», a volte in minuscolo; Ignazio 05/10)
  const leggibile = n => (typeof MB21Mappa !== 'undefined' ? MB21Mappa.nomeLeggibile(n) : n);
  AG.frontali = error || !Array.isArray(data) ? [] : data.map(f => ({ ...f, nome: leggibile(f.nome) })).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
}

// Il Team e chi ha l'app, per «Senza l'app» nel modulo della serata (Ignazio 05/10 sera): due letture piccole, una volta per sessione, solo l'Admin
// quando sceglie Team o Linea. `AG.ramo` = { squadra: [{partner_id, sponsor_id, nome, telefono}], conApp: [codici Amway degli utenti attivi] }.
async function caricaRamoApp() {
  if (AG.ramo !== undefined || !eAdmin() || !ST.utente || !ST.utente.partner_id) return;
  AG.ramo = null;   // in lettura: non si rilegge se il modulo ridisegna
  const [sq, ut] = await Promise.all([
    dbq('squadra per l\'invito', supa.from('squadra').select('partner_id, sponsor_id, nome, telefono')),
    dbq('utenti con l\'app', supa.from('utenti').select('partner_id, nome_cognome').not('partner_id', 'is', null).is('eliminato_il', null).eq('accesso_attivo', true)),
  ]);
  AG.ramo = sq.error || ut.error || !Array.isArray(sq.data) || !Array.isArray(ut.data) ? undefined
    : { squadra: sq.data, conApp: ut.data.map(u => u.partner_id), utenti: ut.data };   // P5b: anche i nomi, per «Condividi con»
}
// P5b (Ignazio 23/10): a chi si può mandare una serata: le persone del gruppo che usano l'app (MB21Agenda.personeConApp, nomi dai dati). Vuoto finché
// caricaRamoApp non ha letto (si legge al primo bisogno, solo l'Admin).
function personeAppDelGruppo() {
  const r = AG.ramo;
  return r && r.utenti && ST.utente ? MB21Agenda.personeConApp(r.squadra, r.utenti, ST.utente.partner_id) : [];
}
// Il dentro di un impegno (ospite, note, come contattarlo, esiti, comandi): lo stesso nell'elenco, quando la riga
// si apre, e nel foglio che sale dal basso toccando un blocco nella griglia (cantiere 37: un posto solo).
function extraEvento(e) {
  const A = MB21Agenda;
  const richiamo = e.tipo_azione === 'Contatto' && !!e.data_scelta;   // dato dalla coda: si guarda, non si chiude qui
  // «Fissa appuntamento» solo dopo PM Fissato / Appuntamento; un «Richiamare» si sposta (Ignazio 23/09: con «Fissa» nasceva
  // una seconda telefonata alla stessa persona lo stesso giorno). Sposta porta con sé anche il giorno in cui torna in coda.
  const fasi = richiamo ? [] : A.fasiPer(e.categoria, e.tipo_azione, e.modalita);
  // prima dell'appuntamento (ancora da fare, o un richiamo dalla coda): il promemoria del coach, «Ti eri detto…» (cantiere 42)
  const ricordo = richiamo || !e.esito ? ricordoHtml(e.contatto_id, e.contatti && e.contatti.nome) : '';
  // la prima telefonata a una persona mai chiamata: la riga di preparazione, la stessa della coda (cantiere 48)
  // … e prima di una Presentazione (Consulenza PRD) ancora da fare, il consiglio di prepararla (regola 4 del coach, nota Azioni 020)
  const prima = !richiamo && !e.esito && e.tipo_azione === 'Contatto' && (!e.modalita || e.modalita === 'Telefonata') ? preparaChiamataHtml(e.contatto_id) : richiamo ? '' : preparaPresentazioneHtml(e);
  // «Su cosa lavorate» solo se l'appuntamento non ha i punti da trattare (dal 05/10 i passi toccati sono già righe dei punti)
  const suCosa = !richiamo && Array.isArray(e.su_cosa) && e.su_cosa.length && !A.puntiDi(e).length ? `<div class="note-ev">Su cosa lavorate: ${esc(e.su_cosa.map(A.nomePasso).join(' · '))}</div>` : '';
  return `${ricordo}${prima}${suCosa}${e.ospite ? `<div class="note-ev">Ospite: ${esc(e.ospite)}</div>` : ''}
      ${e.note ? `<div class="note-ev">${testoConLink(e.note)}</div>` : ''}
      ${richiamo ? '' : puntiHtml(e, 'azioni')}
      ${contattaHtml(e.contatti && e.contatti.telefono)}
      ${richiamo ? `<div class="note-ev">Dalla coda: ${esc(e.esito || '')}</div>`
        : fasi.length ? bloccoEsiti(e, e.contatti ? e.contatti.categoria : null)
        : `<div class="note-ev">Nessun esito previsto per ${esc(e.categoria ? MB21Lista.nomeCategoria(e.categoria) : 'questa categoria')} · ${esc(e.tipo_azione)}</div>`}
      ${richiamo ? '' : `<div data-condividi="${esc(e.id)}"></div><div data-anche="${esc(e.id)}"></div>`}
      ${comandiTendina([
        ...(MB21Agenda.eConsegna(e) ? [] /* nota 051 (Ignazio 12/10): la consegna si sposta solo con «Sposta la consegna», che cambia anche la vendita */
          /* nota 105 (Ignazio 27/10): pochi comandi, Modifica per primo (dentro si aggiungono le persone e si cambia tutto) */
          : [['cmd', 'modifica', 'modifica', 'Modifica'], richiamo && e.esito !== 'Richiamare' ? ['cmd', 'fissa', 'piu', 'Fissa appuntamento'] : ['cmd', 'sposta', 'orario', 'Sposta']]),
        ...(richiamo ? [] : [['cmd', 'elimina', 'elimina', 'Elimina']])])}
      <div class="ag-comandi"><button data-cmd="contatto">${ic('persona')} Apri contatto</button></div>`;
}
// Nota 116 (Ignazio 28/10: «creiamo tendina anche per modifica, sposta, elimina… apri contatto rimane»): i comandi in una tendina (tendina5Html,
// index.html), chiusa con il titolo «Modifiche» (nota 121, Ignazio 28/10: «cambiamo in Modifiche», cestino accanto a Elimina); dentro gli stessi bottoni (`data-cmd` nel foglio, `data-fi-cmd` nell'incontro). Voce = [attr, valore, icona, nome].
function comandiTendina(voci) {
  if (!voci.length) return '';
  return `<div class="cmd5">${tendina5Html('<small>Modifiche</small>',
    voci.map(([attr, v, icona, nome]) => `<button type="button" data-${attr}="${v}"${v === 'elimina' ? ' class="pericolo"' : ''}><span>${icona ? ic(icona) : ''}${esc(nome)}</span></button>`).join(''))}</div>`;
}

function eventoAgenda(e, opz) {
  const A = MB21Agenda;
  const r = A.riga(e, opz);
  const aperta = AG.aperta === e.id;
  const [inizio, fine] = A.orario(e).split('–');
  const extra = aperta ? `<div class="extra">${extraEvento(e)}</div>` : '';
  return `<div class="ag-evento" data-evento="${esc(e.id)}">
    <div class="ora">${esc(inizio)}${fine ? `<small>${esc(fine)}</small>` : ''}</div>
    <div class="barra-tipo ${classeCat(e.contatti && e.contatti.categoria)}"></div>
    <div class="dentro"><button class="apri"><div class="t">${esc(r.titolo)}</div><div class="s">${escIcone(r.sotto)}</div>${e.portatoNome ? `<div class="s">${rigaPortato(e.portatoNome)}</div>` : ''}</button>${extra}</div>
  </div>`;
}

// Il foglio che sale dal basso toccando un blocco nella griglia: dentro c'è esattamente quello che c'è
// nell'elenco quando la riga si apre. Dando un esito il foglio si toglie di mezzo e, se il passo dopo
// serve ancora (il PM «Fatto» che aspetta il risultato), si riapre da solo.
// Nota Pagine 109 (Ignazio 28/10, «la proposta è ok»): il foglio di un incontro con più persone. Una riga per persona con il suo esito (toccandola si apre il
// suo foglio, con gli esiti di sempre); «Fatto per tutti» dove il passo «Fatto» è lo stesso per tutti (il Piano Marketing: MB21Agenda.fattoDi);
// «Condividi con» uno per persona (lo stesso riquadro di sempre); Modifica · Sposta · Elimina valgono per tutto l'incontro.
function incontroDi(e) {
  const A = MB21Agenda, g = A.partiRoma(e.quando || e.inizio).giorno, visti = new Set(), tutti = [];
  for (const x of [...A.eventiDelGiorno(AG.azioni || [], g), ...A.eventiDelGiorno(AG.passati || [], g)]) if (!visti.has(x.id)) { visti.add(x.id); tutti.push(x); }
  return A.incontri(tutti).find(x => x._persone && x._persone.some(p => p.id === e.id)) || null;
}
function foglioIncontro(inc) {
  const A = MB21Agenda, persone = inc._persone, opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() }, r = A.riga(inc, opz);
  const cat = (inc.contatti && inc.contatti.categoria) || inc.categoria, giorno = A.partiRoma(inc.quando || inc.inizio).giorno, fase = A.fattoDi(inc.tipo_azione);
  const velo = document.createElement('div');
  velo.className = 'velo';
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  const senza = persone.filter(p => !p.esito);
  velo.innerHTML = `<div class="foglio alto ${classeCat(cat)}">
    <div class="testa-foglio"><h3>${esc(`${inc.modalita || inc.tipo_azione} · ${persone.length} persone`)}</h3><button id="fi-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
    <p>${esc(dataLunga(giorno))} · ${esc(A.orario(inc))} · ${escIcone(r.sotto)}</p>
    <div class="riquadro mc-g fi-persone"><b class="fi-tit">Com'è andato, per ognuno</b>
      ${persone.map(p => { const c = (p.contatti && p.contatti.categoria) || p.categoria, nome = (p.contatti && p.contatti.nome) || '—';
        return `<button type="button" class="fi-persona ${classeCat(c)}" data-fi-persona="${esc(p.id)}"><span class="ts-pastiglia">${esc(iniziali(nome))}</span><span><b>${esc(nome)}</b><small>${esc(c ? MB21Lista.nomeCategoria(c) : '')}</small></span>${p.esito ? `<em class="fi-esito">${ic('fatto')} ${esc(A.nomePasso(p.esito))}</em>` : '<em>Esito ›</em>'}</button>`; }).join('')}
      ${fase && senza.length > 1 ? `<button type="button" class="primario fi-tutti" data-fi-tutti>Fatto per tutti</button>` : ''}</div>
    ${persone.map(p => `<div data-condividi="${esc(p.id)}"></div>`).join('')}
    ${comandiTendina([['fi-cmd', 'modifica', 'modifica', 'Modifica'], ['fi-cmd', 'sposta', 'orario', 'Sposta'], ['fi-cmd', 'elimina', 'elimina', 'Elimina']])}
    <p class="na5-aiuto">Modifica ed Elimina valgono per tutto l'incontro; Sposta, per chi non ha ancora l'esito. Per aprire una persona, tocca il suo nome.</p></div>`;
  velo.querySelector('#fi-x').onclick = chiudi;
  collegaTendine5(velo);   // nota 116: Modifica · Sposta · Elimina a tendina
  velo.querySelectorAll('[data-fi-persona]').forEach(b => { b.onclick = () => { const p = persone.find(x => x.id === b.dataset.fiPersona); chiudi(); foglioEvento({ ...p, quando: p.quando || p.inizio }, true); }; });
  const tutti = velo.querySelector('[data-fi-tutti]');
  if (tutti) tutti.onclick = async () => {   // lo stesso «Fatto» di ogni persona, una dopo l'altra (senza il prossimo appuntamento: per un PM viene dopo il risultato)
    if (soloGuardo()) return;
    chiudi();
    for (const p of senza) await chiudiAppuntamento({ ...p, categoria: p.categoria || (p.contatti && p.contatti.categoria) }, fase, { dopo: async () => {}, senzaProssimo: true, testo: 'Fatto' });
    await apriAgenda(giorno);
  };
  for (const p of persone) collegaCondividi(velo, { ...p, quando: p.quando || p.inizio });
  velo.querySelectorAll('[data-fi-cmd]').forEach(b => { b.onclick = () => {
    chiudi();
    if (b.dataset.fiCmd === 'modifica') return foglioAzione(persone[0].id, { ritorno: null, dopo: () => apriAgenda() });   // Modifica sa già chi è nello stesso incontro (nota 105)
    if (b.dataset.fiCmd === 'sposta') return spostaAppuntamento(inc, async g => { AG.aperta = null; await apriAgenda(g); });
    return eliminaAppuntamento(inc);
  }; });
}
function foglioEvento(e, solo) {
  const A = MB21Agenda;
  // nota 109: un appuntamento con più persone si apre nel foglio dell'incontro; `solo` = il foglio di una persona, aperto da lì
  if (!solo && e.tipo_azione && e.tipo_azione !== 'Contatto') {
    const inc = e._persone && e._persone.length > 1 ? e : incontroDi(e);
    if (inc && inc._persone.length > 1) return foglioIncontro(inc);
  }
  const opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const r = A.riga(e, opz);
  const cat = (e.contatti && e.contatti.categoria) || e.categoria;
  const giorno = A.partiRoma(e.quando || e.inizio).giorno;
  const velo = document.createElement('div');
  velo.className = 'velo';
  document.body.appendChild(velo);
  // Nota Pagine 217 (Ignazio 29/11/2026, modello Woday: l'appuntamento si porta dietro i suoi compiti): se un compito della persona cambia qui,
  // chiudendo il foglio l'Agenda dietro si rilegge (i Compiti del giorno la mostrano)
  let compitiCambiati = false;
  const chiudi = () => { velo.remove(); if (compitiCambiati) apriAgenda(AG.giorno); };
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  // toccando un esito il foglio sparisce subito: il resto del flusso (prossimo appuntamento, vendita…) trova la scena libera
  velo.addEventListener('click', ev => { if (ev.target.closest('[data-esito]')) velo.style.display = 'none'; }, true);
  // il foglio si ridisegna sul posto quando cambiano i punti da trattare (nota 026)
  const disegna = () => {
    velo.innerHTML = `<div class="foglio alto ${classeCat(cat)}">
      <div class="testa-foglio"><h3>${esc(r.titolo)}</h3><button id="fe-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
      <p>${esc(dataLunga(giorno))} · ${esc(A.orario(e))} · ${escIcone(r.sotto)}</p>
      ${e.contatto_id ? `<div class="posto-prompt" data-prompt-posto="${esc(e.contatto_id)}"></div>` : ''}
      ${extraEvento(e)}
      ${feedbackEventoHtml(e)}
      ${e.contatto_id ? `<div class="fe-compiti"><h4>Compiti di ${esc((e.contatti && e.contatti.nome) || 'questa persona')}</h4><div id="fe-cose"></div></div>` : ''}</div>`;
    velo.querySelector('#fe-x').onclick = chiudi;
    // nota 238: la riga «Prompt» della scheda, uguale, sotto data e ora (Prospect e Partner)
    if (typeof mettiRigaPrompt === 'function') mettiRigaPrompt(velo.querySelector('[data-prompt-posto]'), e.contatto_id, cat);
    const fb = velo.querySelector('#fe-feedback');   // nota 219: il feedback dell'appuntamento chiuso
    if (fb) fb.onclick = async () => { const t = await foglioFeedback(e); if (t !== null) disegna(); };
    compitiEvento();
    collegaComandiEvento(velo, e, async () => {
      chiudi();
      await apriAgenda(giorno);
      const agg = AG.azioni.find(x => x.id === e.id);   // se manca un passo (PM «Fatto» → risultato) si riapre
      if (agg && A.esitoDaDare(agg, FATTO_APERTO.has(e.id))) foglioEvento({ ...agg, quando: e.quando }, solo);   // nota 144: regola condivisa con la scheda
    }, disegna);
  };
  // Nota 217: i compiti aperti della persona (e quelli fatti oggi) con la spunta e «+ Un compito» già legato a lei: lo stesso pezzo della scheda
  // della Lista e di «Prossimo» in Oggi (cosePersonaHtml), una lettura piccola all'apertura del foglio
  const compitiEvento = () => {
    const posto = velo.querySelector('#fe-cose');
    if (!posto || typeof cosePersonaHtml !== 'function') return;
    cosePersonaHtml({ id: e.contatto_id, user_id: e.user_id || visto().id }, { posto, dentro: true, ancora: () => velo.isConnected,
      ridisegna: async () => { compitiCambiati = true; compitiEvento(); } });
  };
  disegna();
}

const dataLunga = g => new Date(g + 'T12:00:00Z').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

// Esiti e comandi di un impegno: gli stessi nell'elenco e nel foglio della griglia. `dopo()` ridisegna chi l'ha aperto;
// `ridisegna()` (facoltativo) rifà solo il pezzo mostrato quando cambiano i punti da trattare (nell'elenco basta disegnaAgenda).
function collegaComandiEvento(el, e, dopo, ridisegna) {
  const A = MB21Agenda;
  const giorno = A.partiRoma(e.quando || e.inizio).giorno;
  collegaEsiti(el, e, { nome: e.contatti ? e.contatti.nome : '', categoria: e.contatti ? e.contatti.categoria : e.categoria }, dopo);
  collegaPunti(el, e, 'azioni', ridisegna || disegnaAgenda);
  collegaCondividi(el, e);   // nota 107: un riquadro solo «Condividi con [nome]»
  collegaMandaAnche(el, e);   // note 194 e 201: «Manda anche a [l'altro della linea]», per un appuntamento con qualsiasi persona
  el.querySelectorAll('[data-cmd]').forEach(b => {
    b.onclick = () => {
      const chiudiFoglio = () => { const v = b.closest('.velo'); if (v) v.remove(); };
      if (b.dataset.cmd === 'sposta') { chiudiFoglio(); return spostaAppuntamento(e, async g => { AG.aperta = e.id; await apriAgenda(g); }); }
      if (b.dataset.cmd === 'modifica') { chiudiFoglio(); return foglioAzione(e.id, { ritorno: null, dopo: () => apriAgenda() }); }
      if (b.dataset.cmd === 'elimina') { chiudiFoglio(); return eliminaAppuntamento(e); }
      if (b.dataset.cmd === 'contatto') { chiudiFoglio(); return apriContattoDa(e.contatto_id); }
      if (b.dataset.cmd === 'fissa') { chiudiFoglio(); return nuovoAppuntamento({ giorno, ora: A.partiRoma(e.quando).ora, contatto: { id: e.contatto_id, ...e.contatti }, saltaId: e.id }); }   // l'avviso «a quest'ora hai già» non conta il richiamo stesso
    };
  });
}

function collegaAgenda(eventi) {
  const A = MB21Agenda;
  const su = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  su('ag-oggi', () => apriAgenda(MB21Coda.oggiRoma()));
  su('ag-vedi-tutto', () => { AG.tutteLeCose = true; apriAgenda(AG.giorno); });
  su('ag-prima', () => apriAgenda(A.spostaGiorno(AG.giorno, -7)));
  su('ag-dopo', () => apriAgenda(A.spostaGiorno(AG.giorno, 7)));
  collegaPartnerSelect();
  su('ag-nuovo', foglioAggiungi);   // nota 005: un solo ingresso, a livelli
  su('ag-cerca', foglioCercaAgenda);   // v5: la lente della testata (nota 098)
  collegaSezioni(app);   // nota 218: la barra delle sezioni (o le pastiglie) e «Cerca… ⌘K»
  // v5 (testaAgendaV5): «‹ Oggi», il feedback, Giorno · Settimana · Mese · Anno (cambiaVista, come dal menu)
  su('ag-torna', () => vaiSezione('oggi'));   // «La rotta»: da una sezione si torna al Giorno di oggi
  su('v5-indietro', () => { ST.tab = 'oggi'; LS.ritorno = null; vaiAlPrimoLivello(); mostraTab(); window.scrollTo(0, 0); });
  su('o5-feedback', () => foglioSegnala());
  app.querySelectorAll('[data-a5-modo]').forEach(b => { b.onclick = () => {   // v5: Elenco · Timeline (Giorno e Settimana)
    try { localStorage.setItem(CHIAVE_MODO_PROGRAMMA, b.dataset.a5Modo); } catch (e) {}
    AG.portato = null; disegnaAgenda();
  }; });
  app.querySelectorAll('[data-v5-scala]').forEach(b => { b.onclick = () => { if (b.dataset.v5Scala !== AG.vista) cambiaVista(b.dataset.v5Scala); }; });
  app.querySelectorAll('.ag-impegni [data-spazio], .mb-crono [data-spazio]').forEach(b => { b.onclick = () => foglioSpazio(b.dataset.spazio); });
  app.querySelectorAll('.ag-impegni [data-ricevuto], .mb-crono [data-ricevuto]').forEach(b => { b.onclick = () => { const r = ricevutoDaChiave(b.dataset.ricevuto); if (r) foglioRicevuto(r); }; });
  su('ag-chi-sento', () => { ST.tab = 'oggi'; ST.vaiA = 'oggi'; mostraTab(); });   // P2: dritto all'elenco unico «Chi sento oggi?»
  collegaCompleanni();
  su('ag-in-coda', codaDelGiorno);
  app.querySelectorAll('.ag-so-giorno .ag-so[data-so]').forEach(b => { b.onclick = () => foglioAzione(b.dataset.so, { ritorno: null, dopo: () => apriAgenda() }); });   // Ignazio 28/11/2026
  const scegli = document.getElementById('ag-scegli');
  if (scegli) scegli.onchange = () => { if (scegli.value) apriAgenda(scegli.value); };
  // P4: sul computer (Arc, Chrome) il clic sul campo data invisibile non apre il calendario: lo si apre a mano; sul telefono la ruota si apre da sé
  if (scegli && typeof window !== 'undefined' && !('ontouchstart' in window)) scegli.addEventListener('click', () => { try { if (scegli.showPicker) scegli.showPicker(); } catch (e) {} });
  app.querySelectorAll('.ag-giorno').forEach(b => {
    b.onclick = () => { AG.aperta = null; AG.portato = null; apriAgenda(b.dataset.giorno); };
  });
  // La striscia dei giorni si scorre col dito: a sinistra la settimana dopo, a destra quella prima
  // (Ignazio 21/09: «non per forza cliccare solo le frecce»). Le frecce restano, per il computer.
  const striscia = app.querySelector('.ag-settimana');
  if (striscia) {
    let x0 = null, y0 = null, scorso = 0;
    striscia.addEventListener('touchstart', ev => { const t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    striscia.addEventListener('touchend', ev => {
      if (x0 == null) return;
      const t = ev.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) < 45 || Math.abs(dy) > Math.abs(dx)) return;   // un tocco, o un dito che va su e giù: non è uno scorrimento
      scorso = Date.now();
      AG.aperta = null; AG.portato = null;
      apriAgenda(A.spostaGiorno(AG.giorno, dx < 0 ? 7 : -7));
    }, { passive: true });
    // dopo uno scorrimento il dito è partito da un giorno: quel tocco non deve aprirlo
    striscia.addEventListener('click', ev => { if (Date.now() - scorso < 400) { ev.preventDefault(); ev.stopPropagation(); } }, true);
    // Sul computer lo stesso gesto con due dita sul trackpad. Un gesto = una settimana: il trackpad continua
    // a mandare movimento per inerzia anche dopo che le dita si sono alzate, e prima scorreva via di settimane
    // (Ignazio 21/09). Quindi: ci vuole un movimento deciso, e finché gli eventi arrivano attaccati è sempre
    // lo stesso gesto, già usato. Si riparte quando il trackpad sta fermo un quarto di secondo.
    let quanto = 0, ultimoTocco = 0, giaUsato = false;
    striscia.addEventListener('wheel', ev => {
      if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;   // sta scorrendo la pagina su e giù
      ev.preventDefault();
      const adesso = Date.now();
      if (adesso - ultimoTocco > 250) { quanto = 0; giaUsato = false; }   // gesto nuovo
      ultimoTocco = adesso;
      if (giaUsato) return;                                              // la coda dello stesso gesto non conta
      quanto += ev.deltaX;
      if (Math.abs(quanto) < 140) return;
      giaUsato = true;
      AG.aperta = null; AG.portato = null;
      apriAgenda(A.spostaGiorno(AG.giorno, quanto > 0 ? 7 : -7));
    }, { passive: false });
  }
  su('ag-vai-ora', () => { AG.portato = null; portaInVista(true); });
  su('ag-cronologia', () => foglioCronologia(eventi, { mioId: vediTutti() ? null : visto().id, admin: eAdmin() }));
  // la card degli impegni: una riga apre il foglio dell'impegno
  app.querySelectorAll('.ag-imp').forEach(b => {
    const e = eventi.find(x => x.id === b.dataset.evento);
    if (e) b.onclick = () => { AG.aperta = e.id; foglioEvento(e); };
  });
  collegaGriglia(app, eventi);
  // Vista settimana: un blocco porta al suo giorno e lo apre, una colonna vuota porta a quel giorno
  app.querySelectorAll('.ag-sev').forEach(b => {
    b.onclick = async () => {
      const g = b.dataset.giorno, id = b.dataset.evento;
      AG.vista = 'giorno'; AG.aperta = id; AG.portato = null;
      await apriAgenda(g);
      const e = AG.azioni.find(x => x.id === id);
      if (e) foglioEvento(A.eventiDelGiorno([e], g)[0] || e);
    };
  });
  app.querySelectorAll('[data-vai]').forEach(b => {
    b.onclick = () => { AG.vista = 'giorno'; AG.portato = null; AG.aperta = null; apriAgenda(b.dataset.vai); };
  });
  // Vista elenco: la riga si apre sul posto, come prima
  app.querySelectorAll('.ag-evento').forEach(el => {
    const e = eventi.find(x => x.id === el.dataset.evento);
    if (!e) return;
    el.querySelector('.apri').onclick = () => { AG.aperta = AG.aperta === e.id ? null : e.id; disegnaAgenda(); };
    collegaComandiEvento(el, e, () => apriAgenda());
  });
}

// ── «Modello appuntamenti settimanale» (Ignazio 27/09) ──────────────────────
// Gli spazi della settimana preparati prima, senza persona (tabella `spazi`, logica in spazi.js): «Prepara la settimana»
// nella vista Settimana chiede quanti Piani Marketing e quante Consulenze prodotti, poi per ognuno il giorno e l'ora libera;
// la SdS/OPEN si mette da sola il lunedì alle 21:30. Nella Timeline sono blocchi tratteggiati «da riempire» che si trascinano;
// toccandoli: «Metti un nome» (diventa l'appuntamento), «Cambia giorno e ora», «Togli». Il nome si mette anche dalla scheda:
// il foglio «Nuovo appuntamento» propone gli spazi liberi dello stesso tipo. Per ora solo l'Admin, come i Progetti.
// dal 28/09 per tutti (Ignazio: «dobbiamo pubblicare a tutti»); prima solo l'Admin. Con «Tutti» no: sono personali
const vediSpazi = () => typeof MB21Spazi !== 'undefined' && !vediTutti();
const spaziDelGiorno = g => (vediSpazi() ? MB21Spazi.delGiorno(AG.spazi, g) : []);
// Piani e Consulenze col colore del loro tipo; gli incontri di gruppo (SdS/OPEN, Team, LdS) col colore degli Appuntamenti
const coloreSpazio = tipo => (MB21Spazi.daRiempire(tipo) ? MB21Agenda.COLORI[tipo] : tipo === 'Telefonate' ? 'var(--az-contatto)' : 'var(--az-appuntamento)');   // nota 168: le telefonate col colore dei contatti
// col nome della serata (Team e LdS, nota 022) sotto resta il tipo; senza nome come sempre
const sottoSpazio = s => (MB21Spazi.daRiempire(s.tipo) ? 'da riempire · tocca per mettere un nome' : MB21Spazi.PERSONE_DOPO[s.tipo] ? 'tocca per aggiungere persone' : MB21Spazi.titolo(s) !== MB21Spazi.nome(s.tipo) ? `${MB21Spazi.nome(s.tipo)} · ${MB21Spazi.TIPI[s.tipo].sotto}` : MB21Spazi.TIPI[s.tipo].sotto);
const giornoBreve = g => `${MB21Agenda.GIORNI_SETTIMANA[MB21Agenda.giornoSettimana(g) - 1]} ${Number(g.slice(8))}`;
// la riga nella card degli impegni e nell'elenco della settimana
function rigaSpazioHtml(s) {
  const o = MB21Spazi.orario(s);
  return `<button class="ag-imp sp-imp" data-spazio="${esc(s.id)}" style="--tinta:${coloreSpazio(s.tipo)}"><i></i><span>${esc(MB21Spazi.titolo(s))}<small>${esc(sottoSpazio(s))}</small></span><b>${o.ora}–${o.fine}</b></button>`;
}
// i blocchi della Timeline: come le cose da fare con l'ora (tratteggiati, si trascinano), ma col colore del tipo
function spaziComeBlocchi(g) {
  return spaziDelGiorno(g).map(s => ({ id: 'spazio-' + s.id, tipo_azione: 'Spazio', inizio: s.inizio, quando: s.inizio,
    fine: new Date(Date.parse(s.inizio) + (s.durata || 60) * 60000).toISOString(), testo: MB21Spazi.titolo(s), _spazio: s }));
}

// ── Un solo ingresso per aggiungere (nota Pagine 005, Ignazio 06/10/2026; Agenda P5, Ignazio 23/10/2026: un foglio solo, via «Con chi?») ──
// Il «+» in alto e «Aggiungi» nella card «Programma della settimana» aprono lo stesso foglio «Cosa vuoi aggiungere?», con tre voci che aprono
// subito il loro modulo: «Programmare la settimana» (preparaSettimana) · «Appuntamento» (nuovoAppuntamento; fino al 28/10 «… con una persona», nota 115) · «Serata con il Team
// o una Linea» (il modulo con «Tutto il Team» già scelto; la Linea si sceglie lì). La terza la vede solo chi può (puoSerataTeam, index.html).
// `voci`: { k, icona, titolo, sotto, tinta }; risolve la `k` scelta, 'indietro' o null
function foglioStrade(titolo, sotto, voci, conIndietro, sopra = '') {   // `sopra`: html tra il sottotitolo e le voci (nota 184: gli impegni del giorno)
  return new Promise(risolvi => {
    const velo = document.createElement('div');
    velo.className = 'velo';
    velo.innerHTML = `<div class="foglio mc strade">${conIndietro ? `<button class="link st-indietro" id="st-indietro">‹ ${esc(conIndietro)}</button>` : ''}<h3>${esc(titolo)}</h3><p>${esc(sotto)}</p>${sopra}
      ${voci.map(v => `<button type="button" class="strada" data-strada="${esc(v.k)}"><span class="st-tondo" style="--tinta:${v.tinta}">${ic(v.icona)}</span><span class="st-testo"><b>${esc(v.titolo)}</b><small>${esc(v.sotto)}</small></span><em>›</em></button>`).join('')}
      <button class="link" id="st-no">Annulla</button></div>`;
    document.body.appendChild(velo);
    const fine = v => { velo.remove(); risolvi(v); };
    velo.onclick = e => { if (e.target === velo) fine(null); };
    velo.querySelector('#st-no').onclick = () => fine(null);
    const ind = velo.querySelector('#st-indietro'); if (ind) ind.onclick = () => fine('indietro');
    velo.querySelectorAll('[data-strada]').forEach(b => { b.onclick = () => fine(b.dataset.strada); });
  });
}
// Nota Pagine 184: gli impegni di un giorno per il foglio del «+» — appuntamenti (con i richiami e le telefonate programmate), spazi e impegni ricevuti.
// Se il giorno è tra quelli già letti dall'Agenda (la settimana e la griglia del mese) si prendono da lì, senza letture; se no (l'Anno) si leggono
// solo per quel giorno, con le stesse richieste dell'Agenda. Torna { ev, spazi, ricevuti } oppure null se la lettura non riesce.
async function impegniDelGiorno(g) {
  const A = MB21Agenda;
  if (AG.lettiDa && g >= AG.lettiDa && g < AG.lettiA) return { ev: A.incontri(A.eventiDelGiorno(AG.azioni, g)), spazi: spaziDelGiorno(g), ricevuti: ricevutiDelGiornoMB(g) };
  const da = A.isoDaRoma(g, '00:00'), a = A.isoDaRoma(A.spostaGiorno(g, 1), '00:00'), ids = idVisti();
  const [app1, ric, sp, rc] = await Promise.all([
    dbq('impegni del giorno', supa.from('azioni').select(CAMPI_AZIONE).in('user_id', ids).neq('tipo_azione', 'Contatto').gte('inizio', da).lt('inizio', a)),
    dbq('contatti del giorno', supa.from('azioni').select(CAMPI_AZIONE).in('user_id', ids).eq('tipo_azione', 'Contatto')
      .or(`and(data_scelta.gte."${da}",data_scelta.lt."${a}"),and(data_scelta.is.null,completata.eq.false,inizio.gte."${da}",inizio.lt."${a}")`)),
    vediSpazi() ? dbq('spazi del giorno', supa.from('spazi').select('*').eq('user_id', visto().id).gte('inizio', da).lt('inizio', a).order('inizio')) : null,
    vediTutti() ? null : dbq('impegni ricevuti del giorno', chiediRicevuti(da, a)),
  ]);
  if ([app1, ric].some(r => !r || r.error)) return null;
  const azioni = A.azioniAgenda([...app1.data, ...ric.data]);
  return { ev: A.incontri(A.eventiDelGiorno(azioni, g)), spazi: sp && !sp.error ? MB21Spazi.delGiorno(sp.data, g) : [],
    ricevuti: rc && !rc.error && Array.isArray(rc.data) ? A.ricevutiDelGiorno(rc.data, g) : [] };
}
// in ordine di ora: «10:00 Piano Marketing · Nome», con le righe dell'elenco della Settimana (rigaSsEvento, rigaSsSpazio, rigaSsRicevuto)
function impegniFoglioHtml(imp) {
  if (!imp) return `<div class="st-impegni"><span class="ss-libera">Non riesco a leggere gli impegni di questo giorno: «Apri il giorno» li mostra.</span></div>`;
  const A = MB21Agenda, opz = { mioId: vediTutti() ? null : visto().id, admin: eAdmin() };
  const righe = [...imp.ev.map(e => ({ ora: A.orario(e).split('–')[0], h: rigaSsEvento(e, opz) })),
    ...imp.spazi.map(x => ({ ora: MB21Spazi.orario(x).ora, h: rigaSsSpazio(x) })),
    ...imp.ricevuti.map(x => ({ ora: A.orario(x).split('–')[0], h: rigaSsRicevuto(x) }))].sort((x, y) => (x.ora < y.ora ? -1 : x.ora > y.ora ? 1 : 0));
  return `<div class="st-impegni">${righe.length ? righe.map(r => r.h).join('') : '<span class="ss-libera">Giornata libera</span>'}</div>`;
}
// Nota Pagine 183 (Ignazio 04/11: «che spunti la stessa scheda, stessa cosa che c'è quando tocchi il +»; «la stessa possibilità… nella schermata settimana,
// nella schermata mese e nella schermata anno»): una funzione sola per il «+» e per i tocchi su Giorno, Settimana (`da` = { giorno, ora }) e Mese
// (`da` = { giorno }, senza ora: il modulo propone l'ora come dal «+» e la si cambia). Il sottotitolo dice il giorno (e l'ora) toccati; Appuntamento e
// Serata partono da lì; «Programmare la settimana» apre la settimana del giorno toccato.
async function foglioAggiungi(da) {
  if (vediTutti()) return mostraToast('Con «Tutti» scegli prima il partner nel Partner Select');
  const A = MB21Agenda, lun = AG.settimana[0], dom = AG.settimana[6], mese = g => A.titoloMese(g).toLowerCase();
  const toccato = !!(da && typeof da.giorno === 'string' && da.giorno);   // dal «+» arriva l'evento del clic, non un giorno
  const quando = toccato ? { giorno: da.giorno, ...(da.ora ? { ora: da.ora } : {}) } : { giorno: AG.giorno };
  if (eAdmin() && !CONDIVISIONE_LINEE && AG.ramo === undefined) await caricaRamoApp();   // P5b: per sapere a chi si può mandare (una lettura)
  const persone = personeAppDelGruppo(), nomi = persone.map(p => p.nome).join(', ');
  // nota 184 (Ignazio 04/11: «se non si apre la pagina o quantomeno si vedono gli appuntamenti già fatti, diventa complicato rendersi conto»): da un giorno
  // del Mese o dell'Anno, in cima gli impegni già fissati quel giorno (le righe dell'elenco della Settimana), o «Giornata libera»
  const sopra = toccato && !quando.ora ? impegniFoglioHtml(await impegniDelGiorno(quando.giorno)) : '';
  if (toccato && quando.ora && da.durata > 0) quando.durata = da.durata;   // Woday fase 4: trascinato sul vuoto, inizio e fine
  const fineTr = quando.durata ? A.daMinuti(Math.min(1440, A.inMinuti(quando.ora) + quando.durata)) : null;
  const k = await foglioStrade('Cosa vuoi aggiungere?', toccato ? `${dataLunga(quando.giorno)}${quando.ora ? (fineTr ? ` dalle ${quando.ora} alle ${fineTr}` : ` alle ${quando.ora}`) : ''}`
    : `Settimana ${A.numeroSettimana(lun)} · ${Number(lun.slice(8))} ${lun.slice(5, 7) === dom.slice(5, 7) ? '' : mese(lun) + ' '}– ${Number(dom.slice(8))} ${mese(dom)}`, [
    { k: 'settimana', icona: 'scala-settimana', tinta: 'var(--mb-programma, #2c4a7c)', titolo: 'Programmare la settimana', sotto: 'Piani Marketing, Consulenze e incontri della settimana' },
    { k: 'persona', icona: 'persona', tinta: 'var(--cat-partner)', titolo: 'Appuntamento', sotto: 'Piano Marketing, Consulenza, Appuntamento, Telefonata… con un nome della tua lista' },
    ...(senzaLinguette() ? [{ k: 'cosa', icona: 'fatto', tinta: '#1F7A30', titolo: 'Un compito', sotto: 'Si scrive nei «Compiti» della pagina che stai guardando' }] : []),
    ...(puoSerataTeam() && (CONDIVISIONE_LINEE || (typeof SERATA_DA_MANDARE !== 'undefined' && SERATA_DA_MANDARE)) ? [CONDIVISIONE_LINEE ? { k: 'team', icona: 'squadra', tinta: 'var(--gr-crescita)', titolo: 'Serata con il Team o una Linea', sotto: 'La trovano nella loro Agenda' }
      : { k: 'manda', icona: 'squadra', tinta: 'var(--gr-crescita)', titolo: 'Serata da mandare', sotto: `${persone.length === 1 ? 'La riceve' : 'La ricevono'}: ${nomi}` }] : []),
    // nota 183 (Ignazio 04/11, «A»): da un giorno del Mese o dell'Anno (toccato, senza ora) in fondo «Apri il giorno ›»; dal «+» e dalle Timeline no
    ...(toccato && !quando.ora ? [{ k: 'giorno', icona: 'agenda', tinta: 'var(--testo-soft)', titolo: 'Apri il giorno', sotto: dataLunga(quando.giorno) }] : [])], undefined, sopra);
  if (!k) return;
  if (k === 'giorno') { AG.vista = 'giorno'; AG.aperta = null; AG.portato = null; return apriAgenda(quando.giorno); }
  if (k === 'settimana') {
    if (!AG.settimana.includes(quando.giorno)) { AG.vista = 'settimana'; AG.aperta = null; AG.portato = null; await apriAgenda(quando.giorno); }   // dal Mese: quella settimana
    return preparaSettimana();
  }
  if (k === 'cosa') return apriCampoCosa();
  if (k === 'manda') return nuovoAppuntamento({ ...quando, condividi: 'linea' });   // P5b: la persona è già scelta se è una sola
  return nuovoAppuntamento({ ...quando, ...(k === 'team' ? { condividi: 'team' } : {}) });   // con `durata` se trascinato (Woday fase 4)
}

// «Una cosa da fare» dal «+» (v5, nota 098): apre il campo di sempre del Da fare della vista che si guarda (nel Giorno «+ Una cosa da fare»).
// Nota Pagine 223 (Ignazio 29/11/2026, sulla sezione Compiti: «se si clicca sul + e compito non si apre nulla»): prima cercava solo il campo con la scala
// della vista, che nelle sezioni nuove (nota 218) e nei Giorni non c'è. Ora: in Compiti il campo della colonna «Oggi», in Abitudini «+ Un'abitudine»;
// dove la vista non ha un campo (Giorni, Prossimi 7 giorni, Feedback, Da chiudere, Tag) un foglio piccolo con il campo di sempre (foglioNuovoCompito).
// Giorno, Settimana, Mese e Anno come prima.
// Seguito (Ignazio 29/11, dopo la foto: il campo si apriva nella colonna «Oggi» ma «non si apre nulla»: senza foglio né data non si notava; «si»):
// anche in Compiti il foglio «Nuovo compito» con «Quando», un compito di oggi. I «+ Un compito» dentro le colonne restano come sono.
function apriCampoCosa() {
  if (AG.vista === 'compiti') return foglioNuovoCompito(MB21Coda.oggiRoma());
  if (AG.vista === 'giorno') { AG.cosaAperta = AG.giorno; disegnaAgenda(); }
  const sel = AG.vista === 'abitudini' ? '.ab-nuova input' : `.ag-cosa-nuova[data-scala="${AG.vista || 'giorno'}"] input`;
  const campo = app.querySelector(sel);
  if (campo) { if (campo.scrollIntoView) campo.scrollIntoView({ block: 'center' }); campo.focus(); return; }
  if (AG.vista === 'abitudini') return;   // le abitudini si stanno leggendo (o si guarda soltanto): il campo arriva con loro
  foglioNuovoCompito(vistaSezione() ? MB21Coda.oggiRoma() : AG.giorno);
}
// Il foglio piccolo del «+ Compito» (nota 223): lo stesso campo «Nuovo compito…» con «Tipo ▾» (nuovaCosaHtml, aggiungiCosa), un compito del `giorno`
// (nei Giorni il primo giorno guardato, nelle sezioni oggi). Seguito (Ignazio 29/11, sulla foto: «deve avere la possibilità di mettere una data quando
// svolgere il compito»): «Quando» con Oggi · Domani e il campo data per gli altri giorni, già sul giorno proposto. Salvato, si chiude e la pagina si ridisegna.
function foglioNuovoCompito(giorno) {
  const A = MB21Agenda, oggi = MB21Coda.oggiRoma(), domani = A.spostaGiorno(oggi, 1);
  let scelto = giorno;
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio"><div class="testa-foglio"><h3>Nuovo compito</h3><button id="nc-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
    <div class="ag-foglio">${nuovaCosaHtml('giorno', MB21Agenda.SEGNAPOSTO_COMPITO)}</div>
    <div class="campo" style="margin-top:12px"><label>Quando <small id="nc-quando-dice"></small></label>
      <div class="ag-scelte" id="nc-quando"><button type="button" data-g="${oggi}">Oggi</button><button type="button" data-g="${domani}">Domani</button></div>
      <input type="date" id="nc-data" value="${scelto}" aria-label="Un altro giorno" style="margin-top:8px"></div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('#nc-x').onclick = chiudi;
  collegaLegamiNuova(velo);
  const data = velo.querySelector('#nc-data'), campo = velo.querySelector('.ag-cosa-nuova input');
  const segna = () => {
    velo.querySelectorAll('#nc-quando [data-g]').forEach(b => b.classList.toggle('scelto', b.dataset.g === scelto));
    data.value = scelto;
    velo.querySelector('#nc-quando-dice').textContent = titoloGiorno(scelto, oggi).toLowerCase();
  };
  velo.querySelectorAll('#nc-quando [data-g]').forEach(b => { b.onclick = () => { scelto = b.dataset.g; segna(); if (campo) campo.focus(); }; });
  data.onchange = () => { if (/^\d{4}-\d{2}-\d{2}$/.test(data.value)) scelto = data.value; segna(); };
  segna();
  const form = velo.querySelector('.ag-cosa-nuova');
  form.onsubmit = async ev => {
    ev.preventDefault();
    if (!await aggiungiCosa(form, { giorno: scelto })) return;
    chiudi();
    disegnaAgenda();
  };
  if (campo) campo.focus();
}
// «Programmare la settimana» (Agenda P6, Ignazio 23/10/2026; prima nota 005 a numeri e passi, 046, 022): una schermata sola. In cima si sceglie
// cosa mettere (Piano Marketing già acceso); sotto i giorni che restano: un tocco sul giorno apre il campo ora dell'iPhone (la rotella, già sulla
// prima ora libera) con «Aggiungi», che mette lo spazio del tipo acceso, con scritto tipo e ora. Nota Pagine 125 (Ignazio 28/10/2026, «ok»): prima
// erano pillole a ore piene; con la rotella si mettono anche i quarti d'ora (l'iPhone mostra tutti i minuti: lo step non lo rispetta, provato nel
// simulatore). Se a quell'ora c'è già qualcosa (impegni, serate ricevute, spazi, quelli appena messi) lo si dice e non si aggiunge. In ogni giorno, in grigio, quello che c'è già (MB21Spazi.giaNelGiorno: spazi, Piani e Consulenze fissati,
// serate ricevute), dai dati già caricati. Niente «quanti» né limite di 4 (Ignazio lo sa). L'Admin nella propria Agenda trova la SdS/OPEN del
// lunedì già messa, con la ×; per gli altri la frase di Ignazio sta in un «Perché?». Il nome della serata si mette dopo, dal foglio dell'incontro.
// Ignazio 28/11/2026: dalla vista Giorni («1 · Spazi» di Pianifica) i giorni sono quelli delle colonne scelte (`giorniScelti`, 2-5), non la settimana;
// le frecce vanno avanti e indietro di quei giorni. La SdS/OPEN del lunedì si propone solo se il lunedì è tra i giorni.
async function preparaSettimana(giorniScelti) {
  const S = MB21Spazi, A = MB21Agenda, oggi = MB21Coda.oggiRoma();
  const scelti0 = Array.isArray(giorniScelti) && giorniScelti.length ? giorniScelti.slice() : null;
  const settimana = AG.settimana.slice(), giorni = (scelti0 || settimana).filter(g => g >= oggi);
  if (!giorni.length) return mostraToast(scelti0 ? 'Questi giorni sono già passati: vai avanti con ›' : 'Questa settimana è già passata: vai alla prossima con ›');
  const esistenti = (AG.spazi || []).filter(s => settimana.includes(S.orario(s).giorno) || (scelti0 && scelti0.includes(S.orario(s).giorno)));
  // la SdS/OPEN è una sola, quella del Team (nota 047, Ignazio 11/10): la crea l'Admin per sé. Nota Pagine 172 (Ignazio 01/11: «togli SdS con [la partner]
  // come condivisione»): nasce senza condivisione (prima andava già alla persona del gruppo che usa l'app, P5b); si condivide a mano dal suo foglio.
  // Le SdS già condivise restano come sono.
  const sdsAdmin = eAdmin() && visto().id === ST.utente.id, sdsMia = sdsAdmin && (!scelti0 || giorni.includes(settimana[S.SDS.giorno]));
  const st = { tipo: S.DA_PREPARARE[0], scelti: [], aperto: null, ora: '', avviso: '', sdsVia: false, voce: { voce: null, aperta: false, nuova: false } };   // nota 171: «Che incontro?»
  await leggiVoci();
  const lun = settimana[S.SDS.giorno];
  const sds = () => (sdsMia && !st.sdsVia && S.sdsDaMettere(settimana, esistenti, oggi) ? [{ tipo: 'SdS/OPEN', giorno: lun, ora: S.SDS.ora, durata: S.SDS.durata }] : []);
  const ricevutiDi = g => A.ricevutiComeEventi(AG.ricevuti, g, visto().id);   // nota 049: le serate ricevute occupano l'ora
  const velo = document.createElement('div');
  velo.className = 'velo';
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  function oreDi(g) {
    const occ = S.occupati(g, [...A.eventiDelGiorno(AG.azioni, g), ...ricevutiDi(g)], esistenti, [...st.scelti, ...sds()]);
    return S.oreLibere(occ, { adesso: g === oggi ? A.inMinuti(A.partiRoma(new Date().toISOString()).ora) : null });
  }
  // nota 125: cosa c'è già nell'ora scelta (un'ora intera da lì), con i nomi da dire; vuoto = libera
  function scontriDi(g, ora) {
    const da = A.inMinuti(ora), a = da + S.DURATA, tocca = o => !!o && da < o.a && a > o.da;
    const nomi = [];
    for (const e of [...A.eventiDelGiorno(AG.azioni, g), ...ricevutiDi(g)]) if (tocca(S.occupati(g, [e])[0])) nomi.push(e._ricevuto ? A.titoloRicevuto(e._ricevuto) : A.riga(e, { mioId: null, admin: false }).titolo);
    for (const s of esistenti) if (tocca(S.occupati(g, [], [s])[0])) nomi.push(S.titolo(s));
    for (const x of [...sds(), ...st.scelti]) if (tocca(S.occupati(g, [], [], [x])[0])) nomi.push(x.tipo === 'SdS/OPEN' ? 'SdS/OPEN' : S.TIPI[x.tipo].nome);
    return nomi;
  }
  // Nota Pagine 169 (Ignazio 01/11: domenica sera vedeva solo oggi; «frecce invece di una spiegazione»): ‹ › accanto a «Settimana N» cambiano la settimana
  // senza uscire dal foglio (l'Agenda va su quella settimana, che porta i suoi impegni e spazi, e il foglio si riapre). Le settimane passate no: ‹ si spegne
  // sulla settimana di oggi. Con qualcosa di nuovo messo e non ancora creato le frecce sono spente (si perderebbe): prima «Crea».
  const primaSi = scelti0 ? scelti0[0] > oggi : settimana[0] > A.settimana(oggi)[0];
  const frecce = (dove, segno, nome, si) => `<button type="button" class="freccia" id="sp-${dove}" aria-label="${nome}"${si && !st.scelti.length ? '' : ' disabled'}>${segno}</button>`;
  const vaiSettimana = async passo => {
    if (scelti0) {   // i giorni delle colonne: avanti o indietro di quanti sono (mai prima di oggi)
      const n = scelti0.length, da0 = A.spostaGiorno(scelti0[0], n * passo), da = da0 < oggi ? oggi : da0;
      chiudi();
      await apriAgenda(da);
      return preparaSettimana(Array.from({ length: n }, (_, i) => A.spostaGiorno(da, i)));
    }
    const lun = A.spostaGiorno(settimana[0], 7 * passo), sett = A.settimana(lun);
    chiudi();
    await apriAgenda(sett.includes(oggi) ? oggi : lun);   // tornando alla settimana di oggi, sul giorno di oggi
    preparaSettimana();
  };
  const pastiglia = (tipo, testo, attr) => `<span class="sp-chip" style="--tinta:${tipo === 'SdS/OPEN' ? 'var(--az-appuntamento)' : coloreSpazio(tipo)}">${esc(testo)}<button type="button" ${attr} aria-label="Togli ${esc(testo)}">${ic('chiudi')}</button></span>`;
  function disegna(errore) {
    const nuovi = [...sds(), ...st.scelti];
    const corpo = `<p class="sp-domanda">Cosa metti in ${scelti0 ? 'questi giorni' : 'settimana'}?</p>
      <div class="ag-scelte sp-tipi">${S.DA_PREPARARE.map(t => `<button type="button" data-tipo-scelto="${esc(t)}" class="${st.tipo === t ? 'scelto' : ''}">${esc(S.TIPI[t].nome)}</button>`).join('')}</div>
      <div class="vn-aiuto">Tocca un giorno e scegli l'ora. Ognuno dura un'ora: lo allunghi poi nella Timeline.</div>
      ${sdsAdmin ? '' : `<div class="vn-aiuto sp-sds-perche"><b>SdS/OPEN</b> ${percheHtml('sds_team')}</div>`}
      ${giorni.map(g => {
        const gia = S.giaNelGiorno(g, esistenti, AG.azioni, ricevutiDi(g));
        const miei = st.scelti.map((x, i) => ({ ...x, i })).filter(x => x.giorno === g);
        const sdsQui = g === lun ? sds() : [];
        return `<div class="sp-giorno${st.aperto === g ? ' aperto' : ''}"><button type="button" class="sp-g" data-g="${g}"><b>${esc(giornoBreve(g))}</b>${
          gia.length || miei.length || sdsQui.length ? '' : '<small>tocca per aggiungere</small>'}</button>
          ${gia.map(x => `<span class="sp-gia">${esc(x.ora)} ${esc(x.testo)}</span>`).join('')}
          ${sdsQui.map(x => pastiglia('SdS/OPEN', `SdS/OPEN ${x.ora}`, 'data-sds-via')).join('')}
          ${miei.map(x => pastiglia(x.tipo, `${S.TIPI[x.tipo].nome} ${x.ora}${x.nome ? ' · ' + x.nome : ''}`, `data-togli="${x.i}"`)).join('')}</div>
          ${st.aperto === g && S.puoAvereNome(st.tipo) ? voceIncontroHtml(st.tipo, st.voce) : ''}
          ${st.aperto === g ? `<div class="sp-ora-riga"><input type="time" id="sp-ora-nuova" aria-label="Ora" value="${esc(st.ora)}"><button type="button" class="primario" id="sp-aggiungi">Aggiungi</button></div>
          ${st.avviso ? `<div class="ag-scontro">${ic('attenzione')} ${esc(st.avviso)}</div>` : ''}` : ''}`;
      }).join('')}
      <p class="sp-conto${nuovi.length ? ' pieno' : ''}">${nuovi.length ? esc('Nuovi: ' + S.riassunto(nuovi)) : 'Tocca un giorno per mettere il primo'}</p>`;
    velo.innerHTML = `<div class="foglio alto mc sp-foglio">
      <div class="mc-testa"><span class="ts-pastiglia">${ic('scala-settimana')}</span><div><small>Programmare la settimana</small><b class="sp-sett">${frecce('prima', '‹', 'Settimana prima', primaSi)}${scelti0 ? esc(periodoBreve(scelti0[0], scelti0[scelti0.length - 1])) : `Settimana ${A.numeroSettimana(settimana[0])}`}${frecce('dopo', '›', scelti0 ? 'Giorni dopo' : 'Settimana dopo', true)}</b></div><button id="sp-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
      <div class="riquadro mc-g" style="margin-top:14px">${corpo}</div>
      <div class="errore" id="sp-errore">${errore ? esc(errore) : ''}</div>
      <div class="mc-fondo"><button class="link" id="sp-no">Annulla</button><button class="primario" id="sp-si"${nuovi.length ? '' : ' disabled'}>Crea</button></div></div>`;
    velo.querySelector('#sp-x').onclick = chiudi;
    velo.querySelector('#sp-no').onclick = chiudi;
    velo.querySelector('#sp-prima').onclick = () => vaiSettimana(-1);   // nota 169
    velo.querySelector('#sp-dopo').onclick = () => vaiSettimana(1);
    velo.querySelectorAll('[data-tipo-scelto]').forEach(b => { b.onclick = () => { st.tipo = b.dataset.tipoScelto; st.voce = { voce: null, aperta: false, nuova: false }; disegna(); }; });
    if (st.aperto && S.puoAvereNome(st.tipo)) collegaVoceIncontro(velo, st.tipo, st.voce, () => { const c = velo.querySelector('#sp-ora-nuova'); if (c) st.ora = c.value; disegna(); });   // nota 171
    velo.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => {
      st.aperto = st.aperto === b.dataset.g ? null : b.dataset.g;
      st.ora = st.aperto ? (oreDi(st.aperto)[0] || '') : ''; st.avviso = '';   // la rotella parte dalla prima ora libera
      disegna();
    }; });
    const campoOra = velo.querySelector('#sp-ora-nuova'), aggiungi = velo.querySelector('#sp-aggiungi');
    if (campoOra) campoOra.onchange = () => { st.ora = campoOra.value; };
    if (aggiungi) aggiungi.onclick = () => {
      const ora = (campoOra.value || '').slice(0, 5);
      st.ora = ora;
      if (!/^\d\d:\d\d$/.test(ora)) { st.avviso = 'Scegli l\'ora.'; return disegna(); }
      if (st.aperto === oggi && A.inMinuti(ora) <= A.inMinuti(A.partiRoma(new Date().toISOString()).ora)) { st.avviso = 'Quest\'ora di oggi è già passata: scegline un\'altra.'; return disegna(); }
      const scontri = scontriDi(st.aperto, ora);
      if (scontri.length) { st.avviso = `A quest'ora hai già ${scontri.join(', ')}`; return disegna(); }
      st.scelti.push({ tipo: st.tipo, giorno: st.aperto, ora, durata: S.DURATA, ...(S.puoAvereNome(st.tipo) && st.voce.voce ? { nome: st.voce.voce } : {}) }); st.aperto = null; st.avviso = '';
      st.voce = { voce: null, aperta: false, nuova: false };
      disegna();
    };
    velo.querySelectorAll('[data-togli]').forEach(b => { b.onclick = () => { st.scelti.splice(Number(b.dataset.togli), 1); disegna(); }; });
    velo.querySelectorAll('[data-sds-via]').forEach(b => { b.onclick = () => { st.sdsVia = true; disegna(); }; });
    velo.querySelector('#sp-si').onclick = async () => {
      const righe = S.righeNuove(visto().id, settimana, st.scelti, esistenti, oggi, { sds: sdsMia && !st.sdsVia });   // nota 172: la SdS/OPEN senza condivisione
      if (!righe.length) return disegna('Tocca un giorno per mettere il primo.');
      const btn = velo.querySelector('#sp-si');
      btn.disabled = true; btn.textContent = 'Salvo…';
      const { data, error } = await dbq('prepara la settimana', supa.from('spazi').insert(righe).select('id'));
      if (error) { btn.disabled = false; btn.textContent = 'Crea'; return disegna('Non salvato: controlla la connessione e riprova.'); }
      chiudi();
      await apriAgenda(AG.giorno);
      mostraToast(`Settimana pronta: ${S.riassunto(righe)}`, async () => {
        await dbqAvvisa('annulla prepara', supa.from('spazi').delete().in('id', data.map(r => r.id)), 'Annullamento non riuscito: controlla la connessione e riprova.');
        await apriAgenda(AG.giorno);
      });
    };
  }
  disegna();
}

// Il foglio di uno spazio: mettere un nome (diventa l'appuntamento), cambiare giorno e ora, toglierlo.
// La SdS/OPEN non ha nome: «Questa settimana non c'è» la toglie e nel Modulo Core la settimana diventa «l'OPEN non c'era».
// Team e LdS (27/09): incontri di gruppo, senza persona: si spostano, si allungano, si tolgono; dal 04/10 (nota 022) hanno un nome della serata, facoltativo.
function foglioSpazio(id) {
  const S = MB21Spazi, A = MB21Agenda, s = (AG.spazi || []).find(x => x.id === id);
  if (!s) return;
  const o = S.orario(s), sds = s.tipo === 'SdS/OPEN', persona = S.daRiempire(s.tipo), dopo = S.PERSONE_DOPO[s.tipo];   // nota 168: la sessione di telefonate
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio sp-foglio" style="--tinta:${coloreSpazio(s.tipo)}">
    <div class="testa-foglio"><h3>${testoConTag(S.titolo(s))}${persona ? ' · da riempire' : ''}</h3><button id="sp-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
    <p>${esc(dataLunga(o.giorno))} · ${o.ora}–${o.fine}</p>
    <div class="vn-aiuto">${sds ? 'Serata di sponsorizzazione / OPEN: dice che questa settimana l\'OPEN c\'è. La tua presenza la segni in «Il mio giorno».'
      : persona ? 'Uno spazio tenuto libero per questo appuntamento. Quando fissi con qualcuno, metti qui il suo nome: diventa l\'appuntamento, collegato alla sua scheda.'
      : dopo ? 'Un tempo tenuto per le tue telefonate. Se lavori con qualcuno, aggiungilo: diventa un appuntamento «Lista/Contatti» con le persone, ognuna col suo esito.'
      : `${esc(S.TIPI[s.tipo].sotto)}${S.puoAvereNome(s.tipo) ? '. Puoi scegliere che incontro è' : ': un incontro senza nome'}. Se dura di più, lo allunghi con «Cambia giorno e ora» o nella Timeline.`}</div>
    ${puntiHtml(s, 'spazi')}
    ${condivisioneSpazioHtml(s)}
    <div class="sp-comandi">${persona ? `<button class="primario" id="sp-nome">${ic('piu')} Metti un nome</button>` : ''}${dopo ? `<button class="primario" id="sp-persone">${ic('piu')} Aggiungi persone</button>` : ''}
      ${S.puoAvereNome(s.tipo) ? `<button class="primario" id="sp-serata">${ic(S.pulisciNome(s.nome) ? 'modifica' : 'piu')} ${S.pulisciNome(s.nome) ? 'Cambia l\'incontro' : 'Che incontro è?'}</button>` : ''}
      <button id="sp-cambia">${ic('orario')} Cambia giorno e ora</button>
      <button class="link" id="sp-togli">${sds ? 'Questa settimana non c\'è' : persona ? 'Togli lo spazio' : dopo ? 'Togli la sessione' : 'Togli l\'incontro'}</button></div>
    <div id="sp-campi" hidden><div class="campo"><label>Giorno e ora</label><div class="ag-due-campi"><input id="sp-giorno" type="date" value="${o.giorno}"><input id="sp-ora" type="time" value="${o.ora}"></div></div>
      <div class="campo"><label>Durata</label>${pilloleDurata('sp-durata', o.durata, o.ora)}</div>
      <div class="mc-fondo"><button class="link" id="sp-annulla">Annulla</button><button class="primario" id="sp-salva">Salva</button></div></div></div>`;
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  velo.querySelector('#sp-x').onclick = chiudi;
  collegaPunti(velo, s, 'spazi', () => { chiudi(); foglioSpazio(id); });   // i punti della serata (nota 026): il foglio si riapre aggiornato
  collegaCondivisioneSpazio(velo, s, () => { chiudi(); foglioSpazio(id); });   // con chi la condivido (nota 027, solo l'Admin)
  const nome = velo.querySelector('#sp-nome');
  if (nome) nome.onclick = () => { chiudi(); nuovoAppuntamento({ giorno: o.giorno, ora: o.ora, tipo: s.tipo, durata: o.durata, spazio: s, titolo: S.nome(s.tipo), sottotitolo: `${dataLunga(o.giorno)} alle ${o.ora}: scrivi il nome di chi viene.` }); };
  // nota 168: «Aggiungi persone» apre il modulo dell'appuntamento già compilato (stesso giorno, ora e durata, «Appuntamento · Lista/Contatti»); salvato,
  // lo spazio si toglie (nuovoAppuntamento con `spazio`, come «Metti un nome»); le altre persone con «Aggiungi un'altra persona»
  const persone = velo.querySelector('#sp-persone');
  if (persone) persone.onclick = () => { chiudi(); nuovoAppuntamento({ giorno: o.giorno, ora: o.ora, tipo: dopo.tipo, modalita: dopo.modalita, durata: o.durata, spazio: s, titolo: S.nome(s.tipo), sottotitolo: `${dataLunga(o.giorno)} alle ${o.ora}: con chi la fai?` }); };
  const serata = velo.querySelector('#sp-serata');
  if (serata) serata.onclick = () => { chiudi(); foglioNomeSerata(s); };
  let durata = o.durata;
  velo.querySelector('#sp-cambia').onclick = () => { velo.querySelector('#sp-campi').hidden = false; velo.querySelector('.sp-comandi').hidden = true; };
  velo.querySelector('#sp-annulla').onclick = () => { velo.querySelector('#sp-campi').hidden = true; velo.querySelector('.sp-comandi').hidden = false; };
  collegaPilloleDurata(velo, 'sp-durata', () => velo.querySelector('#sp-ora').value, d => { durata = d; });
  velo.querySelector('#sp-salva').onclick = async () => {
    const g = velo.querySelector('#sp-giorno').value, ora = velo.querySelector('#sp-ora').value;
    if (!g || !ora) return mostraToast('Scegli il giorno e l\'ora');
    const inizio = A.isoDaRoma(g, ora.slice(0, 5));
    const { error } = await dbq('sposta spazio', supa.from('spazi').update({ inizio, durata }).eq('id', s.id));
    if (error) return mostraToast('Non salvato: riprova.');
    chiudi();
    await apriAgenda(g);
    mostraToast(`${S.titolo(s)}: ${giornoBreve(g).toLowerCase()} alle ${ora.slice(0, 5)}`);
  };
  velo.querySelector('#sp-togli').onclick = async () => {
    chiudi();
    const { error } = await dbq('togli spazio', supa.from('spazi').delete().eq('id', s.id));
    if (error) return mostraToast('Non tolto: riprova.');
    const lun = A.settimana(o.giorno)[0];
    const segnato = sds ? await segnaSenzaOpen(lun, true) : false;
    await apriAgenda(AG.giorno);
    const rimetti = async () => {
      const { error: eRimetti } = await dbqAvvisa('rimetti spazio', supa.from('spazi').insert({ id: s.id, user_id: s.user_id, tipo: s.tipo, inizio: s.inizio, durata: s.durata, ...(S.pulisciNome(s.nome) ? { nome: S.pulisciNome(s.nome) } : {}) }), 'Non rimesso: controlla la connessione e riprova.');
      if (segnato && !eRimetti) await segnaSenzaOpen(lun, false);
      await apriAgenda(AG.giorno);
    };
    mostraToast(sds ? (segnato ? 'Tolta: nel Modulo Core questa settimana «l\'OPEN non c\'era»' : 'Tolta. Nel Modulo Core non sono riuscito a segnarla: toccala lì.') : persona ? 'Spazio tolto' : 'Incontro tolto', rimetti);
  };
}

// ── «Che incontro?» di Team e LdS (nota Pagine 171, Ignazio 01/11: «Sì, vanno bene» sul disegno incontri_171.png; poi «Admin, metti la possibilità nel
// menu a tendina di eliminare o di aggiungere [voci] nuove, che poi vede anche [la partner]», «al momento solo Team e LdS») ──
// Le scelte sono l'elenco unico e condiviso `voci_incontri` (migrazione 20261101221500): tutti lo leggono, una lettura piccola all'apertura del foglio;
// solo l'Admin lo cambia dalla tendina («+ Nuovo…», ✕ sulla voce). Eliminare una voce non tocca gli incontri che hanno già quel nome. Il nome scelto va
// in spazi.nome, come prima (nota 022): Agenda, Settimana e Calendario lo mostrano già. Senza la tabella (prima del rilascio) le scelte sono vuote.
// Un pezzo solo, in «Programmare la settimana» e nel foglio dell'incontro: `st` = { voce, aperta, nuova } di chi lo usa, `ridisegna()` dopo ogni tocco.
const VOCI = { righe: [] };
async function leggiVoci() {
  const { data, error } = await dbq('voci degli incontri', supa.from('voci_incontri').select('id, tipo, nome').order('nome'));
  VOCI.righe = error || !Array.isArray(data) ? [] : data;
}
function voceIncontroHtml(tipo, st) {
  const admin = eAdmin(), voci = VOCI.righe.filter(v => v.tipo === tipo);
  if (st.voce && !voci.some(v => v.nome === st.voce)) voci.push({ id: '', nome: st.voce });   // un nome di prima, fuori dall'elenco: resta scelto
  const riga = v => `<button type="button" data-voce="${esc(v.nome)}" class="${v.nome === st.voce ? 'scelto' : ''}"><span>${esc(v.nome)}</span>${v.nome === st.voce ? '<b>✓</b>' : ''}${
    admin && v.id ? `<i class="voce-via" role="button" data-voce-via="${esc(v.id)}" aria-label="Elimina ${esc(v.nome)}">${ic('chiudi')}</i>` : ''}</button>`;
  const dentro = `<button type="button" data-voce=""><span><small>Nessuno</small></span></button>${voci.map(riga).join('')}${admin ? `<button type="button" data-voce-nuova><span>${ic('piu')} Nuovo…</span></button>` : ''}`;
  return `<div class="campo sp-voce"><label>Che ${esc(MB21Spazi.TIPI[tipo].piccolo)}?</label>${tendina5Html(st.voce ? `<b>${esc(st.voce)}</b>` : '<small>Scegli</small>', dentro, '', st.aperta)}
    ${st.nuova ? `<div class="ag-due-campi sp-voce-nuova"><input id="voce-nuova" maxlength="${MB21Spazi.NOME_MAX}" autocomplete="off" placeholder="Il nome del nuovo incontro"><button type="button" class="primario" data-voce-salva>Aggiungi</button></div>
      <div class="vn-aiuto">Da qui in poi è tra le scelte, anche per chi lavora con te.</div>` : ''}</div>`;
}
function collegaVoceIncontro(posto, tipo, st, ridisegna) {
  posto.querySelectorAll('.sp-voce [data-tnd5]').forEach(b => { b.onclick = () => { st.aperta = !st.aperta; st.nuova = false; ridisegna(); }; });
  posto.querySelectorAll('[data-voce]').forEach(b => { b.onclick = () => { st.voce = b.dataset.voce || null; st.aperta = false; ridisegna(); }; });
  posto.querySelectorAll('[data-voce-via]').forEach(x => { x.onclick = async ev => {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    const v = VOCI.righe.find(y => y.id === x.dataset.voceVia);
    if (!v || !eAdmin()) return;
    const { error } = await dbq('elimina voce', supa.from('voci_incontri').delete().eq('id', v.id));
    if (error) return mostraToast('Non eliminata: riprova.');
    VOCI.righe = VOCI.righe.filter(y => y.id !== v.id);
    if (st.voce === v.nome) st.voce = null;
    ridisegna();
  }; });
  const nuova = posto.querySelector('[data-voce-nuova]');
  if (nuova) nuova.onclick = () => { st.nuova = true; st.aperta = false; ridisegna(); };
  const salva = posto.querySelector('[data-voce-salva]');
  if (salva) salva.onclick = async () => {
    const nome = MB21Spazi.pulisciNome(posto.querySelector('#voce-nuova').value);
    if (!nome || !eAdmin()) return;
    if (!VOCI.righe.some(v => v.tipo === tipo && v.nome === nome)) {
      const { data, error } = await dbq('nuova voce', supa.from('voci_incontri').insert({ tipo, nome }).select('id, tipo, nome').single());
      if (error) return mostraToast('Non aggiunta: riprova.');
      VOCI.righe.push(data || { id: '', tipo, nome });
    }
    st.voce = nome; st.nuova = false;
    ridisegna();
  };
}

// Il tipo di un incontro di Team o LdS (nota 022, Ignazio 04/10: il nome della serata; nota 171: si sceglie dall'elenco condiviso): un foglio piccolo
// con la sola tendina. «Nessuno» = senza nome. Il nome si vede dove l'incontro compare; «Annulla» nell'avviso rimette quello di prima.
async function foglioNomeSerata(s) {
  const S = MB21Spazi, o = S.orario(s), prima = S.pulisciNome(s.nome);
  await leggiVoci();
  const st = { voce: prima, aperta: !prima, nuova: false };
  const velo = document.createElement('div');
  velo.className = 'velo';
  document.body.appendChild(velo);
  const chiudi = () => velo.remove();
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  const disegna = () => {
    velo.innerHTML = `<div class="foglio sp-foglio" style="--tinta:${coloreSpazio(s.tipo)}">
    <div class="testa-foglio"><h3>${esc(S.nome(s.tipo))}</h3><button id="sn-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
    <p>${esc(dataLunga(o.giorno))} · ${o.ora}–${o.fine}</p>
    ${voceIncontroHtml(s.tipo, st)}
    <div class="mc-fondo"><button class="link" id="sn-no">Annulla</button><button class="primario" id="sn-si">Salva</button></div></div>`;
    velo.querySelector('#sn-x').onclick = chiudi;
    velo.querySelector('#sn-no').onclick = chiudi;
    velo.querySelector('#sn-si').onclick = salva;
    collegaVoceIncontro(velo, s.tipo, st, disegna);
  };
  const salva = async () => {
    const nuovo = S.pulisciNome(st.voce);
    if (nuovo === prima) return chiudi();
    const { error } = await dbq('nome della serata', supa.from('spazi').update({ nome: nuovo }).eq('id', s.id));
    if (error) return mostraToast('Non salvato: controlla la connessione e riprova.');
    chiudi();
    await apriAgenda(AG.giorno);
    mostraToast(nuovo ? `${nuovo}: nome messo` : 'Nome tolto', async () => {
      await dbqAvvisa('annulla nome serata', supa.from('spazi').update({ nome: prima }).eq('id', s.id), 'Annullamento non riuscito: controlla la connessione e riprova.');
      await apriAgenda(AG.giorno);
    });
  };
  disegna();
}

// Nel Modulo Core (core_mese.dati.senza_open, i lunedì delle settimane senza OPEN): la settimana si segna, o si toglie il segno.
// Una settimana a cavallo di due mesi sta in tutti e due i moduli.
async function segnaSenzaOpen(lun, senza) {
  const A = MB21Agenda, dom = A.spostaGiorno(lun, 6);
  for (const mese of [...new Set([lun.slice(0, 7), dom.slice(0, 7)])]) {
    const r = await dbq('modulo core', supa.from('core_mese').select('dati').eq('user_id', visto().id).eq('mese', mese + '-01').maybeSingle());
    if (r.error) return false;
    const dati = (r.data && r.data.dati) || {}, lista = new Set(dati.senza_open || []);
    if (senza) lista.add(lun); else lista.delete(lun);
    dati.senza_open = [...lista].sort();
    const w = await dbq('modulo core', supa.from('core_mese').upsert({ user_id: visto().id, mese: mese + '-01', dati, aggiornato_il: new Date().toISOString() }, { onConflict: 'user_id,mese' }));
    if (w.error) return false;
  }
  return true;
}

// Per il foglio «Nuovo appuntamento» (anche dalla scheda del contatto): gli spazi liberi da qui a tre settimane
async function spaziLiberi() {
  if (!vediSpazi()) return [];
  const A = MB21Agenda, da = new Date().toISOString(), a = A.isoDaRoma(A.spostaGiorno(MB21Coda.oggiRoma(), 22), '00:00');
  const { data, error } = await dbq('spazi liberi', supa.from('spazi').select('*').eq('user_id', visto().id).in('tipo', MB21Spazi.CON_PERSONA).gte('inizio', da).lt('inizio', a).order('inizio'));
  return error ? [] : data || [];
}

// Prima si cerca la persona, poi si cambia pagina (cantiere 33 lavoro 3, Ignazio 19/09: «A»): se non è più nella lista
// (eliminata: lo storico di Report, Griglia PM e Agenda mostra ancora il suo nome) si resta dove si è, con un avviso.
// Prima l'app passava alla Lista e restava ferma su «Carico il contatto…».
async function apriContattoDa(id, ritorno) {
  if (!LS.righe.find(x => x.id === id)) {   // lista mai letta o senza questo contatto
    mostraToast('Apro la scheda…');
    // Lista Nomi L7: tutta la Lista (targhette, coppie, codici), la stessa funzione della pagina Lista; L8b: se non è tra i nomi letti (l'Admin legge
    // solo quelli che guarda: la scheda di un altro partner) si rilegge quella riga sola
    try { if (!LS.righe.length) await leggiTuttaLaLista(); if (!LS.righe.find(x => x.id === id)) await aggiornaRiga(id); }
    catch (e) { return mostraToast('Contatto non caricato: riprova.'); }
    if (!LS.righe.find(x => x.id === id)) return mostraToast('Questa persona non è più nella lista: qui resta il lavoro fatto');
  }
  LS.ritorno = ritorno || null;   // 'report' / 'griglia' / 'oggi': la freccia della scheda torna lì
  ST.tab = 'lista';
  document.querySelectorAll('#tab button').forEach(b => b.classList.toggle('attiva', b.dataset.tab === 'lista'));
  apriScheda(id);
}

// Esito di un appuntamento (decisione C: poi si chiede sempre il prossimo, con «Salta»)

