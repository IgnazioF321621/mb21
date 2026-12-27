// Gli auguri già scritti nei compleanni dell'Agenda (Ignazio 27/12/2026): i tre tasti aprono la chat con lo stesso messaggio per tutti, col nome, da cambiare prima
// di inviare; negli altri punti dell'app i tasti aprono la chat vuota, come prima. Nomi e numeri finti. Uso: node tools/banco/prova_auguri.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const PL = leggi('pagina-lista.js'), PA = leggi('pagina-agenda.js');
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

let ok = 0;
function prova(nome, fn) { fn(); ok++; console.log('✓', nome); }
const mondo = computer => {
  const c = { esc, ic: n => `[${n}]`, classeCat: () => 'cat', MB21Lista: L, sulComputer: () => computer, schedaFuori: () => '' };
  vm.createContext(c);
  vm.runInContext(PL.slice(PL.indexOf('const ICONE_CONTATTA = {'), PL.indexOf('\nfunction disegnaLista'))
    + PA.slice(PA.indexOf('function auguri('), PA.indexOf('const compleanniScritti =')) + ';this.F = { contattaHtml, compleannoHtml, auguri };', c);
  return c.F;
};
const link = html => [...html.matchAll(/href="([^"]*)"/g)].map(m => m[1].replace(/&amp;/g, '&'));
const testoDi = url => decodeURIComponent(url.split(/[?&](?:text|body)=/)[1] || '');
const nora = { id: 'c1', nome: 'Nora Bellini', telefono: '+39 333 0000001', categoria: 'Prospect' };

prova('il messaggio: gli auguri col nome di battesimo, festa e torta prima del brindisi, poi il bacio; senza nome sta in piedi lo stesso', () => {
  const { auguri } = mondo(false);
  assert.equal(auguri(' Nora  Bellini'), 'Tanti auguri di buon compleanno, Nora! Oggi si festeggia! 🎉🎂 Un brindisi a te 🥂 e un bacio grande 😘');
  assert.ok(auguri(null).startsWith('Tanti auguri di buon compleanno! Oggi'));
});
prova('telefono: SMS, WhatsApp e Telegram aprono la chat della persona con gli auguri interi, emoji comprese', () => {
  const F = mondo(false), l = link(F.compleannoHtml(nora, false));
  assert.deepEqual(l.map(u => u.split('?')[0]), ['sms:+393330000001', 'https://wa.me/393330000001', 'https://t.me/+393330000001']);
  for (const u of l) assert.equal(testoDi(u), F.auguri('Nora'));
});
prova('computer: lo stesso, nei programmi', () => {
  const F = mondo(true), l = link(F.compleannoHtml(nora, false));
  assert.ok(l[1].startsWith('whatsapp://send?phone=393330000001&text=')); assert.ok(l[2].startsWith('tg://resolve?phone=393330000001&text='));
  for (const u of l) assert.equal(testoDi(u), F.auguri('Nora'));
});
prova('uguale per tutti: cambiano solo il numero e il nome', () => {
  const F = mondo(false), altro = { ...nora, id: 'c2', nome: 'Davide Corsi', telefono: '+393330000002' };
  assert.deepEqual(link(F.compleannoHtml(altro, false)).map(u => testoDi(u).replace('Davide', 'Nora')), link(F.compleannoHtml(nora, false)).map(testoDi));
});
prova('altrove i tasti aprono la chat vuota, come prima; senza numero restano spenti', () => {
  const F = mondo(false);
  assert.deepEqual(link(F.contattaHtml('+393330000001')), ['tel:+393330000001', 'sms:+393330000001', 'https://wa.me/393330000001', 'https://t.me/+393330000001']);
  assert.equal((F.compleannoHtml({ ...nora, telefono: null }, false).match(/ spento"/g) || []).length, 3);
});
console.log(`\n${ok} prove superate`);
