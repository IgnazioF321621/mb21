// MB21 · logica della Dashboard (Fase 3)
// Funzioni pure: riquadri delle 4 schede, partenza di BBS/WES/CEP, banner, Segni Vitali.
// Nessun accesso alla rete: la usano l'app e tools/banco/prova_dashboard.js.
// Modello: la Dashboard di Glide (docs/MB21_v3_Dashboard_Agenda_come_e.md), regole nel brief Fase 3 (allegato).
(function (radice) {
  // Le 4 schede, ordine e testi di Glide. `da`: da dove viene il numero · `obiettivo`: colonna di obiettivi_mese
  const SCHEDE = [
    { chiave: 'volume', etichetta: 'Volume', pallino: '🔵', colore: 'var(--gr-volume)', riquadri: [
      { titolo: 'VPG', da: 'amway:vpg_amway', obiettivo: 'vpg', decimali: 2 },
      { titolo: 'VPP', da: 'amway:vpp_amway', obiettivo: 'vpp', decimali: 2 },
      { titolo: 'VP Clienti', da: 'check:vp_clienti', obiettivo: 'vpv', decimali: 2 },
    ] },
    { chiave: 'azione', etichetta: 'Azione', pallino: '🟠', colore: 'var(--gr-azione)', riquadri: [
      { titolo: 'Contatti', da: 'check:contatti', obiettivo: 'contatti' },
      { titolo: 'Piani Marketing', da: 'check:pm', obiettivo: 'pm' },
      { titolo: 'Nuovi Iscritti', da: 'check:sponsor_gruppo', obiettivo: 'sponsor_gruppo' },
    ] },
    // La Squadra (01/10): le quattro colonne del Manuale che si leggono dal file Amway del mese (`risultatiAmway`); c'è solo se si conosce il codice Amway di chi guarda
    { chiave: 'squadra', etichetta: 'Squadra', pallino: '⚪', colore: 'var(--testo-tenue)', senzaGiorno: true, soloConSquadra: true, riquadri: [
      { titolo: 'Prime linee', da: 'sq:prime_linee', obiettivo: 'prime_linee' },
      { titolo: 'Linee riceventi Bonus', da: 'sq:linee_bonus', obiettivo: 'linee_bonus' },
      { titolo: '15 Planner', da: 'sq:planner', obiettivo: 'planner' },
      { titolo: 'Totale gruppo', da: 'sq:totale_gruppo', obiettivo: 'totale_gruppo' },
    ] },
    { chiave: 'segni', etichetta: 'Segni Vitali N21', pallino: '🟢', colore: 'var(--gr-segni)', senzaGiorno: true, riquadri: [
      { titolo: 'WES', da: 'tot:wes', obiettivo: 'wes' },   // nota 098 (Ignazio 26/10): WES · BBS · CEP, in quest'ordine in tutta l'app
      { titolo: 'BBS', da: 'tot:bbs', obiettivo: 'bbs' },
      { titolo: 'CEP', da: 'tot:cep', obiettivo: 'cep' },
    ] },
    { chiave: 'crescita', etichetta: 'Crescita', pallino: '🟣', colore: 'var(--gr-crescita)', riquadri: [
      { titolo: 'Tracce audio', da: 'check:tracce', obiettivo: 'tracce' },
      { titolo: 'Pagine libro', da: 'check:pagine', obiettivo: 'pagine' },
    ] },
  ];
  const OBIETTIVI = ['vpp', 'vpv', 'vpg', 'contatti', 'pm', 'sponsor_personali', 'sponsor_gruppo', 'bbs', 'wes', 'cep', 'tracce', 'pagine'];
  const COMPLIMENTI = ['Grande!', 'Ottimo!', 'Bravo!', 'Super!', 'Fantastico!'];
  const AUMENTO = 1.10;   // nuovo traguardo quando l'obiettivo è superato (decisione 8)

  // Campi del Check del Giorno, ordine di Glide. BBS, WES e CEP non si chiedono più (cantiere 18, 16/09):
  // da settembre 2026 arrivano dalle persone (biglietti e CEP sulle schede), i check vecchi restano per i mesi prima
  const CAMPI_CHECK = [
    ['contatti', '📞 Contatti', 'Nr. contatti effettuati nella giornata'],
    ['pm', '🗓️ PM', 'Nr. PM effettuati nella giornata'],
    ['sponsor_personali', '⭐ Iscritti personali', 'Nr. iscritti personali nella giornata'],
    ['sponsor_gruppo', '👥 Sponsor Gruppo', 'Nr. iscritti di gruppo nella giornata'],
    ['vp_clienti', '🛒 VP Clienti', 'VP da vendite effettuate nella giornata', true],
    ['tracce', '🎧 Tracce', 'Nr. tracce audio ascoltate nella giornata'],
    ['pagine', '📖 Pagine', 'Nr. pagine lette nella giornata'],
  ];
  // Elenco libri di Glide (Scelte.csv), stesso ordine
  const LIBRI = ['Abitudini da un milione di dollari', 'Ci vediamo sulla cima', 'Come parlare in pubblico e convincere gli altri',
    'Come pensare da milionario', 'Come si diventa un venditore meraviglioso', 'Come trattare gli altri e farseli amici',
    'Come vincere lo stress e cominciare a vivere', 'Consigli da amico', 'È semplice, non ovvia', 'Gioca le tue carte', 'Goals',
    'Hai diritto di essere ricco', 'I segreti della mente milionaria', 'Il pianoforte sulla spiaggia', 'Il potere della mente',
    'Il puzzle della vita', 'Il segreto più strano', 'Il vantaggio della felicità', 'Ingoia il rospo', 'Intelligenza Emotiva',
    'La magia di pensare in grande', 'La velocità della fiducia', 'La vita è fantastica', 'Le 21 leggi fondamentali del Leader',
    'Le 7 regole per avere successo', 'Le vostre zone erronee', 'Leadership e auto-inganno', 'Limitless', 'Massimo rendimento',
    'Mindset', 'Niente scuse', 'Partire dal perché', 'Pensa e arricchisci te stesso', 'Piccole abitudini per grandi cambiamenti',
    'Psicocibernetica', 'Sette strategie per la ricchezza e la felicità', 'Strategie per il successo', 'Sviluppa la tua personalità',
    'Terre di diamanti', 'The E-myth', 'Tutti comunicano, pochi si connettono', 'Vivi una vita ispirata',
    'Cambia paradigma. Cambia la tua vita', 'Libro no N21'];
  // Modulo obiettivi (lavoro 5, decisioni di Ignazio 14/09): 12 obiettivi, raggruppati come le 4 schede
  const CAMPI_OBIETTIVI = [
    // dal 01/10 in cima il risultato che si vuole ottenere: il VPG, poi il tuo VPP e le sue parti; in Azione i nuovi iscritti, poi come ci si arriva (PM e contatti)
    ['Volume', '🔵', [['vpg', 'VPG', true], ['vpp', 'VPP', true], ['vpv', 'VP Clienti', true]]],
    // Nuovi Iscritti è il totale e Iscritti personali «di cui» (01/10), quindi viene prima
    ['Azione', '🟠', [['sponsor_gruppo', 'Nuovi Iscritti'], ['sponsor_personali', 'Iscritti personali'], ['pm', 'PM'], ['contatti', 'Contatti']]],
    // dal 01/10 la squadra: le colonne della tabella dei Segni Vitali del Manuale che mancavano (4 campi nuovi in obiettivi_mese, facoltativi)
    ['Squadra', '⚪', [['linee_bonus', 'Linee riceventi Bonus'], ['planner', '15 Planner'], ['prime_linee', 'Prime linee'], ['totale_gruppo', 'Totale gruppo']]],
    ['Segni Vitali N21', '🟢', [['bbs', 'BBS'], ['wes', 'WES'], ['cep', 'CEP']]],
    ['Crescita', '🟣', [['tracce', 'Tracce audio'], ['pagine', 'Pagine libro']]],
  ];
  // Tutti i campi del foglio, nell'ordine dei gruppi: i 12 obiettivi delle schede e i 4 della squadra
  const CHIAVI_FOGLIO = CAMPI_OBIETTIVI.flatMap(g => g[2].map(c => c[0]));
  const CRESCITE = [0, 5, 10, 20, 30, 40, 50];   // scelte della barra (decisione di Ignazio 14/09), si parte da 10
  const SOGLIA_AMBIZIOSO = 20;                // sopra: «Obiettivo ambizioso: parlane con il tuo upline»
  const NOMI_MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
  const MESI = ['GEN', 'FEB', 'MAR', 'APR', 'MAG', 'GIU', 'LUG', 'AGO', 'SET', 'OTT', 'NOV', 'DIC'];

  const n = v => (v == null || v === '' ? 0 : Number(v));
  const primoDelMese = iso => iso.slice(0, 7) + '-01';
  function meseSpostato(mese, delta) {
    const [a, m] = mese.split('-').map(Number);
    const d = new Date(Date.UTC(a, m - 1 + delta, 1));
    return d.toISOString().slice(0, 10);
  }
  // Giorni rimasti nel mese, oggi compreso (Glide: DayValidi)
  function giorniRimasti(oggi) {
    const [a, m, g] = oggi.split('-').map(Number);
    return new Date(Date.UTC(a, m, 0)).getUTCDate() - g + 1;
  }

  // Primo GIORNO in cui i VP Clienti vengono dalle vendite registrate invece che dal Check (cantiere 26 lavoro 5, Ignazio 18/09).
  // Da questo giorno il Check del Giorno non li chiede: li mostra, con le vendite del giorno da toccare.
  // ⚠️ La stessa data è nelle viste `check_giorni_conti` e `check_mesi` (migrazione 20260918113000): si cambiano insieme.
  const INIZIO_VENDITE = '2026-09-18';
  const INIZIO_TRACCE_PERCORSO = '2026-09-22';   // cantiere 40 lavoro 6: la traccia segnata «ascoltata» nel percorso conta nelle Tracce del Check (stessa data nella migrazione mio_percorso)
  const vpDalleVendite = giorno => !!giorno && giorno >= INIZIO_VENDITE;
  // Contatti e PM dal 14/09/2026 (nascita della v4) nascono dalle azioni registrate (cantiere 27, vista `azioni_conti`).
  // ⚠️ La stessa data è nella migrazione 20260918133500 (3 volte): si cambiano insieme.
  const INIZIO_AZIONI = '2026-09-14';
  const contattiDalleAzioni = giorno => !!giorno && giorno >= INIZIO_AZIONI;

  // Primo mese in cui BBS/WES/CEP vengono dalle persone invece che dai check (decisione di Ignazio 16/09)
  const INIZIO_PERSONE = '2026-09-01';

  // Da INIZIO_PERSONE a `finoA`: BBS/WES/CEP del mese = fotografia a fine mese (o a `oggi` se il mese è in corso).
  // segniAl(giorno) → { bbs, wes, cep } del gruppo (mappa.js → segniAl). Modifica `tot` sul posto.
  function applicaPersone(tot, finoA, oggi, segniAl) {
    if (!segniAl) return tot;
    for (let m = INIZIO_PERSONE; m <= finoA; m = meseSpostato(m, 1)) {
      const fine = new Date(Date.parse(meseSpostato(m, 1) + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);
      const s = segniAl(fine < oggi ? fine : oggi);
      tot[m] = { ...(tot[m] || {}), bbs: s.bbs, wes: s.wes, cep: s.cep };
    }
    return tot;
  }

  // Totale di BBS/WES/CEP per ogni mese: partenza + check. Partenza vuota = totale del mese precedente (decisione 6).
  function totaliMesi(checkMesi, obiettivi, finoA) {
    const perMese = {};
    for (const c of checkMesi) perMese[c.mese] = c;
    const ob = {};
    for (const o of obiettivi) ob[o.mese] = o;
    const mesi = [...Object.keys(perMese), ...Object.keys(ob)].sort();
    const tot = {};
    if (!mesi.length) return tot;
    let prec = { bbs: 0, wes: 0, cep: 0 };
    for (let mese = mesi[0]; mese <= finoA; mese = meseSpostato(mese, 1)) {
      const o = ob[mese] || {}, c = perMese[mese] || {};
      const t = {};
      for (const k of ['bbs', 'wes', 'cep']) {
        const partenza = o[k + '_partenza'] != null ? n(o[k + '_partenza']) : prec[k];
        t[k] = partenza + n(c[k]);
        t[k + '_partenza'] = partenza;
      }
      tot[mese] = t;
      prec = t;
    }
    return tot;
  }

  // Partner Select «Tutti» (cantiere 15): somma dei mesi di più partner. checkMesi e obiettivi hanno `user_id`.
  // Le partenze di BBS/WES/CEP si calcolano per ogni partner e si sommano già scritte: la catena di chi non ha
  // la partenza salvata non si mescola con quella di chi ce l'ha. Restituisce { checkMesi, obiettivi } come per un partner.
  // VPP e VPG del file Amway sono del CODICE, non della persona: marito e moglie (stesso `partner_id`) hanno lo stesso numero
  // su tutti e due gli account e si contano una volta sola. `partnerDi` = { user_id: partner_id } (facoltativo).
  const CAMPI_AMWAY = ['vpp_amway', 'vpg_amway'];
  const CAMPI_SOMMA_OB = [...OBIETTIVI];
  function unisciPartner(checkMesi, obiettivi, finoA, partnerDi) {
    const cm = {}, ob = {}, amway = {};
    const riga = (dove, mese) => dove[mese] || (dove[mese] = { mese });
    for (const c of checkMesi) {
      const r = riga(cm, c.mese);
      for (const [k, v] of Object.entries(c)) {
        if (k === 'mese' || k === 'user_id') continue;
        if (k === 'ultimo_check') { if (v && (!r[k] || v > r[k])) r[k] = v; continue; }
        r[k] = n(r[k]) + n(v);
      }
    }
    for (const o of obiettivi) {
      const r = riga(ob, o.mese);
      for (const k of CAMPI_SOMMA_OB) if (o[k] != null && o[k] !== '') r[k] = n(r[k]) + n(o[k]);
      const codice = (partnerDi && partnerDi[o.user_id]) || o.user_id;
      for (const k of CAMPI_AMWAY) {
        if (o[k] == null || o[k] === '') continue;
        const chiave = o.mese + '|' + k + '|' + codice;
        if (!(chiave in amway)) { amway[chiave] = n(o[k]); r[k] = n(r[k]) + n(o[k]); }
      }
    }
    const utenti = new Set([...checkMesi, ...obiettivi].map(x => x.user_id));
    for (const u of utenti) {
      const tot = totaliMesi(checkMesi.filter(x => x.user_id === u), obiettivi.filter(x => x.user_id === u), finoA);
      for (const [mese, t] of Object.entries(tot)) {
        const r = riga(ob, mese);
        for (const k of ['bbs', 'wes', 'cep']) r[k + '_partenza'] = n(r[k + '_partenza']) + t[k + '_partenza'];
      }
    }
    return { checkMesi: Object.values(cm), obiettivi: Object.values(ob) };
  }

  // Check giornalieri → somme per partner e mese (come la vista check_mesi), per unisciPartner nel Check
  function mesiDaGiorni(giorni, campi) {
    const perChiave = {};
    for (const g of giorni) {
      const mese = g.data.slice(0, 8) + '01', chiave = g.user_id + mese;
      const r = perChiave[chiave] || (perChiave[chiave] = { user_id: g.user_id, mese });
      for (const k of campi) r[k] = n(r[k]) + n(g[k]);
    }
    return Object.values(perChiave);
  }

  const formato = (v, decimali) => Number(v).toLocaleString('it-IT', { minimumFractionDigits: decimali || 0, maximumFractionDigits: decimali || 0 });
  const formatoLibero = v => Number(v).toLocaleString('it-IT', { maximumFractionDigits: 2 });

  // Un riquadro: numero, %, quanto manca, quanto serve al giorno; oltre l'obiettivo complimento + nuovo traguardo
  function riquadro(def, numero, obiettivo, giorni, indice) {
    const r = { titolo: def.titolo, campo: def.obiettivo, numero: formato(numero, def.decimali), righe: [], raggiunto: false, senzaGiorno: !!def.senzaGiorno };   // `campo` = la colonna degli obiettivi (per accostare il mese scorso)
    if (!n(obiettivo)) { r.righe = ['Obiettivo da impostare']; r.senzaObiettivo = true; return r; }
    const perc = numero / obiettivo * 100;
    const manca = obiettivo - numero;
    r.percentuale = Math.min(perc, 100);
    r.obiettivoTxt = formatoLibero(obiettivo);   // per la vista a righe («900 su 2.400, ne mancano 1.500, 89 al giorno»)
    if (manca > 0) { r.mancaTxt = formatoLibero(Math.round(manca * 100) / 100); r.alGiorno = manca / giorni; r.manca = manca; }
    r.prossimo = formatoLibero(Math.ceil(Number((obiettivo * AUMENTO).toFixed(6))));
    r.righe.push(formato(perc, 1) + '%');
    if (manca > 0) {
      r.righe.push(formato(manca, def.decimali) + ' per obiettivo');
      if (!def.senzaGiorno) r.righe.push(formatoLibero(manca / giorni) + '/giorno');
    } else {
      r.raggiunto = true;
      r.complimento = COMPLIMENTI[indice % COMPLIMENTI.length];
      r.righe.push(`${r.complimento} Prossimo traguardo: ${formato(Math.ceil(Number((obiettivo * AUMENTO).toFixed(6))), def.decimali)}`);
    }
    return r;
  }

  // «Quanto al giorno» (Ignazio 01/10: conta quello che si fa ogni giorno, non la percentuale): da 1 in su «89 al giorno» (arrotondato in su, per arrivarci);
  // sotto 1 «1 ogni 3 giorni» (arrotondato in giù, per arrivarci). `a` = quanto serve al giorno.
  function alGiornoTesto(a) {
    if (!(a > 0)) return '';
    if (a >= 1) return `${formatoLibero(Math.ceil(a - 1e-9))} al giorno`;
    const ogni = Math.floor(1 / a + 1e-9);
    return ogni <= 1 ? '1 al giorno' : `1 ogni ${ogni} giorni`;
  }
  // Una riga della vista «Il mio mese»: il numero grande (quanto al giorno, o «ne mancano N» dove non si fa ogni giorno), a sinistra «900 su 2.400»,
  // a destra quanto manca. Obiettivo non scritto: solo il numero e «Obiettivo da impostare». Raggiunto: «Raggiunto» e il prossimo traguardo.
  function sintesiRiquadro(r) {
    if (r.senzaObiettivo) return { grande: '', sx: r.numero, dx: 'Obiettivo da impostare', stato: 'senza' };
    if (r.raggiunto) return { grande: 'Raggiunto', sx: `${r.numero} su ${r.obiettivoTxt}`, dx: `Prossimo traguardo: ${r.prossimo}`, stato: 'ok' };
    const ne = `ne ${r.manca === 1 ? 'manca' : 'mancano'} ${r.mancaTxt}`;
    if (r.senzaGiorno) return { grande: ne, sx: `${r.numero} su ${r.obiettivoTxt}`, dx: '', stato: 'manca' };
    return { grande: alGiornoTesto(r.alGiorno), sx: `${r.numero} su ${r.obiettivoTxt}`, dx: ne, stato: 'manca' };
  }
  // La riga della sezione chiusa: il suo primo numero («VPG 89 al giorno», «Prime linee 3 su 8», «Contatti 4»)
  function riassuntoScheda(scheda) {
    const r = (scheda.riquadri || [])[0];
    if (!r) return '';
    if (r.senzaObiettivo) return `${r.titolo} ${r.numero}`;
    if (r.raggiunto) return `${r.titolo} raggiunto`;
    return `${r.titolo} ${r.senzaGiorno ? `${r.numero} su ${r.obiettivoTxt}` : alGiornoTesto(r.alGiorno)}`;
  }

  // Tutto quello che serve alla Dashboard per il mese di `oggi`
  function calcola({ checkMesi, obiettivi, oggi, segniAl, squadraAl }) {
    const mese = primoDelMese(oggi);
    const giorni = giorniRimasti(oggi);
    const c = checkMesi.find(x => x.mese === mese) || {};
    const o = obiettivi.find(x => x.mese === mese) || null;
    const tot = applicaPersone(totaliMesi(checkMesi, obiettivi, mese), mese, oggi, segniAl);
    let i = 0;
    const schede = SCHEDE.filter(s => !s.soloConSquadra || squadraAl).map(s => ({ ...s, riquadri: s.riquadri.map(def => {
      const [fonte, campo] = def.da.split(':');
      const numero = fonte === 'check' ? n(c[campo]) : fonte === 'amway' ? n(o && o[campo]) : fonte === 'sq' ? n(squadraAl && squadraAl[campo]) : n((tot[mese] || {})[campo]);
      return riquadro({ ...def, senzaGiorno: s.senzaGiorno }, numero, o && o[def.obiettivo], giorni, i++);
    }) }));
    const ultimo = checkMesi.reduce((m, x) => (x.ultimo_check && (!m || x.ultimo_check > m) ? x.ultimo_check : m), null);
    return {
      mese, giorni, schede,
      obiettiviMancanti: !haObiettivi(o),
      ultimoCheck: ultimo,
      segniVitali: segniVitali(checkMesi, tot, mese),
    };
  }

  // 12 mesi fino a quello in corso: Contatti · PM · BBS · WES · CEP (tot), più la riga dei totali
  function segniVitali(checkMesi, tot, mese) {
    const righe = [];
    for (let k = 11; k >= 0; k--) {
      const m = meseSpostato(mese, -k);
      const c = checkMesi.find(x => x.mese === m) || {};
      const t = tot[m] || { bbs: 0, wes: 0, cep: 0 };
      const [a, mm] = m.split('-');
      righe.push({ mese: m, etichetta: MESI[Number(mm) - 1], anno: a.slice(2),
        contatti: n(c.contatti), pm: n(c.pm), bbs: t.bbs, wes: t.wes, cep: t.cep });
    }
    const somma = k => righe.reduce((s, r) => s + r[k], 0);
    const record = k => righe.reduce((best, r) => (r[k] >= best.valore ? { valore: r[k], mese: `${r.etichetta} ${r.anno}` } : best), { valore: 0, mese: '' });
    const massimi = {};
    for (const k of ['contatti', 'pm', 'bbs', 'wes', 'cep']) massimi[k] = Math.max(0, ...righe.map(r => r[k]));
    return {
      righe, massimi,
      totali: {
        contatti: { valore: somma('contatti'), sotto: '~' + formato(somma('contatti') / 12, 1) + '/mese' },
        pm: { valore: somma('pm'), sotto: '~' + formato(somma('pm') / 12, 1) + '/mese' },
        bbs: { valore: record('bbs').valore, sotto: 'record ' + record('bbs').mese },
        wes: { valore: record('wes').valore, sotto: 'record ' + record('wes').mese },
        cep: { valore: record('cep').valore, sotto: 'record ' + record('cep').mese },
      },
    };
  }

  // Un numero + `percento`%, arrotondato in su (la barra della crescita, sia sugli obiettivi sia sui risultati)
  // (0% = il numero com'è: la barra parte da zero, 01/10)
  const aumenta = (v, percento) => (percento ? Math.ceil(Number((v * (1 + percento / 100)).toFixed(6))) : v);

  // Da dove vengono i punti del gruppo che non sono i tuoi (Ignazio 01/10: «gli altri 100 da dove vengono?»): VPG meno VPP. Ogni nuovo iscritto porta
  // VP_NUOVO_ISCRITTO punti (l'esempio del 3%: 200 = 100 consumo + 50 clienti + 1 nuovo iscritto a 50 VP); il resto viene dalle linee (salendo di livello
  // il gruppo che c'è pesa sempre di più). Se il partner ha scritto «Le tue linee» (`vpLinee` = la somma dei loro VP) il resto è quello che le linee
  // portano e `restano` sono i punti ancora da trovare; senza linee scritte tutto il resto è «dalle linee già attive». Null se il VPG non supera il VPP.
  const VP_NUOVO_ISCRITTO = 50;
  function ripartoGruppo(vpg, vpp, nuoviIscritti, vpLinee) {
    const altri = Math.round((n(vpg) - n(vpp)) * 100) / 100;
    if (!(n(vpg) > 0 && n(vpp) > 0) || altri <= 0) return null;
    const nuovi = Math.max(0, Math.floor(n(nuoviIscritti)));
    const daNuovi = Math.min(altri, nuovi * VP_NUOVO_ISCRITTO);
    const resto = Math.round((altri - daNuovi) * 100) / 100;
    const conLinee = n(vpLinee) > 0;
    const daLinee = conLinee ? Math.min(resto, n(vpLinee)) : resto;
    return { altri, nuovi, daNuovi, daLinee: Math.round(daLinee * 100) / 100, restano: Math.round((resto - daLinee) * 100) / 100, conLinee };
  }

  // «Risultati di <mese>» dal file Amway (Ignazio 01/10: Nuovi Iscritti e Squadra restavano vuoti perché il Check non li aveva): per il partner `pid`, nel `mese`
  // (aaaamm), cosa dice il file Amway — `squadra` (partner_id, sponsor_id, data_ingresso) · `volumi` (partner_id, mese, vpp, bonus, dimensioni_gruppo) · `pm`
  // (la lettura `pm_del_ramo`: partner_id, user_id, mese, pm). Stesso conto della pagina Check: entrati nel mese (personali = prime linee, gruppo = tutto il
  // ramo sotto di sé), prime linee (tutte, entrate entro il mese: nota 136), linee riceventi Bonus (prime linee con almeno il 3%, anche senza VPP: nota 062), totale gruppo, 15 Planner. Null senza codice Amway o senza squadra;
  // un valore non conosciuto è null (casella vuota), mai 0 inventato.
  function risultatiAmway({ squadra, volumi, pm, pid, mese }) {
    if (!pid || !Array.isArray(squadra) || !squadra.some(p => p.partner_id === pid)) return null;
    const ym = String(mese).slice(0, 4) + '-' + String(mese).slice(4, 6);
    const figli = new Map();
    for (const p of squadra) { if (!figli.has(p.sponsor_id)) figli.set(p.sponsor_id, []); figli.get(p.sponsor_id).push(p.partner_id); }
    const ramo = new Set(), pila = [pid];
    while (pila.length) for (const f of figli.get(pila.pop()) || []) if (f !== pid && !ramo.has(f)) { ramo.add(f); pila.push(f); }
    const entrato = p => String(p.data_ingresso || '').slice(0, 7) === ym;
    const vol = new Map((volumi || []).filter(v => v.mese === mese).map(v => [v.partner_id, v]));
    const linee = squadra.filter(p => p.sponsor_id === pid && p.partner_id !== pid);
    const io = vol.get(pid) || null;
    return {
      sponsor_personali: linee.filter(entrato).length,
      sponsor_gruppo: squadra.filter(p => ramo.has(p.partner_id) && entrato(p)).length,
      prime_linee: io ? linee.filter(p => String(p.data_ingresso || '').slice(0, 7) <= ym).length : null,   // nota 136: tutte, non solo le attive
      linee_bonus: io ? linee.filter(p => n((vol.get(p.partner_id) || {}).bonus) >= 3).length : null,   // nota Pagine 062: conta la percentuale della squadra, non i VP personali
      totale_gruppo: io && io.dimensioni_gruppo != null ? n(io.dimensioni_gruppo) : null,
      planner: Array.isArray(pm) ? new Set(pm.filter(x => x.mese === mese && ramo.has(x.partner_id) && n(x.pm) >= 15).map(x => x.user_id)).size : null,
    };
  }

  // «Porta le mie prime linee» (Ignazio 01/10): dal file Amway (`squadra`: partner_id, sponsor_id, nome · `volumi_mese`: partner_id, mese, vpg) le prime linee
  // di `pid`, ognuna col VPG che aveva nel `mese` (aaaamm), arrotondato: sono i punti che quella linea porta al tuo gruppo. Solo le linee di chi guarda.
  function lineeDaSquadra(squadra, volumi, pid, mese) {
    if (!pid) return [];
    const vpg = new Map((volumi || []).filter(v => v.mese === mese).map(v => [v.partner_id, n(v.vpg)]));
    return (squadra || []).filter(p => p.sponsor_id === pid && p.partner_id !== pid)
      .map(p => ({ partner_id: p.partner_id, nome: p.nome, vp: Math.round(vpg.get(p.partner_id) || 0) }))
      .sort((x, y) => y.vp - x.vp || String(x.nome).localeCompare(String(y.nome), 'it'));
  }

  // Come ci si arriva (Ignazio 01/10): dagli iscritti ai PM e ai contatti. Valori di PARTENZA, uguali per tutti: in media 1 PM ogni 5 contatti e 1 iscritto
  // personale ogni 5 PM; lo stesso per un nome scritto solo nel gruppo (senza iscritti personali scritti si parte dai nuovi iscritti). Dopo (passo 3 bis) lo
  // storico di ogni partner li correggerà da solo. `pmScritti` = i PM che il partner ha già scritto: i contatti si calcolano su quelli.
  const CONTATTI_PER_PM = 5, PM_PER_ISCRITTO = 5;
  // Passo 3 bis (Ignazio 01/10: «già da ora, per capire l'efficacia delle persone e tarare il Training su quello che succede davvero»): i due rapporti diventano
  // personali. Si parte dal valore di partenza e ci si sposta verso il rapporto vero del partner (Check e azioni degli ultimi 6 mesi) tanto più quanto lo
  // storico è abbondante: peso = PM fatti / 20 per i contatti per PM, iscritti personali / 5 per i PM per iscritto, al massimo 1. Senza dati resta il valore di partenza.
  const MESI_STORICO = 6, PM_PER_FIDARSI = 20, ISCRITTI_PER_FIDARSI = 5;
  // Le somme di contatti, PM e iscritti personali negli ultimi 6 mesi (fino a `mese`): le usano i rapporti del foglio e la vista «Efficacia»
  function sommeStorico(checkMesi, mese) {
    const da = meseSpostato(mese, -(MESI_STORICO - 1));
    const m = (checkMesi || []).filter(x => x.mese >= da && x.mese <= mese);
    const somma = k => m.reduce((t, x) => t + n(x[k]), 0);
    return { contatti: somma('contatti'), pm: somma('pm'), iscritti: somma('sponsor_personali') };
  }
  // «Efficacia» (Ignazio 01/10, per tarare il Training su quello che succede davvero): quanti contatti servono per un PM e quanti PM per un iscritto personale,
  // veri, negli ultimi 6 mesi. Valgono per un partner o, con le righe di tutti, per la media del gruppo. Null dove manca il denominatore.
  function efficaciaDi(checkMesi, mese) {
    const { contatti, pm, iscritti } = sommeStorico(checkMesi, mese);
    return { contatti, pm, iscritti, contattiPerPm: pm > 0 && contatti > 0 ? contatti / pm : null, pmPerIscritto: iscritti > 0 && pm > 0 ? pm / iscritti : null };
  }
  function rapportiDalloStorico(checkMesi, mese) {
    const { contatti: c, pm, iscritti: isc } = sommeStorico(checkMesi, mese);
    const rapporto = (base, vero, dati, soglia) => { const peso = Math.min(1, dati / soglia); return { valore: base * (1 - peso) + vero * peso, peso, vero, dati }; };
    return {
      contattiPerPm: pm > 0 && c > 0 ? rapporto(CONTATTI_PER_PM, c / pm, pm, PM_PER_FIDARSI) : null,
      pmPerIscritto: isc > 0 && pm > 0 ? rapporto(PM_PER_ISCRITTO, pm / isc, isc, ISCRITTI_PER_FIDARSI) : null,
    };
  }
  const fonteRapporto = r => (!r || r.peso <= 0 ? 'partenza' : r.peso >= 1 ? 'storico' : 'misto');
  const interoRapporto = r => (r ? Math.max(1, Math.round(r.valore)) : null);
  // `pmScritti` = i PM che il partner ha già scritto: i contatti si calcolano su quelli. `rapporti` = `rapportiDalloStorico` (facoltativo)
  function percorsoAzione(iscrittiPersonali, nuoviIscritti, pmScritti, rapporti) {
    const personali = Math.max(0, Math.floor(n(iscrittiPersonali))), nuovi = Math.max(0, Math.floor(n(nuoviIscritti)));
    const iscritti = personali || nuovi;
    if (!iscritti) return null;
    const rp = rapporti && rapporti.pmPerIscritto, rc = rapporti && rapporti.contattiPerPm;
    const rapportoPm = interoRapporto(rp) || PM_PER_ISCRITTO, rapportoContatti = interoRapporto(rc) || CONTATTI_PER_PM;
    const pm = iscritti * rapportoPm, pmBase = n(pmScritti) > 0 ? n(pmScritti) : pm;
    return { iscritti, personali: !!personali, pm, contatti: Math.ceil(pmBase * rapportoContatti), perPm: !!(n(pmScritti) > 0),
      rapportoPm, rapportoContatti, fontePm: fonteRapporto(rp), fonteContatti: fonteRapporto(rc) };
  }

  // Per chi sta sopra (Ignazio 01/10, «Obiettivi mensili dei partner»): gli obiettivi del mese di chi gli sta sotto, in sola lettura. `obiettivi` e `linee` sono
  // quelli di `obiettivi_del_ramo()` (il database dà già solo il ramo di chi chiede), `squadra` la mappa Amway (nome e sponsor), `volumi` il VPG di adesso.
  // Restano le persone SOTTO `radice` (mai lei, mai un'altra linea) che hanno scritto almeno un obiettivo; prima le dirette, poi per nome.
  function obiettiviDelTeam({ obiettivi, linee, squadra, volumi, radice, mese }) {
    if (!radice) return [];
    const nomi = new Map((squadra || []).map(p => [p.partner_id, p]));
    const sotto = new Set(), coda = [radice];
    while (coda.length) {
      const su = coda.shift();
      for (const p of squadra || []) if (p.sponsor_id === su && p.partner_id !== radice && !sotto.has(p.partner_id)) { sotto.add(p.partner_id); coda.push(p.partner_id); }
    }
    const ora = new Map((volumi || []).filter(v => v.mese === mese).map(v => [v.partner_id, n(v.vpg)]));
    return (obiettivi || []).filter(o => sotto.has(o.partner_id) && haObiettivi(o))
      .map(o => {
        const p = nomi.get(o.partner_id) || {}, sp = nomi.get(p.sponsor_id) || {};
        return { partner_id: o.partner_id, nome: p.nome || '', sponsor_id: p.sponsor_id || null, sponsor_nome: sp.nome || '', diretto: p.sponsor_id === radice,
          valori: Object.fromEntries(CHIAVI_FOGLIO.map(k => [k, n(o[k])])), vpgOra: ora.has(o.partner_id) ? ora.get(o.partner_id) : null,
          linee: (linee || []).filter(l => l.partner_utente === o.partner_id).map(l => ({ nome: l.nome, vp: n(l.vp) })) };
      })
      .sort((x, y) => (y.diretto - x.diretto) || String(x.nome).localeCompare(String(y.nome), 'it'));
  }

  // Le parole per il mese scorso (Ignazio 04/10, «parole e soglie perfette»; mai «mancato»): Raggiunto (100% o più, «Superato» se oltre) ·
  // Quasi (dall'80%) · A metà strada (dal 50%) · Lontano (sotto il 50%). Torna { parola, livello }: livello per il colore (ok · quasi · meta · lontano).
  function parolaRisultato(fatto, obiettivo) {
    const f = n(fatto), o = n(obiettivo);
    if (!(o > 0)) return { parola: '', livello: 'senza' };
    const r = f / o;
    if (r >= 1) return { parola: f > o ? 'Superato' : 'Raggiunto', livello: 'ok' };
    if (r >= 0.8) return { parola: 'Quasi', livello: 'quasi' };
    if (r >= 0.5) return { parola: 'A metà strada', livello: 'meta' };
    return { parola: 'Lontano', livello: 'lontano' };
  }
  // Confronto obiettivo-risultato di un mese (Ignazio 01/10, «a fine mese»): per ogni obiettivo scritto, quanto si è fatto davvero. `risultati` = `risultatiMese`
  // (Check, file Amway, persone), `amway` = `risultatiAmway` di quel mese (iscritti, prime linee, linee riceventi Bonus, totale gruppo, 15 Planner): per gli iscritti vale
  // il più alto dei due, per le quattro della squadra conta il file Amway (stessa unione della scelta «Risultati» del foglio). Null se quel mese non ha obiettivi.
  function confrontoMese({ obiettivo, risultati, amway }) {
    if (!obiettivo || !haObiettivi(obiettivo)) return null;
    const ris = { ...(risultati || {}) };
    if (amway) {
      for (const k of ['sponsor_personali', 'sponsor_gruppo']) ris[k] = Math.max(n(ris[k]), n(amway[k]));
      for (const k of ['prime_linee', 'linee_bonus', 'totale_gruppo', 'planner']) ris[k] = n(amway[k]);
    }
    const gruppi = [];
    for (const [nome, pallino, campi] of CAMPI_OBIETTIVI) {
      const righe = [];
      for (const [k, etichetta] of campi) {
        const ob = n(obiettivo[k]);
        if (!(ob > 0)) continue;
        const fatto = n(ris[k]);
        righe.push({ k, etichetta, obiettivo: ob, fatto, perc: Math.round(fatto / ob * 100), raggiunto: fatto >= ob, ...parolaRisultato(fatto, ob) });
      }
      if (righe.length) gruppi.push({ nome, pallino, righe });
    }
    const tutte = gruppi.flatMap(g => g.righe);
    return { gruppi, totali: tutte.length, raggiunti: tutte.filter(r => r.raggiunto).length };
  }

  // Chi del ramo ha acceso l'app ma non ha ancora scritto gli obiettivi del mese (`utenti` di `obiettivi_del_ramo()`): chi ha più bisogno di una mano.
  // `scritti` = i partner già nell'elenco di `obiettiviDelTeam`; stessa regola: solo sotto `radice`, mai lei né un'altra linea.
  function senzaObiettivi({ utenti, squadra, scritti, radice }) {
    if (!radice) return [];
    const nomi = new Map((squadra || []).map(p => [p.partner_id, p]));
    const sotto = new Set(), coda = [radice];
    while (coda.length) {
      const su = coda.shift();
      for (const p of squadra || []) if (p.sponsor_id === su && p.partner_id !== radice && !sotto.has(p.partner_id)) { sotto.add(p.partner_id); coda.push(p.partner_id); }
    }
    const fatti = new Set(scritti || []);
    return [...new Set(utenti || [])].filter(id => sotto.has(id) && !fatti.has(id)).map(id => {
      const p = nomi.get(id) || {}, sp = nomi.get(p.sponsor_id) || {};
      return { partner_id: id, nome: p.nome || '', sponsor_nome: sp.nome || '', diretto: p.sponsor_id === radice };
    }).sort((x, y) => (y.diretto - x.diretto) || String(x.nome).localeCompare(String(y.nome), 'it'));
  }

  const haObiettivi = o => !!o && OBIETTIVI.some(k => n(o[k]) > 0);

  // Valori con cui si apre il modulo obiettivi del mese.
  // modo 'attuali': quelli già salvati nel mese, se ci sono, altrimenti come il mese scorso · 'uguale': come l'ultimo mese
  // con obiettivi · 'crescita': quelli + `percento`% arrotondati in su. Nessun mese precedente: campi vuoti (decisione A).
  function propostaObiettivi(obiettivi, mese, modo, percento) {
    const attuale = obiettivi.find(o => o.mese === mese);
    const prima = obiettivi.filter(o => o.mese < mese && haObiettivi(o)).sort((a, b) => (a.mese < b.mese ? 1 : -1))[0] || null;
    const base = modo === 'attuali' && haObiettivi(attuale) ? attuale : prima;
    const valori = {};
    for (const k of CHIAVI_FOGLIO) {
      const v = base && base[k] != null && base[k] !== '' ? Number(base[k]) : null;
      valori[k] = v == null ? '' : modo === 'crescita' ? aumenta(v, percento) : v;
    }
    return { valori, mesePrima: prima ? prima.mese : null };
  }

  // Risultati di un mese, uno per ogni obiettivo del modulo (stessa origine dei riquadri delle schede: Check del mese, file
  // Amway, BBS/WES/CEP delle persone; in più Iscritti personali, che ha il suo campo nel Check). Serve alla scelta «Risultati di
  // <mese>» del modulo obiettivi. Restituisce { vpp, … , pagine } (0 dove non c'è niente) o null se il mese non ha nessun risultato.
  function risultatiMese({ checkMesi, obiettivi, mese, oggi, segniAl }) {
    const c = checkMesi.find(x => x.mese === mese) || {};
    const o = obiettivi.find(x => x.mese === mese) || {};
    const tot = applicaPersone(totaliMesi(checkMesi, obiettivi, mese), mese, oggi, segniAl)[mese] || {};
    const da = { sponsor_personali: 'check:sponsor_personali' };
    for (const sc of SCHEDE) for (const r of sc.riquadri) da[r.obiettivo] = r.da;
    const ris = {};
    for (const k of OBIETTIVI) {
      const [fonte, campo] = (da[k] || '').split(':');
      ris[k] = n(fonte === 'check' ? c[campo] : fonte === 'amway' ? o[campo] : tot[campo]);
    }
    return OBIETTIVI.some(k => ris[k] > 0) ? ris : null;
  }

  function nomeMese(mese) { return NOMI_MESI[Number(mese.slice(5, 7)) - 1]; }

  // Controllo del modulo obiettivi: numeri ≥ 0 (interi, VP con decimali), almeno uno maggiore di zero.
  // Restituisce { errore } oppure { valori } pronti da salvare (vuoto = null).
  function validaObiettivi(v) {
    const valori = {};
    for (const [, , campi] of CAMPI_OBIETTIVI) {
      for (const [k, etichetta, decimale] of campi) {
        const s = String(v[k] ?? '').trim().replace(',', '.');
        if (s === '') { valori[k] = null; continue; }
        const x = Number(s);
        if (!Number.isFinite(x) || x < 0 || (!decimale && !Number.isInteger(x))) return { errore: `Numero non valido: ${etichetta}.` };
        valori[k] = x;
      }
    }
    if (!OBIETTIVI.some(k => valori[k] > 0)) return { errore: 'Scrivi almeno un obiettivo.' };
    return { valori };
  }

  // Controllo del modulo Check: numeri obbligatori (CAMPI_CHECK), niente negativi, note al massimo 150
  function validaCheck(v) {
    if (!v.data) return 'Manca il giorno.';
    for (const [k, etichetta, , decimale] of CAMPI_CHECK) {
      const s = String(v[k] ?? '').trim().replace(',', '.');
      if (s === '') return `Manca: ${etichetta.replace(/^\S+\s/, '')}.`;
      const x = Number(s);
      if (!Number.isFinite(x) || x < 0 || (!decimale && !Number.isInteger(x))) return `Numero non valido: ${etichetta.replace(/^\S+\s/, '')}.`;
    }
    if ((v.note_libro || '').length > 150) return 'Note del libro: massimo 150 caratteri.';
    return null;
  }

  // L'abbonamento (cantiere 19) non c'è più: tolte le sue regole (stato, pagamento, abbonamento in comune; nota Pagine 086, Ignazio 24/10).

  // L'elenco unico di «Oggi» (verifica Dashboard T5, ordine deciso da Ignazio 22/10): prima ciò che è aperto da chiudere
  // (Conferme, Riordini, Dare Seguito), poi «Poi si contatta»: i nomi in coda e le telefonate scelte a mano insieme, queste con la
  // targhetta «Telefonata · scelta» (la coda «Telefonata»). Un conto solo «fatti N di M»: fatto = esito dato oggi (nota Azioni 030), `fatte` le righe chiuse oggi.
  // Le scelte non sono già in coda (MB21Coda.senzaScelte). La usa «Chi sento oggi?» (tappa 6); `dato` è la riga di partenza.
  const GRUPPI_OGGI = [
    { chiave: 'chiudere', titolo: 'Prima si chiude ciò che è aperto' },   // T6b: il titolo del disegno approvato da Ignazio
    { chiave: 'contattare', titolo: 'Poi si contatta (nomi in coda o scelte personali)' },
  ];
  function elencoOggi(conf, rio, ds, coda, scelte, fatte) {
    const nome = x => (x.contatti && x.contatti.nome) || x.nome || '';
    const riga = (motivo, gruppo, targhetta) => x => ({ motivo, gruppo, dato: x, id: x.id, contatto_id: x.contatto_id || (motivo === 'ds' || motivo === 'coda' ? x.id : null), nome: nome(x), targhetta });
    // nota Pagine 098 (Ignazio 26/10, «A»): chi ha un «Richiamare» per oggi (`richiamo` = l'ora, messo da caricaOggi) sta in cima, «Richiamare · alle 17:00»
    const richiamo = x => riga('coda', 'chiudere', `Richiamare · alle ${x.richiamo}`)(x);
    const righe = [
      ...(coda || []).filter(x => x.richiamo).map(richiamo),
      ...(conf || []).map(riga('conf', 'chiudere', 'Conferma')),
      ...(rio || []).map(riga('rio', 'chiudere', 'Riordino')),
      ...(ds || []).map(riga('ds', 'chiudere', 'Dare Seguito')),
      ...(coda || []).filter(x => !x.richiamo).map(riga('coda', 'contattare', 'Telefonata')),
      // nota Pagine 225: la targhetta secondo il modo (anche Messaggio e Di persona scelti senza orario); MB21Agenda.contattoDiModo, nel browser c'è sempre
      ...(scelte || []).map(x => riga('scelta', 'contattare', `${typeof MB21Agenda !== 'undefined' && MB21Agenda.contattoDiModo ? MB21Agenda.contattoDiModo(x.modalita).nome : 'Telefonata'} · scelta`)(x)),
    ];
    const fatti = (fatte || []).length, totale = fatti + righe.length;
    return {
      gruppi: GRUPPI_OGGI.map(g => ({ ...g, righe: righe.filter(x => x.gruppo === g.chiave) })).filter(g => g.righe.length),
      fatti, totale, conto: totale ? `fatti ${fatti} di ${totale}` : '',
    };
  }

  // La frase corta della tessera «Chi sento oggi?» in Home (tappa 8): «2 da chiudere · 5 da chiamare · fatti 2 di 9».
  function fraseElencoOggi(e) {
    const n = k => ((e.gruppi || []).find(g => g.chiave === k) || { righe: [] }).righe.length;
    return [n('chiudere') ? `${n('chiudere')} da chiudere` : '', n('contattare') ? `${n('contattare')} da chiamare` : '', e.fatti ? e.conto : ''].filter(Boolean).join(' · ');
  }

  // Nota Pagine 132, corretta dalla 133 (Ignazio 28/10: «i contatti del giorno ancora da fare, gli appuntamenti del giorno che ancora si devono svolgere,
  // se non è stato fatto training e se c'è ancora da chiudere il giorno di oggi nei check»; il PM passato senza esito: «No, solo fino all'appuntamento»).
  // Il numero sull'icona = quattro parti: (1) le righe ancora aperte dell'elenco di Oggi (`elenco` = elencoOggi), senza le Conferme degli appuntamenti
  // già contati al punto 2 e senza quelle con l'ora passata (ogni appuntamento si conta una volta sola); (2) i miei appuntamenti di oggi senza esito
  // (`appuntamenti` = [{ id, inizio }]) con l'inizio non ancora passato; (3) +1 se il Training di oggi non è fatto (`training` false; null = non si sa,
  // non conta); (4) +1 se il Check di oggi non è scritto (`check` false; null = non si sa). 0 = niente numero.
  function numeroApp({ elenco, appuntamenti, training = null, check = null, adesso = Date.now() } = {}) {
    const dopo = iso => !!iso && Date.parse(iso) > adesso;
    const app = (appuntamenti || []).filter(a => dopo(a.inizio)), contati = new Set((appuntamenti || []).map(a => a.id));
    const righe = ((elenco && elenco.gruppi) || []).flatMap(g => g.righe || [])
      .filter(r => r.motivo !== 'conf' || (!contati.has(r.id) && dopo((r.dato && (r.dato.quando || r.dato.inizio)) || '')));
    return righe.length + app.length + (training === false ? 1 : 0) + (check === false ? 1 : 0);
  }
  // il prossimo inizio fra gli appuntamenti ancora da svolgere (ms), per rifare il conto quando passa; null se non ce n'è
  const prossimoInizio = (appuntamenti, adesso = Date.now()) => {
    const t = (appuntamenti || []).map(a => Date.parse(a.inizio)).filter(x => x > adesso).sort((x, y) => x - y);
    return t.length ? t[0] : null;
  };

  // ── «La rotta»: la nuova «Oggi» (Ignazio 25/12/2026, proposta 1 «Sì, mi piace molto la 1»; la disegna pagina-rotta.js) ──
  // I quattro obiettivi del mese che si toccano: da dove viene il numero (`campo` del Check o del file Amway) e la colonna di obiettivi_mese.
  const METE = [
    { k: 'piani', nome: 'Piani', uno: 'Piano', campo: 'pm', obiettivo: 'pm' },
    { k: 'contatti', nome: 'Contatti', uno: 'contatto', campo: 'contatti', obiettivo: 'contatti' },
    { k: 'iscritti', nome: 'Iscritti', uno: 'iscritto', campo: 'sponsor_gruppo', obiettivo: 'sponsor_gruppo' },
    { k: 'punti', nome: 'Punti', uno: 'punto', campo: 'vpg_amway', obiettivo: 'vpg', amway: true },
  ];
  const giornoDelMese = iso => Number(iso.slice(8, 10));
  const giorniDelMese = iso => giorniRimasti(iso.slice(0, 8) + '01');
  // Lo stesso giorno del mese prima («2026-12-25» → «2026-11-25»; il 31 dove non c'è diventa l'ultimo giorno)
  function stessoGiornoPrima(oggi) {
    const mese = meseSpostato(oggi, -1);
    return mese.slice(0, 8) + String(Math.min(giornoDelMese(oggi), giorniDelMese(mese))).padStart(2, '0');
  }
  // I numeri della rotta: per ogni meta `v` (il valore del mese; null = non si sa ancora), `t` (l'obiettivo; null = da scegliere), `p` (il previsto a oggi:
  // l'obiettivo in proporzione ai giorni del mese passati, oggi compreso) e `prima` (il confronto col mese scorso: { giorno, v } lo stesso giorno; per i
  // Punti, che arrivano col file Amway una volta sola, { mese, v } tutto il mese; null = non c'è). `giorni` = la storia dei Check (CK.giorni), null se non letta.
  function rotta({ checkMesi, obiettivi, giorni, oggi }) {
    const mese = primoDelMese(oggi), meseP = meseSpostato(oggi, -1), finoA = stessoGiornoPrima(oggi);
    const c = (checkMesi || []).find(x => x.mese === mese) || {}, o = (obiettivi || []).find(x => x.mese === mese) || {}, oP = (obiettivi || []).find(x => x.mese === meseP) || {};
    const righeP = (giorni || []).filter(g => g.data >= meseP && g.data <= finoA), cera = (giorni || []).some(g => g.data < mese);
    return METE.map(m => {
      const v = m.amway ? (o[m.campo] == null ? null : Math.round(n(o[m.campo]))) : n(c[m.campo]);
      const t = n(o[m.obiettivo]) > 0 ? Math.round(n(o[m.obiettivo])) : null;
      const prima = m.amway ? (oP[m.campo] == null ? null : { mese: meseP, v: Math.round(n(oP[m.campo])) })
        : cera ? { giorno: finoA, v: righeP.reduce((s, g) => s + n(g[m.campo]), 0) } : null;
      return { k: m.k, nome: m.nome, uno: m.uno, v, t, p: t == null ? null : Math.round(t * giornoDelMese(oggi) / giorniDelMese(oggi)), prima };
    });
  }
  // Dove sono rispetto al previsto, in poche parole. `pianiOggi` = i Piani Marketing ancora da fare in agenda oggi (solo per la meta «Piani»).
  function fraseMeta(m, pianiOggi) {
    if (m.v == null || m.t == null) return '';
    const mancano = k => (k === 1 ? 'ne manca 1' : `ne mancano ${formato(k)}`);
    if (m.v >= m.t) return m.v > m.t ? `obiettivo superato di ${formato(m.v - m.t)}` : 'obiettivo raggiunto';
    if (m.v > m.p) return `sei ${formato(m.v - m.p)} più avanti`;
    if (m.v === m.p) return 'sei in linea';
    if (m.k === 'piani' && pianiOggi > 0 && m.v + pianiOggi >= m.p) return 'con l\'agenda di oggi ci arrivi';
    return mancano(m.p - m.v);
  }
  // La card in alto («Chi sentire adesso»): UNA riga dell'elenco di oggi (elencoOggi), quella che aiuta di più la meta toccata. Con Piani e Contatti
  // prima chi aspetta a un'ora («Richiamare · alle 17:00»), poi l'ordine della meta; con Iscritti e Punti prima l'ordine della meta. `saltate` = le chiavi «motivo|id» messe da parte con «Più tardi» o «Ignora».
  const ORDINE_META = {
    piani: [r => r.motivo === 'conf', r => r.motivo === 'ds', r => r.motivo === 'coda' && nuovoNome(r), r => r.motivo === 'scelta'],
    contatti: [r => r.motivo === 'coda' || r.motivo === 'scelta'],
    iscritti: [r => r.motivo === 'ds', r => r.motivo === 'conf', r => r.motivo === 'coda' && nuovoNome(r)],
    punti: [r => r.motivo === 'rio', r => categoriaRiga(r) === 'Cliente'],
  };
  const categoriaRiga = r => (r.dato && (r.dato.categoria || (r.dato.contatti && r.dato.contatti.categoria))) || '';
  const nuovoNome = r => !['Partner', 'Cliente'].includes(categoriaRiga(r));
  const chiaveRiga = r => `${r.motivo}|${r.id}`;
  function rigaDaProporre(elenco, meta, saltate) {
    const via = new Set(saltate || []), righe = ((elenco && elenco.gruppi) || []).flatMap(g => g.righe).filter(r => !via.has(chiaveRiga(r)));
    const alleOre = r => !!(r.dato && r.dato.richiamo), ordine = ORDINE_META[meta] || [];
    for (const f of ['iscritti', 'punti'].includes(meta) ? [...ordine, alleOre] : [alleOre, ...ordine]) { const r = righe.find(f); if (r) return r; }
    return righe[0] || null;
  }
  // Il contatto dei 7 giorni prima degli ultimi 7 (per «N più della settimana prima»); null se la storia non è letta o comincia dopo
  function settimanaPrima(giorni, da, a) {
    if (!giorni || !giorni.some(g => g.data <= da)) return null;
    return giorni.reduce((s, g) => s + (g.data >= da && g.data <= a ? n(g.contatti) : 0), 0);
  }

  // ── La rotta 2027 (Ignazio 28/12/2026): traguardo, settimana e «Da seguire». I dati arrivano da rotta_settimana(); qui solo parole e ordine ──
  const intero = v => Number(v).toLocaleString('it-IT', { useGrouping: 'always' });
  const giornoEsteso = iso => { const g = Number(iso.slice(8, 10)); return `${g === 1 ? "l'1" : g === 8 || g === 11 ? `l'${g}` : `il ${g}`} ${nomeMese(iso).toLowerCase()}`; };   // «il 31 dicembre», «l'8 gennaio»
  const delGiorno = iso => giornoEsteso(iso).replace(/^il /, 'del ').replace(/^l'/, "dell'");
  const piuGiorni = (iso, k) => new Date(Date.parse(iso + 'T12:00:00Z') + k * 86400000).toISOString().slice(0, 10);
  // «Verso il 12% · mancano N punti questo mese». `vpg` = l'obiettivo del mese, `amway` = i punti del file (null = il file del mese non c'è ancora),
  // `file` = il giorno del file, `gradino` = la percentuale di quell'obiettivo (MB21Check.gradinoDaVpg; null = un numero fuori dalla scala)
  function traguardo({ vpg, amway, file, gradino, oggi }) {
    if (!(n(vpg) > 0)) return { titolo: 'Il traguardo del mese', testo: 'si sceglie in Obiettivi del mese', sotto: '' };
    const titolo = gradino ? `Verso il ${gradino}%` : `Verso ${intero(Math.round(n(vpg)))} punti`;
    if (amway == null) return { titolo, testo: `manca il file Amway di ${nomeMese(oggi).toLowerCase()}`, sotto: '' };
    const manca = Math.ceil(n(vpg) - n(amway));
    return { titolo, testo: manca > 0 ? `${manca === 1 ? 'manca 1 punto' : `mancano ${intero(manca)} punti`} questo mese` : 'punti del mese raggiunti', sotto: file ? `Dal file Amway ${delGiorno(file)}` : '' };
  }
  // Le quattro righe della settimana; il tocco apre chi c'è dentro (vociSettimana)
  function righeSettimana({ obiettivi, conti }) {
    const riga = (k, nome, sotto) => {
      const v = n(conti[k]), t = n(obiettivi[k]), r = t - v;
      return { k, nome, v, t, sotto: sotto || '', resta: r > 1 ? `ne restano ${intero(r)}` : r === 1 ? 'ne resta 1' : r === 0 ? 'obiettivo raggiunto' : `${intero(-r)} in più` };
    };
    const ok = n(conti.risposto);
    return [riga('contatti', 'Contatti provati', n(conti.contatti) ? (ok === 1 ? '1 ha risposto' : `${intero(ok)} hanno risposto`) : ''), riga('piani', 'Piani fatti'),
      riga('colloqui', 'Colloqui con i partner'), riga('clienti', 'Clienti da sentire')];
  }
  // Chi c'è dentro a una riga della settimana (28/12/2026): le stesse regole dei conti di rotta_settimana() e di azioni_conti, sulle azioni della settimana.
  // `fatti` = una riga per persona, con quante volte; `fissati` = Piani o colloqui in agenda ancora da fare. `giornoDi` = il giorno di Roma di un istante
  function vociSettimana(k, azioni, { da, a, oggi, giornoDi }) {
    const senza = ['No Risposta', 'Telefono spento'], cat = x => x.categoria || '', g = x => (x.tipo_azione === 'Contatto' ? x.esito_il : giornoDi(x.inizio));
    const avvenuta = x => !!x.esito && !['Rimandato', 'No Show'].includes(x.esito) && !!g(x) && g(x) >= da && g(x) <= a && g(x) <= oggi;
    const colloquio = x => x.tipo_azione === 'Appuntamento' && cat(x) === 'Partner' && x.modalita !== 'Meeting/Evento';
    const REGOLE = {
      contatti: x => x.tipo_azione === 'Contatto' && !['Partner', 'Cliente'].includes(cat(x)),
      piani: x => x.tipo_azione === 'Piano Marketing' && ['Presentazione', 'Dare Seguito', 'Iscrizione', 'No BuonFine', 'Prodotti'].includes(x.esito),
      colloqui: x => colloquio(x) && x.esito !== 'c/Upline' && !(x.su_cosa || []).includes('c/Upline'),
      clienti: x => cat(x) === 'Cliente' && ['Contatto', 'Consulenza PRD'].includes(x.tipo_azione) && !senza.includes(x.esito),
    };
    const nome = x => (x.contatti && x.contatti.nome) || 'Senza nome', perPersona = new Map(), prima = (x, y) => Date.parse(x.inizio) - Date.parse(y.inizio);
    for (const x of (azioni || []).filter(x => avvenuta(x) && REGOLE[k](x)).sort((x, y) => (g(x) === g(y) ? prima(y, x) : g(x) < g(y) ? 1 : -1))) {
      const chi = x.contatto_id || x.id, gia = perPersona.get(chi);
      if (gia) gia.volte++; else perPersona.set(chi, { contatto_id: x.contatto_id || null, nome: nome(x), giorno: g(x), esito: x.esito, volte: 1 });
    }
    const fissati = !['piani', 'colloqui'].includes(k) ? [] : (azioni || []).filter(x => !x.esito && !x.completata && giornoDi(x.inizio) >= oggi && giornoDi(x.inizio) <= a && (k === 'piani' ? x.tipo_azione === 'Piano Marketing' : colloquio(x)))
      .sort(prima).map(x => ({ contatto_id: x.contatto_id || null, nome: nome(x), inizio: x.inizio }));
    return { fatti: [...perPersona.values()], fissati };
  }
  // «Clienti da sentire» (Ignazio 28/12/2026: «da oggi ai prossimi 90 giorni o quantomeno i primi 5»): `voci` = { contatto, giorno, … } delle telefonate in agenda.
  // Una riga per persona, la telefonata più vicina, in ordine di data. `vicini` = entro 90 giorni; `poi` = quelli che servono per arrivare a 5
  function clientiDaSentire(voci, fine) {
    const visti = new Set(), una = [...voci].sort((x, y) => (x.giorno < y.giorno ? -1 : x.giorno > y.giorno ? 1 : 0)).filter(x => !visti.has(x.contatto) && !!visti.add(x.contatto));
    const vicini = una.filter(x => x.giorno <= fine);
    return { vicini, poi: una.slice(vicini.length, Math.max(5, vicini.length)) };
  }
  // I clienti della settimana (piano vendite, Ignazio 28/12/2026): chi e in che ordine lo dice il database (clienti_settimana), qui le parole del motivo.
  // `quanti` = l'obiettivo della settimana, mai più di 5; chi è già sentito questa settimana (`sentiti`) toglie un posto
  function clientiProposti(voci, { quanti, sentiti, oggi }) {
    const fa = g => (g === 0 ? 'oggi' : g === 1 ? 'ieri' : `${g} giorni fa`), da = iso => Math.round((Date.parse(oggi) - Date.parse(iso)) / 86400000);
    const PAROLE = {
      riordino: x => { const g = -da(x.giorno); return `Il riordino ${g > 1 ? `è tra ${g} giorni` : g === 1 ? 'è domani' : g === 0 ? 'è oggi' : `era previsto ${fa(-g)}`}: ${x.cosa}.`; },
      comeva: x => `Ha il prodotto da ${da(x.giorno)} giorni: «Come ti trovi?»`,
      linea: x => `Ha solo ${x.cosa}: possibile un secondo prodotto.`,
      silenzio: x => { if (!x.giorno) return 'Nessun contatto segnato finora.'; const m = Math.round(da(x.giorno) / 30.44); return `Non vi sentite da ${m < 24 ? `${m} mesi` : `${Math.floor(m / 12)} anni`}.`; },
      interesse: x => `Non è ancora cliente. Interesse segnato nella scheda: ${x.cosa}.`,
      nopiano: x => `Ha detto no al Piano ${da(x.giorno) < 730 ? `${Math.round(da(x.giorno) / 30.44)} mesi` : `${Math.floor(da(x.giorno) / 365.25)} anni`} fa: possibile proporre un prodotto.`,
    };
    return (voci || []).slice(0, Math.max(0, Math.min(5, quanti) - sentiti)).map(x => ({ contatto: x.contatto_id, nome: x.nome, sotto: PAROLE[x.motivo] ? PAROLE[x.motivo](x) : '' }));
  }
  // Il riepilogo della domenica (piano vendite, Ignazio 29/12/2026): le vendite pagate dal lunedì `da` alla domenica `a`, con i conti di vendite_conti
  function riepilogoVendite(righe, da, a) {
    const l = (righe || []).filter(v => v.data >= da && v.data <= a), tot = k => l.reduce((n, v) => n + Number(v[k] || 0), 0);
    return { ordini: l.length, resta: tot('guadagno_netto'), sconti: tot('sconto'), provvigione: tot('provvigione') };
  }
  // Pagati, da consegnare (piano vendite, Ignazio 29/12/2026): le vendite con la consegna scritta e senza «Ordine fatto», di qualunque mese, in ordine di data.
  // `acceso` = mancano 15 giorni o meno, o la data è passata e l'ordine è ancora da confermare
  function consegne(righe, oggi) {
    return (righe || []).filter(v => v.consegna && !v.ordinata_il).sort((a, b) => (a.consegna < b.consegna ? -1 : a.consegna > b.consegna ? 1 : 0)).map(v => {
      const g = Math.round((Date.parse(v.consegna) - Date.parse(oggi)) / 86400000), anno = v.consegna.slice(0, 4) === oggi.slice(0, 4) ? '' : ` ${v.consegna.slice(0, 4)}`;
      return { contatto: v.contatto_id, nome: (v.contatti && v.contatti.nome) || 'Senza nome', giorni: g, acceso: g <= 15, quando: g < 0 ? 'Da confermare' : g === 0 ? 'Oggi' : g === 1 ? 'Domani' : `Tra ${g} giorni`,
        sotto: `${v.prodotto} · consegna ${g < 0 ? 'prevista ' : ''}${giornoEsteso(v.consegna)}${anno}` };
    });
  }
  const fraseConsegne = l => { const p = l[0], tardi = l.filter(x => x.giorni < 0).length; return tardi ? `${tardi} da confermare` : `${l.length === 1 ? 'La consegna' : 'La prima consegna'} è ${p.quando.toLowerCase()}`; };
  // La promozione del mese: come sta la scadenza, in parole. `ferma` = quello che si dice prima di copiare il messaggio (null = si copia subito)
  function promozione(p, oggi) {
    if (!p.scade) return { stato: 'senza scadenza', ferma: 'La scadenza non è scritta: meglio controllare che la promozione valga ancora.' };
    const anno = p.scade.slice(0, 4) === oggi.slice(0, 4) ? '' : ` ${p.scade.slice(0, 4)}`;
    return p.scade < oggi ? { stato: `scaduta ${giornoEsteso(p.scade)}${anno}`, ferma: `La promozione è scaduta ${giornoEsteso(p.scade)}${anno}.` } : { stato: `fino ${giornoEsteso(p.scade).replace(/^il /, 'al ').replace(/^l'/, "all'")}${anno}`, ferma: null };
  }
  const messaggioPer = (testo, nome) => String(testo || '').replace(/\[\s*nome\s*\]/gi, () => String(nome || '').trim().split(/\s+/)[0]);
  // Il solo passo che manca a un nuovo iscritto (null = li ha fatti tutti). Il secondo ordine si vede dai punti del mese dopo: `secondo` null = non ancora noto.
  // Le date sono un'indicazione: passate, non si scrivono più (Ignazio 18/09: «nessun allarme sui 30 giorni»)
  function passoDelNuovo(x, oggi) {
    const entro = (testo, giorni) => { const d = piuGiorni(x.ingresso, giorni); return { testo: d >= oggi ? `${testo}, entro ${giornoEsteso(d)}` : testo }; };
    if (!x.ordine) return { testo: 'il primo ordine' };
    if (!x.lista) return { testo: 'la Lista Start' };
    if (!x.piano) return entro('il primo Piano', 14);
    if (x.secondo == null) return { testo: null };
    return x.secondo ? null : entro('il secondo ordine', 30);
  }
  function fraseRinnovo(x, oggi) {
    const g = x.giorni, il = giornoEsteso(x.scade), anno = piuGiorni(x.scade, -31).slice(0, 4);   // lo stesso anno di `ordinato`: quello prima della scadenza, anche se scade a gennaio
    // scaduto: finché il file è di prima della scadenza non si sa se nel frattempo ha rinnovato
    const quando = g > 1 ? `Il rinnovo scade tra ${g} giorni` : g === 1 ? 'Il rinnovo scade domani' : g === 0 ? 'Il rinnovo scade oggi'
      : x.file > x.scade ? `Il rinnovo è scaduto ${il}` : `Il rinnovo scadeva ${il}, dal file Amway ${delGiorno(x.file)}`;
    return `${quando}.${x.ordinato ? (anno === oggi.slice(0, 4) ? ' Quest\'anno ha ordinato.' : ` Nel ${anno} ha ordinato.`) : ''}`;
  }
  // L'elenco «Da seguire»: prima i nuovi iscritti con un passo da fare, poi i rinnovi (chi ha ordinato davanti: l'ordine arriva dal database), poi i nuovi di
  // cui il secondo ordine non è ancora noto; in fondo chi ha già un contatto segnato questa settimana. `proponi` = può stare nella card in alto («Chi sentire adesso»).
  function daSeguire({ nuovi, rinnovi, da }, oggi) {
    const voce = (x, perche, noto) => {
      const gia = !!x.sentito_il && x.sentito_il >= da;
      return { contatto_id: x.contatto_id || null, partner_id: x.partner_id, telefono: x.telefono || null, nome: x.nome, perche: gia ? `${perche} Contatto già segnato questa settimana.` : perche, gia, proponi: noto && !gia && !!x.contatto_id };
    };
    const primi = [], ultimi = [];
    for (const x of nuovi || []) {
      const p = passoDelNuovo(x, oggi), da0 = `Nel team da ${x.giorni === 0 ? 'oggi' : x.giorni === 1 ? '1 giorno' : `${x.giorni} giorni`}.`;
      if (p) (p.testo ? primi : ultimi).push(voce(x, p.testo ? `${da0} Prossimo passo: ${p.testo}.` : `${da0} Secondo ordine: non ancora noto.`, !!p.testo));
    }
    const tutti = [...primi, ...(rinnovi || []).map(x => voce(x, fraseRinnovo(x, oggi), true)), ...ultimi];
    return [...tutti.filter(x => !x.gia), ...tutti.filter(x => x.gia)];
  }

  // ── La tecnica della settimana (Ignazio 28/12/2026). `righe` = tecnica_settimana, una per settimana; più settimane fanno un programma (`programma` = il suo
  // primo lunedì). → null se non c'è niente, se no: `settimane` del programma in corso o dell'ultimo finito · `ora` la settimana di oggi (null = finito) ·
  // `domenica` si chiede com'è andata · `scorsa` la settimana rimasta senza risposta, solo il lunedì (l'ultima si chiede anche a programma finito)
  function tecnica(righe, oggi) {
    const lunedi = piuGiorni(oggi, -((new Date(oggi + 'T12:00:00Z').getUTCDay() + 6) % 7)), iniziati = (righe || []).filter(r => r.programma <= oggi);
    if (!iniziati.length) return null;
    const ultimo = iniziati.reduce((m, r) => (r.programma > m ? r.programma : m), '');
    const settimane = iniziati.filter(r => r.programma === ultimo).sort((a, b) => (a.lunedi < b.lunedi ? -1 : 1));
    const prima = oggi === lunedi ? iniziati.find(r => r.lunedi === piuGiorni(lunedi, -7)) : null;
    const ora = settimane.find(r => r.lunedi === lunedi) || null;
    return { settimane, ora, finito: !ora && settimane.every(r => r.lunedi < lunedi), domenica: !!ora && oggi === piuGiorni(lunedi, 6), scorsa: prima && !prima.esito ? prima : null };
  }
  // «28 dic - 3 gen», «4 - 10 gen»
  function giorniSettimana(lunedi) {
    const dom = piuGiorni(lunedi, 6), mese = iso => nomeMese(iso).slice(0, 3).toLowerCase(), g = iso => Number(iso.slice(8, 10));
    return `${g(lunedi)}${mese(lunedi) === mese(dom) ? '' : ` ${mese(lunedi)}`} - ${g(dom)} ${mese(dom)}`;
  }

  const api = { giornoEsteso, riepilogoVendite, tecnica, giorniSettimana, traguardo, righeSettimana, vociSettimana, clientiDaSentire, clientiProposti, consegne, fraseConsegne, promozione, messaggioPer, passoDelNuovo, fraseRinnovo, daSeguire, METE, rotta, fraseMeta, rigaDaProporre, chiaveRiga, stessoGiornoPrima, settimanaPrima, INIZIO_VENDITE, INIZIO_TRACCE_PERCORSO, vpDalleVendite, INIZIO_AZIONI, contattiDalleAzioni, SCHEDE, CAMPI_CHECK, CAMPI_OBIETTIVI, CRESCITE, SOGLIA_AMBIZIOSO, LIBRI, haObiettivi, propostaObiettivi, aumenta, risultatiMese, ripartoGruppo, lineeDaSquadra, risultatiAmway, alGiornoTesto, sintesiRiquadro, riassuntoScheda, parolaRisultato, obiettiviDelTeam, senzaObiettivi, confrontoMese, percorsoAzione, rapportiDalloStorico, efficaciaDi, CONTATTI_PER_PM, PM_PER_ISCRITTO, VP_NUOVO_ISCRITTO, CHIAVI_FOGLIO, nomeMese, validaObiettivi, COMPLIMENTI, AUMENTO, giorniRimasti, INIZIO_PERSONE, applicaPersone, totaliMesi, riquadro, calcola, segniVitali, validaCheck, meseSpostato, unisciPartner, mesiDaGiorni, GRUPPI_OGGI, elencoOggi, fraseElencoOggi, numeroApp, prossimoInizio };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else radice.MB21Dashboard = api;
})(this);
