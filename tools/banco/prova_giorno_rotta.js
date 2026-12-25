// Prova de «Il mio giorno» con la veste de «La rotta» (Ignazio 25/12/2026, pagina-giorno-rotta.js): gli stessi campi di prima, le 7 stelle, il giorno a parole. Dati inventati.
// Uso: node tools/banco/prova_giorno_rotta.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const GR = leggi('pagina-giorno-rotta.js'), PD = leggi('pagina-dashboard.js'), IDX = leggi('index.html');
const D = require('../../dashboard.js'), A = require('../../agenda.js');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };
const ctx = { console, MB21Dashboard: D, MB21Agenda: A, MB21Coda: { oggiRoma: () => '2026-12-25' }, OGGI_V5: true, aspettoAdesso: () => 'scuro',
  MESI_LUNGHI: ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'],
  esc: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') };
vm.createContext(ctx); vm.runInContext(GR + ';this.STELLE = RG_STELLE;', ctx);
const campi = Object.fromEntries(D.CAMPI_CHECK.map(([k, etichetta, suggerimento, decimale]) => [k, { etichetta, suggerimento, decimale }]));
const spiega = Object.fromEntries(['contatti', 'pm', 'sponsor_personali', 'sponsor_gruppo', 'consumo', 'vp_clienti', 'tracce', 'pagine', 'open', 'squadra'].map(k => [k, 'spiega ' + k]));
const H = ctx.rgModulo({ data: '2026-12-25', oggi: '2026-12-25', campi, spiega });

prova('ogni id che apriCheck cerca c\'è una volta sola nel modulo nuovo', () => {
  const pezzo = PD.slice(PD.indexOf('function apriCheck('), PD.indexOf('async function libroDiPrima('));
  const ids = new Set([...pezzo.matchAll(/querySelector\('#(ck-[a-z_-]*[a-z])'\)/g)].map(m => m[1]));
  for (const [k] of D.CAMPI_CHECK) { ids.add('ck-' + k); ids.add('ck-campo-' + k); }
  for (const k of ['counseling', 'edificazione', 'no_crossline', 'wes', 'bbs']) ids.add('ck-' + k);
  for (const k of ['contatti', 'pm', 'vp_clienti', 'sponsor_gruppo']) ids.add('ck-auto-' + k);
  ids.delete('ck-x');   // la chiusura del foglio: nella pagina non c'è
  assert.ok(ids.size > 25);
  for (const id of ids) assert.equal(H.split(`id="${id}"`).length, 2, id);
  assert.doesNotMatch(H, /undefined|NaN/);
  for (const k in spiega) assert.equal(H.split('spiega ' + k + '<').length, 2, k);
});
prova('prima quello che si scrive, poi quello che arriva da solo', () => {
  const m = H.indexOf('Arrivano da soli'), su = id => H.indexOf(`id="${id}"`) < m;
  for (const k of ['tracce', 'pagine', 'libro', 'note', 'open', 'counseling', 'edificazione', 'no_crossline', 'sponsor_personali']) assert.ok(su('ck-' + k), k);
  for (const k of ['contatti', 'pm', 'consumo', 'vp_clienti', 'sponsor_gruppo', 'wes', 'bbs']) assert.ok(!su('ck-' + k), k);
});
prova('sette stelle: le stesse righe che valevano «Core», accese solo dove sono fatte, dentro il cielo su ogni schermo', () => {
  assert.deepEqual([...ctx.STELLE].map(x => x[0]), ['pm', 'consumo', 'vp_clienti', 'tracce', 'pagine', 'open', 'squadra']);
  for (const x of ctx.STELLE) assert.match(H, new RegExp(`id="ck-campo-${x[0]}"><i class="rg-st"><svg`), x[0]);
  assert.equal((H.match(/<i class="rg-st"><svg/g) || []).length, 8);   // le 7 righe e la legenda
  for (const [W, HH] of [[320, 226], [390, 226], [728, 256], [1160, 256]]) for (const fatte of [[], ['pm', 'pagine'], ctx.STELLE.map(x => x[0])]) {
    const s = ctx.rgScena(new Set(fatte), W, HH);
    assert.equal((s.match(/polygon points="[^"]*" fill="#FFC94A"/g) || []).length, fatte.length);
    for (const m of s.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"/g)) assert.ok(m[1] > 20 && m[1] < W - 20 && m[2] > 10 && m[2] < HH, `${W}: ${m[1]},${m[2]}`);
    assert.doesNotMatch(s, /NaN|undefined/);
  }
});
prova('il giorno a parole e il suo stato', () => {
  const el = {}, posto = { querySelector: q => (el[q] = el[q] || {}) };
  const g = (d, s) => { ctx.rgGiorno(posto, d, s); return [el['#rg-giorno'].textContent, el['#rg-stato'].textContent]; };
  assert.deepEqual(g('2026-12-25', false), ['Oggi, ven 25 dic ▾', 'da scrivere']); assert.deepEqual(g('2026-12-20', true), ['Dom 20 dic ▾', 'già scritto']);
  assert.deepEqual(g('2025-03-02', null), ['Dom 2 mar 2025 ▾', '']); assert.deepEqual(g('', false), ['Scegli il giorno ▾', '']);
});
prova('− e +: mai sotto zero, le pagine di 5 in 5, e il cambio passa da «input»', () => {
  const campo = { value: '', n: 0, dispatchEvent() { this.n++; } }, tasto = (k, v) => ({ dataset: { rgPasso: String(v), rgCampo: k } });
  const tasti = [tasto('pagine', 1), tasto('pagine', -1), tasto('tracce', 1), tasto('tracce', -1)], altro = { classList: { toggle: () => true }, setAttribute() {} };
  ctx.Event = class {}; ctx.rgCollega({ querySelectorAll: q => (q === '[data-rg-passo]' ? tasti : []), querySelector: q => (/^#ck-(pagine|tracce)$/.test(q) ? campo : altro) });
  tasti[0].onclick(); tasti[0].onclick(); assert.equal(campo.value, '10'); campo.value = '12'; tasti[1].onclick(); assert.equal(campo.value, '7'); tasti[1].onclick(); tasti[1].onclick(); assert.equal(campo.value, '0');
  tasti[3].onclick(); assert.equal(campo.value, '0'); tasti[2].onclick(); assert.equal(campo.value, '1'); assert.equal(campo.n, 7);
});
prova('gli agganci: solo nella pagina, il vuoto vale 0, un giorno non letto non si salva; ordine degli script', () => {
  assert.match(PD, /const rotta = pagina && typeof giornoRotta === 'function' && giornoRotta\(\);/);
  const salva = PD.slice(PD.indexOf("velo.querySelector('#ck-si').onclick"), PD.indexOf('MB21Dashboard.validaCheck(v)'));
  assert.ok(salva.indexOf('letto !== v.data') > 0 && salva.indexOf('letto !== v.data') < salva.indexOf("v[k] = '0';   // lì il campo vuoto"));
  assert.ok(salva.includes('coreLetto !== v.data'));   // né finché non è arrivato il numero degli iscritti del gruppo
  assert.match(PD, /if \(!dalle\) \{ box\.innerHTML = ''; return; \}/);   // le vendite del giorno di prima non coprono − e +
  const cambio = PD.slice(PD.indexOf('const caricaGiorno'), PD.indexOf('const venditeDelGiorno'));
  assert.ok(cambio.includes('gruppoOggi: null') && cambio.indexOf("'.rg-due').inert = true") < cambio.indexOf("'.rg-due').inert = !!error"));
  assert.match(GR, /^const GIORNO_ROTTA = true;/m);
  const p = IDX.indexOf('src="pagina-giorno-rotta.js?v='); assert.ok(p > IDX.indexOf('src="pagina-dashboard.js?v=') && p > IDX.indexOf('src="pagina-rotta.js?v='));
});
console.log(`\n${ok} prove riuscite`);
