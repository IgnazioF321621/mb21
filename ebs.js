// MB21 · l'EBS, il riepilogo mensile dei bonus Amway (Ignazio 26/12/2026: «inserendo soltanto il file EBS»). Funzioni pure: leggono le righe della prima
// pagina del PDF e fanno i conti della pagina «Bonus» (pagina-bonus.js). Prova: node tools/banco/prova_bonus.js
// Dell'EBS si prendono solo gli importi e il codice Amway (per controllare di chi è): i nomi del gruppo stanno nelle pagine dopo, che non si aprono.
(function (radice) {
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const CAMPI = ['premio', 'rsc', 'bronze', 'csi', 'altri', 'rettifiche', 'rit_acconto', 'rit_previdenza', 'iva', 'incassato'];
  // i bonus che si conoscono per nome; gli altri finiscono in `altri`, con il loro nome
  const BONUS = [['premio', /^Premio Attivit/i], ['rsc', /^Retail Sales/i], ['bronze', /^Bronze /i], ['csi', /^Customer Sales/i]];
  const euro = c => Math.round(c) / 100;                       // i conti si fanno in centesimi, così tornano sempre
  const cent = v => Math.round(Number(v || 0) * 100);
  // «1.234,56-» → centesimi, con il segno
  function importo(t) {
    const m = String(t).trim().match(/^(-?)([\d.]*\d,\d\d)(-?)$/);
    return m ? (m[1] || m[3] ? -1 : 1) * Math.round(Number(m[2].replace(/\./g, '').replace(',', '.')) * 100) : null;
  }
  // I pezzi di testo del PDF ({ x, y, t }) raccolti in righe, dall'alto in basso
  function righe(pezzi) {
    const r = [];
    for (const p of [...pezzi].filter(p => p.t.trim()).sort((a, b) => b.y - a.y)) {
      const ultima = r[r.length - 1];
      if (ultima && Math.abs(ultima.y - p.y) < 3) ultima.pezzi.push(p); else r.push({ y: p.y, pezzi: [p] });
    }
    r.forEach(q => q.pezzi.sort((a, b) => a.x - b.x));
    return r.map(q => q.pezzi);
  }
  const unisci = pezzi => pezzi.map(p => p.t.trim()).join(' ').replace(/\s+/g, ' ');
  const errore = codice => Object.assign(new Error(codice), { ebs: codice });

  // La prima pagina di un EBS → { mese: '2026-08-01', codice, importi in euro, altri_nomi }. Se qualcosa non torna al centesimo lancia un errore
  // con `ebs`: 'altro' (non è un EBS) · 'conti' (letto, ma i conti non tornano): meglio fermarsi che salvare un numero sbagliato
  function leggi(pezzi) {
    const tutte = righe(pezzi), testi = tutte.map(unisci);
    const m = testi.map(t => t.match(/Per il Mese di (\p{L}+) (\d{4})/iu)).find(Boolean);
    const inizio = testi.findIndex(t => /Totale Bonus Italy/i.test(t)), fine = testi.findIndex((t, i) => i > inizio && /Totale Generale/i.test(t));
    if (!m || !testi.some(t => /RIEPILOGATIVO BONUS MENSILE/i.test(t)) || !MESI.includes(m[1].toLowerCase()) || inizio < 0 || fine < 0) throw errore('altro');
    const codice = (testi.map(t => t.match(/Prospetto per:\s*(\d+)/i)).find(Boolean) || [])[1] || null;
    // a sinistra c'è l'indirizzo, sulle stesse righe: si guarda solo la colonna degli importi
    const x0 = tutte[inizio].find(p => /^Totale/i.test(p.t.trim())).x - 60;
    const v = Object.fromEntries(CAMPI.map(k => [k, 0])), nomi = [];
    let somma = 0, importi = null;
    for (const q of tutte.slice(inizio + 1, fine + 1)) {
      const colonna = q.filter(p => p.x >= x0), c = importo(colonna.length ? colonna[colonna.length - 1].t : '');
      if (c == null) { if (/\d,\d\d/.test(unisci(colonna))) throw errore('conti'); continue; }   // un importo che non si sa leggere: ci si ferma
      const nome = unisci(colonna.slice(0, -1)).replace(/[\s.:]*(EUR)?$/, '').trim();
      if (/^Totale Importi/i.test(nome)) importi = c;
      else if (/^Totale Generale/i.test(nome)) v.incassato = c;
      else if (/^Ritenuta Prev/i.test(nome)) v.rit_previdenza -= c;
      else if (/^Ritenuta/i.test(nome)) v.rit_acconto -= c;
      else if (/^I\.?V\.?A/i.test(nome)) v.iva += c;
      else if (importi != null || /^Bonus Vari/i.test(nome)) v.rettifiche += c;   // ricalcoli e addebiti; nei mesi senza bonus il totale dei bonus manca
      else {
        const b = BONUS.find(([, re]) => re.test(nome));
        v[b ? b[0] : 'altri'] += c; somma += c;
        if (!b) nomi.push(nome);
      }
    }
    if (importi == null) importi = somma;   // senza il totale dei bonus resta il controllo finale
    if (somma !== importi || importi + v.rettifiche - v.rit_acconto - v.rit_previdenza + v.iva !== v.incassato) throw errore('conti');
    const r = { mese: `${m[2]}-${String(MESI.indexOf(m[1].toLowerCase()) + 1).padStart(2, '0')}-01`, codice, altri_nomi: nomi.join(', ').slice(0, 200) || null };
    CAMPI.forEach(k => { r[k] = euro(v[k]) + 0; });
    return r;
  }

  // Il premio netto: il Premio Attività tolta la sua parte di ritenute (gli altri bonus portano la loro)
  function netto(r) {
    const tutti = r.premio + r.rsc + r.bronze + r.csi + (r.altri || 0), rit = r.rit_acconto + r.rit_previdenza;
    return euro(cent(r.premio) - cent(tutti > 0 ? rit * r.premio / tutti : rit));
  }
  // La somma di più mesi, con il premio netto, la media al mese e quanti sono
  function somma(mesi) {
    const t = { mesi: mesi.length, netto: euro(mesi.reduce((n, r) => n + cent(netto(r)), 0)) };
    CAMPI.forEach(k => { t[k] = euro(mesi.reduce((n, r) => n + cent(r[k]), 0)); });
    t.media = mesi.length ? euro(cent(t.incassato) / mesi.length) : 0;   // incassato medio, solo sui mesi caricati
    t.altri_nomi = [...new Set(mesi.map(r => r.altri_nomi).filter(Boolean))].join(', ') || null;
    return t;
  }
  // Un modo per arrivare all'obiettivo nei mesi che restano, un po' di più ogni mese (dal 65% al 135% della media); euro interi, la somma è precisa
  function piano(manca, quanti) {
    if (!(manca > 0) || !(quanti > 0)) return [];
    const media = manca / quanti, passo = quanti > 1 ? media * .7 / (quanti - 1) : 0;
    const p = Array.from({ length: quanti }, (_, i) => Math.floor(media + (i - (quanti - 1) / 2) * passo));
    const resto = Math.ceil(manca) - p.reduce((a, b) => a + b, 0);   // gli euro persi arrotondando, uno a testa agli ultimi mesi: non cala mai
    return p.map((v, i) => v + (i >= quanti - resto ? 1 : 0));
  }
  // Tutto quello che serve alla pagina per un anno: i 12 mesi (null = non caricato), i totali, l'obiettivo e la strada che resta
  function anno(righeMesi, n, obiettivo) {
    const mesi = Array.from({ length: 12 }, (_, i) => righeMesi.find(r => r.mese === `${n}-${String(i + 1).padStart(2, '0')}-01`) || null);
    const ultimo = mesi.reduce((u, r, i) => (r ? i : u), -1), totali = somma(mesi.filter(Boolean));
    const manca = obiettivo ? Math.max(0, euro(cent(obiettivo) - cent(totali.netto))) : null;
    return { anno: n, mesi, ultimo, totali, obiettivo: obiettivo || null, manca, quota: obiettivo ? Math.max(0, Math.min(100, Math.floor(cent(totali.netto) * 100 / cent(obiettivo)))) : null,
      piano: obiettivo ? piano(manca, 11 - ultimo).map((importo, i) => ({ mese: ultimo + 1 + i, importo })) : [] };
  }
  const api = { MESI, CAMPI, importo, righe, leggi, netto, somma, piano, anno };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else radice.MB21Ebs = api;
})(typeof window !== 'undefined' ? window : globalThis);
