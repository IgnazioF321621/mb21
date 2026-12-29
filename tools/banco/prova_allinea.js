// I dispositivi allineati (Ignazio 25/12/2026): quello che si smarca o si fa su uno risulta sull'altro. Due dispositivi finti e un finto server; dati inventati.
// Uso: node tools/banco/prova_allinea.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const { PAGINA } = require('./finti_segni.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const OGGI = '2026-12-25';
let ok = 0;
const prova = async (nome, fn) => { await fn(); ok++; console.log('OK  ' + nome); };
const attimo = () => new Promise(r => setTimeout(r, 5));

// il server: le stesse regole di allinea() (migrazione 20261225203229)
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
  const fatti = [], ascolti = {}, posto = { visibilityState: 'visible', activeElement: null, addEventListener: (e, f) => { ascolti[e] = f; }, getElementById: id => (c.elenco && id === 'elenco' ? {} : null) };
  const c = { console: { error() {} }, Promise, Date, JSON, Object, Math, Array, Number, setTimeout, setInterval() {}, document: posto, window: { scrollY: 120, addEventListener: (e, f) => { ascolti[e] = f; }, scrollTo: () => fatti.push('scorre') },
    localStorage: { getItem: k => memoria[k] || null, setItem: (k, v) => { memoria[k] = v; } }, supa: { rpc: S.rpc }, dbq: (_, p) => p, SCRITTURE: { ultima: 0 }, MB21Coda: { oggiRoma: () => c.oggi }, oggi: OGGI,
    ST: { tab, utente: { id: 'io' }, risultato: {}, oggi: OGGI, dashLetta: 9 }, LV: { vista: 'home' }, AG: { giorno: OGGI, lettaAlle: 1 }, LS: { righe: [{ id: 'c1' }], letta: 5, contatto: null }, chi: 'io', scrive: false, elenco: true, rete: true, davanti: true, app: { querySelector: x => (x.includes('.sc-titolo') && c.davanti ? {} : null) }, CAMPI_TESTO: 'campo',
    guardoUno: () => false, mentreGuardo: () => false, visto: () => ({ id: c.chi }), vediTutti: () => false, occupato: () => c.scrive, aggiornaRiga: async id => { fatti.push('riga ' + id); await attimo(); if (!c.rete) c.LS.righe = []; }, leggiTuttaLaLista: async () => { fatti.push('lista intera'); await attimo(); if (!c.rete) throw new Error('rete'); c.LS.righe = [{ id: 'c1' }]; }, disegnaOggi: () => fatti.push('disegna oggi'), caricaOggi: async q => { fatti.push('rilegge oggi ' + q); c.ST.dashLetta = Date.now() + 1; },
    disegnaAgenda: () => fatti.push('disegna agenda'), caricaAgenda: async () => { fatti.push('rilegge agenda'); c.AG.lettaAlle = 0; await attimo(); if (!c.rete) throw new Error('rete'); c.AG.lettaAlle = Date.now() + 1; }, disegnaLista: () => fatti.push('disegna lista'), caricaCatalogo: async x => { fatti.push('catalogo ' + x); }, caricaCompleta: async () => {} };
  vm.createContext(c);
  vm.runInContext(PAGINA + ';this.AL = AL;', c);
  return { c, fatti, ascolti, memoria, torna: async () => { c.AL.fatto = 1; c.AL.nonPrima = 0; await c.controllaAllinea(5000); await attimo(); } };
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
    assert.deepEqual(tel.fatti, ['riga c1', 'catalogo true', 'disegna lista']); assert.ok(tel.c.SCRITTURE.ultima > 0);   // le copie in memoria delle altre pagine non valgono più
    assert.equal(tel.c.LS.letta, 5);
    S.versione = 3; S.azioni = 3; S.cambiati = []; await tel.torna();   // un'azione cancellata: la Lista intera
    assert.ok(tel.fatti.includes('lista intera'));
  });
  await prova('l\'Agenda si rilegge; se l\'ha appena fatto il ritorno nell\'app, non due volte', async () => {
    const S = server(), tel = dispositivo(S, { tab: 'agenda' }), via = x => x !== 'scorre';
    await tel.c.allineaApertura(); S.versione = 2; await tel.torna();
    assert.deepEqual(tel.fatti.filter(via), ['rilegge agenda', 'disegna agenda']);
    tel.c.AG.lettaAlle = 0; S.versione = 3; await tel.torna();   // la sta già rileggendo il ritorno nell'app
    tel.c.AG.lettaAlle = Date.now() + 1; await tel.torna(); assert.equal(tel.fatti.filter(via).length, 2);
  });
  await prova('«Tracce condivise» e «I miei libri», aperte dall\'Agenda, restano aperte', async () => {
    const S = server(), tel = dispositivo(S, { tab: 'agenda' });
    await tel.c.allineaApertura(); tel.c.davanti = false; S.versione = 2; await tel.torna(); assert.deepEqual(tel.fatti, []);
    tel.c.davanti = true; await tel.torna(); assert.ok(tel.fatti.includes('disegna agenda'));
  });
  await prova('mai sotto le dita: foglio aperto, dito giù, tocco appena fatto o cursore in un campo; poi si ridisegna da sola', async () => {
    const S = server(), tel = dispositivo(S), oggi = () => tel.fatti.filter(x => /oggi/.test(x)).length;
    await tel.c.allineaApertura(); tel.c.scrive = true; S.versione = 2; await tel.torna(); assert.equal(oggi(), 0);
    tel.c.scrive = false; tel.ascolti.pointerdown(); tel.c.AL.tocco = 0; await tel.torna(); assert.equal(oggi(), 0);
    tel.ascolti.pointerup(); tel.c.AL.tocco = Date.now(); await tel.torna(); assert.equal(oggi(), 0);
    tel.c.AL.tocco = 0; tel.c.document.activeElement = { matches: () => true }; await tel.torna(); assert.equal(oggi(), 0);
    tel.c.document.activeElement = null; await tel.c.controllaAllinea(5 * 60000); assert.equal(oggi(), 1);
  });
  await prova('una sottopagina di Oggi, una scheda o «Da completare» non si toccano; tornando sulla pagina la novità c\'è', async () => {
    const S = server(), tel = dispositivo(S);
    await tel.c.allineaApertura(); tel.c.LV.vista = 'clienti'; S.versione = 2; S.cambiati = ['c1']; await tel.torna(); assert.deepEqual(tel.fatti, []);
    tel.c.LV.vista = 'oggi'; await tel.torna(); assert.ok(tel.fatti.includes('rilegge oggi true'));
    const sch = dispositivo(S, { tab: 'lista' }); await sch.c.allineaApertura(); sch.c.LS.contatto = { id: 'c1' }; sch.c.ST.completa = { saltati: 1 }; S.versione = 3; await sch.torna();
    assert.deepEqual(sch.fatti, []); assert.deepEqual(sch.c.ST.completa, { saltati: 1 });
    sch.c.LS.contatto = null; sch.c.elenco = false; await sch.torna(); assert.deepEqual(sch.fatti, []);   // «Da completare»: non c'è l'elenco
    sch.c.elenco = true; await sch.torna(); assert.ok(sch.fatti.includes('riga c1') && sch.fatti.includes('disegna lista'));
  });
  await prova('la rilettura non disegna sopra un\'altra pagina, né se intanto si è toccato', async () => {
    for (const tab of ['agenda', 'lista']) {
      const S = server(), tel = dispositivo(S, { tab }); await tel.c.allineaApertura(); S.versione = 2; S.cambiati = ['c1'];
      const corsa = tel.torna(); await new Promise(r => setTimeout(r, 9)); tel.c.ST.tab = 'esplora'; await corsa; await attimo();
      assert.ok(!tel.fatti.some(x => x.startsWith('disegna')), tab);
    }
  });
  await prova('se la rete cade mentre rilegge resta quello che si vede, e dopo si riprova', async () => {
    for (const tab of ['agenda', 'lista']) {
      const S = server(), tel = dispositivo(S, { tab }); await tel.c.allineaApertura(); S.versione = 2; S.cambiati = ['c1']; tel.c.rete = false; await tel.torna();
      assert.ok(!tel.fatti.some(x => x.startsWith('disegna')), tab); assert.equal(tel.c.LS.righe.length, 1); assert.ok(tel.c.AL.nonPrima > Date.now());   // non insiste
      tel.c.rete = true; await tel.torna(); assert.ok(tel.fatti.includes('disegna ' + tab));
    }
  });
  await prova('aperta senza rete: i segni salvati valgono, se ne aggiungono, e tornata la rete partono tutti', async () => {
    const S = server(), memoria = {}, a = dispositivo(S, { memoria }); S.rete = false;
    a.c.mettiSegni(['compleanno|c1'], 1, OGGI); await a.c.AL.corsa;
    const b = dispositivo(S, { memoria }); b.c.ST.utente = {};
    assert.equal(b.c.segno('compleanno|c1', OGGI), 1); b.c.mettiSegni(['compleanno|c2'], 1, OGGI); assert.equal(b.c.chiSegna(), 'io');
    S.rete = true; const d = dispositivo(S, { memoria }); await d.c.allineaApertura();
    assert.deepEqual(Object.keys(S.segni).sort(), ['compleanno|c1', 'compleanno|c2']);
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
    const I = leggi('index.html'), D = leggi('pagina-dashboard.js'), M = leggi('supabase/migrations/20261225203229_allinea_dispositivi.sql');
    assert.match(I, /leggiPercorso\(\), allineaApertura\(\)\]/); assert.match(I, /!\/\\\/rpc\\\/\(allinea\|segni_di\)\/\.test\(u\)/); assert.match(I, /src="pagina-allinea\.js\?v=/);
    assert.match(D, /segniDi\('risposta\|'\)/); assert.match(D, /mettiSegni\(chiavi\.map\(k => 'risposta\|' \+ k\)/); assert.match(D, /segno\('riquadro\|' \+ chiave\)/);
    assert.match(M, /enable row level security/); assert.match(M, /revoke all on public\.segni from public, anon, authenticated/); assert.match(M, /from public, anon;/);
    for (const f of ['pagina-rotta.js', 'pagina-agenda.js', 'pagina-dashboard.js']) assert.doesNotMatch(leggi(f), /mb21_rotta_saltate|mb21_compleanni_scritti|mb21_altri_coda/);
  });
  console.log(`\n${ok} prove superate`);
})();
