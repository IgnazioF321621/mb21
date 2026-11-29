// Prova della nota Pagine 223 (Ignazio 29/11/2026, sulla sezione Compiti: «se si clicca sul + e compito non si apre nulla»). Causa: apriCampoCosa cercava solo
// il campo con la scala della vista, che nelle sezioni nuove (nota 218) e nei Giorni non c'è. Ora: Compiti → il campo della colonna «Oggi»; Abitudini →
// «+ Un'abitudine»; Giorni, Prossimi 7 giorni, Feedback, Da chiudere, Tag → un foglio piccolo con il campo di sempre (aggiungiCosa, «Tipo ▾»), un compito
// del giorno guardato (oggi nelle sezioni); Giorno, Settimana, Mese, Anno come prima. Codice vero, dati finti. Provato anche nella pagina vera con database
// finto e mouse (banco della sessione, non nel repo). Uso: node tools/banco/prova_nuovo_compito_223.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const A = require('../../agenda.js');
const PA = fs.readFileSync(path.join(__dirname, '../../pagina-agenda.js'), 'utf8');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

// la pagina finta: `campi` = i selettori dei campi presenti; dice cosa riceve il cursore o quale foglio si apre
function pagina(vista, campi = []) {
  const fatto = [];
  const ctx = { AG: { vista, giorno: '2026-11-30' }, MB21Agenda: A, MB21Coda: { oggiRoma: () => '2026-11-29' },
    vistaSezione: () => ['prossimi', 'compiti', 'abitudini', 'feedback', 'chiudere', 'tag'].includes(vista),
    disegnaAgenda: () => fatto.push('ridisegna ' + ctx.AG.cosaAperta),
    foglioNuovoCompito: g => fatto.push('foglio ' + g),
    app: { querySelector: sel => (campi.includes(sel) ? { focus: () => fatto.push('cursore ' + sel), scrollIntoView() {} } : null) } };
  vm.createContext(ctx);
  vm.runInContext(pezzo(PA, 'function apriCampoCosa') + ';this.apri = apriCampoCosa;', ctx);
  ctx.apri();
  return fatto;
}

prova('Compiti (seguito, Ignazio «si»): il foglio «Nuovo compito» con «Quando», un compito di oggi, anche se una colonna ha il campo aperto', () => {
  assert.deepEqual(pagina('compiti'), ['foglio 2026-11-29']);
  assert.deepEqual(pagina('compiti', ['.wd-col .ag-cosa-nuova input', '.ag-cosa-nuova[data-scala="compiti"] input']), ['foglio 2026-11-29']);
  assert.match(PA, /\$\{AG\.cosaAperta === 'wd-' \+ k \? nuovaCosaHtml\(scala, /);   // i «+ Un compito» delle colonne come prima
});
prova('Abitudini: il cursore nel campo «+ Un\'abitudine»; se le abitudini si stanno ancora leggendo, niente foglio', () => {
  assert.deepEqual(pagina('abitudini', ['.ab-nuova input']), ['cursore .ab-nuova input']);
  assert.deepEqual(pagina('abitudini', []), []);
});
prova('Prossimi, Feedback, Da chiudere, Tag: il foglio piccolo, un compito di oggi; Giorni: del giorno guardato', () => {
  for (const v of ['prossimi', 'feedback', 'chiudere', 'tag']) assert.deepEqual(pagina(v), ['foglio 2026-11-29'], v);
  assert.deepEqual(pagina('giorni'), ['foglio 2026-11-30']);
});
prova('Giorno, Settimana, Mese, Anno come prima: il campo della pagina', () => {
  assert.deepEqual(pagina('giorno', ['.ag-cosa-nuova[data-scala="giorno"] input']), ['ridisegna 2026-11-30', 'cursore .ag-cosa-nuova[data-scala="giorno"] input']);
  for (const v of ['settimana', 'mese', 'anno']) assert.deepEqual(pagina(v, [`.ag-cosa-nuova[data-scala="${v}"] input`]), [`cursore .ag-cosa-nuova[data-scala="${v}"] input`], v);
});
prova('Il foglio piccolo usa il campo di sempre (nuovaCosaHtml, «Tipo ▾», aggiungiCosa) con il giorno scelto', () => {
  const f = pezzo(PA, 'function foglioNuovoCompito');
  assert.match(f, /<div class="ag-foglio">\$\{nuovaCosaHtml\('giorno', MB21Agenda\.SEGNAPOSTO_COMPITO\)\}<\/div>/);
  assert.match(f, /collegaLegamiNuova\(velo\);/);
  assert.match(f, /if \(!await aggiungiCosa\(form, \{ giorno: scelto \}\)\) return;\n\s*chiudi\(\);\n\s*disegnaAgenda\(\);/);
  assert.match(PA, /\{ k: 'cosa', icona: 'fatto', tinta: '#1F7A30', titolo: 'Un compito'/);   // la voce del «+» che lo apre
});

// il foglio vero con il finto DOM: `azione(velo)` sceglie il giorno; restituisce il giorno con cui aggiungiCosa salva
async function salvaDalFoglio(giorno, azione) {
  const { Nodo } = require('../design/mini_dom.js');
  let velo, salvato = null;
  const ctx = { MB21Agenda: A, MB21Coda: { oggiRoma: () => '2026-11-29' }, esc: x => String(x), ic: n => `[${n}]`, AG: { legame: null },
    nuovaCosaHtml: (sc, ph) => `<form class="ag-cosa-nuova" data-scala="${sc}"><input type="text" placeholder="${ph}"></form>`,
    titoloGiorno: (g, o) => (g === o ? 'Oggi' : g), collegaLegamiNuova() {}, disegnaAgenda() {},
    aggiungiCosa: async (form, extra) => { salvato = extra.giorno; return {}; },
    document: { createElement: () => (velo = new Nodo()), body: { appendChild() {} } } };
  vm.createContext(ctx);
  vm.runInContext(pezzo(PA, 'function foglioNuovoCompito') + ';this.f = foglioNuovoCompito;', ctx);
  ctx.f(giorno);
  azione(velo);
  await velo.querySelector('.ag-cosa-nuova').onsubmit({ preventDefault() {} });
  return { salvato, html: velo.innerHTML };
}
prova('«Quando» nel foglio (Ignazio: «deve avere la possibilità di mettere una data»): già sul giorno proposto; Oggi · Domani; il campo data per gli altri giorni', async () => {
  const a = await salvaDalFoglio('2026-11-29', () => {});
  assert.equal(a.salvato, '2026-11-29');
  assert.match(a.html, /<label>Quando <small id="nc-quando-dice"><\/small><\/label>/);
  assert.match(a.html, /<button type="button" data-g="2026-11-29">Oggi<\/button><button type="button" data-g="2026-11-30">Domani<\/button>/);
  assert.match(a.html, /<input type="date" id="nc-data" value="2026-11-29"/);
  assert.equal((await salvaDalFoglio('2026-11-29', v => v.clic('#nc-quando [data-g]', 1))).salvato, '2026-11-30');   // Domani
  assert.equal((await salvaDalFoglio('2026-12-02', () => {})).salvato, '2026-12-02');   // nei Giorni: il giorno guardato
  assert.equal((await salvaDalFoglio('2026-11-29', v => { const d = v.querySelector('#nc-data'); d.value = '2026-12-15'; d.onchange(); })).salvato, '2026-12-15');   // un altro giorno
  assert.equal((await salvaDalFoglio('2026-11-29', v => { const d = v.querySelector('#nc-data'); d.value = ''; d.onchange(); })).salvato, '2026-11-29');   // data cancellata: resta quello di prima
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
