// MB21 · la tecnica della settimana in Oggi (Ignazio 28/12/2026: «ok» sul disegno): una riga sotto la card in alto, al tocco il foglio con la frase,
// il capitolo, la traccia e le settimane del programma; la domenica (e il lunedì, se manca la risposta) la domanda «Com'è andata la tecnica?», due tocchi.
// I testi stanno nel database (tabella tecnica_settimana), mai qui. Vale per chi ha una riga lì; per gli altri Oggi resta com'era e non si legge niente in
// più. Quale settimana è, lo dice MB21Dashboard.tecnica. Capitoli e tracce sono righe di n21_plat: si aprono con mtApri e non contano nel Check.
// Si carica dopo pagina-settimana-rotta.js: solo definizioni.
const TC = { di: null, righe: null };
// Le settimane lette restano sul dispositivo: senza rete la riga è quella giusta anche il lunedì. Si tolgono uscendo dall'app (togliCopiaOffline)
const CHIAVE_TECNICA = 'mb21_tecnica';
const TC_CHIAMATE = { '0': '0', '1-4': '1-4', '5+': '5 o più' }, TC_ESITI = { tengo: 'La tengo', cambio: 'La cambio' };
function tcCopia() {
  try { const c = JSON.parse(localStorage.getItem(CHIAVE_TECNICA)); return c && Array.isArray(c.righe) ? c : null; } catch (e) { return null; }
}
function tcSalvaCopia() {
  if (guardoAltri() || (visto().id && TC.di !== visto().id)) return;   // sul dispositivo resta solo la propria
  try { if (TC.righe.length) localStorage.setItem(CHIAVE_TECNICA, JSON.stringify({ di: TC.di, righe: TC.righe })); else localStorage.removeItem(CHIAVE_TECNICA); } catch (e) { /* vale finché l'app è aperta */ }
}
// `letta` = la settimana è arrivata; `mia` = c'è (solo allora si legge la tecnica). Se la rete non va resta l'ultima letta
async function caricaTecnica(di, letta, mia) {
  if (vediTutti() || !letta) return;
  const metti = righe => { Object.assign(TC, { di, righe }); tcSalvaCopia(); };
  if (!mia) return metti([]);
  const prima = tcRighe();
  try {
    const { data, error } = await dbq('Oggi: la tecnica della settimana', supa.from('tecnica_settimana').select('programma, lunedi, tema, tecnica, frase, nota, capitolo, traccia, chiamate, esito').eq('user_id', di).order('lunedi', { ascending: false }).limit(30));
    if (error || !Array.isArray(data) || visto().id !== di) return;
    // di chi sono capitoli e tracce: una lettura solo quando il programma è nuovo (se manca qualcosa si riprova la volta dopo)
    const noti = Object.fromEntries(prima.flatMap(r => [r.libro, r.audio]).filter(Boolean).map(x => [x.id, x]));
    const mancano = [...new Set(data.flatMap(r => [r.capitolo, r.traccia]).filter(id => id && !noti[id]))];
    if (mancano.length) {
      const m = await dbq('Oggi: capitoli e tracce della tecnica', supa.from('n21_plat').select('id, tipo, oratore, titolo, capitolo, bsm, temi').in('id', mancano));
      if (visto().id !== di) return;
      for (const x of (!m.error && m.data) || []) noti[x.id] = x;
    }
    metti(data.map(r => ({ ...r, libro: noti[r.capitolo] || null, audio: noti[r.traccia] || null })));
  } catch (e) { /* senza rete */ }
}
// Le settimane, con la risposta data oggi su un altro dispositivo (segni, pagina-allinea.js)
function tcRighe() {
  if (vediTutti()) return [];
  const io = visto().id, copia = TC.righe && TC.di === io ? TC : tcCopia();   // aperta senza rete non si sa chi è (`io` vuoto): vale la copia
  if (!copia || (io && copia.di !== io)) return [];
  const segni = segniDi('tecnica|', MB21Coda.oggiRoma());
  return copia.righe.map(r => { const [chiamate, esito] = String(segni[r.lunedi] || '').split('|'); return TC_ESITI[esito] ? { ...r, chiamate, esito } : r; });
}
const tcOggi = () => MB21Dashboard.tecnica(tcRighe(), ST.oggi);

// ── In Oggi ──
function tcRigaHtml() {
  const t = tcOggi(), chiede = "Com'è andata la tecnica?";
  if (!t || (!t.ora && !t.scorsa)) return '';
  const riga = (quale, sopra, testo) => `<button class="tc-riga" data-tc="${quale}"><span>${sopra ? `<small>${sopra}</small>` : ''}<b>${esc(testo)}</b></span><em>›</em></button>`;
  if (!t.ora) return riga('scorsa', '', chiede);   // il lunedì dopo l'ultima settimana
  if (t.domenica && !t.ora.esito) return riga('ora', '', chiede);
  return riga('ora', 'Questa settimana', t.ora.tecnica) + (t.scorsa ? '<button class="tc-scorsa" data-tc="scorsa">Com\'è andata la scorsa settimana? ›</button>' : '');
}
// Finito il programma il foglio si riapre da «Per approfondire»
function tcVoceHtml() {
  const t = tcOggi();
  if (!t || !t.finito) return '';
  const s = t.settimane, giorni = MB21Dashboard.giorniSettimana;
  return `<button class="rt-riga" data-tc="finito">${ic('libro')}<span><b>Le tecniche del programma</b><small>${s.length === 1 ? giorni(s[0].lunedi) : `${s.length} settimane, fino al ${giorni(s.at(-1).lunedi).split(' - ')[1]}`}</small></span><em>›</em></button>`;
}
function tcCollega(su) { su('[data-tc]', b => tcFoglio(b.dataset.tc)); }

// ── Il foglio ──
function tcFoglio(quale) {
  const t = tcOggi();
  if (!t) return;
  const parte = quale === 'scorsa' ? t.scorsa : t.ora || t.settimane[0];
  if (!parte) return disegnaOggi();   // intanto si è risposto altrove
  const di = visto().id, oggi = ST.oggi, chiedi = quale === 'scorsa' || t.domenica ? parte.lunedi : null, scelta = { chiamate: parte.chiamate, esito: parte.esito };
  const settimane = tcRighe().filter(r => r.programma === parte.programma).sort((a, b) => (a.lunedi < b.lunedi ? -1 : 1));
  let vista = parte.lunedi, salvo = false;
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = '<div class="foglio trn-foglio tc" style="--col:var(--z-materiale)"></div>';
  document.body.appendChild(velo);
  velo.onclick = e => { if (e.target === velo) velo.remove(); };
  const tasti = (dato, voci) => `<div role="group">${Object.entries(voci).map(([k, nome]) => `<button data-tc-${dato}="${k}" aria-pressed="${scelta[dato] === k}">${nome}</button>`).join('')}</div>`;
  const apre = (dato, icona, x, nome, sotto) => (x ? `<button class="tc-apri" data-tc-apre="${dato}">${ic(icona)}<span><b>${esc(nome)}</b><small>${esc(sotto)}</small></span><em>›</em></button>` : '');
  const disegna = () => {
    const i = settimane.findIndex(r => r.lunedi === vista), r = settimane[i], domanda = r.lunedi === chiedi, su = sel => velo.querySelectorAll(sel);
    velo.querySelector('.foglio').innerHTML = `${trnTesta('traguardo', `Settimana ${i + 1} di ${settimane.length} · ${r.tema}`, domanda ? "Com'è andata la tecnica?" : r.tecnica)}<div class="trn-foglio-corpo">
      ${domanda ? `<div class="tc-dom"><p>In quante chiamate l'hai usata?</p>${tasti('chiamate', TC_CHIAMATE)}<p>E adesso?</p>${tasti('esito', TC_ESITI)}</div><h4>${esc(r.tecnica)}</h4>` : ''}
      <blockquote>${esc(r.frase)}</blockquote>${r.nota ? `<p class="tc-nota">${esc(r.nota)}</p>` : ''}
      <div class="tc-apre">${apre('libro', 'libro', r.libro, r.libro && (r.libro.capitolo || r.libro.titolo), r.libro && r.libro.oratore)}${apre('audio', 'audio', r.audio, r.audio && r.audio.titolo, r.audio && mtSottoTraccia(r.audio))}</div>
      ${settimane.length > 1 ? `<h4>Le settimane</h4><div class="tc-sett">${settimane.map(x => `<button data-tc-sett="${x.lunedi}" class="${t.ora && x.lunedi === t.ora.lunedi ? 'ora' : ''}" aria-pressed="${x.lunedi === vista}"><span>${MB21Dashboard.giorniSettimana(x.lunedi)}</span><span>${esc(x.tema)}${
        x.esito ? `<small>${x.chiamate === '0' ? 'Nessuna chiamata' : `${TC_CHIAMATE[x.chiamate]} chiamate`} · ${TC_ESITI[x.esito]}</small>` : ''}</span></button>`).join('')}</div>` : ''}</div>`;
    velo.querySelector('.trn-x').onclick = () => velo.remove();
    su('[data-tc-apre]').forEach(b => { b.onclick = () => mtApri(r[b.dataset.tcApre], ''); });
    su('[data-tc-sett]').forEach(b => { b.onclick = () => { vista = b.dataset.tcSett; disegna(); velo.querySelector('.foglio').scrollTop = 0; }; });
    for (const [dato, campo] of [['chiamate', 'tcChiamate'], ['esito', 'tcEsito']]) su(`[data-tc-${dato}]`).forEach(b => { b.onclick = () => {
      if (salvo || mentreGuardo()) return;
      scelta[dato] = b.dataset[campo];
      disegna();
      if (scelta.chiamate && scelta.esito) salva();
    }; });
  };
  // Il secondo tocco salva da solo; se non riesce il foglio resta aperto con le scelte fatte, e un altro tocco riprova
  const salva = async () => {
    salvo = true;
    let r = null;
    try { r = await dbq('la tecnica: com\'è andata', supa.from('tecnica_settimana').update({ ...scelta, risposto_il: new Date().toISOString() }).eq('user_id', di).eq('lunedi', chiedi).select('lunedi')); } catch (e) { /* senza rete */ }
    salvo = false;
    if (!r || r.error || !(r.data || []).length) return mostraToast('Non salvato: controlla la connessione e tocca di nuovo.');
    if (TC.di === di && TC.righe) { TC.righe = TC.righe.map(x => (x.lunedi === chiedi ? { ...x, ...scelta } : x)); tcSalvaCopia(); }
    mettiSegni([`tecnica|${chiedi}`], `${scelta.chiamate}|${scelta.esito}`, oggi);   // così sparisce anche dall'altro dispositivo
    velo.remove();
    mostraToast('Risposta salvata');
    if (ST.tab === 'oggi' && LV.vista === 'home') disegnaOggi();
  };
  disegna();
}
