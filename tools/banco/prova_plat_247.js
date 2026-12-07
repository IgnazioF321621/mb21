// Prova della nota Pagine 247 (Ignazio 07/12/2026, «A»: il PLAT intero per «Basati su una traccia», limite 20.000 con «(continua nella nota)»).
// Lo script che prepara il caricamento (tools/plat/plat_sql.py, con una nota finta), il blocco copiato e la lettura nell'app. Dati finti.
// Uso: node tools/banco/prova_plat_247.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { execFileSync } = require('node:child_process');
const L = require('../../lista.js');
const radice = path.join(__dirname, '../..');
const pag = fs.readFileSync(path.join(radice, 'pagina-lista.js'), 'utf8');
const routine = fs.readFileSync(path.join(radice, 'docs/routine_materiale_n21.md'), 'utf8');
const migr = fs.readFileSync(path.join(radice, 'supabase/migrations/20261207144823_n21_plat_intero.sql'), 'utf8');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };

// lo script Python su una nota finta: restituisce { corto, intero }
const py = (contenuto) => JSON.parse(execFileSync('python3', ['-I', '-c', `
import json, sys
sys.path.insert(0, ${JSON.stringify(path.join(radice, 'tools/plat'))})
import plat_sql as P
n = dict(id='finta', title='[BSM] Oratore Finto - Traccia finta [IF]', content=sys.stdin.read(), updated='2026-12-07T13:00:00Z')
r = P.traccia(n)
print(json.dumps(dict(corto=r['plat'], intero=r['plat_intero'])))
`], { input: contenuto, encoding: 'utf8' }));

const NOTA = '<en-note><div><b>BSM:</b> Dare Seguito · 12 min</div><en-media style="--en-transcription:&quot;TRASCRIZIONE DA NON PRENDERE&quot;" />'
  + '<h1 style="--en-nodeId:x;">PLAT</h1><h2>Punti e Lezioni</h2><h3>Il no non è per sempre</h3><h4>Un sottotitolo</h4><div>Paragrafo <b>finto</b> con l\'apostrofo.</div>'
  + '<div style="--en-callout:true; --en-color:yellow;"><div>Riquadro finto.</div></div><h2>Azioni</h2><ol><li><div>Richiama con rispetto.</div></li></ol>'
  + '<h2>Termini ✔</h2><div><b>Seguito</b> — Definizione finta.</div><hr/><div><b><i>MB21:</i></b><i> Dare Seguito · Costanza</i></div></en-note>';

prova('plat_sql.py: il PLAT intero ha titoli, sottotitoli, paragrafi, riquadri (una volta sola), Azioni e Termini; niente trascrizione né riga MB21', () => {
  const r = py(NOTA);
  assert.equal(r.intero, ['## Punti e Lezioni', '### Il no non è per sempre', '#### Un sottotitolo', 'Paragrafo finto con l\'apostrofo.',
    '> Riquadro finto.', '## Azioni', '- Richiama con rispetto.', '## Termini ✔', 'Seguito — Definizione finta.'].join('\n'));
  assert.doesNotMatch(r.intero, /TRASCRIZIONE|MB21|PLAT\n/);
  assert.equal(r.corto, 'Punti: Il no non è per sempre\nPrincipi:\n- Riquadro finto.\nAzioni:\n- Richiama con rispetto.');   // il corto non cambia
});

prova('plat_sql.py: oltre 20.000 caratteri si taglia alla fine di un paragrafo e si aggiunge «(continua nella nota)»', () => {
  const lungo = NOTA.replace('<h2>Azioni</h2>', Array.from({ length: 300 }, (_, i) => `<div>Paragrafo numero ${i} ${'parola '.repeat(12)}</div>`).join('') + '<h2>Azioni</h2>');
  const r = py(lungo);
  assert.ok(r.intero.length <= 20000, r.intero.length);
  assert.ok(r.intero.length > 19000, r.intero.length);
  const righe = r.intero.split('\n');
  assert.equal(righe.at(-1), '(continua nella nota)');
  assert.match(righe.at(-2), /^Paragrafo numero \d+ (parola ){11}parola$/);   // l'ultimo paragrafo è intero
  assert.equal(py(NOTA).intero.includes('(continua nella nota)'), false);
});

prova('plat_sql.py: l\'SQL scrive plat_intero anche quando la riga c\'è già (on conflict)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prova247-'));
  fs.mkdirSync(path.join(dir, 'note'));
  fs.writeFileSync(path.join(dir, 'note/n.json'), JSON.stringify({ id: 'finta', title: '[BSM] Oratore Finto - Traccia finta [IF]', content: NOTA, updated: '2026-12-07T13:00:00Z' }));
  fs.writeFileSync(path.join(dir, 'tc.json'), '{}'); fs.writeFileSync(path.join(dir, 'g.txt'), 'finta\n');
  execFileSync('python3', ['-I', path.join(radice, 'tools/plat/plat_sql.py'), path.join(dir, 'note'), path.join(dir, 'tc.json'), path.join(dir, 'o.sql'), '--parziale', path.join(dir, 'g.txt')]);
  const sql = fs.readFileSync(path.join(dir, 'o.sql'), 'utf8');
  fs.rmSync(dir, { recursive: true });
  assert.match(sql, /\(id, guid, tipo, oratore, titolo, capitolo, bsm, temi, plat, plat_intero, aggiornata_il, caricata_il, attivo\)/);
  assert.match(sql, /plat_intero = excluded\.plat_intero/);
  assert.match(sql, /'## Punti e Lezioni\n/);
  assert.match(sql, /con l''apostrofo/);
});

prova('bloccoTraccia: con il PLAT intero va lui; senza (vuoto o non letto) il corto, come nella 246', () => {
  const r = { id: 't1', tipo: 'traccia', oratore: 'Oratore Finto', titolo: 'Traccia finta', bsm: 'Dare Seguito', plat: 'Punti: corto', plat_intero: '## Punti e Lezioni\n### Intero' };
  assert.ok(L.bloccoTraccia(r).endsWith('## Punti e Lezioni\n### Intero'));
  assert.doesNotMatch(L.bloccoTraccia(r), /Punti: corto/);
  assert.ok(L.bloccoTraccia({ ...r, plat_intero: null }).endsWith('Punti: corto'));
  assert.ok(L.bloccoTraccia({ ...r, plat_intero: undefined }).endsWith('Punti: corto'));
  assert.equal(L.bloccoTraccia({ ...r, plat: '' }), '');   // una riga senza PLAT corto non si sceglie, come prima
  // il materiale automatico resta corto anche se la riga ha il PLAT intero
  assert.match(L.bloccoPlat([r]), /Punti: corto/);
  assert.doesNotMatch(L.bloccoPlat([r]), /### Intero/);
});

prova('App: la lettura di sempre resta corta; il PLAT intero si legge una riga sola, alla scelta (e a «Copia» se non è ancora arrivato)', () => {
  assert.match(pag, /select\('id, tipo, oratore, titolo, capitolo, bsm, temi, plat, aggiornata_il'\)/);
  assert.match(pag, /async function leggiPlatIntero\(r\) \{\n  if \(!r \|\| r\.plat_intero !== undefined\) return r;\n  const \{ data, error \} = await supa\.from\('n21_plat'\)\.select\('plat_intero'\)\.eq\('id', r\.id\)\.maybeSingle\(\);/);
  assert.match(pag, /traccia = r;\n    leggiPlatIntero\(r\);/);
  assert.match(pag, /if \(traccia && traccia\.plat_intero === undefined\) await leggiPlatIntero\(traccia\);/);
});

prova('Migrazione e routine: colonna facoltativa con il limite; la routine ricarica le note senza PLAT intero', () => {
  assert.match(migr, /alter table public\.n21_plat add column if not exists plat_intero text;/);
  assert.match(migr, /check \(plat_intero is null or char_length\(plat_intero\) <= 20000\)/);
  assert.doesNotMatch(migr, /\bdrop\b(?! column if exists plat_intero;)/i);
  assert.match(routine, /bool_or\(plat_intero is null\) as senza_intero/);
  assert.match(routine, /quelle con `senza_intero` vero/);
});

console.log(`${ok} prove superate`);
