// Per le prove: la parte «segni» di pagina-allinea.js senza la rete (allinea() non fa niente). Si mette davanti al pezzo di pagina da provare.
const fs = require('node:fs'), path = require('node:path');
const PAGINA = fs.readFileSync(path.join(__dirname, '..', '..', 'pagina-allinea.js'), 'utf8');
exports.PAGINA = PAGINA;
exports.SEGNI = PAGINA.slice(PAGINA.indexOf('const CHIAVE_SEGNI'), PAGINA.indexOf('// ── La richiesta ──')) + '\nfunction allinea() { return Promise.resolve(false); }\n';
