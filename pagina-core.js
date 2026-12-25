// MB21 · pagina «Modulo Core» (cantiere 41, 22/09/2026): il foglio del mese = «Le 7 abitudini della persona Core» di N21,
// ricreato con lo stesso modello e già compilato da MB21 (azioni, vendite, Check, tracce, biglietti, obiettivi); quello che
// l'app non sa lo compila l'incaricato qui dentro (core_mese.dati) e si salva da solo. Si apre dal ☰ dell'Agenda → «Mese».
// La regola è in core.js (MB21Core.modulo). Solo definizioni.

const CM = { mese: null, dati: {}, riga: null, salvo: null, da: 'agenda' };   // da: dove torna la freccia (agenda = MB Plan · check)

async function apriCoreMese(mese, da) {
  if (da) CM.da = da;   // aperto dal Check (27/09): la freccia torna al Check; le frecce dei mesi lo lasciano com'è
  CM.mese = mese || CM.mese || MB21Coda.oggiRoma().slice(0, 7);
  caricaJsPdf().catch(() => {});   // pronta prima del tocco su «Condividi PDF» (il menu di condivisione vuole il tocco «fresco»)
  const titolo = () => `${MB21Rubrica.MESI[Number(CM.mese.slice(5, 7)) - 1]} ${CM.mese.slice(0, 4)}`;
  const rotta = typeof checkRotta === 'function' && checkRotta(), veste = html => (rotta ? vesteCheck(html, 'rk-core') : html);   // la veste de «La rotta» (Ignazio 25/12/2026, pagina-check-rotta.js)
  const torna = CM.da === 'check' ? 'Check' : CM.da === 'oggi' ? 'Oggi' : 'Agenda';
  const testa = () => rotta ? `${ckTesta({ id: 'cm-indietro', torna, titolo: 'Modulo Core', sotto: aNome().replace(/^ · /, ''), chi: false })}
    <div class="rk-quale"><button class="freccia" id="cm-prima" aria-label="Mese prima">‹</button><b>${esc(titolo())}</b><button class="freccia" id="cm-dopo" aria-label="Mese dopo">›</button></div>` : `${rigaSuHtml(`<button class="indietro" id="cm-indietro">‹ ${torna}</button>`)}
    <div class="cm-testa"><button class="freccia" id="cm-prima" aria-label="Mese prima">‹</button><h1>${ic('crescita')} Modulo Core</h1><button class="freccia" id="cm-dopo" aria-label="Mese dopo">›</button></div>
    <div class="cm-mese">${esc(titolo())}${aNome() ? esc(aNome()) : ''}</div>`;
  app.innerHTML = veste(`${testa()}<div class="vuoto">Compilo il modulo…</div>`);
  const collegaTesta = () => {
    const fb = rotta && document.getElementById('o5-feedback'); if (fb) fb.onclick = () => foglioSegnala();
    document.getElementById('cm-indietro').onclick = () => { ST.tab = CM.da === 'check' ? 'check' : CM.da === 'oggi' ? 'oggi' : 'agenda'; CM.da = 'agenda'; mostraTab(); };
    document.getElementById('cm-prima').onclick = () => apriCoreMese(MB21Agenda.spostaGiorno(CM.mese + '-01', -1).slice(0, 7));
    document.getElementById('cm-dopo').onclick = () => apriCoreMese(MB21Agenda.spostaGiorno(CM.mese + '-01', 32).slice(0, 7));
  };
  collegaTesta();
  const C = MB21Core;
  let d;
  try { d = await datiCoreDelMese(visto(), CM.mese); }
  catch (e) { app.innerHTML = veste(`${testa()}<div class="avviso">Non riesco a compilare il modulo: riprova.</div>`) + versione(); collegaTesta(); return; }
  CM.riga = d.riga;
  CM.dati = d.dati;
  const disegna = () => {
    const m = C.modulo({ ...d, mese: CM.mese, dati: CM.dati, oggi: MB21Coda.oggiRoma() });
    app.innerHTML = veste(testa() + (rotta ? ckCielo(ckAbitudini(m.abitudini), `abitudini nel mese${m.fatte === 7 ? ' · persona Core ✓' : ''}`, true) : '') + `<button class="primario cm-pdf" id="cm-pdf">${ic('condividi')} Condividi PDF</button>` + moduloCoreHtml(m, rotta)) + versione();
    collegaTesta();
    collegaModuloCore(m, disegna);
  };
  disegna();
  window.scrollTo(0, 0);
}

// Il modulo disegnato come il foglio N21: 7 riquadri numerati con il titolo blu, le tabelle e le caselle; quelle a mano si scrivono qui.
function moduloCoreHtml(m, rotta) {
  const C = MB21Core;
  const si = v => v ? ic('fatto', 14) : '';
  const sn = (k, v) => `<span class="cm-sino" data-sino="${k}"><button class="${v === true ? 'si' : ''}">SI</button><button class="${v === false ? 'si' : ''}">NO</button></span>`;
  const vuote = (n, righe) => Array.from({ length: Math.max(0, n - righe) }, () => '');
  const num = v => v == null || v === '' ? '' : String(Number(v)).replace('.', ',');
  const vuotoPer = (n, k) => `<div class="cm-vuoto">Nessun ${k} in questo mese: qui arrivano da soli ${n}.</div>`;
  const prossimo = p => p ? `<small class="cm-prossimo">prossimo: ${esc(p.testo)}</small>` : '';   // il prossimo BBS/WES dopo oggi (23/09)
  const sez = (n, titolo, dentro, stato) => `<section class="cm-sez${stato ? ' fatta' : ''}"><div class="cm-sez-testa"><b>${n}</b><span>${esc(titolo)}</span>${stato ? ic('fatto') : ''}</div>${dentro}</section>`;

  const s1 = sez(1, 'Presentare almeno 8 Piani Marketing al mese', `
    <div class="cm-conto"><b>${m.s1.quanti}</b>/${m.s1.obiettivo} PM presentati · iscritti <b>${m.s1.iscritti}</b> · clienti <b>${m.s1.clienti}</b> · no <b>${m.s1.no}</b></div>
    ${m.s1.righe.length ? `<table class="cm-tab"><thead><tr><th>Data</th><th>1a1</th><th>Nome candidato</th><th>Casa</th><th>N.</th><th class="ris">Iscr.</th><th class="ris">Cli.</th><th class="ris">NO</th></tr></thead><tbody>
      ${m.s1.righe.map((r, i) => `<tr><td>${esc(r.data)}</td><td class="c">${si(r.uno_a_uno)}</td><td class="nome">${esc(r.nome)}</td><td class="c">${si(r.casa)}</td>
        <td class="c"><input class="cm-num" data-pm="${esc(r.id)}" inputmode="numeric" value="${r.candidati}" aria-label="Numero candidati"></td>
        <td class="c ris">${si(r.iscritti)}</td><td class="c ris">${si(r.clienti)}</td><td class="c ris">${si(r.no)}</td></tr>`).join('')}
      ${vuote(Math.min(C.RIGHE.pm, Math.max(m.s1.obiettivo, m.s1.righe.length + 1)), m.s1.righe.length).map(() => `<tr class="vuota"><td>__/__</td><td></td><td></td><td></td><td></td><td class="ris"></td><td class="ris"></td><td class="ris"></td></tr>`).join('')}
    </tbody></table>` : vuotoPer('dai Piani Marketing avvenuti in Agenda', 'Piano Marketing')}`, m.s1.raggiunto);

  const s2 = sez(2, 'Consumare i prodotti Amway', `
    <div class="cm-riga"><span>Totale VP prodotti dal consumo personale</span>${m.s2.auto ? `<b class="cm-auto">${num(m.s2.vp)}</b>` : `<input class="cm-num larga" id="cm-vp-consumo" inputmode="decimal" value="${num(m.s2.vp)}" placeholder="VP">`}</div>
    <div class="vn-aiuto">${m.s2.auto ? `VP personali Amway ${num(m.s2.vpAmway)} − VP venduti ai clienti ${num(m.s2.vpClienti)}: quello che resta è consumo.` : 'Senza dati Amway del mese si scrive a mano: VP personali meno VP venduti ai clienti.'}</div>`, m.s2.vp != null && m.s2.vp > 0);

  const s3 = sez(3, 'Sviluppa 100 VP (10 clienti)', `
    <div class="cm-conto"><b>${m.s3.quanti}</b>/${m.s3.obiettivo} clienti · <b>${num(m.s3.vp)}</b> VP${m.s3.daMappa ? ` · <b>${num(m.s3.vpConta)}</b> VP personali` : ''}</div>
    ${m.s3.righe.length ? `<table class="cm-tab"><thead><tr><th></th><th>Nome cliente</th><th class="r">Valore Punti</th></tr></thead><tbody>
      ${m.s3.righe.map((r, i) => `<tr><td>${i + 1}</td><td class="nome">${esc(r.nome)}</td><td class="r">${num(r.vp)}</td></tr>`).join('')}
      ${vuote(Math.max(m.s3.obiettivo, m.s3.righe.length), m.s3.righe.length).map((_, i) => `<tr class="vuota"><td>${m.s3.righe.length + i + 1}</td><td></td><td></td></tr>`).join('')}
    </tbody><tfoot><tr><td></td><td>Totale VP prodotti dalla vendita</td><td class="r"><b>${num(m.s3.vp)}</b></td></tr></tfoot></table>` : vuotoPer('dalle vendite registrate nella scheda del cliente', 'cliente')}`, m.s3.raggiunto);

  // 4 · i giorni in verticale come il modulo N21 e il PDF: 1-15 a sinistra, 16-31 a destra (Ignazio 24/09)
  const s4 = sez(4, 'Ascoltare 1 traccia al giorno [CEP - catalogo BSM]', `
    <div class="cm-conto">${m.s4.aTotale ? `<b>${m.s4.totale}</b>/${m.s4.obiettivo} tracce${m.s4.finora ? ' finora' : ' in tutto'}` : `<b>${m.s4.quanti}</b>/${m.giorni} giorni`}</div>
    <div class="cm-giorni">${[m.s4.giorni.slice(0, 15), m.s4.giorni.slice(15)].map(col => `<div>${col.map(g => `<div class="cm-g${g.fatto ? ' fatto' : ''}"><b>${g.giorno}</b><span>${esc(g.titolo)}</span></div>`).join('')}</div>`).join('')}</div>
    <div class="vn-aiuto">Le tracce scritte in «Il mio giorno» più quelle del percorso segnate «ascoltata»: con almeno una, il giorno è fatto.${m.s4.aTotale ? ' Solo a settembre 2026, mese del passaggio all\'app nuova, conta il totale: almeno una traccia per ogni giorno passato del mese.' : ''}</div>`, m.s4.fatta);

  const s5 = sez(5, 'Leggere 10 pagine al giorno [RB]', `
    <div class="cm-riga"><span>Libro in corso di lettura</span>${m.s5.auto ? `<b class="cm-auto">${esc(m.s5.libro)}</b>` : `<input class="cm-testo" id="cm-libro" value="${esc(m.s5.libro)}" placeholder="Titolo" maxlength="120">`}</div>
    <div class="cm-conto">${m.s5.aTotale ? `<b>${m.s5.pagine}</b>/${m.s5.obiettivo} pagine${m.s5.finora ? ' finora' : ' in tutto'}` : `<b>${m.s5.quanti}</b>/${m.giorni} giorni · <b>${m.s5.pagine}</b> pagine`}</div>
    <div class="cm-cerchi">${m.s5.giorni.map(g => `<i class="${g.fatto ? 'pieno' : g.qualcosa ? 'mezzo' : ''}" title="${g.pagine} pagine">${g.giorno}</i>`).join('')}</div>
    <div class="campo"><label>Punti sui quali mi concentrerò</label><textarea id="cm-punti" rows="2" maxlength="300">${esc(m.s5.punti)}</textarea></div>${m.s5.aTotale ? '<div class="vn-aiuto">Solo a settembre 2026, mese del passaggio all\'app nuova, conta il totale: almeno 10 pagine per ogni giorno passato del mese.</div>' : ''}`, m.s5.fatta);

  const s6 = sez(6, 'Frequentare tutti gli incontri di Network 21', `
    <div class="cm-riga"><span>Partecipazione OPEN settimanale</span><span class="cm-sett">${m.s6.settimane.map((w, i) => w.open
      ? `<b class="si" title="${w.da} – ${w.a}">${i + 1} ${ic('fatto', 12)}</b>`
      : `<button class="${w.senza ? 'senza' : ''}" data-senza-open="${w.da}" title="${w.da} – ${w.a}" aria-label="Settimana ${i + 1}: ${w.senza ? 'l\'OPEN non c\'era, tocca per annullare' : 'tocca se l\'OPEN non c\'era'}">${i + 1}${w.senza ? ' —' : ''}</button>`).join('')}</span></div>
    <div class="cm-riga"><span>Acquisto biglietto BBS${prossimo(m.s6.prossimoBbs)}</span><b class="cm-auto${m.s6.bbs ? ' si' : ''}">${m.s6.bbs ? 'SI' : 'NO'}</b></div>
    <div class="cm-riga"><span>Acquisto biglietto WES${prossimo(m.s6.prossimoWes)}</span><b class="cm-auto${m.s6.wes ? ' si' : ''}">${m.s6.wes ? 'SI' : 'NO'}</b></div>
    <div class="vn-aiuto">L'OPEN da «Il mio giorno» («oggi sono stato all'OPEN»). Se in una settimana l'OPEN nella tua città non c'era, tocca il suo numero: diventa «—» e non conta. I biglietti dai Segni Vitali della tua scheda (BBS e WES accesi = biglietto per te).</div>`, m.abitudini[5]);

  const s7 = sez(7, 'Lavorare di squadra', `
    <div class="cm-riga"><span>Sessione di COUNSELING in data</span>${m.s7.auto ? `<b class="cm-auto">${esc(m.s7.counseling)}</b>` : `<input class="cm-num larga" id="cm-counseling" value="${esc(m.s7.counseling)}" placeholder="gg/mm" maxlength="10">`}</div>
    <div class="cm-riga"><span>Pratico il principio dell'EDIFICAZIONE</span>${m.s7.autoEdificazione ? '<b class="cm-auto">SI</b><small>dal Check</small>' : sn('edificazione', m.s7.edificazione)}</div>
    <div class="cm-riga"><span>Pratico il principio del NO-CROSSLINE</span>${m.s7.autoNoCrossline ? '<b class="cm-auto">SI</b><small>dal Check</small>' : sn('no_crossline', m.s7.no_crossline)}</div>`, !!m.s7.counseling);

  const o = m.obiettivi;
  const ob = `<section class="cm-sez ob"><div class="cm-sez-testa"><span>Obiettivi del mese</span></div>
    ${[['VP personali', o.vpp], ['VP gruppo', o.vpg], ['Iscritti personali', o.sponsor_personali], ['Nuovi Iscritti gruppo', o.sponsor_gruppo], ['CEP', o.cep], ['BBS', o.bbs], ['WES', o.wes]]
      .map(([t, v]) => `<div class="cm-riga"><span>${t}</span><b class="cm-auto">${v == null ? '—' : num(v)}</b></div>`).join('')}
    <div class="vn-aiuto">Dagli obiettivi del mese scritti nel Check.</div></section>`;

  return `${rotta ? '' : `<div class="cm-riass">${m.fatte}/7 abitudini nel mese${m.fatte === 7 ? ' · persona Core ✓' : ''}</div>`}
    ${rotta ? `<div class="rk-sezioni">` : ''}${s1}${s2}${s3}${s4}${s5}${s6}${s7}${ob}${rotta ? '</div>' : ''}
    <div class="campo"><label>Note</label><textarea id="cm-note" rows="2" maxlength="300">${esc(m.note)}</textarea></div>
    <div class="vn-aiuto">Le caselle con il bordo si compilano a mano e si salvano da sole.</div>`;
}

// I campi a mano si salvano da soli in core_mese.dati (una riga per mese); dopo ogni salvataggio il modulo si ricalcola.
function collegaModuloCore(m, disegna) {
  // Si manda al server SOLO la chiave cambiata (`core_mese_imposta`: dati = dati || {chiave: valore}): un telefono non cancella i campi dell'altro (nota 019)
  const salva = async cambia => {
    const prima = CM.dati || {}, dati = JSON.parse(JSON.stringify(prima));
    cambia(dati);
    const chiavi = [...new Set([...Object.keys(prima), ...Object.keys(dati)])].filter(k => JSON.stringify(prima[k]) !== JSON.stringify(dati[k]));
    if (!chiavi.length) return;
    let riga = null;
    for (const k of chiavi) {
      const { data, error } = await dbq('modulo core', supa.rpc('core_mese_imposta', { p_user: visto().id, p_mese: CM.mese + '-01', p_chiave: k, p_valore: dati[k] === undefined ? null : dati[k] }));
      if (error || !data) return mostraToast('Non salvato: riprova.');
      riga = data;
    }
    CM.riga = riga; CM.dati = riga.dati || dati;
    disegna();
  };
  const numero = s => { const v = String(s).trim().replace(',', '.'); return v === '' ? null : Number(v); };
  app.querySelectorAll('[data-pm]').forEach(i => { i.onchange = () => salva(d => { d.pm = d.pm || {}; d.pm[i.dataset.pm] = { candidati: Math.max(0, Math.round(numero(i.value) || 0)) }; }); });
  const su = (id, fn) => { const el = document.getElementById(id); if (el) el.onchange = () => salva(d => fn(d, el.value)); };
  su('cm-vp-consumo', (d, v) => { d.vp_consumo = numero(v); });
  su('cm-libro', (d, v) => { d.libro = v.trim().slice(0, 120); });
  su('cm-punti', (d, v) => { d.punti = v.trim().slice(0, 300); });
  su('cm-counseling', (d, v) => { d.counseling = v.trim().slice(0, 10); });
  su('cm-note', (d, v) => { d.note = v.trim().slice(0, 300); });
  document.getElementById('cm-pdf').onclick = () => condividiCorePdf(m);
  // una settimana senza OPEN nella propria città: un tocco la segna «non c'era», un altro la rimette (23/09)
  app.querySelectorAll('[data-senza-open]').forEach(b => { b.onclick = () => salva(d => {
    const k = b.dataset.senzaOpen, prima = new Set(d.senza_open || []);
    if (prima.has(k)) prima.delete(k); else prima.add(k);
    d.senza_open = [...prima].sort();
  }); });
  app.querySelectorAll('[data-sino]').forEach(s => {
    const [bSi, bNo] = s.querySelectorAll('button');
    bSi.onclick = () => salva(d => { d[s.dataset.sino] = CM.dati[s.dataset.sino] === true ? null : true; });
    bNo.onclick = () => salva(d => { d[s.dataset.sino] = CM.dati[s.dataset.sino] === false ? null : false; });
  });
}

// ── Il modulo in PDF (23/09): un foglio A4 verticale su due colonne (core-pdf.js), da stampare o da mandare.
// Dove il telefono o il computer sanno condividere un file (iPhone, iPad, Android, Windows, Mac) si apre il loro menu:
// WhatsApp, Telegram, Mail, Salva, Stampa. Dove non sanno, il PDF si scarica e si allega a mano.
// La libreria jsPDF arriva da jsdelivr solo qui, la prima volta (poi resta salvata dal service worker, come supabase-js).
const JSPDF_URL = 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js';
let jsPdfInArrivo = null;
function caricaJsPdf() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  if (!jsPdfInArrivo) jsPdfInArrivo = new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = JSPDF_URL;
    s.onload = () => (window.jspdf ? ok(window.jspdf) : no(new Error('jspdf')));
    s.onerror = () => { jsPdfInArrivo = null; s.remove(); no(new Error('jspdf')); };
    document.head.appendChild(s);
  });
  return jsPdfInArrivo;
}

async function condividiCorePdf(m) {
  let lib;
  try { lib = window.jspdf || await caricaJsPdf(); } catch (e) { return mostraToast('Per preparare il PDF serve la connessione: riprova.'); }
  const mese = `${MB21Rubrica.MESI[Number(m.mese.slice(5, 7)) - 1]} ${m.mese.slice(0, 4)}`.toLowerCase();
  const nome = nomeDi(visto()), o = MB21Coda.oggiRoma();
  const doc = MB21CorePdf.crea(lib.jsPDF, m, { mese, nome, oggi: `${Number(o.slice(8))}/${Number(o.slice(5, 7))}/${o.slice(0, 4)}` });
  const nomeFile = MB21CorePdf.nomeFile(mese, nome), blob = doc.output('blob');
  const file = new File([blob], nomeFile, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nomeFile.replace(/\.pdf$/, '') }); return; }
    catch (e) { if (e.name === 'AbortError') return; }   // menu chiuso senza scegliere: niente; altri errori → si scarica
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = nomeFile;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  mostraToast('PDF scaricato: lo trovi nei Download, pronto da allegare.');
}

// Tutto quello che serve a `MB21Core.modulo` per un mese («AAAA-MM») di `io`: una lettura sola, usata dal Modulo Core
// e dal Check (la riga «Leader Core» del percorso, cantiere 46). Torna { azioni, vendite, check, tracce, biglietti, obiettivi,
// date, riga (core_mese), dati (i campi a mano) }; se una lettura fallisce lancia l'errore.
async function datiCoreDelMese(io, mese) {
  const A = MB21Agenda;
  const mese0 = mese + '-01', mese1 = A.spostaGiorno(mese0, 32).slice(0, 8) + '01';
  const da = A.isoDaRoma(mese0, '00:00'), a = A.isoDaRoma(mese1, '00:00');
  const [az, ve, ck, ob, cm, dBbs, dWes] = await Promise.all([
    dbq('PM del mese', supa.from('azioni').select('id, tipo_azione, modalita, esito, completata, inizio, contatti(nome)').eq('user_id', io.id).eq('tipo_azione', 'Piano Marketing').gte('inizio', da).lt('inizio', a)),
    // le vendite che CONTANO nel mese: consegna nel mese, oppure senza consegna e pagate nel mese (regola `conta_il` delle vendite)
    dbq('vendite del mese', supa.from('vendite').select('contatto_id, data, consegna, vp, contatti(nome)').eq('user_id', io.id)
      .or(`and(consegna.is.null,data.gte.${mese0},data.lt.${mese1}),and(consegna.gte.${mese0},consegna.lt.${mese1})`)),
    dbq('check del mese', supa.from('check_giorno').select('data, tracce, pagine, libro, open, counseling, edificazione, no_crossline').eq('user_id', io.id).gte('data', mese0).lt('data', mese1)),
    dbq('obiettivi del mese', supa.from('obiettivi_mese').select('*').eq('user_id', io.id).eq('mese', mese0).maybeSingle()),
    dbq('modulo core', supa.from('core_mese').select('*').eq('user_id', io.id).eq('mese', mese0).maybeSingle()),
    lettaComune('bbs'),   // per «prossimo: …» sotto i biglietti (23/09); nota 081: una lettura sola con Check e Segni Vitali
    lettaComune('wes'),
  ]);
  const errore = [az, ve, ck, cm].find(r => r.error);   // anche core_mese: se non si legge, il modulo non si apre vuoto (il primo salvataggio cancellerebbe i campi a mano, nota 019)
  if (errore) throw errore.error;
  // Le tracce del percorso ascoltate nel mese e i biglietti stanno sulla propria scheda (il contatto con il proprio codice
  // Amway), che per un partner sta nella lista dell'upline: le regole di sicurezza non gliela fanno leggere e il modulo
  // scriveva «NO» anche a chi il biglietto ce l'aveva (Ignazio 24/09). Si passa dalle funzioni `miei_biglietti` e `mie_tracce`.
  const [tracce, big] = await Promise.all([traccePercorso(io, mese0, mese1), bigliettiDiChiGuardo(io, mese0)]);
  return { azioni: az.data || [], vendite: ve.data || [], check: ck.data || [], tracce, biglietti: big || [], obiettivi: ob.data || null,
    date: { bbs: dBbs.data || [], wes: dWes.data || [] }, riga: cm.data || null, dati: (cm.data && cm.data.dati) || {} };
}

// Le tracce del percorso segnate «ascoltata» sulla propria scheda nel mese. Come per i biglietti, la scheda di un partner
// sta nella lista dell'upline: per sé si passa da `mie_tracce`; l'Admin che guarda un altro partner legge come prima.
async function traccePercorso(io, mese0, mese1) {
  if (io.id === ST.utente.id) {
    const { data, error } = await dbq('le mie tracce', supa.rpc('mie_tracce', { p_dal: mese0, p_a: mese1 }));
    return error ? [] : (data || []).filter(r => r.titolo);
  }
  if (!io.partner_id) return [];
  const sc = await dbq('la sua scheda', supa.from('contatti').select('id').eq('codice_amway', io.partner_id).is('eliminato_il', null).limit(1));
  const scheda = !sc.error && sc.data && sc.data[0] ? sc.data[0].id : null;
  if (!scheda) return [];
  const tr = await dbq('le sue tracce', supa.from('condivisioni').select('ascoltata_il, materiali(titolo)')
    .eq('contatto_id', scheda).eq('ascoltata', true).gte('ascoltata_il', mese0).lt('ascoltata_il', mese1));
  return tr.error ? [] : (tr.data || []).map(r => ({ giorno: r.ascoltata_il, titolo: r.materiali && r.materiali.titolo })).filter(x => x.titolo);
}
