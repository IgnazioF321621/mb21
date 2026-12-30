// Il movimento dell'app (Ignazio 30/12/2026): si muove una volta sola ciò che cambia per un tocco, mai ciò che si ridisegna; con «Riduci movimento» niente.
// Uso: node tools/banco/prova_movimento.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
function prova(nome, fn) { fn(); ok++; console.log('OK  ' + nome); }
const js = leggi('pagina-movimento.js'), html = leggi('index.html');

// Un browser finto: `mosse` = chi si è mosso
function banco({ riduci = false, attesa = false } = {}) {
  const mosse = [], stato = { attesa, scheda: false };
  class Element { constructor(nome, classi = '', figli = []) { Object.assign(this, { nome, figli, children: figli, nodeType: 1, dataset: {}, isConnected: true }); this.classi = classi.split(' '); this.classList = { contains: c => this.classi.includes(c) }; }
    set className(v) { this.classi = v.split(' '); } get className() { return this.classi.join(' '); }
    get firstElementChild() { return this.figli[0] || null; }
    matches(s) { return s.split(', ').some(x => this.classi.includes(x.slice(1))); }
    querySelector(s) { return s === 'h3, .mc-testa b' ? (this.titolo ? { textContent: this.titolo } : null) : this.fissi && s.includes('.ls-giro') ? {} : null; }
    cloneNode() { return new Element(this.nome + '-copia', this.className); } setAttribute() {} removeAttribute() {} remove() { this.isConnected = false; }
    animate(passi, o) { mosse.push(this.nome); return { o }; } }
  const corpo = new Element('body'); corpo.appendChild = x => { x.nome = x.nome || 'ombra'; };
  const blocchi = [new Element('testata'), new Element('elenco'), Object.assign(new Element('coda'), { fissi: true })], app = new Element('app', '', blocchi), sezione = new Element('sezione');
  app.querySelector = s => (s === '.rt-attesa' ? (stato.attesa ? {} : null) : s === '#scheda-cose' ? (stato.scheda ? {} : null) : s === '#sezione' ? sezione : null);
  app.querySelectorAll = () => [];
  const ctx = { Element, app, document: { body: corpo, createElement: () => new Element(''), addEventListener() {} }, matchMedia: () => ({ matches: riduci }),
    ST: { tab: 'oggi', utente: {} }, LS: { contatto: null, sezione: 'dati' }, LV: { vista: 'home' }, AG: { vista: 'giorno' }, RP: {}, AD: {} };
  vm.createContext(ctx); vm.runInContext(js + ';Object.assign(this, { mvPagina, mvCorpo, mvScorre })', ctx);
  const via = () => mosse.splice(0).join(' ');
  return { ctx, stato, Element, pagina: () => { ctx.mvPagina(); return via(); }, corpo: (entra, esce = []) => { esce.forEach(x => { x.isConnected = false; }); ctx.mvCorpo([{ addedNodes: entra, removedNodes: esce }]); return via(); } };
}

prova('la pagina nuova affiora, ciò che contiene pezzi fissati allo schermo non si sposta; ridisegnata con gli stessi contenuti resta ferma', () => {
  const b = banco();
  assert.equal(b.pagina(), 'app testata elenco');
  assert.equal(b.pagina(), '');
  b.ctx.ST.tab = 'lista'; assert.equal(b.pagina(), 'app testata elenco');
});
prova('«Carico…» compare subito e il movimento è uno solo, quando arriva il contenuto', () => {
  const b = banco({ attesa: true });
  assert.equal(b.pagina(), ''); b.stato.attesa = false;
  assert.equal(b.pagina(), 'elenco elenco coda'); assert.equal(b.pagina(), '');   // il titolo, già in vista, non lampeggia
});
prova('nella scheda, da una linguetta all\'altra si muove solo la sezione', () => {
  const b = banco(); b.pagina(); b.stato.scheda = true; b.ctx.LS.contatto = { id: 'c1' };
  assert.equal(b.pagina(), 'app testata elenco');
  b.ctx.LS.sezione = 'azioni'; assert.equal(b.pagina(), 'sezione sezione'); assert.equal(b.pagina(), '');
});
prova('un foglio sale con la sua ombra; chiuso, si schiarisce l\'ombra; lo stesso foglio ridisegnato sta fermo, uno diverso sale senza lampeggio', () => {
  const b = banco(), velo = t => Object.assign(new b.Element('velo', 'velo', [new b.Element('foglio')]), { titolo: t }), uno = velo('Uno'), due = velo('Uno'), tre = velo('Tre');
  assert.equal(b.corpo([uno]), 'velo foglio');
  assert.equal(b.corpo([due], [uno]), 'ombra');
  assert.equal(b.corpo([tre], [due]), 'ombra foglio');
  assert.equal(b.corpo([], [tre]), 'ombra');
});
prova('un avviso entra ed esce; uno nuovo prende il posto di quello di prima; la copia che esce non fa altre copie', () => {
  const b = banco(), t = () => new b.Element('avviso', 'toast'), uno = t(), due = t();
  assert.equal(b.corpo([uno]), 'avviso'); assert.equal(b.corpo([due], [uno]), 'avviso'); assert.equal(b.corpo([], [due]), 'avviso-copia');
  const copia = t(); copia.dataset.mvVia = '1'; assert.equal(b.corpo([copia]), ''); assert.equal(b.corpo([], [copia]), '');
});
prova('con «Riduci movimento» non si muove niente, in nessuna pagina', () => {
  const b = banco({ riduci: true }), v = new b.Element('velo', 'velo', [new b.Element('foglio')]);
  assert.equal(b.pagina(), ''); assert.equal(b.corpo([v]), ''); assert.equal(b.corpo([], [v]), ''); assert.equal(b.ctx.mvScorre(), 'auto'); assert.equal(banco().ctx.mvScorre(), 'smooth');
  assert.match(html, /@media \(prefers-reduced-motion: reduce\) \{ \*, \*::before, \*::after \{ animation-duration: \.01ms !important[^}]*transition: none !important/);
  assert.doesNotMatch(html.slice(html.indexOf('── Il movimento')), /:active[^}]*scale/);   // un tasto che si stringe sotto la freccia perde il clic
  for (const f of fs.readdirSync(path.join(__dirname, '../..')).filter(x => /\.js$/.test(x)).concat('index.html')) assert.doesNotMatch(leggi(f), /behavior: ?'smooth'/, f);
});
prova('si muovono solo opacità e posizione; si carica dopo le pagine che vestono; le ombre che si chiudono hanno i colori dei fogli', () => {
  const passi = js.match(/(?<=[[,] ?)\{ (opacity|transform|backgroundColor)[^}]*\}/g); assert.ok(passi.length > 10);
  assert.doesNotMatch(js, /\{ (width|height|top|left|margin)/);
  assert.ok(html.indexOf('src="pagina-movimento.js') > html.indexOf('src="pagina-veste-rotta.js'));
  for (const c of ['rgba(16,21,31,.4)', 'rgba(5,9,28,.72)', 'rgba(12,20,48,.5)']) assert.ok(html.split(c).length > 2, c);
});
prova('in Oggi l\'anello si riempie insieme alla cometa', () => {
  const pr = leggi('pagina-rotta.js'), da = pr.indexOf('function rtRiempi'), f = pr.slice(da, pr.indexOf('\n}', da) + 2);
  const el = (tagName, a) => ({ tagName, a, getAttribute: k => a[k], setAttribute(k, v) { a[k] = v; } });
  const segni = Array.from({ length: 6 }, () => el('path', {})), cerchio = [el('circle', { r: 66 })];
  const gira = (s, m, x) => vm.runInNewContext(f + ';rtRiempi(m, x)', { app: { querySelectorAll: () => s }, m, x });
  gira(segni, { t: 6, v: 2 }, 2 / 6); assert.equal(segni.filter(x => x.a.class === 'rt-pieno').length, 2);
  gira(cerchio, { t: 45, v: 31 }, 31 / 45); assert.equal(cerchio[0].a['stroke-dasharray'], '285.7 414.7');
  gira(segni, null, 0);
});
console.log(`\n${ok} prove riuscite`);
