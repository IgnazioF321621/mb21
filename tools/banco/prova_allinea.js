// I dispositivi allineati (Ignazio 25/12/2026): quello che si smarca o si fa su uno risulta sull'altro. Due dispositivi finti e un finto server; dati inventati.
// Uso: node tools/banco/prova_allinea.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const { PAGINA } = require('./finti_segni.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const OGGI = '2026-12-25';
let ok = 0;
const prova = async (nome, fn) => { await fn(); ok++; console.log('OK  ' + nome); };
const attimo = () => new Promise(r => setTimeout(r, 5));

// il server: le stesse regole di allinea() (migrazione 20261225203000)
function server() {
  const S = { segni: {}, versione: 1, azioni: 3, cambiati: [], richieste: [], rete: true };
  S.rpc = async (nome, a) => {
    assert.equal(nome, 'allinea'); S.richieste.push(a);
    await attimo();
    if (!S.rete) return { data: null, error: { message: 'rete' } };
    for (const x of a.p_segni) if (!S.segni[x.chiave] || x.quando >= S.segni[x.chiave].quando) S.segni[x.chiave] = JSON.parse(JSON.stringify(x));
    return { data: { impronta: `azioni:${S.azioni}:${S.versione}`, fino: S.versione, cambiati: a.p_da === null ? null : S.cambiati, segni: JSON.parse(JSON.stringify(Object.values(S.segni))) }, error: null };
  };
  return S;
}
function dispositivo(S, { memoria = {}, tab = 'oggi' } = {}) {
  const fatti = [], ascolti = {}, posto = { visibilityState: 'visible', addEventListener: (e, f) => { ascolti[e] = f; }, getElementById: () => ({}) };
  const c = { console: { error() {} }, Promise, Date, JSON, Object, Math, Array, Number, setTimeout, setInterval() {}, document: posto, window: { scrollY: 120, addEventListener: (e, f) => { ascolti[e] = f; }, scrollTo: () => fatti.push('scorre') },
    localStorage: { getItem: k => memoria[k] || null, setItem: (k, v) => { memoria[k] = v; } }, supa: { rpc: S.rpc }, dbq: (_, p) => p, SCRITTURE: { ultima: 0 }, MB21Coda: { oggiRoma: () => c.oggi }, oggi: OGGI,
    ST: { tab, utente: { id: 'io' }, risultato: {}, oggi: OGGI, dashLetta: 9 }, LV: { vista: 'home' }, AG: { giorno: OGGI, lettaAlle: 1 }, LS: { righe: [{ id: 'c1' }], letta: 5, contatto: null }, chi: 'io', scrive: false,
    visto: () => ({ id: c.chi }), vediTutti: () => false, occupato: () => c.scrive, aggiornaRiga: async id => { fatti.push('riga ' + id); }, disegnaOggi: () => fatti.push('disegna oggi'), caricaOggi: async q => { fatti.push('rilegge oggi ' + q); },
    disegnaAgenda: () => fatti.push('disegna agenda'), apriAgenda: async g => { fatti.push('rilegge agenda ' + g); }, disegnaLista: () => fatti.push('disegna lista'), apriLista: async () => { fatti.push('rilegge lista'); }, caricaCatalogo: async () => {}, caricaCompleta: async () => {} };
  vm.createContext(c);
  vm.runInContext(PAGINA + ';this.AL = AL;', c);
  return { c, fatti, ascolti, memoria, torna: async () => { c.AL.fatto = 1; await c.controllaAllinea(5000); await attimo(); } };
}
(async () => {
  await prova('«Ignora» sul Mac: sull\'iPhone, tornando nell\'app, il nome non c\'è più; e con la freccia «indietro» ritorna', async () => {
    const S = server(), mac = dispositivo(S), tel = dispositivo(S);
    await tel.c.allineaApertura(); await mac.c.allineaApertura();
    mac.c.mettiSegni(['salta|io|coda|c1'], 0, OGGI);
    assert.equal(mac.c.segno('salta|io|coda|c1', OGGI), 0);   // qui vale subito
    await mac.c.AL.corsa; await tel.torna();
    assert.deepEqual({ ...tel.c.segniDi('salta|io|', OGGI) }, { 'coda|c1': 0 });
    assert.deepEqual(tel.fatti.filter(x => x !== 'scorre'), ['disegna oggi']);   // solo il disegno, nessuna rilettura
    await tel.torna(); assert.equal(tel.fatti.filter(x => x !== 'scorre').length, 1);   // niente di nuovo: non si tocca niente
    mac.c.mettiSegni(['salta|io|coda|c1'], null, OGGI); await mac.c.AL.corsa; await tel.torna();
    assert.deepEqual({ ...tel.c.segniDi('salta|io|', OGGI) }, {});
  });
  await prova('senza rete il segno vale qui, resta da mandare anche chiudendo l\'app, e parte appena la rete torna', async () => {
    const S = server(), memoria = {}, mac = dispositivo(S, { memoria }), tel = dispositivo(S);
    S.rete = false; mac.c.mettiSegni(['compleanno|c1'], 1, OGGI); await mac.c.AL.corsa;
    assert.equal(Object.keys(S.segni).length, 0);
    S.rete = true; const riaperta = dispositivo(S, { memoria });
    assert.equal(riaperta.c.segno('compleanno|c1', OGGI), 1);
    await riaperta.c.allineaApertura(); await tel.c.allineaApertura();
    assert.equal(tel.c.segno('compleanno|c1', OGGI), 1);
    await riaperta.torna(); assert.equal(S.richieste.at(-1).p_segni.length, 0);   // arrivato: non si rimanda
  });
  await prova('vince l\'ultimo tocco: un segno rifatto mentre la richiesta è in viaggio non torna indietro', async () => {
    const S = server(), mac = dispositivo(S);
    mac.c.mettiSegni(['altri-coda'], 5, OGGI); mac.c.mettiSegni(['altri-coda'], 10, OGGI);
    while (mac.c.AL.corsa) await mac.c.AL.corsa;
    assert.equal(mac.c.segno('altri-coda', OGGI), 10); assert.equal(S.segni['altri-coda'].valore, 10);
    const tel = dispositivo(S); tel.c.AL.fatto = 1; await tel.torna();
    assert.ok(tel.fatti.includes('rilegge oggi true'));   // «Carica altri 5»: la coda si rifà
  });
  await prova('un\'azione fatta altrove: si rilegge solo se è cambiato qualcosa, e della Lista solo i nomi toccati', async () => {
    const S = server(), tel = dispositivo(S, { tab: 'lista' });
    await tel.c.allineaApertura(); await tel.torna();
    assert.deepEqual(tel.fatti, []); assert.equal(tel.c.SCRITTURE.ultima, 0);
    S.versione = 2; S.azioni = 4; S.cambiati = ['c1']; await tel.torna();
    assert.deepEqual(tel.fatti.slice(0, 2), ['riga c1', 'disegna lista']); assert.ok(tel.c.SCRITTURE.ultima > 0);   // le copie in memoria delle altre pagine non valgono più
    assert.equal(tel.c.LS.letta, 5);
    S.versione = 3; S.azioni = 3; S.cambiati = []; await tel.torna();   // un'azione cancellata: la Lista intera
    assert.ok(tel.fatti.includes('rilegge lista'));
  });
  await prova('l\'Agenda si rilegge; se l\'ha appena fatto il ritorno nell\'app, non due volte', async () => {
    const S = server(), tel = dispositivo(S, { tab: 'agenda' });
    await tel.c.allineaApertura(); S.versione = 2; await tel.torna();
    assert.ok(tel.fatti.includes('rilegge agenda ' + OGGI));
    tel.fatti.length = 0; tel.c.AG.rilettaAlle = Date.now(); tel.c.AG.lettaAlle = 1; S.versione = 3; await tel.torna();
    assert.deepEqual(tel.fatti.filter(x => x !== 'scorre'), ['disegna agenda']);
  });
  await prova('mai sotto le dita: con un foglio aperto si aspetta il giro dopo; una scheda aperta non si tocca', async () => {
    const S = server(), tel = dispositivo(S);
    await tel.c.allineaApertura(); tel.c.scrive = true; S.versione = 2; await tel.torna();
    assert.deepEqual(tel.fatti.filter(x => /oggi/.test(x)), []);
    tel.c.scrive = false; await tel.c.controllaAllinea(5 * 60000); assert.ok(tel.fatti.includes('rilegge oggi true'));
    const sch = dispositivo(S, { tab: 'lista' }); await sch.c.allineaApertura(); sch.c.LS.contatto = { id: 'c1' }; S.versione = 3; S.cambiati = ['c1']; await sch.torna();
    assert.ok(!sch.fatti.includes('disegna lista'));
  });
  await prova('domani si riparte; le risposte già viste restano; un altro utente sullo stesso dispositivo non eredita niente', async () => {
    const S = server(), d = dispositivo(S);
    d.c.mettiSegni(['salta|io|coda|c1', 'risposta|x'], 1, OGGI); d.c.oggi = '2026-12-26';
    assert.deepEqual({ ...d.c.segniDi('salta|io|', '2026-12-26') }, {}); assert.deepEqual({ ...d.c.segniDi('risposta|') }, { x: 1 });
    d.c.ST.utente = { id: 'altro' }; assert.deepEqual({ ...d.c.segniDi('risposta|') }, {});
  });
  await prova('con la funzione che manca nel database tutto va come prima, sul dispositivo', async () => {
    const d = dispositivo({ rpc: async () => ({ data: null, error: { message: 'manca' } }) });
    await d.c.allineaApertura(); d.c.mettiSegni(['salta|io|a'], 0, OGGI); await d.c.AL.corsa;
    assert.deepEqual({ ...d.c.segniDi('salta|io|', OGGI) }, { a: 0 }); assert.deepEqual(d.fatti, []);
  });
  await prova('i pezzi collegati: apertura, scritture, pagine; la tabella è chiusa e la funzione non è per chi non è entrato', () => {
    const I = leggi('index.html'), D = leggi('pagina-dashboard.js'), M = leggi('supabase/migrations/20261225203000_allinea_dispositivi.sql');
    assert.match(I, /leggiPercorso\(\), allineaApertura\(\)\]/); assert.match(I, /!u\.includes\('\/rpc\/allinea'\)/); assert.match(I, /src="pagina-allinea\.js\?v=/);
    assert.match(D, /segniDi\('risposta\|'\)/); assert.match(D, /mettiSegni\(chiavi\.map\(k => 'risposta\|' \+ k\)/); assert.match(D, /segno\('riquadro\|' \+ chiave\)/);
    assert.match(M, /enable row level security/); assert.match(M, /revoke all on public\.segni from public, anon, authenticated/); assert.match(M, /from public, anon;/);
    for (const f of ['pagina-rotta.js', 'pagina-agenda.js', 'pagina-dashboard.js']) assert.doesNotMatch(leggi(f), /mb21_rotta_saltate|mb21_compleanni_scritti|mb21_altri_coda/);
  });
  console.log(`\n${ok} prove superate`);
})();
