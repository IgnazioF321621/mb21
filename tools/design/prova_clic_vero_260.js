// Prova nel browser vero dei tasti dei calcoli (nota Pagine 260, correzioni della Regia del 20/12/2026). Serve Playwright con Chromium
// (per questo non è in tools/banco, che gira con node e basta). Il modulo vendita intero, col codice vero (index.html per lo stile, lista.js,
// moduloVendita di pagina-vendite.js), con dati e database finti.
//  1. iPhone stretto (375 px) e iPhone 13 (390 px): il risultato sta dentro la riga anche con «= 12.345,50» (più largo di «= 1.234,50»;
//     MB21Lista.numero, come tutta l'app, scrive 1234,50 senza punto e il punto solo da 10.000), i tasti restano comodi (almeno 36 × 44 px);
//     il tocco su «+» lascia la casella attiva e il segno entra dove sta il cursore.
//  2. Mac: dopo aver scritto un calcolo in Incassato, un clic vero del mouse su «Contanti» va a segno (il modulo non si sposta durante il clic).
// Uso: node tools/design/prova_clic_vero_260.js [cartella dove salvare le immagini]
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { chromium, devices } = require('playwright');
const radice = path.join(__dirname, '../..');
const html = fs.readFileSync(path.join(radice, 'index.html'), 'utf8');
const src = fs.readFileSync(path.join(radice, 'pagina-vendite.js'), 'utf8');
const stile = html.slice(html.indexOf('<style>'), html.indexOf('</style>') + 8);
const conta = html.match(/^const ULTIME_LETTERE = [\s\S]*?\nfunction contaLettere\([\s\S]*?\n\}\n/m)[0];
const modulo = src.match(/^async function moduloVendita\([\s\S]*?\n\}\n/m)[0];
const pagina = `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${stile}</head><body>
<script src="${'file://' + path.join(radice, 'lista.js')}"></script>
<script>
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const q = { insert(r) { window.scritta = r; return q; }, update() { return q; }, eq() { return q; }, select() { return q; }, single() { return q; }, ilike() { return q; }, not() { return q; },
  order() { return q; }, limit() { return q; }, then(ok) { return Promise.resolve(ok({ data: null, error: null })); } };
const MB21Coda = { oggiRoma: () => '2026-12-20' }, ic = () => '', classeCat = () => '', iniziali = () => 'AB', nomeEsatto = x => x, CK = {};
const LS = { contatto: { id: 'c1', user_id: 'u1', nome: 'Cliente A', categoria: 'Cliente' } };
const supa = { from: () => q }, dbq = (_, p) => Promise.resolve(p), disegnaScheda = () => {}, mostraToast = t => { window.toast = t; }, chiediConferma = async () => true;
const accountDi = async () => null, soloGuardo = () => false, fermoScaduto = () => false, fattoriConversione = async () => [{ dal: '2000-01-01', valore: '2.26194' }];
${conta}
${modulo}
moduloVendita(null, { data: '2026-12-20' });
</script></body></html>`;
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mb21-260-')), 'modulo.html');
fs.writeFileSync(file, pagina);
const immagini = process.argv[2];

(async () => {
  const b = await chromium.launch();
  let ok = 0;
  try {
    for (const [nome, disp] of [['iPhone stretto 375', { ...devices['iPhone SE (3rd gen)'] }], ['iPhone 13 390', { ...devices['iPhone 13'] }]]) {
      const p = await (await b.newContext(disp)).newPage();
      const errori = []; p.on('pageerror', e => errori.push(e.message));
      await p.goto('file://' + file); await p.waitForSelector('#v-incassato');
      await p.tap('#v-prezzo'); await p.keyboard.type('13000');
      await p.tap('#v-incassato'); await p.keyboard.type('100002345,50');
      await p.evaluate(() => document.getElementById('v-incassato').setSelectionRange(5, 5));   // il cursore dopo 10000
      await p.tap('[data-segno="+"]');
      const r = await p.evaluate(() => {
        const i = document.getElementById('v-incassato'), bar = document.getElementById('v-calc'), out = document.getElementById('v-calc-esito');
        const tasti = [...bar.querySelectorAll('button')].map(x => x.getBoundingClientRect());
        return { attiva: document.activeElement.id, valore: i.value, cursore: i.selectionStart, esito: out.textContent,
          fuori: out.getBoundingClientRect().right - bar.getBoundingClientRect().right, scrollW: bar.scrollWidth - bar.clientWidth,
          larghi: Math.min(...tasti.map(t => t.width)), alti: Math.min(...tasti.map(t => t.height)), sconto: document.getElementById('v-sconto').value };
      });
      assert.equal(r.attiva, 'v-incassato', nome + ': la casella resta attiva (tastiera aperta)');
      assert.equal(r.valore, '10000+2345,50'); assert.equal(r.cursore, 6);
      assert.equal(r.esito, '= 12.345,50');
      assert.ok(r.fuori <= 0.5 && r.scrollW <= 0, nome + ': il risultato esce di ' + r.fuori + ' px');
      assert.ok(r.larghi >= 36 && r.alti >= 44, nome + ': tasti ' + r.larghi + ' × ' + r.alti);
      assert.equal(r.sconto, '654,50');
      assert.deepEqual(errori, []);
      if (immagini) {
        await p.evaluate(() => document.getElementById('v-incassato').scrollIntoView({ block: 'center' }));
        await p.screenshot({ path: path.join(immagini, `calcoli-${nome.split(' ').pop()}.png`) });
      }
      console.log(`OK  ${nome}: «= 12.345,50» nella riga (margine ${(-r.fuori).toFixed(1)} px), tasti ${r.larghi.toFixed(0)} × ${r.alti.toFixed(0)} px, casella attiva dopo «+»`);
      ok++;
    }
    // Mac: clic veri del mouse, dalla casella Incassato a «Contanti» (e poi a «Bonifico» dal VP, la riga dei tasti è più in basso)
    const m = await b.newPage({ viewport: { width: 1280, height: 860 } });
    await m.goto('file://' + file); await m.waitForSelector('#v-incassato');
    await m.click('#v-prezzo'); await m.keyboard.type('45,90');
    await m.click('#v-incassato'); await m.keyboard.type('25+13,50');
    assert.equal(await m.isVisible('#v-calc'), true);
    await m.click('[data-pagato="Contanti"]');
    await m.waitForFunction(() => document.getElementById('v-calc').hidden, null, { timeout: 2000 }).catch(() => {});   // il rilascio lascia andare la riga subito dopo il click
    const dopo = await m.evaluate(() => ({ contanti: document.querySelector('[data-pagato="Contanti"]').classList.contains('scelto'), incassato: document.getElementById('v-incassato').value,
      tasti: !document.getElementById('v-calc').hidden }));
    assert.deepEqual(dopo, { contanti: true, incassato: '38,50', tasti: false }, 'il clic su Contanti va a segno');
    console.log('OK  Mac: dopo Incassato «25+13,50» il clic su «Contanti» va a segno; uscendo resta 38,50 e i tasti spariscono');
    ok++;
    await m.click('#v-sconto'); await m.fill('#v-sconto', '3+4,40');   // lo sconto calcolato (7,40) scritto di nuovo come calcolo
    await m.click('[data-pagato="Bonifico"]');
    await m.waitForFunction(() => document.getElementById('v-calc').hidden, null, { timeout: 2000 }).catch(() => {});
    assert.equal(await m.evaluate(() => document.querySelector('[data-pagato="Bonifico"]').classList.contains('scelto')), true, 'il clic su Bonifico va a segno');
    assert.equal(await m.inputValue('#v-sconto'), '7,40');
    console.log('OK  Mac: dallo Sconto il clic su «Bonifico» va a segno');
    ok++;
  } finally { await b.close(); }
  console.log(`\n${ok} prove superate`);
})().catch(e => { console.error(e); process.exit(1); });
