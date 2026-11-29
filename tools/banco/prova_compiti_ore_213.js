// Prova della nota Pagine 213 (Ignazio 29/11/2026): (1) «nello spazio dove si inseriscono i compiti la scritta "cosa c'è..." è lunga e non serve,
// semplifica» → «Nuovo compito…» in tutti i campi dei Compiti (una costante sola, MB21Agenda.SEGNAPOSTO_COMPITO); (2) «come mai gli orari nei giorni
// mi iniziano dalle 15:00?» → «proviamo la A ma fino alle 22»: Giorni e Settimana dalle 8 alle 22 come il Giorno, più larghe con un impegno prima o dopo.
// Codice vero, dati finti. Uso: node tools/banco/prova_compiti_ore_213.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = require('../../agenda.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const PA = leggi('pagina-agenda.js'), PL = leggi('pagina-lista.js'), IDX = leggi('index.html'), PO = leggi('pagina-oggi.js');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

prova('«Nuovo compito…» in tutti i campi dei Compiti: Giorno, Oggi, Settimana/Mese, Pianifica e scheda contatto', () => {
  assert.equal(A.SEGNAPOSTO_COMPITO, 'Nuovo compito…');
  assert.equal((PA.match(/nuovaCosaHtml\('giorno', MB21Agenda\.SEGNAPOSTO_COMPITO\)/g) || []).length, 3);   // nota 223: anche il foglio piccolo del «+ Compito»
  assert.match(PA, /nuovaCosaHtml\(scala, MB21Agenda\.SEGNAPOSTO_COMPITO\)/);
  assert.match(PA, /nuovaCosaHtml\('settimana', MB21Agenda\.SEGNAPOSTO_COMPITO\)/);
  assert.match(PL, /<input type="text" placeholder="\$\{esc\(MB21Agenda\.SEGNAPOSTO_COMPITO\)\}" autocomplete="off">/);
  for (const [nome, src] of [['pagina-agenda.js', PA], ['pagina-lista.js', PL], ['index.html', IDX], ['pagina-oggi.js', PO]])
    assert.doesNotMatch(src, /placeholder="[^"]*c'è da fare|'Cosa c\\'è da fare[^']*'\)|Aggiungi un compito…/, nome);
});

prova('Le ore di Giorni e Settimana: con un impegno alle 15 si parte lo stesso dalle 8 (il caso di Ignazio) e si arriva alle 22', () => {
  const alle = (ora, min) => ({ cima: A.inMinuti(ora), alta: min });
  assert.deepEqual(A.oreUtili([alle('15:00', 60), alle('17:30', 90)]), { da: 8 * 60, a: 22 * 60 });
  assert.deepEqual(A.oreUtili([]), { da: 8 * 60, a: 22 * 60 });
});

prova('Si allargano da sole con un impegno prima delle 8 o dopo le 22, mai oltre la mezzanotte', () => {
  const alle = (ora, min) => ({ cima: A.inMinuti(ora), alta: min });
  assert.deepEqual(A.oreUtili([alle('07:15', 30)]), { da: 7 * 60, a: 22 * 60 });
  assert.deepEqual(A.oreUtili([alle('21:30', 60)]), { da: 8 * 60, a: 23 * 60 });
  assert.deepEqual(A.oreUtili([alle('23:00', 120)]), { da: 8 * 60, a: 24 * 60 });
});

prova('Una regola sola con il Giorno (estremiGriglia, 8 → 22) e la usa la griglia di Giorni e Settimana', () => {
  const blocchi = [{ cima: 900, alta: 60 }, { cima: 400, alta: 30 }];
  assert.deepEqual(A.oreUtili(blocchi), A.estremiGriglia(blocchi));
  assert.equal(A.ORA_DA, 8); assert.equal(A.ORA_A, 22);
  assert.match(PA, /const \{ da, a \} = A\.oreUtili\(tutti\);/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
