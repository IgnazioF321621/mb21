// Prova della nota Pagine 215 (Ignazio 29/11/2026), tre punti:
// 1. «A»: le telefonate a meno di un'ora l'una dall'altra (dalla fine della precedente all'inizio della successiva) in un blocco solo: 10:30, 11:00 e 12:00
//    da 15 minuti → 10:30–12:15 (MB21Agenda.raggruppaTelefonate).
// 2. La freccia ↶ dopo il trascinamento: l'azione si segna appena il salvataggio riesce, PRIMA di rileggere l'Agenda (prima, per circa un secondo, il tocco
//    non annullava o annullava l'azione di prima); durante la rilettura niente «Carico l'Agenda…» se MB Plan è già aperta; Annulla anche per lo spazio
//    spostato nel Giorno. Provato anche nella pagina vera con database finto e mouse (banco della sessione, non nel repo).
// 3. «se io tocco il contatto, l'appuntamento, mi riporta nella schermata giorno, pur essendo in quella dei giorni»: nei Giorni si resta nei Giorni.
// Codice vero, dati finti. Uso: node tools/banco/prova_agenda_215.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = require('../../agenda.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const PA = leggi('pagina-agenda.js'), IDX = leggi('index.html');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);
const z = (h, m) => new Date(Date.UTC(2026, 10, 30, h - 1, m)).toISOString();
const tel = (id, h, m, min = 15, o = {}) => ({ id, user_id: 'u1', tipo_azione: 'Contatto', inizio: z(h, m), fine: new Date(Date.parse(z(h, m)) + min * 60000).toISOString(), completata: false, esito: null, contatti: { nome: id }, ...o });

prova('1 · L\'esempio di Ignazio: 10:30, 11:00 e 12:00 da 15 minuti → un blocco solo 10:30–12:15', () => {
  const r = A.raggruppaTelefonate([tel('a', 10, 30), tel('b', 11, 0), tel('c', 12, 0)], new Set());
  assert.equal(r.length, 1);
  assert.deepEqual(r[0]._telefonate.map(e => e.id), ['a', 'b', 'c']);
  assert.equal(r[0].inizio, z(10, 30)); assert.equal(r[0].fine, z(12, 15));
  assert.equal(A.TEL_VICINE_MIN, 60);
});

prova('1 · A un\'ora o più dalla fine della precedente si resta separati; un\'altra persona, la coda e le condivise come prima', () => {
  assert.equal(A.raggruppaTelefonate([tel('a', 10, 30), tel('b', 11, 45)], new Set()).length, 2);   // fine 10:45 → 11:45: un'ora esatta
  assert.equal(A.raggruppaTelefonate([tel('a', 10, 30), tel('b', 11, 44)], new Set()).length, 1);   // 59 minuti
  const r = A.raggruppaTelefonate([tel('a', 10, 0), tel('b', 10, 30, 15, { user_id: 'u2' }), tel('c', 10, 40, 15, { data_scelta: z(10, 40) }), tel('d', 10, 50, 15, { condiviso_con: 'u9' })], new Set());
  assert.equal(r.filter(e => e._telefonate).length, 0);
});

prova('2 · La freccia ↶ è pronta prima della rilettura: spostamento (foglio e trascinamento), blocco telefonate', () => {
  const sp = pezzo(IDX, 'async function eseguiSposta');
  assert.ok(sp.indexOf("const fatto = mostraToast(`Spostato a") < sp.indexOf('await dopo(g);\n      return fatto;'));   // richiamo dalla coda
  const resto = sp.slice(sp.indexOf('const nuovo = {'));
  assert.ok(resto.indexOf('mostraToast(testo ||') < resto.indexOf('await dopo(g);   // nota 215'));
  assert.equal((resto.match(/await dopo\(g\)/g) || []).length, 1);
  const ft = pezzo(PA, 'async function finePosaTelefonate');
  assert.ok(ft.indexOf('mostraToast(`${b.tel.length} telefonate') < ft.lastIndexOf('await apriAgenda(AG.giorno);\n}'));
});

prova('2 · Durante la rilettura niente «Carico l\'Agenda…» se MB Plan è già sullo schermo, in qualsiasi vista', () => {
  assert.match(pezzo(PA, 'async function apriAgenda'), /if \(!app\.querySelector\('\.ag-settimana, \.sc-titolo'\)\) app\.innerHTML = vesteAgenda\(`<h1>Agenda<\/h1><div class="vuoto">Carico l'Agenda…<\/div>`\);/);
  assert.match(PA, /<h1 class="ag-titolo sc-titolo">/);   // i Giorni hanno il titolo .sc-titolo
});

prova('2 · Lo spazio spostato nel Giorno ha la freccia ↶ (prima il messaggio era senza annullamento)', () => {
  const fb = pezzo(PA, 'async function fineBlocco');
  assert.match(fb, /return azioneDaRifare\(`\$\{MB21Spazi\.titolo\(x\)\}: alle \$\{ora\}`, async \(\) => \{\n\s*const \{ error: e2 \} = await dbqAvvisa\('annulla sposta spazio', supa\.from\('spazi'\)\.update\(\{ inizio: primaS \}\)\.eq\('id', x\.id\)/);
});

prova('3 · Nei Giorni il tocco resta nei Giorni: appuntamento → il suo foglio, blocco telefonate → si apre al suo posto, spazio → il suo foglio, compito → spunta', () => {
  const cg = pezzo(PA, 'function collegaGrigliaSettimana');
  assert.match(cg, /const neiGiorni = AG\.vista === 'giorni';/);
  assert.match(cg, /if \(neiGiorni\) \{\n\s*if \(b\.dataset\.tel\) return disegnaAgenda\(\);\n\s*if \(b\.dataset\.spazioId\) return foglioSpazio\(b\.dataset\.spazioId\);/);
  assert.match(cg, /if \(c\) return spuntaCosa\(c\);/);
  assert.match(cg, /if \(e\) return foglioEvento\(A\.eventiDelGiorno\(\[e\], g\)\[0\] \|\| e\);/);
  assert.match(PA, /class="ag-sev ag-cosa-sev\$\{b\.c\.fatto_il \? ' fatta' : ''\}" data-vai="\$\{g\}" data-cosa-sev="\$\{esc\(b\.c\.id\)\}"/);
});

prova('3 · Nei Giorni un giorno già tra le colonne non le sposta (dopo un foglio o un esito); uno fuori sì', () => {
  assert.match(pezzo(PA, 'async function apriAgenda'), /if \(AG\.vista === 'giorni' && giorno && AG\.giorno && giorno > AG\.giorno && giorno < MB21Agenda\.spostaGiorno\(AG\.giorno, quantiGiorni\(\)\)\) giorno = AG\.giorno;/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
