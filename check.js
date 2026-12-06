// MB21 · logica del Check (Fase 6)
// Funzioni pure: 12 voci del lavoro personale nel periodo (Mese · Wes · Anno), confronto col periodo prima
// a pari giorni + periodo prima intero, grafico dei 12 mesi con l'anno prima.
// Nessun accesso alla rete: la usano l'app e tools/banco/prova_check.js. Periodi da report.js, partenze da dashboard.js.
// Decisioni di Ignazio del 15/09: docs/MB21_v4_Brief_F6_Check.md.
(function (radice) {
  const R = typeof module !== 'undefined' && module.exports ? require('./report.js') : radice.MB21Report;
  const D = typeof module !== 'undefined' && module.exports ? require('./dashboard.js') : radice.MB21Dashboard;
  const L = typeof module !== 'undefined' && module.exports ? require('./lista.js') : radice.MB21Lista;

  // Le 12 voci, raggruppate come le schede. tipo: 'somma' (check giornalieri) · 'amway' (un numero al mese)
  // · 'stato' (fino ad agosto 2026 partenza + check; da settembre 2026 dalle persone, `segniAl`)
  // Nota Pagine 081, punto 5 (Ignazio 24/10): lo stesso ordine della Dashboard (dashboard.js SCHEDE): VPG · VPP · VP Clienti;
  // «Iscritti personali» (che la Dashboard non ha) dopo «Nuovi Iscritti»
  const GRUPPI = [
    { etichetta: 'Volume', pallino: '🔵', colore: 'var(--gr-volume)', voci: [
      { chiave: 'vpg', titolo: 'VPG', tipo: 'amway', campo: 'vpg_amway', decimali: 2 },
      { chiave: 'vpp', titolo: 'VPP', tipo: 'amway', campo: 'vpp_amway', decimali: 2 },
      { chiave: 'vp_clienti', titolo: 'VP Clienti', tipo: 'somma', decimali: 2 },
    ] },
    { etichetta: 'Azione', pallino: '🟠', colore: 'var(--gr-azione)', voci: [
      { chiave: 'contatti', titolo: 'Contatti', tipo: 'somma' },
      { chiave: 'pm', titolo: 'Piani Marketing', tipo: 'somma' },
      { chiave: 'sponsor_gruppo', titolo: 'Nuovi Iscritti', tipo: 'somma' },
      { chiave: 'sponsor_personali', titolo: 'Iscritti personali', tipo: 'somma' },
    ] },
    { etichetta: 'Segni Vitali N21', pallino: '🟢', colore: 'var(--gr-segni)', voci: [
      { chiave: 'bbs', titolo: 'BBS', tipo: 'stato' },
      { chiave: 'wes', titolo: 'WES', tipo: 'stato' },
      { chiave: 'cep', titolo: 'CEP', tipo: 'stato' },
    ] },
    { etichetta: 'Crescita', pallino: '🟣', colore: 'var(--gr-crescita)', voci: [
      { chiave: 'tracce', titolo: 'Tracce audio', tipo: 'somma' },
      { chiave: 'pagine', titolo: 'Pagine libro', tipo: 'somma' },
    ] },
  ];
  const VOCI = GRUPPI.flatMap(g => g.voci);
  const CAMPI_GIORNO = VOCI.filter(v => v.tipo !== 'amway').map(v => v.chiave);
  // come si chiama la fine del periodo nella colonna «Prima» (VPP e VPG, un numero al mese)
  const A_FINE = { mese: 'mese', wes: 'WES', anno: 'anno' };
  const MESI_BREVI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
  const MESI_LUNGHI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

  const n = v => (v == null || v === '' ? 0 : Number(v));
  const tondo = x => Math.round(x * 100) / 100;
  const formato = (v, decimali) => Number(v).toLocaleString('it-IT', { minimumFractionDigits: decimali || 0, maximumFractionDigits: decimali || 0 });
  const giorniTra = (da, a) => Math.round((Date.parse(a + 'T12:00:00Z') - Date.parse(da + 'T12:00:00Z')) / 86400000);

  // Prepara i dati una volta: check giornalieri, obiettivi per mese, totali dei mesi (per le partenze)
  function prepara(giorni, obiettivi, oggi, segniAl) {
    const perMese = {};
    for (const g of giorni) {
      const m = g.data.slice(0, 8) + '01';
      const c = perMese[m] || (perMese[m] = { mese: m });
      for (const k of CAMPI_GIORNO) c[k] = n(c[k]) + n(g[k]);
    }
    const ob = {};
    for (const o of obiettivi) ob[o.mese] = o;
    const tot = D.applicaPersone(D.totaliMesi(Object.values(perMese), obiettivi, oggi.slice(0, 8) + '01'), oggi.slice(0, 8) + '01', oggi, segniAl);
    // primo giorno con dati: prima di questo il confronto non esiste («—»), non è uno 0
    const inizio = [...giorni.map(g => g.data), ...obiettivi.map(o => o.mese)].sort()[0] || oggi;
    return { giorni, ob, tot, oggi, inizio, segniAl };
  }

  // Valore di una voce da `da` a `fino` compresi
  function valore(dati, voce, da, fino) {
    if (voce.tipo === 'somma') return tondo(dati.giorni.reduce((s, g) => (g.data >= da && g.data <= fino ? s + n(g[voce.chiave]) : s), 0));
    if (voce.tipo === 'amway') {
      let s = 0;
      for (let m = da.slice(0, 8) + '01'; m <= fino; m = R.spostaMese(m, 1)) s += n((dati.ob[m] || {})[voce.campo]);
      return tondo(s);
    }
    // stato: il numero raggiunto il giorno `fino`. Dalle persone da settembre 2026, prima partenza del mese + check fino a quel giorno
    if (dati.segniAl && fino >= D.INIZIO_PERSONE) return dati.segniAl(fino)[voce.chiave];
    const m = fino.slice(0, 8) + '01';
    const t = dati.tot[m];
    if (!t) return 0;
    return t[voce.chiave + '_partenza'] + dati.giorni.reduce((s, g) => (g.data >= m && g.data <= fino ? s + n(g[voce.chiave]) : s), 0);
  }

  const ultimoGiorno = p => (p.a ? R.spostaGiorno(p.a, -1) : null);
  const nomeIntero = p => (p.tipo === 'mese' ? p.etichetta.split(' ')[0].toLowerCase() : p.etichetta);

  // ▲ ▼ = e percentuale; «nuovo» se prima era 0
  function andamento(adesso, prima) {
    if (prima == null) return { segno: '', testo: '' };
    if (adesso === prima) return { segno: 'uguale', testo: '=' };
    if (!prima) return { segno: 'su', testo: 'nuovo' };
    const perc = Math.round(Math.abs(adesso - prima) / prima * 100);
    return adesso > prima ? { segno: 'su', testo: `▲ ${perc}%` } : { segno: 'giu', testo: `▼ ${perc}%` };
  }

  // Una riga a parole per ogni gruppo: quante voci vanno meglio, quante peggio, quante sono ferme (cantiere 34, Ignazio 20/09).
  // Serve a capire come si sta andando **prima** di leggere i numeri. Vuota quando non c'è ancora niente da confrontare.
  function riassunto(voci) {
    const n = segno => voci.filter(v => v.andamento.segno === segno).length;
    const su = n('su'), giu = n('giu'), pari = n('uguale');
    const pezzi = [];
    if (su) pezzi.push(`${su} in crescita`);
    if (giu) pezzi.push(`${giu} in calo`);
    if (pari) pezzi.push(pari === 1 ? '1 ferma' : `${pari} ferme`);
    return pezzi.join(' · ');
  }

  // Tutte le voci del periodo p. Periodo in corso: confronto a pari giorni + riga col periodo prima intero (decisione B).
  // VPP e VPG hanno un numero al mese: nel periodo in corso niente pari giorni, solo il periodo prima intero.
  // `indietro`: con quanti periodi fa confrontare (1 = quello appena prima, 2 = due fa, 3 = tre fa: col Mese copre il quadrimestre da WES a WES, Ignazio 27/09). Ignazio 20/09.
  function calcola({ giorni, obiettivi, dateWes, periodo: p, oggi, segniAl, indietro }) {
    const passi = Math.max(1, Math.min(3, Number(indietro) || 1));
    const dati = prepara(giorni, obiettivi, oggi, segniAl);
    const fine = ultimoGiorno(p);
    const inCorso = !fine || fine >= oggi;
    const fino = inCorso ? oggi : fine;
    let q = R.spostaPeriodo(p, -passi, oggi, dateWes);
    const fineQ = q ? (ultimoGiorno(q) || R.spostaGiorno(p.da, -1)) : null;
    let finoQ = fineQ;
    if (q && inCorso) {
      const passo = R.spostaGiorno(q.da, giorniTra(p.da, fino));
      finoQ = passo < fineQ ? passo : fineQ;
    }
    // senza dati prima del primo check non c'è confronto («—», non «nuovo»): periodo prima tutto vuoto → niente; solo il tratto → niente pari giorni
    if (q && fineQ < dati.inizio) q = null;
    const senzaTratto = !!q && finoQ < dati.inizio;
    const confronto = !q ? 'Nessun periodo prima da confrontare'
      : senzaTratto ? `fino al ${R.dataBreve(fino)} · nessun dato per ${R.dataBreve(q.da)} → ${R.dataBreve(finoQ)}`
      : inCorso ? `fino al ${R.dataBreve(fino)} · confronto con ${R.dataBreve(q.da)} → ${R.dataBreve(finoQ)}`
      : `confronto con ${R.testoPeriodo(q)}`;
    const gruppi = GRUPPI.map(g => ({ ...g, voci: g.voci.map(v => {
      const adesso = valore(dati, v, p.da, fino);
      const intero = q ? valore(dati, v, q.da, fineQ) : null;
      const pariGiorni = !senzaTratto && (v.tipo !== 'amway' || !inCorso);
      const prima = !q ? null : pariGiorni ? valore(dati, v, q.da, finoQ) : null;
      // VPP e VPG nel periodo in corso: un numero solo al mese, il confronto arriva quando il periodo è finito.
      // Al posto del «—», che sembrava un dato mancante, si scrive quando arriva (Ignazio 25/09).
      const aFine = !!q && inCorso && v.tipo === 'amway' && !senzaTratto;
      let riga = null;
      if (q && inCorso) {
        const etichetta = v.tipo === 'stato' ? `fine ${nomeIntero(q)}` : `${nomeIntero(q)} intero`;
        const esito = !intero && !adesso ? '' : adesso >= intero ? ' · superato ✓' : ' · mancano ' + formato(tondo(intero - adesso), v.decimali);
        riga = `${etichetta}: ${formato(intero, v.decimali)}${esito}`;
      }
      return { chiave: v.chiave, titolo: v.titolo, decimali: v.decimali || 0,
        adesso: formato(adesso, v.decimali),
        prima: prima != null ? formato(prima, v.decimali) : aFine ? `a fine ${A_FINE[p.tipo] || 'periodo'}` : '—',
        primaNota: prima == null && aFine,
        andamento: andamento(adesso, prima), riga };
    }) })).map(g => ({ ...g, riassunto: riassunto(g.voci) }));
    return { inCorso, confronto, gruppi, passi,
      alGiorno: R.dataBreve(fino), alGiornoPrima: finoQ ? R.dataBreve(finoQ) : null };
  }

  // Grafico di una voce: i 12 mesi dell'anno fiscale del periodo, con lo stesso mese dell'anno prima
  function grafico({ giorni, obiettivi, oggi, segniAl }, chiave, annoDi) {
    const dati = prepara(giorni, obiettivi, oggi, segniAl);
    const v = VOCI.find(x => x.chiave === chiave);
    const anno = R.periodoAnno(annoDi);
    const mese = m => {
      const fine = R.spostaGiorno(R.spostaMese(m, 1), -1);
      if (m > oggi || fine < dati.inizio || m < R.INIZIO_CONTI) return null;   // mese futuro, prima del primo dato o prima di settembre 2026 (nota 092: vuoto)
      return valore(dati, v, m, fine < oggi ? fine : oggi);
    };
    const mesi = [];
    for (let k = 0; k < 12; k++) {
      const m = R.spostaMese(anno.da, k);
      mesi.push({ mese: m, etichetta: MESI_BREVI[Number(m.slice(5, 7)) - 1], valore: mese(m), prima: mese(R.spostaMese(m, -12)) });
    }
    const max = Math.max(1, ...mesi.flatMap(x => [n(x.valore), n(x.prima)]));
    return { titolo: v.titolo, decimali: v.decimali || 0, anno: anno.etichetta, annoPrima: R.periodoAnno(R.spostaMese(anno.da, -12)).etichetta, mesi, max };
  }

  // Segni Vitali a 12 mesi (tabella della Dashboard, spostata qui: decisione C)
  // ── Lo storico linea per linea (Ignazio 25/09: «lo storico dove lo vedo con tutto il flusso e i cambiamenti
  // e per ogni partner»). Una riga per partner, i 12 mesi in fila, la freccia dove cambia rispetto al mese prima.
  // Le righe restano nell'ordine di `persone` (l'app le passa nell'ordine della Mappa, `MB21Mappa.ordinePerMappa`).
  // Usa `D.totaliMesi` come tutto il resto (partenza del mese, e se manca il totale del mese prima): i numeri
  // sono per forza gli stessi della tabella del singolo partner.
  const CAMPI_STATO = ['bbs', 'wes', 'cep'];

  function storicoLinee({ giorni, obiettivi, persone, oggi, fino }) {
    const finoA = (fino || oggi).slice(0, 8) + '01';
    const mesi = [];
    for (let k = 11; k >= 0; k--) {
      const m = R.spostaMese(finoA, -k), [a, mm] = m.split('-');
      mesi.push({ mese: m, etichetta: MESI_BREVI[Number(mm) - 1], anno: a.slice(2) });
    }
    const perMese = D.mesiDaGiorni(giorni, CAMPI_STATO);
    // una linea può avere più utenti: la coppia con lo stesso codice (`utenti`, da MB21Mappa.lineePerCodice).
    // Il totale di ognuno si calcola da sé (la sua partenza, o il suo mese prima) e poi si somma, come fa «Tutti»
    // (MB21Dashboard.unisciPartner): la catena di chi non ha scritto la partenza non si mescola con quella dell'altro
    const totaleDi = u => D.totaliMesi(perMese.filter(x => x.user_id === u), (obiettivi || []).filter(o => o.user_id === u), finoA);
    const righe = (persone || []).map(p => {
      const tot = {};
      for (const t of (p.utenti || [p.id]).map(totaleDi)) {
        for (const [mese, v] of Object.entries(t)) {
          const r = tot[mese] || (tot[mese] = { bbs: 0, wes: 0, cep: 0 });
          for (const k of CAMPI_STATO) r[k] += v[k];
        }
      }
      const celle = {};
      for (const k of CAMPI_STATO) {
        celle[k] = mesi.map(({ mese }) => {
          const t = tot[mese];
          if (!t) return { valore: null };
          const prima = tot[R.spostaMese(mese, -1)];
          const cambio = !prima ? '' : t[k] > prima[k] ? 'su' : t[k] < prima[k] ? 'giu' : '';
          return { valore: t[k], cambio };
        });
      }
      const peso = CAMPI_STATO.reduce((s, k) => s + celle[k].reduce((q, c) => q + n(c.valore), 0), 0);
      // «vuota» anche chi è sempre a zero: non fa una riga nella tabella, si legge in fondo (niente rumore)
      return { id: p.id, nome: p.nome, celle, peso, vuota: !Object.keys(tot).length || !peso };
    });   // l'ordine è quello di `persone`: chi chiama lo mette come la Mappa (Ignazio 25/09)
    const massimi = {}, totali = {};
    for (const k of CAMPI_STATO) {
      massimi[k] = Math.max(1, ...righe.map(r => Math.max(0, ...r.celle[k].map(c => n(c.valore)))));
      totali[k] = mesi.map((_, i) => righe.reduce((s, r) => s + n(r.celle[k][i].valore), 0));
    }
    return { mesi, righe, massimi, totali };
  }

  // ── LC1 (Ignazio 26/09): il traguardo di squadra del mese, «i primi 4 punti Core»: almeno 100 VP personali, il biglietto
  // del BBS, il biglietto del WES, l'abbonamento CEP. Non è un livello Amway o N21: è la direzione verso il Leaders Club.
  // In Glide era una spunta a mano (e per questo è morta); qui si calcola da quello che l'app sa già: `obiettivi_mese.vpp_amway`,
  // i biglietti della propria scheda (`miei_biglietti`), i periodi CEP. Si conta da settembre 2026, nuovo anno di performance.
  // Fotografia a fine mese (o a oggi se il mese è in corso): il biglietto vale per il prossimo evento non ancora passato quel giorno (nota 136)
  // (`MB21Lista.eventoAttivo`, la stessa regola delle targhette), il CEP se quel giorno si è dentro un periodo.
  // biglietti: [{ tipo, evento, contatto }] · null = non lo so (nessuna scheda col codice) · cep: [{ dal, uscito_il }] · null = non lo so
  // eventi: { bbs, wes } le righe delle tabelle (data, creato_il) · obiettivi: le righe di obiettivi_mese di questa persona
  const LC1_VP = 100;
  const LC1_INIZIO = R.INIZIO_CONTI;   // '2026-09-01': lo stesso giorno da cui si contano Report e Check (nota 092, voce 4)
  function lc1({ mese, obiettivi, biglietti, cep, eventi, oggi }) {
    const m = mese.slice(0, 8) + '01';
    const [a, mm] = m.split('-');
    const nome = `${MESI_LUNGHI[Number(mm) - 1]} ${a}`;
    if (m < LC1_INIZIO) return { mese: m, nome, prima: true, luci: [], accese: 0, fatto: false, mancano: [] };
    const fine = R.spostaGiorno(R.spostaMese(m, 1), -1);
    const al = fine < oggi ? fine : oggi;
    const quando = Date.parse(al + 'T23:59:59+01:00');
    const ev = eventi || {};
    const o = (obiettivi || []).find(x => x.mese === m) || null;
    const vp = o && o.vpp_amway != null && o.vpp_amway !== '' ? Number(o.vpp_amway) : null;
    const biglietto = tipo => {
      const attivo = L.eventoAttivo(ev[tipo.toLowerCase()], quando, al);   // nota 136: il prossimo evento non passato al giorno della fotografia
      // testi corti: sul telefono la casella è larga 80 px
      if (biglietti == null) return { ok: false, ignoto: true, testo: 'non lo so' };
      if (!attivo) return { ok: false, testo: 'nessuno in vendita' };
      const ok = biglietti.some(b => b.tipo === tipo && b.contatto && b.evento === attivo);
      return { ok, evento: attivo, testo: ok ? L.etichettaEvento(attivo) : 'manca' };   // solo «manca»: il mese usciva tagliato (Ignazio 27/09)
    };
    const cepOk = cep == null ? null : (cep || []).some(p => p.dal <= al && (!p.uscito_il || p.uscito_il >= al));
    const luci = [
      { chiave: 'vp', titolo: `${LC1_VP} VP`, ok: vp != null && vp >= LC1_VP, ignoto: vp == null,
        testo: vp == null ? 'dati Amway non arrivati' : formato(vp, 2) },
      { chiave: 'wes', titolo: 'WES', ...biglietto('WES') },   // nota 098 (Ignazio 26/10): WES · BBS · CEP, in quest'ordine in tutta l'app
      { chiave: 'bbs', titolo: 'BBS', ...biglietto('BBS') },
      { chiave: 'cep', titolo: 'CEP', ok: !!cepOk, ignoto: cepOk == null, testo: cepOk == null ? 'non lo so' : cepOk ? 'abbonato' : 'manca' },
    ];
    const accese = luci.filter(l => l.ok).length;
    return { mese: m, nome, al, prima: false, luci, accese, fatto: accese === luci.length, inCorso: fine >= oggi,
      mancano: luci.filter(l => !l.ok).map(l => l.titolo) };
  }

  // ── Il percorso Core (Ignazio 26/09): i gradini si leggono insieme ma ognuno si accende da solo, senza ordine obbligato
  // («può succedere che un passo sia fatto prima di un altro»). «Ogni mese»: Leader 1° livello (lc1), Leader Core (le 7
  // abitudini del Modulo Core, `MB21Core.modulo`), Pacesetter (dopo). «Livelli» (dopo): Leaders Club, Executive, Argento, Platino.
  // Torna { gradini: [{ chiave, titolo, sotto, fatto, stato, mancano: [{ cosa, peso }], consiglio, pronto }], doveSei, tuttiFatti }.
  // `modulo` null = non ancora letto (la riga dice «…»); `peso` = quanto manca (0-1), per scegliere il consiglio.
  // Un consiglio per ogni gradino, che camminano in parallelo (Ignazio 27/09): `consiglio` = la cosa più vicina che manca a
  // quel gradino, { cosa } («Per te: …» / «Per Fiammetta: …»); consigli, mai ordini.
  const elenco = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`;
  // `giaDetti`: i biglietti che il consiglio del 1° livello dice già (BBS, WES): il Core non li ripete
  function mancanzeCore(m, finora, giaDetti) {
    const out = [];
    const n = m.giorni, g = finora || n, su = q => `${q} su ${g}${g < n ? ' giorni finora' : ''}`;
    const gia = new Set(giaDetti || []);
    const pm = m.s1.obiettivo - m.s1.quanti, cl = m.s3.obiettivo - m.s3.quanti;
    if (!m.abitudini[0]) out.push({ cosa: pm === 1 ? 'un Piano Marketing in più' : `${pm} Piani Marketing in più`, peso: pm / m.s1.obiettivo, vai: 'agenda' });
    if (!m.abitudini[1]) out.push({ cosa: 'il consumo personale', peso: 0.5, vai: 'core' });
    // nota 097: basta la prima delle due, quindi il consiglio dice tutte e due e pesa quella più vicina
    const mv = Math.max(0, Math.ceil(m.s3.obiettivoVp - m.s3.vpConta));   // nota 180: i VP personali della mappa
    if (!m.abitudini[2]) out.push({ cosa: `${formato(mv, 0)} VP${m.s3.daMappa ? '' : ' dai clienti'} o ${cl === 1 ? 'un cliente in più' : `${cl} clienti in più`}`, peso: Math.min(cl / m.s3.obiettivo, mv / m.s3.obiettivoVp), vai: 'agenda' });
    if (!m.abitudini[3]) out.push(m.s4.aTotale   // settembre 2026: conta il totale delle tracce (core.js)
      ? { cosa: `una traccia ogni giorno (${m.s4.totale} ${m.s4.totale === 1 ? 'traccia' : 'tracce'} su ${m.s4.obiettivo}${m.s4.finora ? ' finora' : ''})`, peso: (m.s4.obiettivo - m.s4.totale) / m.s4.obiettivo, vai: 'studia' }
      : { cosa: `una traccia ogni giorno (${su(m.s4.quanti)})`, peso: (n - m.s4.quanti) / n, vai: 'studia' });   // nota 084: Training › Studia, le tracce del BSM
    if (!m.abitudini[4]) out.push(m.s5.aTotale   // settembre 2026: conta il totale delle pagine (core.js)
      ? { cosa: `10 pagine ogni giorno (${m.s5.pagine} pagine su ${m.s5.obiettivo}${m.s5.finora ? ' finora' : ''})`, peso: (m.s5.obiettivo - m.s5.pagine) / m.s5.obiettivo, vai: 'libri' }
      : { cosa: `10 pagine ogni giorno (${su(m.s5.quanti)})`, peso: (n - m.s5.quanti) / n, vai: 'libri' });   // nota 084: I miei libri
    if (!m.abitudini[5]) {
      const pezzi = [];
      if (m.s6.open < m.s6.valide) pezzi.push(`gli OPEN (${m.s6.open} su ${m.s6.valide})`);
      if (!m.s6.bbs && !gia.has('BBS')) pezzi.push('il biglietto BBS');
      if (!m.s6.wes && !gia.has('WES')) pezzi.push('il biglietto WES');
      if (pezzi.length) out.push({ cosa: elenco(pezzi), peso: 0.4, vai: 'segni' });
    }
    if (!m.abitudini[6]) {
      const pezzi = [];
      if (!m.s7.counseling) pezzi.push('il counseling');
      if (m.s7.edificazione !== true) pezzi.push("l'edificazione");
      if (m.s7.no_crossline !== true) pezzi.push('il no-crossline');
      out.push({ cosa: elenco(pezzi), peso: 0.3, vai: 'core' });
    }
    return out;
  }
  // Le 7 abitudini, una riga ciascuna, per quando «Leader Core» si apre: titolo, fatta, e a destra lo stato in due parole
  // `finora` = i giorni già passati del mese (mese in corso) oppure tutti (mese chiuso): «12 su 15 giorni finora» (Ignazio 27/09)
  // i titoli delle 7 abitudini, nell'ordine di vociCore: servono anche alle righe d'attesa mentre il Modulo Core si legge (nota 138)
  const TESTI_CORE = ['8 Piani Marketing', 'Consumo personale', 'Sviluppa 100 VP (10 clienti)', 'Una traccia ogni giorno', '10 pagine ogni giorno', 'OPEN · WES · BBS', 'Squadra'];
  function vociCore(m, finora) {
    const n = m.giorni, f = m.abitudini, g = finora || n;
    const vp = m.s2.vp == null ? '—' : `${formato(m.s2.vp, 0)} VP`;
    return [
      { testo: '8 Piani Marketing', fatto: f[0], stato: f[0] ? su(m.s1.quanti, m.s1.obiettivo) : `mancano ${m.s1.obiettivo - m.s1.quanti}` },
      { testo: 'Consumo personale', fatto: f[1], stato: vp },
      { testo: 'Sviluppa 100 VP (10 clienti)', fatto: f[2], stato: f[2] ? (m.s3.vpConta >= m.s3.obiettivoVp ? su(formato(m.s3.vpConta, 2), formato(m.s3.obiettivoVp, 0)) : su(`${m.s3.quanti} clienti`, m.s3.obiettivo)) : `mancano ${formato(Math.max(0, Math.ceil(m.s3.obiettivoVp - m.s3.vpConta)), 0)} VP o ${m.s3.obiettivo - m.s3.quanti} clienti` },   // Ignazio 04/10; nota 097: la prima delle due; nota 180: VP personali della mappa, «123,45 su 100» come le righe dei 100 VP
      { testo: 'Una traccia ogni giorno', fatto: f[3], stato: m.s4.aTotale ? `${m.s4.totale} ${m.s4.totale === 1 ? 'traccia' : 'tracce'} su ${m.s4.obiettivo}${m.s4.finora ? ' finora' : ''}` : `${m.s4.quanti} su ${g}${g < n ? ' giorni finora' : ''}` },
      { testo: '10 pagine ogni giorno', fatto: f[4], stato: m.s5.aTotale ? `${m.s5.pagine} pagine su ${m.s5.obiettivo}${m.s5.finora ? ' finora' : ''}` : `${m.s5.quanti} su ${g}${g < n ? ' giorni finora' : ''}` },
      { testo: 'OPEN · WES · BBS', fatto: f[5], stato: f[5] ? `OPEN ${su(m.s6.open, m.s6.valide)}` : [m.s6.open < m.s6.valide ? `OPEN ${m.s6.open} su ${m.s6.valide}` : '', !m.s6.wes ? 'WES' : '', !m.s6.bbs ? 'BBS' : ''].filter(Boolean).join(' · ') },   // nota 098 (Ignazio 26/10): WES · BBS · CEP, in quest'ordine in tutta l'app
      { testo: 'Squadra', fatto: f[6], stato: f[6] ? FATTO : [!m.s7.counseling ? 'counseling' : '', m.s7.edificazione !== true ? 'edificazione' : '', m.s7.no_crossline !== true ? 'no-crossline' : ''].filter(Boolean).join(' · ') },
    ];
  }
  const FATTO = 'fatto';   // stessa parola su tutte le righe fatte (Ignazio 27/09) — dal 28/10 solo dove non c'è un numero (nota 137)
  // Nota Pagine 137 (Ignazio 28/10: «metti la spunta verde come è adesso, ma anche il numero, perché altrimenti non mi rendo conto di quanto è l'obiettivo»):
  // una riga fatta con un numero dice il conto vero («12 su 5», «9% su 3%») invece di «fatto»; la spunta e il verde restano (vociHtml in index.html).
  // «fatto» resta solo dove la riga è un sì o un no (un biglietto, l'abbonamento CEP, la squadra del Core). Un modo solo di scriverlo per tutti i livelli.
  const su = (q, t) => `${q} su ${t}`;
  // una luce del Leader 1° livello come riga (Leader 1° livello e Pacesetter, Check e Traguardo): i VP col conto, biglietti e CEP sì o no
  function statoLuce(x) {
    if (!x || !x.ok) return x && x.ignoto ? 'non lo so' : (x && x.testo) || '—';
    return x.chiave === 'vp' && x.testo ? su(x.testo, LC1_VP) : FATTO;   // «187,50 su 100»: il titolo dice già «100 VP»
  }
  // consigli, mai ordini (Ignazio 27/09: «noi non comandiamo: diamo consigli, direzione, visione»)
  // `vai` = dove porta il tocco sul consiglio (Ignazio, stella cometa: «da qui, il passo dopo è a un tocco»): segni = i biglietti e il CEP
  // (Profilo, o la scheda di chi guardi) · agenda = MB Plan · training · core = Modulo Core · lista = Lista Nomi · mappa · scheda = quella linea
  const COSE_LC1 = { vp: { cosa: 'arrivare a 100 VP' }, bbs: { cosa: 'il biglietto BBS', vai: 'segni' }, wes: { cosa: 'il biglietto WES', vai: 'segni' }, cep: { cosa: "l'abbonamento CEP", vai: 'segni' } };
  const piuVicina = xs => xs.length ? xs.reduce((a, b) => (b.peso < a.peso ? b : a)) : null;
  // Pacesetter (Ignazio 26/09): nello stesso mese 2 iscritti personali · 100 VP · CEP. Gli iscritti sono solo quelli scritti nel
  // Check (`sponsor`: la somma di sponsor_personali del mese), mai le prime linee del file Amway (chi mette il nuovo in
  // profondità l'ha sponsorizzato lui). 100 VP e CEP sono le stesse luci del 1° livello.
  const PACE_SPONSOR = 2;
  function percorso({ lc1: l, modulo: m, sponsor }) {
    const gradini = [];
    const mancaLc1 = (l.luci || []).filter(x => !x.ok);
    const g1 = { chiave: 'leader1', titolo: 'Leader 1° livello', sotto: 'i primi 4 punti Core', fatto: !!l.fatto, pronto: true,
      stato: l.fatto ? 'fatto' : `${l.accese} su 4`, fatti: l.accese || 0, totale: 4,
      mancano: mancaLc1.map(x => ({ ...COSE_LC1[x.chiave], peso: x.chiave === 'vp' ? 0.6 : 0.2 })) };
    g1.consiglio = g1.fatto ? null : piuVicina(g1.mancano);
    gradini.push(g1);
    const finora = l.inCorso && l.al ? Number(l.al.slice(8, 10)) : null;
    // il Core non ripete i biglietti che mancano già nelle luci del 1° livello: li consiglia lì
    const giaDetti = mancaLc1.filter(x => x.chiave === 'bbs' || x.chiave === 'wes').map(x => x.titolo);
    const g2 = { chiave: 'core', titolo: 'CORE',   // «Leader Core» diventa «CORE», maiuscolo (Ignazio 27/09)
                 sotto: 'le 7 abitudini del mese', fatto: !!m && m.fatte === 7, pronto: !!m,
      stato: !m ? '…' : m.fatte === 7 ? '7 su 7' : `${m.fatte} su 7`, fatti: m ? m.fatte : 0, totale: 7, mancano: m ? mancanzeCore(m, finora, giaDetti) : [],
      voci: m ? vociCore(m, finora) : [] };
    g2.consiglio = g2.fatto || !g2.pronto ? null : piuVicina(g2.mancano);
    gradini.push(g2);
    const sp = Number(sponsor) || 0, luce = k => (l.luci || []).find(x => x.chiave === k) || {};
    const voci3 = [
      { testo: `${PACE_SPONSOR} iscritti personali`, fatto: sp >= PACE_SPONSOR, stato: su(sp, PACE_SPONSOR) },
      { testo: '100 VP', fatto: !!luce('vp').ok, stato: statoLuce({ ...luce('vp'), chiave: 'vp' }) },
      { testo: 'CEP', fatto: !!luce('cep').ok, stato: statoLuce({ ...luce('cep'), chiave: 'cep' }) },
    ];
    const accese3 = voci3.filter(v => v.fatto).length;
    const manca = PACE_SPONSOR - sp;
    // il consiglio: gli sponsor; 100 VP e CEP li consiglia già il 1° livello, qui non si ripetono
    const g3 = { chiave: 'pace', titolo: 'Pacesetter', sotto: '2 iscritti personali, 100 VP e CEP nello stesso mese', fatto: accese3 === 3, pronto: true,
      stato: accese3 === 3 ? 'fatto' : `${accese3} su 3`, fatti: accese3, totale: 3, voci: voci3,
      mancano: manca > 0 ? [{ cosa: manca === 1 ? 'sponsorizzare ancora una persona' : `sponsorizzare ancora ${manca} persone`, peso: manca / PACE_SPONSOR, vai: 'lista' }] : [] };
    g3.consiglio = g3.fatto ? null : piuVicina(g3.mancano);
    gradini.push(g3);
    const fatti = gradini.filter(g => g.fatto);
    const doveSei = fatti.length ? fatti[fatti.length - 1].titolo : null;
    return { gradini, doveSei, tuttiFatti: gradini.every(g => g.fatto) };
  }

  // ── I livelli (Ignazio 27/09; Manuale di Avvio 2026 pag. 31), separati dalle cose del mese: Leaders Club → Executive Leader Club
  // → Produttore Argento → Platino. Ogni livello è UNA lista, «Segni Vitali» (Ignazio 27/09: «i Segni Vitali sono un tutt'uno che
  // porta al Leaders Club… se guardano il manuale o guardano l'app, il concetto da seguire è esattamente uguale»): la riga della
  // Tabella dei Segni Vitali nello stesso ordine e con gli stessi nomi del Manuale (`sv`), e in fondo le poche cose del riquadro
  // che la tabella non ha (`piu`: Core; per l'Executive «3 linee al 6%, di cui 2 a Leaders Club»; per il Platino l'Argento tenuto
  // 12 mesi di fila nell'anno di performance settembre-agosto, Ignazio 27/09). Il livello si accende con TUTTA la lista fatta.
  // Dati, tutti del mese della card (null = non lo so): `bonus` · `linee` = prime linee [{ partner_id, nome, vpp, bonus, manca }]
  // (attive = con VP: Ignazio) · `cep`, `bbs`, `wes` del gruppo (conto della Mappa) · `planner` = persone del gruppo con almeno 15
  // Piani Marketing nel mese («15 Planner», Ignazio 27/09; solo chi li scrive nel Check) · `iscritti` = entrati nel gruppo nel mese
  // (data d'ingresso del file Amway, Ignazio 27/09) · `totale` = dimensione del gruppo (file Amway) · `mesi21` = mesi di fila al 21%
  // da settembre. «di cui 2 a Leaders Club» resta «da segnare» (dopo: il Leaders Club di quella persona o la spunta dell'Admin).
  const LIVELLI = [
    { chiave: 'lc', titolo: 'Leaders Club', sotto: 'Segni Vitali: 9% · 5 prime linee · 5 CEP · 15 nel gruppo',
      sv: { bonus: 9, lineeBonus: 3, planner: 1, primeLinee: 5, iscritti: 5, totale: 15, cep: 5, bbs: 10, wes: 10 }, piu: {} },
    { chiave: 'elc', titolo: 'Executive Leader Club', sotto: 'Segni Vitali: 15% · 10 prime linee · 15 CEP · 50 nel gruppo',
      sv: { bonus: 15, lineeBonus: 4, planner: 3, primeLinee: 10, iscritti: 10, totale: 50, cep: 15, bbs: 20, wes: 20 }, piu: { linee: { quante: 3, al: 6, lc: 2 } } },
    { chiave: 'arg', titolo: 'Produttore Argento', sotto: 'Segni Vitali: 21% · 20 prime linee · 30 CEP · 150 nel gruppo',
      sv: { bonus: 21, lineeBonus: 6, planner: 5, primeLinee: 20, iscritti: 16, totale: 150, cep: 30, bbs: 50, wes: 50 }, piu: {} },
    { chiave: 'plat', titolo: 'Platino', sotto: 'Argento 12 mesi di fila, da settembre ad agosto',
      sv: { bonus: 21, lineeBonus: 9, planner: 10, primeLinee: 20, iscritti: 20, totale: 200, cep: 50, bbs: 80, wes: 80 }, piu: { mesi21: 12 } },
  ];
  // La SCALA DEI BONUS (Ignazio 01/10), per il foglio «Obiettivi del mese» della Dashboard: per ogni gradino del Bonus Attività (3% … 21%)
  // una riga con tutti i numeri a cui puntare, nelle colonne della tabella dei Segni Vitali del Manuale (qui sopra, `sv`):
  //  vpg (i punti di gruppo che servono per quel bonus) · vpp = i tuoi punti personali (100 al 3% e al 6%, 150 al 9%, poi su fino ai 300 stabili dal 15%; Ignazio 01/10), di cui 50 VP clienti e il resto consumo personale · sponsor_gruppo =
  //  «Iscritti al mese gruppo» · prime_linee · linee_bonus = «Linee riceventi Bonus» · planner = «15 Planner» · totale_gruppo · cep · bbs · wes.
  // Le righe 9% · 15% · 21% sono le righe ufficiali del Leaders Club, Executive Leader Club e Produttore Argento (un controllo in
  // prova_check.js le confronta con `LIVELLI`); le altre (3% · 6% · 12% · 18%) sono dedotte: sotto il 9% in proporzione al VPG, tra due livelli la media,
  // arrotondando in su. Il VPG: 200 · 600 · 1.200 · 2.400 dai dati Amway, 4.000 · 7.000 · 10.000 detti da Ignazio (i 4.200 e 10.200 del Manuale
  // sono esempi di squadra, non soglie). BBS, WES e CEP sono totali del gruppo, come nella Dashboard. Le caselle che la scala non ha (Contatti, PM,
  // Iscritti personali, Tracce, Pagine) le scrive il partner. Una tabella sola: si corregge qui.
  const SCALA_BONUS = {
    // 15 Planner: dal 9% (Leaders Club, segno vitale obbligatorio) in su; al 3% e al 6% ancora nessuno (Ignazio 01/10)
    // 3% (Ignazio 01/10): VPP 100 + 2 nuovi iscritti da 50 VP = VPG 200; un nuovo iscritto = un iscritto personale = una prima linea; nessuno riceve ancora bonus, quindi niente linee riceventi Bonus e niente 15 Planner
    3:  { vpp: 100, vpv: 50, vpg: 200,   sponsor_personali: 2,    sponsor_gruppo: 2,  prime_linee: 2,  linee_bonus: 0, planner: 0, totale_gruppo: 4,   cep: 1,  bbs: 2,  wes: 2 },
    // dal 6% in su: `sponsor_personali: null` = ancora da decidere con Ignazio (la casella resta al partner)
    6:  { vpp: 100, vpv: 50, vpg: 600,   sponsor_personali: null, sponsor_gruppo: 3,  prime_linee: 3,  linee_bonus: 2, planner: 0, totale_gruppo: 8,   cep: 3,  bbs: 5,  wes: 5 },
    9:  { vpp: 150, vpv: 50, vpg: 1200,  sponsor_personali: null, sponsor_gruppo: 5,  prime_linee: 5,  linee_bonus: 3, planner: 1, totale_gruppo: 15,  cep: 5,  bbs: 10, wes: 10 },
    12: { vpp: 200, vpv: 50, vpg: 2400,  sponsor_personali: null, sponsor_gruppo: 8,  prime_linee: 8,  linee_bonus: 4, planner: 2, totale_gruppo: 33,  cep: 10, bbs: 15, wes: 15 },
    15: { vpp: 300, vpv: 50, vpg: 4000,  sponsor_personali: null, sponsor_gruppo: 10, prime_linee: 10, linee_bonus: 4, planner: 3, totale_gruppo: 50,  cep: 15, bbs: 20, wes: 20 },
    18: { vpp: 300, vpv: 50, vpg: 7000,  sponsor_personali: null, sponsor_gruppo: 13, prime_linee: 15, linee_bonus: 5, planner: 4, totale_gruppo: 100, cep: 23, bbs: 35, wes: 35 },
    21: { vpp: 300, vpv: 50, vpg: 10000, sponsor_personali: null, sponsor_gruppo: 16, prime_linee: 20, linee_bonus: 6, planner: 5, totale_gruppo: 150, cep: 30, bbs: 50, wes: 50 },
  };
  const GRADINI_BONUS = Object.keys(SCALA_BONUS).map(Number);
  const obiettiviDelBonus = bonus => (SCALA_BONUS[bonus] ? { ...SCALA_BONUS[bonus] } : null);
  // Il gradino di partenza: quello del mese prima (il Bonus Attività di quel mese, arrotondato per difetto al gradino); senza bonus o senza dato, il 3%
  // Il gradino a cui corrisponde un VPG già scritto (Ignazio 01/10: riaprendo il foglio, il 12% scelto doveva ritrovarsi): il gradino più alto il cui VPG è raggiunto
  // e non superato di oltre il 50% (l'incremento massimo della barra); nessuno se il VPG sta fuori da tutti, così non si indovina quello che non c'è.
  const gradinoDaVpg = vpg => {
    const v = Number(vpg);
    return Number.isFinite(v) && v > 0 ? GRADINI_BONUS.filter(g => SCALA_BONUS[g].vpg <= v && v <= SCALA_BONUS[g].vpg * 1.5).pop() || null : null;
  };
  const gradinoDalBonus = bonus => GRADINI_BONUS.filter(g => g <= Number(bonus)).pop() || GRADINI_BONUS[0];

  // i nomi delle colonne del Manuale, nel suo ordine
  const SV_NOMI = { bonus: 'Bonus attività', lineeBonus: 'Linee riceventi Bonus', planner: '15 Planner', primeLinee: 'Prime linee',
    iscritti: 'Iscritti al mese gruppo', totale: 'Totale gruppo', cep: 'Iscritti CEP', bbs: 'Biglietti BBS', wes: 'Biglietti WES' };
  // «I prossimi passi» (Ignazio 27/09): per il primo livello non fatto, al massimo 2 passi concreti, solo quelli che mancano, da
  // requisiti e Segni Vitali insieme, nell'ordine scelto da Ignazio: prima le persone nuove (prime linee, iscritti del mese), poi la
  // linea da aiutare (col nome e i VP che le mancano: `linee[].manca` = «Punti al livello successivo»), poi i 15 Planner, poi
  // biglietti e CEP. Bonus, totale del gruppo e mesi al 21% non sono passi: sono risultati (la riga `info`). `nonOra` = le linee da
  // non proporre questo mese (tabella passi_non_ora): il passo passa alla linea dopo; `r.nonOra` le elenca per riprenderle.
  const SCALA = [3, 6, 9, 12, 15, 18, 21];
  const scalino = b => SCALA.find(x => x > (Number(b) || 0)) || null;
  const PASSI = 2;
  const PASSI_ELC = 3;   // Executive Leader Club: tre passi, non due (Ignazio 02/10: «le tre voci che mancano»)
  function livelli({ core, bonus, linee, cep, mancaMio, nonOra, planner = null, iscritti = null, totale = null, bbs = null, wes = null, mesi21 = null, lcLinee = null }) {
    const salta = new Set(nonOra || []);
    const noto = bonus != null;
    const attive = (linee || []).filter(x => Number(x.vpp) > 0);
    // nota Pagine 062 (Ignazio 19/10/2026): una linea riceve il bonus per la percentuale della squadra, anche se quel mese non ha VP personali
    // (Simone Ferrara: 3% con 509 VP di gruppo e 0 personali non era contato). Le «prime linee» invece restano quelle con VP personali.
    const conBonus = al => (linee || []).filter(x => Number(x.bonus) >= al).length;
    // nota Pagine 136 (Ignazio 28/10: «sono le prime linee, non le prime linee attive»): il segno vitale «Prime linee» conta tutte le prime linee, con o senza
    // VP nel mese. `attive` (con VP personali, nota 062) resta per la linea da aiutare e per l'elenco «di cui Leaders Club».
    const quanti = { bonus: noto ? Number(bonus) : null, lineeBonus: noto ? conBonus(3) : null, planner, primeLinee: noto ? (linee || []).length : null,
      iscritti, totale, cep: cep == null ? null : Number(cep), bbs, wes };
    const righe = LIVELLI.map(L => {
      const voci = [], P = L.piu;
      // nota 137: fatta, la riga col numero tiene il suo conto («12 su 5»); senza numero «fatto»
      const voce = (chiave, testo, ok, stato, extra) => voci.push({ chiave, testo, fatto: !!ok, stato: ok && !(extra && extra.q != null) ? FATTO : stato, ...(extra || {}) });
      for (const [k, t] of Object.entries(L.sv)) {
        const q = quanti[k];
        let ok = q != null && q >= t;
        let sub = null;
        if (k === 'lineeBonus' && P.linee) {
          // Executive (Ignazio 04/10): sotto «Linee riceventi Bonus», quante sono già al 6% (almeno 3) e quante sono Leaders Club (almeno 2, le segna l'Admin)
          const al = noto ? conBonus(P.linee.al) : null;
          const lc = (lcLinee || []).filter(id => (linee || []).some(x => x.partner_id === id)).length;
          sub = [{ chiave: 'linee', testo: `di cui al ${P.linee.al}%`, ok: noto && al >= P.linee.quante, stato: noto ? `${al} su ${P.linee.quante}` : '—', q: al, t: P.linee.quante },
            { chiave: 'lineeLc', testo: 'di cui Leaders Club', ok: lc >= P.linee.lc, stato: lc ? `${lc} su ${P.linee.lc}` : 'da segnare', q: lc, t: P.linee.lc }];
          ok = ok && sub.every(x => x.ok);   // la voce è fatta solo con le sue due righe
        }
        voce(k, SV_NOMI[k], ok, q == null ? (k === 'bonus' ? 'dati Amway non arrivati' : 'non lo so') : k === 'bonus' ? `${formato(q, 0)}% su ${t}%` : `${q} su ${t}`, { q, t });
        if (sub) for (const x of sub) voce(x.chiave, x.testo, x.ok, x.stato, { q: x.q, t: x.t, sotto: true });
      }
      if (P.mesi21) voce('mesi21', `${P.mesi21} mesi di fila al 21%`, mesi21 != null && mesi21 >= P.mesi21, mesi21 == null ? 'non lo so' : `${mesi21} su ${P.mesi21}`, { q: mesi21, t: P.mesi21 });
      const fatto = voci.every(v => v.fatto);
      return { chiave: L.chiave, titolo: L.titolo, sotto: L.sotto, fatto, voci,
        stato: fatto ? 'fatto' : `${voci.filter(v => v.fatto && !v.sotto).length} su ${voci.filter(v => !v.sotto).length}` };
    });
    // i passi solo per il prossimo traguardo: il primo livello non fatto SOPRA il più alto raggiunto (chi è Argento guarda
    // al Platino anche se l'Executive, con «da segnare», non si accende)
    const ultimo = righe.reduce((u, r, i) => (r.fatto ? i : u), -1);
    const prossimo = righe.slice(ultimo + 1).find(r => !r.fatto);
    for (const r of righe) { r.passi = []; r.info = null; r.nonOra = []; }
    if (prossimo) {
      const L = LIVELLI.find(x => x.chiave === prossimo.chiave), r = prossimo, P = L.piu, passi = [];
      const serve = k => L.sv[k] || 0;
      const manca = k => (quanti[k] == null ? 0 : serve(k) - quanti[k]);
      if (noto && manca('primeLinee') > 0) {
        const m = manca('primeLinee');
        passi.push({ testo: `${m === 1 ? 'Una prima linea in più' : `${m} prime linee in più`} (${quanti.primeLinee} su ${serve('primeLinee')})`, vai: 'lista' });
      }
      if (manca('iscritti') > 0) {
        const m = manca('iscritti');
        passi.push({ testo: `${m === 1 ? 'Un iscritto in più' : `${m} iscritti in più`} nel gruppo questo mese (${iscritti} su ${L.sv.iscritti})`, vai: 'lista' });
      }
      // la linea da aiutare: verso il 6% se mancano le linee al 6% dell'Executive, se no verso il 3% delle linee riceventi bonus
      const soglia = noto && P.linee && conBonus(P.linee.al) < P.linee.quante ? P.linee.al : noto && manca('lineeBonus') > 0 ? 3 : null;
      if (soglia) {
        const sotto = attive.filter(x => Number(x.bonus) < soglia);
        r.nonOra = sotto.filter(x => salta.has(x.partner_id)).map(x => ({ partner_id: x.partner_id, nome: x.nome }));
        const dist = x => (scalino(x.bonus) === soglia && x.manca != null ? Number(x.manca) : Infinity);
        const chi = sotto.filter(x => !salta.has(x.partner_id)).sort((a, b) => dist(a) - dist(b))[0];
        if (chi) passi.push({ partner_id: chi.partner_id, nome: chi.nome, vai: 'scheda',
          testo: dist(chi) < Infinity ? `${chi.nome}: ${formato(dist(chi), 0)} VP e arriva al ${soglia}%` : `${chi.nome}: verso il ${soglia}%` });
      }
      if (manca('planner') > 0) {
        const m = manca('planner');
        passi.push({ testo: `${m === 1 ? 'Un 15 Planner in più' : `${m} 15 Planner in più`} nel gruppo: 15 Piani Marketing nel mese (${planner} su ${L.sv.planner})`, vai: 'agenda' });
      }
      for (const k of ['bbs', 'wes']) if (manca(k) > 0) {
        const m = manca(k);
        passi.push({ testo: `${m === 1 ? 'Un biglietto' : `${m} biglietti`} ${k.toUpperCase()} in più nel gruppo (${quanti[k]} su ${L.sv[k]})`, vai: 'mappa' });
      }
      if (manca('cep') > 0) {
        const m = manca('cep');
        passi.push({ testo: `${m === 1 ? 'Un iscritto al CEP in più' : `${m} iscritti al CEP in più`} nel gruppo (${quanti.cep} su ${serve('cep')})`, vai: 'mappa' });
      }
      // un posto fisso ciascuno (Ignazio 27/09: con Bellini e Galli «Non ora», Fiammetta spariva dietro prime linee e iscritti):
      // 1° le persone nuove (la prima tra prime linee e iscritti), 2° una persona da aiutare col nome; se una delle due non c'è,
      // il posto va alla cosa dopo nell'ordine
      const nuove = passi.find(x => x.vai === 'lista'), aiuto = passi.find(x => x.vai === 'scheda');
      const scelti = [nuove, aiuto].filter(Boolean);
      const massimo = r.chiave === 'elc' ? PASSI_ELC : PASSI;
      for (const x of passi) if (scelti.length < massimo && !scelti.includes(x)) scelti.push(x);
      r.passi = passi.filter(x => scelti.includes(x)).slice(0, massimo);
      const obiettivo = L.sv.bonus;
      if (P.mesi21 && mesi21 != null && (!noto || Number(bonus) >= obiettivo)) r.info = `Mesi di fila al 21% da settembre: ${mesi21} su ${P.mesi21}`;
      else if (noto && obiettivo && Number(bonus) < obiettivo) r.info = scalino(bonus) === obiettivo && mancaMio != null
        ? `Al ${obiettivo}% mancano ${formato(mancaMio, 0)} VP${r.passi.length ? ': arrivano con i passi sopra' : ''}`
        : `Bonus al ${formato(bonus, 0)}%: il ${obiettivo}% arriva con la crescita delle linee`;
    }
    const fatti = righe.filter(r => r.fatto);
    return { righe, doveSei: fatti.length ? fatti[fatti.length - 1].titolo : null, noto, linee: attive.map(x => ({ partner_id: x.partner_id, nome: x.nome })) };
  }

  // Nota Pagine 244 (Ignazio 06/12/2026, «A»): i livelli di UN partner qualsiasi dal suo partner_id, anche se non usa l'app. È il conto che il Check
  // faceva in livelliCheck (index.html) sull'utente guardato, portato qui perché lo usino tutti e due: il Check e il prompt «Verso il prossimo livello».
  // `mese` = AAAAMM · `squadra` = file Amway [{ partner_id, sponsor_id, nome, data_ingresso }] · `volumi` = volumi_mese (almeno da settembre per i mesi al 21%)
  // · `segni` = { cep, bbs, wes } del gruppo (MB21Mappa.segniAl; null = non lo so) · `pm` = Piani Marketing del ramo (pm_del_ramo; null = non lo so)
  // · `lcLinee` = partner_id delle linee segnate Leaders Club nel mese · `nonOra` = partner_id dei passi «Non ora» · `core` = come prima.
  // Torna il risultato di livelli() con in più `mese` e `primeLinee` (tutte, con VPP, bonus e VP che mancano allo scaglione dopo); null senza dati Amway.
  const MP = () => (typeof module !== 'undefined' && module.exports ? require('./mappa.js') : radice.MB21Mappa);
  function livelliDelPartner({ pid, mese, squadra, volumi, segni = null, pm = null, lcLinee = [], nonOra = [], core = null }) {
    if (!pid || !Array.isArray(squadra) || !Array.isArray(volumi)) return null;
    const M = MP(), ym = String(Math.floor(mese / 100)) + '-' + String(mese % 100).padStart(2, '0');
    const vol = new Map(volumi.filter(v => Number(v.mese) === mese).map(v => [v.partner_id, v]));
    const mio = vol.get(pid);
    // nota 136: le prime linee entrate entro il mese guardato (tutte contano come «Prime linee»; per un mese passato non quelle entrate dopo)
    const linee = squadra.filter(p => p.sponsor_id === pid && p.partner_id !== pid && String(p.data_ingresso || '').slice(0, 7) <= ym).map(p => {
      const v = vol.get(p.partner_id) || {};
      return { partner_id: p.partner_id, nome: M.nomeLeggibile(p.nome), vpp: v.vpp || 0, bonus: v.bonus || 0, manca: v.al_livello_successivo };
    });
    // Segni Vitali del gruppo (27/09): il ramo sotto di sé nell'albero Amway
    const ramo = M.ramoDi(squadra, pid);
    const iscritti = squadra.filter(p => p.partner_id !== pid && ramo.has(p.partner_id) && String(p.data_ingresso || '').slice(0, 7) === ym).length;
    const planner = pm ? new Set(pm.filter(x => Number(x.mese) === mese && ramo.has(x.partner_id) && Number(x.pm) >= 15).map(x => x.user_id)).size : null;
    // Platino: mesi di fila al 21% dall'inizio dell'anno di performance (settembre) fino al mese guardato
    let mesi21 = 0;
    for (let m = Math.floor(mese / 100) * 100 + 9 - (mese % 100 >= 9 ? 0 : 100); m <= mese; m = m % 100 === 12 ? m + 89 : m + 1) {
      const v = volumi.find(x => x.partner_id === pid && Number(x.mese) === m);
      if (!v || Number(v.bonus) < 21) break;
      mesi21++;
    }
    const lv = livelli({ core, bonus: mio && mio.bonus != null ? Number(mio.bonus) : null, linee, cep: segni ? segni.cep : null,
      mancaMio: mio ? mio.al_livello_successivo : null, nonOra, lcLinee, planner, iscritti: mio ? iscritti : null,
      totale: mio && mio.dimensioni_gruppo != null ? Number(mio.dimensioni_gruppo) : null, bbs: segni ? segni.bbs : null, wes: segni ? segni.wes : null, mesi21 });
    lv.mese = mese;
    lv.primeLinee = linee;
    return lv;
  }

  // «Il più vicino» (Ignazio 04/10): tra Leader 1° livello, Core e Pacesetter, quello a cui mancano meno passi (a parità, quello più avanti, poi l'ordine di sempre).
  // Un gradino non ancora letto (`pronto` falso, il Core senza dati) non si sceglie. Torna il gradino o null (tutti fatti).
  function piuVicino(gradini) {
    const aperti = (gradini || []).filter(g => !g.fatto && g.pronto && g.totale);
    if (!aperti.length) return null;
    return aperti.reduce((a, b) => {
      const ma = a.totale - a.fatti, mb = b.totale - b.fatti;
      return mb < ma || (mb === ma && b.fatti / b.totale > a.fatti / a.totale) ? b : a;
    });
  }

  function segniVitali({ giorni, obiettivi, oggi, segniAl }) {
    const dati = prepara(giorni, obiettivi, oggi, segniAl);
    const perMese = {};
    for (const g of giorni) {
      const m = g.data.slice(0, 8) + '01';
      const c = perMese[m] || (perMese[m] = { mese: m, contatti: 0, pm: 0 });
      c.contatti += n(g.contatti); c.pm += n(g.pm);
    }
    return D.segniVitali(Object.values(perMese), dati.tot, oggi.slice(0, 8) + '01');
  }

  // Il PROSSIMO TRAGUARDO e cosa manca (Ignazio 02/10, avviso della sera): prima il Leader 1° livello (le luci che mancano: una di solito),
  // fatto quello il Leaders Club (i 2 passi), fatto quello l'Executive Leader Club (i 3 passi); oltre non si dice niente. Sono le stesse cose che l'app
  // mostra come «cosa manca» e «I prossimi passi»: l'app le salva (`utenti.prossimo_traguardo`) e l'avviso le legge, senza copiare le regole nel server.
  // `lc1` = il risultato di lc1() del mese · `lv` = il risultato di livelli() (null = file Amway non letto). Una luce «non lo so» non è una mancanza.
  // Torna { nome, mancano: ['il biglietto BBS'] } oppure null (niente da dire).
  function prossimoTraguardo({ lc1: l, lv }) {
    if (!l || l.prima) return null;
    if (!l.fatto) {
      const mancano = (l.luci || []).filter(x => !x.ok && !x.ignoto).map(x => COSE_LC1[x.chiave].cosa);
      return mancano.length ? { nome: 'Leader 1° livello', mancano } : null;
    }
    const r = lv && (lv.righe || []).find(x => x.passi && x.passi.length);
    if (!r || (r.chiave !== 'lc' && r.chiave !== 'elc')) return null;
    return { nome: r.titolo, mancano: r.passi.map(x => x.testo) };
  }

  const api = { GRUPPI, VOCI, CAMPI_GIORNO, CAMPI_STATO, andamento, valore, prepara, calcola, grafico, segniVitali, storicoLinee, LC1_VP, LC1_INIZIO, PACE_SPONSOR, LIVELLI, SCALA_BONUS, GRADINI_BONUS, obiettiviDelBonus, gradinoDalBonus, gradinoDaVpg, lc1, percorso, piuVicino, livelli, livelliDelPartner, prossimoTraguardo, statoLuce, TESTI_CORE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else radice.MB21Check = api;
})(this);
