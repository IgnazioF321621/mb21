// MB21 · i dispositivi allineati (Ignazio 25/12/2026: «se faccio un'azione o smarco qualcosa su un device, deve risultare anche sull'altro device»).
// Due cose, con UNA richiesta piccola (`allinea()`, migrazione 20261225203000):
//  1. i SEGNI: quello che si smarca e che prima restava solo sul dispositivo usato («Più tardi», «Ignora», il compleanno già scritto, «Carica altri 5»,
//     «Ho capito» sulle risposte, il riquadro degli obiettivi). Si scrivono subito qui, così il tocco è immediato e vale anche senza rete, e si mandano;
//     quelli non ancora arrivati (`m`) ripartono da soli la volta dopo. Vince l'ultimo tocco. Solo codici, mai nomi.
//  2. le AZIONI: tornando nell'app si chiede se nel database è cambiato qualcosa (`impronta`). Solo se è cambiato si rilegge la pagina che si ha davanti.
// Quando: all'apertura, tornando nell'app o cliccando sulla finestra, e ogni 5 minuti finché è in vista. Le scelte su come si guarda (vista
// dell'Agenda, aspetto scuro o chiaro, gruppi chiusi) restano apposta di ogni dispositivo.
// Usa ciò che definiscono index.html e le altre pagine (supa, dbq, ST, SCRITTURE, visto, vediTutti…). Solo definizioni e ascolti.
const CHIAVE_SEGNI = 'mb21_segni', AL_OGNI = 5 * 60000, AL_RITORNO = 5000;
const AL = { memoria: null, di: null, impronta: null, fino: null, fatto: 0, corsa: null, ancora: false, daRifare: false, tocco: 0 };

// ── I segni: { chiave: { g: giorno, v: valore (null = tolto), q: quando, m: 1 se è ancora da mandare } } ──
function leggiSegni() {
  const io = ST.utente && ST.utente.id;
  if (AL.memoria && AL.memoria.di === io) return AL.memoria.voci;
  let x = null;
  try { x = JSON.parse(localStorage.getItem(CHIAVE_SEGNI)); } catch (e) { /* senza memoria: valgono finché l'app è aperta */ }
  AL.memoria = x && x.di === io && x.voci && typeof x.voci === 'object' ? x : { di: io, voci: {} };
  return AL.memoria.voci;
}
function salvaSegni() {
  const voci = leggiSegni(), oggi = MB21Coda.oggiRoma(), vecchio = new Date(Date.parse(oggi + 'T12:00:00Z') - 60 * 86400000).toISOString().slice(0, 10);
  for (const k of Object.keys(voci)) if (voci[k].g < (k.startsWith('risposta|') ? vecchio : oggi)) delete voci[k];   // valgono per il giorno; le risposte viste restano
  try { localStorage.setItem(CHIAVE_SEGNI, JSON.stringify(AL.memoria)); } catch (e) { /* valgono finché l'app è aperta */ }
}
// il valore di un segno; con `giorno` vale solo se è di quel giorno
function segno(chiave, giorno) {
  const x = leggiSegni()[chiave];
  return x && (!giorno || x.g === giorno) ? x.v : null;
}
// i segni che cominciano con `inizio`: { resto della chiave: valore }
function segniDi(inizio, giorno) {
  const r = {};
  for (const [k, x] of Object.entries(leggiSegni())) if (k.startsWith(inizio) && x.v !== null && (!giorno || x.g === giorno)) r[k.slice(inizio.length)] = x.v;
  return r;
}
function mettiSegni(chiavi, valore, giorno) {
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
  if (mosso) await prendiAzioni(data.cambiati, prima, data.impronta);
  if (segni || mosso) AL.daRifare = AL.daRifare === 'azioni' || mosso || segni === 'coda' ? 'azioni' : 'segni';   // «Carica altri 5»: la coda si rifà
  return !!segni || mosso;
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
// Le azioni fatte altrove: ogni copia in memoria (Oggi, Agenda, Report, Check) si rilegge alla prossima apertura; della Lista solo i nomi toccati
async function prendiAzioni(cambiati, prima, dopo) {
  SCRITTURE.ultima = Date.now();
  if (typeof LS === 'undefined' || !LS.righe.length) return;
  const quante = s => Number((/azioni:(\d+)/.exec(s) || [])[1]);
  // un'azione cancellata non dice di chi era, e se i nomi sono tanti conviene rileggere: la Lista si rilegge intera quando la si apre
  if (!Array.isArray(cambiati) || cambiati.length > 30 || quante(dopo) < quante(prima)) { LS.letta = 0; }
  else if (cambiati.length) await Promise.all(cambiati.map(id => aggiornaRiga(id)));
  ST.catalogo = null; ST.completa = null;
}

// ── La pagina che si ha davanti ──
// Mai mentre si scrive o con un foglio aperto (occupato, pagina-novita.js): si riprova al giro dopo. Una scheda aperta non si tocca.
async function ridisegnaAllineata() {
  if (!AL.daRifare || !ST.utente || occupato()) return;
  const cosa = AL.daRifare, alto = window.scrollY, tab = ST.tab;
  AL.daRifare = false;
  if (tab === 'oggi' && ['home', 'oggi'].includes(LV.vista)) {
    if (!ST.risultato && !vediTutti()) return;   // si sta ancora aprendo: il primo disegno ha già tutto
    if (cosa === 'segni') { if (LV.vista === 'home') disegnaOggi(); }
    else { ST.dashLetta = 0; if (await caricaOggi(true) === false) AL.daRifare = 'azioni'; }
  } else if (tab === 'agenda' && AG.giorno) {
    if (Date.now() - (AG.rilettaAlle || 0) < 10000) { if (AG.lettaAlle) disegnaAgenda(); }   // l'ha appena riletta il ritorno nell'app: bastano i segni
    else if (cosa === 'segni') disegnaAgenda();
    else { AG.lettaAlle = 0; await apriAgenda(AG.giorno); }
  } else if (tab === 'lista' && !LS.contatto && !LS.esporta && document.getElementById('elenco')) {
    if (cosa === 'azioni' && !LS.letta) await apriLista(); else { if (cosa === 'azioni') { await caricaCatalogo(); await caricaCompleta(); } if (ST.tab === 'lista' && !LS.contatto && !occupato()) disegnaLista(); }
  } else return;
  if (ST.tab === tab && window.scrollY !== alto) window.scrollTo(0, alto);
}
async function controllaAllinea(ogni) {
  if (document.visibilityState !== 'visible' || !ST.utente || !ST.utente.id || AL.fatto === 0) return;   // 0: l'app si sta ancora aprendo
  if (Date.now() - AL.fatto >= ogni) await allinea();
  await ridisegnaAllineata();
}
// All'apertura, insieme alle altre letture: così il primo disegno è già allineato. Se la rete è lenta non fa aspettare
function allineaApertura() {
  let tardi = false;
  const fatta = allinea().then(() => { if (tardi) return ridisegnaAllineata(); AL.daRifare = false; });
  return Promise.race([fatta, new Promise(ok => setTimeout(ok, 3000))]).then(() => { tardi = true; });
}
document.addEventListener('pointerdown', () => { AL.tocco = Date.now(); }, true);   // una rilettura partita da sola non cambia la pagina sotto le dita
document.addEventListener('visibilitychange', () => controllaAllinea(AL_RITORNO));
window.addEventListener('focus', () => controllaAllinea(AL_RITORNO));
window.addEventListener('online', () => controllaAllinea(0));
setInterval(() => controllaAllinea(AL_OGNI), 60000);
