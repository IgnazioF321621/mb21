// MB21 · i dispositivi allineati (Ignazio 25/12/2026: «se faccio un'azione o smarco qualcosa su un device, deve risultare anche sull'altro device»).
// Due cose, con UNA richiesta piccola (`allinea()`, migrazione 20261225203229):
//  1. i SEGNI: quello che si smarca e che prima restava solo sul dispositivo usato («Più tardi», «Ignora», il compleanno già scritto, «Carica altri 5»,
//     «Non risponde» e «Telefono spento», «Ho capito» sulle risposte, il riquadro degli obiettivi). Si scrivono subito qui, così il tocco è immediato e vale anche senza rete, e si mandano;
//     quelli non ancora arrivati (`m`) ripartono da soli la volta dopo. Vince l'ultimo tocco. Solo codici, mai nomi.
//  2. le AZIONI: tornando nell'app si chiede se nel database è cambiato qualcosa (`impronta`). Solo se è cambiato si rilegge la pagina che si ha davanti.
// Quando: all'apertura, tornando nell'app o cliccando sulla finestra, e ogni 5 minuti finché è in vista. Le scelte su come si guarda (vista
// dell'Agenda, aspetto scuro o chiaro, gruppi chiusi) restano apposta di ogni dispositivo.
// Usa ciò che definiscono index.html e le altre pagine (supa, dbq, ST, SCRITTURE, visto, vediTutti…). Solo definizioni e ascolti.
const CHIAVE_SEGNI = 'mb21_segni', AL_OGNI = 5 * 60000, AL_RITORNO = 5000;
const AL = { memoria: null, altrui: null, arrivo: null, di: null, impronta: null, fino: null, fatto: 0, corsa: null, ancora: false, segnato: false, mosso: 0, nomi: null, disegna: false, nonPrima: 0, tocco: 0, premuto: false };

// ── I segni: { chiave: { g: giorno, v: valore (null = tolto), q: quando, m: 1 se è ancora da mandare } } ──
function leggiSegni() {
  const io = ST.utente && ST.utente.id;
  if (AL.memoria && (!io || AL.memoria.di === io)) return AL.memoria.voci;   // aperta senza rete non si sa chi è (ST.utente vuoto): valgono i segni salvati qui
  let x = null;
  try { x = JSON.parse(localStorage.getItem(CHIAVE_SEGNI)); } catch (e) { /* senza memoria: valgono finché l'app è aperta */ }
  AL.memoria = x && (!io || x.di === io) && x.voci && typeof x.voci === 'object' ? x : { di: io, voci: {} };
  return AL.memoria.voci;
}
// Guardando un'altra persona valgono i suoi segni, letti e mai scritti (segni_di, migrazione 20261229153958)
const segniVisti = () => (!guardoUno() ? leggiSegni() : AL.altrui && AL.altrui.di === visto().id ? AL.altrui.voci : {});
async function leggiSegniDiAltri() {
  const di = visto().id, prima = AL.altrui && AL.altrui.di === di ? AL.altrui.voci : {}, posti = v => JSON.stringify(v['altri-coda'] || null);
  let r = null;
  try { r = await dbq('i segni di chi guardo', supa.rpc('segni_di', { p_utente: di })); } catch (e) { /* senza rete */ }
  if (!r || r.error || !Array.isArray(r.data) || visto().id !== di) return false;
  AL.altrui = { di, voci: Object.fromEntries(r.data.map(x => [x.chiave, { g: x.giorno, v: x.valore === undefined ? null : x.valore }])) };
  return posti(prima) !== posti(AL.altrui.voci) ? 'coda' : JSON.stringify(AL.altrui.voci) !== JSON.stringify(prima);   // 'coda': «Carica altri 5», la coda si rifà
}
function salvaSegni() {
  const voci = leggiSegni(), oggi = MB21Coda.oggiRoma(), vecchio = new Date(Date.parse(oggi + 'T12:00:00Z') - 60 * 86400000).toISOString().slice(0, 10);
  for (const k of Object.keys(voci)) if (voci[k].g < (k.startsWith('risposta|') ? vecchio : oggi)) delete voci[k];   // valgono per il giorno; le risposte viste restano
  if (!AL.memoria.di) return;   // mai sopra i segni di qualcuno
  try { localStorage.setItem(CHIAVE_SEGNI, JSON.stringify(AL.memoria)); } catch (e) { /* valgono finché l'app è aperta */ }
}
function chiSegna() { leggiSegni(); return AL.memoria.di; }
// il valore di un segno; con `giorno` vale solo se è di quel giorno
function segno(chiave, giorno) {
  const x = segniVisti()[chiave];
  return x && (!giorno || x.g === giorno) ? x.v : null;
}
// i segni che cominciano con `inizio`: { resto della chiave: valore }
function segniDi(inizio, giorno) {
  const r = {};
  for (const [k, x] of Object.entries(segniVisti())) if (k.startsWith(inizio) && x.v !== null && (!giorno || x.g === giorno)) r[k.slice(inizio.length)] = x.v;
  return r;
}
function mettiSegni(chiavi, valore, giorno) {
  if (guardoUno()) return;   // i segni di un altro non si toccano
  const voci = leggiSegni();
  // sempre dopo il segno di prima, anche se l'orologio dell'altro dispositivo va avanti
  for (const k of chiavi) voci[k] = { g: giorno, v: valore, q: Math.max(Date.now(), ((voci[k] && voci[k].q) || 0) + 1), m: 1 };
  salvaSegni();
  allinea();
}

// ── La richiesta ──
// Una alla volta: se si smarca qualcosa mentre un'altra è in viaggio, ne parte subito dopo un'altra
function allinea() {
  if (AL.corsa) { AL.ancora = true; return AL.corsa; }
  AL.corsa = chiediAllinea().catch(e => { console.error('[MB21] allinea', e); return false; }).then(async r => {
    AL.corsa = null;
    if (AL.ancora) { AL.ancora = false; return (await allinea()) || r; }
    return r;
  });
  return AL.corsa;
}
// → true se qualcosa di quello che si vede è cambiato altrove
async function chiediAllinea() {
  if (!ST.utente || !ST.utente.id || typeof supa === 'undefined') return false;
  AL.fatto = Date.now();
  const io = ST.utente.id, tutti = vediTutti(), di = tutti ? io : visto().id, voci = leggiSegni();
  const manda = Object.entries(voci).filter(([, x]) => x.m).map(([chiave, x]) => ({ chiave, giorno: x.g, valore: x.v, quando: new Date(x.q).toISOString() }));
  const prima = AL.di === di ? AL.impronta : null;
  const { data, error } = await dbq('allinea i dispositivi', supa.rpc('allinea', { p_di: di, p_da: prima ? AL.fino : null, p_segni: manda }));
  if (error || !data || typeof data !== 'object' || !ST.utente || ST.utente.id !== io) return false;
  const segni = prendiSegni(data.segni, manda);
  const mosso = !!prima && data.impronta !== prima;
  Object.assign(AL, { di, impronta: data.impronta, fino: data.fino });
  if (mosso) prendiAzioni(data.cambiati, prima, data.impronta);
  const suoi = guardoUno() && await leggiSegniDiAltri();
  if (segni || suoi) AL.segnato = true;
  if (segni === 'coda' || suoi === 'coda') scade();   // «Carica altri 5»: la coda si rifà
  return !!segni || !!suoi || mosso;
}
// I segni arrivati: un tocco di qui non ancora mandato, o rifatto mentre la richiesta era in viaggio, resta com'è
function prendiSegni(arrivati, mandati) {
  const voci = leggiSegni();
  let nuovi = false;
  for (const x of mandati) if (voci[x.chiave] && new Date(voci[x.chiave].q).toISOString() === x.quando) delete voci[x.chiave].m;
  for (const x of Array.isArray(arrivati) ? arrivati : []) {
    const mio = voci[x.chiave], v = x.valore === undefined ? null : x.valore;
    if (mio && mio.m) continue;
    if (!mio ? v !== null : JSON.stringify(mio.v) !== JSON.stringify(v) || mio.g !== x.giorno) nuovi = x.chiave === 'altri-coda' ? 'coda' : nuovi || true;
    voci[x.chiave] = { g: x.giorno, v, q: Date.parse(x.quando) || 0 };
  }
  salvaSegni();
  return nuovi;
}
// Le azioni fatte altrove (o qui: l'impronta non le distingue, nel dubbio si rilegge): ogni copia in memoria (Oggi, Agenda, Report, Check) scade; della Lista
// si segnano i nomi toccati, e si rileggono solo quelli quando si disegna l'elenco (mai sotto una scheda o «Da catalogare», che tengono le loro righe)
function prendiAzioni(cambiati, prima, dopo) {
  scade();
  const quante = s => Number((/azioni:(\d+)/.exec(s) || [])[1]);
  // un'azione cancellata non dice di chi era, e se i nomi sono tanti conviene rileggere: la Lista intera
  if (AL.nomi === 'tutti' || !Array.isArray(cambiati) || cambiati.length > 30 || quante(dopo) < quante(prima)) AL.nomi = 'tutti';
  else if (cambiati.length) AL.nomi = [...new Set([...(AL.nomi || []), ...cambiati])];
}
function scade() { AL.mosso = SCRITTURE.ultima = Date.now(); }
// Rilegge i nomi segnati; se la rete cade restano quelli di prima, ancora da rileggere (→ false)
async function rileggiNomi() {
  const nomi = AL.nomi, righe = LS.righe, copia = righe.slice(), targhe = LS.targhe, letta = LS.letta;
  if (!nomi) return true;
  AL.nomi = null;
  if (!righe.length) return true;   // non ancora letta: la legge chi la apre
  try {
    if (nomi === 'tutti') { await leggiTuttaLaLista(); return true; }
    await Promise.all(nomi.map(id => aggiornaRiga(id)));   // un errore svuota LS.righe con un elenco nuovo
    if (LS.righe === righe || LS.letta !== letta) return true;
  } catch (e) { /* sotto */ }
  LS.righe = copia; LS.targhe = targhe; LS.letta = letta; AL.nomi = nomi;
  return false;
}

// ── La pagina che si ha davanti ──
// Mai sotto le dita: né mentre si tocca o si scrive (anche col cursore in un campo vuoto), né con un foglio aperto. Si riprova da soli dopo pochi secondi.
function allineaAspetta(partita) {
  const f = document.activeElement;
  return AL.premuto || AL.tocco > (partita || Date.now() - 1000) || occupato() || !!(f && f.matches && f.matches(CAMPI_TESTO));
}
async function ridisegnaAllineata() {
  if (AL.disegna || !ST.utente || (!AL.segnato && !AL.mosso) || Date.now() < AL.nonPrima || allineaAspetta()) return;
  AL.disegna = true;
  const partita = Date.now(), tab = ST.tab, alto = window.scrollY, segni = AL.segnato;
  AL.segnato = false;   // le altre pagine, aprendosi, si disegnano già coi segni nuovi
  let r = null;   // true: ridisegnata · false: da riprovare · null: niente da fare qui
  try { r = await rileggiQui(tab, segni, () => ST.tab === tab && !allineaAspetta(partita)); } catch (e) { console.error('[MB21] allinea', e); r = false; }
  AL.disegna = false;
  if (r === false) { AL.segnato = true; AL.nonPrima = Date.now() + 20000; }
  if (r && ST.tab === tab && window.scrollY !== alto) window.scrollTo(0, alto);
}
// L'Agenda è davvero davanti: «Tracce condivise» e «I miei libri», aperte da lì, lasciano ST.tab su 'agenda' (lo stesso segno che usa apriAgenda)
const agendaDavanti = () => !!app.querySelector('.ag-settimana, .sc-titolo');
// Ogni pagina si rilegge solo se quello che ha è più vecchio dell'ultima novità (AL.mosso); se è cambiato solo un segno basta il disegno
async function rileggiQui(tab, segni, posso) {
  if (tab === 'oggi' && ['home', 'oggi'].includes(LV.vista) && ST.dashLetta) {   // le sue sottopagine restano ferme: si allinea tornando
    if (ST.dashLetta <= AL.mosso) return (await caricaOggi(true)) !== false;
    if (segni) { disegnaOggi(); return true; }
  } else if (tab === 'agenda' && AG.lettaAlle && agendaDavanti()) {
    if (AG.lettaAlle <= AL.mosso) {
      const mia = AG.richiesta = (AG.richiesta || 0) + 1, letta = AG.lettaAlle;
      try { await caricaAgenda(); } catch (e) { AG.lettaAlle = letta; return false; }   // resta quello che si vede
      if (mia !== AG.richiesta) return null;   // intanto l'ha aperta qualcun altro
      if (!posso() || !agendaDavanti()) return false;
      segni = true;
    }
    if (segni) {
      const crono = app.querySelector('.a5-crono'), alto = crono && crono.scrollTop;   // la giornata a orari resta dov'era
      disegnaAgenda();
      const dopo = app.querySelector('.a5-crono');
      if (crono && dopo) dopo.scrollTop = alto;
      return true;
    }
  } else if (tab === 'lista' && !LS.contatto && !LS.esporta && !ST.vistaCatalogo && document.getElementById('elenco')) {
    if (AL.nomi) {
      if (!(await rileggiNomi())) return false;
      await caricaCatalogo(true); await caricaCompleta(true);
      if (!posso() || LS.contatto || !document.getElementById('elenco')) return false;
      segni = true;
    }
    if (segni) { disegnaLista(); return true; }
  }
  return null;
}
async function controllaAllinea(ogni) {
  if (document.visibilityState !== 'visible' || !ST.utente || !ST.utente.id || AL.fatto === 0) return;   // 0: l'app si sta ancora aprendo
  if (Date.now() - AL.fatto >= ogni) await allinea();
  await ridisegnaAllineata();
}
// All'apertura, insieme alle altre letture: così il primo disegno è già allineato. Se la rete è lenta non fa aspettare
function allineaApertura() {
  let tardi = false;   // arrivata dopo il primo disegno: i segni si mostrano col giro dopo (controllaAllinea)
  return Promise.race([allinea().then(() => { if (!tardi) AL.segnato = false; }), new Promise(ok => setTimeout(() => { tardi = true; ok(); }, 3000))]);
}
document.addEventListener('pointerdown', () => { AL.tocco = Date.now(); AL.premuto = true; }, true);
for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, () => { AL.premuto = false; }, true);
window.addEventListener('blur', () => { AL.premuto = false; });
document.addEventListener('visibilitychange', () => controllaAllinea(AL_RITORNO));
window.addEventListener('focus', () => controllaAllinea(AL_RITORNO));
window.addEventListener('online', () => controllaAllinea(0));
setInterval(() => controllaAllinea(AL_OGNI), 3000);   // ogni 3 secondi si guarda solo qui se c'è un disegno in sospeso; la richiesta parte ogni 5 minuti
