// Prova dei calcoli nelle caselle degli importi (nota Pagine 260, Ignazio 20/12/2026: «Dare la possibilità di fare i calcoli dentro lo spazio addetto»).
// In Prezzo al pubblico, Incassato, Sconto applicato e VP di vendita si può scrivere «25+13,50» o «3×12,90»: sotto la casella i tasti + − × ÷ e il
// risultato; uscendo resta il numero; un calcolo scritto male non si salva. Un numero normale dà lo stesso risultato di prima.
// Codice vero (pagina-vendite.js, lista.js, index.html), finto DOM, finto database. Uso: node tools/banco/prova_calcoli_260.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const { Nodo } = require('../design/mini_dom.js');
const src = fs.readFileSync(path.join(__dirname, '../../pagina-vendite.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
const m = src.match(/^async function moduloVendita\([\s\S]*?\n\}\n/m);
assert.ok(m, 'moduloVendita');
const contaVera = html.match(/^const ULTIME_LETTERE = [\s\S]*?\nfunction contaLettere\([\s\S]*?\n\}\n/m);
assert.ok(contaVera, 'contaLettere');
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let ok = 0;
const coda = [];
function prova(nome, fn) { coda.push([nome, fn]); }

const FATTORI_FINTI = [{ dal: '2000-01-01', valore: '2.21759' }, { dal: '2026-06-01', valore: '2.26194' }];
async function apri(v = null, incasso = null) {
  const fogli = [], scritte = [], avvisi = [];
  const q = { insert(r) { scritte.push(['insert', r]); return q; }, update(r) { scritte.push(['update', r]); return q; }, eq() { return q; }, select() { return q; }, single() { return q; },
    ilike() { return q; }, not() { return q; }, order() { return q; }, limit() { return q; }, then(ok) { return Promise.resolve(ok({ data: q._incasso ? incasso : null, error: null })); } };
  const sel = q.select; q.select = cols => { q._incasso = /pagato_con/.test(cols || ''); return sel(); };
  const ctx = { MB21Lista: L, MB21Coda: { oggiRoma: () => '2026-12-20' }, esc, ic: () => '', classeCat: () => '', iniziali: () => 'AB', nomeEsatto: x => x, console,
    Event: class { constructor(type) { this.type = type; } },
    LS: { contatto: { id: 'c1', user_id: 'u1', nome: 'Cliente A', categoria: 'Cliente' }, account: null }, CK: {}, soloGuardo: () => false, fermoScaduto: () => false,
    document: { createElement: () => { const n = new Nodo(); fogli.push(n); return n; }, body: { appendChild() {} } },
    supa: { from: () => q }, dbq: (_, p) => Promise.resolve(p), disegnaScheda() {}, mostraToast: t => avvisi.push(t),
    chiediConferma: async () => true, accountDi: async () => null, fattoriConversione: async () => FATTORI_FINTI };
  vm.createContext(ctx);
  vm.runInContext(contaVera[0] + m[0] + ';this.moduloVendita = moduloVendita', ctx);
  await ctx.moduloVendita(v, { data: '2026-12-20' });
  const f = fogli[0], $ = id => f.querySelector('#' + id);
  return { f, $, scritte, avvisi };
}
const evento = (el, tipo) => el.dispatchEvent({ type: tipo, preventDefault() {} });
// scrivere in una casella: entra, il testo, il segnale «input» (come la tastiera)
function scrivi(s, id, testo) { const i = s.$(id); evento(i, 'focus'); i.value = testo; evento(i, 'input'); return i; }
const tasto = (s, segno) => s.f.querySelectorAll('[data-segno]').find(b => b.dataset.segno === segno);

prova('calcolo: + − × ÷ (anche - * x / :), virgola o punto, prima × e ÷; scritto male = NaN; vuoto = null', () => {
  assert.equal(L.calcolo('25+13,50'), 38.5);
  assert.equal(L.calcolo('3×12,90'), 38.7); assert.equal(L.calcolo('3*12.90'), 38.7); assert.equal(L.calcolo('3x12,90'), 38.7);
  assert.equal(L.calcolo('10−2,5'), 7.5); assert.equal(L.calcolo('10-2,5'), 7.5);
  assert.equal(L.calcolo('90÷3'), 30); assert.equal(L.calcolo('90/3'), 30); assert.equal(L.calcolo('90:3'), 30);
  assert.equal(L.calcolo('2+3×4'), 14); assert.equal(L.calcolo('20−6÷3'), 18); assert.equal(L.calcolo(' 25 + 13,50 '), 38.5);
  assert.equal(L.calcolo(''), null); assert.equal(L.calcolo(null), null);
  for (const t of ['25+', '+25', '25++3', 'abc', '25+a', '10÷0', '-5', '1.234,50', '2^3', '(2+3)', 'alert(1)']) assert.ok(Number.isNaN(L.calcolo(t)), t);
});

prova('importo: un numero normale dà lo stesso risultato di prima; un calcolo dà il risultato ai centesimi; sotto zero o scritto male = NaN', () => {
  const prima = t => { const s = String(t == null ? '' : t).trim().replace(/\s/g, '').replace(',', '.'); if (s === '') return null; const x = Number(s); return isFinite(x) && x >= 0 ? Math.round(x * 100) / 100 : NaN; };
  for (const t of ['135,50', '135.5', '0', '0,005', ' 12 ', '', null, undefined, '-5', 'abc', '1.234,50', '5e3', '88,47', '1000']) {
    const a = prima(t), b = L.importo(t);
    assert.ok(Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b)), String(t));
  }
  assert.equal(L.importo('25+13,50'), 38.5); assert.equal(L.importo('100÷3'), 33.33); assert.equal(L.importo('3×12,90'), 38.7);
  assert.ok(Number.isNaN(L.importo('10−20'))); assert.ok(Number.isNaN(L.importo('25+')));
});

prova('rigaCalcolo: «= 38,50»; niente mentre si scrive il segno o senza calcolo; in parole quando non torna', () => {
  assert.deepEqual(L.rigaCalcolo('25+13,50'), { testo: '= 38,50', errore: false });
  assert.deepEqual(L.rigaCalcolo('2,5×10000'), { testo: '= 25.000,00', errore: false });
  for (const t of ['', '135,50', '25+', '3×']) assert.deepEqual(L.rigaCalcolo(t), { testo: '', errore: false }, t);
  assert.deepEqual(L.rigaCalcolo('10÷0'), { testo: 'Il calcolo non torna', errore: true });
  assert.deepEqual(L.rigaCalcolo('25+a'), { testo: 'Il calcolo non torna', errore: true });
  assert.deepEqual(L.rigaCalcolo('10−20'), { testo: 'Il risultato è sotto zero', errore: true });
  assert.equal(L.eCalcolo('135,50'), false); assert.equal(L.eCalcolo('-5'), false); assert.equal(L.eCalcolo('25+13'), true);
});

prova('nel modulo: i tasti + − × ÷ nascosti finché non si tocca una delle quattro caselle; con la casella compaiono, uscendo spariscono', async () => {
  const s = await apri();
  assert.match(s.f.innerHTML, /<div class="vn-calc" id="v-calc" hidden><button type="button" data-segno="\+" aria-label="più">\+<\/button><button type="button" data-segno="−" aria-label="meno">−<\/button><button type="button" data-segno="×" aria-label="per">×<\/button><button type="button" data-segno="÷" aria-label="diviso">÷<\/button><output id="v-calc-esito"/);
  assert.equal(s.$('v-calc').hidden, true);
  for (const id of ['v-prezzo', 'v-incassato', 'v-sconto', 'v-vp']) {
    evento(s.$(id), 'focus'); assert.equal(s.$('v-calc').hidden, false, id);
    evento(s.$(id), 'blur'); assert.equal(s.$('v-calc').hidden, true, id);
  }
  evento(s.$('v-prodotto'), 'focus'); assert.equal(s.$('v-calc').hidden, true);   // le altre caselle no
});

prova('i tasti: il segno entra dove sta il cursore; il tocco non toglie la casella (touchstart e mousedown fermati), il risultato a destra', async () => {
  const s = await apri();
  const i = scrivi(s, 'v-incassato', '2513,50');
  i.selectionStart = i.selectionEnd = 2;   // il cursore fra 25 e 13,50
  let fermato = 0;
  tasto(s, '+').dispatchEvent({ type: 'touchstart', preventDefault() { fermato++; } });
  assert.equal(i.value, '25+13,50'); assert.equal(fermato, 1);
  assert.equal(s.$('v-calc-esito').textContent, '= 38,50'); assert.equal(s.$('v-calc-esito').className, '');
  tasto(s, '×').dispatchEvent({ type: 'mousedown', preventDefault() { fermato++; } });   // col mouse: il mousedown non porta via la casella…
  assert.equal(fermato, 2); assert.equal(i.value, '25+13,50');
  i.selectionStart = i.selectionEnd = i.value.length;
  tasto(s, '×').onclick();   // …e il click mette il segno
  assert.equal(i.value, '25+13,50×'); assert.equal(s.$('v-calc-esito').textContent, '');   // sta ancora scrivendo
  i.value = '25+13,50×2'; evento(i, 'input');
  assert.equal(s.$('v-calc-esito').textContent, '= 52,00');
  i.value = '25÷0'; evento(i, 'input');
  assert.equal(s.$('v-calc-esito').textContent, 'Il calcolo non torna'); assert.equal(s.$('v-calc-esito').className, 'no');
});

prova('i conti di sempre leggono il risultato: sconto calcolato, riga del prezzo e provvigione; uscendo dalla casella resta il numero', async () => {
  const s = await apri();
  scrivi(s, 'v-prezzo', '45,90'); evento(s.$('v-prezzo'), 'blur');
  const i = scrivi(s, 'v-incassato', '25+13,50');
  assert.equal(s.$('v-sconto').value, '7,40');   // 45,90 − 38,50
  assert.match(s.$('v-riga-prezzo').innerHTML, /^Sconto 7,40 € \(16%\) · il cliente paga 38,50 €/);
  evento(i, 'blur');
  assert.equal(i.value, '38,50'); assert.equal(s.$('v-sconto').value, '7,40');
  const vp = scrivi(s, 'v-vp', '2×25');
  assert.equal(s.$('v-provv').textContent, 'Provvigione stimata: 27,60 €');   // come 50,00 VP scritto a mano (prova_vendita_consegna)
  evento(vp, 'blur'); assert.equal(vp.value, '50,00');
  const sc = scrivi(s, 'v-sconto', '45,90−40'); evento(sc, 'blur');
  assert.equal(sc.value, '5,90'); assert.equal(s.$('v-sconto-come').textContent, 'scritto da te');
});

prova('un calcolo scritto male resta com\'è uscendo, e Salva non salva e lo dice; quello giusto si salva come numero', async () => {
  let s = await apri();
  s.f.querySelectorAll('[data-brand]')[0].onclick(); s.$('v-prodotto').value = 'Prodotto finto';
  const vp = scrivi(s, 'v-vp', '3×'); evento(vp, 'blur');
  assert.equal(vp.value, '3×');
  await s.$('invia').onclick();
  assert.equal(s.scritte.length, 0); assert.deepEqual(s.avvisi, ['Il calcolo in «VP di vendita» non torna']);
  scrivi(s, 'v-incassato', '10−20');
  vp.value = '3×12,90';
  await s.$('invia').onclick();
  assert.equal(s.scritte.length, 0); assert.equal(s.avvisi[1], 'Il calcolo in «Incassato» non torna');
  // tutto giusto: i calcoli diventano numeri anche senza uscire dalla casella
  s = await apri();
  s.f.querySelectorAll('[data-brand]')[0].onclick(); s.$('v-prodotto').value = 'Prodotto finto';
  scrivi(s, 'v-prezzo', '2×22,95'); scrivi(s, 'v-incassato', '25+13,50'); scrivi(s, 'v-vp', '3×12,90');
  await s.$('invia').onclick();
  assert.equal(s.scritte.length, 1, s.avvisi.join());
  const r = s.scritte[0][1];
  assert.equal(r.prezzo_pubblico, 45.9); assert.equal(r.incassato, 38.5); assert.equal(r.vp, 38.7); assert.equal(r.sconto, 7.4);
});

prova('un numero normale si salva come prima (nessun calcolo, nessun avviso)', async () => {
  const s = await apri();
  s.f.querySelectorAll('[data-brand]')[0].onclick(); s.$('v-prodotto').value = 'Prodotto finto';
  scrivi(s, 'v-prezzo', '150'); scrivi(s, 'v-incassato', '140'); scrivi(s, 'v-vp', '88,47');
  await s.$('invia').onclick();
  assert.equal(s.scritte.length, 1); assert.deepEqual(s.avvisi, ['Vendita registrata']);
  const r = s.scritte[0][1];
  assert.equal(r.prezzo_pubblico, 150); assert.equal(r.incassato, 140); assert.equal(r.vp, 88.47); assert.equal(r.sconto, 10);
});

prova('la grafica (index.html): spazio sotto i tasti, tasti che si stringono su un iPhone stretto, tasti nascosti con hidden, le due caselle affiancate alla stessa altezza', () => {
  assert.match(html, /\.vn-calc \{ display: flex; gap: 6px; align-items: center; margin: 6px 0 18px; \}/);
  // (Regia 20/12) su un iPhone stretto si stringono i tasti (36-52 px, alti 44), non il risultato
  assert.match(html, /\.vn-calc button \{ flex: 1 1 0; min-width: 36px; max-width: 52px; height: 44px;/);
  assert.match(html, /\.vn-calc output \{ flex: none; margin-left: auto;[^}]*white-space: nowrap; \}/);
  assert.match(html, /\.vn-calc\[hidden\] \{ display: none; \}/);
  assert.match(html, /\.vn-due\.meta > \.campo \{ display: flex; flex-direction: column; \}/);
  assert.match(html, /\.vn-due\.meta > \.campo > label \{ flex: 1; align-items: flex-end; \}/);
});

(async () => {
  for (const [nome, fn] of coda) { await fn(); ok++; console.log('OK  ' + nome); }
  console.log(`\n${ok} prove superate`);
})().catch(e => { console.error(e); process.exit(1); });
