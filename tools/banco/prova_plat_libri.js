// Prova dei PLAT letti dalla nota del libro (Ignazio 01/01/2027: una nota sola per libro, LIBRO e PLAT insieme) accanto alle note per autore.
// tools/plat/plat_sql.py con note finte, in tutti e due i formati. Uso: node tools/banco/prova_plat_libri.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { execFileSync } = require('node:child_process');
const L = require('../../lista.js');
const radice = path.join(__dirname, '../..');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };

// lo script vero, come lo lancia la routine: note → { sql, conti }
function carica(note, temi, tutti, attivi = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'provalibri-'));
  try {
    fs.mkdirSync(path.join(dir, 'note'));
    note.forEach((n, i) => fs.writeFileSync(path.join(dir, `note/${i}.json`), JSON.stringify({ updated: '2027-01-02T10:00:00Z', ...n })));
    fs.writeFileSync(path.join(dir, 't.json'), JSON.stringify(temi)); fs.writeFileSync(path.join(dir, 'g.txt'), (tutti || note.map(n => n.id)).join('\n'));
    fs.writeFileSync(path.join(dir, 'a.json'), JSON.stringify(attivi));
    const out = execFileSync('python3', ['-I', path.join(radice, 'tools/plat/plat_sql.py'), path.join(dir, 'note'), path.join(dir, 't.json'), path.join(dir, 'o.sql'),
      '--parziale', path.join(dir, 'g.txt'), '--libri', path.join(dir, 'a.json')], { encoding: 'utf8' });
    const sql = fs.readFileSync(path.join(dir, 'o.sql'), 'utf8');
    return { sql, conti: JSON.parse(out.trim().split('\n').at(-1)), id: [...sql.matchAll(/values \('([^']+)'/g)].map(m => m[1]) };
  } finally { fs.rmSync(dir, { recursive: true }); }
}
const h = (l, t) => `<h${l} style="--en-nodeId:x;">${t}</h${l}>`, p = t => `<div>${t}</div>`;
const capPlat = (l, t, testo) => h(l, t) + h(l + 1, 'Punto di ' + t) + p(testo) + h(l + 1, 'Azioni') + `<ol><li><div>Azione di ${t}</div></li></ol>` + h(l + 1, 'Termini ✔') + p('<b>Parola</b> — Definizione');
const MB = '<hr/><div><b><i>MB21:</i></b><i> Tempo · Obiettivi</i></div>';
const libro = (testo, plat, fine = MB) => '<en-note><div><b>BSM:</b> Libro consigliato</div>' + p('Descrizione') + '<hr/>' + h(1, 'LIBRO') + testo + '<hr/><hr/>' + h(1, 'PLAT') + plat + fine + '</en-note>';
const nota = (content, title = '[BSM] Autore Finto - Libro finto [IF]', id = 'libro1') => ({ id, title, content });
const TEMI = { 'Libro finto': { 'Capitolo 1. L\'inizio': ['Tempo'], 'Capitolo 2': ['Soldi'] } };
const PIENO = h(1, 'Parte 1') + h(2, 'Capitolo 1. L\'inizio') + h(3, 'Azioni') + p('TESTO INTERO') + h(1, 'Parte 2') + h(2, 'Capitolo 2') + p('TESTO INTERO');
const spegne = (sql, guid) => sql.includes(`set attivo = false where guid in ('${guid}')`);

prova('Parti in h1: una riga per capitolo, solo da sotto PLAT, niente testo di LIBRO né riga MB21', () => {
  const r = carica([nota(libro(PIENO, h(1, 'Parte 1') + capPlat(2, 'Capitolo 1. L’inizio', 'Riassunto uno') + h(1, 'Parte 2') + capPlat(2, 'Capitolo 2', 'Riassunto due')))], TEMI);
  assert.deepEqual(r.id, ['libro1#1001', 'libro1#1002']);
  assert.doesNotMatch(r.sql, /TESTO INTERO|MB21:|Descrizione|Parte 2/);
  assert.match(r.sql, /'Autore Finto', 'Libro finto', 'Capitolo 1\. L''inizio', null, array\['Tempo'\]/);   // l'apostrofo curvo è lo stesso capitolo
  assert.match(r.sql, /Punti: Punto di Capitolo 2\nAzioni:\n- Azione di Capitolo 2/);
  assert.match(r.sql, /### Punto di Capitolo 2\nRiassunto due\n### Azioni\n- Azione di Capitolo 2\n### Termini ✔\nParola — Definizione'/);
  assert.ok(spegne(r.sql, 'libro1')); assert.equal(r.conti.capitoli, 2); assert.deepEqual(r.conti.libri_in_attesa, []);
});

prova('Capitoli in h3 (Parti in h2): le stesse righe di quando sono in h2', () => {
  const in2 = carica([nota(libro(PIENO, capPlat(2, 'Capitolo 1. L\'inizio', 'Uno') + capPlat(2, 'Capitolo 2', 'Due')))], TEMI);
  const in3 = carica([nota(libro(PIENO, h(2, 'Parte 1') + capPlat(3, 'Capitolo 1. L\'inizio', 'Uno') + h(2, 'Parte 2') + capPlat(3, 'Capitolo 2', 'Due')))], TEMI);
  assert.equal(in3.sql, in2.sql);
});

prova('«Bonus Book» separato: dentro PLAT entra, anche con un secondo LIBRO in mezzo; il suo testo intero no', () => {
  const t = { 'Libro finto': { ...TEMI['Libro finto'], 'Bonus Book': ['Costanza'] } }, due = capPlat(2, 'Capitolo 1. L\'inizio', 'Uno') + capPlat(2, 'Capitolo 2', 'Due');
  const a = carica([nota(libro(PIENO + h(1, 'Bonus Book') + p('TESTO INTERO'), due + capPlat(1, 'Bonus Book', 'Tre')))], t);
  const b = carica([nota(libro(PIENO, due + h(1, 'LIBRO') + h(1, 'Bonus Book') + p('TESTO INTERO') + h(1, 'PLAT') + capPlat(1, 'Bonus Book', 'Tre')))], t);
  for (const r of [a, b]) { assert.deepEqual(r.id, ['libro1#1001', 'libro1#1002', 'libro1#1003']); assert.doesNotMatch(r.sql, /TESTO INTERO/); }
  assert.match(a.sql, /Punti: Punto di Bonus Book/);
  const righe = [...a.id].reverse().map(id => ({ id, tipo: 'libro', titolo: 'Libro finto', oratore: 'Autore Finto', capitolo: 'Uguale', plat: 'x' }));
  assert.deepEqual(L.gruppiTracce(righe).libri[0].capitoli.map(r => r.id), a.id);   // nell'app i capitoli restano nell'ordine del libro
});

prova('Libro non finito (niente riga MB21 dopo il PLAT), nuovo o con un capitolo che manca: non si carica e non si spegne niente', () => {
  const due = capPlat(2, 'Capitolo 1. L\'inizio', 'Uno') + capPlat(2, 'Capitolo 2', 'Due');
  const casi = [
    [carica([nota(libro(PIENO + p('MB21: Tempo'), due, ''))], TEMI), /non finito/],
    [carica([nota(libro(PIENO, h(2, 'Parte 1') + capPlat(3, 'Prologo', 'Uno') + capPlat(3, 'Cap 1', 'Due')))], {}), /da approvare/],
    [carica([nota(libro(PIENO, capPlat(2, 'Capitolo 1. L\'inizio', 'Uno') + capPlat(2, 'Capitolo due', 'Due')))], TEMI), /mancano/],
  ];
  for (const [r, motivo] of casi) { assert.deepEqual(r.id, []); assert.ok(!spegne(r.sql, 'libro1')); assert.match(r.conti.libri_in_attesa[0].motivo, motivo); }
  assert.deepEqual(casi[1][0].conti.libri_in_attesa[0].capitoli, ['Prologo', 'Cap 1']);
  assert.deepEqual(casi[1][0].conti.libri_in_attesa[0].parole, ['Tempo', 'Obiettivi']);
  assert.deepEqual(casi[2][0].conti.libri_in_attesa[0].capitoli, ['Capitolo 2']);
});

prova('Restano fuori la prova, la copia e il libro senza [BSM] o senza [IF]; la nota del libro ancora senza PLAT non dice niente', () => {
  const c = libro(PIENO, capPlat(2, 'Capitolo 1. L\'inizio', 'Uno') + capPlat(2, 'Capitolo 2', 'Due'));
  for (const t of ['PROVA - Autore Finto - Libro finto (libro + PLAT)', '[BSM] Autore Finto - Libro finto [IF] - copia 1', 'Autore Finto - Libro finto [IF]', '[BSM] Autore Finto - Libro finto']) assert.deepEqual(carica([nota(c, t)], TEMI).id, [], t);
  const r = carica([nota('<en-note><div><b>BSM:</b> Libro consigliato</div>' + PIENO + MB + '</en-note>')], TEMI);
  assert.deepEqual(r.id, []); assert.deepEqual(r.conti.libri_in_attesa, []);
});

prova('I due formati insieme: la nota per autore si legge come prima e in fondo il doppione si spegne; le tracce non cambiano', () => {
  const caps = capPlat(2, 'Capitolo 1. L\'inizio', 'Uno') + capPlat(2, 'Capitolo 2', 'Due');
  const autore = nota('<en-note>' + h(1, '[BSM] Autore Finto - Libro finto [IF]') + caps + '</en-note>', '[PLAT] Autore Finto', 'autore1');
  const traccia = nota('<en-note><div><b>BSM:</b> Dare Seguito · 12 min</div>' + h(1, 'PLAT') + h(2, 'Punti') + h(3, 'Un punto') + MB + '</en-note>', '[BSM] Oratore Finto - Traccia finta [IF]', 'traccia1');
  const r = carica([autore, nota(libro(PIENO, caps)), traccia], TEMI);
  assert.deepEqual(r.id, ['libro1#1001', 'libro1#1002', 'autore1#1', 'autore1#2', 'traccia1']);
  const righe = r.sql.trim().split('\n');
  assert.equal(righe.at(-1), 'commit;');
  assert.match(righe.at(-2), /^update public\.n21_plat a set attivo = false where a\.attivo and a\.tipo = 'libro' and a\.id !~ '#1\[0-9\]\{3\}\$' and exists .*b\.attivo.*b\.id ~ '#1\[0-9\]\{3\}\$' and b\.titolo = a\.titolo\);$/);
});

const DUE = capPlat(2, 'Capitolo 1. L\'inizio', 'Uno') + capPlat(2, 'Capitolo 2', 'Due');
prova('La riga MB21 scritta in altri modi vale; senza parole conosciute si dice; in cima al PLAT non vuol dire finito', () => {
  for (const m of ['<b>MB21:&nbsp;</b>Tempo · Soldi', '<b>MB21:</b>&nbsp;<i>Tempo</i> · <i>Soldi</i>', '<b>MB21</b>: Tempo, Soldi', 'MB21 : Tempo · Soldi'])
    assert.deepEqual(carica([nota(libro(PIENO, DUE, `<hr/><div>${m}</div><div><br/></div>`))], {}).conti.libri_in_attesa[0].parole, ['Tempo', 'Soldi'], m);
  assert.match(carica([nota(libro(PIENO, DUE, '<div>MB21: Boh</div>'))], TEMI).conti.libri_in_attesa[0].motivo, /senza parole conosciute/);
  assert.match(carica([nota(libro(PIENO, '<div>MB21: Tempo</div>' + DUE, ''))], TEMI).conti.libri_in_attesa[0].motivo, /non finito/);
});

prova('Bonus Book in h1 coi punti in h3; un punto e una Parte con lo stesso titolo di un capitolo non lo sostituiscono', () => {
  const t = { 'Libro finto': { ...TEMI['Libro finto'], 'Bonus Book': ['Costanza'] } };
  const r = carica([nota(libro(PIENO, h(1, 'Capitolo 1. L\'inizio') + h(2, 'Intro') + h(3, 'Capitolo 2') + p('SBAGLIATO') + DUE + h(1, 'Bonus Book') + h(3, 'Un punto') + p('Tre')))], t);
  assert.deepEqual(r.id, ['libro1#1002', 'libro1#1003', 'libro1#1004']);   // «Intro» tiene il suo posto
  assert.doesNotMatch(r.sql, /SBAGLIATO/); assert.match(r.sql, /Punti: Un punto'/);
});

prova('Libro tolto dalla nota dell\'autore mentre la sua nota non è finita: la nota dell\'autore aspetta, niente si spegne', () => {
  const t = { ...TEMI, 'Altro libro': { 'Capitolo A': ['Tempo'] } };
  const autore = nota('<en-note>' + h(1, '[BSM] Autore Finto - Altro libro [IF]') + capPlat(2, 'Capitolo A', 'A') + '</en-note>', '[PLAT] Autore Finto', 'autore1');
  const attivi = { autore1: ['Altro libro', 'Libro finto'] };
  for (const note of [[autore], [autore, nota(libro(PIENO, DUE, ''))]]) {   // la routine non scarica nemmeno la nota non finita
    const r = carica(note, t, ['autore1', 'libro1'], attivi);
    assert.deepEqual(r.id, []); assert.ok(!spegne(r.sql, 'autore1')); assert.match(r.conti.libri_in_attesa.at(-1).motivo, /rimandata: non trovo più Libro finto/);
  }
  assert.deepEqual(carica([autore, nota(libro(PIENO, DUE))], t, null, attivi).id, ['libro1#1001', 'libro1#1002', 'autore1#1']);
  assert.deepEqual(carica([autore], t, null, { autore1: ['Altro libro'], libro1: ['Libro finto'] }).id, ['autore1#1']);   // già passato: niente da aspettare
  assert.equal(carica([nota(libro(PIENO, DUE + '<div>cita MB21: qualcosa</div>'))], TEMI).id.length, 2);   // vale l'ultima riga MB21
});

prova('Un capitolo di solo testo (una prefazione) si salta e si elenca, gli altri entrano; se sono tutti così il libro aspetta', () => {
  const testo = h(2, 'Capitolo 1. L\'inizio') + p('Solo testo, <b>in grassetto</b>.');
  const r = carica([nota(libro(PIENO, testo + capPlat(2, 'Capitolo 2', 'Due')))], TEMI);
  assert.deepEqual(r.id, ['libro1#1002']); assert.deepEqual(r.conti.libri_in_attesa, []);
  assert.deepEqual(r.conti.saltate, ['Libro finto › Capitolo 1. L\'inizio']);
  // la rilettura: il capitolo saltato non ha più parole nel database, ma il numero degli altri non cambia
  const solo2 = { 'Libro finto': { 'Capitolo 2': ['Soldi'] } };
  assert.deepEqual(carica([nota(libro(PIENO, testo + capPlat(2, 'Capitolo 2', 'Due')))], solo2).id, ['libro1#1002']);
  const torna = carica([nota(libro(PIENO, DUE))], solo2);   // e quando torna coi suoi punti si dice
  assert.deepEqual(torna.id, ['libro1#1002']); assert.deepEqual(torna.conti.capitoli_senza_parole, ['Libro finto › Capitolo 1. L\'inizio']);
  const vuoto = carica([nota(libro(PIENO, testo + h(2, 'Capitolo 2') + p('Solo testo.')))], TEMI);
  assert.deepEqual(vuoto.id, []); assert.ok(!spegne(vuoto.sql, 'libro1')); assert.match(vuoto.conti.libri_in_attesa[0].motivo, /nessun capitolo/);
});

console.log(`${ok} prove superate`);
