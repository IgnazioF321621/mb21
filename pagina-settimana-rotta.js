// MB21 · «La rotta 2027» in Oggi (Ignazio 28/12/2026: «ok procedi» sul disegno): il traguardo sopra la cometa, «La tua settimana» al posto di «Ultimi 7
// giorni» e «Da seguire» (nuovi iscritti e rinnovi). La vede chi ha i suoi obiettivi della settimana (tabella obiettivi_settimana: all'inizio solo l'Admin);
// per gli altri Oggi resta com'era. Una lettura sola, rotta_settimana() (migrazione 20261228203626): niente si scrive a mano, tranne i quattro obiettivi.
// Parole e ordine sono in dashboard.js (traguardo, righeSettimana, daSeguire), lo stile in index.html. Si carica dopo pagina-rotta.js: solo definizioni.
const ST7 = { di: null, giorno: null, dati: null, letta: false, primo: null };
// Chi ha gli obiettivi si ricorda qui (solo il codice), così senza rete la pagina dice che la settimana ora non si legge e non torna a quella di prima
const CHIAVE_SETTIMANA = 'mb21_settimana';
async function caricaSettimana(oggi) {
  if (vediTutti()) return;
  const di = visto().id;
  let r = { error: true };
  try { r = await dbq('Oggi: la settimana', supa.rpc('rotta_settimana', { p_utente: di, p_giorno: oggi })); } catch (e) { /* senza rete */ }
  if (visto().id !== di) return;   // intanto si è scelto un altro partner
  const letta = !r.error && !!r.data, dati = letta && r.data.obiettivi ? r.data : null;
  Object.assign(ST7, { di, giorno: oggi, letta, dati });
  if (typeof caricaTecnica === 'function') await caricaTecnica(di, letta, !!dati);   // la tecnica della settimana (pagina-tecnica.js): si legge solo per chi ha gli obiettivi
  if (!letta || guardoAltri()) return;
  try { if (dati) localStorage.setItem(CHIAVE_SETTIMANA, di); else if (localStorage.getItem(CHIAVE_SETTIMANA) === di) localStorage.removeItem(CHIAVE_SETTIMANA); } catch (e) { /* vale finché l'app è aperta */ }
}
function stStato() {
  const v = visto(), mio = ST7.di === v.id && ST7.giorno === ST.oggi;
  if (mio && ST7.letta && !ST.offline) return ST7.dati ? 'si' : 'no';
  if (guardoAltri()) return 'no';
  try { const chi = localStorage.getItem(CHIAVE_SETTIMANA); return chi && (!v.id || chi === v.id) ? 'manca' : 'no'; } catch (e) { return 'no'; }   // aperta senza rete non si sa chi è
}

// ── Il traguardo ──
function stTraguardoHtml() {
  ST7.primo = null;   // ogni disegno comincia da qui
  const o = (DS.obiettivi || []).find(x => x.mese === ST.oggi.slice(0, 8) + '01') || {}, si = stStato() === 'si' && DS.obiettivi;
  const t = si ? MB21Dashboard.traguardo({ vpg: o.vpg, amway: o.vpg_amway, file: ST7.dati.file && ST7.dati.file.il, gradino: MB21Check.gradinoDaVpg(o.vpg), oggi: ST.oggi })
    : { titolo: 'Il traguardo', testo: ST.offline ? 'torna con la rete' : 'ora non si legge', sotto: '' };
  const dentro = `<b>${esc(t.titolo)}</b> · ${esc(t.testo)}${t.sotto ? `<small>${esc(t.sotto)}</small>` : ''}`;
  return si && !guardoAltri() ? `<button class="rt-verso" data-rt="obiettivi">${dentro}</button>` : `<div class="rt-verso">${dentro}</div>`;
}

// ── La tua settimana ──
function stSettimanaHtml() {
  if (stStato() !== 'si') return `<section class="rt-settimana"><h3>La tua settimana</h3><button class="rt-pan" data-o5="agenda">${ST.offline ? 'Torna con la rete' : 'Ora non si legge: torna da sola quando riapri Oggi'}</button></section>`;
  const segni = r => (r.t <= 20 ? Array.from({ length: r.t }, (_, i) => `<u${i < r.v ? ' class="si"' : ''}></u>`).join('')
    : `${r.v ? `<u class="si" style="flex:${Math.min(r.v, r.t)}"></u>` : ''}${r.v < r.t ? `<u style="flex:${r.t - r.v}"></u>` : ''}`);
  return `<section class="rt-sett"><div class="rt-capo"><h3>La tua settimana</h3>${guardoAltri() ? '' : '<button data-st="obiettivi">Cambia obiettivi ›</button>'}</div><div class="rt-pan">${MB21Dashboard.righeSettimana(ST7.dati).map(r =>
    `<button class="rt-voce" data-o5="${r.go}"><b>${r.nome}</b><strong>${rtNumero(r.v)} <i>su ${rtNumero(r.t)}</i></strong><small>${r.sotto}</small><small class="rt-resta">${r.resta}</small><em aria-hidden="true">${segni(r)}</em></button>`).join('')}</div></section>`;
}
// I quattro obiettivi, che si cambiano da qui
const OBIETTIVI_SETT = [['contatti', 'Contatti provati', 200], ['piani', 'Piani fatti', 50], ['colloqui', 'Colloqui con i partner', 50], ['clienti', 'Clienti sentiti', 100]];
function stFoglioObiettivi() {
  if (stStato() !== 'si' || guardoAltri()) return;
  const velo = document.createElement('div'), di = ST7.di, adesso = ST7.dati.obiettivi;
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio"><h3>Obiettivi della settimana</h3>${OBIETTIVI_SETT.map(([k, nome]) => `<label>${nome}<input data-ob="${k}" inputmode="numeric" autocomplete="off" value="${adesso[k]}"></label>`).join('')}
    <div class="errore" id="st-err"></div><button class="primario" id="st-si">Salva</button><button class="link" id="st-no">Annulla</button></div>`;
  document.body.appendChild(velo);
  velo.onclick = e => { if (e.target === velo) velo.remove(); };
  velo.querySelector('#st-no').onclick = () => velo.remove();
  velo.querySelector('#st-si').onclick = async e => {
    const tasto = e.currentTarget, nuovi = {};
    for (const [k, nome, max] of OBIETTIVI_SETT) {
      const testo = velo.querySelector(`[data-ob="${k}"]`).value.trim(), v = /^\d+$/.test(testo) ? Number(testo) : 0;
      if (v < 1 || v > max) { velo.querySelector('#st-err').textContent = `${nome}: serve un numero da 1 a ${max}.`; return; }
      nuovi[k] = v;
    }
    tasto.disabled = true;
    const { error } = await dbqAvvisa('obiettivi della settimana', supa.from('obiettivi_settimana').upsert({ user_id: di, ...nuovi, aggiornato_il: new Date().toISOString() }, { onConflict: 'user_id' }));
    if (error) { tasto.disabled = false; return; }
    velo.remove();
    if (ST7.di === di && ST7.dati) ST7.dati.obiettivi = nuovi;
    if (ST.tab === 'oggi' && LV.vista === 'home') disegnaOggi();
  };
}

// ── Da seguire ──
const stVoci = () => (stStato() === 'si' ? MB21Dashboard.daSeguire(ST7.dati, ST.oggi) : []);
const stNome = x => MB21Mappa.nomeLeggibile(x.nome);
// Una telefonata fissata per oggi a un'ora precisa viene prima di «Da seguire» e dei contatti normali: finito ciò che è da chiudere, si propone quella
const stAllOra = r => r.motivo === 'scelta' && !!r.dato && !r.dato.senza_ora && !r.dato.ritardo;
function stElenco(e, via) {
  const aperte = (e.gruppi || []).flatMap(g => g.righe).filter(r => !via.includes(MB21Dashboard.chiaveRiga(r))), ore = aperte.filter(stAllOra);
  return ore.length && !aperte.some(r => r.gruppo === 'chiudere') ? { ...e, gruppi: [{ chiave: 'contattare', righe: ore }] } : e;
}
// La persona per «La cosa che conta adesso»: solo quando non resta niente da chiudere (richiami, conferme, riordini, seguiti), prima dei contatti normali.
// Se è anche tra i contatti di oggi si apre quella riga, con i suoi esiti. `via` = le proposte messe da parte (saltateAdesso)
function stProposta(e, via) {
  ST7.primo = null;
  const chiave = MB21Dashboard.chiaveRiga, righe = (e.gruppi || []).flatMap(g => g.righe);
  if ((ST.stato || {}).contatti_al_giorno === 0 || righe.some(r => (r.gruppo === 'chiudere' || stAllOra(r)) && !via.includes(chiave(r)))) return null;
  const riga = x => righe.find(r => r.contatto_id === x.contatto_id), sua = x => (riga(x) ? chiave(riga(x)) : `seg|${x.contatto_id}`);
  const x = stVoci().find(v => v.proponi && !via.includes(`seg|${v.contatto_id}`) && !via.includes(sua(v)));
  if (!x) return null;
  ST7.primo = x.contatto_id;
  const tel = guardoAltri() ? null : numeroDaChiamare(x.telefono);
  return { chiave: sua(x), prepara: guardoAltri() ? null : x.contatto_id, titolo: `Sentire ${stNome(x)}`, perche: x.perche, si: tel ? { testo: 'Chiama', tel } : { testo: 'Apri la scheda', go: 'persona' } };
}
// Al massimo tre, senza chi è già in primo piano; nessuno = niente riquadro
function stSeguireHtml() {
  const tutte = stVoci(), voci = tutte.filter(x => !x.contatto_id || x.contatto_id !== ST7.primo);
  if (!voci.length) return '';
  return `<section class="rt-seg"><div class="rt-capo"><h3>Da seguire</h3>${voci.length > 3 ? '<button data-st="tutti">Vedi tutti ›</button>' : ''}</div><div class="rt-pan">${voci.slice(0, 3).map(x =>
    `<button class="rt-riga" data-st-chi="${esc(x.partner_id)}"><span><b>${esc(stNome(x))}</b><small>${esc(x.perche)}</small></span><em>›</em></button>`).join('')}</div></section>`;
}
// Toccato un altro obiettivo del mese, la persona in primo piano può cambiare: l'elenco sotto la segue
function stRifaiSeguire() {
  const qui = app.querySelector('.rt-seg'), html = stSeguireHtml();
  if (qui) qui.outerHTML = html;
  else if (html) app.querySelector('.rt-sett').insertAdjacentHTML('afterend', html);
}
function stApri(pid) {
  const x = stVoci().find(v => v.partner_id === pid);
  if (!x) return;
  if (x.contatto_id) return apriContattoDa(x.contatto_id, 'oggi');
  mostraToast('Non è nella Lista Nomi: qui c\'è la Mappa');
  return o5Vai('mappa');
}
async function stTutti() {
  const v = await sceltaDa('Da seguire', stVoci().map(x => ({ pid: x.partner_id, etichetta: stNome(x), nota: x.perche })));
  if (v) stApri(v.pid);
}
function stCollega(su) {
  su('[data-st]', b => (b.dataset.st === 'tutti' ? stTutti() : stFoglioObiettivi()));
  su('[data-st-chi]', b => stApri(b.dataset.stChi));
}
// Si torna a Oggi da una sua pagina («Contatti del giorno», una persona…) dopo aver scritto qualcosa: si rilegge, così i conti seguono l'esito
async function stTorna(prove = 5) {
  if (stStato() !== 'si' || SCRITTURE.ultima < ST.dashLetta) return;
  if (await caricaOggi(true) === false) setTimeout(() => stRiprova(prove - 1), 1500);
}
// `false` = un dito sullo schermo, prima o dopo la lettura, oppure niente rete: appena si può si rilegge (poche volte), o si disegna quello che è già letto
function stRiprova(prove) {
  if (ST.tab !== 'oggi' || LV.vista !== 'home') return;
  if (allineaAspetta()) { setTimeout(() => stRiprova(prove), 1500); return; }
  if (SCRITTURE.ultima < ST.dashLetta) disegnaOggi();
  else if (prove > 0) stTorna(prove);
}
// Pagina lasciata aperta oltre la mezzanotte: si rilegge da sola, così il lunedì la settimana riparte (mai sotto le dita: ci pensa caricaOggi)
function stGiornoNuovo() {
  if (document.visibilityState !== 'visible' || !ST.utente || ST.tab !== 'oggi' || LV.vista !== 'home' || stStato() !== 'si' || ST.oggi === MB21Coda.oggiRoma() || document.querySelector('.velo')) return;
  caricaOggi(true);
}
if (typeof document !== 'undefined' && document.addEventListener && typeof setInterval === 'function') { document.addEventListener('visibilitychange', stGiornoNuovo); setInterval(stGiornoNuovo, 30000); }
