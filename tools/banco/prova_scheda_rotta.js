// Prova della scheda della persona con la veste de «La rotta» (Ignazio 25/12/2026, pagina-scheda-rotta.js): stessi pezzi e stessi id, l'orbita giusta, da quanto non ci si sente. Dati inventati.
// Uso: node tools/banco/prova_scheda_rotta.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const SR = leggi('pagina-scheda-rotta.js'), PL = leggi('pagina-lista.js'), IDX = leggi('index.html'), L = require('../../lista.js');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };
const nuovo = v5 => { const ctx = { MB21Lista: L, MB21Coda: { oggiRoma: () => '2026-12-25' }, OGGI_V5: v5, aspettoAdesso: () => 'chiaro',
  esc: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') }; vm.createContext(ctx); vm.runInContext(SR, ctx); return ctx; };
const ctx = nuovo(true), prima = g => new Date(Date.parse('2026-12-25T12:00:00Z') - g * 86400000).toISOString();

prova('la veste tiene i pezzi nello stesso ordine; spenta, la scheda è quella di prima', () => {
  const h = ctx.vesteScheda('<su>', '<lato>', '<centro>', '<fondo>');
  assert.match(h, /^<div class="rt rt-ag rt-sc chiaro">/);
  assert.equal(h.replace(/<\/?div[^>]*>/g, ''), '<su><lato><centro><fondo>');
  assert.equal(h.split('<div').length, h.split('</div>').length);
  const via = nuovo(false);
  assert.equal(via.vesteScheda('a', 'b', 'c', 'd'), 'abcd'); assert.equal(via.scCielo({}), ''); assert.equal(via.scQuando({}), '');
});
prova('una sola orbita accesa, più vicina alla cometa chi non si sente da più tempo', () => {
  const raggio = c => { const h = ctx.scCielo(c), r = [...h.matchAll(/rx="(\d+)"[^>]*stroke="#FFC94A"/g)]; assert.equal(r.length, 1); assert.doesNotMatch(h, /NaN|undefined/); return Number(r[0][1]); };
  const r = [{}, { ultima_il: prima(500) }, { ultima_il: prima(250) }, { ultima_il: prima(60) }, { ultima_il: prima(3) }].map(raggio);
  assert.deepEqual(r, [...r].sort((a, b) => a - b)); assert.equal(new Set(r).size, 5);
});
prova('da quanto non ci si sente: la frase della Lista, senza codice dentro', () => {
  assert.match(ctx.scQuando({}), />Mai contattato</);
  assert.match(ctx.scQuando({ ultima_il: prima(3), ultimo_tipo: 'Contatto', ultima_fase: '<b>' }), /3 giorni fa · contatto · &lt;b&gt;</);
});
prova('gli agganci in disegnaScheda e l\'ordine degli script', () => {
  const d = PL.slice(PL.indexOf('function disegnaScheda()'), PL.indexOf('function giroHtml('));
  assert.match(d, /app\.innerHTML = vesteScheda\(`/);
  for (const x of ['${scCielo(c)}', '${scQuando(c)}', 'id="indietro"', 'id="sv-targhe"', 'id="scheda-cose"', 'class="sezioni"', 'id="sezione"', '${giroHtml(c)}']) assert.equal(d.split(x).length, 2, x);
  assert.match(SR, /^const SCHEDA_ROTTA = true;/m);
  const p = IDX.indexOf('src="pagina-scheda-rotta.js?v='); assert.ok(p > IDX.indexOf('src="pagina-lista.js?v=') && p > IDX.indexOf('src="pagina-rotta.js?v='));
});
console.log(`\n${ok} prove riuscite`);
