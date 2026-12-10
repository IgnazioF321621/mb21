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
// torna in primo piano (al massimo ogni 30 minuti) si rilegge la pagina pubblicata e si confronta la sua APP_VERSION con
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

document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !ST.utente || Date.now() - VER.controllata < 30 * 60000) return;
  VER.controllata = Date.now();
  const ultima = await ultimaVersione();
  if (MB21Novita.piuRecente(ultima, APP_VERSION) && ultima !== VER.rimandata) foglioVersione(ultima);
});
