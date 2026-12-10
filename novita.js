// MB21 · la versione dell'app (cantiere 28; nota Pagine 252, Ignazio 08/12/2026): le «Novità» non ci sono più, in fondo a ogni
// pagina resta solo «Versione …». Qui restano i calcoli sulla versione, usati da pagina-novita.js e da tools/banco/prova_novita.js.
// Funzioni pure, nessun accesso alla rete.
(function (radice) {
  // '2026.09.18 · 15:03' → '202609181503': si confronta come testo
  const chiave = quando => String(quando || '').replace(/\D/g, '');

  // Versione scritta dentro la pagina pubblicata (testo di index.html) → '2026.09.18 · 15:03', o '' se non si trova
  const versioneDa = testo => (/const APP_VERSION = '(\d{4}\.\d{2}\.\d{2} · \d{2}:\d{2})'/.exec(String(testo || '')) || [])[1] || '';
  // piuRecente(ultima, mia): vero se la versione pubblicata è più nuova di quella che ha il dispositivo
  const piuRecente = (ultima, mia) => !!ultima && chiave(ultima) > chiave(mia);

  // '2026.09.18 · 15:03' → '18/09/2026 · 15:03'
  const quandoLeggibile = quando => String(quando || '').replace(/^(\d{4})\.(\d{2})\.(\d{2})/, '$3/$2/$1');

  const api = { chiave, quandoLeggibile, versioneDa, piuRecente };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else radice.MB21Novita = api;
})(typeof self !== 'undefined' ? self : this);
