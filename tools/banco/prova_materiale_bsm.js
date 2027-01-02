// Prova della pagina «Materiale BSM» (Ignazio 23/12/2026; pagina-materiale.js): argomenti e minuti, tracce per argomento, il testo in parti,
// l'elenco, la ricerca, il filtro, il testo sempre reso innocuo, solo letture. Codice vero, materiale inventato. Uso: node tools/banco/prova_materiale_bsm.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const SRC = leggi('pagina-materiale.js'), IDX = leggi('index.html');
const ctx = { console, MB21Lista: require('../../lista.js'), ic: n => `[${n}]`, esc: s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') };
vm.createContext(ctx);
vm.runInContext(SRC + '\nthis.m = { MT, mtArgomenti, mtPerArgomento, mtPerParola, mtParti, mtTestoHtml, mtCorpo, mtParole, mtSchema, mtTrova, mtSegna, mtRicercaTesto, mtDelLibro };', ctx);
const { MT, mtArgomenti, mtPerArgomento, mtPerParola, mtParti, mtTestoHtml, mtCorpo, mtParole, mtSchema, mtTrova, mtSegna, mtRicercaTesto, mtDelLibro } = ctx.m;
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
prova('le parole chiave: le stesse per tracce e libri, i capitoli nel loro ordine, senza parole non compare', () => {
  const con = [...righe, { ...righe[3], id: 'c#3', capitolo: 'Capitolo tre', temi: ['Tempo'] }];
  uguale(mtPerParola(con).map(p => [p.nome, p.quante, p.tracce.map(r => r.id), p.capitoli.map(r => r.id)]), [['Tempo', 3, ['a'], ['c#3', 'c#10']], ['Paure', 1, ['b'], []]]);
  Object.assign(MT, { righe: con, cerca: '', autore: '', argomento: null, parola: null, libro: null });
  let h = mtCorpo(); assert.match(h, /<h2>Parole chiave<\/h2>/); assert.match(h, /data-mt-parola="Tempo" aria-expanded="false"/); assert.doesNotMatch(h, /mt-gruppo/);
  MT.parola = 'Tempo'; h = mtCorpo(); assert.match(h, /Tracce \(1\)<\/div>.*Capitoli dei libri \(2\)<\/div>.*Un libro · Autore Tre/);
  MT.parola = 'Paure'; h = mtCorpo(); assert.match(h, /Tracce \(1\)/); assert.doesNotMatch(h, /Capitoli dei libri/);
  MT.parola = null;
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
  MT.cerca = 'tempo'; assert.match(mtCorpo(), /Cerco anche nei testi/); MT.nei.set('tempo', new Set()); h = mtCorpo(); assert.doesNotMatch(h, /Cerco anche/);
  assert.match(h, /Tracce \(1\)/); assert.match(h, /Capitoli dei libri \(1\)/);
  MT.autore = 'Oratore Due'; assert.match(mtCorpo(), /Niente con «tempo» di Oratore Due/);
  MT.cerca = ''; h = mtCorpo(); assert.doesNotMatch(h, /Libri/); assert.match(h, /data-mt-arg="Avvio"/);
  MT.argomento = 'Avvio'; h = mtCorpo(); assert.match(h, /Alfa &lt;b&gt;/); assert.doesNotMatch(h, /Zeta/);
});
prova('la ricerca nei testi: accenti, più parole fra titolo e testo, prima chi ce l\'ha nel titolo; la rete che manca si dice', () => {
  uguale(mtParole('  L\'Integrità di tutti '), ['integrita', 'tutti']); uguale(mtParole('di'), ['di']); uguale(mtParole(' . '), []);
  assert.equal(mtSchema('integrita'), '[iìíîï]nt[eèéêë]gr[iìíîï]t[aàáâä]');
  const ids = (q, nei) => mtTrova(righe, q, new Map(nei)).map(r => r.id);
  uguale(ids('integrità', []), []); uguale(ids('integrità', [['integrita', false]]), []);
  uguale(ids('integrità', [['integrita', new Set(['c#10', 'a'])]]), ['a', 'c#10']);
  uguale(ids('uno integrità', [['integrita', new Set(['c#10', 'a', 'b'])], ['uno', new Set()]]), ['a']);   // «Uno» è l'oratore, «integrità» sta nel testo
  uguale(ids('paure', [['paure', new Set(['a'])]]), ['b', 'a']);
  Object.assign(MT, { righe, cerca: 'integrità', autore: '', nei: new Map([['integrita', false]]) });
  assert.match(mtCorpo(), /Non riesco a cercare nei testi/);
  MT.nei = new Map([['integrita', new Set()]]); assert.match(mtCorpo(), /Niente con «integrità»/); MT.nei = new Map();
});
prova('i titoli fissi (Punti e Lezioni, Azioni, Termini) non contano nella ricerca né nel foglio', () => {
  const re = new RegExp(mtRicercaTesto('azioni').replace('(?n)', '').replace('\\m', '\\b'), 'im');   // lo schema del database, nella forma di JavaScript
  assert.ok(!re.test('## Punti e Lezioni\ntesto\n## Azioni\n- fare\n### Termini ✔')); assert.ok(re.test('## Azioni\n- le azioni giuste')); assert.ok(re.test('### Azioni di ogni giorno'));
  assert.doesNotMatch(mtTestoHtml('### Una\nx\n## Azioni\n- fare', ['azioni']), /<mark>/);
});
prova('un tocco in corso non si perde: l\'elenco si rifà solo quando il dito si è alzato', () => {
  assert.match(SRC, /if \(MT\.premuto\) \{ MT\.daRifare = true; return; \}/); assert.match(SRC, /pointercancel/);
  MT.nei = new Map([['tempo', new Set()]]); MT.cerca = 'tempo'; assert.match(mtCorpo(), /^<div class="mt-nota"><\/div>/); MT.nei = new Map(); MT.cerca = '';
});
prova('il foglio da una ricerca: parole evidenziate, aperte solo le parti che ne parlano, testo sempre innocuo', () => {
  assert.equal(mtSegna('L’Integrità <b> e integrita, disintegrità', ['integrita']), 'L’<mark>Integrità</mark> &lt;b&gt; e <mark>integrita</mark>, disintegrità');
  const h = mtTestoHtml('## P\n### Una\nniente\n### Due\nserve integrità\n## Azioni\n- fare', ['integrita']);
  assert.match(h, /<details class="trn-capitolo" open><summary>Due/); assert.equal((h.match(/ open>/g) || []).length, 1);
  assert.equal((mtTestoHtml('### Una\nx\n### Due\ny\n## Azioni\n- fare', ['altro']).match(/ open>/g) || []).length, 2);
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
prova('un libro dalla nota unica: Azioni e Termini sono voci del libro, non del capitolo; gli altri libri come prima', () => {
  const nuovi = [1001, 1002].map(n => ({ id: 'n#' + n, tipo: 'libro', oratore: 'Autore <i>', titolo: 'Libro "nuovo"', capitolo: 'Capitolo ' + n, bsm: null, temi: [], plat: true }));
  Object.assign(MT, { righe: [...righe, ...nuovi], cerca: '', autore: '', argomento: null, parola: null, libro: 'Libro "nuovo"' });
  let h = mtCorpo(); const dove = x => h.indexOf(x);
  assert.ok(dove('data-mt-cosa="azioni"') > 0 && dove('data-mt-cosa="azioni"') < dove('n#1001') && dove('n#1002') < dove('data-mt-cosa="termini"'));
  assert.match(h, /data-titolo="Libro &quot;nuovo&quot;"/);
  MT.libro = 'Un libro'; assert.doesNotMatch(mtCorpo(), /data-mt-cosa/); MT.libro = null;
  const testo = '## Capitolo\nTesto\n### Azioni\n- fare <b>\n### Termini\nParola: spiegazione';
  h = mtTestoHtml(testo, [], true); assert.doesNotMatch(h, /fare|spiegazione|<summary>/); assert.match(h, /data-mt-cosa="azioni".*Azioni del libro.*Termini del libro/);
  h = mtTestoHtml(testo, ['fare'], true); assert.match(h, /<mark>Azioni del libro<\/mark>/); assert.doesNotMatch(h, /<mark>Termini/);   // trovato da una ricerca: si vede dov'è
  assert.doesNotMatch(mtTestoHtml('## Capitolo\nTesto', [], true), /data-mt-cosa/); assert.match(mtTestoHtml(testo), /<summary>Azioni<\/summary>/);
  const c = (capitolo, plat_intero) => ({ capitolo, plat_intero });
  uguale(mtDelLibro([c('Uno', 'x'), c('Due', testo)], 'azioni'), [{ t: 'punto', x: 'fare <b>' }]);   // da un capitolo solo: niente nome sopra
  uguale(mtDelLibro([c('Uno', testo), c('Due', testo)], 'azioni').map(p => p.x), ['Uno', 'fare <b>', 'Due', 'fare <b>']); uguale(mtDelLibro([c('Uno', 'x')], 'termini'), []);
});
console.log(`\n${ok} prove superate`);
