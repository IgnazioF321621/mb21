// Prova della veste de «La rotta» per tutte le altre pagine (Ignazio 25/12/2026, pagina-veste-rotta.js): chi non ha un disegno suo si veste, chi ce l'ha no, si torna indietro con un false.
// Uso: node tools/banco/prova_veste_rotta.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const VR = leggi('pagina-veste-rotta.js'), IDX = leggi('index.html'), RT = leggi('pagina-rotta.js');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };
const nuovo = ({ v5 = true, testo = VR } = {}) => {
  const classi = new Set(), ctx = { OGGI_V5: v5, aspetto: 'scuro', barra: 0, dentro: null, figli: 1, Node: class {} };
  ctx.app = { classList: { contains: k => classi.has(k), toggle: k => (classi.has(k) ? classi.delete(k) : classi.add(k)) }, querySelector: () => ctx.dentro, get childElementCount() { return ctx.figli; } };
  ctx.aspettoAdesso = () => ctx.aspetto; ctx.coloreBarra = () => ctx.barra++;
  ctx.finestre = []; ctx.document = { querySelectorAll: () => ctx.finestre }; ctx.vestite = []; ctx.vestiFinestra = f => ctx.vestite.push(f);
  vm.createContext(ctx); vm.runInContext(testo, ctx);
  return { ctx, vesti: () => { ctx.vestiPagina(); return [...classi].sort().join(' '); } };
};

prova('una pagina senza disegno suo prende la veste, nell\'aspetto scelto', () => {
  const { ctx, vesti } = nuovo();
  assert.equal(vesti(), 'rt rt-ag rt-ve scuro');
  assert.equal(vesti(), 'rt rt-ag rt-ve scuro');   // ridisegnata: uguale
  ctx.aspetto = 'chiaro'; assert.equal(vesti(), 'chiaro rt rt-ag rt-ve');
  ctx.finestre = ['f']; vesti(); assert.deepEqual([...ctx.vestite], ['f']); ctx.barra--;   // la finestra aperta insieme alla pagina
  assert.equal(ctx.barra, 3);   // il colore della barra del telefono la segue
});
prova('una pagina con il disegno suo resta com\'è, e la veste si toglie quando ci si arriva', () => {
  const { ctx, vesti } = nuovo(); vesti();
  ctx.dentro = {}; assert.equal(vesti(), '');
  ctx.dentro = null; ctx.figli = 0; assert.equal(vesti(), '');
});
prova('spenta (o senza v5) niente cambia', () => {
  assert.match(VR, /^const VESTE_ROTTA = true;/m);
  assert.equal(nuovo({ testo: VR.replace('const VESTE_ROTTA = true;', 'const VESTE_ROTTA = false;') }).vesti(), '');
  assert.equal(nuovo({ v5: false }).vesti(), '');
});
prova('gli agganci: ordine degli script, barra del telefono, colori solo sotto la veste', () => {
  const p = IDX.indexOf('src="pagina-veste-rotta.js?v='); assert.ok(p > IDX.indexOf('src="pagina-rotta.js?v='));
  assert.match(RT, /function paginaRotta\(\) \{ return app\.querySelector\('\.rt'\) \|\| \(String\(app\.className\)\.split\(' '\)\.includes\('rt'\) \? app : null\); \}/);
  assert.equal(RT.split('paginaRotta()').length, 4);   // la barra del telefono e le finestre seguono anche #app vestito
  assert.match(IDX, /html:has\(:where\(main\) \.rt\.scuro, :where\(main\)\.rt\.scuro\) body/);
  const css = IDX.slice(IDX.indexOf('/* ── Tutte le altre pagine con la veste'), IDX.indexOf('/* ── La Lista Nomi con la veste')).replace(/\/\*[\s\S]*?\*\//g, '');
  const regole = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].map(m => m[1].trim()).filter(s => s && !s.startsWith('@'));
  assert.ok(regole.length > 60);
  for (const s of regole) assert.match(s, /^(html:has\()?(main)?\.rt-ve/, s);
});
console.log(`\n${ok} prove riuscite`);
