// Nota Pagine 257 (Ignazio 11/12/2026, «A»): nel foglio della telefonata (foglioAzione), riquadro «Contatto», accanto a «Cambia» due tocchi: «Scheda» (apre la
// scheda della persona; se nel foglio c'è qualcosa di non salvato prima chiede) e «Prompt» (apre sopra il foglio i prompt pronti per lei: foglioPromptDi).
// E il difetto della stessa foto: una telefonata senza orario mostrava «Finisce alle 00:15»: ora quel campo si vede solo con l'ora messa.
// Codice vero di index.html, pagina-dashboard.js e pagina-lista.js, app finta, dati finti. Uso: node tools/banco/prova_foglio_telefonata_257.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const A = require('../../agenda.js'), L = require('../../lista.js');
const { Nodo } = require('../design/mini_dom.js');
const leggiF = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const IDX = leggiF('index.html'), PD = leggiF('pagina-dashboard.js'), PL = leggiF('pagina-lista.js');
const tra = (src, da, a) => { const i = src.indexOf(da), j = src.indexOf(a, i); assert.ok(i >= 0 && j > i, da); return src.slice(i, j); };
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

async function apri(az, opz = {}, mondo = {}) {
  const chiamate = [], fogli = [], fatti = [];
  const leggi = { select() { return leggi; }, eq() { return leggi; }, neq() { return leggi; }, maybeSingle() { return Promise.resolve({ data: az, error: null }); },
    then(ok) { return Promise.resolve(ok({ data: [], error: null })); } };
  const ctx = { MB21Agenda: A, MB21Lista: L, MB21Coda: { oggiRoma: () => '2026-12-11' }, esc, ic: () => '', console, Promise,
    ST: { tab: mondo.tab || 'agenda' }, LS: { contatto: mondo.scheda || null },
    document: { createElement: () => { const n = new Nodo(); n.remove = () => fatti.push('foglio chiuso'); fogli.push(n); return n; }, body: { appendChild() {} } },
    supa: { from: () => ({ select: () => leggi, update: x => ({ eq: () => { chiamate.push(['update', x]); return Promise.resolve({ error: null }); } }) }), rpc: (n, p) => { chiamate.push([n, JSON.parse(JSON.stringify(p))]); return Promise.resolve({ data: { rientro_cambiato: false }, error: null }); } },
    dbq: (_, p) => Promise.resolve(p), soloGuardo: () => false, classeCat: () => '', iniziali: () => 'PF', avvisoSovrapposti: () => '', legaInizioFine() {},
    accountDaEsito: async () => false, allineaRigaCoda: async () => {}, aggiornaRiga: async () => {}, mostraToast() {},
    chiediConferma: async (t) => { fatti.push('chiede: ' + t); return !!mondo.conferma; }, sceltaContatto: async () => null,
    apriContattoDa: (id, r) => fatti.push(`scheda ${id} ritorno ${r}`), foglioPromptDi: id => fatti.push('prompt ' + id), dataLunga: x => x,
    eliminaAppuntamento() {}, nuovoAppuntamento: () => { throw new Error('non per un contatto'); } };
  vm.createContext(ctx);
  vm.runInContext([pezzo(PD, 'const COSA_FA_ESITO'), PD.slice(PD.indexOf('const SIMBOLO_DI_PERSONA'), PD.indexOf('// Il tocco su un modo')), pezzo(IDX, '// Nota Pagine 192 (Ignazio 11/11: «la versione'), pezzo(IDX, 'function tendina5Html'), pezzo(IDX, 'function collegaTendine5'),
    tra(IDX, '// «Cosa avete fatto?» (note Azioni 031-032)', 'function bloccoEsiti('),
    tra(IDX, '// I passi dell\'incontro dal foglio «Modifica»', 'async function chiudiAppuntamento'), tra(IDX, 'async function foglioAzione(', '// Scelta di un contatto tra i propri'),
    'this.foglioAzione = foglioAzione;'].join('\n'), ctx);
  await ctx.foglioAzione(az.id, { dopo: async () => {}, ritorno: null, ...opz });
  await new Promise(r => setTimeout(r, 0));
  return { v: fogli[0], chiamate, fatti };
}
const tel = o => ({ id: 't1', contatto_id: 'c1', user_id: 'u1', portato_da: null, categoria: 'Prospect', tipo_azione: 'Contatto', modalita: 'Telefonata', esito: null, completata: false,
  su_cosa: null, area: 'Attività', inizio: '2026-12-11T11:00:00Z', fine: '2026-12-11T11:15:00Z', data_scelta: null, ospite: null, note: null, senza_ora: false,
  contatti: { nome: 'Persona Finta', categoria: 'Prospect' }, ...o });
const tocca = async (v, cmd) => { await v.querySelector(`#fa-persone [data-cmd="${cmd}"]`).onclick(); await new Promise(r => setTimeout(r, 0)); };

prova('Riquadro «Contatto»: il nome, poi «Scheda» · «Prompt» · «Cambia»', async () => {
  const { v } = await apri(tel());
  const h = v.querySelector('#fa-persone').innerHTML;
  assert.match(h, /<div class="fa-persona fa-tocchi"><span>Persona Finta<\/span><span class="fa-cmd"><button class="link" data-cmd="scheda">Scheda<\/button><button class="link" data-cmd="prompt">Prompt<\/button><button class="link" data-cmd="contatto">Cambia<\/button><\/span><\/div>/);
});

prova('«Prompt» apre i prompt di quella persona sopra il foglio, che resta aperto con quello che c\'è scritto', async () => {
  const { v, fatti } = await apri(tel());
  v.querySelector('#fa-note').value = 'nota a metà';
  await tocca(v, 'prompt');
  assert.deepEqual(fatti, ['prompt c1']);
  assert.equal(v.querySelector('#fa-note').value, 'nota a metà');
});

prova('«Scheda» senza niente cambiato: chiude e apre la scheda, con la freccia che torna all\'Agenda (o a Oggi, o al Report da cui si è partiti)', async () => {
  let { v, fatti } = await apri(tel());
  await tocca(v, 'scheda');
  assert.deepEqual(fatti, ['foglio chiuso', 'scheda c1 ritorno agenda']);
  ({ v, fatti } = await apri(tel(), {}, { tab: 'oggi' })); await tocca(v, 'scheda');
  assert.deepEqual(fatti, ['foglio chiuso', 'scheda c1 ritorno oggi']);
  ({ v, fatti } = await apri(tel(), { ritorno: 'report' }, { tab: 'report' })); await tocca(v, 'scheda');
  assert.deepEqual(fatti, ['foglio chiuso', 'scheda c1 ritorno report']);
});

prova('«Scheda» con qualcosa non salvato: prima chiede; «Resta qui» lascia tutto com\'è, «Apri senza salvare» apre la scheda', async () => {
  let { v, fatti } = await apri(tel());
  v.querySelector('#fa-note').value = 'nota a metà';
  await tocca(v, 'scheda');
  assert.deepEqual(fatti, ['chiede: Apro la scheda senza salvare?']);
  assert.equal(v.querySelector('#fa-note').value, 'nota a metà');
  ({ v, fatti } = await apri(tel(), {}, { conferma: true }));
  v.querySelector('#fa-esiti [data-v="Riconnessione"]').onclick();   // anche un esito scelto e non salvato
  await tocca(v, 'scheda');
  assert.deepEqual(fatti, ['chiede: Apro la scheda senza salvare?', 'foglio chiuso', 'scheda c1 ritorno agenda']);
});

prova('Aperto dalla sua scheda: «Scheda» chiude solo il foglio (la scheda è già lì sotto)', async () => {
  const { v, fatti } = await apri(tel(), {}, { tab: 'lista', scheda: { id: 'c1' } });
  await tocca(v, 'scheda');
  assert.deepEqual(fatti, ['foglio chiuso']);
});

prova('Archiviato: niente «Prompt» (come nella scheda); «Scheda» e «Cambia» restano', async () => {
  const { v } = await apri(tel({ contatti: { nome: 'Persona Finta', categoria: 'Archiviato' } }));
  const h = v.querySelector('#fa-persone').innerHTML;
  assert.doesNotMatch(h, /data-cmd="prompt"/); assert.match(h, /data-cmd="scheda"/); assert.match(h, /data-cmd="contatto"/);
});

prova('Telefonata senza orario: «Finisce alle» non si vede; con «Metti un orario» ricompare con la stessa durata; Salva come prima', async () => {
  const az = tel({ senza_ora: true, inizio: '2026-12-10T23:00:00Z', fine: '2026-12-10T23:15:00Z' });   // 00:00 → 00:15 di Roma, come nella foto
  const { v, chiamate } = await apri(az);
  assert.match(v.innerHTML, /Senza orario: sta nei Contatti del giorno/);
  assert.match(v.innerHTML, /<div class="campo" id="fa-fine-campo" style="display:none"><label>Finisce alle<\/label>/);
  v.querySelector('#fa-metti-ora').remove = () => {};   // mini_dom: gli elementi non hanno remove
  v.querySelector('#fa-metti-ora').onclick();
  assert.equal(v.querySelector('#fa-fine-campo').style.display, '');
  assert.equal(v.querySelector('#fa-ora').value, '18:30'); assert.equal(v.querySelector('#fa-fine').value, '18:45');
  await v.querySelector('#fa-si').onclick();
  const m = chiamate.find(c => c[0] === 'modifica_azione')[1];
  assert.equal(m.p_inizio, A.isoDaRoma('2026-12-11', '18:30')); assert.equal(m.p_fine, A.isoDaRoma('2026-12-11', '18:45'));
  // senza mettere l'ora: si salva come prima (giorno e durata che c'erano)
  const due = await apri(az);
  await due.v.querySelector('#fa-si').onclick();
  const m2 = due.chiamate.find(c => c[0] === 'modifica_azione')[1];
  assert.equal(m2.p_inizio, az.inizio.replace('Z', '.000Z')); assert.equal(m2.p_fine, az.fine.replace('Z', '.000Z'));
});

prova('Telefonata con l\'orario: «Finisce alle» si vede come prima', async () => {
  const { v } = await apri(tel());
  assert.match(v.innerHTML, /<div class="campo" id="fa-fine-campo"><label>Finisce alle<\/label><input type="time" id="fa-fine" value="12:15">/);
});

prova('foglioPromptDi: la riga della Lista (memoria o lettura, la stessa di mettiRigaPrompt), poi lo stesso foglio della riga Prompt della scheda', () => {
  const f = pezzo(PL, 'async function foglioPromptDi(');
  assert.match(f, /const c = contattoId \? await rigaPerPrompt\(contattoId\) : null;/);
  assert.match(f, /MB21Lista\.vociPrompt\(await leggiPrompt\(\), stato\)/);
  assert.match(f, /return foglioPrompt\(c\);/);
  assert.match(pezzo(PL, 'async function mettiRigaPrompt('), /const c = await rigaPerPrompt\(contattoId\);/);
});

(async () => {
  for (const [nome, fn] of prove) { await fn(); ok++; console.log('OK  ' + nome); }
  console.log(`\n${ok} prove superate`);
})().catch(e => { console.error(e); process.exit(1); });
