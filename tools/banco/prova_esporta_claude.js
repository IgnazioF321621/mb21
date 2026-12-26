// «Esporta per Claude» e «Importa da Claude» in Oggi (Ignazio 26/12/2026). Codice vero di pagina-claude.js, app finta, dati inventati.
// Uso: node tools/banco/prova_esporta_claude.js
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0; const prova = async (n, f) => { await f(); ok++; console.log('OK ', n); };
const SQL = leggi('supabase/migrations/20261226230000_esporta_per_claude.sql');
function mondo({ altro = false, offline = false, chat = 'https://claude.ai/x', richieste = [], risposte = [], ids = ['a', 'b', 'a'] } = {}) {
  const letture = [], tab = { utenti: { chat_claude: chat }, claude_richieste: richieste, claude_risposte: risposte };
  const q = t => { letture.push(t); const c = { then: (s, n) => Promise.resolve({ data: tab[t], error: null }).then(s, n) }; for (const k of ['select', 'eq', 'gte', 'order', 'limit', 'in', 'is', 'maybeSingle']) c[k] = () => c; return c; };
  const ctx = { console, Promise, Date, Set, Object, document: { addEventListener() {} }, ST: { utente: { id: 'io' }, offline, oggi: '2026-12-26', risultato: {}, tab: 'altro' }, supa: { from: q }, dbq: (n, p) => p,
    guardoAltri: () => altro, vediTutti: () => false, MB21Agenda: { isoDaRoma: g => g }, elencoDiOggi: () => ({ gruppi: [{ righe: ids.map(contatto_id => ({ contatto_id })) }, { righe: [{ contatto_id: null }] }] }) };
  vm.createContext(ctx); vm.runInContext(leggi('pagina-claude.js') + ';this.CL = CL; this.tasto = clTastoHtml; this.persone = clPersone; this.leggi = clLeggi; this.di = clRispostaDi;', ctx);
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
  await prova('Nell\'archivio nessun indirizzo vero di chat', () => { for (const f of ['pagina-claude.js', 'docs/prepara_contatti.md', 'supabase/migrations/20261226230000_esporta_per_claude.sql']) assert.doesNotMatch(leggi(f), /claude\.ai\/(code|project|chat)\/\w/); });
  console.log(`${ok} prove superate`);
})().catch(e => { console.error(e); process.exit(1); });
