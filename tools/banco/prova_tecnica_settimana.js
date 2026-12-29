// Prova della tecnica della settimana in Oggi (Ignazio 28/12/2026, pagina-tecnica.js); programma e nomi inventati.
// Uso: node tools/banco/prova_tecnica_settimana.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const D = require('../../dashboard.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
let ok = 0; const coda = [], prova = (nome, fn) => coda.push([nome, fn]), piano = x => JSON.parse(JSON.stringify(x));
const sett = (lunedi, n, x) => ({ programma: '2026-12-28', lunedi, tema: 'Tema ' + n, tecnica: 'Tecnica ' + n, frase: 'Frase ' + n, nota: null, capitolo: 'lib#' + n, traccia: 'tr' + n, chiamate: null, esito: null, ...x });
const RIGHE = (x = {}) => ['2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18'].map((l, i) => sett(l, i + 1, x[i + 1])).reverse();
const RISPOSTA = { chiamate: '1-4', esito: 'tengo' };

prova('quale settimana: cambia il lunedì, la domenica chiede, il lunedì ricorda quella saltata, dopo l\'ultima finisce', () => {
  const t = (oggi, x) => { const r = D.tecnica(RIGHE(x), oggi); return r && [r.ora && r.ora.tecnica, r.domenica, r.scorsa && r.scorsa.tecnica, r.finito]; };
  assert.equal(t('2026-12-27'), null); assert.equal(D.tecnica([], '2026-12-28'), null); assert.equal(D.tecnica(null, '2026-12-28'), null);
  assert.deepEqual(t('2026-12-28'), ['Tecnica 1', false, null, false]); assert.deepEqual(t('2027-01-02'), ['Tecnica 1', false, null, false]);
  assert.deepEqual(t('2027-01-03'), ['Tecnica 1', true, null, false]);
  assert.deepEqual(t('2027-01-04'), ['Tecnica 2', false, 'Tecnica 1', false]); assert.deepEqual(t('2027-01-04', { 1: RISPOSTA }), ['Tecnica 2', false, null, false]);
  assert.deepEqual(t('2027-01-05'), ['Tecnica 2', false, null, false]);   // martedì non si chiede più
  assert.deepEqual(t('2027-01-24'), ['Tecnica 4', true, null, false]); assert.deepEqual(t('2027-01-25'), [null, false, 'Tecnica 4', true]); assert.deepEqual(t('2027-01-26'), [null, false, null, true]);
  const nuovo = [...RIGHE(), sett('2027-01-25', 9, { programma: '2027-01-25' })];   // un altro programma: prende il posto solo quando comincia
  assert.equal(D.tecnica(nuovo, '2027-01-24').settimane.length, 4); assert.deepEqual([D.tecnica(nuovo, '2027-01-25').settimane.length, D.tecnica(nuovo, '2027-01-25').scorsa.tecnica], [1, 'Tecnica 4']);
  assert.deepEqual(['2026-12-28', '2027-01-04'].map(D.giorniSettimana), ['28 dic - 3 gen', '4 - 10 gen']);
});

function mondo({ oggi = '2026-12-28', righe = RIGHE(), altro = false, memoria = {}, errore = false, io = 'io' } = {}) {
  const letture = [], ctx = { console, JSON, Object, Set, Date, Array, String, memoria, ST: { oggi }, MB21Dashboard: D, MB21Coda: { oggiRoma: () => oggi }, segni: {},
    localStorage: { getItem: k => memoria[k] || null, setItem: (k, v) => { memoria[k] = v; }, removeItem: k => { delete memoria[k]; } },
    guardoAltri: () => altro, guardoUno: () => altro, mentreGuardo: () => altro, vediTutti: () => false, visto: () => ({ id: io }), segniDi: () => ctx.segni, esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), ic: n => `[${n}]`, dbq: async (c, p) => p,
    supa: { from: t => { letture.push(t); const c = { select: () => c, eq: () => c, order: () => c, limit: () => c, in: (k, v) => { c.ids = v; return c; },
      then: (si, no) => Promise.resolve(errore ? { error: true } : { data: t === 'n21_plat' ? c.ids.map(id => ({ id, titolo: 'T ' + id })) : righe, error: null }).then(si, no) }; return c; } } };
  vm.createContext(ctx); vm.runInContext(leggi('pagina-tecnica.js'), ctx);
  return { ctx, letture, memoria, riga: () => ctx.tcRigaHtml().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() };
}
prova('la riga: la tecnica, la domanda della domenica, il ricordo del lunedì; senza righe niente; guardando un altro la sua, e sul telefono non resta', async () => {
  const r = async o => { const W = mondo(o); await W.ctx.caricaTecnica('io', true, true); return [W.riga(), W.ctx.tcVoceHtml().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()]; };
  assert.deepEqual(await r(), ['Questa settimana Tecnica 1 ›', '']);
  assert.deepEqual(await r({ oggi: '2027-01-03' }), ["Com'è andata la tecnica? ›", '']); assert.deepEqual(await r({ oggi: '2027-01-03', righe: RIGHE({ 1: RISPOSTA }) }), ['Questa settimana Tecnica 1 ›', '']);
  assert.deepEqual(await r({ oggi: '2027-01-04' }), ["Questa settimana Tecnica 2 › Com'è andata la scorsa settimana? ›", '']);
  assert.equal((await r({ oggi: '2027-01-25' }))[0], "Com'è andata la tecnica? ›");
  assert.deepEqual(await r({ oggi: '2027-01-26' }), ['', '[libro] Le tecniche del programma 4 settimane, fino al 24 gen ›']);
  assert.deepEqual(await r({ righe: [] }), ['', '']); assert.deepEqual(await r({ altro: true }), ['Questa settimana Tecnica 1 ›', '']);
  const V = mondo({ altro: true }); await V.ctx.caricaTecnica('io', true, true); assert.equal(V.memoria.mb21_tecnica, undefined);
});
prova('letture: niente per chi non ha gli obiettivi della settimana; capitoli e tracce solo la prima volta', async () => {
  const N = mondo(); await N.ctx.caricaTecnica('io', true, false); assert.deepEqual([N.letture, N.riga()], [[], '']);
  const W = mondo(); await W.ctx.caricaTecnica('io', true, true); await W.ctx.caricaTecnica('io', true, true);
  assert.deepEqual(W.letture, ['tecnica_settimana', 'n21_plat', 'tecnica_settimana']);
});
prova('senza rete: l\'ultima letta, e il lunedì quella giusta; mai quella di un altro account; mai un errore', async () => {
  const memoria = {}; await mondo({ memoria }).ctx.caricaTecnica('io', true, true);
  const S = mondo({ memoria, errore: true, oggi: '2027-01-04' }); await S.ctx.caricaTecnica('io', false, false); assert.match(S.riga(), /Tecnica 2/);
  await S.ctx.caricaTecnica('io', true, true); assert.match(S.riga(), /Tecnica 2/);
  assert.match(mondo({ memoria, io: undefined }).riga(), /Tecnica 1/); assert.equal(mondo({ memoria, io: 'due' }).riga(), ''); assert.equal(mondo().riga(), '');
  assert.equal(mondo({ memoria: { mb21_tecnica: 'rotto{' } }).riga(), '');
  await mondo({ memoria }).ctx.caricaTecnica('io', true, false); assert.equal(memoria.mb21_tecnica, undefined);
});
prova('la risposta data sull\'altro dispositivo vale anche qui', async () => {
  const W = mondo({ oggi: '2027-01-03' }); await W.ctx.caricaTecnica('io', true, true); W.ctx.segni = { '2026-12-28': '5+|cambio' };
  assert.equal(W.riga(), 'Questa settimana Tecnica 1 ›'); assert.deepEqual(piano(W.ctx.tcRighe().at(-1)).chiamate, '5+');
});
prova('agganci e migrazione: solo una tabella nuova, ognuno le sue righe, si scrive solo la risposta', () => {
  const R = leggi('pagina-rotta.js'), I = leggi('index.html');
  assert.match(R, /typeof tcRigaHtml === 'function' \? tcRigaHtml\(\) : ''/); assert.match(R, /typeof tcVoceHtml === 'function' \? tcVoceHtml\(\) : ''/);
  assert.match(I, /<script src="pagina-settimana-rotta\.js[^\n]*\n<script src="pagina-tecnica\.js\?v=\d{12}"><\/script>/); assert.match(I, /togliCopiaOffline = [^\n]*mb21_tecnica/);
  const s = leggi('supabase/migrations/' + fs.readdirSync(path.join(__dirname, '..', '..', 'supabase', 'migrations')).find(f => f.endsWith('_tecnica_settimana.sql'))).replace(/--[^\n]*/g, '');
  assert.doesNotMatch(s, /\b(drop |delete from|insert into|create or replace|security definer|create trigger|alter table public\.(?!tecnica_settimana)|is_admin)/i);
  assert.match(s, /enable row level security/); assert.match(s, /grant update \(chiamate, esito, risposto_il\) on public\.tecnica_settimana to authenticated;/); assert.match(s, /revoke all on public\.tecnica_settimana from public, anon, authenticated/);
});
(async () => { for (const [nome, fn] of coda) { await fn(); ok++; console.log('OK  ' + nome); } console.log(`\n${ok} prove superate`); })().catch(e => { console.error(e); process.exit(1); });
