// Prova delle altre pagine del Check con la veste de «La rotta» (Ignazio 25/12/2026, pagina-check-rotta.js): il cielo, il conto, gli agganci. Dati inventati.
// Uso: node tools/banco/prova_check_rotta.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const leggi = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const CR = leggi('pagina-check-rotta.js'), PD = leggi('pagina-dashboard.js'), PC = leggi('pagina-core.js'), IDX = leggi('index.html');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };
const ctx = { console, OGGI_V5: true, aspettoAdesso: () => 'scuro', nomeGradino: g => g.titolo, chipPartnerSelect: () => '<chip>', testataV5: x => JSON.stringify(x),
  esc: s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') };
vm.createContext(ctx);
vm.runInContext(leggi('pagina-giorno-rotta.js') + ';' + CR + ';Object.assign(this, { ckObiettivi, ckTraguardi, ckAbitudini, ckTesta });', ctx);
const vero = x => JSON.parse(JSON.stringify(x));

prova('la veste e il cielo: il conto è quello delle stelle accese; senza stelle il cielo non c\'è', () => {
  assert.match(ctx.vesteCheck('X', 'rk-mese'), /^<div class="rt rt-ag rt-gi rt-ck rk-mese scuro">X<\/div>$/);
  const h = ctx.ckCielo([['A "1"', true], ['B', false], ['C', undefined]], 'obiettivi raggiunti');
  assert.match(h, /<b class="rt-num">1<\/b> <em class="rt-num">su 3<\/em><\/p><span>obiettivi raggiunti<\/span>/);
  assert.deepEqual(JSON.parse(/data-stelle="([^"]*)"/.exec(h)[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')), [['A "1"', 1], ['B', 0], ['C', 0]]);
  assert.equal(ctx.ckCielo([], 'x'), '');
});
prova('le stelle: solo le voci con un obiettivo; i traguardi con i livelli; le 7 abitudini nell\'ordine del foglio', () => {
  assert.deepEqual(vero(ctx.ckObiettivi([{ titolo: 'VPG', raggiunto: true }, { titolo: 'VPP', senzaObiettivo: true }, { titolo: 'PM', raggiunto: false }])), [['VPG', true], ['PM', false]]);
  const p = { pc: { gradini: [{ titolo: 'Leader 1° livello', fatto: true }, { titolo: 'Core', fatto: false }] }, lv: { righe: [{ titolo: 'Produttore Argento', fatto: false }] } };
  assert.deepEqual(vero(ctx.ckTraguardi(p)), [['Leader 1°', true], ['Core', false], ['Argento', false]]);
  assert.equal(ctx.ckTraguardi({ ...p, lv: null }).length, 2);   // il file Amway non è ancora arrivato
  assert.deepEqual(vero(ctx.ckAbitudini([1, 0, 0, 0, 0, 0, 1])).map(x => x.join()), ['PM,1', 'Consumo,0', 'Clienti,0', 'Traccia,0', 'Pagine,0', 'OPEN,0', 'Squadra,1']);
  const K = leggi('core.js'); assert.match(K, /const abitudini = \[s1\.raggiunto, s2\.[^\n]*s3\.raggiunto, s4\.fatta, s5\.fatta, s6\.open/);
});
prova('le stelle e i nomi stanno dentro il cielo su ogni schermo; oltre 8 stelle senza nomi; i nomi vicini non si toccano', () => {
  const nomi = ['Leader 1°', 'Core', 'Pacesetter', 'Leaders Club', 'Executive', 'Argento', 'Platino', 'Linee riceventi Bonus'];
  for (const [W, H] of [[320, 226], [390, 226], [728, 256], [1128, 256]]) for (let n = 1; n <= 14; n++) {
    const s = ctx.ckScena(Array.from({ length: n }, (_, i) => [nomi[i] || 'Voce ' + i, i % 3 === 0]), W, H);
    assert.doesNotMatch(s, /NaN|undefined/);
    assert.equal((s.match(/polygon points="[^"]*" fill="#FFC94A"/g) || []).length, Math.ceil(n / 3));
    for (const m of s.matchAll(/polygon points="([^"]*)"/g)) for (const c of m[1].trim().split(' ')) { const [x, y] = c.split(',').map(Number); assert.ok(x > 0 && x < W && y > 0 && y < H, `${W} ${n}: ${c}`); }
    const T = [...s.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*font-size="(\d+)"[^>]*>([^<]*)</g)].map(m => ({ x: +m[1], y: +m[2], m: m[4].length * m[3] * .27 }));
    assert.equal(T.length, n <= 8 ? n : 0);
    for (const t of T) assert.ok(t.x - t.m > 0 && t.x + t.m < W && t.y > 12 && t.y < H - 3, `${W} ${n}: ${JSON.stringify(t)}`);
    if (n <= 7) T.forEach((a, i) => T.slice(i + 1).forEach(b => assert.ok(Math.abs(a.y - b.y) > 12 || Math.abs(a.x - b.x) > a.m + b.m, `${W} ${n}: ${JSON.stringify([a, b])}`)));
  }
});
prova('la testata delle altre pagine tiene l\'id del ritorno e i nomi sono sicuri', () => {
  const t = JSON.parse(/<div class="v5-testa">(.*)<\/div>$/.exec(ctx.ckTesta({ id: 'ck-indietro', torna: 'A<b', titolo: 'Check' }))[1]);
  assert.equal(t.sinistra, '<button class="v5-indietro" id="ck-indietro">‹ A&lt;b</button>'); assert.equal(t.comandi, '<chip>');
});
prova('gli agganci: ogni pagina passa dalla veste, anche mentre legge e se non legge; con CHECK_ROTTA = false resta com\'era; ordine degli script', () => {
  for (const f of ['disegnaMeseLV', 'disegnaMeseV5', 'disegnaMeseDashboard', 'disegnaTraguardoLV', 'disegnaGradinoLV', 'disegnaConfronto']) {
    const i = PD.indexOf(`function ${f}(`), c = PD.slice(i, PD.indexOf('\n}\n', i)); assert.match(c, /app\.innerHTML = vesteCk\(/, f);
    if (f !== 'disegnaMeseLV') assert.doesNotMatch(c, /app\.innerHTML = (?!vesteCk)/, f);
  }
  const core = PC.slice(PC.indexOf('async function apriCoreMese'), PC.indexOf('function moduloCoreHtml')); assert.equal((core.match(/app\.innerHTML = veste\(/g) || []).length, 3); assert.equal((core.match(/app\.innerHTML =/g) || []).length, 3);
  const num = IDX.slice(IDX.indexOf('async function apriPaginaCheck'), IDX.indexOf('function rigaPercorsoCheck')); assert.equal((num.match(/app\.innerHTML = vesteNumeri\(/g) || []).length, 3); assert.equal((num.match(/app\.innerHTML =/g) || []).length, 3);
  assert.equal((num.match(/collegaTesta\(\);/g) || []).length, 2);   // ritorno e feedback anche mentre carica e se non si carica
  assert.match(PD, /const vesteCk = \(html, tipo\) => \(rottaCk\(\) \? vesteCheck\(html, tipo\) : html\);/);
  assert.match(CR, /^const CHECK_ROTTA = true;/m);
  const p = IDX.indexOf('src="pagina-check-rotta.js?v='); assert.ok(p > IDX.indexOf('src="pagina-giorno-rotta.js?v='));
});
console.log(`\n${ok} prove riuscite`);
