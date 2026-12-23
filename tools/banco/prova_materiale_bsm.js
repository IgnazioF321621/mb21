// Prova della pagina «Materiale BSM» (Ignazio 23/12/2026; pagina-materiale.js): argomenti e minuti, tracce per argomento, il testo in parti,
// l'elenco, la ricerca, il filtro, il testo sempre reso innocuo, solo letture. Codice vero, materiale inventato. Uso: node tools/banco/prova_materiale_bsm.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const SRC = leggi('pagina-materiale.js'), IDX = leggi('index.html');
const ctx = { console, MB21Lista: require('../../lista.js'), ic: n => `[${n}]`, esc: s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') };
vm.createContext(ctx);
vm.runInContext(SRC + '\nthis.m = { MT, mtArgomenti, mtPerArgomento, mtParti, mtTestoHtml, mtCorpo };', ctx);
const { MT, mtArgomenti, mtPerArgomento, mtParti, mtTestoHtml, mtCorpo } = ctx.m;
const uguale = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };

const righe = [
  { id: 'a', tipo: 'traccia', oratore: 'Oratore Uno', titolo: 'Zeta', bsm: 'Avvio · Dare Seguito · 41 min', temi: ['Tempo'], plat: true },
  { id: 'b', tipo: 'traccia', oratore: 'Oratore Due', titolo: 'Alfa <b>', bsm: 'Avvio', temi: ['Paure'], plat: true },
  { id: 'c#10', tipo: 'libro', oratore: 'Autore Tre', titolo: 'Un libro', capitolo: 'Capitolo dieci', bsm: null, temi: ['Tempo'], plat: true },
  { id: 'c#2', tipo: 'libro', oratore: 'Autore Tre', titolo: 'Un libro', capitolo: 'Capitolo due', bsm: null, temi: [], plat: true },
];

prova('la categoria: uno o due argomenti, i minuti a parte, senza niente «Altro»', () => {
  uguale(mtArgomenti('Avvio · Dare Seguito · 41 min'), { argomenti: ['Avvio', 'Dare Seguito'], minuti: '41 min' });
  uguale(mtArgomenti('Training avanzato'), { argomenti: ['Training avanzato'], minuti: '' });
  uguale(mtArgomenti(null), { argomenti: ['Altro'], minuti: '' });
});
prova('per argomento: dal più ricco, i titoli in ordine, la traccia con due argomenti in tutti e due', () => {
  uguale(mtPerArgomento(righe.slice(0, 2)).map(a => [a.nome, a.righe.map(r => r.id)]), [['Avvio', ['b', 'a']], ['Dare Seguito', ['a']]]);
});
prova('il testo di una traccia: azioni e termini a parte, il resto parte per parte', () => {
  const t = mtParti('## Punti e Lezioni\n### Prima\n#### Voce\nTesto\n> Lezione\n### Seconda\n- uno\n## Azioni\n- fare\n## Termini ✔\nParola — spiegazione');
  uguale(t.azioni, [{ t: 'punto', x: 'fare' }]);
  uguale(t.termini, [{ t: 'testo', x: 'Parola — spiegazione' }]);
  uguale(t.parti, [{ titolo: 'Prima', pezzi: [{ t: 'voce', x: 'Voce' }, { t: 'testo', x: 'Testo' }, { t: 'lezione', x: 'Lezione' }] }, { titolo: 'Seconda', pezzi: [{ t: 'punto', x: 'uno' }] }]);
});
prova('il testo di un capitolo: l\'inizio senza titolo, «### Azioni» e «### Termini» riconosciuti, un «#1.» resta testo', () => {
  const t = mtParti('## Capitolo 1\nInizio\n#1. riga\n### Azioni\n- fare\n### Termini ✔\nParola: spiegazione');
  uguale(t.parti, [{ titolo: '', pezzi: [{ t: 'testo', x: 'Inizio' }, { t: 'testo', x: '#1. riga' }] }]);
  assert.equal(t.azioni.length, 1); assert.equal(t.termini.length, 1);
  uguale(mtParti(''), { azioni: [], parti: [], termini: [] });
});
prova('nel foglio le azioni stanno in cima e i termini in fondo; il testo è reso innocuo', () => {
  const h = mtTestoHtml('## Punti e Lezioni\n### Prima <i>\n<script>x</script>\n## Azioni\n- fare\n- rifare\n## Termini\nParola');
  assert.ok(h.indexOf('Azioni') < h.indexOf('Prima') && h.indexOf('Prima') < h.indexOf('Termini'));
  assert.match(h, /<ul><li>fare<\/li><li>rifare<\/li><\/ul>/);
  assert.doesNotMatch(h, /<script>|<i>/);
});
prova('la pagina: argomenti chiusi, aperti al tocco; i capitoli nel loro ordine; ricerca e filtro', () => {
  Object.assign(MT, { righe, cerca: '', autore: '', argomento: null, libro: null });
  let h = mtCorpo();
  assert.match(h, /data-mt-arg="Avvio" aria-expanded="false"/); assert.doesNotMatch(h, /data-mt="/); assert.match(h, /Autore Tre · 2 capitoli/);
  MT.argomento = 'Dare Seguito'; MT.libro = 'Un libro'; h = mtCorpo();
  assert.match(h, /data-mt="a".*Oratore Uno · 41 min/); assert.ok(h.indexOf('Capitolo due') < h.indexOf('Capitolo dieci'));
  MT.cerca = 'tempo'; h = mtCorpo();
  assert.match(h, /Tracce \(1\)/); assert.match(h, /Capitoli dei libri \(1\)/);
  MT.autore = 'Oratore Due'; assert.match(mtCorpo(), /Niente con «tempo» di Oratore Due/);
  MT.cerca = ''; h = mtCorpo(); assert.doesNotMatch(h, /Libri/); assert.match(h, /data-mt-arg="Avvio"/);
  MT.argomento = 'Avvio'; h = mtCorpo(); assert.match(h, /Alfa &lt;b&gt;/); assert.doesNotMatch(h, /Zeta/);
});
prova('senza materiale una frase; la freccia girata vale solo per questa pagina (le altre tendine aperte hanno già la loro)', () => {
  Object.assign(MT, { righe: [], cerca: '', autore: '' });
  assert.match(mtCorpo(), /Per ora non c'è materiale/);
  assert.doesNotMatch(IDX, /[\s,}]\[aria-expanded="true"\] > em/);
});
prova('collegata: tessera in Esplora, pagina, script; solo letture e i testi solo al tocco', () => {
  assert.match(leggi('pagina-oggi.js'), /\{ k: 'materiale', nome: 'Materiale BSM'/);
  assert.match(IDX, /if \(ST\.tab === 'materiale'\) return apriMateriale\(\);/);
  assert.match(IDX, /<script src="pagina-materiale\.js\?v=\d{12}">/);
  assert.doesNotMatch(SRC, /\.(insert|update|upsert|delete|rpc)\(/);
  assert.match(SRC, /select\('id, tipo, oratore, titolo, capitolo, bsm, temi, caricata_il'\)/);
});
console.log(`\n${ok} prove superate`);
