// Prova della nota Pagine 212 (29/11/2026): tirando il bordo in basso (nota 209) un compito (cosa da fare) si ferma a 10 ore e uno spazio a 12, i limiti
// del database (cose_da_fare.durata 5-600, spazi.durata 5-720); prima, oltre, «Durata non salvata: controlla la connessione». Gli appuntamenti come prima.
// Codice vero di pagina-agenda.js (muoviBordo), dati finti. Uso: node tools/banco/prova_bordo_limite_212.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const A = require('../../agenda.js');
const PA = fs.readFileSync(path.join(__dirname, '../../pagina-agenda.js'), 'utf8');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
const riga = inizio => (PA.match(new RegExp('^' + inizio + '.*$', 'm')) || [''])[0];
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

// un blocco alle 08:00 lungo `durata`, in una colonna di 24 ore da 60 px l'ora; `giu` = di quanti pixel si tira il bordo
function tira(tipo, durata, giu) {
  const eti = { tagName: 'SMALL', textContent: '' };
  const b = { cima: 480, durata0: durata, ora0: '08:00', alt: 60, alto0: durata, da: 0, ore: { style: { height: '1440px' } },
    el: { style: {}, querySelector: s => (s === 'small' ? eti : null) }, ...(tipo === 'spazio' ? { spazioB: { id: 's1' } } : tipo === 'cosa' ? { cosa: { id: 'c1' } } : { e: { id: 'a1' } }) };
  const ctx = { MB21Agenda: A, TR: { y0: 0 }, Math, Infinity };
  vm.createContext(ctx);
  vm.runInContext([riga('const DURATA_MAX_BORDO = '), riga('const durataMaxBordo = '), pezzo(PA, 'function muoviBordo'), 'this.muovi = muoviBordo;'].join('\n'), ctx);
  ctx.muovi(b, giu);
  return { durata: b.fine - b.cima, testo: eti.textContent };
}

prova('Un compito tirato fino a sera si ferma a 10 ore (08:00 – 18:00)', () => {
  const r = tira('cosa', 60, 14 * 60);
  assert.equal(r.durata, 600); assert.equal(r.testo, '08:00 – 18:00');
});

prova('Uno spazio si ferma a 12 ore (08:00 – 20:00)', () => {
  const r = tira('spazio', 60, 14 * 60);
  assert.equal(r.durata, 720); assert.equal(r.testo, '08:00 – 20:00');
});

prova('Un appuntamento come prima: senza limite, fino alla fine della giornata', () => {
  assert.equal(tira('azione', 60, 14 * 60).durata, 900);
  assert.equal(tira('azione', 60, 20 * 60).durata, 960);   // mezzanotte
});

prova('Sotto i limiti nulla cambia: scatti di 15 minuti, almeno 15', () => {
  assert.equal(tira('cosa', 60, 50).durata, 105);
  assert.equal(tira('spazio', 60, -200).durata, 15);
  assert.equal(tira('cosa', 600, 0).durata, 600);
});

prova('I limiti sono quelli del database (migrazioni) e valgono nel gesto vero', () => {
  const MIG = path.join(__dirname, '../../supabase/migrations');
  const tutto = fs.readdirSync(MIG).map(f => fs.readFileSync(path.join(MIG, f), 'utf8')).join('\n');
  assert.match(tutto, /alter table public\.cose_da_fare\n  add column ora    time,\n  add column durata smallint check \(durata between 5 and 600\);/);
  assert.match(tutto, /durata    smallint not null default 60 check \(durata between 5 and 720\),/);   // spazi
  assert.match(riga('const DURATA_MAX_BORDO = '), /\{ spazio: 720, cosa: 600 \}/);
  assert.match(pezzo(PA, 'function muoviBordo'), /Math\.min\(1440, fondo, b\.cima \+ durataMaxBordo\(b\),/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
