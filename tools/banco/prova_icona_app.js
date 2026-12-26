// L'icona dell'app (26/12/2026): i file ci sono, hanno la misura dichiarata, niente trasparenza (iPhone la farebbe nera) e lo stesso ?v= ovunque.
const fs = require('fs'), path = require('path'), assert = require('assert');
const R = path.join(__dirname, '..', '..'), leggi = f => fs.readFileSync(path.join(R, f));
for (const lato of [32, 180, 192, 512]) {
  const b = leggi(`icone/icona-${lato}.png`);
  assert.strictEqual(b.toString('latin1', 1, 4), 'PNG');
  assert.deepStrictEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [lato, lato], `icona-${lato}: misura`);
  assert.strictEqual(b[25], 2, `icona-${lato}: senza trasparenza`);
}
const pagina = [...leggi('index.html').toString().matchAll(/href="(icone\/icona-\d+\.png)\?v=(\d{12})"/g)], elenco = JSON.parse(leggi('manifest.webmanifest')).icons;
assert.strictEqual(pagina.length, 3); assert.strictEqual(elenco.length, 2);
const versioni = new Set([...pagina.map(m => m[2]), ...elenco.map(i => i.src.split('?v=')[1])]);
assert.strictEqual(versioni.size, 1, 'lo stesso ?v= in index.html e nel manifest: ' + [...versioni]);
console.log('prova_icona_app: ok');
