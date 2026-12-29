// Prova del Partner Select su una persona (Ignazio 29/12/2026: «quando seleziono una persona è come se guardassi dal suo device»): i suoi segni e i suoi
// impegni ricevuti, letti e mai scritti; i suoi gesti solo da guardare; la migrazione solo aggiunte. Codice vero, dati finti.
// Uso: node tools/banco/prova_guardo_come_lei.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const IDX = leggi('index.html'), SEGNI = require('./finti_segni.js').SEGNI, MAPPA = require('../../mappa.js');
const coda = []; const prova = (nome, fn) => coda.push([nome, fn]);
const piano = x => JSON.parse(JSON.stringify(x)), OGGI = '2026-12-29';

function mondo({ scelto = null, segniDiLei = [{ chiave: 'salta|due|coda|k', giorno: OGGI, valore: 0 }], errore = false } = {}) {
  const chieste = [], toast = [], memoria = {};
  const ctx = { console, JSON, Object, Array, Math, Date, Number, Promise, String, Set, Map, chieste, toast, memoria,
    localStorage: { getItem: k => memoria[k] || null, setItem: (k, v) => { memoria[k] = v; } },
    ST: { utente: { id: 'io', nome: 'Finta Uno' } }, PS: { scelto, persone: [{ id: 'due', nome: 'Finta Due' }] }, MB21Coda: { oggiRoma: () => OGGI },
    nomeDi: u => u.nome, mostraToast: t => toast.push(t), dbq: async (_, r) => r,
    supa: { rpc: (nome, p) => { chieste.push([nome, p]); return errore ? { error: {} } : { data: nome === 'segni_di' ? segniDiLei : [], error: null }; } } };
  vm.createContext(ctx);
  const da = IDX.indexOf('const vediTutti = () =>'), a = IDX.indexOf('const idVisti'), g = IDX.indexOf('const guardoUno'), h = IDX.indexOf('function partnerSelect()');
  assert.ok(da > 0 && a > da && g > a && h > g);
  vm.runInContext(IDX.slice(da, a) + IDX.slice(g, h) + SEGNI + '\nObject.assign(this, { guardoUno, mentreGuardo, chiediRicevuti, segno, segniDi, mettiSegni, leggiSegniDiAltri, AL });', ctx);
  return ctx;
}
prova('i segni: guardando una persona valgono i suoi; nessuno si scrive, e tornando a sé i propri sono come prima', async () => {
  const W = mondo(); W.mettiSegni(['salta|io|x'], 0, OGGI); const miei = W.memoria.mb21_segni; assert.ok(miei);
  W.PS.scelto = 'due';
  assert.deepEqual(piano(W.segniDi('salta|', OGGI)), {});   // non ancora letti: mai i miei al loro posto
  await W.leggiSegniDiAltri(); assert.deepEqual(piano(W.chieste), [['segni_di', { p_utente: 'due' }]]);
  assert.deepEqual(piano(W.segniDi('salta|', OGGI)), { 'due|coda|k': 0 }); assert.equal(W.segno('salta|io|x', OGGI), null);
  W.mettiSegni(['salta|due|y'], 0, OGGI); assert.equal(W.memoria.mb21_segni, miei); assert.equal(W.segno('salta|due|y', OGGI), null);
  W.PS.scelto = null; assert.equal(W.segno('salta|io|x', OGGI), 0); assert.deepEqual(piano(W.segniDi('salta|due', OGGI)), {});
});
prova('i segni che cambiano mentre si guarda si vedono; se non si leggono niente errori; se intanto si è scelto altro si buttano', async () => {
  const W = mondo({ scelto: 'due' }); assert.equal(await W.leggiSegniDiAltri(), true); assert.equal(await W.leggiSegniDiAltri(), false);
  W.supa.rpc = () => ({ data: [{ chiave: 'altri-coda', giorno: OGGI, valore: 5 }], error: null }); assert.equal(await W.leggiSegniDiAltri(), 'coda');   // «Carica altri 5»: la coda si rifà
  W.supa.rpc = () => ({ data: [], error: null }); assert.ok(await W.leggiSegniDiAltri());
  const E = mondo({ scelto: 'due', errore: true }); assert.equal(await E.leggiSegniDiAltri(), false); assert.deepEqual(piano(E.segniDi('salta|', OGGI)), {});
  const S = mondo({ scelto: 'due' }), p = S.leggiSegniDiAltri(); S.PS.scelto = null; assert.equal(await p, false); assert.equal(S.AL.altrui, null);
});
prova('i gesti che sono suoi si guardano soltanto, e lo si dice; sul proprio account e con «Tutti» niente avviso', () => {
  const W = mondo({ scelto: 'due' }); assert.equal(W.mentreGuardo(), true); assert.deepEqual(piano(W.toast), ['Stai guardando l\'app di Finta: qui si guarda soltanto']);
  for (const scelto of [null, 'tutti']) { const X = mondo({ scelto }); assert.equal(X.mentreGuardo(), false); assert.equal(X.guardoUno(), false); assert.deepEqual(piano(X.toast), []); }
  const con = { 'pagina-rotta.js': 1, 'pagina-settimana-rotta.js': 3, 'pagina-tecnica.js': 1, 'pagina-dashboard.js': 4, 'pagina-agenda.js': 2, 'pagina-oggi.js': 1 };
  for (const [f, n] of Object.entries(con)) assert.ok((leggi(f).match(/mentreGuardo\(\)/g) || []).length >= n, f);
});
prova('gli impegni ricevuti: di chi si guarda, e nessuna pagina li chiede da sola', async () => {
  const W = mondo({ scelto: 'due' }); W.chiediRicevuti('a', 'b'); assert.deepEqual(piano(W.chieste), [['impegni_ricevuti_per', { p_utente: 'due', p_da: 'a', p_a: 'b' }]]);
  const M = mondo(); M.chiediRicevuti('a', 'b'); assert.deepEqual(piano(M.chieste), [['impegni_ricevuti', { p_da: 'a', p_a: 'b' }]]);
  // resta diretta solo quella dell'avviso «Hai un nuovo appuntamento» all'apertura, che è di chi entra
  assert.deepEqual(['pagina-agenda.js', 'pagina-oggi.js'].map(f => leggi(f).split('\n').filter(r => r.includes("rpc('impegni_ricevuti'")).map(r => r.includes("'impegni nuovi'"))), [[true], []]);
});
prova('«Quanto rende il lavoro»: guardando una persona solo lei e chi le sta sotto', async () => {
  const src = leggi('pagina-mappa.js'), da = src.indexOf('const adminMappa'), a = src.indexOf('// Le righe per persona (codice Amway)');
  const squadra = [{ partner_id: 'A', sponsor_id: null }, { partner_id: 'B', sponsor_id: 'A' }, { partner_id: 'C', sponsor_id: 'B' }, { partner_id: 'D', sponsor_id: 'A' }];
  const chi = async uno => { const ctx = { MP: {}, MB21Mappa: MAPPA, MB21Coda: { oggiRoma: () => OGGI }, MB21Dashboard: { meseSpostato: m => m }, eAdmin: () => true, guardoUno: () => uno, visto: () => (uno ? { id: 'due', partner_id: 'B' } : { id: 'io', partner_id: 'A' }),
    dbq: async (_, r) => r, supa: { rpc: () => ({ data: squadra.map(x => ({ partner_id: x.partner_id })), error: null }) }, lettaComune: async () => ({ data: squadra }), Set, Map };
  vm.createContext(ctx); await vm.runInContext(src.slice(da, a) + ';leggiEfficacia()', ctx); return piano(ctx.MP.efficacia.righe.map(x => x.partner_id)); };
  assert.deepEqual(await chi(true), ['B', 'C']); assert.deepEqual(await chi(false), ['A', 'B', 'C', 'D']);
});
prova('la migrazione: solo aggiunte; legge i segni e gli impegni di un altro solo l\'Admin', () => {
  const f = fs.readdirSync(path.join(__dirname, '../../supabase/migrations')).find(x => x.endsWith('_guardo_come_lei.sql')), s = leggi('supabase/migrations/' + f).replace(/--[^\n]*/g, '');
  assert.doesNotMatch(s, /\b(drop |alter |update public|insert into|delete from|create trigger|to anon)/i);
  for (const n of ['segni_di', 'impegni_ricevuti_per']) { assert.match(s, new RegExp(`revoke [^;]*public\\.${n}\\([^;]*from public, anon`)); assert.match(s, new RegExp(`grant execute on function public\\.${n}\\([^;]*to authenticated`)); }
  assert.ok((s.match(/_guardo_ok|is_admin\(\)/g) || []).length >= 4);
});
prova('cambiando persona mentre si legge: la pagina di prima non resta toccabile, la lettura vecchia si butta, sul dispositivo niente di altri', () => {
  const s = IDX.slice(IDX.indexOf('async function scegliPartner()'), IDX.indexOf('// ── Tab ──')); assert.match(s, /if \(guardoUno\(\)\) \{[^\n]*\n    app\.innerHTML = [^\n]*\n    await Promise\.race\(\[leggiSegniDiAltri\(\)/);
  const d = leggi('pagina-dashboard.js'), c = d.slice(d.indexOf('async function caricaOggi('), d.indexOf('// «Da catalogare» per la Lista Nomi')); assert.equal((c.match(/if \(cambiata\(\)\) return false;/g) || []).length, 3);
  assert.ok(c.indexOf('cambiata()) return false') < c.indexOf('in_coda_dal: oggi'));
  assert.match(leggi('pagina-settimana-rotta.js'), /if \(!letta \|\| guardoAltri\(\) \|\| visto\(\)\.id !== di\) return;/);
});
(async () => { for (const [nome, fn] of coda) { await fn(); console.log('ok  ' + nome); } console.log(`\n${coda.length} prove superate`); })().catch(e => { console.error(e); process.exit(1); });
