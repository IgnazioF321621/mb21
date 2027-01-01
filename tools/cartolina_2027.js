// Rifà 2027/cartolina.jpg (1200 x 630, l'immagine che compare nella chat) fotografando la pagina degli auguri. Uso: node tools/cartolina_2027.js [cartella delle foto di prova]
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const BASE = path.join(__dirname, '..');
(async () => {
  const srv = http.createServer((q, r) => fs.readFile(path.join(BASE, q.url.split('?')[0].replace(/\/$/, '/index.html')), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': /html$|\/$/.test(q.url) ? 'text/html; charset=utf-8' : 'application/octet-stream' }); r.end(b); }));
  await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(), prove = process.argv[2];
  const foto = async (w, h, dpr, file) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, reducedMotion: 'reduce' })).newPage();
    await p.goto(`http://localhost:${srv.address().port}/2027/`);
    if (file.endsWith('cartolina.jpg')) await p.addStyleTag({ content: 'p { display: none } .testo { transform: translateY(-50%) } h1 b { font-size: 330px } h1 span { font-size: 104px }' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot(file.endsWith('.jpg') ? { path: file, type: 'jpeg', quality: 88 } : { path: file });
  };
  await foto(1200, 630, 1, path.join(BASE, '2027', 'cartolina.jpg'));
  if (prove) { await foto(390, 844, 2, path.join(prove, 'pagina-iphone.png')); await foto(1440, 900, 1, path.join(prove, 'pagina-mac.png')); }
  await b.close(); srv.close();
})();
