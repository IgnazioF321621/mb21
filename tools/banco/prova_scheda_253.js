// Prova delle note Pagine 253 e 254 (Ignazio 10/12/2026): «Quello che so di lui/lei» nella sezione Dati della scheda di ogni nome, dalla 254 un flusso solo
// con tutte le voci in vista (niente più «Cosa so»), e il testo che va in {{note_persona}} dei prompt.
// Codice vero (pagina-lista.js, lista.js, index.html) a pezzi, finto DOM (tools/design/mini_dom.js), dati finti. Uso: node tools/banco/prova_scheda_253.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const { Nodo } = require('../design/mini_dom.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const PL = leggi('pagina-lista.js'), IDX = leggi('index.html'), MIGR = leggi('supabase/migrations/20261210152918_contatti_quello_che_so.sql');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const uguale = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
const BLOCCO = 'let SCRIVO_SO = Promise.resolve();' + pezzo(PL, 'function scriviQuelloCheSo') + pezzo(PL, 'async function salvaQuelloCheSo');
let ok = 0;
const coda = [];
const prova = (nome, fn) => coda.push([nome, fn]);

// la sezione Dati vera in un finto mondo, con un database che registra le scritture
function datiVeri(c, quello, piu = {}) {
  const app = new Nodo(), scritte = [], avvisi = [];
  app.innerHTML = '<div id="sezione"></div>';
  const adesso = () => Object.assign({}, c, { quello_che_so: quello }, ...scritte.filter(x => x.op === 'update').map(x => x.v));
  const from = t => { const x = { t, op: null, v: null }; const q = new Proxy({}, { get: (_, p) => (p === 'then' ? (ok2 => Promise.resolve(ok2({ data: x.op === 'select' ? adesso() : null, error: null })))
    : (...a) => { if (['update', 'insert', 'delete'].includes(p)) { x.op = p; x.v = a[0]; scritte.push(x); } if (p === 'select' && !x.op) x.op = 'select'; return q; }) }); return q; };
  const LSf = { righe: [{ ...c }], datiExtra: { id: c.id, compleanno: null, sesso: 'F', lavoro: null, codice_amway: null, quello_che_so: quello, ...piu }, account: { id: c.id, dal: null }, sezione: 'dati', promptDati: { id: c.id, dati: {} } };
  LSf.contatto = LSf.righe[0];
  const ctx = { esc, ic: n => `[${n}]`, MB21Lista: L, MB21Rubrica: require('../../rubrica.js'), MB21Coda: { oggiRoma: () => '2026-12-10' }, MB21Agenda: require('../../agenda.js'), LS: LSf,
    soloGuardo: () => false, classeCat: k => 'cat-' + k, dbq: (n, p) => Promise.resolve(p), leggiComuni: async () => [], comuniPronti: null, testoDoppioni: () => '',
    supa: { from, rpc: () => Promise.resolve({ error: null }) },
    aggiornaRiga: async () => {}, chiediConferma: async () => true, mostraToast: (t, annulla) => avvisi.push({ t, annulla }),
    disegnaScheda() {}, mostraAccountCliente() {}, accountDi: async () => null, elimina() {}, ripristina() {}, domandaInvito() {}, azionePiu() {}, copiaCodice() {}, allungaNota() {},
    setTimeout: f => f(), document: { getElementById: id => app.getElementById(id), querySelector: x => app.querySelector(x), activeElement: null } };
  vm.createContext(ctx);
  vm.runInContext(BLOCCO + ['function disegnaDati', 'function collegaDati', 'async function salvaDato', 'async function dopoDato', 'async function salvaContatto', 'function tendinaCategoriaHtml']
    .map(x => pezzo(PL, x)).join('\n') + pezzo(IDX, 'function tendina5Html') + ';this.d = disegnaDati;', ctx);
  ctx.d(LSf.contatto, LSf.datiExtra);
  const scritto = () => scritte.filter(x => x.op === 'update').map(x => x.v.quello_che_so);
  return { app, ctx, LS: LSf, scritto, avvisi, $: x => app.querySelector(x) };
}
async function scelgo(D, k, nome) {
  D.app.clic(`[data-dt-apri="${k}"]`);
  const inp = D.$(`[data-dt-scrivi="${k}"]`); inp.value = ''; inp.oninput();
  const voci = D.app.querySelectorAll(`[data-dt-sugg="${k}"] [data-dt-voce]`);
  const i = voci.findIndex(v => v.innerHTML.includes(`<span>${nome}</span>`));
  assert.ok(i >= 0, `${k}: «${nome}» tra ${voci.map(v => v.innerHTML).join(' | ')}`);
  await voci[i].onclick();
}
const P = { id: 'c1', user_id: 'io', nome: 'Persona Finta', categoria: 'Prospect', telefono: '+393330000001' };

prova('254: un flusso solo, ogni voce una riga sempre in vista, nell\'ordine deciso con Ignazio; niente «Cosa so»; vuote dicono «aggiungi»', () => {
  const D = datiVeri(P, null), h = D.app.innerHTML;
  // dal 20/12/2026 (Ignazio): Connessione · Sesso · Età · Compleanno · Località · Professione e Tipo di lavoro, poi il blocco Famiglia tra due linee, poi il resto
  const ordine = ['data-dt="note"', 'class="dt-sep"', 'data-dt-apri="relazione"', 'data-dt-apri="sesso"', 'data-dt-apri="fascia_eta"', 'data-dt-apri="comp"', 'data-dt-apri="citta"',
    'data-dt="professione"', 'data-dt-apri="lavoro"', 'data-dt-apri="fam_stato"', 'data-dt="so_famiglia"', 'data-dt="so_interessi"', 'data-dt="so_sogno"', 'data-dt-apri="pers"', 'data-dt="so_orari"',
    'data-dt="so_dubbi"', 'data-dt-apri="delicato"', 'data-dt-apri="parla"', 'id="coppia"'];
  const pos = ordine.map(x => h.indexOf(x));
  assert.ok(pos.every((p, i) => p > 0 && (!i || p > pos[i - 1])), JSON.stringify(pos));
  for (const t of ['Connessione', 'Relazione', 'Interessi / Hobby', 'Sogno / Motivazione', 'Personalità', 'Orari', 'Freno / Dubbio', 'Altro', 'Momento delicato', 'Parlare di lavoro']) assert.match(h, new RegExp(`<small>${t}</small>`));
  assert.doesNotMatch(h, /Cosa so|data-dt-apri="so"|data-dt="so_(lavoro|compleanno|citta)"|data-dt="delicato_nota"|\d+ su \d+/);   // niente contenitore né doppioni, niente contatore
  assert.match(h, /data-dt-apri="relazione" tabindex="0">aggiungi <em>▾<\/em>/);
  assert.equal(h.split('class="dt-sep"').length - 1, 4);   // dal 20/12/2026 anche prima e dopo il blocco Famiglia
});

prova('254: «Contatti fatti» sta con i dati dell\'attività, prima del flusso', () => {
  const D = datiVeri(P, null, { contatti_fatti: 4 }), h = D.app.innerHTML;
  const f = h.indexOf('<small>Contatti fatti</small>');
  assert.ok(f > h.indexOf('data-dt="note"') && f < h.indexOf('class="dt-sep"'), String(f));
});

prova('Le voci delle scelte, una o due parole', () => {
  uguale(L.RELAZIONI.map(x => x[1]), ['Amico', 'Conoscente', 'Contatto lontano', 'Ex incaricato', 'Nuovo contatto', 'Parente', 'Referral']);   // «Contatto lontano» dalla nota 255, «Ex squadra» tolta con la 256; dal 21/12/2026 Amico/Amica, Parente, Ex incaricato, in ordine alfabetico
  uguale(L.PARLARE_LAVORO.map(x => x[1]), ['Sì', 'Se chiede', 'No']);
  uguale(L.PERSONALITA.map(x => x[1]), ['Collerico', 'Flemmatico', 'Melanconico', 'Sanguigno']);   // in ordine alfabetico (21/12/2026)
  uguale(L.COSA_SO.map(x => x[1]), ['Famiglia', 'Lavoro', 'Interessi / Hobby', 'Sogno / Motivazione', 'Compleanno', 'Città', 'Orari', 'Freno / Dubbio', 'Altro']);
  for (const [, nome] of [...L.RELAZIONI, ...L.PARLARE_LAVORO, ...L.PERSONALITA, ...L.COSA_SO]) assert.ok(nome.replace(' / ', ' ').split(' ').length <= 2, nome);
});

prova('Relazione e Parlare di lavoro: un tocco, si salva da solo in `quello_che_so`; il prompt della scheda si rilegge', async () => {
  const D = datiVeri(P, null);
  await scelgo(D, 'relazione', 'Amica');   // la scheda di prova è di una donna: «Amica» (21/12/2026)
  uguale(D.scritto(), [{ relazione: 'amico' }]);
  assert.equal(D.LS.promptDati, null);
  assert.equal(D.avvisi.at(-1).t, 'Salvato');
  await scelgo(D, 'parla', 'Se chiede');
  uguale(D.scritto().at(-1), { relazione: 'amico', lavoro: 'se_chiede' });
  assert.match(D.app.innerHTML, /data-dt-apri="parla" tabindex="0">Se chiede <em>▾<\/em>/);
});

prova('Personalità: al massimo due; la terza prende il posto della seconda; un tocco su una scelta la toglie', async () => {
  const D = datiVeri(P, { personalita: ['sanguigno'] });
  await scelgo(D, 'pers', 'Collerica');
  uguale(D.scritto().at(-1), { personalita: ['sanguigno', 'collerico'] });
  assert.match(D.app.innerHTML, /data-dt-apri="pers" tabindex="0">Sanguigna · Collerica <em>▾<\/em>/);
  await scelgo(D, 'pers', 'Flemmatica');
  uguale(D.scritto().at(-1), { personalita: ['sanguigno', 'flemmatico'] });
  await scelgo(D, 'pers', 'Sanguigna');
  uguale(D.scritto().at(-1), { personalita: ['flemmatico'] });
  await scelgo(D, 'pers', 'Flemmatica');
  assert.equal(D.scritto().at(-1), null);   // tutto vuoto: il campo torna com'era
});

prova('Le voci scritte (Famiglia, Interessi, Sogno, Orari, Dubbi): si scrive sulla riga, si salva da sola; svuotata si toglie; i dati già scritti restano', async () => {
  const D = datiVeri(P, { so: { orari: 'sera' } });
  assert.match(D.app.innerHTML, /data-dt="so_orari" value="sera"/);
  const riga = D.$('[data-dt="so_famiglia"]');
  riga.value = 'sposata, due figli'; riga.onchange();
  await new Promise(r => setImmediate(r));
  uguale(D.scritto().at(-1), { so: { famiglia: 'sposata, due figli', orari: 'sera' } });   // nell'ordine delle voci
  assert.match(D.app.innerHTML, /data-dt="so_famiglia" value="sposata, due figli"/);
  const r2 = D.$('[data-dt="so_famiglia"]'); r2.value = ' '; r2.onchange();
  await new Promise(r => setImmediate(r));
  uguale(D.scritto().at(-1), { so: { orari: 'sera' } });
  assert.ok(D.$('[data-dt="so_famiglia"]'), 'la riga resta in vista, vuota');
});

prova('Momento delicato: con Sì compare la nota breve; con No la nota sparisce', async () => {
  const D = datiVeri(P, null);
  await scelgo(D, 'delicato', 'Sì');
  uguale(D.scritto().at(-1), { delicato: true });
  const n = D.$('[data-dt="delicato_nota"]'); assert.ok(n);
  n.value = 'lutto recente'; n.onchange();
  await new Promise(r => setImmediate(r));
  uguale(D.scritto().at(-1), { delicato: true, delicato_nota: 'lutto recente' });
  await scelgo(D, 'delicato', 'No');
  uguale(D.scritto().at(-1), { delicato: false });
  assert.doesNotMatch(D.app.innerHTML, /data-dt="delicato_nota"/);
});

prova('{{note_persona}}: senza niente della 253 resta identico a prima; con i dati, tutto a righe, momento delicato e domande per le voci vuote', () => {
  const az = [{ tipo_azione: 'Contatto', esito: 'Riconnessione', completata: true, inizio: '2026-12-01T10:00:00Z', note: 'nuovo lavoro' }];
  const prima = L.datiRelazione({ contatto: { note: 'ama la montagna', sesso: 'M' }, azioni: az, oggi: '2026-12-10', adesso: '2026-12-10T12:00:00Z' });
  assert.equal(prima.note_persona, 'ama la montagna — ultima azione: nuovo lavoro');
  const c = { note: 'ama la montagna', sesso: 'M', professione: 'cuoco', lavoro: 'autonomo', citta: 'Paese Finto (PF)', compleanno: '1604-05-03',
    quello_che_so: { relazione: 'conoscente', lavoro: 'no', personalita: ['melanconico'], so: { famiglia: 'due figli', orari: 'sera dopo le 20' }, delicato: true, delicato_nota: 'periodo difficile' } };
  const d = L.datiRelazione({ contatto: c, azioni: az, oggi: '2026-12-10', adesso: '2026-12-10T12:00:00Z' });
  assert.equal(d.note_persona, [
    '', '- Connessione con me: Conoscente', '- Parlare di lavoro: no, mai', '- Personalità (i 4 temperamenti): Melanconico',
    '- Famiglia: due figli', '- Lavoro: cuoco, Autonomo', '- Compleanno: 03/05', '- Città: Paese Finto (PF)', '- Orari: sera dopo le 20',
    '- ama la montagna — ultima azione: nuovo lavoro',
    '- Momento delicato (periodo difficile): niente lavoro e tono delicato, anche se il lavoro è permesso',
    '- Da scoprire, con domande naturali (suggeriscimene alcune): cosa ama fare nel tempo libero, le sue passioni; il suo sogno, o cosa la/lo motiva; cosa la/lo frena o i suoi dubbi, con le sue parole'].join('\n'));
  assert.match(L.testoQuelloCheSo({ sesso: 'F', quello_che_so: { lavoro: 'se_chiede' } }, ''), /Parlare di lavoro: solo se è lei a chiederlo/);
  // Lavoro, Compleanno, Città: un dato solo, quello della scheda; una copia in «so» non conta
  const t = L.testoQuelloCheSo({ professione: 'cuoco', quello_che_so: { relazione: 'amico', so: { lavoro: 'altro', citta: 'altrove' } } }, '');
  assert.match(t, /- Lavoro: cuoco\n/); assert.doesNotMatch(t, /altro|altrove/); assert.match(t, /Da scoprire.*dove vive/);
});

prova('255: «Contatto lontano» nella Relazione; nel prompt la riga «forse non si ricorda», solo con questa', () => {
  for (const [k, nome, da] of [['lontano', 'Contatto lontano', /lontano nel tempo/]]) {
    assert.equal(L.quelloCheSo({ relazione: k }).relazione, k);                                     // si salva come le altre, scelta sola
    const t = L.testoQuelloCheSo({ quello_che_so: { relazione: k } }, '');
    assert.match(t, new RegExp('\\n- Connessione con me: ' + nome + '\\n- Forse non si ricorda di me \\('));
    assert.match(t, da); assert.match(t, /presentandomi e dicendo da dove ci conosciamo, senza dare per scontato un rapporto/);
    assert.match(L.quelloCheSoScritto({ relazione: k }), new RegExp('^Connessione: ' + nome + '$'));
  }
  for (const k of ['famiglia', 'amico', 'conoscente', 'nuovo', 'ex_collega', 'ex_incaricato', 'referral'])
    assert.doesNotMatch(L.testoQuelloCheSo({ quello_che_so: { relazione: k } }, ''), /non si ricorda/, k);
});

prova('Connessione (Ignazio 21/12/2026): «Amico» o «Amica» secondo il Sesso, «Parente» al posto di «Famiglia», «Ex incaricato» al posto di «Ex collega»', () => {
  assert.equal(L.nomeRelazione('amico', 'F'), 'Amica'); assert.equal(L.nomeRelazione('amico', 'M'), 'Amico'); assert.equal(L.nomeRelazione('amico', null), 'Amico/a');
  assert.equal(L.nomeRelazione('famiglia', 'F'), 'Parente'); assert.equal(L.nomeRelazione('ex_incaricato', 'M'), 'Ex incaricato');
  uguale(L.vociRelazione('F').map(x => x[1]), ['Amica', 'Conoscente', 'Contatto lontano', 'Ex incaricato', 'Nuovo contatto', 'Parente', 'Referral']);
  assert.ok(!L.RELAZIONI.some(x => x[0] === 'ex_collega'));   // non più sceglibile…
  assert.equal(L.quelloCheSo({ relazione: 'ex_collega' }).relazione, 'ex_collega');   // …ma la scheda che ce l'ha lo legge ancora
  uguale(L.vociRelazione('M', 'ex_collega').map(x => x[1]).at(-1), 'Ex collega');   // e nell'elenco compare in fondo, solo per lei
  assert.match(L.testoQuelloCheSo({ sesso: 'F', quello_che_so: { relazione: 'amico' } }, ''), /\n- Connessione con me: Amica\n/);
  assert.equal(L.quelloCheSoScritto({ relazione: 'famiglia' }, 'M'), 'Connessione: Parente');
  uguale(L.cambiaQuelloCheSo(null, { relazione: 'ex_incaricato' }), { relazione: 'ex_incaricato' });
});

prova('Personalità secondo il Sesso (Ignazio 21/12/2026): «Collerica» per una donna, «Collerico» per un uomo, «Collerico/a» senza sesso', () => {
  assert.equal(L.nomePersonalita('collerico', 'F'), 'Collerica'); assert.equal(L.nomePersonalita('sanguigno', 'M'), 'Sanguigno'); assert.equal(L.nomePersonalita('flemmatico', null), 'Flemmatico/a');
  assert.equal(L.nomiPersonalita(['melanconico', 'sanguigno'], 'F'), 'Melanconica · Sanguigna');
  assert.equal(L.quelloCheSoScritto({ personalita: ['collerico'] }, 'F'), 'Personalità: Collerica');
  assert.match(L.testoQuelloCheSo({ sesso: 'F', quello_che_so: { personalita: ['flemmatico', 'collerico'] } }, ''), /Personalità \(i 4 temperamenti\): Flemmatica \(principale\), Collerica \(secondo\)/);
});

prova('256: «Ex squadra» tolta; un valore rimasto nel database (o sconosciuto) si ignora senza rompere niente', () => {
  assert.ok(!L.RELAZIONI.some(x => x[0] === 'ex_squadra'));
  for (const v of ['ex_squadra', 'boh', 42, null]) {
    assert.equal(L.quelloCheSo({ relazione: v, lavoro: 'si' }).relazione, null);
    assert.equal(L.testoQuelloCheSo({ quello_che_so: { relazione: v, lavoro: 'si' } }, ''), '\n- Parlare di lavoro: sì' + L.testoQuelloCheSo({ quello_che_so: { lavoro: 'si' } }, '').slice('\n- Parlare di lavoro: sì'.length));
    assert.doesNotMatch(L.quelloCheSoScritto({ relazione: v }), /Connessione/);
  }
  assert.equal(L.testoQuelloCheSo({ quello_che_so: { relazione: 'ex_squadra' } }, 'nota di prima'), 'nota di prima');   // solo un valore sconosciuto: come senza dati
});

prova('Il valore del database si pulisce: voci sconosciute fuori, al massimo due personalità, nota del momento delicato solo con Sì', () => {
  uguale(L.quelloCheSo({ relazione: 'boh', personalita: ['collerico', 'collerico', 'x', 'sanguigno', 'flemmatico'], so: { famiglia: ' a ', altro: ' b ', boh: 'c' }, delicato: false, delicato_nota: 'x' }),
    { relazione: null, lavoro: null, personalita: ['collerico', 'sanguigno'], famiglia_stato: null, figli: null, figli_quanti: null, so: { famiglia: 'a', altro: 'b' }, risposte: [], delicato: false, delicato_nota: '' });   // Famiglia a scelte (20/12/2026)
  uguale(L.quelloCheSo('testo'), { relazione: null, lavoro: null, personalita: [], famiglia_stato: null, figli: null, figli_quanti: null, so: {}, risposte: [], delicato: null, delicato_nota: '' });
});

prova('Migrazione: solo un campo nuovo facoltativo (jsonb, oggetto), nessuna vista o regola toccata; letto dove serve', () => {
  assert.match(MIGR, /alter table public\.contatti add column if not exists quello_che_so jsonb;/);
  assert.match(MIGR, /check \(quello_che_so is null or jsonb_typeof\(quello_che_so\) = 'object'\)/);
  assert.doesNotMatch(MIGR.replace(/^--.*$/gm, ''), /create or replace view|create policy|drop column|alter policy|create trigger/i);
  assert.match(PL, /select\('compleanno, sesso, lavoro, codice_amway, quello_che_so'\)/);   // la sezione Dati
  assert.match(PL, /select\('lavoro, sesso, compleanno, quello_che_so'\)/);   // il prompt, schede non Partner
  assert.match(PL, /select\('codice_amway, sesso, note, lavoro, compleanno, quello_che_so'\)/);   // il prompt, Partner
});

(async () => {
  for (const [nome, fn] of coda) { try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } }
  console.log(`\n${ok} prove superate`);
})();
