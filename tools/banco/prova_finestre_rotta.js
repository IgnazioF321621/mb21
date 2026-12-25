// Le finestre con la grafica de «La rotta» (Ignazio 25/12/2026): ogni .velo prende la veste della pagina che ha sotto, in un punto solo (vestiFinestra).
// Uso: node tools/banco/prova_finestre_rotta.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
function prova(nome, fn) { fn(); ok++; console.log('OK  ' + nome); }
const js = leggi('pagina-rotta.js'), html = leggi('index.html');
const pezzo = js.slice(js.indexOf('const FINESTRE_ROTTA'), js.indexOf('if (typeof MutationObserver', js.indexOf('function vestiFinestra')));
function veste(classe, pagina, { spento, nodo = 1 } = {}) {
  const messe = [], el = { nodeType: nodo, matches: s => s.split(', ').includes('.' + classe), classList: { add: (...c) => messe.push(...c) } };
  const app = { querySelector: () => pagina && { classList: { contains: c => c === pagina } } };
  new Function('app', 'el', (spento ? pezzo.replace('= true', '= false') : pezzo) + '\nvestiFinestra(el);')(app, el);
  return messe.join(' ');
}

prova('sopra una pagina nuova la finestra è scura o chiara come lei; anche gli avvisi e il nome che si trascina', () => {
  assert.equal(veste('velo', 'scuro'), 'rt rt-ag rf scuro');
  assert.equal(veste('velo', 'chiaro'), 'rt rt-ag rf chiaro');
  for (const c of ['toast', 'avviso-ricevuto', 'pn-fantasma']) assert.equal(veste(c, 'scuro'), 'rt rt-ag rf scuro');
});
prova('sopra una pagina ancora vecchia resta com\'era; le altre cose non si toccano; FINESTRE_ROTTA = false torna indietro', () => {
  assert.equal(veste('velo', null), '');
  assert.equal(veste('altro', 'scuro'), '');
  assert.equal(veste('velo', 'scuro', { nodo: 3 }), '');
  assert.equal(veste('velo', 'scuro', { spento: true }), '');
});
prova('una finestra o un avviso non cambia sfondo né larghezza della pagina sotto: le regole di html guardano solo dentro main', () => {
  assert.doesNotMatch(html, /html:has\(\.rt[.) ]|html:has\(\.rt-ag/);
  assert.match(html, /html:has\(:where\(main\) \.rt-ag\) main/);
});
prova('ogni finestra entra direttamente nel corpo della pagina, dove vestiFinestra la vede', () => {
  const file = fs.readdirSync(path.join(__dirname, '../..')).filter(f => /\.js$/.test(f)).concat('index.html');
  for (const f of file) {
    const t = leggi(f), nate = (t.match(/\bvelo\.className = 'velo/g) || []).length, entrate = (t.match(/document\.body\.appendChild\(velo\)/g) || []).length;
    assert.ok(entrate >= nate, `${f}: ${nate} finestre, ${entrate} messe nel corpo`);
  }
});
console.log(`\n${ok} prove riuscite`);
