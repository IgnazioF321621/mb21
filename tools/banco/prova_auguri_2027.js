// Gli auguri di buon 2027 in Oggi (Ignazio 01/01/2027, pagina-auguri.js e la cartolina 2027/). Nomi e numeri finti. Uso: node tools/banco/prova_auguri_2027.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const dove = f => path.join(__dirname, '..', '..', f), leggi = f => fs.readFileSync(dove(f), 'utf8');
const PL = leggi('pagina-lista.js'), I = leggi('index.html');
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
let ok = 0;
function prova(nome, fn) { fn(); ok++; console.log('✓', nome); }
const mondo = (o = {}) => {
  const c = { esc, ic: n => `[${n}]`, MB21Lista: L, sulComputer: () => !!o.computer, schedaFuori: () => '', ST: { oggi: o.oggi || '2027-01-01', offline: !!o.offline }, vediTutti: () => !!o.tutti,
    segniDi: (inizio, giorno) => { assert.deepEqual([inizio, giorno], ['auguri2027|', '2027-01-10']); return o.segni || {}; } };
  vm.createContext(c);
  vm.runInContext(PL.slice(PL.indexOf('const ICONE_CONTATTA = {'), PL.indexOf('\nfunction disegnaLista')) + leggi('pagina-auguri.js') + ';this.F = { auRigaHtml, auUnoHtml, auPersone, auTesto };', c);
  return c.F;
};
const testi = html => [...html.matchAll(/href="([^"]*)"/g)].map(m => decodeURIComponent(m[1].replace(/&amp;/g, '&').split(/[?&](?:text|body)=/)[1] || ''));
const r = (id, nome, x) => ({ id, nome, user_id: 'io', categoria: 'Prospect', telefono: '+39 333 000000' + id, ...x });

prova('la riga in Oggi: dal 1° al 10 gennaio, poi sparisce; non con «Tutti» né senza rete; dice quante chat sono già aperte', () => {
  for (const [oggi, si] of [['2026-12-31', false], ['2027-01-01', true], ['2027-01-10', true], ['2027-01-11', false]]) assert.equal(!!mondo({ oggi }).auRigaHtml(), si, oggi);
  assert.equal(mondo({ tutti: true }).auRigaHtml(), ''); assert.equal(mondo({ offline: true }).auRigaHtml(), '');
  assert.match(mondo({ segni: { a: 1 } }).auRigaHtml(), /Chat già aperte: 1</); assert.match(mondo({ segni: { a: 1, b: 1 } }).auRigaHtml(), /Chat già aperte: 2</);
});
prova('SMS, WhatsApp e Telegram: lo stesso messaggio col nome di battesimo, senza nessun indirizzo, e il nome scritto su ogni tasto', () => {
  for (const computer of [false, true]) { const F = mondo({ computer }), t = testi(F.auUnoHtml(r(1, 'Nora Bellini')));
    assert.equal(t.length, 3); for (const x of t) assert.equal(x, F.auTesto('Nora'));
    for (const n of ['SMS', 'WhatsApp', 'Telegram']) assert.ok(F.auUnoHtml(r(1, 'Nora Bellini')).includes(`<span>${n}</span>`)); }
  assert.ok(mondo().auTesto(' Nora  Bellini').startsWith('Buon 2027, Nora! ')); assert.ok(mondo().auTesto(null).startsWith('Buon 2027! ')); assert.ok(!/https?:/.test(mondo().auTesto('Nora')));
});
prova('le persone: in ordine alfabetico, solo le proprie, archiviati compresi e con un numero; cercando esce anche chi non ce l\'ha, coi tasti spenti', () => {
  const F = mondo(), righe = [r(1, 'Zeno Alti'), r(2, 'àlba Corti', { categoria: 'Cliente' }), r(3, 'Bruno Senza', { telefono: null }), r(4, 'Carla Via', { categoria: 'Archiviato' }), r(5, 'Dario Suo', { user_id: 'due' })];
  const nomi = o => [...F.auPersone(righe, { testo: '', chi: 'lista', utenteId: 'io', codici: null, ...o })].map(x => x.id);
  assert.deepEqual(nomi(), [2, 4, 1]); assert.deepEqual(nomi({ chi: 'archiviati' }), [4]); assert.deepEqual(nomi({ chi: 'clienti' }), [2]); assert.deepEqual(nomi({ testo: 'bruno' }), [3]); assert.deepEqual(nomi({ testo: 'carla' }), [4]);
  assert.equal((F.auUnoHtml(righe[2]).match(/ spento"/g) || []).length, 3);
  assert.match(F.auUnoHtml(righe[0], true), /au-uno scritto.*✓ Chat già aperta/s);
});
prova('la cartolina dei messaggi già mandati: l\'immagine che la chat mostra c\'è, è leggera e sta allo stesso indirizzo del link; nessuno script dell\'app', () => {
  const C = leggi('2027/index.html'), link = 'https://ignaziof321621.github.io/mb21/2027/';
  assert.ok(C.includes(`property="og:image" content="${link}cartolina.jpg"`)); assert.ok(C.includes(`property="og:url" content="${link}"`)); assert.ok(!/<script src/.test(C));
  const jpg = fs.readFileSync(dove('2027/cartolina.jpg')); assert.ok(jpg[0] === 0xFF && jpg[1] === 0xD8 && jpg.length < 300000);
});
prova('il video c\'è, è un mp4 che parte subito e pesa poco', () => {
  const v = fs.readFileSync(dove('2027/buon-2027.mp4')); assert.equal(v.toString('latin1', 4, 8), 'ftyp'); assert.ok(v.indexOf('moov') < v.indexOf('mdat') && v.length < 2e6);
});
prova('si carica in index.html dopo la tecnica, e Oggi la disegna e la collega', () => {
  assert.match(I, /pagina-tecnica\.js[^\n]*\n<script src="pagina-auguri\.js\?v=\d{12}"/); const R = leggi('pagina-rotta.js'); assert.match(R, /auRigaHtml\(\)/); assert.match(R, /auCollega\(su\)/);
});
prova('Partner Select: se in memoria ci sono i nomi della persona guardata prima, si rileggono', () => {
  assert.match(leggi('pagina-auguri.js'), /if \(LS\.chiave !== chiaveLettura\(\)\) await leggiTuttaLaLista\(\); righe = await nomiDellaLista\(\)/);
});
console.log(`\n${ok} prove riuscite`);
