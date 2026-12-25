// MB21 · «Il mio giorno» con la veste de «La rotta» (Ignazio 25/12/2026: «procedi» al disegno). Prima pagina del Check a prenderla.
// In alto le 7 abitudini del foglio Core sono 7 stelle: ognuna si accende quando è fatta, con le stesse regole di prima (la classe `fatta` che
// `apriCheck` mette sulle righe). Sotto, prima «Da scrivere tu», poi «Arrivano da soli»; le spiegazioni si aprono con «Come si riempiono».
// Cambia la veste, non i dati: letture, conti e salvataggio sono quelli di apriCheck (pagina-dashboard.js), che passa di qui con giornoRotta(); per
// questo i nomi interni dei campi (ck-…) sono gli stessi. Una cosa sola in più: un numero lasciato vuoto si salva come lo 0 che si vede.
// I colori sono in index.html (`.rt`, `.rt-ag`, `.rt-gi`). Si carica dopo pagina-rotta.js e pagina-dashboard.js: solo definizioni.

// Per tornare al modulo bianco basta false.
const GIORNO_ROTTA = true;
function giornoRotta() { return GIORNO_ROTTA && typeof OGGI_V5 !== 'undefined' && OGGI_V5 && typeof aspettoAdesso === 'function'; }
const vesteGiorno = html => (giornoRotta() ? `<div class="rt rt-ag rt-gi ${aspettoAdesso()}">${html}</div>` : html);

// Le 7 abitudini, nell'ordine del foglio Core: riga del modulo, nome corto, posto nel cielo (su 390 × 226) e lato della scritta
const RG_STELLE = [['pm', 'PM', 40, 176, 1], ['consumo', 'Consumo', 108, 152, 1], ['vp_clienti', 'Clienti', 166, 142, 1], ['tracce', 'Traccia', 222, 112, 0],
  ['pagine', 'Pagine', 246, 184, 1], ['open', 'OPEN', 330, 176, 1], ['squadra', 'Squadra', 340, 84, 0]];
const RG_PASSO = { pagine: 5 };   // «+» vale 1; per le pagine 5, così le 10 del giorno sono due tocchi. Toccando il numero si scrive quello che si vuole
const rgStella = '<i class="rg-st"><svg width="16" height="16" viewBox="-10 -10 20 20" aria-hidden="true"><polygon points="0,-9 2.2,-2.2 9,0 2.2,2.2 0,9 -2.2,2.2 -9,0 -2.2,-2.2"/></svg></i>', rgVuota = '<i class="rg-st"></i>';

// Il modulo: gli stessi campi di apriCheck. `campi` = CAMPI_CHECK per chiave, `spiega` = le spiegazioni di sempre
function rgModulo({ data, oggi, campi, spiega }) {
  const passo = k => `<span class="rg-passo"><button type="button" data-rg-passo="-1" data-rg-campo="${k}" aria-label="Meno">−</button>
      <input id="ck-${k}" class="rt-num" inputmode="${campi[k].decimale ? 'decimal' : 'numeric'}" placeholder="0" aria-label="${esc(campi[k].suggerimento)}">
      <button type="button" data-rg-passo="1" data-rg-campo="${k}" aria-label="Più">+</button></span>`;
  const riga = (k, nome, sotto, core, dentro, aiuto, id = k) => `<div class="rg-riga" id="ck-campo-${id}">${core ? rgStella : rgVuota}<div class="ck-corpo">
      <div class="rg-nome"><b>${nome}</b>${sotto ? `<small>${sotto}</small>` : ''}</div>${dentro}<div class="vn-aiuto">${aiuto || ''}</div></div></div>`;
  const auto = (k, nome, sotto, core) => riga(k, nome, sotto, core, `${passo(k)}<div class="ck-auto" id="ck-auto-${k}" style="display:none"></div>
      <button type="button" class="rg-apri" aria-expanded="false" aria-label="${nome}: vedi l'elenco"><i aria-hidden="true">›</i></button>`, spiega[k]);
  const si = (k, nome, sotto) => `<label class="rg-si"><span class="rg-nome"><b>${nome}</b><small>${sotto}</small></span><input type="checkbox" role="switch" id="ck-${k}"></label>`;
  return `<div class="ck-in-pagina rg">
    <div class="rg-data"><label class="rg-quando"><h2 id="rg-giorno"></h2><input id="ck-data" type="date" value="${data}" max="${oggi}" aria-label="Giorno"></label><span id="rg-stato"></span></div>
    <div id="ck-modifica" class="rg-nota" style="display:none"></div>
    <div class="rt-cielo rg-cielo"><svg class="rg-scena" aria-hidden="true"></svg><div class="rg-conto" aria-live="polite"><p><b class="rt-num" id="rg-fatte">0</b> <em class="rt-num">su 7</em></p><span>abitudini Core di oggi</span></div></div>
    <div class="rg-due"><section><h3>Da scrivere tu</h3><div class="rg-pan" id="ck-crescita">
      ${riga('tracce', 'Tracce ascoltate', 'CEP o BSM', 1, passo('tracce'), spiega.tracce)}
      ${riga('pagine', 'Pagine lette', '10 al giorno', 1, `${passo('pagine')}<div class="rg-libro"><label><small>Libro</small><select id="ck-libro"><option value="">Scegli il libro</option>${MB21Dashboard.LIBRI.filter(l => l !== 'Libro no N21').map(l => `<option>${esc(l)}</option>`).join('')}<option value="__altro__">Libro non da sistema…</option></select></label>
        <label><small>Note del libro</small><input id="ck-note" maxlength="150" placeholder="aggiungi"></label><div class="conta" id="ck-conta"></div></div>`, spiega.pagine)}
      <div class="rg-riga" id="ck-campo-open">${rgStella}<div class="ck-corpo">${si('open', 'OPEN', 'oggi c\'ero')}<div class="vn-aiuto">${spiega.open}</div></div></div>
      <div class="rg-riga" id="ck-campo-squadra">${rgStella}<div class="ck-corpo">${si('counseling', 'Counseling', 'con lo sponsor o l\'upline')}${si('edificazione', 'Edificazione', 'ho parlato bene degli altri')}${si('no_crossline', 'No-crossline', 'con tutte e tre si accende Squadra')}<div class="vn-aiuto">${spiega.squadra}</div></div></div>
      ${riga('sponsor_personali', 'Iscritti personali', 'sponsorizzati da te oggi', 0, passo('sponsor_personali'), spiega.sponsor_personali)}
    </div></section>
    <section><h3>Arrivano da soli</h3><div class="rg-pan">
      ${auto('contatti', 'Contatti', '', 0)}
      ${auto('pm', 'Piani Marketing', '', 1)}
      ${riga('consumo', 'Consumo personale', '<span id="rg-consumo-sotto">questo mese</span>', 1, '<div class="ck-valore rt-num" id="ck-consumo">—</div>', spiega.consumo)}
      ${auto('vp_clienti', 'VP Clienti', 'dalle vendite del giorno', 1)}
      ${riga('sponsor_gruppo', 'Iscritti del gruppo', '<span id="rg-gruppo-sotto"></span>', 0, `${passo('sponsor_gruppo')}<div class="ck-auto" id="ck-auto-sponsor_gruppo" style="display:none"></div>`, spiega.sponsor_gruppo)}
      <div class="rg-riga">${rgVuota}<div class="ck-corpo"><div class="rg-nome"><b>Biglietti</b></div><div class="rg-big"><span>WES <b class="ck-badge" id="ck-wes">—</b></span><span>BBS <b class="ck-badge" id="ck-bbs">—</b></span></div></div></div>
    </div></section></div>
    <div class="rg-legenda">${rgStella}<span>Le righe con la stella sono le 7 abitudini del foglio Core: la stella si accende quando è fatta.</span><button type="button" id="rg-come" aria-expanded="false">Come si riempiono ›</button></div>
    <div class="errore" id="ck-errore"></div>
    <div class="mc-fondo"><button class="link" id="ck-no">Annulla</button><button class="primario" id="ck-si">Salva il giorno</button></div>
  </div>`;
}

// I tocchi che ci sono solo qui: − e +, gli elenchi che si aprono, le spiegazioni, il calendario. Il numero cambiato passa da «input», come se fosse scritto
function rgCollega(posto) {
  posto.querySelectorAll('[data-rg-passo]').forEach(b => { b.onclick = () => {
    const k = b.dataset.rgCampo, c = posto.querySelector('#ck-' + k), n = Number(String(c.value).trim().replace(',', '.')) || 0;
    c.value = String(Math.max(0, Math.round((n + Number(b.dataset.rgPasso) * (RG_PASSO[k] || 1)) * 100) / 100)).replace('.', ',');
    c.dispatchEvent(new Event('input', { bubbles: true }));
  }; });
  posto.querySelectorAll('.rg-apri').forEach(b => { b.onclick = () => b.setAttribute('aria-expanded', String(b.closest('.rg-riga').classList.toggle('aperta'))); });
  const come = posto.querySelector('#rg-come'), rg = posto.querySelector('.rg');
  come.onclick = () => { const su = rg.classList.toggle('spiega'); come.setAttribute('aria-expanded', String(su)); come.textContent = su ? 'Nascondi le spiegazioni' : 'Come si riempiono ›'; };
  const d = posto.querySelector('#ck-data');
  d.onclick = () => { try { d.showPicker(); } catch (e) { /* il telefono lo apre da solo */ } };   // sul computer il tocco sul giorno apre il calendario
}
// Il giorno scelto a parole; `stato`: null = si sta leggendo, true = già scritto, false = da scrivere
function rgGiorno(posto, data, stato) {
  const oggi = MB21Coda.oggiRoma(), h = posto.querySelector('#rg-giorno');
  if (!h) return;
  const A = MB21Agenda, g = data ? `${A.GIORNI_SETTIMANA[A.giornoSettimana(data) - 1].slice(0, 3).toLowerCase()} ${Number(data.slice(8))} ${MESI_LUNGHI[Number(data.slice(5, 7)) - 1].slice(0, 3).toLowerCase()}${data.slice(0, 4) === oggi.slice(0, 4) ? '' : ' ' + data.slice(0, 4)}` : '';
  h.textContent = `${!data ? 'Scegli il giorno' : data === oggi ? 'Oggi, ' + g : g[0].toUpperCase() + g.slice(1)} ▾`;
  posto.querySelector('#rg-stato').textContent = stato == null || !data ? '' : stato ? 'già scritto' : 'da scrivere';
  posto.querySelector('.rg-conto > span').textContent = data === oggi ? 'abitudini Core di oggi' : 'abitudini Core del giorno';
}

// Il cielo: 7 stelle unite come una costellazione, accese dove la riga è `fatta`. Sul computer stanno a destra del numero
function rgScena(fatte, W, H) {
  const largo = W > 600, z = x => x.toFixed(1), k = largo ? Math.min(1.75, (W - 330) / 390) : W / 390, ky = largo ? 1.12 : 1, ox = largo ? W - 390 * k : 0;
  const P = RG_STELLE.map(([, , x, y]) => [ox + x * k, y * ky]);
  let seme = 11, u = '';
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (largo ? 100 : 46); i++) u += `<circle cx="${z(caso() * W)}" cy="${z(caso() * H)}" r="${(.5 + caso() * 1.1).toFixed(2)}" fill="#fff" opacity="${(.15 + caso() * .4).toFixed(2)}"/>`;
  u += `<defs><radialGradient id="rg-alone"><stop stop-color="#FFC94A" stop-opacity=".55"/><stop offset="1" stop-color="#FFC94A" stop-opacity="0"/></radialGradient></defs>
    <polyline points="${[0, 1, 2, 3, 4, 5, 6, 3].map(i => P[i].map(z).join()).join(' ')}" fill="none" stroke="#6F80CC" stroke-width="2.5" stroke-dasharray="1 8" stroke-linecap="round"/>`;
  RG_STELLE.forEach(([chiave, nome, , , sotto], i) => {
    const su = fatte.has(chiave), [x, y] = P[i], r = (su ? 15 : 11) * (largo ? 1.25 : 1);
    let q = '';
    for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 - Math.PI / 2, e = j % 2 ? r * .32 : r; q += `${z(x + Math.cos(a) * e)},${z(y + Math.sin(a) * e)} `; }
    u += `${su ? `<circle cx="${z(x)}" cy="${z(y)}" r="${z(r * 1.9)}" fill="url(#rg-alone)"/>` : ''}<polygon points="${q}" fill="${su ? '#FFC94A' : '#16204B'}" stroke="${su ? '#FFC94A' : '#A9B6EC'}" stroke-width="1.8" stroke-linejoin="round"/>
      <text x="${z(x)}" y="${z(sotto ? y + (largo ? 38 : 31) : y - (largo ? 27 : 21))}" text-anchor="middle" fill="${su ? '#fff' : '#C6CFF3'}" font-size="${largo ? 15 : 13}" font-weight="${su ? 700 : 500}">${nome}</text>`;
  });
  return u;
}
// Dopo ogni cambio (lo chiama apriCheck): stelle, conto e le due righe piccole. `core` = i dati del mese già letti da apriCheck
function rgAggiorna(posto, core) {
  const s = posto && posto.querySelector('.rg-scena');
  if (!s) return;
  const fatte = new Set(RG_STELLE.map(x => x[0]).filter(k => posto.querySelector('#ck-campo-' + k).classList.contains('fatta')));
  posto.querySelector('#rg-fatte').textContent = String(fatte.size);
  const W = s.clientWidth || 390, H = s.clientHeight || 226;
  s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.innerHTML = rgScena(fatte, W, H);
  if (!core) return;
  if (core.vp == null) posto.querySelector('#ck-consumo').textContent = '—';
  posto.querySelector('#rg-consumo-sotto').textContent = core.vp == null ? 'arriva con il file Amway del mese' : 'nel mese';
  posto.querySelector('#rg-gruppo-sotto').textContent = core.gruppoOggi == null ? 'a mano, finché non arriva il file Amway' : `${core.gruppoMese} nel mese`;
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => rgAggiorna(document.getElementById('ck-pagina')));
