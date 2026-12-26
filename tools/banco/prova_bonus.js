// Prova della pagina «Bonus» (Ignazio 26/12/2026; ebs.js, pagina-bonus.js, migrazione 20261226193149_bonus.sql): lettura dell'EBS, conti, pagina, permessi.
// Codice vero, EBS inventato (importi, codice e persone non esistono). Uso: node tools/banco/prova_bonus.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const EBS = require('../../ebs.js'), IDX = leggi('index.html'), SRC = leggi('pagina-bonus.js'), SQL = leggi('supabase/migrations/20261226193149_bonus.sql');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };
const errore = (pezzi, codice) => assert.throws(() => EBS.leggi(pezzi), e => e.ebs === codice);

// Un EBS finto, con i pezzi di testo sparsi come nel PDF vero: a sinistra l'indirizzo, a destra gli importi, il meno in coda
function finto({ mese = 'Giugno 2031', codice = '1234567', bonus = [['Retail Sales Commission', '19,90'], ["Premio Attivita' Personale + Gruppo", '1.200,10'], ['Bronze Builder Incentive', '80,00']],
  importi = '1.300,00', dopo = [['Bonus Vari (A/R e/o ricalcoli vari)', '10,00-'], ["Ritenuta d'Acconto", '149,50-'], ['Ritenuta Previdenziale', '0,00'], ['I.V.A.', '286,00']], totale = '1.426,50' } = {}) {
  const p = [{ x: 200, y: 560, t: 'RIEPILOGATIVO BONUS MENSILE' }, { x: 200, y: 540, t: 'Per il Mese di' }, { x: 290, y: 540.4, t: mese }, { x: 60, y: 520, t: 'Prospetto per:' }, { x: 140, y: 520, t: codice },
    { x: 524, y: 480, t: 'Totale' }, { x: 560, y: 480, t: 'Bonus Italy' }];
  let y = 465;
  const riga = (nome, v, i) => {
    if (i < 2) p.push({ x: 92, y, t: ['Persona Finta', 'Via di Prova 1'][i] });
    nome.split(' ').forEach((t, k) => p.push({ x: 502 + k * 30, y, t }));
    p.push({ x: 780, y, t: '.:' }, { x: 790, y, t: 'EUR' }, { x: 810, y, t: v }); y -= 12;
  };
  [...bonus, ['Totale Importi Bonus', importi], ...dopo, ['Totale Generale', totale]].forEach(([n, v], i) => riga(n, v, i));
  p.push({ x: 524, y: y - 12, t: 'Totale Bonus Pagato' }, { x: 502, y: y - 24, t: 'A/P Forward' }, { x: 810, y: y - 24, t: totale });
  return p;
}

prova('gli importi: migliaia, centesimi, il meno in coda', () => {
  assert.deepEqual(['1.234,56', '12,00-', '-3,05', '0,00', 'EUR', '12'].map(EBS.importo), [123456, -1200, -305, 0, null, null]);
});
prova('un EBS: mese, codice e ogni voce; il totale pagato in fondo non si conta due volte; nessun nome né indirizzo', () => {
  const r = EBS.leggi(finto());
  assert.deepEqual(r, { mese: '2031-06-01', codice: '1234567', altri_nomi: null, premio: 1200.1, rsc: 19.9, bronze: 80, csi: 0, altri: 0, rettifiche: -10, rit_acconto: 149.5, rit_previdenza: 0, iva: 286, incassato: 1426.5 });
});
prova('un mese sotto zero e un bonus mai visto, con il suo nome', () => {
  const r = EBS.leggi(finto({ bonus: [['Premio Nuovo Speciale', '50,00']], importi: '50,00', dopo: [['Bonus Vari (A/R e/o ricalcoli vari)', '80,00-']], totale: '30,00-' }));
  assert.deepEqual([r.altri, r.altri_nomi, r.rettifiche, r.incassato, r.premio], [50, 'Premio Nuovo Speciale', -80, -30, 0]);
});
prova('un mese senza bonus: il totale dei bonus non c\'è, «Bonus Vari» resta una rettifica', () => {
  const senza = finto({ bonus: [], importi: '', dopo: [['Bonus Vari (A/R e/o ricalcoli vari)', '3,00-']], totale: '3,00-' }).filter(p => p.t !== 'Importi');
  const r = EBS.leggi(senza); assert.deepEqual([r.altri, r.altri_nomi, r.rettifiche, r.incassato], [0, null, -3, -3]);
});
prova('se qualcosa non torna ci si ferma: conti sbagliati, importo illeggibile, un altro documento', () => {
  errore(finto({ totale: '1.426,51' }), 'conti'); errore(finto({ importi: '1.300,01' }), 'conti');
  errore(finto({ bonus: [['Premio Attivita', '1.200,1O'], ['Retail Sales Commission', '19,90x']] }), 'conti');
  errore([], 'altro'); errore([{ x: 1, y: 1, t: 'Bolletta del Mese di Giugno 2031' }], 'altro'); errore(finto({ mese: 'Brumaio 2031' }), 'altro');
});
prova('il premio netto porta solo la sua parte di ritenute; senza bonus nessuna divisione per zero', () => {
  assert.equal(EBS.netto({ premio: 750, rsc: 250, bronze: 0, csi: 0, altri: 0, rit_acconto: 80, rit_previdenza: 20 }), 675);
  assert.equal(EBS.netto({ premio: 0, rsc: 0, bronze: 0, csi: 0, altri: 0, rit_acconto: 0, rit_previdenza: 0 }), 0);
});
prova('la strada verso l\'obiettivo: cresce ogni mese e la somma è precisa', () => {
  for (const [manca, n] of [[1000, 4], [999.01, 3], [50, 1], [7, 5], [1, 12], [0.4, 3], [23.7, 11], [3999.99, 7]]) {
    const p = EBS.piano(manca, n);
    assert.equal(p.length, n); assert.equal(p.reduce((a, b) => a + b, 0), Math.ceil(manca)); assert.ok(p.every((v, i) => v >= (i ? p[i - 1] : 0)), p.join());
  }
  assert.deepEqual([EBS.piano(0, 4), EBS.piano(100, 0)], [[], []]);
});
const M = (mese, premio, x = {}) => ({ mese, premio, rsc: 0, bronze: 0, csi: 0, altri: 0, altri_nomi: null, rettifiche: 0, rit_acconto: 0, rit_previdenza: 0, iva: 0, incassato: premio, ...x });
prova('l\'anno: mesi mancanti, totali, quota e mesi che restano dopo l\'ultimo caricato', () => {
  const y = EBS.anno([M('2031-01-01', 100), M('2031-03-01', 200), M('2030-12-01', 999)], 2031, 1200);
  assert.deepEqual([y.mesi.filter(Boolean).length, y.ultimo, y.totali.netto, y.manca, y.quota, y.piano.map(p => p.mese)], [2, 2, 300, 900, 25, [3, 4, 5, 6, 7, 8, 9, 10, 11]]);
  const fatto = EBS.anno([M('2031-01-01', 100)], 2031, 50); assert.deepEqual([fatto.manca, fatto.quota, fatto.piano], [0, 100, []]);
  assert.equal(EBS.anno([M('2031-01-01', 2900)], 2031, 5000).quota, 58);
  const senza = EBS.anno([M('2031-01-01', 100)], 2031); assert.deepEqual([senza.obiettivo, senza.manca, senza.quota, senza.piano], [null, null, null, []]);
});

const ctx = { console, MB21Ebs: EBS, ST: {}, esc: s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') };
vm.createContext(ctx);
vm.runInContext(SRC + '\nthis.m = { BO, boObiettivo, boBarre, boVoci, boDettaglio, boTabella, boConfronto, boMedia, boEuro };', ctx);
const { boMedia, BO, boObiettivo, boBarre, boVoci, boDettaglio, boTabella, boConfronto } = ctx.m;
prova('la pagina: obiettivo, barre, voci, tabella e anni; il mese sotto zero in rosso, quello che manca col trattino', () => {
  const righe = [M('2030-12-01', 1500.5), M('2031-01-01', 100, { altri: 5, altri_nomi: '<b>Nuovo', incassato: 105 }), M('2031-02-01', 0, { rettifiche: -20, incassato: -20 })];
  Object.assign(BO, { righe, anno: 2031, mese: 1 });
  const y = EBS.anno(righe, 2031, 1000);
  assert.match(boObiettivo(y, [2030, 2031]), /premio netto in 2 mesi, su 1\.000 €.*Cambia/s);
  assert.match(boObiettivo(EBS.anno(righe, 2030), [2030, 2031]), /Premio netto dell'anno/);
  assert.match(boObiettivo(EBS.anno(righe, 2031), [2030, 2031]), /Scegli l'obiettivo/);
  const b = boBarre(y); assert.equal(b.match(/data-bo-mese/g).length, 2); assert.match(b, /data-bo-mese="2031-1" aria-pressed="true" aria-label="Febbraio: −20,00 €"><span>−20<\/span><i class="bo-neg"/);
  assert.match(boDettaglio(y), /Febbraio 2031.*−20,00 €/s); assert.match(boVoci(y.mesi[0]), /Altri bonus<small>&lt;b&gt;Nuovo/); assert.doesNotMatch(boVoci(y.mesi[0]), /<b>Nuovo/);
  assert.match(b, /bo-barre"/); assert.match(boBarre(EBS.anno([M('2031-01-01', 0), M('2031-02-01', 1234)], 2031)), /bo-barre lunghi".*<span>0<\/span><i style.*<span>1234<\/span>/s);   // zero non è rosso
  const t = boTabella([2030, 2031]); assert.match(t, /class="g5" data-bo-mese="2030-11"[^>]*>1501</); assert.match(t, /class="bo-neg" data-bo-mese="2031-1"/); assert.equal(t.match(/class="manca"/g).length, 21);
  assert.match(boConfronto([2030, 2031]), /data-bo-anno="2031" class="scelto".*data-bo-anno="2030"/s);
});
prova('la media al mese: incassato diviso i mesi caricati, con l\'anno prima accanto', () => {
  BO.righe = [M('2030-12-01', 90), M('2031-01-01', 100), M('2031-02-01', 0, { rettifiche: -20, incassato: -20 }), M('2031-04-01', 21)];
  const h = boMedia(EBS.anno(BO.righe, 2031));
  assert.match(h, /Media al mese nel 2031.*>33<small>,67 €.*su 3 mesi con l'EBS.*nel 2030: 90,00 €, su 1 mese</s);
  assert.doesNotMatch(boMedia(EBS.anno(BO.righe, 2030)), /nel 2029/);
  assert.match(boConfronto([2031]), /media 34 € al mese su 3 mesi · premio netto 121 €/); assert.equal(EBS.somma([]).media, 0);
});
prova('la pagina vuota dice di chi mancano gli EBS', () => {
  const c = { ...ctx, guardoAltri: () => true, nomeVisto: () => 'Persona Finta', o5Primo: n => n.split(' ')[0], html: '' };
  vm.createContext(c); vm.runInContext(SRC + '\nboVeste = h => { html = h; }; boCollegaCarica = () => {}; BO.righe = []; disegnaBonus();', c);
  assert.match(c.html, /<h2>Di Persona non c'è ancora nessun EBS<\/h2>/);
  c.guardoAltri = () => false; vm.runInContext('disegnaBonus();', c); assert.match(c.html, /<h2>Da qui segui i tuoi bonus/);
});
prova('collegata ovunque: script, pagina, Esplora, icona, nome in «Segnala»; il PDF non viene mai spedito', () => {
  assert.match(IDX, /<script src="ebs\.js\?v=\d+"><\/script>[\s\S]*<script src="pagina-bonus\.js\?v=\d+"><\/script>/);
  assert.match(IDX, /const PAGINE = \[[^\]]*'bonus'/); assert.match(IDX, /if \(ST\.tab === 'bonus'\) return apriBonus\(\);/);
  assert.match(leggi('pagina-oggi.js'), /\{ k: 'bonus', nome: 'Bonus', icona: 'bonus'/); assert.match(leggi('icone.js'), /'bonus': '/); assert.match(leggi('segnala.js'), /bonus: 'Bonus'/);
  assert.doesNotMatch(SRC, /storage|fetch\(|functions\.invoke/);
  assert.deepEqual([...SRC.matchAll(/supa\.from\('(\w+)'\)/g)].map(m => m[1]).sort(), ['bonus_mese', 'bonus_mese', 'bonus_obiettivi', 'bonus_obiettivi']);
});
prova('la migrazione: solo cose nuove, ognuno i suoi e l\'Admin tutti, niente a chi non è entrato', () => {
  for (const t of ['bonus_mese', 'bonus_obiettivi']) {
    assert.match(SQL, new RegExp(`create table public\\.${t} `)); assert.match(SQL, new RegExp(`alter table public\\.${t} enable row level security`));
    assert.match(SQL, new RegExp(`create policy "${t}_own" on public\\.${t}\\s+for all to authenticated using \\(user_id = public\\.utente_corrente\\(\\) or public\\.is_admin\\(\\)\\)\\s+with check \\(user_id = public\\.utente_corrente\\(\\) or public\\.is_admin\\(\\)\\)`));
  }
  assert.match(SQL, /grant select, insert, update, delete on public\.bonus_mese, public\.bonus_obiettivi to authenticated, service_role;/);
  assert.doesNotMatch(SQL.replace(/--.*/g, ''), /\bdrop\b|\bto [^;]*anon|\bupdate public|\binsert into/i);
});
console.log(`\n${ok} prove riuscite`);
