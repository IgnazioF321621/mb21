// Prova della nota Pagine 246 (Ignazio 07/12/2026, «A»: nel prompt va solo la traccia scelta): «Basati su una traccia» nel foglio di ogni prompt.
// Ricerca, gruppi, il blocco «Imposta tutto il lavoro su questa traccia» e il testo copiato. Dati finti. Uso: node tools/banco/prova_traccia_246.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const pag = fs.readFileSync(path.join(__dirname, '../../pagina-lista.js'), 'utf8');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };

const righe = [
  { id: 't1', tipo: 'traccia', oratore: 'Oratore Finto', titolo: 'Il no non è per sempre', bsm: 'Dare Seguito', temi: ['Dare Seguito', 'Costanza'],
    plat: 'Punti: un no riguarda il momento · chi richiama con rispetto viene ricordato\nPrincipi:\n- Si riprende dalla vita dell\'altro.\nAzioni:\n- Richiamare dopo un fatto nuovo.' },
  { id: 't2', tipo: 'traccia', oratore: 'Oratore Finto', titolo: 'Avere obiettivi chiari', bsm: 'Avvio', temi: ['Obiettivi'], plat: 'Punti: finto' },
  { id: 't3', tipo: 'traccia', oratore: 'Altra Oratrice Finta', titolo: 'Duplicare il sistema', bsm: 'Sistema', temi: ['Duplicazione', 'Sistema'], plat: 'Punti: finto tre' },
  { id: 'g1#10', tipo: 'libro', oratore: 'Autore Finto', titolo: 'Libro finto', capitolo: 'Cap. 10 · Fine', temi: ['Costanza'], plat: 'Punti: dieci' },
  { id: 'g1#2', tipo: 'libro', oratore: 'Autore Finto', titolo: 'Libro finto', capitolo: 'Cap. 2 · Inizio', temi: ['Credere'], plat: 'Punti: due' },
  { id: 'tx', tipo: 'traccia', oratore: 'Oratore Finto', titolo: 'Senza PLAT', temi: [], plat: '' },
];

prova('gruppiTracce: tracce per oratore (in ordine di titolo), libri coi capitoli nell\'ordine del numero; le righe senza PLAT fuori', () => {
  const g = L.gruppiTracce(righe);
  assert.equal(g.quante, 3);
  assert.deepEqual(g.tracce.map(x => x.oratore), ['Altra Oratrice Finta', 'Oratore Finto']);
  assert.deepEqual(g.tracce[1].righe.map(r => r.id), ['t2', 't1']);
  assert.deepEqual(g.libri.map(l => [l.titolo, l.autore, l.capitoli.map(r => r.id)]), [['Libro finto', 'Autore Finto', ['g1#2', 'g1#10']]]);
});

prova('cercaTracce: ogni parola in oratore, titolo, capitolo, temi o categoria; senza accenti né maiuscole; prima le tracce', () => {
  assert.deepEqual(L.cercaTracce(righe, 'costanza').map(r => r.id), ['t1', 'g1#10']);
  assert.deepEqual(L.cercaTracce(righe, 'NON E PER sempre').map(r => r.id), ['t1']);   // «è» si trova anche scritto «e», con le maiuscole
  assert.deepEqual(L.cercaTracce(righe, 'duplicazione').map(r => r.id), ['t3']);   // dai temi
  assert.deepEqual(L.cercaTracce(righe, 'dare seguito').map(r => r.id), ['t1']);   // dalla categoria BSM
});

prova('cercaTracce: le parole valgono insieme; vuoto = niente; il limite', () => {
  assert.deepEqual(L.cercaTracce(righe, 'oratore finto sempre').map(r => r.id), ['t1']);
  assert.deepEqual(L.cercaTracce(righe, 'inizio libro').map(r => r.id), ['g1#2']);
  assert.deepEqual(L.cercaTracce(righe, '   '), []);
  assert.equal(L.cercaTracce(righe, 'finto', 2).length, 2);
});

prova('bloccoTraccia: «Imposta tutto il lavoro su questa traccia», la citazione del punto, niente idee in più, il PLAT intero', () => {
  const b = L.bloccoTraccia(righe[0]);
  assert.match(b, /^Imposta tutto il lavoro su questa traccia di N21: Oratore Finto — «Il no non è per sempre» \(traccia BSM: Dare Seguito\)\.\n/);
  assert.match(b, /Per ogni consiglio scrivi tra parentesi il punto della traccia da cui viene\./);
  assert.match(b, /Non aggiungere idee che la traccia non contiene; se un punto non si adatta a questa persona, dillo\./);
  assert.ok(b.endsWith(righe[0].plat));
  assert.match(L.bloccoTraccia(righe[4]), /^Imposta tutto il lavoro su questo capitolo di un libro di N21: Autore Finto — «Libro finto», cap\. «Cap\. 2 · Inizio» \(libro\)\./);
  assert.equal(L.bloccoTraccia(null), ''); assert.equal(L.bloccoTraccia(righe[5]), '');
});

prova('Testo copiato: con la traccia va solo lei (scelta A), al posto del materiale automatico; senza, come prima', () => {
  const auto = [righe[1], righe[2]];
  const con = L.testoDaCopiare('PROMPT', auto, null, righe[0]);
  assert.match(con, /^PROMPT\n\nImposta tutto il lavoro su questa traccia/);
  assert.doesNotMatch(con, /Materiale N21 per questo caso|Avere obiettivi chiari|Duplicare il sistema/);
  assert.ok(con.endsWith(L.RICHIESTA_IN_BREVE));
  assert.equal(L.testoDaCopiare('PROMPT', auto, null), L.testoDaCopiare('PROMPT', auto, null, null));
  assert.match(L.testoDaCopiare('PROMPT', auto, null), /Materiale N21 per questo caso/);
  assert.equal(L.conPlat('PROMPT', auto, righe[0]), 'PROMPT\n\n' + L.bloccoTraccia(righe[0]));
  assert.equal(L.conPlat('PROMPT', auto), 'PROMPT\n\n' + L.bloccoPlat(auto));
});

prova('nomeTraccia: il nome corto (tendina chiusa, riga 📚)', () => {
  assert.equal(L.nomeTraccia(righe[0]), 'Oratore Finto «Il no non è per sempre»');
  assert.equal(L.nomeTraccia(righe[4]), 'Autore Finto «Libro finto», Cap. 2 · Inizio');
  assert.equal(L.nomeTraccia(null), '');
});

prova('Il foglio: la tendina in ogni prompt, consigliate = quelle di scegliPlat, «Nessuna: come oggi», la scelta passa a Copia e al titolo da incollare', () => {
  assert.match(pag, /sceltaTraccia\(velo\.querySelector\('#pr-traccia'\), tutte, plat, r => \{/);
  assert.match(pag, /MB21Lista\.testoDaCopiare\(scritto, plat, ultima, traccia\) : MB21Lista\.conPlat\(scritto, plat, traccia\)/);
  assert.match(pag, /titolo: `\$\{scelta\.voce\.titolo\} · con «/);
  const corpo = pag.slice(pag.indexOf('function sceltaTraccia('), pag.indexOf('\n}\n', pag.indexOf('function sceltaTraccia(')));
  assert.match(corpo, /Nessuna: come oggi/);
  assert.match(corpo, /Consigliate per questo prompt/);
  assert.match(corpo, /Cerca per oratore, titolo o tema/);
  assert.match(corpo, /tendina5Html\(/);
  assert.doesNotMatch(corpo, /supa\.|dbq\(/);   // nessuna lettura nuova
});

console.log(`${ok} prove superate`);
