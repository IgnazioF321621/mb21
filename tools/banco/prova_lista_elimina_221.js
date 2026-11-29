// Prova della nota Pagine 221 (Ignazio 29/11/2026: «quando si elimina un nome, la lista torna al primo nome della A e poi bisogna scorrere fino al nome
// interessato»). Causa: dalla scheda, dopo «Elimina», la Lista si ridisegnava dall'alto (la scheda si apre in cima) e nessuno la riportava al punto di prima.
// Ora la Lista si porta sul nome subito dopo quello eliminato (o su quello prima se era l'ultimo), con lo stesso filtro, ricerca e ordine; dopo la ↶ sul nome
// che torna. Codice vero (pagina-lista.js, lista.js), dati finti. Provato anche nella pagina vera con database finto (banco della sessione, non nel repo).
// Uso: node tools/banco/prova_lista_elimina_221.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const PL = fs.readFileSync(path.join(__dirname, '../../pagina-lista.js'), 'utf8');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

// la Lista finta: `n` nomi, le card disegnate fino a LS.mostrate; `vista` dice su quale card la pagina si è portata
function lista(n, { mostrate = 40, scheda = null } = {}) {
  const righe = Array.from({ length: n }, (_, i) => ({ id: 'id' + i }));
  const vista = [], disegnate = [];
  const card = id => ({ dataset: { id }, scrollIntoView: o => vista.push([id, o.block]) });
  const ctx = { BLOCCO: 40, LS: { mostrate, contatto: scheda }, MB21Lista: L, nomiDellElenco: () => righe,
    disegnaElenco: () => disegnate.push(ctx.LS.mostrate),
    document: { getElementById: id => (id === 'elenco' ? {} : null), querySelectorAll: () => righe.slice(0, ctx.LS.mostrate).map(r => card(r.id)) } };
  vm.createContext(ctx);
  vm.runInContext(pezzo(PL, 'function vaiAlNome') + ';this.vai = vaiAlNome;', ctx);
  return { ctx, righe, vista, disegnate };
}

prova('Il nome dove si resta: quello subito dopo l\'eliminato, o quello prima se era l\'ultimo (la regola della barretta, viciniInLista)', () => {
  const ids = ['a', 'b', 'c'];
  const vicino = id => { const v = L.viciniInLista(ids, id); return v && (v.dopo || v.prima); };
  assert.equal(vicino('b'), 'c'); assert.equal(vicino('c'), 'b'); assert.equal(vicino('a'), 'b');
  assert.equal(L.viciniInLista(['a'], 'a').dopo, null);   // un nome solo: niente dove andare
});

prova('La Lista si porta sul nome, al centro dello schermo; se sta oltre le card disegnate se ne disegnano abbastanza', () => {
  const a = lista(200); a.ctx.vai('id25');
  assert.equal(JSON.stringify(a.vista), JSON.stringify([['id25', 'center']])); assert.equal(a.disegnate.length, 0);
  const b = lista(200); b.ctx.vai('id130');
  assert.equal(JSON.stringify(b.disegnate), JSON.stringify([160])); assert.equal(b.vista[0][0], 'id130');
});

prova('Niente da fare senza un nome, con una scheda aperta o senza l\'elenco della Lista sullo schermo', () => {
  const a = lista(10); a.ctx.vai(null); a.ctx.vai('nessuno'); assert.equal(a.vista.length, 0);
  const b = lista(10, { scheda: { id: 'x' } }); b.ctx.vai('id3'); assert.equal(b.vista.length, 0);
  const c = lista(10); c.ctx.document.getElementById = () => null; c.ctx.vai('id3'); assert.equal(c.vista.length, 0);
});

prova('Agganciato in «Elimina» (scheda e tre puntini, stessa funzione) e nella sua freccia ↶; non in «Da catalogare» (lì ridisegna chi chiama)', () => {
  const el = pezzo(PL, 'async function elimina(');
  assert.match(el, /const v = dopo \? null : MB21Lista\.viciniInLista\(nomiDellElenco\(\)\.map\(x => x\.id\), r\.id\), vicino = v && \(v\.dopo \|\| v\.prima\);\n\s*const \{ error \} = await dbq\('elimina', supa\.rpc\('elimina_contatto'/);
  assert.match(el, /await \(dopo \|\| ricaricaERidisegna\)\(true\);[^\n]*\n\s*if \(!dopo\) vaiAlNome\(vicino\);/);
  assert.match(el, /await \(dopo \|\| ricaricaERidisegna\)\(false\);[^\n]*\n\s*if \(!dopo\) vaiAlNome\(r\.id\);/);
  assert.match(PL, /fai: \(\) => elimina\(r\) \}\]/); assert.match(PL, /if \(el\) el\.onclick = \(\) => elimina\(c\);/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
