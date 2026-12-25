// MB21 · la veste de «La rotta» per tutte le altre pagine (Ignazio 25/12/2026: «tutte le sottopagine devono essere allineate»; «dobbiamo completare tutto entro stasera»).
// Le pagine con un disegno loro (Oggi, Agenda, Lista Nomi, Il mio giorno, scheda della persona…) portano la classe `.rt` dentro #app. A tutte le altre la
// veste la dà questo file, in un posto solo: quando la pagina cambia, se dentro non c'è `.rt`, le classi della veste vanno su #app stesso. Così una pagina
// nuova o dimenticata non resta mai bianca, e una pagina che un domani avrà il suo disegno si veste da sola e questa si toglie.
// Cambia la veste, non i dati né l'ordine delle cose. I colori sono in index.html (`.rt`, `.rt-ag`, `.rt-ve`).
// Si carica dopo pagina-rotta.js: definizioni e un solo ascolto.

// Per tornare alle pagine bianche basta false.
const VESTE_ROTTA = true;
const VE_CLASSI = ['rt', 'rt-ag', 'rt-ve', 'scuro', 'chiaro'];
function vesteRotta() { return VESTE_ROTTA && typeof OGGI_V5 !== 'undefined' && OGGI_V5 && typeof aspettoAdesso === 'function'; }
function vestiPagina() {
  const propria = !!app.querySelector('.rt');
  const vuole = vesteRotta() && !propria && app.childElementCount ? ['rt', 'rt-ag', 'rt-ve', aspettoAdesso()] : [];
  VE_CLASSI.forEach(k => { if (app.classList.contains(k) !== vuole.includes(k)) app.classList.toggle(k); });
  if (vuole.length) document.querySelectorAll('.velo:not(.rt), .toast:not(.rt), .avviso-ricevuto:not(.rt)').forEach(vestiFinestra);   // una finestra aperta nello stesso istante della pagina
  coloreBarra();
}
if (typeof MutationObserver === 'function' && typeof app !== 'undefined' && app instanceof Node) { new MutationObserver(vestiPagina).observe(app, { childList: true }); vestiPagina(); }
