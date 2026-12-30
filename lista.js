// MB21 · logica della Lista Nomi (Fase 2)
// Funzioni pure: filtri, ricerca, doppioni, telefoni, Onboarding, etichette.
// Nessun accesso alla rete: la usano l'app e tools/banco/prova_lista.js.
// Modello: la tab Lista Nomi di Glide (docs/MB21_v3_Lista_come_e.md), decisioni di Ignazio del 14/09.
(function (radice) {
  // Categorie sceglibili nel modulo (Archiviato solo con «Archivia»; Referral non più sceglibile, cantiere 16: i contatti già Referral restano)
  // Archiviato è anche nel modulo (richiesta di Ignazio 17/09): messo da parte del tutto, mai in coda.
  // Si ottiene anche con «Archivia» dal menu «…»; Referral non è più sceglibile (cantiere 16).
  const CATEGORIE = ['Prospect', 'Partner', 'Cliente', 'Ex Partner/Cliente', 'Unlinked', 'Archiviato'];
  const FASCE_ETA = ['18-20', '21-30', '31-40', '41-50', '51-60', '61+'];
  const AREE = ['Attività', 'Prodotti', 'eSpring', 'Nutrilite', 'Mix Prodotti', 'Artistry', 'Home', 'Persona'];   // i valori di una volta (il menu nascosto del modulo)
  // Nota Pagine 098 (Ignazio 27/10, «sì»): «Interesse» in due scelte, Attività oppure Prodotti, e con Prodotti «Quali prodotti?». Si salva come prima, nel
  // campo `area` con gli stessi valori (Attività · Prodotti · il brand): nessun cambio nel database, i vecchi si leggono uguali.
  // Ignazio 21/12/2026: con Prodotti si spuntano anche più prodotti insieme (si salvano nello stesso campo, separati da virgola: «eSpring, Nutrilite»);
  // la voce «Più di uno» è tolta. Attività oppure Prodotti resta una scelta sola. Il vecchio «Mix Prodotti» si legge come «Prodotti» senza prodotto scelto.
  // Le voci in ordine alfabetico (Ignazio 21/12/2026).
  const QUALI_PRODOTTI = [['Artistry', 'Artistry'], ['eSpring', 'eSpring'], ['Home', 'Home'], ['Nutrilite', 'Nutrilite'], ['Persona', 'Persona']];
  const VECCHIO_MIX = 'Mix Prodotti';
  // `quali`: l'elenco dei prodotti scelti, nell'ordine dell'elenco
  function interesseDa(area) {
    if (!area) return { interesse: '', quali: [] };
    if (area === 'Attività' || area === 'Prodotti' || area === VECCHIO_MIX) return { interesse: area === 'Attività' ? 'Attività' : 'Prodotti', quali: [] };
    const pezzi = String(area).split(',').map(t => t.trim()).filter(Boolean);
    return pezzi.length && pezzi.every(t => QUALI_PRODOTTI.some(q => q[0] === t))
      ? { interesse: 'Prodotti', quali: QUALI_PRODOTTI.map(q => q[0]).filter(k => pezzi.includes(k)) } : { interesse: '', quali: [], altro: area };
  }
  const areaDa = (interesse, quali) => {
    if (interesse !== 'Prodotti') return interesse || '';
    const ks = QUALI_PRODOTTI.map(q => q[0]).filter(k => (Array.isArray(quali) ? quali : quali ? [quali] : []).includes(k));
    return ks.length ? ks.join(', ') : 'Prodotti';
  };
  // un tocco su un prodotto: lo accende o lo spegne
  const sceltaProdotti = (attuali, k) => ((attuali || []).includes(k) ? attuali.filter(x => x !== k) : [...(attuali || []), k]);
  const nomiProdotti = ks => (ks || []).map(k => (QUALI_PRODOTTI.find(q => q[0] === k) || [])[1]).filter(Boolean).join(', ');
  // come si legge nella scheda: «Prodotti · eSpring, Nutrilite», «Prodotti», «Attività»
  function testoInteresse(area) {
    const x = interesseDa(area);
    if (x.altro) return x.altro;
    return [x.interesse, nomiProdotti(x.quali)].filter(Boolean).join(' · ');
  }
  const PREFISSI = [
    ['+39', 'Italia'], ['+41', 'Svizzera'], ['+44', 'Regno Unito'], ['+49', 'Germania'], ['+33', 'Francia'],
    ['+34', 'Spagna'], ['+43', 'Austria'], ['+31', 'Olanda'], ['+32', 'Belgio'], ['+40', 'Romania'],
    ['+1', 'USA / Canada'], ['+61', 'Australia'],
  ];
  // 14 passi di Onboarding (in Glide: Amway · Ordine · Network 21 · Sogno · …).
  // Ordine deciso da Ignazio (18/09, cantiere 31): il Sogno per primo, davanti ad Amway (nel Manuale di Avvio le motivazioni vengono prima dei 4 passi)
  // Dal cantiere 32 (Ignazio 19/09) a video il primo passo si chiamava «Perché iniziare»; dal 30/09 (Ignazio) si chiama «Il perché», un nome che vale anche nell'incontro di Avvio, la schermata del benvenuto resta «Perché vuoi iniziare?»;
  // la colonna resta `onb_sogno`. Sotto il passo, in piccolo, le voci scelte (`MB21Benvenuto.percheRighe`)
  const PASSI_ONBOARDING = [
    ['onb_sogno', 'Il perché', 'Motivo e/o incubo'], ['onb_amway', 'Amway', 'Registrazione'],
    ['onb_ordine', 'Ordine', 'Primo ordine'], ['onb_n21', 'Network 21', 'Registrazione'],
    ['onb_starter_pack', 'Starter Pack', 'Acquisto SPN21'], ['onb_lista_start', 'Lista Start', 'Nomi cerchia ristretta'],
    ['onb_role_play', 'Role Play', 'Esercitazione e prove'], ['onb_contatti', 'Contatti', 'Telefonate di contatto'],
    ['onb_pack_ds', 'Pack Dare Seguito', 'Acquisto DS 1 e 2'], ['onb_bbs', 'BBS', 'Partecipazione al BBS'],
    ['onb_wes', 'WES', 'Partecipazione al WES'], ['onb_cep', 'CEP', 'Abbonamento al CEP'],
    ['onb_primo_pm', 'Primo PM', '1° PM personale'], ['onb_primo_abo', 'Primo ABO', '1° ABO personale'],
  ];

  // Filtri: All (solo Admin) · Tutti · Prospect · Partner · Clienti · Altri ▾ (Ex Partner/Cliente · Non collegato · Archiviati · Senza categoria).
  // Lista Nomi L1 (Ignazio 23/10): la prima pillola si chiama «Tutti» (la chiave resta 'lista') e «Ex» ha le stesse parole del modulo.
  const FILTRI = {
    // Nota Pagine 261 (Ignazio 20/12: «il contatore tutti deve riguardare proprio tutti»): anche gli archiviati, in fondo all'elenco
    all:      { etichetta: 'All', soloAdmin: true, tutti: true, prova: () => true },
    lista:    { etichetta: 'Tutti', prova: () => true },
    prospect: { etichetta: 'Prospect', prova: r => r.categoria === 'Prospect' },
    // Nota Pagine 197 (Ignazio 24/11: «se io lo cerco tra i partner, non c'è»): il partner segnato inattivo (eInattivo, nota 196) sta tra i Partner e non tra gli Ex.
    // `codici`: il Set degli id delle schede con il codice Amway (le righe della Lista non lo portano con sé)
    partner:  { etichetta: 'Partner', prova: (r, codici) => r.categoria === 'Partner' || eInattivo(r, codici) },
    clienti:  { etichetta: 'Clienti', prova: r => r.categoria === 'Cliente' },
    ex:       { etichetta: 'Ex Partner/Cliente', altri: true, prova: (r, codici) => r.categoria === 'Ex Partner/Cliente' && !eInattivo(r, codici) },
    unlinked: { etichetta: 'Non collegato', altri: true, prova: r => r.categoria === 'Unlinked' },
    archiviati: { etichetta: 'Archiviati', altri: true, prova: r => r.categoria === 'Archiviato' },
    senza:    { etichetta: 'Senza categoria', altri: true, prova: r => !r.categoria },
  };

  // Targhetta «nuovo» (richiesta di Ignazio 16/09): contatti creati dentro l'app (non importati da Glide e, nota Pagine 091 (d), non presi dalla rubrica:
  // `da_rubrica`) nei primi GIORNI_NEW giorni. `oggi` in AAAA-MM-GG. (Lista Nomi L1b, Ignazio 23/10: «nuovo» e «new» in Cerca non sono più parole nascoste; c'è «Ordina: nuovi».)
  const GIORNI_NEW = 30;
  function eNuovo(r, oggi) {
    if (!r || !r.creato_il || r.glide_id || r.da_rubrica) return false;
    const giorni = (Date.parse(oggi + 'T23:59:59Z') - Date.parse(r.creato_il)) / 86400000;
    return giorni >= 0 && giorni < GIORNI_NEW;
  }

  // minuscole, senza accenti né spazi doppi
  function piega(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function soloCifre(s) { return String(s || '').replace(/[^0-9]/g, ''); }

  // Ricerca come Glide: nome + professione + telefono, in qualunque punto del testo. Lista Nomi L1b (Ignazio 23/10): niente più parole nascoste
  // («nuovo», «new», «app»): Cerca cerca solo nel nome, nella professione e nel numero; per i nomi recenti c'è «Ordina: nuovi».
  function corrisponde(r, testo) {
    const t = piega(testo);
    if (!t) return true;
    if (piega(r.nome).includes(t) || piega(r.professione).includes(t) || piega(r.citta).includes(t)) return true;   // nota 098: anche la località
    const cifre = soloCifre(t);
    return cifre.length >= 3 && /^[+\d\s]+$/.test(t) && soloCifre(r.telefono).includes(cifre);
  }

  function ordinaPerNome(a, b) {
    return piega(a.nome).localeCompare(piega(b.nome), 'it');
  }

  // utenteId: un partner, oppure un elenco di partner (Partner Select «Tutti», cantiere 15)
  const diChi = (r, utenteId) => (Array.isArray(utenteId) ? utenteId.includes(r.user_id) : r.user_id === utenteId);

  // righe: tutte quelle visibili all'utente (per l'Admin: di tutti i partner)
  // «Tutti» e «All» comprendono anche gli archiviati (in fondo fino al 20/12 sera, ora al loro posto): con un testo in «Cerca» dalla nota Pagine 012 (Ignazio 05/10/2026: chi non trovava un nome
  // messo da parte lo inseriva di nuovo), sempre dalla nota 261. `senzaArchiviati` (solo «Scarica nomi e numeri»): senza testo li lascia fuori, come prima.
  // Ignazio 20/12/2026 sera («non devo vederli alla fine, devo vederli nel posto che gli appartiene»): gli archiviati non vanno più in fondo,
  // stanno al loro posto nell'ordine scelto (A-Z, nuovi…); così anche «‹ Precedente · Successivo ›» della scheda li incontra lì.
  const eArchiviato = r => r.categoria === 'Archiviato';
  function filtraContatti(righe, { filtro = 'lista', testo = '', utenteId, admin = false, oggi, ordine = 'az', codici, senzaArchiviati = false, fascia = null, orbite } = {}) {
    const f = FILTRI[filtro] || FILTRI.lista;
    const tutti = f.tutti && admin;
    const viaArchiviati = senzaArchiviati && !piega(testo) && (f === FILTRI.lista || f === FILTRI.all);
    const dopo = confrontoPer(ordine, oggi);
    return righe
      .filter(r => (tutti || diChi(r, utenteId)) && f.prova(r, codici) && !(viaArchiviati && eArchiviato(r)) && corrisponde(r, testo) && (!fascia || (!eArchiviato(r) && fasciaOrbita(r, oggi, orbite) === fascia)))
      .sort(dopo);
  }

  // Lista Nomi L2 (Ignazio 23/10): via le lettere A-Z da «Ordina» (le aveva volute il 18/09): per un nome solo c'è Cerca.

  // Lista Nomi L10 (Ignazio 23/10): chi compie gli anni oggi, dai compleanni letti (`compleanno` AAAA-MM-GG; l'anno 1604 = non si sa). Il 29 febbraio,
  // negli anni non bisestili, si festeggia il 28. In ordine alfabetico.
  function compieOggi(righe, oggi) {
    const md = String(oggi).slice(5), anno = Number(String(oggi).slice(0, 4));
    const bisestile = (anno % 4 === 0 && anno % 100 !== 0) || anno % 400 === 0;
    const giusto = c => { const x = String(c || '').slice(5, 10); return x === md || (md === '02-28' && !bisestile && x === '02-29'); };
    return (righe || []).filter(r => r && r.compleanno && giusto(r.compleanno)).sort(ordinaPerNome);
  }

  // Lista Nomi L9 (Ignazio 23/10): UNA ricerca per i fogli di scelta («Scegli dalla tua lista», «Cerca nella lista»), sulla copia della Lista già letta:
  // la regola di Cerca (nome, professione, telefono; senza maiuscole né accenti), solo i nomi di `utenteId`, in ordine alfabetico con gli archiviati in fondo.
  // Gli eliminati non ci sono (la Lista non li ha). Niente letture a ogni lettera.
  function cercaNomi(righe, { testo, utenteId, max = 20 } = {}) {
    if (!piega(testo)) return [];
    return (righe || []).filter(r => r.user_id === utenteId && corrisponde(r, testo))
      .sort((a, b) => ((eArchiviato(a) ? 1 : 0) - (eArchiviato(b) ? 1 : 0)) || ordinaPerNome(a, b)).slice(0, max);
  }
  // I link di WhatsApp e Telegram, una regola sola per tutti i punti dell'app. Nota Pagine 251 (Ignazio 08/12: «voglio la chat anche direttamente su Mac,
  // diretta della persona»): `web` = un Mac senza touch screen → il programma WhatsApp o Telegram, già sulla chat della persona (whatsapp://send,
  // tg://resolve), niente più WhatsApp Web e Telegram Web (nota 166). Su iPhone e iPad come prima: wa.me e t.me, che aprono l'app. `tel` = il numero col «+».
  // Il testo, già scritto nella chat e da cambiare prima di inviare, è facoltativo in tutti e tre.
  function linkTelegram(tel, web, testo) {
    const numero = String(tel || '').replace(/[^0-9]/g, ''), t = testo ? encodeURIComponent(testo) : '';
    return web ? `tg://resolve?phone=${numero}${t ? '&text=' + t : ''}` : `https://t.me/${tel || ''}${t ? '?text=' + t : ''}`;
  }
  // «?&body=»: la forma che capiscono sia iPhone sia Android
  function linkSms(tel, testo) { return `sms:${tel || ''}${testo ? '?&body=' + encodeURIComponent(testo) : ''}`; }
  function linkWhatsApp(tel, testo, web) {
    const numero = String(tel || '').replace(/[^0-9]/g, ''), t = testo ? encodeURIComponent(testo) : '';
    return web ? `whatsapp://send?phone=${numero}${t ? '&text=' + t : ''}` : `https://wa.me/${numero}${t ? '?text=' + t : ''}`;
  }
  // Condividere un link con un testo (si sceglie la chat in Telegram): t.me/share, sul Mac il programma (tg://msg_url)
  function linkTelegramCondividi(url, testo, web) {
    const q = `url=${encodeURIComponent(url)}&text=${encodeURIComponent(testo)}`;
    return web ? 'tg://msg_url?' + q : 'https://t.me/share/url?' + q;
  }
  // Nota Pagine 158 (Ignazio 31/10, «perfetto» sulla foto scorri4_158.png): dalla scheda aperta dalla Lista, il nome prima e dopo nello stesso elenco
  // (filtro, ricerca e ordine di filtraContatti). `ids` = gli id dell'elenco, in ordine → { prima, dopo, n, di } (prima/dopo null ai bordi); null se `id` non c'è.
  function viciniInLista(ids, id) {
    const i = (ids || []).indexOf(id);
    if (i < 0) return null;
    return { prima: i > 0 ? ids[i - 1] : null, dopo: i < ids.length - 1 ? ids[i + 1] : null, n: i + 1, di: ids.length };
  }
  // Nota Pagine 156 (Ignazio 30/10: «mi esce due volte»): due schede con lo stesso nome tra i risultati di cercaNomi; accanto a ognuna cosa la distingue,
  // per scegliere quella giusta: il telefono (o «senza telefono») e «nessuna azione» se non ne ha. Per i nomi unici: ''.
  function segnoOmonimi(r, trovati) {
    if (!r || !(trovati || []).some(x => x !== r && x.id !== r.id && piega(x.nome) === piega(r.nome))) return '';
    return [r.telefono ? `tel ${r.telefono}` : 'senza telefono', ...(r.ultima_il ? [] : ['nessuna azione'])].join(' · ');
  }

  // ── Card che parla e «Ordina» (cantiere 30, lavoro 4) ──
  // `ultima_il` è l'azione con la data più avanti (vista `contatti_lista`): può essere un appuntamento futuro.
  const FORMATO_GIORNO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' });   // uno solo: rifarlo per ogni nome, con migliaia di nomi, si sente
  const giornoRoma = iso => FORMATO_GIORNO.format(new Date(iso));   // AAAA-MM-GG
  // Giorni passati dall'ultima azione: null = nessuna azione, negativo = azione in programma
  function giorniFermo(r, oggi) {
    if (!r || !r.ultima_il) return null;
    return Math.round((Date.parse(oggi + 'T12:00:00Z') - Date.parse(giornoRoma(r.ultima_il) + 'T12:00:00Z')) / 86400000);
  }
  // Frase della card al posto della riga blu: { testo, futuro }. Niente colori: il colore resta alla categoria (Ignazio 18/09).
  // Lista Nomi L6 (Ignazio 23/10): una frase sola per l'ultimo contatto, in Lista e nella coda della Dashboard (al posto di MB21Coda.ultimaVolta).
  // «Sentito» solo se l'ultimo esito dice che ci si è parlati; altrimenti «Ultima azione». In fondo l'esito, se c'è:
  // «Sentito 3 giorni fa · telefonata · Riconnessione» · «Ultima azione ieri · telefonata · No Risposta» · «Fermo da 2 mesi · telefonata · No Risposta».
  // Esiti senza parlarsi: la telefonata senza risposta o col telefono spento, l'incontro rimandato o non avvenuto (agenda.js: ESITI_NON_ANDATI, AVVENUTO).
  const SENZA_PARLARE = ['No Risposta', 'Telefono spento', 'Rimandato', 'No Show'];
  function fraseCard(r, oggi) {
    const g = giorniFermo(r, oggi);
    if (g === null) return { testo: 'Mai contattato', futuro: false };
    const cosa = String(r.ultima_modalita || r.ultimo_tipo || 'azione').toLowerCase();
    if (g < 0) {
      const quando = g === -1 ? 'domani' : 'il ' + new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short',
        ...(g < -300 ? { year: 'numeric' } : {}) }).format(new Date(r.ultima_il));
      return { testo: cosa.charAt(0).toUpperCase() + cosa.slice(1) + ' in programma ' + quando, futuro: true };
    }
    const prima = r.ultima_fase && !SENZA_PARLARE.includes(r.ultima_fase) ? 'Sentito' : 'Ultima azione';
    const quanto = g === 0 ? `${prima} oggi` : g === 1 ? `${prima} ieri` : g < 30 ? `${prima} ${g} giorni fa`
      : g < 365 ? `Fermo da ${Math.floor(g / 30) === 1 ? '1 mese' : Math.floor(g / 30) + ' mesi'}`
      : `Fermo da ${Math.floor(g / 365) === 1 ? '1 anno' : Math.floor(g / 365) + ' anni'}`;
    return { testo: `${quanto} · ${cosa}${r.ultima_fase ? ' · ' + r.ultima_fase : ''}`, futuro: false };
  }
  // ── La Lista con la veste de «La rotta» (Ignazio 25/12/2026, pagina-lista-rotta.js) ──
  // Da quanto tempo: 'vicini' (meno di 30 giorni, o qualcosa in programma) · 'mesi' (da 1 a 6 mesi) · 'anno' (da 6 a 12) · 'oltre' (12 mesi) · 'mai'.
  // Gli stessi mesi scritti sulla card (fraseCard: mesi da 30 giorni): «Fermo da 6 mesi» sta in «1-6 mesi», «Fermo da 7 mesi» in «6-12 mesi», «Fermo da 1 anno» in «Oltre 12 mesi».
  function fasciaDi(r, oggi) {
    const g = giorniFermo(r, oggi);
    return g === null ? 'mai' : g < 30 ? 'vicini' : g < 210 ? 'mesi' : g < 365 ? 'anno' : 'oltre';
  }
  // ── Le orbite per prossima azione (Ignazio 25/12/2026: «poter scegliere se vedere le orbite per giorni passati dall'ultima azione oppure per giorni mancanti
  // all'azione successiva») ── Il giorno della prossima azione, con quello che la Lista ha già letto: l'appuntamento o la telefonata in programma (`ultima_il`
  // da oggi in poi; di oggi solo se non ha ancora un esito) o il giorno in cui la persona torna tra i «Contatti del giorno» (`rientro_il`), il primo dei due.
  // Un giorno di rientro già passato vale solo per chi sta in quella coda (coda.js: non Unlinked, Ex, Archiviato o senza categoria): per gli altri nessuno lo aspetta.
  // → { giorno AAAA-MM-GG, tra (giorni che mancano, negativo = scaduta), cosa ('' se è il rientro) } o null
  const SENZA_CODA = ['Unlinked', 'Ex Partner/Cliente', 'Archiviato'];
  function prossimaAzione(r, oggi) {
    if (!r) return null;
    const tra = g => Math.round((Date.parse(g + 'T12:00:00Z') - Date.parse(oggi + 'T12:00:00Z')) / 86400000);
    const ultima = r.ultima_il ? giornoRoma(r.ultima_il) : null, fissata = ultima && (ultima > oggi || (ultima === oggi && !r.ultima_fase)) ? ultima : null;
    const torna = r.rientro_il && r.categoria && r.categoria !== 'Archiviato' ? String(r.rientro_il).slice(0, 10) : null;
    if (fissata && !(torna && torna >= oggi && torna < fissata)) return { giorno: fissata, tra: tra(fissata), cosa: String(r.ultima_modalita || r.ultimo_tipo || '').toLowerCase() };
    if (!torna || (torna < oggi && SENZA_CODA.includes(r.categoria))) return null;
    return { giorno: torna, tra: tra(torna), cosa: '' };
  }
  // 'sette' (da oggi a 7 giorni) · 'trenta' (da 8 a 30) · 'dopo' (oltre 30) · 'scadute' (il giorno è passato) · 'senza'
  function fasciaProssima(r, oggi) {
    const p = prossimaAzione(r, oggi);
    return !p ? 'senza' : p.tra < 0 ? 'scadute' : p.tra <= 7 ? 'sette' : p.tra <= 30 ? 'trenta' : 'dopo';
  }
  // La frase della card quando le orbite sono per prossima azione, come fraseCard: { testo, futuro }. Corta, su una riga anche su iPhone: «Tra 23 giorni · 17 gen»
  function fraseProssima(r, oggi) {
    const p = prossimaAzione(r, oggi);
    if (!p) return { testo: 'Nessuna prossima azione', futuro: false };
    const g = Math.abs(p.tra), quanto = g < 30 ? `${g} giorni` : g < 365 ? (g < 60 ? '1 mese' : `${Math.floor(g / 30)} mesi`) : g < 730 ? '1 anno' : `${Math.floor(g / 365)} anni`;
    if (p.tra < 0) return { testo: `Scaduta ${g === 1 ? 'ieri' : 'da ' + quanto}`, futuro: false };
    const il = new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(g > 300 ? { year: 'numeric' } : {}) }).format(new Date(p.giorno + 'T12:00:00Z'));
    return { testo: `${g === 0 ? 'Oggi' : g === 1 ? 'Domani' : `Tra ${quanto} · ${il}`}${p.cosa ? ' · ' + p.cosa : ''}`, futuro: true };
  }
  // Prima le scadute (da più tempo in cima), poi le azioni che vengono (la più vicina prima), in fondo chi non ne ha
  function confrontoProssima(oggi) {
    const posto = r => { const p = prossimaAzione(r, oggi); return p ? p.tra : 1e9; };
    return (a, b) => posto(a) - posto(b);
  }
  // Quale delle due regole: `orbite` = 'ultima' (di partenza) o 'prossima'
  const fasciaOrbita = (r, oggi, orbite) => (orbite === 'prossima' ? fasciaProssima(r, oggi) : fasciaDi(r, oggi));

  // Le iniziali dell'elenco in ordine alfabetico, con il posto del primo nome di ognuna (la striscia A-Z della Lista, Ignazio 25/12/2026: «scegliere le lettere
  // dell'alfabeto e andare direttamente all'inizio»): [{ lettera, posto }], solo le lettere che ci sono; cifre e segni insieme sotto «#»
  function lettereElenco(righe) {
    const viste = new Map();
    (righe || []).forEach((r, i) => { const c = piega(r.nome)[0], l = c >= 'a' && c <= 'z' ? c.toUpperCase() : '#'; if (!viste.has(l)) viste.set(l, i); });
    return [...viste].map(([lettera, posto]) => ({ lettera, posto }));
  }

  // Quanti nomi per fascia, con un filtro e senza il testo di Cerca (come contaFiltri); `futuri` = quelli di 'vicini' con qualcosa in programma; `archiviati` = quelli lasciati fuori;
  // `nomi` = le persone di ogni fascia, dal contatto più lontano nel tempo (tra i «mai», dal nome aggiunto per primo): sono le stelle del cielo, dal centro in fuori
  function contaFasce(righe, { filtro = 'lista', utenteId, admin = false, codici, oggi, orbite } = {}) {
    const f = FILTRI[filtro] || FILTRI.lista, prossima = orbite === 'prossima', chiavi = prossima ? ['senza', 'scadute', 'sette', 'trenta', 'dopo'] : ['mai', 'oltre', 'anno', 'mesi', 'vicini'];
    const conti = { totale: 0, futuri: 0, archiviati: 0, ...Object.fromEntries(chiavi.map(k => [k, 0])) }, nomi = Object.fromEntries(chiavi.map(k => [k, []]));
    for (const r of righe) {
      if (!((f.tutti && admin) || diChi(r, utenteId)) || !f.prova(r, codici)) continue;
      if (eArchiviato(r)) { conti.archiviati++; continue; }   // gli archiviati non stanno nel cielo né nelle orbite (Ignazio 25/12/2026)
      const k = fasciaOrbita(r, oggi, orbite);
      conti.totale++; conti[k]++; nomi[k].push(r);
      if (giorniFermo(r, oggi) < 0) conti.futuri++;
    }
    const quando = r => String(r.ultima_il || r.creato_il || '');
    const lontani = (a, b) => (quando(a) < quando(b) ? -1 : quando(a) > quando(b) ? 1 : 0), vicine = prossima && confrontoProssima(oggi);
    for (const k in nomi) nomi[k].sort(vicine ? (a, b) => vicine(a, b) || lontani(a, b) : lontani);
    return { ...conti, nomi };
  }
  // «Da riprendere adesso»: un Prospect col numero, fermo da 1 mese a 2 anni, con cui l'ultimo esito era aperto (mai dopo un «No Interesse» o un «No BuonFine»).
  // Prima chi ha visto un Piano Marketing, poi chi ne aveva uno fissato o rimandato, poi chi era da richiamare, poi gli altri; a parità il più recente.
  // `via` = gli id messi da parte; chi torna in coda in un giorno che viene aspetta quel giorno. → { riga, perche } o null
  const MOTIVI_RIPRENDERE = {
    'Dare Seguito': [0, t => `Piano Marketing ${t} fa, poi più niente.`], 'Presentazione': [0, t => `Piano Marketing ${t} fa, poi più niente.`],
    'PM Fissato': [1, t => `Piano Marketing fissato ${t} fa, poi più niente.`], 'Rimandato': [1, t => `Incontro rimandato ${t} fa, poi più niente.`],
    'Richiamare': [2, t => `Era da richiamare: l'ultimo contatto è di ${t} fa.`], 'Consulenza Prodotti': [2, t => `Si parlava di prodotti ${t} fa, poi più niente.`],
    'Riconnessione': [3, t => `Vi siete risentiti ${t} fa, poi più niente.`],
  };
  function daRiprendere(righe, { utenteId, oggi, via = [] } = {}) {
    let meglio = null;
    for (const r of righe || []) {
      const m = r.categoria === 'Prospect' && diChi(r, utenteId) && MOTIVI_RIPRENDERE[r.ultima_fase];
      if (!m || !String(r.telefono || '').startsWith('+') || via.includes(r.id) || (r.rientro_il && r.rientro_il > oggi)) continue;
      if (m[0] === 0 && r.ultimo_tipo !== 'Piano Marketing') continue;   // lo stesso esito dopo un altro incontro non è un Piano
      const g = giorniFermo(r, oggi);
      if (g === null || g < 30 || g > 730) continue;
      if (!meglio || m[0] < meglio.m[0] || (m[0] === meglio.m[0] && (g < meglio.g || (g === meglio.g && ordinaPerNome(r, meglio.riga) < 0)))) meglio = { riga: r, m, g };
    }
    if (!meglio) return null;
    const mesi = Math.floor(meglio.g / 30), anni = Math.floor(meglio.g / 365);
    return { riga: meglio.riga, perche: meglio.m[1](anni ? (anni === 1 ? '1 anno' : `${anni} anni`) : mesi === 1 ? '1 mese' : `${mesi} mesi`) };
  }
  // Ordini della Lista: a parità si torna sempre all'ordine alfabetico
  const ORDINI = { az: 'A-Z', prossima: 'prossima azione', fermi: 'fermi da più tempo', mai: 'mai contattati', nuovi: 'nuovi' };
  function confrontoPer(ordine, oggi) {
    const giorno = oggi || giornoRoma(new Date().toISOString());
    // fermi: prima chi ha un'ultima azione passata (la più vecchia in cima), poi i mai contattati, in fondo chi ha già qualcosa in programma
    const gruppo = r => { const g = giorniFermo(r, giorno); return g === null ? 1 : g < 0 ? 2 : 0; };
    if (ordine === 'fermi') return (a, b) => (gruppo(a) - gruppo(b)) || (gruppo(a) === 0 && giorniFermo(b, giorno) - giorniFermo(a, giorno)) || ordinaPerNome(a, b);
    if (ordine === 'prossima') { const vicine = confrontoProssima(giorno); return (a, b) => vicine(a, b) || ordinaPerNome(a, b); }
    if (ordine === 'mai') return (a, b) => ((a.ultima_il ? 1 : 0) - (b.ultima_il ? 1 : 0)) || ordinaPerNome(a, b);
    if (ordine === 'nuovi') return (a, b) => String(b.creato_il || '').localeCompare(String(a.creato_il || '')) || ordinaPerNome(a, b);
    return ordinaPerNome;
  }

  // Numeri dentro le pillole dei filtri (cantiere 30): quanti nomi ha ogni filtro, senza il testo di Cerca.
  // Stessa regola di `filtraContatti` (un numero, una fonte sola): «Tutti» conta anche gli Archiviati (nota 261).
  function contaFiltri(righe, { utenteId, admin = false, codici } = {}) {
    const conti = {};
    Object.keys(FILTRI).forEach(k => { conti[k] = filtraContatti(righe, { filtro: k, utenteId, admin, codici }).length; });
    return conti;
  }

  // Sezione con cui si apre la scheda (cantiere 30, Ignazio 18/09: «fare meno azioni possibile»): con telefono e categoria
  // i dati base ci sono → «Azioni»; se ne manca uno (o la scheda è archiviata) → «Dati», così si vede cosa completare.
  // Scheda contatto S6 (Ignazio 22/10): azioni e note del coach in un elenco solo, dalla più recente; l'azione per `inizio`, la nota per
  // `scritta_il`. Un'azione senza data resta in fondo, come prima. A pari data prima l'azione.
  function azioniENote(azioni, note) {
    const voci = [...(azioni || []).map((a, i) => ({ azione: a, quando: a.inizio || '', i })), ...(note || []).map((n, i) => ({ nota: n, quando: n.scritta_il || '', i: 1e6 + i }))];
    return voci.sort((x, y) => (!x.quando - !y.quando) || (x.quando < y.quando ? 1 : x.quando > y.quando ? -1 : x.i - y.i));
  }

  // Nota Pagine 159 (Ignazio 31/10, seguito della 158: «quando faccio Successivo mi va in Azioni, invece mi deve andare in Dati»): la scheda parte
  // sempre dai Dati (prima Azioni per chi aveva telefono e categoria). Chi apre la scheda apposta su una sezione (Vendite, Sharing, i 14 passi,
  // Segni Vitali, l'avviso con «sezione») lo fa con LS.apriSezione o LS.sezione, e resta com'è.
  function sezioneIniziale() {
    return 'dati';
  }

  // Telefono dal modulo: prefisso scelto + numero scritto → «+39…» senza spazi. Numero vuoto → null.
  function componiTelefono(prefisso, numero) {
    let n = String(numero || '').trim();
    if (!soloCifre(n)) return null;
    if (/^\s*(\+|00)/.test(n)) return '+' + soloCifre(n.replace(/^\s*00/, ''));   // prefisso scritto a mano
    n = soloCifre(n);
    const p = soloCifre(prefisso || '+39');
    if (p === '39' && n.startsWith('39') && n.length >= 11 && /^39(3|0)/.test(n)) n = n.slice(2);   // «39 338…» scritto a mano
    return '+' + p + n;
  }

  // «+393381234567» → { prefisso: '+39', numero: '3381234567' } (per precompilare il modulo)
  function separaTelefono(tel) {
    const t = String(tel || '').trim();
    if (!t.startsWith('+')) return { prefisso: '+39', numero: t };
    const trovato = PREFISSI.map(p => p[0]).sort((a, b) => b.length - a.length).find(p => t.startsWith(p));
    return trovato ? { prefisso: trovato, numero: t.slice(trovato.length) } : { prefisso: '', numero: t };
  }

  // Doppioni tra i nomi del partner: stesso telefono o stesso nome
  function trovaDoppioni(righe, { nome, telefono, utenteId, escludiId }) {
    const n = piega(nome);
    const cifre = soloCifre(telefono);
    return righe.filter(r => r.user_id === utenteId && r.id !== escludiId &&
      ((n && piega(r.nome) === n) || (cifre.length >= 6 && soloCifre(r.telefono) === cifre)));
  }
  // Nota Pagine 259 (Ignazio 14/12: «mi dice che il nome esiste, ma se lo cerco… non spunta»): il doppione trovato per il numero può avere un altro nome
  // (scritto diverso la prima volta): l'avviso dice perché è un doppione, così si capisce che cosa cercare
  function motivoDoppione(r, { nome, telefono }) {
    const n = piega(nome), cifre = soloCifre(telefono);
    const perNome = !!n && piega(r.nome) === n, perNumero = cifre.length >= 6 && soloCifre(r.telefono) === cifre;
    return perNome && perNumero ? 'stesso nome e numero' : perNumero ? 'stesso numero, nome diverso' : 'stesso nome';
  }
  // Gli archiviati con lo stesso nome (o telefono) di chi si sta inserendo: nel modulo «+ Nuovo nome», mentre si scrive, l'avviso
  // «C'è già … tra gli archiviati · Ripristina» (nota Pagine 012). Serve un nome intero (almeno due parole) o un telefono.
  function archiviatiUguali(righe, { nome, telefono, utenteId }) {
    const n = piega(nome);
    if (n.split(' ').length < 2 && soloCifre(telefono).length < 6) return [];
    return trovaDoppioni(righe, { nome, telefono, utenteId }).filter(eArchiviato);
  }

  function contatoreOnboarding(c) {
    const fatti = PASSI_ONBOARDING.filter(([col]) => c && c[col] === true).length;
    return { fatti, totale: PASSI_ONBOARDING.length };
  }
  // Avvio del Partner (cantiere 31, Ignazio 18/09: l'app dice da sola il prossimo passo da fare con il nuovo).
  // Prossimo passo = il primo dei 14 non fatto, nell'ordine di PASSI_ONBOARDING; tutti fatti → null. Una fonte sola, ovunque.
  function prossimoPasso(c) {
    const p = PASSI_ONBOARDING.find(([col]) => !(c && c[col] === true));
    return p ? { col: p[0], nome: p[1], descr: p[2] } : null;
  }
  // Partner da avviare (cantiere 31 lavoro 2): dalle righe di `avvio_del_ramo()` restano quelli con l'avvio aperto e almeno un passo
  // da fare, dal più recente per data di ingresso (senza data in fondo), poi per nome. `radice` = codice Amway di chi si guarda
  // (Partner Select): restano solo i partner sotto di lui (`linea` = gli upline del partner, dallo sponsor in su). Senza radice: tutti.
  // In pausa (`avvio_in_pausa_dal`, Ignazio 18/09: «molti sono fermi momentaneamente»): fuori dall'elenco e dal numero, elencati a parte.
  const nelRamo = (r, radice) => !radice || (r.linea || []).includes(radice);
  const recentiPrima = (a, b) => String(b.data_ingresso || '').localeCompare(String(a.data_ingresso || '')) || ordinaPerNome(a, b);
  function partnerDaAvviare(righe, radice) {
    return (righe || []).filter(r => !r.avvio_concluso_il && !r.avvio_in_pausa_dal && prossimoPasso(r) && nelRamo(r, radice)).sort(recentiPrima);
  }
  function partnerInPausa(righe, radice) {
    return (righe || []).filter(r => !r.avvio_concluso_il && r.avvio_in_pausa_dal && nelRamo(r, radice)).sort(recentiPrima);
  }
  // Proposte 💡 (cantiere 31 lavoro 4, Ignazio 19/09: «l'app propone ed io decido»): i passi ancora spenti che l'app sa già da altri
  // dati (`sa` di `avvio_del_ramo()`), con il perché. Non accendono niente: decide chi spunta.
  const PERCHE_AVVIO = { onb_amway: 'è nel file Amway', onb_ordine: 'ha già fatto VP con Amway', onb_bbs: 'ha un biglietto BBS',
    onb_wes: 'ha un biglietto WES', onb_cep: 'ha un abbonamento CEP', onb_primo_pm: 'ha registrato un Piano Marketing nell\'app',
    onb_primo_abo: 'ha una prima linea nella mappa' };
  function proposteAvvio(r, sa) {
    const sapute = sa || (r && r.sa) || {};
    return PASSI_ONBOARDING.filter(([col]) => PERCHE_AVVIO[col] && sapute[col] === true && !(r && r[col] === true))
      .map(([col, nome]) => ({ col, nome, perche: PERCHE_AVVIO[col] }));
  }
  // Pausa lunga (Ignazio 19/09): in pausa da più di un anno → alla ripresa l'app propone «Riprendi da capo» (i 14 passi tornano da fare)
  function pausaLunga(r, oggi) {
    if (!r || !r.avvio_in_pausa_dal || !oggi) return false;
    return (Date.parse(oggi + 'T12:00:00Z') - Date.parse(String(r.avvio_in_pausa_dal).slice(0, 10) + 'T12:00:00Z')) / 86400000 > 365;
  }
  // Il passo dell'Avvio fatto in un incontro → la sua riga in «Il mio avvio» (cantiere 48, Ignazio 30/09: «si spunta lì da soli»). Solo per i passi
  // che esistono in tutti e due gli elenchi: Lista nomi e Inaugurazione non hanno una riga in «Il mio avvio». Dal 05/10 (nota Azioni 055, ok di
  // Ignazio) vale in qualsiasi incontro con un Partner, non solo in quello di Avvio: un passo dell'Avvio fatto in un Counseling si spunta lo stesso.
  const AVVIO_DA_INCONTRO = { Motivazione: 'onb_sogno', ListaStart: 'onb_lista_start', OrdineStart: 'onb_ordine', RolePlay: 'onb_role_play', Telefonate: 'onb_contatti' };
  const passoAvvioDa = (tipo, modalita, esito) => (tipo === 'Appuntamento' ? AVVIO_DA_INCONTRO[esito] || null : null);
  // Dove sta il partner nell'Avvio, per i passi suggeriti del modulo «+» (nota Azioni 055): `nuovo` = Avvio in corso (né concluso né in pausa),
  // `fermo` = in pausa, `fatti` = i passi dell'incontro che in «Il mio avvio» sono già spuntati. Senza la riga: null (il modulo propone i passi del tipo)
  function situazioneAvvio(r) {
    if (!r) return null;
    return { nuovo: !r.avvio_concluso_il && !r.avvio_in_pausa_dal, fermo: !r.avvio_concluso_il && !!r.avvio_in_pausa_dal,
      fatti: Object.entries(AVVIO_DA_INCONTRO).filter(([, col]) => r[col] === true).map(([passo]) => passo) };
  }
  const PASSI_SPENTI = () => Object.fromEntries(PASSI_ONBOARDING.map(([col]) => [col, false]));
  // Da quanto è entrato (data di ingresso del file Amway, «2026-09-06»): solo un'informazione, nessun allarme. Senza data → ''
  function entratoDa(ingresso, oggi) {
    if (!ingresso || !oggi) return '';
    const g = Math.round((Date.parse(oggi + 'T12:00:00Z') - Date.parse(String(ingresso).slice(0, 10) + 'T12:00:00Z')) / 86400000);
    if (!(g >= 0)) return '';
    const quanti = (n, uno, tanti) => (n === 1 ? uno : n + ' ' + tanti);
    return g === 0 ? 'entrato oggi' : g === 1 ? 'entrato ieri' : g < 60 ? `entrato da ${g} giorni`
      : g < 365 ? `entrato da ${quanti(Math.floor(g / 30), '1 mese', 'mesi')}` : `entrato da ${quanti(Math.floor(g / 365), '1 anno', 'anni')}`;
  }

  // Segni Vitali (cantiere 18): posti di un biglietto = contatto + compagno/a + ospiti senza nome
  function postiBiglietto(b) {
    if (!b) return 0;
    return (b.contatto ? 1 : 0) + (b.compagno ? 1 : 0) + Math.max(0, Number(b.ospiti) || 0);
  }

  // Eventi al mese (Ignazio 16/09: il BBS cade in giorni diversi nelle città): «2026-09-20» → «2026-09-01», etichetta «09/2026»
  const meseEvento = d => String(d || '').slice(0, 8) + '01';
  const etichettaEvento = m => `${String(m).slice(5, 7)}-${String(m).slice(0, 4)}`;   // «10-2026» (Ignazio 16/09)

  // Millisecondi da una data del database («2026-09-16T11:58:12.55943+00:00»): Safari non legge più di 3 decimali
  const momento = t => Date.parse(String(t).replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d{2})$/, '$1:00'));

  // L'evento a cui si contano i biglietti (nota Pagine 136, Ignazio 28/10: «Biglietti WES: dobbiamo guardare quelli nuovi, non quelli passati»; prima, con
  // un mese che aveva il suo evento, contava quello anche già passato: a fine ottobre il WES del 16/10 e non quello di febbraio). Fra gli eventi già caricati
  // a `quando` (millisecondi; vuoto = adesso) è il PROSSIMO non ancora passato al `giorno` guardato («2026-10-28»; vuoto = il giorno di `quando`, o oggi):
  // il WES col suo giorno (`giorno`; senza, il mese), il BBS col mese (`data`: un BBS del mese guardato vale ancora). Se sono passati tutti, l'ultimo caricato.
  // Una funzione sola per Mappa, Lista (targhette), Check (Leader 1° livello), Dashboard e Traguardo (Segni Vitali).
  // eventi: righe di `bbs` o `wes` con data (e giorno, creato_il). Restituisce il mese («2026-10-01») o null
  function eventoAttivo(eventi, quando, giorno) {
    const presi = (eventi || []).filter(e => quando == null || !e.creato_il || momento(e.creato_il) <= quando);
    if (!presi.length) return null;
    const rif = giorno ? String(giorno).slice(0, 10) : giornoRoma(quando == null ? Date.now() : quando);
    const quandoE = e => (e.giorno ? String(e.giorno).slice(0, 10) : meseEvento(e.data));
    const prossimi = presi.filter(e => (e.giorno ? quandoE(e) >= rif : meseEvento(e.data) >= meseEvento(rif))).sort((x, y) => (quandoE(x) < quandoE(y) ? -1 : 1));
    return meseEvento(prossimi.length ? prossimi[0].data : presi.map(e => e.data).sort().pop());
  }

  // L'evento da scrivere accanto a BBS e WES (Ignazio 01/10: «metti il prossimo che si effettuerà»): è lo stesso evento a cui si riferiscono i numeri (quello in vendita,
  // `eventoAttivo`, lo stesso della Mappa), purché non sia già passato: «sempre successivo». { data, etichetta «11-2026», inCorso } oppure null.
  function eventoDaMostrare(eventi, oggi) {
    const m = eventoAttivo(eventi, null, oggi);
    if (!m || String(m).slice(0, 7) < String(oggi).slice(0, 7)) return null;
    return { data: m, etichetta: etichettaEvento(m), inCorso: String(m).slice(0, 7) === String(oggi).slice(0, 7) };
  }

  // Mesi degli eventi (BBS o Wes) che il contatto non ha ancora, dal più recente
  function eventiLiberi(date, biglietti, tipo) {
    const presi = new Set((biglietti || []).filter(b => b.tipo === tipo).map(b => meseEvento(b.evento)));
    return [...new Set((date || []).map(meseEvento))].filter(d => !presi.has(d)).sort().reverse();
  }

  // CEP a periodi: messaggio d'errore per il periodo p (dal, uscito_il) rispetto agli altri del contatto, '' se va bene
  function controllaPeriodoCep(periodi, p) {
    const annoOk = d => { const a = Number(String(d).slice(0, 4)); return a >= 1990 && a <= 2100; };
    if (!p.dal) return 'Scrivi da quando è abbonato';
    if (!annoOk(p.dal) || (p.uscito_il && !annoOk(p.uscito_il))) return "Controlla l'anno della data";
    if (p.uscito_il && p.uscito_il < p.dal) return "L'uscita non può essere prima dell'abbonamento";
    const fine = x => x.uscito_il || '9999-12-31';
    for (const q of (periodi || []).filter(q => q.id !== p.id)) {
      if (!p.uscito_il && !q.uscito_il) return "C'è già un periodo aperto: prima scrivi la sua uscita";
      if (p.dal <= fine(q) && q.dal <= fine(p)) return 'Si sovrappone a un altro periodo';
    }
    return '';
  }

  // Nota Pagine 094 S6 (Ignazio 25/10: «potrebbe avere il ticket solo 1 dei 2»): il posto di una persona su un biglietto. Il biglietto sta su una scheda:
  // se è la sua (`mio`) il suo posto è «Personale» (contatto), se è quella del compagno/a collegato è «Compagno/a» (compagno). Gli ospiti non accendono nessuno.
  const postoSuo = (b, mio) => !!(mio ? b.contatto : b.compagno);

  // Targhette BBS · WES · CEP accanto al nome: BBS/WES accese se la persona ha il SUO posto su un biglietto per l'evento in vendita (S6: prima bastava
  // un biglietto della coppia, anche solo con il compagno/a o gli ospiti) (attivi = { bbs, wes }, mesi da eventoAttivo); CEP accesa se oggi è dentro un
  // periodo di abbonamento. eMio(b) = il biglietto sta sulla scheda della persona (la scheda: b.contatto_id === id; il Profilo: b.mio)
  function targheSegni(biglietti, periodiCep, oggi, attivi, eMio) {
    const b = biglietti || [], a = attivi || {};
    const conPosti = tipo => { const m = a[tipo.toLowerCase()]; return !!m && b.some(x => x.tipo === tipo && x.evento === m && postoSuo(x, eMio(x))); };
    return {
      bbs: conPosti('BBS'),
      wes: conPosti('WES'),
      cep: (periodiCep || []).some(p => p.dal <= oggi && (!p.uscito_il || p.uscito_il >= oggi)),
    };
  }

  // Ultimo giorno del mese di `giorno` (AAAA-MM-GG), es. 2026-09-17 → 2026-09-30
  function fineMese(giorno) {
    const [a, m] = String(giorno).split('-').map(Number);
    const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
    return `${a}-${String(m).padStart(2, '0')}-${String(ultimo).padStart(2, '0')}`;
  }

  // Ultimo giorno del mese prima di `giorno`, es. 2026-10-05 → 2026-09-30
  function fineMesePrecedente(giorno) {
    const [a, m] = String(giorno).split('-').map(Number);
    return fineMese(`${m === 1 ? a - 1 : a}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}-01`);
  }

  // Il CEP si paga il 1° del mese a Network 21 e l'Admin lo scopre qualche giorno dopo (Ignazio 17/09):
  // fino al 20 del mese il rinnovo del mese in corso non è ancora sicuro
  const GIORNO_RINNOVO_SICURO = 20;
  const rinnovoDaVerificare = oggi => Number(String(oggi).slice(8, 10)) <= GIORNO_RINNOVO_SICURO;

  // «Non ha rinnovato» (cantiere 20, Ignazio 17/09): chi non paga il 1° è stato abbonato fino alla fine del mese
  // prima; mai prima dell'inizio del periodo (ha appena pagato: si chiude il giorno stesso)
  function dataUscitaCep(dal, oggi) {
    const fine = fineMesePrecedente(oggi);
    return fine < dal ? dal : fine;
  }

  // Nota Pagine 070 (Ignazio 24/10/2026): il CEP dalla targhetta, per l'Admin (Mappa e testata della scheda).
  // «Togli»: il periodo di oggi si chiude come «Non ha rinnovato» (dataUscitaCep: i mesi passati restano contati); se è cominciato in questo
  // mese si toglie del tutto, perché non è mai partito. { id, uscito_il } · { id, elimina: true } · null se oggi non è abbonato
  function cepDaTogliere(periodi, oggi) {
    const p = (periodi || []).find(x => x.dal <= oggi && (!x.uscito_il || x.uscito_il >= oggi));
    if (!p) return null;
    return p.dal >= String(oggi).slice(0, 8) + '01' ? { id: p.id, elimina: true } : { id: p.id, uscito_il: dataUscitaCep(p.dal, oggi) };
  }
  // «È abbonato al CEP?» Sì: se l'ultimo periodo si è chiuso alla fine del mese scorso o dopo (un «Togli» di troppo, un rinnovo saputo tardi) si riapre
  // lui e l'abbonamento resta uno solo; altrimenti un periodo nuovo dal 1° del mese, come `segna_mio_cep` del Profilo. { id, dal, uscito_il: null } · { dal, uscito_il: null }
  function cepDaAccendere(periodi, oggi) {
    const ultimo = [...(periodi || [])].sort((a, b) => String(b.dal).localeCompare(String(a.dal)))[0];
    if (ultimo && ultimo.uscito_il && ultimo.dal <= oggi && ultimo.uscito_il >= fineMesePrecedente(oggi)) return { id: ultimo.id, dal: ultimo.dal, uscito_il: null };
    return { dal: String(oggi).slice(0, 8) + '01', uscito_il: null };
  }

  // Riga sotto «CEP» nella scheda (cantiere 20 lavoro 3, Ignazio 17/09): con un periodo aperto oggi
  // «dal 01/06/2026 · abbonato fino al 30/09/2026» (fine del mese in corso, si sposta da sola ogni mese finché
  // l'Admin non chiude il periodo), fino al 20 del mese con «· rinnovo del 1° da verificare»;
  // altrimenti «Non abbonato ora»; senza periodi «Mai abbonato» (nota 094 S5, prima «dal → uscito il»)
  function descrizioneCep(periodiCep, oggi) {
    const p = (periodiCep || []).find(x => x.dal <= oggi && (!x.uscito_il || x.uscito_il >= oggi));
    if (p) return `dal ${data(p.dal)} · abbonato fino al ${data(fineMese(oggi))}${rinnovoDaVerificare(oggi) && p.dal < oggi.slice(0, 8) + '01' ? ' · rinnovo del 1° da verificare' : ''}`;
    return (periodiCep || []).length ? 'Non abbonato ora' : 'Mai abbonato';
  }

  // Targhette per tutta la Lista Nomi: { id contatto: {bbs, wes, cep} }. Le coppie collegate (id, compagno_id)
  // condividono i segni: un biglietto sulla scheda di uno accende anche l'altro
  function targhePerContatto(biglietti, periodiCep, coppie, oggi, attivi) {
    const altro = {};
    for (const c of coppie || []) if (c.compagno_id) { altro[c.id] = c.compagno_id; altro[c.compagno_id] = c.id; }
    const perId = {}, aggiungi = (id, chiave, riga) => { for (const x of [id, altro[id]]) if (x) ((perId[x] = perId[x] || { b: [], p: [] })[chiave]).push(riga); };
    for (const b of biglietti || []) aggiungi(b.contatto_id, 'b', b);
    for (const p of periodiCep || []) aggiungi(p.contatto_id, 'p', p);
    const esito = {};
    for (const id of Object.keys(perId)) esito[id] = targheSegni(perId[id].b, perId[id].p, oggi, attivi, b => b.contatto_id === id);
    return esito;
  }

  // Nota Pagine 069 (Ignazio 22/10/2026: «il CEP è unico perché va per codice»): un CEP attivo su una scheda vale per tutte le schede con lo stesso
  // codice Amway (il collaboratore e il titolare, la stessa persona in più liste). `codici`: [{ id, codice_amway }]. Solo il CEP: i biglietti restano per persona.
  function cepPerCodice(targhe, codici) {
    const t = { ...(targhe || {}) }, perCodice = {};
    for (const c of codici || []) if (c.codice_amway) (perCodice[c.codice_amway] = perCodice[c.codice_amway] || []).push(c.id);
    for (const ids of Object.values(perCodice)) {
      if (!ids.some(id => t[id] && t[id].cep)) continue;
      for (const id of ids) t[id] = { bbs: false, wes: false, ...(t[id] || {}), cep: true };
    }
    return t;
  }

  // Date nel fuso di Roma: lunga «11/12/2024», breve «11/12/24»
  function data(iso, breve) {
    if (!iso) return '';
    return new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit',
      year: breve ? '2-digit' : 'numeric' }).format(new Date(iso));
  }

  // «Chi è»: i dati personali nell'ordine deciso da Ignazio (25/09, MB Project → Scheda Contatto: «per avere una sequenza o un flow»),
  // lo stesso nel modulo Nuovo/Modifica e nella sezione Dati della scheda. [colonna di `contatti`, etichetta]
  const DATI_PERSONA = [['fascia_eta', 'Età'], ['compleanno', 'Compleanno'], ['sesso', 'Sesso'], ['professione', 'Professione'], ['lavoro', 'Lavoro'], ['citta', 'Località']];
  const SESSI = [['F', 'Donna'], ['M', 'Uomo']];   // le scelte in ordine alfabetico (Ignazio 21/12/2026), anche Tipo di lavoro, Personalità, Relazione
  const LAVORI = [['altro', 'Altro'], ['autonomo', 'Autonomo'], ['dipendente', 'Dipendente']];   // «Altro» (nota 098, Ignazio 27/10): migrazione 20261027055000
  const nomeScelta = (elenco, v) => (elenco.find(x => x[0] === v) || [v, v])[1];   // il valore salvato → la parola che si legge
  // «Da completare» (nota Fondamenta 016, Ignazio 31/10): le schede a cui manca il sesso o la città, una domanda per volta.
  // Prima il sesso (`senzaSesso` = gli id letti da `contatti`: la Lista non ha il campo), poi la città; mai gli archiviati, mai chi è stato saltato.
  function daCompletare(righe, { utenteId, senzaSesso, saltati } = {}) {
    const mie = (righe || []).filter(r => r.user_id === utenteId && r.categoria !== 'Archiviato' && !r.eliminato), via = saltati || new Set();
    const per = (campo, scelte) => scelte.filter(r => !via.has(r.id + ':' + campo)).sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'it', { sensitivity: 'base' }))
      .map(r => ({ id: r.id, nome: r.nome, campo }));
    return [...per('sesso', senzaSesso ? mie.filter(r => senzaSesso.has(r.id)) : []), ...per('citta', mie.filter(r => !(r.citta || '').trim()))];
  }
  // La provincia tra parentesi dopo la città (Ignazio 31/10: «Scicli (RG)»), dall'elenco ISTAT dei comuni (`dati/comuni.json`: nome senza accenti
  // e in minuscolo → sigla; i nomi che stanno in più province non ci sono). Già con le parentesi, o non nell'elenco (frazione, estero): resta come è scritta.
  const chiaveComune = t => String(t || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’]/g, "'").replace(/-/g, ' ')
    .replace(/\s*'\s*/g, "'").replace(/\s+/g, ' ').trim();
  function cittaConProvincia(testo, comuni) {
    const t = String(testo || '').replace(/\s+/g, ' ').trim();
    if (!t || /[()]/.test(t) || !comuni) return t;
    const sigla = comuni[chiaveComune(t)];
    return sigla ? `${t} (${sigla})` : t;
  }
  // Le città già scritte più spesso nella sua Lista, per il tocco veloce (le stesse parole, come le ha scritte)
  // Nota Pagine 174 (Ignazio 02/11: «nei campi con le scelte… man mano che scrivi ti compare quello che ti serve»): le voci che contengono quello che si
  // scrive, senza badare a maiuscole e accenti. `voci` = [[valore, nome, …]]; senza testo tutte.
  const piano = t => String(t || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const vociScritte = (voci, testo) => (piano(testo) ? (voci || []).filter(v => piano(v[1]).includes(piano(testo))) : (voci || []).slice());
  // La Località (nota 174): prima le città che si usano già, poi i comuni che cominciano così («Torino (TO)»), al massimo `n` in tutto; una città fuori
  // elenco (estera) si scrive com'è. `comuni` = dati/comuni.json ({ «torre del greco»: 'NA' }); prima i nomi più corti («tor» → Torino, Tortona…). → [[valore, nome, nota]]
  const PICCOLE = new Set(['di', 'del', 'della', 'dei', 'delle', 'de', 'da', 'e', 'la', 'il', 'lo', 'le', 'sul', 'sulla', 'sui', 'al', 'alla', 'in', 'a', 'con', 'sopra', 'sotto']);
  const nomeComune = k => k.split(' ').map((p, i) => (i && PICCOLE.has(p) ? p : p.replace(/(^|')([a-zà-ù])/g, (x, a, b) => a + b.toUpperCase()))).join(' ');
  function cittaSuggerite(testo, frequenti, comuni, n = 6) {
    const t = chiaveComune(testo);
    const usate = (frequenti || []).filter(x => !t || chiaveComune(x).includes(t)).map(x => [x, x, 'la usi già']);
    const gia = new Set(usate.map(x => chiaveComune(x[0].replace(/\s*\([^)]*\)\s*$/, ''))));
    const dai = t && comuni ? Object.keys(comuni).filter(k => k.startsWith(t) && !gia.has(k)).sort((a, b) => a.length - b.length || a.localeCompare(b, 'it')).slice(0, Math.max(0, n - usate.length)).map(k => { const v = `${nomeComune(k)} (${comuni[k]})`; return [v, v, '']; }) : [];
    return [...usate.slice(0, n), ...dai];
  }
  function cittaFrequenti(righe, utenteId, n = 5) {
    const conti = new Map();
    (righe || []).forEach(r => { const c = (r.citta || '').trim(); if (c && r.user_id === utenteId) conti.set(c, (conti.get(c) || 0) + 1); });
    return [...conti].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'it')).slice(0, n).map(x => x[0]);
  }

  // ── Vendite (cantiere 26) ──
  // I 5 brand del modulo «Vendita» di Glide, con il colore della targhetta.
  const BRAND = [['Artistry', 'var(--brand-artistry)'], ['eSpring', 'var(--brand-espring)'], ['Home', 'var(--brand-home)'], ['Nutrilite/XS', 'var(--brand-nutrilite)'], ['Persona', 'var(--brand-persona)']];
  const coloreBrand = b => (BRAND.find(x => x[0] === b) || [null, 'var(--brand-altro)'])[1];

  // Targhette Brand nella testata della scheda (lavoro 6): i 5 brand, accesi quelli che il cliente ha comprato
  // (contano anche le promo ancora da consegnare: le ha comprate).
  const brandComprati = vendite => BRAND.map(([nome, colore]) => ({ nome, colore, acceso: (vendite || []).some(v => v.brand === nome) }));

  // Chi ha la sezione «Vendite» nella scheda (Ignazio 18/09): chi è Cliente; e chi ha già una vendita, anche se cambia categoria.
  const haVendite = (c, vendite) => c.categoria === 'Cliente' || !!(vendite && vendite.length);

  // Promo con consegna differita (lavoro 4 e 4 ter): `consegna` è la data PREVISTA; la vendita conta solo quando il partner
  // conferma con «📦 Ordine fatto» (`ordinata_il`, il giorno vero). Fino ad allora è «da consegnare»: nell'elenco, fuori dai totali,
  // anche se la data prevista è passata (allora è «da confermare», arancione).
  const daConsegnare = v => !!v.consegna && !v.ordinata_il;
  const daConfermare = (v, oggi) => daConsegnare(v) && v.consegna < oggi;
  // Consegna lontana (nota Azioni 033, Ignazio 22/10: una vendita del 20/10 era finita al 02/05/2027 e non contava da nessuna parte): una data di
  // consegna oltre GIORNI_CONSEGNA_LONTANA da oggi fa chiedere conferma nel modulo vendita. `consegna` e `oggi` «AAAA-MM-GG»; vuota = no.
  const GIORNI_CONSEGNA_LONTANA = 60;
  const consegnaLontana = (consegna, oggi) => {
    if (!consegna || !oggi) return false;
    const giorni = Math.round((Date.parse(consegna + 'T12:00:00Z') - Date.parse(oggi + 'T12:00:00Z')) / 86400000);
    return giorni > GIORNI_CONSEGNA_LONTANA;
  };

  // Totali della scheda dalle righe di `vendite_conti`: si sommano i numeri interi e si arrotonda solo a schermo (come Glide).
  // `attesaVp` = VP delle vendite ancora da consegnare (fuori dai VP).
  // Nota Pagine 099 (Ignazio 27/10): una vendita ha due momenti, 💶 il pagamento (`data`: soldi e provvigione) e 📦 l'ordine (`conta_il`: i VP).
  // Una vendita è sempre pagata: provvigione e guadagno netto contano tutte; i VP solo quelle con l'ordine fatto.
  const somma = (righe, k) => righe.reduce((t, v) => t + Number(v[k] || 0), 0);
  function totaliVendite(vendite) {
    const tutte = vendite || [];
    return { vp: somma(tutte.filter(v => !daConsegnare(v)), 'vp'), provvigione: somma(tutte, 'provvigione'), netto: somma(tutte, 'guadagno_netto'),
      attesaVp: somma(tutte.filter(daConsegnare), 'vp') };
  }
  // Nota 099: dove sta una vendita in un mese (`ym` = 'AAAA-MM'): 'tutto' (pagata e ordinata nel mese, una riga come prima), 'pagamento' (pagata nel mese,
  // l'ordine è in un altro mese o non ancora fatto), 'ordine' (ordinata nel mese, pagata prima), null (non tocca il mese).
  function momentoNelMese(v, ym) {
    const p = String(v.data || '').slice(0, 7) === ym, o = !!v.conta_il && v.conta_il.slice(0, 7) === ym;
    return p && o ? 'tutto' : p ? 'pagamento' : o ? 'ordine' : null;
  }
  // Nota 099: le due righe di una vendita, uguali nella scheda e nella pagina Vendite. `n` = numero(). Torna { pagamento, ordine } in parole:
  // «Pagata il 12/01 · incassato 120,00 € · provvigione 18,00 €» (sul sito: «Pagata sul sito il …») e «Ordine del 27/10 · 45 VP» oppure
  // «Ordine previsto il 15/11 · VP all'ordine».
  function momentiVendita(v) {
    const soldi = [!v.sulSito && v.incassato != null ? 'incassato ' + numero(v.incassato, true) : '', 'provvigione ' + numero(v.provvigione, true)].filter(Boolean);
    return {
      pagamento: [(v.sulSito ? 'Pagata sul sito il ' : 'Pagata il ') + data(v.data), ...soldi].join(' · '),
      ordine: daConsegnare(v) ? `Ordine previsto il ${data(v.consegna)} · VP all'ordine` : `Ordine del ${data(v.conta_il || v.data)} · ${numero(v.vp)} VP`,
    };
  }

  // La vendita «pagata sul sito» (cliente con account: paga l'azienda, nota Pagine 078 decisione 7). Una regola sola per il modulo vendita e per la
  // linguetta «Provvigioni» del Report (nota 074). `dal` = account_cliente_dal del cliente; `v` = la vendita con data, incassato, prezzo_pubblico e
  // pagato_con, null per una vendita nuova, undefined se l'incasso non si è letto. Nuova: sempre, se il cliente ha l'account. Già salvata: se è del
  // giorno dell'account o dopo e non ha incassato, prezzo al pubblico né modo di pagamento (le vendite vecchie di chi ha preso l'account dopo restano normali).
  const pagataSulSito = (dal, v) => !!dal && (v === null || (!!v && dal <= v.data && v.incassato == null && v.prezzo_pubblico == null && !v.pagato_con));

  // Linguetta «Provvigioni» del Report (nota Pagine 074, Ignazio 24/10): `righe` = le vendite lette per l'anno (righe di vendite_conti con, in più,
  // incassato e `sulSito`). Nota 099 (Ignazio 27/10): il mese ha le vendite che lo toccano (momentoNelMese): VP Totali = gli ordini del mese (conta_il);
  // provvigione, guadagno netto, incassato, sconti e «pagate sul sito» = le vendite pagate nel mese (data), anche se l'ordine è dopo o non ancora fatto;
  // `attesaVp` = VP delle vendite pagate nel mese e ancora da consegnare. `mese` = 'AAAA-MM-01'.
  // Torna { ym, vendite (dalla più nuova, col giorno che conta nel mese), totali, incassato, sconti, sulSito }.
  function provvigioniMese(righe, mese) {
    const ym = mese.slice(0, 7), giorno = v => (momentoNelMese(v, ym) === 'ordine' ? v.conta_il : v.data) || '';
    const vendite = (righe || []).filter(v => momentoNelMese(v, ym)).sort((a, b) => (giorno(b) < giorno(a) ? -1 : 1));
    const pagate = vendite.filter(v => momentoNelMese(v, ym) !== 'ordine'), ordinate = vendite.filter(v => momentoNelMese(v, ym) !== 'pagamento');
    const totali = { vp: somma(ordinate, 'vp'), provvigione: somma(pagate, 'provvigione'), netto: somma(pagate, 'guadagno_netto'), attesaVp: somma(pagate.filter(daConsegnare), 'vp') };
    return { ym, vendite, totali, incassato: somma(pagate, 'incassato'), sconti: somma(pagate, 'sconto'), sulSito: pagate.filter(v => v.sulSito).length };
  }
  // Nota Pagine 098 (Ignazio 27/10, «A»): gli sconti del mese in Vendite. `m` = provvigioniMese(...). Le vendite che contano con uno sconto: per ognuna
  // lo sconto, il totale (prezzo al pubblico, se no incassato + sconto) e la percentuale; il mese: sconti su incassato + sconti di tutte le vendite che contano.
  function scontiMese(m) {
    const righe = (m.vendite || []).filter(v => momentoNelMese(v, m.ym) !== 'ordine' && Number(v.sconto) > 0).map(v => {   // nota 099: le vendite pagate nel mese
      const sconto = Number(v.sconto), totale = Number(v.prezzo_pubblico) || Number(v.incassato || 0) + sconto;
      return { v, sconto, totale, percentuale: totale ? Math.round(sconto / totale * 100) : null };
    });
    const totale = Number(m.incassato || 0) + Number(m.sconti || 0);
    return { righe, sconto: Number(m.sconti || 0), totale, percentuale: totale ? Math.round(Number(m.sconti || 0) / totale * 100) : null };
  }
  // L'anno SOLARE (gennaio-dicembre: sono soldi, si confrontano con il conto e la dichiarazione): i totali dell'anno e dodici righe, una per mese, con VP e
  // provvigione; `futuro` = il mese non è ancora cominciato. `oggi` = 'AAAA-MM-GG'. Nota 099: la stessa regola del mese (provvigioniMese), mese per mese:
  // i VP degli ordini, la provvigione delle vendite pagate; `vendite` = quante vendite toccano il mese.
  const MESI_ANNO = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
  function provvigioniAnno(righe, anno, oggi) {
    const mesi = MESI_ANNO.map((nome, i) => {
      const mese = `${anno}-${String(i + 1).padStart(2, '0')}-01`, m = provvigioniMese(righe, mese);
      return { mese, nome, vp: m.totali.vp, provvigione: m.totali.provvigione, netto: m.totali.netto, vendite: m.vendite.length, futuro: mese.slice(0, 7) > String(oggi).slice(0, 7) };
    });
    return { totali: { vp: somma(mesi, 'vp'), provvigione: somma(mesi, 'provvigione'), netto: somma(mesi, 'netto') }, mesi };
  }

  // Il prossimo riordino del cliente (da oggi in poi), per la riga «🔁 Prossimo riordino».
  // Nota Pagine 051 (Ignazio 11-12/10/2026): per ogni brand conta solo la vendita più recente: una vendita nuova dello stesso brand
  // sostituisce il riordino della vecchia, anche con la consegna lontana (promo pagata in anticipo). A parità di giorno vale la prima
  // dell'elenco (la scheda le legge dalla più nuova). Una vendita senza brand fa storia a sé.
  function prossimoRiordino(vendite, oggi) {
    const ultima = new Map();
    (vendite || []).forEach((v, i) => { const k = v.brand || '#' + i, u = ultima.get(k); if (!u || (v.data || '') > (u.data || '')) ultima.set(k, v); });
    return [...ultima.values()].filter(v => v.riordino && v.riordino >= oggi).sort((a, b) => a.riordino < b.riordino ? -1 : 1)[0] || null;
  }

  // Admin → Fattore di conversione (lavoro 1 bis): dal giorno e dal numero scritti alla riga da salvare. `{ riga }` oppure `{ errore }`.
  // L'FC di Amway è un numero piccolo con 5 decimali (2,21759 · 2,26194): fuori da 1–5 è quasi certamente un errore di battitura.
  function rigaFattore(dal, valore) {
    const x = Number(String(valore == null ? '' : valore).trim().replace(',', '.'));
    if (!dal) return { errore: 'Scrivi da che giorno vale' };
    if (!String(valore || '').trim() || !isFinite(x)) return { errore: 'Scrivi il fattore, es. 2,26194' };
    if (x < 1 || x > 5) return { errore: 'Il fattore sembra sbagliato: di solito è tra 2 e 3' };
    return { riga: { dal, valore: Math.round(x * 100000) / 100000 } };
  }
  const numeroFattore = v => Number(v).toLocaleString('it-IT', { minimumFractionDigits: 5, maximumFractionDigits: 5 });

  // Modulo «Vendita» (lavoro 3b): dai campi scritti alla riga da salvare. `{ riga }` oppure `{ errore }` (cosa manca).
  // I numeri si scrivono all'italiana («88,47») o con il punto. Il riordino è obbligatorio (come in Glide),
  // tranne che modificando una vendita dello storico che non l'aveva (`senzaRiordino`).
  // Nota Pagine 054 (Ignazio 14/10/2026): `aRottura` = il pezzo si riordina quando si rompe: niente data (quindi niente telefonata),
  // e `durata` facoltativa («di solito dura N mesi», da 1 a 120), solo da leggere.
  function rigaVendita(v, senzaRiordino) {
    const num = t => { const x = String(t == null ? '' : t).trim().replace(/\s/g, '').replace(',', '.'); return x === '' ? null : Number(x); };
    const vp = num(v.vp), sconto = num(v.sconto), prodotto = String(v.prodotto || '').trim();
    if (!v.data) return { errore: 'Manca la data di vendita' };
    if (!BRAND.some(b => b[0] === v.brand)) return { errore: 'Scegli il brand' };
    if (!prodotto) return { errore: 'Scrivi il prodotto' };
    if (vp === null || !isFinite(vp) || vp < 0) return { errore: 'Scrivi i VP della vendita' };
    if (sconto !== null && (!isFinite(sconto) || sconto < 0)) return { errore: 'Lo sconto non è un numero' };
    if (v.consegna && v.consegna < v.data) return { errore: 'La consegna è prima della vendita' };
    const differita = v.consegna && v.consegna !== v.data;
    if (differita && v.ordinata_il && v.ordinata_il < v.data) return { errore: 'L\'ordine è prima della vendita' };
    // V2 (22/10): `durata` c'è anche con «Fra N mesi» (i mesi scelti, così la prossima volta si propongono gli stessi); con una data scelta a mano no
    const durata = num(v.durata);
    if (durata !== null && (!Number.isInteger(durata) || durata < 1 || durata > 120)) return { errore: 'Quanto dura: scrivi i mesi, da 1 a 120' };
    if (v.aRottura) v = { ...v, riordino: '' };
    // V2b (Ignazio 22/10): il riordino è facoltativo; senza, il cliente torna nella coda dei contatti alla sua data di rientro (`senzaRiordino` non serve più)
    if (v.riordino && v.riordino < (v.consegna || v.data)) return { errore: v.consegna ? 'Il riordino è prima della consegna' : 'Il riordino è prima della vendita' };
    return { riga: { data: v.data, brand: v.brand, prodotto: prodotto.slice(0, 50), vp: Math.round(vp * 100) / 100,
      sconto: Math.round((sconto || 0) * 100) / 100, consegna: differita ? v.consegna : null, ordinata_il: differita && v.ordinata_il ? v.ordinata_il : null, riordino: v.riordino || null,
      riordino_a_rottura: !!v.aRottura, durata_mesi: durata } };
  }
  // ── V2 (Verifica Vendite, Ignazio 22/10/2026): il riordino con una domanda sola, «Quando lo risento?» ──
  // fra N mesi (proposto dalla durata solita) · scegli la data · nessun riordino (V2b: facoltativo, via «A rottura»). Stessi campi nel database;
  // le vendite vecchie «a rottura» restano com'erano e si leggono come «nessun riordino».
  const MESI_RIORDINO = [1, 2, 3, 4, 6, 12];
  // la data N mesi dopo `base` (la consegna o la vendita): stesso giorno, o l'ultimo del mese se quel giorno non c'è (31/01 + 1 = 28/02)
  function riordinoFra(base, mesi) {
    const [a, m, g] = String(base).split('-').map(Number);
    const tot = (m - 1) + Number(mesi), na = a + Math.floor(tot / 12), nm = tot % 12 + 1;
    const ultimo = new Date(Date.UTC(na, nm, 0)).getUTCDate();
    return `${na}-${String(nm).padStart(2, '0')}-${String(Math.min(g, ultimo)).padStart(2, '0')}`;
  }
  // i mesi interi fra due date («2026-10-22» → «2026-12-22» = 2)
  function mesiFra(da, a) {
    const [a1, m1, g1] = String(da).split('-').map(Number), [a2, m2, g2] = String(a).split('-').map(Number);
    return (a2 - a1) * 12 + (m2 - m1) - (g2 < g1 ? 1 : 0);
  }
  // come si legge una vendita già salvata: { modo: 'fra' | 'data' | 'nessuno', mesi, data } (null = vendita nuova, niente scelto)
  function modoRiordino(v) {
    if (!v) return { modo: null, mesi: null, data: '' };
    if (v.riordino_a_rottura || !v.riordino) return { modo: 'nessuno', mesi: null, data: '' };
    const fra = v.durata_mesi && riordinoFra(v.consegna || v.data, v.durata_mesi) === v.riordino;
    return fra ? { modo: 'fra', mesi: v.durata_mesi, data: v.riordino } : { modo: 'data', mesi: null, data: v.riordino };
  }
  // la proposta per una vendita nuova: l'ultima vendita dello stesso prodotto (maiuscole a parte), se no dello stesso brand, che dice quando risentirlo.
  // «Nessun riordino» se quella era a rottura (V2b); se no «Fra N mesi», con N = i mesi scelti allora o quelli fra vendita (o consegna) e riordino (1-120). null se niente.
  function propostaRiordino(vendite, prodotto, brand) {
    const utili = (vendite || []).filter(v => v.riordino_a_rottura || v.riordino).slice().sort((x, y) => (x.data < y.data ? 1 : x.data > y.data ? -1 : 0));
    const nome = String(prodotto || '').trim().toLowerCase();
    const v = (nome && utili.find(x => String(x.prodotto || '').trim().toLowerCase() === nome)) || utili.find(x => x.brand === brand);
    if (!v) return null;
    if (v.riordino_a_rottura) return { modo: 'nessuno', mesi: null };
    const mesi = v.durata_mesi || mesiFra(v.consegna || v.data, v.riordino);
    return mesi >= 1 && mesi <= 120 ? { modo: 'fra', mesi } : null;
  }

  // Un importo scritto a mano («135,50», «135.5», vuoto): null se vuoto, NaN se non è un numero valido (negativo compreso), se no arrotondato ai centesimi
  // (nota Pagine 052: prezzo al pubblico e incassato).
  // Nota Pagine 260 (Ignazio 20/12/2026): nella casella si può scrivere anche un calcolo («25+13,50», «3×12,90»): quando il testo non è già un numero
  // lo legge `calcolo`, così un numero normale dà lo stesso risultato di prima.
  function importo(t) {
    const s = String(t == null ? '' : t).trim().replace(/\s/g, '').replace(',', '.');
    if (s === '') return null;
    let x = Number(s);
    if (!isFinite(x)) x = calcolo(t);
    return isFinite(x) && x >= 0 ? Math.round(x * 100) / 100 : NaN;
  }
  // Un calcolo scritto in una casella degli importi (nota Pagine 260): numeri con la virgola o il punto, e i segni + − × ÷ (anche - * x / :, quelli della
  // tastiera del Mac); prima × e ÷, poi + e −, come sulla calcolatrice. Niente eval: si leggono solo numeri e segni, uno dopo l'altro.
  // null se vuoto; NaN se è scritto male (un segno in fondo o all'inizio, due segni o due numeri di fila, una lettera, diviso zero); se no il risultato.
  const SEGNI_CALCOLO = { '+': '+', '-': '-', '−': '-', '–': '-', '*': '*', '×': '*', 'x': '*', 'X': '*', '/': '/', '÷': '/', ':': '/' };
  function calcolo(t) {
    const s = String(t == null ? '' : t).replace(/\s/g, '');
    if (s === '') return null;
    const pezzi = s.match(/\d+(?:[.,]\d+)?|[.,]\d+|./g);
    if (pezzi.length % 2 === 0) return NaN;
    const num = p => (/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(p) ? Number(p.replace(',', '.')) : NaN);
    let totale = 0, segno = 1, termine = num(pezzi[0]);
    for (let i = 1; i < pezzi.length; i += 2) {
      const op = SEGNI_CALCOLO[pezzi[i]], n = num(pezzi[i + 1]);
      if (!op || Number.isNaN(n) || Number.isNaN(termine)) return NaN;
      if (op === '*') termine *= n;
      else if (op === '/') { if (n === 0) return NaN; termine /= n; }
      else { totale += segno * termine; segno = op === '+' ? 1 : -1; termine = n; }
    }
    return Number.isNaN(termine) ? NaN : totale + segno * termine;
  }
  // C'è un calcolo nella casella? (un segno dopo un numero: «25+13,50» sì, «135,50» e «-5» no)
  const eCalcolo = t => /\d\s*[-+−–*×xX/÷:]/.test(String(t == null ? '' : t));
  // La riga sotto la casella, accanto ai tasti (nota Pagine 260): «= 38,50» col calcolo giusto, niente mentre si scrive il segno o senza calcolo,
  // e in parole semplici quando non torna. { testo, errore }
  function rigaCalcolo(t) {
    if (!eCalcolo(t)) return { testo: '', errore: false };
    if (/[-+−–*×xX/÷:]\s*$/.test(String(t))) return { testo: '', errore: false };   // sta ancora scrivendo
    const x = calcolo(t);
    if (!isFinite(x)) return { testo: 'Il calcolo non torna', errore: true };
    if (x < 0) return { testo: 'Il risultato è sotto zero', errore: true };
    return { testo: '= ' + numero(Math.round(x * 100) / 100), errore: false };
  }
  // Nota Pagine 065 (Ignazio 19/10/2026, versione «A, da solo»): lo sconto = prezzo al pubblico − incassato, quando ci sono tutti e due e il prezzo
  // non è sotto l'incassato (null se no). Lo sconto scritto a mano resta: `scontoAMano` dice se uno sconto già salvato è diverso dalla differenza.
  const scontoCalcolato = (prezzo, incassato) => (prezzo == null || incassato == null || !isFinite(prezzo) || !isFinite(incassato) || prezzo < incassato ? null : Math.round((prezzo - incassato) * 100) / 100);
  const scontoAMano = (sconto, prezzo, incassato) => sconto != null && Number(sconto) > 0 && scontoCalcolato(prezzo, incassato) !== Math.round(Number(sconto) * 100) / 100;
  // La riga del prezzo (nota Pagine 052, Ignazio 13/10: nel modulo e sotto ogni vendita della scheda): «Sconto 15,00 € (10%) · il cliente paga 135,00 €».
  // Senza prezzo al pubblico (o prezzo zero) niente riga; senza sconto «Sconto 0,00 €», senza percentuale.
  function rigaPrezzo(prezzo, sconto) {
    const p = Number(prezzo), s = Number(sconto) || 0;
    if (prezzo == null || prezzo === '' || !isFinite(p) || p <= 0 || !isFinite(s) || s < 0) return '';
    return `Sconto ${numero(s, true)}${s ? ` (${Math.round(s / p * 100)}%)` : ''} · il cliente paga ${numero(Math.max(0, p - s), true)}`;
  }
  // Nota Pagine 082 (Ignazio 24/10): la provvigione giusta, con due conti a seconda di chi paga. È la STESSA regola della vista `vendite_conti`
  // (migrazione 20261024164000_vendite_conti_chi_paga.sql): ⚠️ si cambiano insieme. VP × FC è il valore SENZA IVA; il costo del partner è CON l'IVA
  // (88,47 VP × 2,26194 = 200,11 € → costo 244,13 €) e il prezzo al pubblico è il costo + 20%.
  //  · paga sul sito (`pagataSulSito`): provvigione = VP × FC × 0,20 (il 20% senza IVA che dà Amway); guadagno netto = provvigione
  //  · paga te: il tuo costo = VP × FC × IVA; provvigione (il guadagno a prezzo pieno) = costo × 0,20; guadagno netto = incassato − costo
  //    quando l'incassato c'è, altrimenti provvigione − sconto
  // `fc` = il fattore di conversione della vendita. null se mancano VP o fattore. Torna { costo (null sul sito), provvigione, netto }.
  const QUOTA_PROVVIGIONE = 0.20;
  const IVA = 1.22;   // l'IVA al 22% sul costo del partner
  function contiVendita({ vp, fc, sulSito, incassato, sconto }) {
    const v = Number(vp), f = Number(fc);
    if (vp == null || vp === '' || fc == null || fc === '' || !isFinite(v) || !isFinite(f)) return null;
    if (sulSito) { const p = v * f * QUOTA_PROVVIGIONE; return { costo: null, provvigione: p, netto: p }; }
    const costo = v * f * IVA, p = costo * QUOTA_PROVVIGIONE, inc = incassato == null || incassato === '' ? NaN : Number(incassato);
    return { costo, provvigione: p, netto: isFinite(inc) ? inc - costo : p - (Number(sconto) || 0) };
  }
  // Nota Pagine 078 e 082: i conti STIMATI del modulo vendita, mentre si scrive. Quelli veri si calcolano solo nel database (vista `vendite_conti`,
  // linguetta Vendite, Report › Provvigioni): questa è una copia da leggere, mai salvata, con la stessa regola (`contiVendita`) e il fattore di
  // conversione valido il giorno in cui la vendita conta (ordine fatto, se no consegna prevista, se no data di vendita: COALESCE(ordinata_il, consegna, data)).
  // `fattori` = righe di `fattori_conversione` { dal, valore }; `soldi` = { sulSito, incassato, sconto }. null se manca qualcosa (niente riga).
  function contiStimati(vp, { data, consegna, ordinata_il } = {}, fattori, soldi = {}) {
    const giorno = ordinata_il || consegna || data, v = Number(vp);
    if (vp == null || vp === '' || !giorno || !isFinite(v) || v <= 0 || !Array.isArray(fattori)) return null;
    const f = fattori.filter(x => x && x.dal && x.dal <= giorno).sort((a, b) => (a.dal < b.dal ? 1 : -1))[0];
    return f && isFinite(Number(f.valore)) ? contiVendita({ vp: v, fc: Number(f.valore), ...soldi }) : null;
  }
  // Piano vendite (Ignazio 28/12/2026): lo sconto toglie più di un quarto della provvigione? `k` = contiStimati(...). Solo un avviso: si salva lo stesso
  const scontoAlto = (k, sconto) => !!k && k.costo != null && Number(sconto) > k.provvigione / 4 + 0.005;   // lo sconto, non il netto: con un acconto il netto scende per altro
  // «1.234,56» (due decimali, all'italiana); con euro «1.234,56 €»
  const numero = (v, euro) => Number(v || 0).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (euro ? ' €' : '');

  // Nota Pagine 037 (Ignazio 07/10): il nome che si legge di una categoria; nel database resta il valore di sempre («Unlinked»)
  const NOMI_CATEGORIA = { 'Unlinked': 'Non collegato' };
  const SPIEGA_CATEGORIA = { 'Unlinked': 'Conosciuto/a, nessun recapito' };
  const nomeCategoria = c => NOMI_CATEGORIA[c] || c;
  // Ignazio 21/12/2026: le scelte in ordine alfabetico (le liste con un ordine loro, come Età, Quanti figli, Sì/No e i mesi, restano come sono).
  // `inOrdine`: voci [[valore, nome, …]] per nome · `categorieInOrdine`: le categorie per il nome che si legge («Non collegato» alla N)
  const alfa = (a, b) => String(a).localeCompare(String(b), 'it', { sensitivity: 'base' });
  const inOrdine = voci => [...voci].sort((a, b) => alfa(a[1], b[1]));
  const categorieInOrdine = ks => [...ks].sort((a, b) => alfa(nomeCategoria(a), nomeCategoria(b)));
  // Nota Pagine 196 (Ignazio 24/11: «rimane Partner ma ha in più la pillola inattivo»): un partner fermo segnato inattivo dalla Mappa è una scheda «Ex Partner/Cliente»
  // con il codice Amway (così i contatti con lui contano, regole dei conteggi intatte); a vista si legge «Partner» con la pillola «⏸ Inattivo». `codici`: un Set di id
  // delle schede che hanno il codice (quando la riga non lo porta con sé)
  const eInattivo = (c, codici) => !!c && c.categoria === 'Ex Partner/Cliente' && !!(c.codice_amway || (codici && codici.has(c.id)));
  const nomeCategoriaDi = (c, codici) => (!c || !c.categoria ? '' : eInattivo(c, codici) ? 'Partner' : nomeCategoria(c.categoria));

  // Nota Pagine 228 (Ignazio 02/12/2026): la «Libreria Prompt» della scheda Partner. I testi stanno nella tabella `prompt_templates` con i segnaposto
  // {{campo}}; qui si preparano i dati del partner (`datiPrompt`) e si compila il testo (`compilaPrompt`): un segnaposto senza dato resta [DA COMPILARE].
  const DA_COMPILARE = '[DA COMPILARE]';
  const compilaPrompt = (testo, dati) => String(testo || '').replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (_, k) => {
    const v = dati && dati[k];
    return v === undefined || v === null || String(v).trim() === '' ? DA_COMPILARE : String(v);
  });
  // Nota Pagine 232 (Ignazio 03/12/2026: «utilizziamo solo la parte PLAT di ogni nota elaborata con [BSM] e [IF]»; «si» ai libri; «proviamo»):
  // con «Copia» l'app aggiunge al prompt il PLAT corto (punti, principi, azioni) delle 2-3 righe di `n21_plat` più adatte al caso: tracce BSM [IF]
  // e capitoli degli 8 libri [IF]. Vale per tutte e due (la partner incolla in un Claude gratuito, senza Evernote). I testi stanno solo nel database.
  // La scelta è un conto fisso: ogni tema in comune con il prompt vale 2, la categoria BSM uguale 1; si prendono le 3 righe con più punti (almeno 2),
  // a pari punti la più aggiornata; una riga sola per traccia o libro; nei prompt Prospect niente «Training avanzato». Le parole dei temi sono quelle
  // della riga «MB21:» delle note (25 parole: Tempo · Soldi · Paure · Credere · Decisione · … · Relazioni · Mentalità).
  // Nota Pagine 236 (Ignazio 05/12/2026, «si»): il materiale scelto per uso, non per tema. Nei prompt Prospect `evita` toglie le righe su paure
  // e sponsorizzazione (servono a chi costruisce il gruppo, non a chi viene contattato); ripresa_no cerca interesse, connessione e invito.
  const EVITA_PROSPECT = ['Paure', 'Sponsorizzare'];
  const TEMI_PROMPT = {
    primo_contatto: { temi: ['Contatti', 'Relazioni', 'Invito'], bsm: ['Lista e Contatti', 'Persone'], evita: EVITA_PROSPECT },
    prepara_telefonata: { temi: ['Contatti', 'Dare Seguito', 'Invito', 'Relazioni'], bsm: ['Lista e Contatti', 'Dare Seguito'], evita: EVITA_PROSPECT },
    ripresa_no: { temi: ['Invito', 'Contatti', 'Relazioni'], bsm: ['Lista e Contatti', 'Persone', 'Dare Seguito'], evita: EVITA_PROSPECT },
    perche_no: { temi: ['Dare Seguito', 'Relazioni'], bsm: ['Persone', 'Dare Seguito'], evita: EVITA_PROSPECT },
    agenda_1a1: { temi: ['Leadership', 'Relazioni'], bsm: ['Persone'] },
    feedback: { temi: ['Leadership', 'Relazioni'], bsm: ['Persone'] },
    piano_30_60_90: { temi: ['Sistema', 'Obiettivi'], bsm: ['Avvio', 'Sistema'] },
    follow_up: { temi: ['Dare Seguito', 'Sistema'], bsm: ['Sistema'] },
    // nota Pagine 244 (Ignazio 06/12/2026, «A»): il counseling verso il prossimo livello
    verso_livello: { temi: ['Obiettivi', 'Duplicazione', 'Costanza', 'Leadership'], bsm: ['Piano Marketing', 'Creare volume', 'Persone', 'Sistema'] },
    // nota Pagine 249 (Ignazio 07/12/2026): riprendere la relazione, anche solo una telefonata di piacere
    riconnessione: { temi: ['Relazioni', 'Amici', 'Famiglia', 'Contatti'], bsm: ['Persone', 'Lista e Contatti', 'Dare Seguito'], evita: EVITA_PROSPECT },
  };
  const PLAT_MAX = 3, PLAT_MIN_PUNTI = 2;
  // la categoria BSM di una traccia può averne due («Avvio · Dare Seguito»)
  const puntiPlat = (r, voglio) => {
    const temi = new Set(r.temi || []), bsm = String(r.bsm || '').split('·').map(x => x.trim());
    return 2 * voglio.temi.filter(t => temi.has(t)).length + (voglio.bsm.some(b => bsm.includes(b)) ? 1 : 0);
  };
  function scegliPlat(righe, codice, prospect) {
    const voglio = TEMI_PROMPT[codice];
    if (!voglio) return [];
    const viste = new Set();
    return (righe || [])
      .filter(r => r && r.plat && !(prospect && /Training avanzato/.test(r.bsm || '')) && !(r.temi || []).some(t => (voglio.evita || []).includes(t)))
      .map(r => ({ r, punti: puntiPlat(r, voglio) }))
      .filter(x => x.punti >= PLAT_MIN_PUNTI)
      .sort((a, b) => b.punti - a.punti || String(b.r.aggiornata_il || '').localeCompare(String(a.r.aggiornata_il || '')) || String(a.r.id).localeCompare(String(b.r.id)))
      .filter(x => { const k = x.r.oratore + '|' + x.r.titolo; if (viste.has(k)) return false; viste.add(k); return true; })
      .slice(0, PLAT_MAX)
      .map(x => x.r);
  }
  const nomePlat = r => `${r.oratore} — «${r.titolo}»${r.tipo === 'libro' && r.capitolo ? `, cap. «${r.capitolo}»` : ''}`;
  const TESTA_PLAT = 'Materiale N21 per questo caso (riassunti PLAT delle tracce BSM e dei libri). Basa la risposta su questo materiale, accanto a ogni consiglio scrivi da dove viene (oratore o autore e titolo) e non aggiungere altro materiale. Se qui non c\'è niente di adatto, dillo.';
  const bloccoPlat = scelte => (scelte && scelte.length ? TESTA_PLAT + '\n\n' + scelte.map((r, i) =>
    `${i + 1}. ${nomePlat(r)} (${r.tipo === 'libro' ? 'libro' : 'traccia BSM' + (r.bsm ? ': ' + r.bsm : '')})\n${String(r.plat).trim()}`).join('\n\n') : '');
  // Nota Pagine 246 (Ignazio 07/12/2026, «A»: nel prompt va solo la traccia scelta): «Basati su una traccia». Scelta una riga di n21_plat, al posto del
  // materiale automatico va questo blocco, col PLAT intero; senza scelta tutto come prima (bloccoPlat).
  // Nota Pagine 247 (Ignazio 07/12/2026, «A»): il PLAT intero è `plat_intero` (titoli, sottotitoli e paragrafi, riquadri, Azioni, Termini), letto
  // al momento della scelta; se non c'è ancora (colonna vuota o lettura non riuscita) va il PLAT corto, come nella 246.
  const bloccoTraccia = r => {
    if (!r || !r.plat) return '';
    const libro = r.tipo === 'libro', cosa = libro ? 'questo capitolo di un libro' : 'questa traccia';
    return `Imposta tutto il lavoro su ${cosa} di N21: ${nomePlat(r)} (${libro ? 'libro' : 'traccia BSM' + (r.bsm ? ': ' + r.bsm : '')}).\n`
      + `Applica i suoi punti, principi e azioni ai dati qui sopra. Per ogni consiglio scrivi tra parentesi il punto ${libro ? 'del capitolo' : 'della traccia'} da cui viene. `
      + `Non aggiungere idee che ${libro ? 'il capitolo' : 'la traccia'} non contiene; se un punto non si adatta a questa persona, dillo.\n\n${String(r.plat_intero || r.plat).trim()}`;
  };
  const conPlat = (testo, scelte, traccia) => { const b = traccia ? bloccoTraccia(traccia) : bloccoPlat(scelte); return String(testo || '') + (b ? '\n\n' + b : ''); };
  // il nome corto della scelta (nella tendina chiusa, nella riga 📚 e nel titolo della risposta da incollare)
  const nomeTraccia = r => (r ? (r.tipo === 'libro' && r.capitolo ? `${r.oratore} «${r.titolo}», ${r.capitolo}` : `${r.oratore} «${r.titolo}»`) : '');
  // l'ordine dei capitoli: il numero dopo «#» nell'id (guid#3), se no il nome del capitolo con i numeri in ordine
  const numCapitolo = r => { const m = String(r.id || '').match(/#(\d+)$/); return m ? Number(m[1]) : Infinity; };
  const perCapitolo = (a, b) => numCapitolo(a) - numCapitolo(b) || String(a.capitolo || '').localeCompare(String(b.capitolo || ''), 'it', { numeric: true });
  const perNome = (a, b) => String(a).localeCompare(String(b), 'it', { sensitivity: 'base', numeric: true });
  // tutte le righe in gruppi: le tracce per oratore (in ordine di titolo), i libri con i loro capitoli
  function gruppiTracce(righe) {
    const tracce = new Map(), libri = new Map();
    for (const r of righe || []) {
      if (!r || !r.plat) continue;
      if (r.tipo === 'libro') { const k = r.titolo; if (!libri.has(k)) libri.set(k, { titolo: r.titolo, autore: r.oratore, capitoli: [] }); libri.get(k).capitoli.push(r); }
      else { if (!tracce.has(r.oratore)) tracce.set(r.oratore, { oratore: r.oratore, righe: [] }); tracce.get(r.oratore).righe.push(r); }
    }
    const t = [...tracce.values()].sort((a, b) => perNome(a.oratore, b.oratore));
    t.forEach(g => g.righe.sort((a, b) => perNome(a.titolo, b.titolo)));
    const l = [...libri.values()].sort((a, b) => perNome(a.titolo, b.titolo));
    l.forEach(g => g.capitoli.sort(perCapitolo));
    return { tracce: t, libri: l, quante: t.reduce((n, g) => n + g.righe.length, 0) };
  }
  // la ricerca: ogni parola scritta deve stare in oratore, titolo, capitolo, temi o categoria BSM (senza accenti né maiuscole); prima le tracce, poi i capitoli
  function cercaTracce(righe, testo, massimo = 40) {
    const parole = piega(testo).split(' ').filter(Boolean);
    if (!parole.length) return [];
    const dentro = r => piega([r.oratore, r.titolo, r.capitolo, (r.temi || []).join(' '), r.bsm].filter(Boolean).join(' '));
    return (righe || []).filter(r => r && r.plat && parole.every(p => dentro(r).includes(p)))
      .sort((a, b) => (a.tipo === 'libro') - (b.tipo === 'libro') || perNome(a.oratore, b.oratore) || perNome(a.titolo, b.titolo) || perCapitolo(a, b))
      .slice(0, massimo);
  }
  // Nota Pagine 235 (Ignazio 05/12/2026, «ok» alla proposta): la risposta di Claude si incolla nella scheda (tabella claude_risposte).
  // Con «Copia» l'app aggiunge, dopo il prompt, l'ultima risposta salvata su quella persona (solo la riga «In breve», con data e prompt),
  // poi il materiale N21, e in fondo chiede a Claude di chiudere con una riga «In breve:». Il testo dei prompt nel database non cambia.
  const RICHIESTA_IN_BREVE = 'Chiudi la risposta con una riga che comincia con «In breve:» (al massimo 2 frasi), così la salvo nella sua scheda.';
  // Ignazio 26/12/2026 (specifica «Coach Contatti», §6 e §7): le regole della risposta, una volta sola per tutti i prompt. Le mette l'app con «Copia»
  const REGOLE_RISPOSTA = `Regole per la risposta:
- Se i dati qui sopra si contraddicono, dillo all'inizio e segui la strada più prudente (sul lavoro vale sempre la più prudente).
- Quello che non viene dal materiale segnalo come «mio consiglio»; separa i fatti dalle ipotesi.
- In fondo, prima dell'ultima riga, il titolo «Da chiedere, se viene naturale» e sotto un elenco di 2 o 3 domande brevi da fare durante la telefonata, al massimo 10 parole, solo su quello che serve davvero e che non è già scritto qui sopra. Ogni riga comincia con uno di questi titoli e i due punti: Famiglia, Interessi, Sogno, Orari, Freno, Altro.
- Subito dopo, il titolo «Per la scheda» e sotto un elenco: i fatti sulla persona scritti nelle note o in «L'ultima cosa che so» e non ancora sotto il loro titolo. Una riga per fatto, al massimo 10 parole, con gli stessi titoli davanti («Famiglia: è diventata nonna»). Solo fatti scritti qui sopra, mai ipotesi, mai salute, lutti o momenti delicati. Se non ce ne sono, niente titolo.
- Con un momento delicato: niente lavoro, lutti, salute o feste, se non è la persona a parlarne.
- Con amici stretti e parenti usa un tono personale e lascia […] dove serve un ricordo che so solo io. Con chi mi conosce poco, di' perché scrivo partendo da un fatto vero.
- Il nuovo messaggio non deve contraddire quello che ho già scritto. Un messaggio solo, mai una sequenza.
- Dopo 2 o più tentativi senza risposta consiglia un solo messaggio e poi di aspettare un momento naturale, non un'altra telefonata.
- Italiano semplice, titoli corti, date GG/MM. Consigli, mai ordini; niente promesse di guadagno né urgenza. Non aggiungere passi che non ho chiesto.`;
  const MAX_RISPOSTA = 8000;   // come il controllo della tabella
  // la riga «In breve» (l'ultima, anche in grassetto o in un elenco); se manca, le prime 300 lettere tagliate a una parola
  function inBreve(testo) {
    const righe = String(testo || '').split('\n').map(r => r.replace(/[*_#>`]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[-•]\s*/, '')).filter(Boolean);
    for (let i = righe.length - 1; i >= 0; i--) { const m = righe[i].match(/^in breve\s*:\s*(.+)$/i); if (m) return m[1].trim(); if (/^in breve\s*:?$/i.test(righe[i]) && righe[i + 1]) return righe[i + 1]; }
    const tutto = righe.join(' ');
    if (tutto.length <= 300) return tutto;
    const t = tutto.slice(0, 300);
    return t.slice(0, Math.max(t.lastIndexOf(' '), 200)).trim() + '…';
  }
  // La risposta di Claude da leggere (26/12/2026): «In breve» in cima, titoli, elenchi e grassetti al posto dei segni. Il testo è di fuori: tutto protetto
  // Ignazio 27/12/2026 («uno spazio per delle risposte relativamente brevi, dove come titolo c'è "informazioni che mancano"»): le voci di quella parte
  // della risposta. Come arrivano: titolo con elenco sotto, oppure una riga sola con le virgole. `campo` = la riga di «Quello che so» che la contiene già
  // (interessi, sogno, orari, dubbi, famiglia), così la risposta va al suo posto; le altre restano con la loro domanda (quello_che_so.risposte).
  // Solo le voci che sono TUTTE lì («le sue passioni»): «gli interessi dei figli» o «se il marito ha dubbi» restano con la loro domanda.
  const SUO = "(?:(?:quali sono|qual è|chi sono) )?(?:le |i |il |la |gli |l')?(?:suo |suoi |sua |sue )?", MIO = t => new RegExp('^' + SUO + '(?:' + t + ')$', 'i');
  const CAMPI_MANCANTI = [['famiglia', MIO('persone care')], ['interessi', MIO('(?:interessi|passioni)(?: e (?:le )?(?:sue )?passioni)?')], ['sogno', MIO('sogn[oi]')],
    ['orari', new RegExp('^(?:(?:quando(?: è| le è| gli è)?|(?:il |qual è il )?momento)(?: più)? comodo|' + SUO + 'orari(?: (?:più )?comodi)?(?: in cui è comodo)?)(?: (?:per )?(?:sentir\\w+|risentir\\w+|chiamar\\w+))?$', 'i')],
    ['dubbi', MIO('dubbi(?:,? con le sue parole)?')]];
  const campoDi = t => (CAMPI_MANCANTI.find(x => x[1].test(t.replace(/\s*\(da scoprire\)/i, '').replace(/[\s.;:,]+$/, '').trim())) || [null])[0];
  // «Famiglia: come sta il nipotino» → il titolo lo dice Claude (REGOLE_RISPOSTA); nelle risposte di prima si riconosce, e quello che non si riconosce è «Altro»
  const TITOLO_DETTO = [['famiglia', 'famiglia'], ['interessi', 'interessi(?:\\s*/\\s*hobby)?|hobby'], ['sogno', 'sogno(?:\\s*/\\s*motivazione)?|motivazione'], ['orari', 'orari'], ['dubbi', 'freno(?:\\s*/\\s*dubbio)?|dubbio|dubbi'], ['altro', 'altro']]
    .map(([k, t]) => [k, new RegExp('^(?:' + t + ')\\s*:\\s*(.+)$', 'i')]);
  const dettoDi = t => { for (const [k, x] of TITOLO_DETTO) { const m = t.match(x); if (m) return { campo: k, domanda: m[1].trim() }; } return null; };
  const conTitolo = t => dettoDi(t) || { campo: campoDi(t) || (/\bmotiv\w+ del (?:suo )?no\b/i.test(t) ? 'dubbi' : 'altro'), domanda: t };
  const MAX_RISPOSTA_BREVE = 160, maxRisposta = d => (/parole esatte/.test(d) ? 600 : MAX_RISPOSTA_BREVE), MAX_RISPOSTE_BREVI = 100, MAX_DOMANDA = 400;   // una voce più lunga non è una domanda: resta tutto da leggere
  const righeRisposta = testo => String(testo || '').split('\n').map(r => r.trim()).filter(Boolean);
  const senzaSegni = r => r.replace(/[*_#>`]+/g, '').replace(/^([-•]|\d+[.)])\s*/, '').trim();
  function parteMancanti(righe) {
    const TITOLO = /^(?:(?:le\s+)?informazioni\s+(?:che\s+manca(?:no|vano)|mancanti)|da\s+chieder(?:e|gli|le)(?:,?\s+se\s+viene\s+naturale)?)\s*(?::\s*(.*))?$/i;
    const da = righe.findIndex(r => TITOLO.test(senzaSegni(r)));
    if (da < 0) return null;
    const punto = r => /^([-•*]|\d+[.)])\s+/.test(r), titolo = r => /^#{1,6}\s/.test(r) || /^\*\*[^*]+\*\*:?$/.test(r) || /^in breve\b/i.test(senzaSegni(r)), accanto = (senzaSegni(righe[da]).match(TITOLO)[1] || '').trim();
    let a = da + 1, voci = [], intro = '';
    // le virgole fuori dalle parentesi; « e » soltanto quando unisce due campi della scheda («le sue passioni e gli orari»)
    const spezza = t => t.split(/[,;]\s+(?![^(]*\))/).flatMap(x => { const due = x.split(/\s+e\s+/); return due.length > 1 && due.every(campoDi) ? due : [x]; });
    const c = i => righe[i] && !titolo(righe[i]);   // c'è ancora una riga di questa parte
    if (accanto && !(c(a) && punto(righe[a]))) voci = spezza(accanto);
    else {
      if (accanto) intro = accanto;
      else if (c(a) && !punto(righe[a]) && c(a + 1) && (/:$/.test(senzaSegni(righe[a])) || punto(righe[a + 1]))) intro = senzaSegni(righe[a++]);   // «Ecco cosa mi servirebbe sapere:»
      if (c(a) && punto(righe[a])) while (c(a) && punto(righe[a])) { const t = senzaSegni(righe[a++]), p = dettoDi(t) ? [t] : spezza(t); voci.push(...(p.filter(campoDi).length > 1 ? p : [t])); }
      else if (c(a)) {   // senza trattini: più righe brevi sono un elenco, una sola si divide alle virgole
        const prima = a;
        while (c(a) && !punto(righe[a]) && (a === prima || righe[a].length <= 120)) voci.push(senzaSegni(righe[a++]));
        if (voci.length === 1) voci = spezza(voci[0]);
      }
    }
    const domande = new Set();   // niente si perde: più domande possono stare sotto lo stesso titolo
    voci = voci.map(v => v.replace(/[\s.;:,]+$/, '').trim()).filter(v => v && !/^(nessuna|niente|nulla)$/i.test(v)).map(v => {
      const { campo, domanda } = conTitolo(v);
      return { domanda: domanda.charAt(0).toUpperCase() + domanda.slice(1), campo };
    }).filter(v => !domande.has(v.domanda) && domande.add(v.domanda));
    if (voci.some(v => v.domanda.length > MAX_DOMANDA)) voci = [];
    return { da, a, voci, intro };
  }
  const parteDaChiedere = testo => parteMancanti(righeRisposta(testo)) || { voci: [], intro: '' }, informazioniMancanti = testo => parteDaChiedere(testo).voci;
  // un nome breve e fermo per ogni domanda: nei Dati le righe si riconoscono da questo, non dalla posizione
  const chiaveDomanda = d => { let h = 5381; for (const x of String(d)) h = (h * 33 + x.codePointAt(0)) >>> 0; return h.toString(36); };
  // le risposte brevi con la loro domanda: nuova o cambiata; vuota = tolta
  function conRisposta(risposte, domanda, risposta) {
    const t = String(risposta || '').trim().slice(0, maxRisposta(domanda)), tutte = risposte || [], c = tutte.some(x => x.d === domanda);
    return (c ? tutte.map(x => (x.d === domanda ? { d: domanda, r: t } : x)) : [...tutte, { d: domanda, r: t }]).filter(x => x.r);
  }
  const domandaRisposta = x => `${x.d}${/[?!…]$/.test(x.d) ? '' : ':'} ${x.r}`;
  function rispostaHtml(testo) {
    const p = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const b = s => p(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(«])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
    const righe = righeRisposta(testo);
    const nudo = r => r.replace(/[*_#>`]+/g, '').replace(/^[-•]\s*/, '').trim(), solo = r => /^in breve\s*:?$/i.test(nudo(r));
    const eBreve = (r, i, l) => /^in breve\s*:/i.test(nudo(r)) || solo(r) || (i > 0 && solo(l[i - 1]));   // anche con il testo sotto, sulla riga dopo
    const breve = righe.some(eBreve) ? `<p class="ri-breve"><b>In breve</b>${p(inBreve(testo))}</p>` : '';
    return breve + righe.filter((r, i, l) => !eBreve(r, i, l) && !/^([-*_]\s*){3,}$/.test(r)).map(r => {
      const t = r.match(/^#{1,6}\s+(.+)$/) || r.match(/^\*\*([^*]+)\*\*:?$/);
      if (t) return `<h4>${p(t[1].replace(/\*\*/g, ''))}</h4>`;
      const v = r.match(/^[-•*]\s+(.+)$/);
      return v ? `<p class="ri-voce">${b(v[1])}</p>` : `<p>${b(r.replace(/^>\s*/, ''))}</p>`;
    }).join('');
  }
  const dataRoma = iso => new Date(iso).toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric' });
  const bloccoRisposta = r => (r && r.testo ? `Ultima risposta di Claude su questa persona (${dataRoma(r.creata_il)}, «${r.prompt_titolo}»): ${inBreve(r.testo)}` : '');
  // nota 236: le parti [DA COMPILARE] lasciate vuote arrivano a Claude come «non noto» (tutti gli 8 prompt; le [DA INCOLLARE …] restano)
  const nonNoto = testo => String(testo || '').split(DA_COMPILARE).join('non noto');
  // nota 246: con una traccia scelta (`traccia`) al posto del materiale automatico va solo lei
  const testoDaCopiare = (testo, scelte, ultima, traccia) => [String(testo || ''), bloccoRisposta(ultima), traccia ? bloccoTraccia(traccia) : bloccoPlat(scelte), REGOLE_RISPOSTA, RICHIESTA_IN_BREVE].filter(Boolean).join('\n\n');
  const MESI_PROMPT = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
  const ggmm = iso => (iso ? String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7) : '');
  const ggmmaaaa = iso => (iso ? ggmm(iso) + '/' + String(iso).slice(0, 4) : '');
  const intero = n => Math.round(Number(n) || 0).toLocaleString('it-IT');
  const percento = n => String(Number(n) || 0).replace('.', ',') + '%';
  // quante generazioni sotto chi guarda: 1 = prima linea (catena degli sponsor nella `squadra` del file Amway); null se non è nel suo gruppo
  function generazioneDi(squadra, partnerId, mio) {
    if (!partnerId || !mio || partnerId === mio) return null;
    const per = new Map((squadra || []).map(s => [s.partner_id, s]));
    let n = 0, x = per.get(partnerId);
    while (x && n < 50) { n++; if (x.sponsor_id === mio) return n; x = per.get(x.sponsor_id); }
    return null;
  }
  const testoGenerazione = n => (!n ? '' : n === 1 ? '1ª linea' : `${n}° livello del gruppo`);
  // `volumi`: le righe di `volumi_mese` del partner (mese = 202612) · `azioni`: le sue azioni, dalla più recente · `traguardo`: `utenti.prossimo_traguardo`
  // (solo se usa l'app e chi guarda lo può leggere) · `generazione`: da generazioneDi · `oggi`: 'AAAA-MM-GG' (Roma) · `adesso`: ISO
  // Nota Pagine 237 (Ignazio 05/12/2026, «si va bene»): il mese accanto al massimo e al traguardo, VPP e VPG detti per esteso, i fatti concreti dai dati
  // (giorni dall'ultimo contatto con me, mesi di fila sotto i 100 VPP), la nota della scheda come cosa personale, oggi e lei/lui (`contatto`: sesso, note)
  const generePrompt = sesso => (sesso === 'F' ? { chi: 'donna', lui_lei: 'lei', o_a: 'a' } : sesso === 'M' ? { chi: 'uomo', lui_lei: 'lui', o_a: 'o' } : { chi: '', lui_lei: 'lui o lei', o_a: 'o/a' });
  // le cose che mancano al traguardo dette in chiaro: «arrivare a 100 VP» (Leader 1° livello, COSE_LC1 in check.js) è il volume personale del mese
  const mancaChiaro = t => (/^arrivare a 100 VP$/.test(t) ? '100 VPP nel mese (volume personale)' : t);
  // Nota Pagine 244 (Ignazio 06/12/2026, «A», prime linee con i nomi): i pezzi del prompt «Verso il prossimo livello».
  //  {{storico}}      — gli ultimi 12 mesi che ci sono (VPP · VPG · bonus), il mese in corso «fino a oggi»
  //  {{livello}}      — il livello dei Segni Vitali raggiunto nel mese (MB21Check.livelliDelPartner), o «nessuno per ora»
  //  {{segni_vitali}} — il prossimo livello con le voci fatte, quelle che mancano (col conto) e quelle non note
  //  {{prime_linee}}  — le prime linee col nome, il bonus, i VPP e i VP che mancano allo scaglione dopo
  // `lv` = il risultato di MB21Check.livelliDelPartner del mese in corso (null = file Amway non letto: i tre pezzi restano «non noto»).
  const SCALA_PROMPT = [3, 6, 9, 12, 15, 18, 21], LINEE_PROMPT = 12;
  function testiLivello({ volumi, lv, oggi }) {
    const meseMin = m => MESI_PROMPT[(m % 100) - 1].toLowerCase().slice(0, 3) + ' ' + Math.floor(m / 100);
    const meseOra = Number(String(oggi).slice(0, 4) + String(oggi).slice(5, 7));
    const meno = (m, k) => { let x = m; for (let i = 0; i < k; i++) x = x % 100 === 1 ? x - 89 : x - 1; return x; };
    const dal = meno(meseOra, 11);
    const storico = (volumi || []).filter(v => Number(v.mese) >= dal && Number(v.mese) <= meseOra).sort((a, b) => a.mese - b.mese)
      .map(v => `${meseMin(Number(v.mese))}${Number(v.mese) === meseOra ? ' (fino a oggi)' : ''}: ${intero(v.vpp)} VPP · ${intero(v.vpg)} VPG · ${percento(v.bonus)}`).join('; ');
    const out = { storico, livello: '', segni_vitali: '', prime_linee: '' };
    if (!lv || !lv.noto) return out;
    out.livello = lv.doveSei || 'nessun livello dei Segni Vitali per ora (il primo è il Leaders Club)';
    const ultimo = lv.righe.reduce((u, r, i) => (r.fatto ? i : u), -1);
    const r = lv.righe.slice(ultimo + 1).find(x => !x.fatto);
    if (!r) out.segni_vitali = 'tutti i livelli fatti, Platino compreso';
    else {
      const nome = v => (v.sotto ? 'Linee riceventi Bonus, ' + v.testo : v.testo);
      const conto = v => (v.q != null && v.t != null ? ` ${v.stato}` : '');
      const ignoto = v => !v.fatto && (v.q == null || v.stato === 'da segnare');
      const fatte = r.voci.filter(v => v.fatto).map(v => nome(v) + conto(v));
      const mancano = r.voci.filter(v => !v.fatto && !ignoto(v)).map(v => nome(v) + conto(v));
      const nonNote = r.voci.filter(ignoto).map(nome);
      const principali = r.voci.filter(v => !v.sotto);
      out.segni_vitali = `${r.titolo}, ${MESI_PROMPT[(lv.mese % 100) - 1].toLowerCase()} ${Math.floor(lv.mese / 100)}: ${principali.filter(v => v.fatto).length} voci fatte su ${principali.length}`
        + (fatte.length ? '. Fatte: ' + fatte.join(', ') : '') + (mancano.length ? '. Mancano: ' + mancano.join(', ') : '')
        + (nonNote.length ? '. Non note: ' + nonNote.join(', ') : '') + (r.info ? '. ' + r.info.replace(/: arrivano con i passi sopra$/, '') : '');   // «i passi sopra» sono quelli del Check, non del prompt
    }
    const linee = (lv.primeLinee || []).slice().sort((a, b) => Number(b.bonus) - Number(a.bonus) || Number(b.vpp) - Number(a.vpp) || String(a.nome).localeCompare(String(b.nome)));
    const riga = x => { const dopo = SCALA_PROMPT.find(g => g > (Number(x.bonus) || 0));
      return `${x.nome} (${percento(x.bonus)}, ${intero(x.vpp)} VPP${dopo && Number(x.manca) > 0 ? `, ${intero(x.manca)} VP al ${dopo}%` : ''})`; };
    out.prime_linee = linee.length ? linee.slice(0, LINEE_PROMPT).map(riga).join('; ') + (linee.length > LINEE_PROMPT ? `; e altre ${linee.length - LINEE_PROMPT}` : '')
      : 'nessuna prima linea per ora';
    return out;
  }
  // per i Partner (27/12/2026): i titoli della scheda, scritti, nella «cosa personale»
  const titoliScritti = c => { const q = quelloCheSo(c.quello_che_so); return [...TITOLI_INFO.map(k => [COSA_SO.find(x => x[0] === k)[1], k === 'famiglia' ? famigliaScritta(q, c.sesso) : q.so[k]]).filter(x => x[1]).map(([n, t]) => `${n}: ${t}`), ...q.risposte.map(domandaRisposta)]; };
  function datiPrompt({ nome, partner, sponsor, volumi, azioni, traguardo, generazione, oggi, adesso, contatto, lv }) {
    const vol = (volumi || []).slice().sort((a, b) => b.mese - a.mese);
    const g = generePrompt(contatto && contatto.sesso);
    const meseMin = m => MESI_PROMPT[(m % 100) - 1].toLowerCase() + ' ' + Math.floor(m / 100);
    const meseOra = Number(String(oggi).slice(0, 4) + String(oggi).slice(5, 7));
    const mesePrima = meseOra % 100 === 1 ? meseOra - 89 : meseOra - 1;
    const riga = m => vol.find(v => Number(v.mese) === m);
    // {{ruolo}} (Ignazio 02/12: «il massimo che ha totalizzato e che abbiamo noi registrato, sia come bonus sia come VPP», anche di mesi diversi)
    // nota 237: con il mese in cui l'ha raggiunto (a pari valore il più recente)
    const massimo = k => vol.filter(v => v[k] !== null && v[k] !== undefined).reduce((a, v) => (!a || Number(v[k]) > Number(a[k]) ? v : a), null);
    const mb = massimo('bonus'), mv = massimo('vpp');
    const ruolo = [mb ? `Bonus ${percento(mb.bonus)} (${meseMin(mb.mese)})` : '', mv ? `${intero(mv.vpp)} VPP (${meseMin(mv.mese)})` : ''].filter(Boolean);
    const linea = testoGenerazione(generazione);
    const ora = riga(meseOra);
    const meseTraguardo = traguardo && traguardo.mese ? Number(String(traguardo.mese).slice(0, 4) + String(traguardo.mese).slice(5, 7)) : meseOra;
    const target = traguardo && traguardo.nome
      ? `${traguardo.nome} (${meseMin(meseTraguardo)})` + ((traguardo.mancano || []).length ? ': mancano ' + traguardo.mancano.map(mancaChiaro).join(', ') : '')
      : ora && Number(ora.al_livello_successivo) > 0 ? `mancano ${intero(ora.al_livello_successivo)} VPG (volume di gruppo) al prossimo scaglione del bonus (${meseMin(meseOra)})` : '';
    const meseTesto = m => MESI_PROMPT[(m % 100) - 1] + ' ' + Math.floor(m / 100);
    const report = [meseOra, mesePrima].map(m => { const v = riga(m); if (!v) return '';
      return meseTesto(m) + (m === meseOra ? ' (fino a oggi)' : '') + ': ' + [intero(v.vpp) + ' VPP', intero(v.vpg) + ' VPG', 'Bonus ' + percento(v.bonus),
        v.clienti !== null && v.clienti !== undefined ? intero(v.clienti) + (Number(v.clienti) === 1 ? ' cliente' : ' clienti') : '', v.ordini !== null && v.ordini !== undefined ? intero(v.ordini) + (Number(v.ordini) === 1 ? ' ordine' : ' ordini') : ''].filter(Boolean).join(' · ');
    }).filter(Boolean).join('; ');
    // le azioni con lui degli ultimi 30 giorni, già passate, al massimo 5
    const dal = new Date(Date.parse(oggi + 'T12:00:00Z') - 30 * 864e5).toISOString().slice(0, 10);
    const passate = (azioni || []).filter(a => a.inizio && a.inizio <= adesso).sort((a, b) => (a.inizio < b.inizio ? 1 : -1));
    const recenti = passate.filter(a => giornoRoma(a.inizio) >= dal).slice(0, 5).map(a =>
      [ggmm(giornoRoma(a.inizio)), a.tipo_azione + (a.modalita ? ` (${a.modalita})` : ''), a.esito || (a.completata ? 'fatto' : 'senza esito')].join(' · ')).join('; ');
    const ultima = passate.find(a => a.completata);
    const punti = ultima && Array.isArray(ultima.punti) ? ultima.punti.map(p => p && p.t).filter(Boolean) : [];
    const feedback = ultima && Array.isArray(ultima.riflessione) ? ultima.riflessione.map(r => r && r.risposta).filter(Boolean) : [];
    const impegni = [punti.length ? 'punti da trattare: ' + punti.join('; ') : '', feedback.length ? 'feedback: ' + feedback.join('; ') : ''].filter(Boolean).join(' — ');
    // nota 237: i fatti concreti dai dati: quanti giorni dall'ultimo contatto con me (fatto) e i mesi chiusi di fila sotto i 100 VPP (almeno 2)
    const giorni = ultima ? Math.round((Date.parse(oggi + 'T12:00:00Z') - Date.parse(giornoRoma(ultima.inizio) + 'T12:00:00Z')) / 864e5) : null;
    let sotto = 0;
    for (const v of vol.filter(v => Number(v.mese) < meseOra)) { if (v.vpp !== null && v.vpp !== undefined && Number(v.vpp) < 100) sotto++; else break; }
    const fatti = [ultima ? `l'ultimo contatto con me è del ${ggmmaaaa(giornoRoma(ultima.inizio))} (${ultima.modalita || ultima.tipo_azione}), `
        + (giorni === 0 ? 'oggi' : giorni === 1 ? 'ieri' : giorni + ' giorni fa') : 'nessun contatto con me registrato',
      sotto >= 2 ? `${sotto} mesi di fila sotto i 100 VPP` : ''].filter(Boolean).join('; ');
    return {
      nome: nome || '',
      oggi: ggmmaaaa(oggi), lui_lei: g.lui_lei, o_a: g.o_a,
      persona: [g.chi, linea].filter(Boolean).join(', '),
      ruolo: ruolo.join(' · '),
      target, azioni_recenti: recenti, report, fatti,
      // 26/12/2026: anche ai Partner arriva che è un momento delicato (mai il motivo)
      note_scheda: [contatto && contatto.note ? String(contatto.note).trim() : '', ...(contatto ? titoliScritti(contatto) : []), contatto && quelloCheSo(contatto.quello_che_so).delicato
        ? `Momento delicato: prima viene la persona, tono delicato, di lavoro solo se è ${g.lui_lei} a parlarne` : ''].filter(Boolean).join('\n'),
      da_quanto: partner && partner.data_ingresso ? entratoDa(partner.data_ingresso, oggi) : '',
      data_ingresso: partner && partner.data_ingresso ? ggmmaaaa(partner.data_ingresso) : '',
      sponsor: sponsor || '',
      data_call: ggmmaaaa(ultima ? giornoRoma(ultima.inizio) : oggi),
      impegni_scorsa_call: impegni,
      ...testiLivello({ volumi, lv, oggi }),   // nota 244
    };
  }

  // Nota Pagine 229 (Ignazio 02/12/2026): i prompt delle schede Prospect. Quale gruppo vale per una scheda (`statoPrompt`):
  //   'partner' — scheda Partner: i 4 prompt della nota 228 (categoria 'Partner')
  //   'mai'     — Prospect senza nessuna azione e senza «Non ora»: «Il primo contatto»
  //   'no'      — Prospect con l'ultimo esito «No Interesse», «Rimandato» o «No BuonFine», o messo in «Non ora» (rientro più avanti di oggi): i 2 prompt del no
  //   'corso'   — gli altri Prospect (già contattati, senza un no; nota 230, Ignazio 02/12): «Prepara la telefonata» e «Il primo contatto»
  //   'altri'   — dalla nota 249: Clienti, Ex Partner/Cliente, Referral, Non collegato e senza categoria: solo «Riprendere la relazione»
  //   null      — gli Archiviati: niente riga
  // Nota Pagine 249 (Ignazio 07/12/2026): i prompt della categoria 'Tutti' («Riprendere la relazione») valgono in ogni stato, dopo quelli del suo momento.
  // `c` è la riga della Lista (`contatti_lista`: ultimo_tipo, ultima_fase = esito dell'ultima azione, rientro_il).
  const ESITI_NO = ['No Interesse', 'Rimandato', 'No BuonFine'];
  const PROMPT_STATO = { mai: ['primo_contatto'], no: ['ripresa_no', 'perche_no'], corso: ['prepara_telefonata', 'primo_contatto'] };
  function statoPrompt(c, oggi) {
    if (!c) return null;
    if (c.categoria === 'Partner') return 'partner';
    if (c.categoria === 'Archiviato') return null;
    if (c.categoria !== 'Prospect') return 'altri';
    if (c.rientro_il && c.rientro_il > oggi) return 'no';
    if (!c.ultimo_tipo && !c.ultima_il) return 'mai';
    return ESITI_NO.includes(c.ultima_fase) ? 'no' : 'corso';
  }
  // i prompt attivi (righe di `prompt_templates`) per quello stato, nell'ordine della tabella
  const vociPrompt = (voci, stato) => (stato ? (voci || []).filter(v => (stato === 'partner' ? v.categoria === 'Partner'
    : v.categoria === 'Prospect' && (PROMPT_STATO[stato] || []).includes(v.codice))).concat((voci || []).filter(v => v.categoria === 'Tutti')) : []);
  // Nota Pagine 249 (Ignazio 07/12/2026: «può essere anche solo una telefonata di piacere, quindi relazione e quindi riconnessione»): i dati di
  // «Riprendere la relazione», uguali per ogni categoria. `contatto`: la riga della Lista (con note e sesso) · `azioni`: le sue azioni.
  // ── «Quello che so di lui/lei» (nota Pagine 253, Ignazio 10/12/2026): cinque righe nella scheda di ogni nome, voci di una o due parole ──
  // Un campo solo nel database, `contatti.quello_che_so` (jsonb, facoltativo): { relazione, lavoro, personalita: [max 2], so: { famiglia: 'riga breve', … },
  // delicato: true/false, delicato_nota }. Scopo (Ignazio): «deve servire soprattutto per un corretto invio a Claude per una risposta precisa del prompt»:
  // tutto entra in {{note_persona}} (datiRelazione); niente contatore; le voci di «Cosa so» vuote diventano domande suggerite.
  // Ignazio 21/12/2026: «Amico stretto» diventa «Amico» o «Amica» secondo il Sesso (vociRelazione), «Famiglia» diventa «Parente» (la chiave resta 'famiglia'),
  // «Ex collega» lascia il posto a «Ex incaricato» (così non si scrive più nella nota); voci in ordine alfabetico.
  const RELAZIONI = [['amico', 'Amico'], ['conoscente', 'Conoscente'], ['lontano', 'Contatto lontano'], ['ex_incaricato', 'Ex incaricato'], ['nuovo', 'Nuovo contatto'], ['famiglia', 'Parente'], ['referral', 'Referral']];
  // voci non più sceglibili ma ancora lette dalle schede che le hanno (si vedono finché non si cambia la scelta)
  const RELAZIONI_VECCHIE = [['ex_collega', 'Ex collega']];
  const RELAZIONI_LETTE = [...RELAZIONI, ...RELAZIONI_VECCHIE];
  // il nome secondo il Sesso: «Amico» (M), «Amica» (F), «Amico/a» senza sesso; le altre voci uguali per tutti
  const nomeRelazione = (k, sesso) => { const n = (RELAZIONI_LETTE.find(y => y[0] === k) || [])[1] || ''; return k === 'amico' ? (sesso === 'F' ? 'Amica' : sesso === 'M' ? 'Amico' : 'Amico/a') : n; };
  // le voci dell'elenco; quella già scelta e non più in elenco (es. «Ex collega») resta in fondo, così si vede e si può cambiare
  const vociRelazione = (sesso, attuale) => [...RELAZIONI, ...RELAZIONI_VECCHIE.filter(y => y[0] === attuale)].map(([k]) => [k, nomeRelazione(k, sesso)]);
  // Nota Pagine 255 (Ignazio 11/12/2026: «brevissima connessione… forse neanche si ricordano»): con «Contatto lontano» la persona forse non si ricorda;
  // nel prompt una riga in più dice a Claude di partire presentandosi e da dove ci si conosce, senza dare per scontato un rapporto.
  // «Ex squadra» tolta con la nota 256 (Ignazio 11/12: «lo posso confondere con le attività sportive»): chi l'aveva è passato a «Contatto lontano»
  // (migrazione 20261211181617); un valore che non è più in elenco si ignora (quelloCheSo)
  const RELAZIONI_DA_RIPRESENTARSI = { lontano: 'il rapporto c\'è stato, ma è lontano nel tempo' };
  const PARLARE_LAVORO = [['si', 'Sì'], ['se_chiede', 'Se chiede'], ['no', 'No']];
  const PERSONALITA = [['collerico', 'Collerico'], ['flemmatico', 'Flemmatico'], ['melanconico', 'Melanconico'], ['sanguigno', 'Sanguigno']];   // i 4 temperamenti, al massimo 2
  const MAX_PERSONALITA = 2;
  // «Cosa so», nell'ordine di Ignazio (FORM in cima, senza la sigla) · [chiave, nome, la domanda suggerita quando manca]
  const COSA_SO = [
    ['famiglia', 'Famiglia', 'chi sono le persone care della sua famiglia'],
    ['lavoro', 'Lavoro', 'che lavoro fa e come si trova'],
    ['interessi', 'Interessi / Hobby', 'cosa ama fare nel tempo libero, le sue passioni'],
    ['sogno', 'Sogno / Motivazione', 'il suo sogno, o cosa la/lo motiva'],
    ['compleanno', 'Compleanno', 'quando compie gli anni'],
    ['citta', 'Città', 'dove vive'],
    ['orari', 'Orari', 'quando è più comodo sentirsi'],
    ['dubbi', 'Freno / Dubbio', 'cosa la/lo frena o i suoi dubbi, con le sue parole'],   // la chiave resta 'dubbi': quello che era scritto in «Dubbi» è qui
    ['altro', 'Altro', ''],   // quello che non sta sotto gli altri titoli; niente domanda da suggerire
  ];
  // Ignazio 27/12/2026: «creiamo dei titoli univoci per tutti»: le informazioni vanno sempre sotto questi, in ogni scheda gli stessi
  const TITOLI_INFO = ['famiglia', 'interessi', 'sogno', 'orari', 'dubbi', 'altro'];
  // Ignazio 10/12 (punto 9 della nota): «tutte 8 ma non duplicando quelle che esistono»: Lavoro, Compleanno e Città sono i campi che la scheda ha già
  // (Professione e Tipo di lavoro, Compleanno, Località): un dato solo, scritto una volta nei Dati; in «Cosa so» si leggono da lì
  const COSA_SO_DALLA_SCHEDA = ['lavoro', 'compleanno', 'citta'];
  const MAX_COSA_SO = 80, maxCosaSo = k => ({ dubbi: 160, altro: 300 }[k] || MAX_COSA_SO), MAX_DELICATO = 60;   // una riga breve; la nota del momento delicato ancora più breve e neutra
  // Famiglia a scelte (Ignazio 20/12/2026: «parole e nomi già predisposti… piuttosto che andare ad inserire le scritture ogni volta»; «sì» al disegno con
  // l'elenco a scendere come le altre voci). Tre scelte in `quello_che_so` (famiglia_stato, figli, figli_quanti); la riga scritta di prima (so.famiglia)
  // resta com'è e diventa «Note sulla famiglia»: nessun dato da spostare. «Sposato/a» e «Fidanzato/a» seguono il Sesso della scheda (Ignazio 20/12).
  // Separato/a e Vedovo/a aggiunte da Ignazio lo stesso giorno; Divorziato/a tolta poco dopo («mettiamo solo la voce separato»: nessuna scheda l'aveva scelta;
  // un valore 'divorziato' rimasto si ignora, come le altre voci fuori elenco)
  const STATI_FAMIGLIA = [['convivente', 'Convivente'], ['fidanzato', 'Fidanzato'], ['separato', 'Separato'], ['single', 'Single'], ['sposato', 'Sposato'], ['vedovo', 'Vedovo']];
  const STATI_COL_GENERE = ['sposato', 'fidanzato', 'separato', 'vedovo'];   // finiscono in -o/-a secondo il Sesso
  const FIGLI = [['si', 'Sì'], ['no', 'No']];
  const QUANTI_FIGLI = [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5+', '5 o più']];   // il numero solo con figli «si»
  // Feedback di Ignazio 30/12/2026 («unire queste due voci sotto solo figli… mettere direttamente i numeri… un passaggio in meno»): nella scheda una voce sola,
  // «Figli», col numero; 0 = nessuno. Nel database restano `figli` e `figli_quanti`: niente da spostare. Chi aveva «Sì» senza numero si legge «Sì» finché non si sceglie
  const NUMERO_FIGLI = [['0', '0', 'nessuno'], ...QUANTI_FIGLI];
  const figliScelti = q => (q.figli === 'no' ? '0' : q.figli === 'si' ? q.figli_quanti || 'si' : null);
  const figliCercati = t => (piano(t) && ['no', 'nessuno'].some(x => x.startsWith(piano(t))) ? [NUMERO_FIGLI[0]] : vociScritte(NUMERO_FIGLI, t));   // «no», «nessuno» → 0
  const cambioFigli = v => ({ figli: v === '0' ? 'no' : v ? 'si' : null, figli_quanti: v && v !== '0' ? v : null });
  // il valore letto dal database → sempre un oggetto pulito (voci sconosciute fuori, al massimo 2 personalità, righe senza spazi in più)
  function quelloCheSo(v) {
    const x = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    const da = (lista, k) => (lista.some(y => y[0] === k) ? k : null);
    const so = {};
    for (const [k] of COSA_SO) { if (COSA_SO_DALLA_SCHEDA.includes(k)) continue; const t = x.so && typeof x.so[k] === 'string' ? x.so[k].trim() : ''; if (t) so[k] = t; }
    const pers = [...new Set(Array.isArray(x.personalita) ? x.personalita : [])].filter(k => da(PERSONALITA, k)).slice(0, MAX_PERSONALITA);
    const figli = da(FIGLI, x.figli);
    const risposte = (Array.isArray(x.risposte) ? x.risposte : []).filter(y => y && typeof y.d === 'string' && typeof y.r === 'string' && y.d.trim() && y.r.trim()).slice(-MAX_RISPOSTE_BREVI).map(y => ({ d: y.d, r: y.r.trim() }));   // 27/12/2026
    return { relazione: da(RELAZIONI_LETTE, x.relazione), lavoro: da(PARLARE_LAVORO, x.lavoro), personalita: pers,
      famiglia_stato: da(STATI_FAMIGLIA, x.famiglia_stato), figli, figli_quanti: figli === 'si' ? da(QUANTI_FIGLI, x.figli_quanti) : null, so, risposte,
      delicato: x.delicato === true ? true : x.delicato === false ? false : null, delicato_nota: x.delicato === true && typeof x.delicato_nota === 'string' ? x.delicato_nota.trim() : '' };
  }
  // Come tornare indietro da un cambio, e solo da quello («Annulla», 27/12/2026): le stesse voci con il valore di adesso
  function cambioInverso(v, cambio) {
    const q = quelloCheSo(v), fuori = {};
    for (const k of Object.keys(cambio)) {
      if (k === 'so') fuori.so = Object.fromEntries(Object.keys(cambio.so).map(x => [x, q.so[x] || '']));
      else if (k === 'fatti') fuori.so = { ...fuori.so, ...Object.fromEntries(['altro', ...cambio.fatti.map(f => f.campo)].map(x => [x, q.so[x] || ''])) };
      else if (k === 'risposta') fuori.risposta = { d: cambio.risposta.d, r: (q.risposte.find(x => x.d === cambio.risposta.d) || { r: '' }).r };
      else fuori[k] = q[k];
    }
    if ('figli' in cambio) fuori.figli_quanti = q.figli_quanti;   // vanno via insieme
    if ('delicato' in cambio) fuori.delicato_nota = q.delicato_nota;
    return fuori;
  }
  // un cambio → l'oggetto nuovo da salvare (null se resta vuoto: il campo torna com'era prima della 253)
  function cambiaQuelloCheSo(v, cambio) {
    const q = quelloCheSo(v), n = { ...q, ...cambio, so: conFatti({ ...q.so, ...(cambio.so || {}) }, cambio.fatti) };
    if (cambio.risposta) n.risposte = conRisposta(q.risposte, cambio.risposta.d, cambio.risposta.r);
    if (n.delicato !== true) n.delicato_nota = '';
    const pulito = quelloCheSo(n);
    const vuoto = !pulito.relazione && !pulito.lavoro && !pulito.personalita.length && !pulito.famiglia_stato && !pulito.figli && !Object.keys(pulito.so).length && !pulito.risposte.length && pulito.delicato === null;
    if (vuoto) return null;
    const fuori = {};
    for (const [k, val] of Object.entries(pulito)) if (val !== null && val !== '' && !(Array.isArray(val) && !val.length) && !(k === 'so' && !Object.keys(val).length)) fuori[k] = val;
    return fuori;
  }
  // Personalità: un tocco accende o spegne; con due già scelte, la nuova prende il posto della seconda (la prima è la principale)
  function sceltaPersonalita(attuali, k) {
    const a = (attuali || []).filter(x => PERSONALITA.some(y => y[0] === x));
    if (a.includes(k)) return a.filter(x => x !== k);
    return a.length < MAX_PERSONALITA ? [...a, k] : [a[0], k];
  }
  const nomeDi = (lista, k) => (lista.find(y => y[0] === k) || [])[1] || '';
  // Ignazio 21/12/2026: la Personalità segue il Sesso come la Relazione: «Collerica» (F), «Collerico» (M), «Collerico/a» senza sesso
  const nomePersonalita = (k, sesso) => { const n = nomeDi(PERSONALITA, k); return n ? n.slice(0, -1) + (sesso === 'F' ? 'a' : sesso === 'M' ? 'o' : 'o/a') : ''; };
  const nomiPersonalita = (ks, sesso) => (ks || []).map(k => nomePersonalita(k, sesso)).filter(Boolean).join(' · ');
  // Famiglia: il nome della scelta secondo il Sesso (F «Sposata», M «Sposato», senza sesso «Sposato/a»); le voci dell'elenco nello stesso modo
  const nomeStatoFamiglia = (k, sesso) => { const n = nomeDi(STATI_FAMIGLIA, k); return STATI_COL_GENERE.includes(k) ? n.slice(0, -1) + (sesso === 'F' ? 'a' : sesso === 'M' ? 'o' : 'o/a') : n; };
  const vociStatoFamiglia = sesso => STATI_FAMIGLIA.map(([k]) => [k, nomeStatoFamiglia(k, sesso)]);
  // La famiglia a parole, in una riga: «sposata, 2 figli, <note>» · «single, senza figli» · '' se non si sa niente
  function famigliaScritta(q, sesso) {
    const figli = q.figli === 'no' ? 'senza figli' : q.figli !== 'si' ? '' : !q.figli_quanti ? 'con figli' : q.figli_quanti === '1' ? '1 figlio' : nomeDi(QUANTI_FIGLI, q.figli_quanti) + ' figli';
    return [q.famiglia_stato ? nomeStatoFamiglia(q.famiglia_stato, sesso).toLowerCase() : '', figli, q.so.famiglia || ''].filter(Boolean).join(', ');
  }
  // Le voci di «Cosa so» che sono campi della scheda (compleanno, località, professione e tipo di lavoro): il loro valore, scritto a parole
  function cosaSoDallaScheda(c) {
    const comp = c.compleanno ? (String(c.compleanno).startsWith('1604-') ? ggmm(c.compleanno) : ggmmaaaa(c.compleanno)) : '';   // l'anno 1604 = anno non noto (rubrica.js, ANNO_IGNOTO)
    const lav = [c.professione ? String(c.professione).trim() : '', nomeDi(LAVORI, c.lavoro)].filter(Boolean).join(', ');
    return { compleanno: comp, citta: c.citta ? String(c.citta).trim() : '', lavoro: lav };
  }
  // In una riga sola, così com'è scritto nella scheda (per il file di «Scarica la mia lista», esporta.js): '' se non c'è niente
  function quelloCheSoScritto(v, sesso) {
    const q = quelloCheSo(v), fam = famigliaScritta(q, sesso);
    return [q.relazione ? 'Connessione: ' + nomeRelazione(q.relazione, sesso) : '', q.lavoro ? 'Parlare di lavoro: ' + nomeDi(PARLARE_LAVORO, q.lavoro) : '',
      q.personalita.length ? 'Personalità: ' + nomiPersonalita(q.personalita, sesso) : '', fam ? 'Famiglia: ' + fam : '',
      ...COSA_SO.filter(([k]) => k !== 'famiglia' && q.so[k]).map(([k, nome]) => `${nome}: ${q.so[k]}`), ...q.risposte.map(domandaRisposta),
      q.delicato === null ? '' : 'Momento delicato: ' + (q.delicato ? 'Sì' + (q.delicato_nota ? ' (' + q.delicato_nota + ')' : '') : 'No')].filter(Boolean).join(' · ');
  }
  // Il testo per {{note_persona}}: le righe che si sanno, la nota della scheda e l'ultima nota di un'azione, il momento delicato, le domande suggerite.
  // `note`: la parte di prima (nota della scheda — ultima azione), che resta identica quando la scheda non ha niente della 253.
  // `opz` (26/12/2026): `oggi` → accanto al compleanno vicino i giorni che mancano; `senzaMotivo` → del momento delicato solo che c'è, non la nota
  function giorniAlCompleanno(iso, oggi) {
    if (!iso || !oggi) return null;
    const g = a => Date.parse(`${a}-${String(iso).slice(5, 10)}T12:00:00Z`), o = Date.parse(oggi + 'T12:00:00Z'), anno = Number(oggi.slice(0, 4));
    const n = Math.round(((g(anno) >= o ? g(anno) : g(anno + 1)) - o) / 864e5);
    return Number.isFinite(n) ? n : null;
  }
  function testoQuelloCheSo(c, note, opz = {}) {
    const q = quelloCheSo(c.quello_che_so), scheda = cosaSoDallaScheda(c);
    const so = k => (k === 'famiglia' ? famigliaScritta(q, c.sesso) : COSA_SO_DALLA_SCHEDA.includes(k) ? scheda[k] : q.so[k]) || '';
    const haQualcosa = q.relazione || q.lavoro || q.personalita.length || q.famiglia_stato || q.figli || Object.keys(q.so).length || q.risposte.length || q.delicato !== null;
    if (!haQualcosa) return note;
    const g = generePrompt(c.sesso);
    const righe = [];
    if (q.relazione) righe.push('Connessione con me: ' + nomeRelazione(q.relazione, c.sesso));   // «Connessione» dal 20/12/2026 (prima «Relazione»)
    if (RELAZIONI_DA_RIPRESENTARSI[q.relazione]) righe.push(`Forse non si ricorda di me (${RELAZIONI_DA_RIPRESENTARSI[q.relazione]}): meglio partire presentandomi e dicendo da dove ci conosciamo, senza dare per scontato un rapporto`);
    if (q.lavoro) righe.push('Parlare di lavoro: ' + { si: 'sì', se_chiede: `solo se è ${g.lui_lei} a chiederlo`, no: 'no, mai' }[q.lavoro]);
    if (q.personalita.length) righe.push('Personalità (i 4 temperamenti): ' + q.personalita.map((k, i) => nomePersonalita(k, c.sesso) + (q.personalita.length > 1 ? (i ? ' (secondo)' : ' (principale)') : '')).join(', '));
    const mancaAlCompleanno = giorniAlCompleanno(c.compleanno, opz.oggi);
    const vicino = mancaAlCompleanno === null || mancaAlCompleanno > 30 ? '' : mancaAlCompleanno === 0 ? ' (è oggi)' : mancaAlCompleanno === 1 ? ' (è domani)' : ` (tra ${mancaAlCompleanno} giorni)`;
    for (const [k, nome] of COSA_SO) if (so(k)) righe.push(`${nome}: ${so(k)}${k === 'compleanno' ? vicino : ''}`);
    for (const x of q.risposte) righe.push(domandaRisposta(x));
    if (note) righe.push(note);
    if (q.delicato) righe.push(`Momento delicato${q.delicato_nota && !opz.senzaMotivo ? ' (' + q.delicato_nota + ')' : ''}: niente lavoro e tono delicato, anche se il lavoro è permesso`);
    const mancano = COSA_SO.filter(([k, , d]) => d && !so(k)).map(x => x[2]);
    if (mancano.length) righe.push('Da scoprire, con domande naturali (suggeriscimene alcune): ' + mancano.join('; '));
    return righe.map(r => '\n- ' + r).join('');
  }
  // ── Prima di «Copia per Claude» (Ignazio 27/12/2026: le informazioni che mancano arrivano dopo la risposta «e quindi non servono») ──
  // Le caselle del prompt che parlano della persona restano nella scheda, tra le risposte brevi con il loro nome («L'ultima cosa che so di lei»), e la volta
  // dopo si ritrovano scritte, anche negli altri prompt. Le altre (l'evento, cosa voglio ottenere…) valgono per quella telefonata e non si tengono.
  const casellaResta = campo => /^(L['’]ultima cosa che so|L['’]ultimo messaggio che ho scritto|Che rapporto abbiamo)/i.test(campo);
  // → valori: { n: testo } già scritti · nomi: { n: la domanda con cui si salvano } · so: «Quello che so» senza di loro (nel prompt una volta sola, nella casella)
  function caselleRicordate(campi, v, sesso) {
    const q = quelloCheSo(v), valori = {}, nomi = {};
    let so = v || null;
    for (const f of (campi || []).filter(x => casellaResta(x.campo))) {
      const possibili = [sesso, 'F', 'M', null].map(s => compilaPrompt(f.campo, generePrompt(s))), x = q.risposte.find(y => possibili.includes(y.d));   // il Sesso può essere cambiato dopo
      nomi[f.n] = x ? x.d : possibili[0];
      if (x) { valori[f.n] = x.r; so = cambiaQuelloCheSo(so, { risposta: { d: x.d, r: '' } }); }
    }
    return { valori, nomi, so };
  }
  // una casella già scritta torna divisa tra le voci scelte e la frase scritta a mano (il contrario di valoreCampo)
  function dividiCampo(valore, testi) {
    const scelte = [];
    let resto = String(valore || '').trim();
    for (;;) {
      const t = (testi || []).filter(x => !scelte.includes(x) && (resto === x || resto.startsWith(x + ', '))).sort((a, b) => b.length - a.length)[0];
      if (!t) return { scelte, scritto: resto };
      scelte.push(t); resto = resto.slice(t.length).replace(/^, /, '');
    }
  }
  // ── Il giro completo (Ignazio 27/12/2026: «andiamo ad inseguire invece di prevenire»): prima della telefonata al massimo una domanda, si scrive dopo ──
  // La domanda facoltativa per chi non si sente da tanto è la casella che c'era già, «L'ultima cosa che so…»: resta nella scheda con il suo nome
  const CASELLA_NOVITA = "L'ultima cosa che so di {{lui_lei}}", eNovita = campo => /^L['’]ultima cosa che so/i.test(campo);
  const GIORNI_VECCHIO = 180, SENZA_DIALOGO = ['No Risposta', 'Telefono spento'];
  // L'ultima volta che ci si è parlati davvero (un tentativo a vuoto non conta) con la nota più recente (`notaDel`: il suo giorno, se è di un'altra volta). `vecchio`: mai sentito, o da più di sei mesi
  function ultimaVolta(azioni, oggi, adesso) {
    const passate = (azioni || []).filter(a => a.inizio && a.inizio <= adesso && a.esito && !SENZA_DIALOGO.includes(a.esito)).sort((a, b) => (a.inizio < b.inizio ? 1 : -1)), a = passate[0];
    if (!a) return { quando: '', esito: '', nota: '', notaDel: '', vecchio: true };
    const giorni = Math.round((Date.parse(oggi + 'T12:00:00Z') - Date.parse(giornoRoma(a.inizio) + 'T12:00:00Z')) / 864e5);
    const n = passate.find(x => x.note && String(x.note).trim());
    return { quando: ggmmaaaa(giornoRoma(a.inizio)), esito: a.esito, nota: n ? String(n.note).trim() : '', notaDel: n && n !== a ? ggmmaaaa(giornoRoma(n.inizio)) : '', vecchio: giorni > GIORNI_VECCHIO };
  }
  // I nomi di quello che Claude riceve già sulla persona, per «Claude ha già»
  function giaNoto(c) {
    const q = quelloCheSo(c.quello_che_so), scheda = cosaSoDallaScheda(c);
    return [...COSA_SO.filter(([k]) => (k === 'famiglia' ? famigliaScritta(q, c.sesso) : COSA_SO_DALLA_SCHEDA.includes(k) ? scheda[k] : q.so[k])).map(x => x[1]), q.personalita.length ? 'Personalità' : '', c.note && String(c.note).trim() ? 'Note' : ''].filter(Boolean);
  }
  // «Per la scheda» in fondo alla risposta: i fatti che Claude ha trovato negli appunti, ognuno col suo titolo. Senza un titolo dei sei non si prende niente
  function fattiPerScheda(testo) {
    const righe = righeRisposta(testo), da = righe.findIndex(r => /^per la scheda\s*:?$/i.test(senzaSegni(r))), fuori = [];
    if (da < 0) return fuori;
    for (let i = da + 1; i < righe.length && /^([-•*]|\d+[.)])\s+/.test(righe[i]); i++) {
      const v = dettoDi(senzaSegni(righe[i])), t = v && v.domanda.replace(/[\s.;,]+$/, '');
      if (t && t.length <= 160 && !/^(nessun\w*|niente|nulla|non noto)$/i.test(t)) fuori.push({ campo: v.campo, testo: t.charAt(0).toUpperCase() + t.slice(1) });
    }
    return fuori.slice(0, 8);
  }
  // Si aggiunge in coda, mai al posto di quello che c'è. Se sotto il titolo non ci sta va in «Altro»; se non ci sta neanche lì resta nella risposta
  function conFatti(so, fatti) {
    const n = { ...so }, metti = (k, t) => {
      const c = n[k] || '';
      if (c.toLowerCase().includes(t.toLowerCase())) return true;
      const x = c ? `${c}; ${t}` : t;
      if (x.length > maxCosaSo(k)) return false;
      n[k] = x; return true;
    };
    for (const f of fatti || []) if (!metti(f.campo, f.testo) && f.campo !== 'altro') metti('altro', `${COSA_SO.find(x => x[0] === f.campo)[1]}: ${f.testo}`);
    return n;
  }
  // le note delle azioni per Claude: l'ultima, e in breve le due prima (dopo una telefonata nuova quella vecchia non sparisce)
  function noteAzioni(passate) {
    const [prima, ...altre] = passate.filter(a => a.note && String(a.note).trim()).slice(0, 3).map(a => [String(a.note).trim(), ggmmaaaa(giornoRoma(a.inizio))]);
    return prima ? ['ultima azione: ' + prima[0], ...altre.map(([t, g]) => `il ${g}: ${t}`)].join(' — ') : '';
  }
  function datiRelazione({ contatto, azioni, oggi, adesso }) {
    const c = contatto || {}, g = generePrompt(c.sesso);
    const passate = (azioni || []).filter(a => a.inizio && a.inizio <= adesso).sort((a, b) => (a.inizio < b.inizio ? 1 : -1));
    const nomeAzione = a => a.tipo_azione + (a.modalita ? ` (${a.modalita})` : '');
    const ultima = passate[0];
    const giorni = ultima ? Math.round((Date.parse(oggi + 'T12:00:00Z') - Date.parse(giornoRoma(ultima.inizio) + 'T12:00:00Z')) / 864e5) : null;
    const fa = giorni === null ? '' : giorni <= 0 ? 'oggi' : giorni === 1 ? 'ieri' : giorni < 60 ? giorni + ' giorni fa' : Math.round(giorni / 30) + ' mesi fa';
    return {
      nome: c.nome || '', oggi: ggmmaaaa(oggi), lui_lei: g.lui_lei, o_a: g.o_a,
      categoria: c.categoria ? nomeCategoria(c.categoria) : 'senza categoria',
      ultimo_contatto: ultima ? `${ggmmaaaa(giornoRoma(ultima.inizio))}, ${fa} · ${nomeAzione(ultima)} · ${ultima.esito ? 'esito ' + ultima.esito : ultima.completata ? 'fatto' : 'senza esito'}`
        : 'nessun contatto registrato',
      contatti_recenti: passate.slice(0, 5).map(a => [ggmmaaaa(giornoRoma(a.inizio)), nomeAzione(a), a.esito || (a.completata ? 'fatto' : 'senza esito')].join(' · ')).join('; '),
      note_persona: testoQuelloCheSo(c, [c.note ? String(c.note).trim() : '', noteAzioni(passate)].filter(Boolean).join(' — '), { oggi }),   // nota 253
    };
  }
  // I dati di una scheda Prospect per i segnaposto. `contatto`: la riga della Lista più `lavoro` · `azioni`: le sue azioni (note, punti, riflessione)
  function datiPromptProspect({ contatto, azioni, oggi, adesso }) {
    const c = contatto || {};
    // nota 236: il genere dal campo Sesso della scheda (F/M; vuoto in molte schede: «lui o lei», «o/a»)
    const g = c.sesso === 'F' ? { chi: 'donna', lui_lei: 'lei', o_a: 'a' } : c.sesso === 'M' ? { chi: 'uomo', lui_lei: 'lui', o_a: 'o' } : { chi: '', lui_lei: 'lui o lei', o_a: 'o/a' };
    const passate = (azioni || []).filter(a => a.inizio && a.inizio <= adesso).sort((a, b) => (a.inizio < b.inizio ? 1 : -1));
    const quando = a => ggmmaaaa(giornoRoma(a.inizio));
    const nomeAzione = a => a.tipo_azione + (a.modalita ? ` (${a.modalita})` : '');
    // l'ultimo esito (un no, o per chi è in corso «Richiamare», «PM Fissato»…: nota 230), più «Non ora» se c'è
    const ultimoEsito = passate.find(a => a.esito);
    const nonOra = c.rientro_il && c.rientro_il > oggi ? `«Non ora», da ricontattare dal ${ggmmaaaa(c.rientro_il)}` : '';
    const esito = [ultimoEsito ? ultimoEsito.esito : '', nonOra].filter(Boolean).join(' · ');
    const conEsito = ultimoEsito || passate[0];
    // nota 230: la prossima azione in programma con lui (da oggi in poi, non ancora fatta), la più vicina
    const prossima = (azioni || []).filter(a => a.inizio && !a.completata && !a.esito && giornoRoma(a.inizio) >= oggi).sort((a, b) => (a.inizio < b.inizio ? -1 : 1))[0];
    const ora = iso => new Date(iso).toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' });
    const prossimoContatto = prossima ? quando(prossima) + (prossima.senza_ora ? ' (senza orario)' : ' alle ' + ora(prossima.inizio)) + ' · ' + (prossima.modalita || prossima.tipo_azione) : '';
    const storia = passate.slice(0, 5).map(a => [ggmm(giornoRoma(a.inizio)), nomeAzione(a), a.esito || (a.completata ? 'fatto' : 'senza esito')].join(' · ')).join('; ');
    // Ignazio 26/12/2026: anche qui «Quello che so» (connessione, personalità, parlare di lavoro, momento delicato…), prima solo in «Riprendere la relazione»
    const note = testoQuelloCheSo(c, [c.note ? String(c.note).trim() : '', noteAzioni(passate)].filter(Boolean).join(' — '), { oggi, senzaMotivo: true });
    // i tentativi di fila senza risposta, dal più recente (da 2 in su lo si dice a Claude)
    const chiamate = passate.filter(a => a.tipo_azione === 'Contatto' && a.esito), primaRisposta = chiamate.findIndex(a => !['No Risposta', 'Telefono spento'].includes(a.esito));
    const senzaRisposta = primaRisposta < 0 ? chiamate.length : primaRisposta;
    // l'ultimo incontro (un appuntamento, non una telefonata o un messaggio) con i suoi punti da trattare e il feedback
    const incontro = passate.find(a => a.tipo_azione && a.tipo_azione !== 'Contatto');
    const punti = incontro && Array.isArray(incontro.punti) ? incontro.punti.map(p => p && p.t).filter(Boolean) : [];
    const feedback = incontro && Array.isArray(incontro.riflessione) ? incontro.riflessione.filter(r => r && r.chiave !== 'motivo').map(r => r && r.risposta).filter(Boolean) : [];
    const ultimoIncontro = incontro ? [nomeAzione(incontro) + ' del ' + quando(incontro) + (incontro.esito ? ', esito ' + incontro.esito : ''),
      punti.length ? 'punti da trattare: ' + punti.join('; ') : '', feedback.length ? 'feedback: ' + feedback.join('; ') : ''].filter(Boolean).join(' — ') : '';
    // il motivo del no detto nella chat del coach (riflessione «motivo»), il più recente
    const motivo = passate.map(a => (Array.isArray(a.riflessione) ? a.riflessione.find(r => r && r.chiave === 'motivo' && r.risposta) : null)).find(Boolean);
    return {
      nome: c.nome || '',
      oggi: ggmmaaaa(oggi), lui_lei: g.lui_lei, o_a: g.o_a,
      profilo: [g.chi, c.professione, c.fascia_eta ? c.fascia_eta + ' anni' : '', c.lavoro, c.citta].filter(Boolean).join(', '),
      interesse: testoInteresse(c.area),
      conosciuto_tramite: c.referral_di || '',
      esito, data_esito: conEsito ? quando(conEsito) : '',
      contatti_fatti: String(passate.length),
      // nota 234 (Ignazio 03/12/2026): la riga intera, in ordine: esito e sua data · quante volte · «Non ora» e data di rientro; il pezzo che manca non compare
      com_e_andata: [ultimoEsito ? ultimoEsito.esito + ' il ' + quando(ultimoEsito) : '',
        passate.length ? 'contattat' + g.o_a + ' ' + passate.length + (passate.length === 1 ? ' volta' : ' volte') : '', senzaRisposta > 1 ? `ultimi ${senzaRisposta} tentativi senza risposta` : '', nonOra].filter(Boolean).join(' · '),
      storia, note, ultimo_incontro: ultimoIncontro, motivo_no: motivo ? motivo.risposta : quelloCheSo(c.quello_che_so).so.dubbi || '', prossimo_contatto: prossimoContatto,
    };
  }

  // ── Nota Pagine 239 (Ignazio 06/12/2026, «si» al disegno a tendina): le parti [DA COMPILARE] dei prompt diventano scelte ──
  // Ogni [DA COMPILARE] scritto nel testo del prompt è un «campo»: il nome è la riga prima dei due punti, com'è nel testo (con i segnaposto,
  // es. «L'ultima cosa che so di {{lui_lei}}»), ed è la chiave delle voci in `prompt_voci` (codice + campo). Prima di compilare, ogni campo
  // diventa un segno ⟦n⟧, così i [DA COMPILARE] dei dati che mancano non si confondono con i campi; dopo, il segno prende le voci scelte
  // (e la frase di «Scrivo io»), oppure torna [DA COMPILARE], che con «Copia» diventa «non noto» (nota 236).
  const segnoCampo = n => '⟦' + n + '⟧';
  function campiPrompt(testo) {
    const campi = [];
    const marcato = String(testo || '').split('\n').map(riga => {
      const pezzi = riga.split(DA_COMPILARE);
      if (pezzi.length === 1) return riga;
      const due = riga.indexOf(':');
      const campo = (due > 0 ? riga.slice(0, due) : pezzi[0]).trim();
      return pezzi.reduce((acc, pezzo) => { const n = campi.length; campi.push({ n, campo }); return acc + segnoCampo(n) + pezzo; });
    }).join('\n');
    return { marcato, campi };
  }
  const valoreCampo = (scelte, scritto) => [...(scelte || []), String(scritto || '').trim()].filter(Boolean).join(', ');
  const riempiPrompt = (testo, valori) => String(testo || '').replace(/⟦(\d+)⟧/g, (_, n) => (valori && valori[n] ? valori[n] : DA_COMPILARE));
  // Le voci di un campo, nell'ordine; le tolte (tolta_il) non ci sono. {{evento_agenda}} = il prossimo evento dell'Agenda (se non c'è, la voce non compare);
  // gli altri segnaposto (es. «Si è sposat{{o_a}}») si riempiono con i dati della persona.
  const VOCE_EVENTO = '{{evento_agenda}}';
  function vociCampo(righe, codice, campo, dati, evento) {
    return (righe || []).filter(v => v.codice === codice && v.campo === campo && !v.tolta_il)
      .sort((a, b) => (a.ordine || 0) - (b.ordine || 0) || String(a.creata_il || '').localeCompare(String(b.creata_il || '')))
      .map(v => ({ id: v.id, testo: v.testo.trim() === VOCE_EVENTO ? (evento || '') : compilaPrompt(v.testo, { ...(dati || {}), o_a: (dati && dati.o_a) || 'o/a', lui_lei: (dati && dati.lui_lei) || 'lui o lei' }) }))
      .filter(v => v.testo && !v.testo.includes(DA_COMPILARE));
  }
  // Il prossimo evento in Agenda per l'invito (SdS/OPEN, da adesso in poi): «Nome della serata del 15/12», o «SdS/OPEN del 15/12» senza nome
  function eventoAgenda(spazi, adesso) {
    const t = new Date(adesso || Date.now()).getTime();
    const prossimo = (spazi || []).filter(s => s.tipo === 'SdS/OPEN' && new Date(s.inizio).getTime() >= t).sort((a, b) => (a.inizio < b.inizio ? -1 : 1))[0];
    return prossimo ? `${String(prossimo.nome || '').trim() || 'SdS/OPEN'} del ${ggmm(giornoRoma(prossimo.inizio))}` : '';
  }
  // «Segnala che manca» (solo la partner): il testo della segnalazione che arriva a Ignazio in Admin › Segnalazioni
  const testoVoceMancante = (titolo, etichetta, frase) => `Voce che manca · ${titolo} › ${etichetta}: ${String(frase || '').trim()}`;
  const MAX_VOCE = 120;
  // Nota Pagine 242 (Ignazio 06/12/2026, «A»: «tasto in admin che attivo solo io a mia scelta»): la riga «Materiale N21» in Admin. `righe`: le righe attive
  // di n21_plat ({ tipo, caricata_il }); `richiesta`: l'ultima di plat_richieste (o null). Dice com'è il materiale e a che punto è l'aggiornamento;
  // `aperta` = c'è una richiesta non ancora finita (nota 250: la crea la routine quando la lancia la Regia).
  function statoMaterialeN21(righe, richiesta) {
    const r = righe || [], tracce = r.filter(x => x.tipo === 'traccia').length, capitoli = r.length - tracce;
    const quando = t => new Date(momento(t)).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(', ', ' alle ');
    // l'ultimo caricamento, o l'ultimo controllo riuscito (anche se non c'era niente di nuovo da caricare)
    const ultimo = [...r.map(x => x.caricata_il), richiesta && richiesta.fatta_il && richiesta.riuscita ? richiesta.fatta_il : null]
      .reduce((m, t) => (t && (!m || momento(t) > momento(m)) ? t : m), null);
    const conti = `${tracce === 1 ? '1 traccia' : `${tracce} tracce`}, ${capitoli === 1 ? '1 capitolo' : `${capitoli} capitoli`}`;
    const base = r.length ? `aggiornato il ${quando(ultimo)} · ${conti}` : 'ancora vuoto';
    if (richiesta && !richiesta.fatta_il) return { aperta: true, testo: richiesta.iniziata_il ? `si sta aggiornando (dalle ${quando(richiesta.iniziata_il).split(' alle ')[1]})`
      : `richiesto${momento(richiesta.chiesta_il) ? ` il ${quando(richiesta.chiesta_il)}` : ''} · non ancora partito`, base };   // nota 250: niente più orari, la lancia la Regia
    const esito = richiesta && richiesta.fatta_il ? (richiesta.riuscita ? '' : 'ultimo tentativo non riuscito: ') + String(richiesta.esito || '').trim() : '';
    return { aperta: false, testo: esito ? `${base} · ${esito}` : base, base };
  }
  const MAX_NOTA_PERSONA = 300;   // nota Pagine 241 (Ignazio 06/12, «A»): la nota della persona (scheda e «Nuovo nome»); prima 50; nel database nessun limite

  const api = { scontoAlto, rispostaHtml, informazioniMancanti, casellaResta, caselleRicordate, dividiCampo, CASELLA_NOVITA, eNovita, ultimaVolta, giaNoto, fattiPerScheda, TITOLI_INFO, maxCosaSo, maxRisposta, parteDaChiedere, chiaveDomanda, conRisposta, MAX_RISPOSTA_BREVE, REGOLE_RISPOSTA, giorniAlCompleanno, DA_COMPILARE, compilaPrompt, campiPrompt, valoreCampo, riempiPrompt, VOCE_EVENTO, vociCampo, eventoAgenda, testoVoceMancante, MAX_VOCE, MAX_NOTA_PERSONA, statoMaterialeN21, TEMI_PROMPT, testiLivello, scegliPlat, nomePlat, bloccoPlat, conPlat, bloccoTraccia, nomeTraccia, gruppiTracce, cercaTracce, nonNoto, EVITA_PROSPECT, RICHIESTA_IN_BREVE, MAX_RISPOSTA, inBreve, bloccoRisposta, testoDaCopiare, generazioneDi, datiPrompt, ESITI_NO, PROMPT_STATO, statoPrompt, vociPrompt, datiPromptProspect, datiRelazione, RELAZIONI, RELAZIONI_VECCHIE, nomeRelazione, vociRelazione, RELAZIONI_DA_RIPRESENTARSI, PARLARE_LAVORO, PERSONALITA, MAX_PERSONALITA, COSA_SO, COSA_SO_DALLA_SCHEDA, MAX_COSA_SO, MAX_DELICATO, STATI_FAMIGLIA, FIGLI, QUANTI_FIGLI, NUMERO_FIGLI, figliScelti, figliCercati, cambioFigli, nomeStatoFamiglia, vociStatoFamiglia, famigliaScritta, quelloCheSo, cambiaQuelloCheSo, cambioInverso, sceltaPersonalita, nomePersonalita, nomiPersonalita, cosaSoDallaScheda, testoQuelloCheSo, quelloCheSoScritto, cepPerCodice, importo, calcolo, eCalcolo, rigaCalcolo, rigaPrezzo, QUOTA_PROVVIGIONE, IVA, contiVendita, contiStimati, scontoCalcolato, scontoAMano, NOMI_CATEGORIA, SPIEGA_CATEGORIA, nomeCategoria, inOrdine, categorieInOrdine, eInattivo, nomeCategoriaDi, CATEGORIE, FASCE_ETA, AREE, QUALI_PRODOTTI, interesseDa, areaDa, sceltaProdotti, nomiProdotti, testoInteresse, PREFISSI, PASSI_ONBOARDING, AVVIO_DA_INCONTRO, passoAvvioDa, situazioneAvvio, FILTRI, GIORNI_NEW, eNuovo, piega, corrisponde, filtraContatti,
    contaFiltri, fasciaDi, prossimaAzione, fasciaProssima, fraseProssima, lettereElenco, contaFasce, daRiprendere, cercaNomi, segnoOmonimi, viciniInLista, vociScritte, cittaSuggerite, linkTelegram, linkTelegramCondividi, linkWhatsApp, linkSms, compieOggi, azioniENote, MESI_RIORDINO, riordinoFra, mesiFra, modoRiordino, propostaRiordino, sezioneIniziale, giorniFermo, SENZA_PARLARE, fraseCard, ORDINI, componiTelefono, separaTelefono, trovaDoppioni, motivoDoppione, archiviatiUguali, contatoreOnboarding, prossimoPasso, entratoDa, partnerDaAvviare, partnerInPausa, proposteAvvio, pausaLunga, PASSI_SPENTI, postiBiglietto, postoSuo, momento, meseEvento, etichettaEvento, eventoAttivo, eventoDaMostrare, eventiLiberi, controllaPeriodoCep, targheSegni, targhePerContatto, fineMese, fineMesePrecedente, dataUscitaCep, cepDaTogliere, cepDaAccendere, descrizioneCep, data, DATI_PERSONA, SESSI, LAVORI, nomeScelta, daCompletare, cittaFrequenti, cittaConProvincia, BRAND, coloreBrand, brandComprati, haVendite, daConsegnare, daConfermare, GIORNI_CONSEGNA_LONTANA, consegnaLontana, totaliVendite, momentoNelMese, momentiVendita, pagataSulSito, provvigioniMese, scontiMese, MESI_ANNO, provvigioniAnno, prossimoRiordino, rigaVendita, rigaFattore, numeroFattore, numero };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else radice.MB21Lista = api;
})(this);
