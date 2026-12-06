// Prova della nota Pagine 241 (Ignazio 06/12/2026, «A»): la nota della persona arriva a 300 caratteri (prima 50) nel modulo «Nuovo nome» e nei Dati
// della scheda, in un riquadro che si allunga scrivendo, con il conto sotto; la nota dell'azione da 200 a 300. Nessun campo nuovo, niente nel database.
// Dati finti. Uso: node tools/banco/prova_note_241.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js'), A = require('../../agenda.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const PL = leggi('pagina-lista.js'), IDX = leggi('index.html');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK ', nome); };

prova('300 caratteri: la nota della persona e quella dell\'azione (una regola sola per ciascuna)', () => {
  assert.equal(L.MAX_NOTA_PERSONA, 300);
  assert.equal(A.MAX_NOTA, 300);
  assert.doesNotMatch(PL, /max\(50, c && c\.note\)|\{ max: 50 \}/);   // il 50 non c'è più
});
prova('«Nuovo nome»: la nota è un riquadro di più righe, con il conto e che si allunga scrivendo', () => {
  assert.match(PL, /<textarea id="f-note" class="nota-lunga" rows="2" maxlength="\$\{max\(MB21Lista\.MAX_NOTA_PERSONA, c && c\.note\)\}">/);
  assert.match(PL, /<div class="conta" data-conta="f-note"><\/div>/);
  assert.match(PL, /velo\.querySelectorAll\('input, select, textarea'\)\.forEach\(el => \{ el\.oninput = controlla;/);
  assert.match(PL, /allungaNota\(\$\('f-note'\)\);/);
});
prova('Dati della scheda: la nota è un riquadro su tutta la riga; Invio salva come negli altri campi', () => {
  assert.match(PL, /testo\('note', 'Note', c\.note, \{ max: MB21Lista\.MAX_NOTA_PERSONA, pieno: true \}\)/);
  assert.match(PL, /<textarea class="dt-in dt-nota" data-dt="note" rows="2"/);
  assert.match(PL, /radice\.querySelectorAll\('\.dt-in'\)\.forEach/);
  assert.match(PL, /if \(e\.key === 'Enter'\) \{ e\.preventDefault\(\); el\.blur\(\); \}/);
});
prova('Il riquadro si allunga: altezza dal contenuto, e il conto nelle ultime lettere', () => {
  const m = IDX.match(/^function allungaNota\([\s\S]*?\n\}\n/m); assert.ok(m);
  const conti = [];
  const ctx = { contaLettere: (el, p) => conti.push([el.value.length, p]) };
  new Function('ctx', 'with (ctx) { ' + m[0] + '; ctx.f = allungaNota; }')(ctx);
  const el = { value: 'Nota finta lunga', style: {}, scrollHeight: 66 };
  ctx.f(el, 'posto'); assert.equal(el.style.height, '66px'); assert.deepEqual(conti, [[16, 'posto']]);
  const nascosto = { value: '', style: {}, scrollHeight: 0 }; ctx.f(nascosto); assert.equal(nascosto.style.height, 'auto');   // dentro «Altre informazioni» chiuse
  ctx.f(null);
});
console.log(`\n${ok} prove OK`);
