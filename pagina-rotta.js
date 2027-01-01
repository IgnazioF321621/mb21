// MB21 · «La rotta»: la pagina «Oggi» come cruscotto (Ignazio 25/12/2026: proposta 1 «stella cometa», «Sì, mi piace molto la 1»).
// In cinque secondi: a che punto sono (l'anello che si riempie e la cometa verso la stella dell'obiettivo), cosa conta adesso (una proposta sola, con il
// perché) e cosa posso farci con un tocco. I quattro obiettivi si toccano: anello, cometa, stella e proposta si adeguano. All'apertura: i Piani.
// Nessuna lettura in più: i numeri sono quelli di caricaOggi (DS, CK, O5, elencoDiOggi). I conti sono in dashboard.js (rotta, fraseMeta,
// rigaDaProporre…), lo stile in index.html (.rt). I grafici di prima (ritmo, Segni Vitali, traguardi, linee) sono quelli di pagina-oggi.js, sotto
// «Per approfondire»: si aprono con un tocco. Si carica dopo pagina-oggi.js: solo definizioni.

// Per tornare alla «Oggi» a riquadri (disegnaOggiV5) basta false.
const ROTTA = true;
// `meta` = l'obiettivo toccato; `pieno` = dove si trova adesso la cometa (0-1), per ripartire da lì; `aperti` = le righe aperte di «Per approfondire»
const RT = { meta: 'piani', pieno: 0, aperti: new Set(), giro: 0, mete: [] };

// ── Aspetto: scuro (quello approvato), chiaro o come il telefono; la scelta resta su questo dispositivo ──
const CHIAVE_ASPETTO = 'mb21_aspetto', ASPETTI = { scuro: 'Scuro', chiaro: 'Chiaro', auto: 'Come il dispositivo' };
function aspettoScelto() {
  try { const a = localStorage.getItem(CHIAVE_ASPETTO); return ASPETTI[a] ? a : 'scuro'; } catch (e) { return 'scuro'; }
}
function aspettoAdesso() {
  const a = aspettoScelto();
  return a !== 'auto' ? a : typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches ? 'chiaro' : 'scuro';
}
async function scegliAspetto() {
  const v = await sceltaDa('Aspetto della pagina', Object.entries(ASPETTI).map(([k, nome]) => ({ k, etichetta: nome + (k === aspettoScelto() ? ' ✓' : '') })));
  if (!v) return;
  try { localStorage.setItem(CHIAVE_ASPETTO, v.k); } catch (e) { /* vale lo scuro */ }
  disegnaOggi();
}
// Il colore della barra del telefono segue la pagina: blu notte qui, quello di sempre nelle altre
function coloreBarra() {
  const m = document.querySelector('meta[name="theme-color"]'), qui = paginaRotta();
  if (m) m.setAttribute('content', !qui ? '#EFF1F5' : qui.classList.contains('chiaro') ? '#F1F4FC' : '#0C1430');
}
if (typeof MutationObserver === 'function' && typeof app !== 'undefined' && app instanceof Node) new MutationObserver(coloreBarra).observe(app, { childList: true });

// ── Le finestre che si aprono sopra le pagine (Ignazio 25/12/2026: «tutte le sottopagine devono essere allineate»). Ogni `.velo` (e gli avvisi in basso e in alto)
// prende la veste della pagina che ha sotto: sopra una pagina con la grafica nuova è scura o chiara come lei, sopra una ancora vecchia resta bianca. Si fa qui, in un
// punto solo, quando la finestra entra nella pagina (prima che si veda): chi le apre non cambia. Lo stile è `.rf` in index.html. ──
const FINESTRE_ROTTA = true;
// Chi porta la veste nella pagina: un `.rt` dentro #app o, nelle pagine senza un disegno loro, #app stesso (pagina-veste-rotta.js)
function paginaRotta() { return app.querySelector('.rt') || (String(app.className).split(' ').includes('rt') ? app : null); }
function vestiFinestra(el) {
  const qui = FINESTRE_ROTTA && el.nodeType === 1 && el.matches('.velo, .toast, .avviso-ricevuto, .pn-fantasma') && paginaRotta();
  if (qui) el.classList.add('rt', 'rt-ag', 'rf', qui.classList.contains('chiaro') ? 'chiaro' : 'scuro');
}
if (typeof MutationObserver === 'function' && typeof document !== 'undefined' && typeof Node === 'function' && document.body instanceof Node) new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(vestiFinestra))).observe(document.body, { childList: true });

// ── «Più tardi» (torna fra 2 ore) e «Ignora» (per oggi): solo per la proposta in primo piano, su tutti i dispositivi (segni, pagina-allinea.js, Ignazio 25/12/2026). Nella scheda non si scrive
// niente e la persona resta nei Contatti del giorno (per rimandarla a un altro giorno c'è «Non ora», lì). Si tengono solo i codici, mai i nomi. ──
const PIU_TARDI_MS = 2 * 3600000;
const inizioSaltate = () => `salta|${visto().id || chiSegna()}|`;
const saltateAdesso = () => Object.entries(segniDi(inizioSaltate(), MB21Coda.oggiRoma())).filter(([, fino]) => !fino || fino > Date.now()).map(([k]) => k);
function saltaProposta(chiave, perOggi, ridisegna = disegnaOggi) {   // l'Agenda passa il suo disegno
  if (mentreGuardo()) return;
  const metti = si => {
    mettiSegni([inizioSaltate() + chiave], !si ? null : perOggi ? 0 : Date.now() + PIU_TARDI_MS, MB21Coda.oggiRoma());
    ridisegna();
  };
  metti(true);
  mostraToast(perOggi ? 'Messa da parte per oggi' : 'Torna fra 2 ore', () => metti(false), () => metti(true));
}

// ── I numeri ──
const rtNumero = v => Number(v).toLocaleString('it-IT', { useGrouping: 'always' });
const rtMio = () => typeof CK !== 'undefined' && CK.giorni && CK.di === visto().id;
const rtGiornate = () => O5.di === visto().id && O5.giorno === ST.oggi;
// «La rotta 2027» (pagina-settimana-rotta.js): 'si' = ci sono gli obiettivi della settimana · 'manca' = ci sono ma ora non si leggono · 'no' = Oggi com'era
const rtSett = () => (typeof stStato === 'function' ? stStato() : 'no');
function rtMete() {
  if (!DS.dati || !DS.checkMesi) return null;
  const mete = MB21Dashboard.rotta({ checkMesi: DS.checkMesi, obiettivi: DS.obiettivi, giorni: rtMio() ? CK.giorni : null, oggi: ST.oggi });
  // con «La tua settimana» i «Contatti provati» stanno lì: l'anello del mese (stesso conto di sempre: solo chi ha risposto) si chiama «Parlati»
  return rtSett() === 'no' ? mete : mete.map(m => (m.k === 'contatti' ? { ...m, nome: 'Parlati', uno: 'parlato' } : m));
}
const rtPianiOggi = () => (rtGiornate() && O5.incontri || []).filter(x => x.tipo === 'Piano Marketing' && !x.chiuso).length;
const rtMese = iso => MB21Dashboard.nomeMese(iso).toLowerCase();
const rtQuanti = m => `su ${rtNumero(m.t)} ${m.k === 'piani' ? (m.t === 1 ? 'Piano' : 'Piani') : m.t === 1 ? m.uno : m.nome.toLowerCase()}`;
// «al 7», «all'8», «all'11», «all'80»: davanti a una vocale
const rtAl = n => (n === 1 || n === 8 || n === 11 || (n >= 80 && n < 90) ? `all'${n}` : `al ${n}`);
const rtAlGiorno = g => (g === 1 ? 'Al 1°' : rtAl(g).replace('a', 'A'));
const rtPrima = m => (!m.prima ? '' : m.prima.mese ? `Tutto ${rtMese(m.prima.mese)}: ${rtNumero(m.prima.v)}` : `${rtAlGiorno(Number(m.prima.giorno.slice(8)))} ${rtMese(m.prima.giorno)}: ${rtNumero(m.prima.v)}`);

// ── I disegni ──
// L'anello: a spicchi quando l'obiettivo è piccolo (fino a 8: ogni spicchio è uno), pieno negli altri; la tacca bianca è il previsto a oggi
function rtAnello(c, r, largo, m, grande) {
  const giro = 2 * Math.PI * r, f = m.t && m.v ? Math.min(1, m.v / m.t) : 0;
  let s = '';
  if (grande && m.t && m.t > 1 && m.t <= 8) {
    const g = 7 / r * 180 / Math.PI / 2 + .8, q = x => { x = (x - 90) * Math.PI / 180; return `${(c + Math.cos(x) * r).toFixed(1)} ${(c + Math.sin(x) * r).toFixed(1)}`; };
    for (let i = 0; i < m.t; i++) {
      const a = i * 360 / m.t + g, b = (i + 1) * 360 / m.t - g;
      s += `<path class="${i < m.v ? 'rt-pieno' : 'rt-vuoto'}" d="M${q(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${q(b)}" fill="none" stroke-width="${largo}"/>`;
    }
  } else {
    s = `<circle class="rt-vuoto" cx="${c}" cy="${c}" r="${r}" fill="none" stroke-width="${largo}"/>${f ? `<circle class="rt-pieno" cx="${c}" cy="${c}" r="${r}" fill="none" stroke-width="${largo}" stroke-dasharray="${(giro * f).toFixed(1)} ${giro.toFixed(1)}" transform="rotate(-90 ${c} ${c})"/>` : ''}`;
  }
  if (m.t && m.p) s += `<path class="rt-tacca" d="M${c} ${c - r - largo / 2 - (grande ? 5 : 2)}V${c - r + largo / 2 + (grande ? 5 : 2)}" stroke-width="${grande ? 3.5 : 2.5}" stroke-linecap="round" transform="rotate(${(m.p / m.t * 360).toFixed(1)} ${c} ${c})"/>`;
  return s;
}
// Il cielo: la strada a puntini, la cometa a `f` (0-1) e la stella col numero dell'obiettivo; il cerchietto bianco è il previsto a oggi. Il cielo è sempre
// notte, anche nella versione chiara. Senza obiettivo o senza dato: solo le stelle e la stella d'arrivo, spenta.
function rtScena(m, f, frase, W, H) {
  const largo = W > 600, P = largo ? [[-10, H - 26], [W * .55, H - 4], [W * .80, H * .62], [W - 70, 66]] : [[-14, H - 30], [W * .62, H - 18], [W * .88, H * .66], [W - 42, 52]];
  const pt = t => [0, 1].map(k => (1 - t) ** 3 * P[0][k] + 3 * (1 - t) ** 2 * t * P[1][k] + 3 * (1 - t) * t * t * P[2][k] + t ** 3 * P[3][k]);
  const N = 240, A = Array.from({ length: N + 1 }, (_, i) => pt(i / N)), l = [0], z = x => x.toFixed(1);
  for (let i = 1; i <= N; i++) l.push(l[i - 1] + Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]));
  const a = q => { const d = l[N] * ((largo ? .09 : .13) + q * (largo ? .91 : .87)), i = l.findIndex(x => x >= d); return i < 0 ? N : i; };
  let seme = 7, u = '';
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < (largo ? 100 : 50); i++) {
    const x = caso() * W, y = caso() * H, r = .5 + caso() * 1.1, o = .18 + caso() * .5;
    if (!(x < (largo ? 330 : 190) && y < (largo ? 320 : 230))) u += `<circle cx="${z(x)}" cy="${z(y)}" r="${r.toFixed(2)}" fill="#fff" opacity="${o.toFixed(2)}"/>`;
  }
  const conta = m && m.v != null && m.t != null, S = A[N], R = largo ? 34 : 25;
  const T = (x, y, t, dove, tenue) => `<text x="${z(x)}" y="${z(y)}" fill="${tenue ? '#C6CFF3' : '#fff'}" text-anchor="${dove}" font-size="${largo ? 16 : 14}" font-weight="${tenue ? 500 : 600}">${esc(t)}</text>`;
  const h = conta ? Math.max(1, Math.min(N - 1, a(f))) : 0;
  u += `<polyline points="${A.slice(h).filter((_, i) => i % 3 === 0).map(p => p.map(z).join()).join(' ')}" fill="none" stroke="#6F80CC" stroke-width="2.5" stroke-dasharray="1 9" stroke-linecap="round"/>`;
  if (conta) {
    const w = largo ? 17 : 13, su = [], giu = [], c = A[h];
    for (let i = 0; i <= h; i++) {
      const b = A[Math.max(0, i - 1)], d = A[i + 1], n = Math.hypot(d[0] - b[0], d[1] - b[1]), e = w * (i / h) ** 1.5, x = -(d[1] - b[1]) / n * e, y = (d[0] - b[0]) / n * e;
      su.push([A[i][0] + x, A[i][1] + y]); giu.unshift([A[i][0] - x, A[i][1] - y]);
    }
    u += `<defs><linearGradient id="rt-scia" gradientUnits="userSpaceOnUse" x1="${z(A[0][0])}" y1="${z(A[0][1])}" x2="${z(c[0])}" y2="${z(c[1])}"><stop stop-color="#FFC94A" stop-opacity="0"/><stop offset="1" stop-color="#FFC94A"/></linearGradient>
      <radialGradient id="rt-alone"><stop stop-color="#FFC94A" stop-opacity=".5"/><stop offset="1" stop-color="#FFC94A" stop-opacity="0"/></radialGradient></defs>
      <circle cx="${z(c[0])}" cy="${z(c[1])}" r="${w * 3.6}" fill="url(#rt-alone)"/><polygon points="${su.concat(giu).map(p => p.map(z).join()).join(' ')}" fill="url(#rt-scia)"/>`;
    if (m.t <= 8) for (let k = 1; k < m.t; k++) if (k !== m.p && k > m.v) { const p = A[a(k / m.t)]; u += `<circle cx="${z(p[0])}" cy="${z(p[1])}" r="5" fill="#16204B" stroke="#8391D4" stroke-width="2"/>`; }
    const t = A[a(m.p / m.t)];
    u += `<circle cx="${z(t[0])}" cy="${z(t[1])}" r="${m.v >= m.p ? 5 : 10}" fill="#16204B" stroke="#fff" stroke-width="2.5"/>`;
    u += T(W - 16, H - (largo ? 40 : 33), `Previsto a oggi: ${rtNumero(m.p)}`, 'end') + T(W - 16, H - (largo ? 18 : 14), frase, 'end', true);   // in basso a destra: lì la strada non passa mai
    u += `<circle cx="${z(c[0])}" cy="${z(c[1])}" r="${w + 1}" fill="#FFC94A"/>`;
  }
  let q = '';
  for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? R * .3 : R; q += `${z(S[0] + Math.cos(g) * r)},${z(S[1] + Math.sin(g) * r)} `; }
  return u + `<polygon points="${q}" fill="${m && m.t != null ? '#fff' : '#5B6BB3'}"/>${m && m.t != null ? `<text class="rt-num" x="${z(S[0] - R - 6)}" y="${z(S[1] + 7)}" text-anchor="end" font-size="20" fill="#fff">${rtNumero(m.t)}</text>` : ''}`;
}

// ── I pezzi della pagina ──
function rtTestata() {
  const sera = !ST.offline && oraRoma() >= ORA_CHECK, ora = sera ? ` · ${new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' }).format(new Date())}` : '';
  return `<div class="o5-righe">${testataV5({ chiaro: true, sinistra: `<span class="o5-data">${esc(dataEstesa(ST.oggi).toUpperCase() + ora)}</span>`, titolo: 'Oggi', comandi: chipPartnerSelect() + cerchiettoProfilo() })}</div>`;
}
// il numero dentro l'anello e la riga del mese scorso
function rtCentro(m) {
  if (!m) return '<div class="rt-anello"></div><p>I numeri del mese ora non si leggono. Tornano da soli con la rete.</p>';
  const testo = m.v == null ? '–' : rtNumero(m.v);
  const sotto = m.t == null ? `${m.nome} nel mese` : rtQuanti(m);
  const riga = m.v == null ? 'I Punti arrivano con il file Amway del mese' : rtPrima(m);
  return `<div class="rt-anello"><svg viewBox="0 0 160 160" aria-hidden="true">${rtAnello(80, 66, 15, m, true)}</svg><div><b class="${testo.length > 5 ? 'xl' : testo.length > 3 ? 'l' : ''}">${testo}</b><span>${esc(sotto)}</span></div></div>
    ${riga ? `<p>${esc(riga)}</p>` : ''}${m.t == null ? '<button class="rt-scegli" data-rt="obiettivi">Scegli l\'obiettivo ›</button>' : ''}`;
}
function rtBottoni(mete) {
  return `<div class="rt-mete" role="group" aria-label="Obiettivi del mese">${mete.map(m => {
    const n = m.v == null ? '–' : rtNumero(m.v);
    return `<button data-rt-meta="${m.k}" aria-pressed="${m.k === RT.meta}" aria-label="${esc(`${m.nome}: ${m.v == null ? 'non ancora arrivati' : m.t == null ? `${n}, obiettivo da scegliere` : `${n} su ${rtNumero(m.t)}`}`)}"><svg viewBox="0 0 46 46" aria-hidden="true">${rtAnello(23, 18, 6.5, m, false)}<text class="rt-num" x="23" y="27.5" text-anchor="middle" font-size="${n.length > 5 ? 8 : n.length > 3 ? 9 : 13}">${n}</text></svg>${esc(m.nome)}</button>`;
  }).join('')}</div>`;
}

// La proposta: { chiave, titolo, perche, si: { testo, go | tel }, salta } — o una frase con il primo passo quando non c'è niente da proporre
function rtPerche(r, m, elenco) {
  const d = r.dato || {}, A = MB21Agenda;
  if (r.motivo === 'conf') {
    if (d.nonPuo) return 'Nel giorno fissato non può: conviene trovare insieme un altro momento.';
    const q = A.partiRoma(d.quando || d.inizio), g = q.giorno === ST.oggi ? 'oggi' : q.giorno === A.spostaGiorno(ST.oggi, 1) ? 'domani' : `il ${Number(q.giorno.slice(8))}/${Number(q.giorno.slice(5, 7))}`;
    return `L'appuntamento è ${g} alle ${q.ora} e manca ancora la conferma.`;
  }
  if (r.motivo === 'rio') return `${d.prodotto ? `Riordino di ${d.prodotto}` : 'Il riordino'}: è il momento di sentirsi, prima che finisca.`;
  if (r.motivo === 'ds') return `Il passo dopo l'incontro aspetta da ${d.scadutoDa === 1 ? '1 giorno' : `${d.scadutoDa} giorni`}.${m && m.k === 'iscritti' ? ' È qui che spesso si decide.' : ''}`;
  if (d.richiamo) return `Vi eravate detti oggi alle ${d.richiamo}.`;
  const prima = r.motivo === 'coda' ? MB21Lista.fraseCard(d, ST.oggi).testo.split(' · ')[0] + '.' : 'È tra le telefonate che hai scelto.';
  const manca = elenco.totale - elenco.fatti;
  if (!m || m.t == null || m.v == null) return `${prima} ${manca === 1 ? 'È l\'ultimo contatto di oggi.' : `È il primo dei ${manca} contatti di oggi.`}`;
  if (m.v >= m.t) return `${prima} L'obiettivo del mese è già raggiunto: questo è in più.`;
  const k = MB21Dashboard.sintesiRiquadro({ manca: m.t - m.v, alGiorno: (m.t - m.v) / DS.dati.giorni, numero: '', obiettivoTxt: '', mancaTxt: '' }).grande;
  return `${prima} ${m.k === 'contatti' ? `Con ${k} arrivi a ${rtNumero(m.t)}.` : m.k === 'piani' ? 'Da qui può nascere il prossimo Piano.' : m.k === 'iscritti' ? 'È il primo passo verso un nuovo iscritto.' : 'Un buon dialogo può portare un ordine.'}`;
}
function rtProposta(m) {
  const st = ST.stato || {}, via = saltateAdesso();
  if (!ST.offline && DS.dati && DS.dati.obiettiviMancanti && !via.includes('obiettivi'))
    return { chiave: 'obiettivi', titolo: 'Scegliere gli obiettivi del mese', perche: 'Con un obiettivo la cometa sa dove andare e ogni giorno vedi se sei in linea.', si: { testo: 'Scegli', go: 'obiettivi' } };
  if (!ST.risultato) return { titolo: 'Leggo i contatti di oggi…', perche: '' };
  const e = rtSett() === 'si' ? stElenco(elencoDiOggi(), via) : elencoDiOggi(), seg = rtSett() === 'si' ? stProposta(e, via) : null;
  if (seg) return seg;
  const r = MB21Dashboard.rigaDaProporre(e, m ? m.k : 'contatti', via);
  if (r) {
    const d = r.dato || {}, tel = numeroDaChiamare(d.telefono || (d.contatti && d.contatti.telefono)), modo = r.motivo === 'scelta' && d.modalita && d.modalita !== 'Telefonata';
    const verbo = d.richiamo ? 'Richiamare' : r.motivo === 'conf' ? (d.nonPuo ? 'Spostare l\'incontro con' : 'Confermare con') : r.motivo === 'ds' ? 'Dare seguito a' : 'Sentire';
    return { chiave: MB21Dashboard.chiaveRiga(r), prepara: !ST.offline && r.contatto_id ? r.contatto_id : null, titolo: `${verbo} ${r.nome}`, perche: rtPerche(r, m, e), si: tel && !modo ? { testo: 'Chiama', tel } : { testo: 'Apri la scheda', go: 'persona' } };
  }
  const rimaste = e.totale - e.fatti;
  if (rimaste > 0) return { titolo: 'Per ora niente in primo piano', perche: `${rimaste === 1 ? 'Resta 1 contatto' : `Restano ${rimaste} contatti`} nell'elenco di oggi, quando vuoi.`, si: { testo: 'Vedi i contatti di oggi', go: 'oggi' } };
  if (st.contatti_al_giorno === 0) return { titolo: 'Sei in pausa', perche: 'I contatti del giorno sono fermi. Si riparte quando vuoi.', si: { testo: 'Riparti', go: 'contatti' } };
  if (e.fatti) return { titolo: 'Contatti di oggi: fatti tutti', perche: `Fatti ${e.fatti} su ${e.totale}. Il passo dopo è un appuntamento in agenda.`, si: ST.offline ? null : { testo: 'Fissa un appuntamento', go: 'appuntamento' } };
  return { titolo: 'Oggi nessuno da sentire', perche: 'Il primo passo è un nome nuovo nella Lista: da domani lo trovi qui.', si: ST.offline ? null : { testo: 'Aggiungi un nome', go: 'nome' } };
}
// Ignazio 26/12/2026 («accorciare alcuni passaggi, tipo aprire la scheda»): il prompt giusto per la persona in primo piano si apre da qui.
// Se il prompt è già stato copiato, lo stesso tasto riporta alla risposta da incollare (anche se il telefono ha richiuso l'app)
// Con la risposta di oggi già nella scheda si legge da qui (pagina-claude.js)
const rtRisposta = id => (typeof clRispostaDi === 'function' ? clRispostaDi(id) : null);
const rtPreparaTesto = id => (rtRisposta(id) ? 'Leggi la risposta' : copiatoDi({ id }) ? 'Risposta di Claude' : 'Prepara');
const rtPreparaHtml = id => (typeof clRichiestaDi === 'function' && clRichiestaDi(id) ? '' : `<button class="rt-prepara" data-rt-prepara="${esc(id)}">${ic('lampo')}<span>${rtPreparaTesto(id)}</span></button>`);   // già mandata a Claude: sotto c'è «Importa da Claude»
function rtAzione(m) {
  const p = rtProposta(m);
  const si = !p.si ? '' : p.si.tel && guardoUno() ? `<button class="rt-si" data-rt="persona" data-chi="${esc(p.chiave)}">${ic('telefonate')}${esc(p.si.testo)}</button>`   // guardando un altro il telefono non parte: si apre la persona
    : p.si.tel ? `<a class="rt-si" href="tel:${esc(p.si.tel)}" data-rt-chiama="${esc(p.chiave)}">${ic('telefonate')}${esc(p.si.testo)}</a>`
    : `<button class="rt-si" data-rt="${p.si.go}"${p.si.go === 'persona' ? ` data-chi="${esc(p.chiave)}"` : ''}>${esc(p.si.testo)}</button>`;
  const persona = p.chiave && p.chiave.includes('|');
  return `<small>${persona ? 'Chi sentire adesso' : 'Il prossimo passo'}</small><h2>${persona ? `<button data-rt="persona" data-chi="${esc(p.chiave)}">${esc(p.titolo)} <em>›</em></button>` : esc(p.titolo)}</h2>${p.perche ? `<p>${esc(p.perche)}</p>` : ''}${p.prepara && typeof clUltimaHtml === 'function' ? clUltimaHtml(p.prepara) : ''}
    ${si || p.chiave ? `<div class="rt-tasti">${si}${p.prepara ? rtPreparaHtml(p.prepara) : ''}${p.chiave ? `<button data-rt-salta="${esc(p.chiave)}" title="Torna fra 2 ore">Più tardi</button><button data-rt-salta="${esc(p.chiave)}" data-oggi="1" title="Per oggi non torna; resta nei Contatti del giorno">Ignora</button>` : ''}</div>` : ''}${typeof clTastoHtml === 'function' ? clTastoHtml() : ''}`;
}
const rtRapide = () => (ST.offline ? '' : `<div class="rt-rapide">${[['oggi', 'fatto', 'Segna un esito'], ['nome', 'persona', 'Nuovo nome'], ['appuntamento', 'agenda', 'Appuntamento']]
  .map(([go, icona, nome]) => `<button data-rt="${go}">${ic(icona)}${nome}</button>`).join('')}</div>`);

// Sotto «Incontri»: il prossimo di oggi, mio o ricevuto (O5.ricevutiOggi, contato nel totale); se non ce ne sono, perché il conto non è pieno
function rtProssimo(ap) {
  const A = MB21Agenda, ora = Date.now(), adesso = A.partiRoma(new Date(ora).toISOString()).ora, ricevuti = O5.ricevutiOggi || [], aperti = (O5.incontri || []).filter(x => !x.chiuso);
  const poi = [...aperti.filter(x => x.ora && x.ora >= adesso), ...ricevuti.filter(r => Date.parse(r.inizio) > ora).map(r => ({ ora: A.partiRoma(r.inizio).ora, tipo: r.tipo === 'LOS' ? 'LdS' : r.tipo }))].sort((a, b) => (a.ora < b.ora ? -1 : 1))[0];
  if (poi) return `${poi.ora}${poi.tipo ? ` ${poi.tipo === 'Piano Marketing' ? 'Piano' : A.tipoCorto(poi.tipo)}` : ''}`;
  if (ap.fatti >= ap.totale) return 'finiti per oggi';
  if (aperti.some(x => !x.ora)) return 'senza orario';
  return aperti.length ? 'da chiudere' : ricevuti.length ? 'in corso' : 'esito da dare';
}
function rtGiornata() {
  const qui = rtGiornate(), st = ST.stato || {}, c = ST.risultato ? elencoDiOggi() : null, ap = qui ? appuntamentiDiOggi() : null, t = qui ? O5.training : null;
  const ieri = qui && O5.settimana ? O5.settimana[5].n : null;
  const voci = [
    { k: 'contatti', nome: 'Contatti', su: c && c.totale ? [c.fatti, c.totale] : null, vuoto: !c ? 'Leggo…' : st.contatti_al_giorno === 0 ? 'In pausa' : 'Nessuno', sotto: ieri == null ? '' : `ieri ${ieri}` },
    { k: 'agenda', nome: 'Incontri', su: ap && ap.totale ? [ap.fatti, ap.totale] : null, vuoto: !ap ? (ST.offline ? 'Senza rete' : 'Leggo…') : 'Nessuno', sotto: ap && ap.totale ? rtProssimo(ap) : '' },
  ];
  if (typeof TRAINING_VISIBILE === 'undefined' || TRAINING_VISIBILE) {
    const fatte = t && t.fatteOggi != null ? t.fatteOggi : null, tot = fatte == null ? 0 : fatte + t.daRipassare;
    voci.push({ k: 'training', nome: 'Ripasso', su: tot ? [fatte, tot] : null, vuoto: t ? 'Niente' : ST.offline ? 'Senza rete' : 'Leggo…', sotto: t && t.fila ? (t.fila === 1 ? '1 giorno di fila' : `${t.fila} giorni di fila`) : '' });
  }
  return `<section class="rt-giornata"><h3>La tua giornata</h3><div>${voci.map(v => `<button data-o5="${v.k}"><small>${v.nome}</small>${v.su ? `<b>${rtNumero(v.su[0])} <i>su ${rtNumero(v.su[1])}</i></b>` : `<b class="vuoto5">${v.vuoto}</b>`}<small>${esc(v.sotto)}</small></button>`).join('')}</div></section>`;
}
function rtSettimana() {
  if (rtSett() !== 'no') return stSettimanaHtml() + stSeguireHtml();
  const g = rtGiornate() ? O5.settimana : null, A = MB21Agenda;
  if (!g) return `<section class="rt-settimana"><h3>Ultimi 7 giorni</h3><button class="rt-pan" data-o5="agenda">${ST.offline ? 'Tornano con la rete' : 'Leggo la settimana…'}</button></section>`;
  const tot = g.reduce((s, x) => s + x.n, 0), max = Math.max(1, ...g.map(x => x.n)), prima = rtMio() ? MB21Dashboard.settimanaPrima(CK.giorni, A.spostaGiorno(ST.oggi, -13), A.spostaGiorno(ST.oggi, -7)) : null;
  const confronto = prima == null ? '' : tot === prima ? 'come prima' : `${rtNumero(Math.abs(tot - prima))} ${tot > prima ? 'più' : 'meno'} di prima`;
  return `<section class="rt-settimana"><h3>Ultimi 7 giorni</h3><button class="rt-pan" data-o5="agenda" aria-label="Ultimi 7 giorni: ${tot} contatti${confronto ? `, ${confronto}` : ''}"><span class="rt-testa"><b>${tot === 1 ? '1 contatto' : `${rtNumero(tot)} contatti`}</b><small>${confronto}</small></span>
    <span class="rt-colonne">${g.map(x => `<span><b>${x.n}</b><i style="height:${x.n ? Math.max(8, Math.round(x.n / max * 72)) : 3}px"></i>${INIZIALI_GIORNO[new Date(x.giorno + 'T12:00:00Z').getUTCDay()]} ${Number(x.giorno.slice(8))}</span>`).join('')}</span></button></section>`;
}
// «Per approfondire»: ogni riga dice già il punto; il grafico di prima si apre sotto, con un tocco (e da lì si va alla sua pagina, come prima)
function rtApprofondire() {
  const p = percorsoDash(), leggo = ST.offline ? 'Torna con la rete' : 'Leggo…';
  const r = rtMio() ? ritmoSettimana(CK.giorni, ST.oggi) : null, s = p ? segniDelMese(p.lv) : null, sv = s ? s.colonne.slice(0, 3).filter(c => c.q != null) : [], t = traguardiOggi(p);
  const vicino = t && t.filter(x => !x.fatto && x.pc != null).sort((a, b) => b.pc - a.pc)[0], lin = p ? lineeDelMese(CK.amway, visto().partner_id, p.lv ? p.lv.mese : null) : null;
  const righe = [
    ['ritmo', 'aggiorna', 'Il tuo ritmo', r ? fraseRitmo(r) : leggo, o5Ritmo],
    ['segni', 'segnivitali', 'Segni Vitali', s ? `Verso ${CON_ARTICOLO(s.verso)}${sv.length ? ': ' + sv.map(c => `${c.nome} ${c.q} su ${c.t}`).join(', ') : ''}` : p ? 'Arrivano con il file Amway del mese' : leggo, o5Segni],
    ['traguardi', 'traguardo', 'I tuoi traguardi', !t ? leggo : vicino ? !vicino.pc ? `Il primo: ${vicino.nome}` : `Il più vicino: ${vicino.nome}, ${rtAl(vicino.pc)}%` : 'Un tocco per vederli', () => o5TraguardiHtml(t)],
    ['linee', 'mappa', 'Le tue linee', lin ? (lin.linee.length ? `${lin.alTre} su ${lin.linee.length} al 3%` : 'Ancora nessuna prima linea') : p ? 'Arrivano con il file Amway del mese' : leggo, o5Linee],
  ];
  const riga = ([k, icona, nome, sotto, grafico]) => { const su = RT.aperti.has(k);
    return `<button class="rt-riga" data-rt-apri="${k}" aria-expanded="${su}">${ic(icona)}<span><b>${nome}</b><small>${esc(sotto)}</small></span><em>${su ? '⌄' : '›'}</em></button>${su ? `<div class="rt-grafico">${grafico()}</div>` : ''}`; };
  return `<section class="rt-piu"><h3>Per approfondire</h3><div class="rt-pan"><div class="o5-pianifica-posto"></div>${righe.map(riga).join('')}${typeof tcVoceHtml === 'function' ? tcVoceHtml() : ''}
    <button class="rt-riga" data-rt="aspetto">${ic('visione')}<span><b>Aspetto</b><small>${ASPETTI[aspettoScelto()]}</small></span><em>▾</em></button></div></section>`;
}

// ── La pagina ──
// Mentre si leggono i dati: la testata e il cielo ci sono subito, i numeri arrivano dopo
function rottaAttesa(oggi) {
  return `<div class="rt ${aspettoAdesso()}"><div class="o5-righe"><div class="v5-su"><span class="o5-data">${esc(dataEstesa(oggi).toUpperCase())}</span></div><div class="v5-titolo"><div><h1>Oggi</h1></div></div></div>
    <div class="rt-cielo rt-attesa" role="status">Leggo la tua giornata…</div></div>`;
}
function disegnaRotta() {
  const mete = rtMete(), m = mete && (mete.find(x => x.k === RT.meta) || mete[0]), d = DS.dati;
  const daScrivere = !ST.offline && oraRoma() >= ORA_CHECK && !(d && d.ultimoCheck === ST.oggi);   // nota 240: a giorno scritto sparisce
  RT.mete = mete || [];
  app.innerHTML = `<div class="rt ${aspettoAdesso()}">${rtTestata()}${rtSett() === 'no' ? '' : stTraguardoHtml()}
    ${d ? dashboardTesta(true, true) : ''}${ST.offline ? `<div class="avviso">Sei offline: è la coda salvata. Solo lettura.${percheHtml('offline')}</div>` : ''}${rigaTelefonoHtml()}${daScrivere ? o5Sera() : ''}
    <div class="rt-su"><div><div class="rt-cielo${m ? '' : ' corto'}"><svg class="rt-scena" aria-hidden="true"></svg><div class="rt-centro">${rtCentro(m)}</div></div>${mete ? rtBottoni(mete) : ''}</div>
      <div class="rt-fare"><div class="rt-azione" aria-live="polite">${rtAzione(m)}</div>${typeof tcRigaHtml === 'function' ? tcRigaHtml() : ''}${typeof auRigaHtml === 'function' ? auRigaHtml() : ''}${nuovoInAvvio() ? o5Traguardo() : ''}${rtRapide()}</div></div>
    <div class="rt-giu">${rtGiornata()}${rtSettimana()}${rtApprofondire()}</div></div>` + versione();
  coloreBarra();
  collegaRotta();
  rtMuovi();
  if (typeof clLeggi === 'function') clLeggi();
  o5Pianifica();
}
const rtPieno = m => (m && m.t && m.v ? Math.max(0, Math.min(1, m.v / m.t)) : 0);
function rtDipingi(f) {
  const s = app.querySelector('.rt-scena');
  if (!s) return;
  const W = s.clientWidth || 390, H = s.clientHeight || 376, m = RT.mete.find(x => x.k === RT.meta) || RT.mete[0] || null;
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = rtScena(m, f, m ? MB21Dashboard.fraseMeta(m, rtPianiOggi()) : '', W, H);
  rtRiempi(m, f);
}
// L'anello si riempie insieme alla cometa: gli spicchi si accendono uno a uno, il cerchio pieno si allunga
function rtRiempi(m, f) {
  const segni = m && m.t ? app.querySelectorAll('.rt-centro .rt-anello :is(path.rt-pieno, path.rt-vuoto, circle.rt-pieno)') : [];
  segni.forEach((x, i) => {
    if (x.tagName === 'circle') { const giro = 2 * Math.PI * x.getAttribute('r'); return x.setAttribute('stroke-dasharray', `${(giro * f).toFixed(1)} ${giro.toFixed(1)}`); }
    x.setAttribute('class', i < Math.round(f * m.t) ? 'rt-pieno' : 'rt-vuoto');
  });
}
// La cometa va dal punto dov'è a quello nuovo in poco più di mezzo secondo; con «Riduci movimento» ci sta subito
function rtMuovi() {
  const da = RT.pieno, a = rtPieno(RT.mete.find(x => x.k === RT.meta) || RT.mete[0]), giro = ++RT.giro;
  const fermo = typeof requestAnimationFrame !== 'function' || da === a || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (fermo) { RT.pieno = a; return rtDipingi(a); }
  let inizio = null;
  const passo = t => {
    if (giro !== RT.giro) return;
    if (inizio == null) inizio = t;
    const x = Math.min(1, (t - inizio) / 650);
    RT.pieno = da + (a - da) * (1 - (1 - x) ** 3);
    rtDipingi(RT.pieno);
    if (x < 1) requestAnimationFrame(passo);
  };
  rtDipingi(da);
  requestAnimationFrame(passo);
}
// Toccato un obiettivo: cambiano solo anello, cometa e proposta, il resto della pagina sta fermo
function rtScegliMeta(k) {
  RT.meta = k;
  const m = RT.mete.find(x => x.k === k);
  app.querySelector('.rt-centro').innerHTML = rtCentro(m);
  app.querySelector('.rt-azione').innerHTML = rtAzione(m);
  if (rtSett() === 'si') stRifaiSeguire();
  app.querySelectorAll('[data-rt-meta]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rtMeta === k)));
  collegaRotta();
  rtMuovi();
}
function collegaRotta() {
  const su = (sel, fn) => app.querySelectorAll(sel).forEach(b => { b.onclick = () => fn(b); });
  su('#o5-feedback', () => foglioSegnala());
  su('[data-o5]', b => o5Vai(b.dataset.o5));
  su('[data-rt]', b => rtVai(b.dataset.rt, b.dataset.chi));
  su('[data-rt-meta]', b => rtScegliMeta(b.dataset.rtMeta));
  su('[data-rt-salta]', b => saltaProposta(b.dataset.rtSalta, !!b.dataset.oggi));
  su('[data-rt-apri]', b => { const k = b.dataset.rtApri; if (RT.aperti.has(k)) RT.aperti.delete(k); else RT.aperti.add(k); disegnaOggi(); });
  // «Chiama» fa partire la telefonata (è un link tel:) e intanto apre la scheda: tornando, l'esito è già lì da segnare
  su('[data-rt-prepara]', b => { if (rtRisposta(b.dataset.rtPrepara)) clLeggiDi(b.dataset.rtPrepara); else preparaDi(b.dataset.rtPrepara); });
  su('[data-rt-claude]', b => { if (b.dataset.rtClaude === 'esporta') foglioEsporta(); else foglioImporta(); });
  if (typeof stCollega === 'function') stCollega(su);
  if (typeof tcCollega === 'function') tcCollega(su);
  if (typeof auCollega === 'function') auCollega(su);
  su('[data-rt-chiama]', b => { const chi = b.dataset.rtChiama; setTimeout(() => rtVai('persona', chi), 400); });
}
async function rtVai(go, chi) {
  if (go === 'persona' && chi.startsWith('seg|')) return apriContattoDa(chi.slice(4), 'oggi');   // una persona di «Da seguire»
  if (go === 'persona') ST.aperta = chi.split('|')[1];
  if (go === 'persona') return vaiLV('persona', { persona: chi });
  if (go === 'oggi') return vaiLV('oggi');
  if (go === 'obiettivi') return apriObiettivi();
  if (go === 'aspetto') return scegliAspetto();
  if (go === 'nome') {   // la Lista Nomi e subito il suo «+» (nuovo contatto o rubrica)
    ST.tab = 'lista'; LS.ritorno = null; LS.chiudiScheda = true;
    await mostraTab();
    return ST.tab === 'lista' ? scegliAggiungi() : undefined;
  }
  if (go === 'appuntamento') {   // il foglio dell'Agenda, restando qui
    const creato = await nuovoAppuntamento({ resta: true });
    if (creato && ST.tab === 'oggi') caricaOggi();
    return;
  }
  return o5Vai(go);
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => rtDipingi(RT.pieno));
