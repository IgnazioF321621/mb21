// MB21 · la riga «Versione …» in fondo a ogni pagina e «C'è una versione più recente» (cantiere 28, Ignazio 18/09).
// Nota Pagine 252 (Ignazio 08/12/2026, scelta A): le «Novità» non ci sono più. La riga in fondo dice solo «Versione …» e non si tocca;
// niente foglio delle novità, né dal tocco né all'apertura. Calcoli sulla versione in novita.js (MB21Novita).
// Usa ciò che definisce index.html (ST, esc, ic, APP_VERSION); `versione()` serve a tutte le pagine.

const VER = { controllata: 0, rimandata: '' };   // «C'è una versione più recente» (più sotto)
function versione() {
  return `<div class="versione">Versione ${MB21Novita.quandoLeggibile(APP_VERSION)}</div>`;
}

// ── «C'È UNA VERSIONE PIÙ RECENTE» (cantiere 28 lavoro 4, Ignazio 18/09) ──
// All'apertura la pagina è già l'ultima (sw.js: prima la rete). Chi la tiene aperta per giorni resta indietro: quando l'app
// torna in primo piano, e finché resta in vista, si rilegge la pagina pubblicata e si confronta la sua APP_VERSION con
// quella del dispositivo; se è più nuova si apre il foglio per aggiornare. Offline o errore: non succede niente.

async function ultimaVersione() {
  try {
    const r = await fetch(location.pathname, { cache: 'no-store' });
    return r.ok ? MB21Novita.versioneDa(await r.text()) : '';
  } catch (e) { return ''; }
}

function foglioVersione(ultima) {
  if (document.getElementById('vr-si')) return;
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio"><h3>${ic('aggiorna')} C'è una versione più recente</h3>
    <p>La tua versione: <b>${esc(MB21Novita.quandoLeggibile(APP_VERSION))}</b><br>Ultima versione: <b>${esc(MB21Novita.quandoLeggibile(ultima))}</b><br>Ti consigliamo di aggiornare: basta un tocco. Se stavi scrivendo qualcosa, prima salvalo.</p>
    <div class="due"><button class="link" id="vr-no">Più tardi</button><button class="primario" id="vr-si">Aggiorna ora</button></div></div>`;
  document.body.appendChild(velo);
  velo.querySelector('#vr-no').onclick = () => { VER.rimandata = ultima; velo.remove(); };   // «Più tardi»: per questa versione non lo richiede fino alla prossima apertura
  velo.querySelector('#vr-si').onclick = () => location.reload();
}

// Sul Mac (Ignazio 25/12/2026: «nella pagina Mac non spunta») la finestra resta aperta e in vista tutto il giorno: non «torna in primo piano» e il
// controllo non partiva mai. Ora si guarda anche quando si clicca di nuovo sulla finestra e, finché è in vista, da sola; al massimo ogni 5 minuti
// (prima 30: un'uscita appena pubblicata restava nascosta). Se il file non è cambiato GitHub risponde «uguale» senza rimandarlo; Supabase non c'entra.
const VER_OGNI = 5 * 60000;

// Si sta scrivendo (cursore in un campo con del testo) o c'è un foglio aperto: l'avviso partito da solo aspetta il giro dopo.
// Un campo vuoto non conta: l'Agenda ci rimette il cursore da sola e l'avviso resterebbe fermo per ore.
const CAMPI_TESTO = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="number"], input[type="tel"], input[type="email"], input[type="url"]';
function occupato() {
  if (document.querySelector('.velo')) return true;
  const f = document.activeElement;
  return !!f && (f.isContentEditable ? !!f.textContent.trim() : f.matches(CAMPI_TESTO) && !!f.value);
}

async function controllaVersione(daSolo) {
  if (document.visibilityState !== 'visible' || !ST.utente || Date.now() - VER.controllata < VER_OGNI || (daSolo && occupato())) return;
  VER.controllata = Date.now();
  const ultima = await ultimaVersione();
  if (!MB21Novita.piuRecente(ultima, APP_VERSION) || ultima === VER.rimandata) return;
  if (daSolo && occupato()) { VER.controllata = 0; return; }   // ha cominciato a scrivere intanto: si riprova al giro dopo
  foglioVersione(ultima);
}
document.addEventListener('visibilitychange', () => controllaVersione(false));
window.addEventListener('focus', () => controllaVersione(true));
setInterval(() => controllaVersione(true), 60000);
