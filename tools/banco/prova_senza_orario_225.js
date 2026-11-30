// Prova della nota Pagine 225 (Ignazio 30/11/2026: «Quando scelgo un contatto, in base al tipo di contatto, mi dà la possibilità senza orario oppure con l'orario
// obbligatorio. Se anche scelgo messaggio, devo avere la possibilità di scegliere senza orario»; «A»): «Senza orario · solo in coda» per tutti i modi di un Contatto
// (Telefonata, Messaggio, Di persona). Il segno e le parole secondo il modo, ovunque si vede (riga in cima al giorno, Giorni e Settimana, foglio, Oggi, avviso).
// Nel database niente da cambiare: le regole guardano «Contatto» e scelta_a_mano, non il modo. Codice vero, dati finti. Uso: node tools/banco/prova_senza_orario_225.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const A = require('../../agenda.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const IDX = leggi('index.html'), PA = leggi('pagina-agenda.js'), PD = leggi('pagina-dashboard.js');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

prova('I modi: Telefonata ✆, Messaggio ✉, Di persona 🗣️; un modo sconosciuto vale come telefonata', () => {
  assert.deepEqual(A.MODI_SENZA_ORA, ['Telefonata', 'Messaggio', 'Presenza']);
  assert.equal(A.contattoDiModo('Telefonata').segno, '✆'); assert.equal(A.contattoDiModo('Messaggio').segno, '✉'); assert.equal(A.contattoDiModo('Presenza').nome, 'Di persona');
  assert.equal(A.contattoDiModo('Messaggio').questo, 'questo messaggio'); assert.equal(A.contattoDiModo(undefined).nome, 'Telefonata');
});

prova('L\'avviso dopo il salvataggio dice il modo: «Messaggio in coda…»', () => {
  assert.equal(A.avvisoFissato({ scelta_a_mano: true, senza_ora: true, modalita: 'Messaggio' }), 'Messaggio in coda: la trovi in Oggi, nei Contatti del giorno');
  assert.equal(A.avvisoFissato({ scelta_a_mano: true, senza_ora: true, modalita: 'Telefonata' }), 'Telefonata in coda: la trovi in Oggi, nei Contatti del giorno');
  assert.equal(A.avvisoFissato({ scelta_a_mano: true, senza_ora: false, modalita: 'Telefonata' }), 'Telefonata fissata: in Agenda e in coda');
});

prova('Il modulo: «Quando» (senza orario / a un\'ora) per tutti i modi di un Contatto; salvato senza orario entra in coda anche il messaggio', () => {
  assert.match(IDX, /const puoInCoda = \(\) => st\.tipo === 'Contatto' && A\.MODI_SENZA_ORA\.includes\(st\.modalita\) && !st\.spazio;/);
  assert.match(IDX, /scelta_a_mano: v\.tipo_azione === 'Contatto' && \(v\.modalita === 'Telefonata' \|\| soloGiorno\), senza_ora: soloGiorno,/);
});

prova('In cima al giorno: il segno e la parola del modo', () => {
  const righe = [{ id: 'a', tipo_azione: 'Contatto', modalita: 'Messaggio', scelta_a_mano: true, senza_ora: true, completata: false, esito: null, inizio: '2026-11-29T23:00:00Z', contatti: { nome: 'Persona Finta' } },
    { id: 'b', tipo_azione: 'Contatto', modalita: 'Presenza', scelta_a_mano: true, senza_ora: true, completata: false, esito: null, inizio: '2026-11-29T23:00:00Z', contatti: null }];
  const ctx = { MB21Agenda: A, AG: { senzaOra: righe, giorno: '2026-11-30' }, esc };
  vm.createContext(ctx); vm.runInContext(pezzo(PA, 'function senzaOraGiornoHtml') + ';this.f = senzaOraGiornoHtml;', ctx);
  const h = ctx.f();
  assert.match(h, /title="Messaggio senza orario"><i aria-hidden="true">✉<\/i><span>Persona Finta · senza orario<\/span>/);
  assert.match(h, /<i aria-hidden="true">🗣️<\/i><span>Di persona · senza orario<\/span>/);
  assert.match(PA, /title="\$\{esc\(mo\.nome\)\} senza orario · \$\{esc\(n\)\}"><i aria-hidden="true">\$\{mo\.segno\}<\/i>/);   // Giorni e Settimana
});

prova('Oggi: la targhetta «Messaggio · scelta» nell\'elenco e nella scheda; il foglio «Elimina questo messaggio»', () => {
  global.MB21Agenda = A;
  delete require.cache[require.resolve('../../dashboard.js')];
  const D = require('../../dashboard.js');
  const e = D.elencoOggi([], [], [], [], [{ id: 's1', contatto_id: 'c1', modalita: 'Messaggio', contatti: { nome: 'Persona Finta' } }, { id: 's2', contatto_id: 'c2', modalita: 'Telefonata', contatti: { nome: 'Persona Due' } }], []);
  assert.deepEqual(e.gruppi[0].righe.map(r => r.targhetta), ['Messaggio · scelta', 'Telefonata · scelta']);
  delete global.MB21Agenda;
  assert.match(PD, /scelta: `\$\{MB21Agenda\.contattoDiModo\(dato && dato\.modalita\)\.nome\} · scelta`/);
  assert.match(IDX, /Elimina \$\{esc\(A\.contattoDiModo\(a\.modalita\)\.questo\)\}<\/button>/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
