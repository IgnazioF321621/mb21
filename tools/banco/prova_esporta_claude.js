// «Esporta per Claude» e «Importa da Claude» in Oggi (Ignazio 26/12/2026). Codice vero di pagina-claude.js, app finta, dati inventati.
// Uso: node tools/banco/prova_esporta_claude.js
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0; const prova = async (n, f) => { await f(); ok++; console.log('OK ', n); };
const SQL = leggi('supabase/migrations/20261226214759_esporta_per_claude.sql');
function mondo({ altro = false, offline = false, chat = 'https://claude.ai/x', richieste = [], risposte = [], ids = ['a', 'b', 'a'] } = {}) {
  const letture = [], tab = { utenti: { chat_claude: chat }, claude_richieste: richieste, claude_risposte: risposte };
  const q = t => { letture.push(t); const c = { then: (s, n) => Promise.resolve({ data: tab[t], error: null }).then(s, n) }; for (const k of ['select', 'eq', 'gte', 'order', 'limit', 'in', 'is', 'maybeSingle']) c[k] = () => c; return c; };
  const ctx = { console, Promise, Date, Set, Object, document: { addEventListener() {} }, ST: { utente: { id: 'io' }, offline, oggi: '2026-12-26', risultato: {}, tab: 'altro' }, supa: { from: q }, dbq: (n, p) => p,
    guardoAltri: () => altro, vediTutti: () => false, MB21Agenda: { isoDaRoma: g => g }, elencoDiOggi: () => ({ gruppi: [{ righe: ids.map(contatto_id => ({ contatto_id })) }, { righe: [{ contatto_id: null }] }] }) };
  vm.createContext(ctx); vm.runInContext(leggi('pagina-claude.js') + ';this.CL = CL; this.tasto = clTastoHtml; this.persone = clPersone; this.leggi = clLeggi; this.di = clRispostaDi; this.manda = clManda; this.richiesta = clRichiestaDi; this.conChat = clConChat;', ctx);
  return { ctx, letture };
}
const ora = new Date().toISOString(), vecchia = new Date(Date.now() - 3 * 86400000).toISOString();
(async () => {
  await prova('Chi non ha la chat di Claude non vede niente e fa una lettura sola', async () => {
    const m = mondo({ chat: null }); await m.ctx.leggi(); await m.ctx.leggi();
    assert.equal(m.ctx.tasto(), ''); assert.deepEqual(m.letture, ['utenti']);
  });
  await prova('Senza rete o guardando un altro partner: niente tasto e niente letture', async () => {
    for (const o of [{ altro: true }, { offline: true }]) { const m = mondo(o); await m.ctx.leggi(); assert.equal(m.ctx.tasto(), ''); assert.equal(m.letture.length, 0); }
  });
  await prova('Un indirizzo che non è di Claude non si apre', async () => { const m = mondo({ chat: 'https://altro.example/' }); await m.ctx.leggi(); assert.equal(m.ctx.tasto(), ''); });
  await prova('Conta ogni persona una volta, senza chi ha già la risposta di oggi; non rilegge subito', async () => {
    let m = mondo(); await m.ctx.leggi(); await m.ctx.leggi(); assert.match(m.ctx.tasto(), /Esporta per Claude · 2 di oggi/); assert.equal(m.letture.length, 3);
    m = mondo({ risposte: [{ id: 'r', contatto_id: 'a' }] }); await m.ctx.leggi(); assert.deepEqual([...m.ctx.persone()], ['b']); assert.equal(m.ctx.di('a').id, 'r');
  });
  await prova('Con richieste aperte diventa «Importa»; quelle vecchie senza risposta non contano', async () => {
    let m = mondo({ richieste: [{ contatto_id: 'a', risposta_il: ora, creata_il: ora }, { contatto_id: 'b', risposta_il: null, creata_il: ora }] }); await m.ctx.leggi(); assert.match(m.ctx.tasto(), /Importa da Claude · 1 su 2/);
    m = mondo({ richieste: [{ contatto_id: 'a', risposta_il: null, creata_il: vecchia }] }); await m.ctx.leggi(); assert.match(m.ctx.tasto(), /Esporta/);
  });
  await prova('Database: ognuno le proprie, permessi espliciti, importazione in un colpo solo e coi permessi di chi chiama', () => {
    assert.match(SQL, /enable row level security/); assert.match(SQL, /using \(user_id = public\.utente_corrente\(\)\)/); assert.match(SQL, /security invoker/);
    assert.match(SQL, /grant select, insert, update, delete on public\.claude_richieste to authenticated, service_role/); assert.match(SQL, /revoke execute on function public\.claude_importa\(\) from public, anon/);
    assert.match(SQL, /delete from public\.claude_richieste[\s\S]*insert into public\.claude_risposte/);
  });
  await prova('Nell\'archivio nessun indirizzo vero di chat', () => { for (const f of ['pagina-claude.js', 'docs/prepara_contatti.md', 'supabase/migrations/20261226214759_esporta_per_claude.sql']) assert.doesNotMatch(leggi(f), /claude\.ai\/(code|project|chat)\/\w/); });
  await prova('Un ritorno nell\'app durante una lettura rilegge dopo, non esce', async () => {
    const m = mondo(); const a = m.ctx.leggi(); await m.ctx.leggi(true); await a; assert.equal(m.letture.filter(t => t === 'claude_richieste').length, 2);
  });
  await prova('Un prompt con letture non riuscite non parte: datiPromptDi lancia l\'errore, «Esporta» e «Prepara» lo dicono', async () => {
    const PL = leggi('pagina-lista.js'), PC = leggi('pagina-claude.js');
    const pezzo = PL.slice(PL.indexOf('const letteTutte'), PL.indexOf('// Nota Pagine 244 (Ignazio 06/12/2026, «A»): i pezzi'));
    for (const rotta of ['contatti', 'azioni', 'squadra']) {
      const q = t => { const c = { then: (s, n) => Promise.resolve(t === rotta ? { data: null, error: {} } : { data: [], error: null }).then(s, n) }; for (const k of ['select', 'eq', 'order', 'limit', 'maybeSingle']) c[k] = () => c; return c; };
      const ctx = { Promise, Date, Error, LS: {}, PROMPT_AMWAY: null, supa: { from: q }, dbq: (n, p) => p, MB21Coda: { oggiRoma: () => '2026-12-26' }, MB21Lista: { datiPromptProspect: () => ({}), datiRelazione: () => ({}) } };
      vm.createContext(ctx); vm.runInContext(pezzo + ';this.dati = datiPromptDi;', ctx);
      await assert.rejects(ctx.dati({ id: 'a', categoria: rotta === 'squadra' ? 'Partner' : 'Prospect' }), /dati non letti/);
    }
    assert.match(PC, /leggiRisposte\(c, true\)/); assert.match(PC, /if \(!LS\.plat\) throw/); assert.match(PL, /catch \(e\) \{ return mostraToast\('Dati non letti: riprova\.'\)/);
  });
  await prova('Le risposte pronte non si perdono: né con «Ricomincia» né esportando da un altro dispositivo', () => {
    const PC = leggi('pagina-claude.js'); assert.equal((PC.match(/\.delete\(\)/g) || []).length, 2); assert.equal((PC.match(/\.delete\(\)\.eq\('user_id', [\w.]+\)\.is\('risposta', null\)/g) || []).length, 2);
    assert.match(PC, /ignoreDuplicates: true/);
  });
  await prova('Scrive solo chi ha una chat, e Claude lavora solo per il proprietario della chat', () => {
    assert.match(SQL, /u\.chat_claude is not null/); const D = leggi('docs/prepara_contatti.md');
    assert.match(D, /where user_id = '<io>' and risposta is null/); assert.match(D, /and user_id = '<io>' and risposta is null;/);
  });
  await prova('Momento delicato anche nei prompt dei Partner, senza il motivo; «In breve» con il testo sotto', () => {
    const L = require('../../lista.js'), d = L.datiPrompt({ nome: 'Prova', volumi: [], azioni: [], oggi: '2026-12-26', adesso: '2026-12-26T10:00:00Z', contatto: { note: 'Una nota', quello_che_so: { delicato: true, delicato_nota: 'segreto' } } });
    assert.match(d.note_scheda, /^Una nota\nMomento delicato/); assert.doesNotMatch(d.note_scheda, /segreto/);
    assert.equal(L.inBreve('# A\nciao\n**In breve:**\n\nPrima chiedi.'), 'Prima chiedi.'); assert.equal(L.rispostaHtml('ciao\n**In breve:**\nPrima chiedi.').split('Prima chiedi').length, 2);
  });
  await prova('Una persona sola: si toglie e si riscrive solo la sua richiesta; le altre restano; i contatti di altri no', async () => {
    const m = mondo({ richieste: [{ contatto_id: 'b', risposta_il: ora, creata_il: ora }] }); await m.ctx.leggi();
    assert.equal(m.ctx.richiesta('a'), null); assert.ok(m.ctx.conChat({ id: 'a', user_id: 'io' })); assert.ok(!m.ctx.conChat({ id: 'z', user_id: 'altro' }));
    const fatti = []; let scritte = [{ id: 'n' }]; m.ctx.supa.from = t => { const c = { then: (s, n) => Promise.resolve({ data: scritte, error: null }).then(s, n) }; for (const k of ['select', 'eq', 'gte', 'order', 'limit', 'is', 'delete', 'upsert']) c[k] = (...a) => { if (k !== 'select') fatti.push([k, ...a]); return c; }; return c; };
    assert.equal(await m.ctx.manda([{ user_id: 'io', contatto_id: 'a', testo: 't' }], 'a'), true);
    assert.deepEqual(m.ctx.CL.richieste.map(r => r.contatto_id).join(), 'b,a'); assert.ok(m.ctx.richiesta('a'));
    assert.equal(fatti.slice(0, 4).map(x => x.slice(0, 3).join(' ')).join('|'), 'delete|eq user_id io|is risposta |eq contatto_id a');
    scritte = []; assert.equal(await m.ctx.manda([{ user_id: 'io', contatto_id: 'a', testo: 't' }], 'a'), 'pronta');   // c'era una risposta pronta: non scritta, e si dice
  });
  await prova('I tasti copiano e basta: chi ha la chat non apre niente e non incolla risposte', () => {
    const PC = leggi('pagina-claude.js'), PL = leggi('pagina-lista.js'); assert.doesNotMatch(PC, /window\.open|location\.href|href=/);
    const con = PL.slice(PL.indexOf('if (conChat) {'), PL.indexOf('foglioImporta(copiata && riuscito')); assert.match(con, /copiaSubito\(fraseClaude\(\[c\.nome\]\)\)/); assert.doesNotMatch(con, /apriClaude/);
    assert.match(PL, /if \(clConChat\(c\)\) return null;/); assert.match(con, /DA INCOLLARE/); assert.match(PL, /sopra !== velo \|\| \(e\.target\.closest/);
  });
  await prova('La frase dice chi si prepara: un nome, più nomi, o quella generale', () => {
  const s = leggi('pagina-claude.js'), f = new Function(s.slice(s.indexOf('const fraseClaude'), s.indexOf('const MAX_ESPORTA')) + ';return fraseClaude')();
  assert.deepEqual([[], [' Livia  Marchetti '], ['A B', 'C D'], ['A', 'B', 'C']].map(f), ['Prepara i contatti di oggi', 'Prepara il contatto di Livia Marchetti', 'Prepara i contatti di A B e C D', 'Prepara i contatti di A, B e C']);
});
console.log(`${ok} prove superate`);
})().catch(e => { console.error(e); process.exit(1); });
