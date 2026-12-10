// Prova della nota Pagine 253 (Ignazio 10/12/2026): «Quello che so di lui/lei» nella sezione Dati della scheda di ogni nome
// (Relazione · Parlare di lavoro · Personalità max 2 · Cosa so · Momento delicato) e il testo che va in {{note_persona}} dei prompt.
// Codice vero (pagina-lista.js, lista.js, index.html) a pezzi, finto DOM (tools/design/mini_dom.js), dati finti. Uso: node tools/banco/prova_scheda_253.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const { Nodo } = require('../design/mini_dom.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const PL = leggi('pagina-lista.js'), IDX = leggi('index.html'), MIGR = leggi('supabase/migrations/20261210152918_contatti_quello_che_so.sql');
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const uguale = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
const BLOCCO = PL.slice(PL.indexOf('const DOVE_NEI_DATI'), PL.indexOf('\n}\n', PL.indexOf('function salvaQuelloCheSo')) + 3);
let ok = 0;
const coda = [];
const prova = (nome, fn) => coda.push([nome, fn]);

// la sezione Dati vera in un finto mondo, con un database che registra le scritture
function datiVeri(c, quello) {
  const app = new Nodo(), scritte = [], avvisi = [];
  app.innerHTML = '<div id="sezione"></div>';
  const adesso = () => Object.assign({}, c, ...scritte.filter(x => x.op === 'update').map(x => x.v));
  const from = t => { const x = { t, op: null, v: null }; const q = new Proxy({}, { get: (_, p) => (p === 'then' ? (ok2 => Promise.resolve(ok2({ data: x.op === 'select' ? adesso() : null, error: null })))
    : (...a) => { if (['update', 'insert', 'delete'].includes(p)) { x.op = p; x.v = a[0]; scritte.push(x); } if (p === 'select' && !x.op) x.op = 'select'; return q; }) }); return q; };
  const LSf = { righe: [{ ...c }], datiExtra: { id: c.id, compleanno: null, sesso: 'F', lavoro: null, codice_amway: null, quello_che_so: quello }, account: { id: c.id, dal: null }, sezione: 'dati', promptDati: { id: c.id, dati: {} } };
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

prova('Le cinque righe, nell\'ordine di Ignazio, dopo i dati personali e prima della coppia; vuote dicono «aggiungi»', () => {
  const D = datiVeri(P, null), h = D.app.innerHTML;
  const ordine = ['data-dt-scrivi="citta"', 'data-dt-apri="relazione"', 'data-dt-apri="parla"', 'data-dt-apri="pers"', 'data-dt-apri="so"', 'data-dt-apri="delicato"', 'id="coppia"'];
  const pos = ordine.map(x => h.indexOf(x));
  assert.ok(pos.every((p, i) => p > 0 && (!i || p > pos[i - 1])), JSON.stringify(pos));
  for (const t of ['Relazione', 'Parlare di lavoro', 'Personalità', 'Cosa so', 'Momento delicato']) assert.match(h, new RegExp(`<small>${t}</small>`));
  assert.match(h, /data-dt-apri="relazione" tabindex="0">aggiungi <em>▾<\/em>/);
  assert.doesNotMatch(h, /data-dt="so_|data-dt="delicato_nota"|su 8|\d+ su \d+/);   // niente righe aperte, niente contatore
});

prova('Le voci delle scelte, una o due parole', () => {
  uguale(L.RELAZIONI.map(x => x[1]), ['Famiglia', 'Amico stretto', 'Conoscente', 'Nuovo contatto', 'Ex collega', 'Referral']);
  uguale(L.PARLARE_LAVORO.map(x => x[1]), ['Sì', 'Se chiede', 'No']);
  uguale(L.PERSONALITA.map(x => x[1]), ['Sanguigno', 'Collerico', 'Melanconico', 'Flemmatico']);
  uguale(L.COSA_SO.map(x => x[1]), ['Famiglia', 'Lavoro', 'Interessi', 'Sogno / Motivazione', 'Compleanno', 'Città', 'Orari', 'Dubbi']);
  for (const [, nome] of [...L.RELAZIONI, ...L.PARLARE_LAVORO, ...L.PERSONALITA, ...L.COSA_SO]) assert.ok(nome.replace(' / ', ' ').split(' ').length <= 2, nome);
});

prova('Relazione e Parlare di lavoro: un tocco, si salva da solo in `quello_che_so`; il prompt della scheda si rilegge', async () => {
  const D = datiVeri(P, null);
  await scelgo(D, 'relazione', 'Amico stretto');
  uguale(D.scritto(), [{ relazione: 'amico' }]);
  assert.equal(D.LS.promptDati, null);
  assert.equal(D.avvisi.at(-1).t, 'Salvato');
  await scelgo(D, 'parla', 'Se chiede');
  uguale(D.scritto().at(-1), { relazione: 'amico', lavoro: 'se_chiede' });
  assert.match(D.app.innerHTML, /data-dt-apri="parla" tabindex="0">Se chiede <em>▾<\/em>/);
});

prova('Personalità: al massimo due; la terza prende il posto della seconda; un tocco su una scelta la toglie', async () => {
  const D = datiVeri(P, { personalita: ['sanguigno'] });
  await scelgo(D, 'pers', 'Collerico');
  uguale(D.scritto().at(-1), { personalita: ['sanguigno', 'collerico'] });
  assert.match(D.app.innerHTML, /data-dt-apri="pers" tabindex="0">Sanguigno · Collerico <em>▾<\/em>/);
  await scelgo(D, 'pers', 'Flemmatico');
  uguale(D.scritto().at(-1), { personalita: ['sanguigno', 'flemmatico'] });
  await scelgo(D, 'pers', 'Sanguigno');
  uguale(D.scritto().at(-1), { personalita: ['flemmatico'] });
  await scelgo(D, 'pers', 'Flemmatico');
  assert.equal(D.scritto().at(-1), null);   // tutto vuoto: il campo torna com'era
});

prova('Cosa so: tutte e 8 nell\'ordine deciso; Lavoro, Compleanno e Città spuntate dai campi dei Dati, e toccandole si apre quel campo (niente righe doppie)', async () => {
  const D = datiVeri({ ...P, professione: 'cuoco', citta: 'Paese Finto (PF)' }, null);
  assert.match(D.app.innerHTML, /data-dt-apri="so" tabindex="0">Lavoro · Città <em>▾<\/em>/);
  D.app.clic('[data-dt-apri="so"]');
  const voci = D.app.querySelectorAll('[data-dt-sugg="so"] [data-dt-voce]').map(v => v.innerHTML);
  uguale(voci.map(v => v.match(/<span>(.*?)<\/span>/)[1]), ['Famiglia', 'Lavoro', 'Interessi', 'Sogno / Motivazione', 'Compleanno', 'Città', 'Orari', 'Dubbi']);
  assert.match(voci[1], /<small>✓ cuoco<\/small>/); assert.match(voci[4], /<small>nei Dati, qui sopra<\/small>/); assert.match(voci[5], /✓ Paese Finto \(PF\)/);
  await D.app.querySelectorAll('[data-dt-sugg="so"] [data-dt-voce]')[4].onclick();   // Compleanno: si apre il Compleanno dei Dati
  assert.equal(D.$('[data-dt-fila="comp"]').hidden, false);
  assert.doesNotMatch(D.app.innerHTML, /data-dt="so_(lavoro|compleanno|citta)"/);
  uguale(D.scritto(), []);
});

prova('Cosa so: si sceglie la voce, compare la sua riga; scritta resta spuntata; svuotata si toglie', async () => {
  const D = datiVeri(P, null);
  await scelgo(D, 'so', 'Famiglia');
  const riga = D.$('[data-dt="so_famiglia"]');
  assert.ok(riga, 'la riga di Famiglia');
  riga.value = 'sposata, due figli'; riga.onchange();
  await new Promise(r => setImmediate(r));
  uguale(D.scritto().at(-1), { so: { famiglia: 'sposata, due figli' } });
  assert.match(D.app.innerHTML, /data-dt-apri="so" tabindex="0">Famiglia <em>▾<\/em>/);
  D.app.clic('[data-dt-apri="so"]');
  assert.match(D.app.innerHTML, /<span>Famiglia<\/span><small>✓ sposata, due figli<\/small>/);
  const r2 = D.$('[data-dt="so_famiglia"]'); r2.value = ' '; r2.onchange();
  await new Promise(r => setImmediate(r));
  assert.equal(D.scritto().at(-1), null);
  assert.doesNotMatch(D.app.innerHTML, /data-dt="so_famiglia"/);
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
  const az = [{ tipo_azione: 'Contatto', esito: 'Relazione', completata: true, inizio: '2026-12-01T10:00:00Z', note: 'nuovo lavoro' }];
  const prima = L.datiRelazione({ contatto: { note: 'ama la montagna', sesso: 'M' }, azioni: az, oggi: '2026-12-10', adesso: '2026-12-10T12:00:00Z' });
  assert.equal(prima.note_persona, 'ama la montagna — ultima azione: nuovo lavoro');
  const c = { note: 'ama la montagna', sesso: 'M', professione: 'cuoco', lavoro: 'autonomo', citta: 'Paese Finto (PF)', compleanno: '1604-05-03',
    quello_che_so: { relazione: 'conoscente', lavoro: 'no', personalita: ['melanconico'], so: { famiglia: 'due figli', orari: 'sera dopo le 20' }, delicato: true, delicato_nota: 'periodo difficile' } };
  const d = L.datiRelazione({ contatto: c, azioni: az, oggi: '2026-12-10', adesso: '2026-12-10T12:00:00Z' });
  assert.equal(d.note_persona, [
    '', '- Relazione: Conoscente', '- Parlare di lavoro: no, mai', '- Personalità (i 4 temperamenti): Melanconico',
    '- Famiglia: due figli', '- Lavoro: cuoco, Autonomo', '- Compleanno: 03/05', '- Città: Paese Finto (PF)', '- Orari: sera dopo le 20',
    '- ama la montagna — ultima azione: nuovo lavoro',
    '- Momento delicato (periodo difficile): niente lavoro e tono delicato, anche se il lavoro è permesso',
    '- Da scoprire, con domande naturali (suggeriscimene alcune): cosa ama fare nel tempo libero, le sue passioni; il suo sogno, o cosa la/lo motiva; i suoi dubbi, con le sue parole'].join('\n'));
  assert.match(L.testoQuelloCheSo({ sesso: 'F', quello_che_so: { lavoro: 'se_chiede' } }, ''), /Parlare di lavoro: solo se è lei a chiederlo/);
  // Lavoro, Compleanno, Città: un dato solo, quello della scheda; una copia in «so» non conta
  const t = L.testoQuelloCheSo({ professione: 'cuoco', quello_che_so: { relazione: 'amico', so: { lavoro: 'altro', citta: 'altrove' } } }, '');
  assert.match(t, /- Lavoro: cuoco\n/); assert.doesNotMatch(t, /altro|altrove/); assert.match(t, /Da scoprire.*dove vive/);
});

prova('Il valore del database si pulisce: voci sconosciute fuori, al massimo due personalità, nota del momento delicato solo con Sì', () => {
  uguale(L.quelloCheSo({ relazione: 'boh', personalita: ['collerico', 'collerico', 'x', 'sanguigno', 'flemmatico'], so: { famiglia: ' a ', altro: 'b' }, delicato: false, delicato_nota: 'x' }),
    { relazione: null, lavoro: null, personalita: ['collerico', 'sanguigno'], so: { famiglia: 'a' }, delicato: false, delicato_nota: '' });
  uguale(L.quelloCheSo('testo'), { relazione: null, lavoro: null, personalita: [], so: {}, delicato: null, delicato_nota: '' });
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
