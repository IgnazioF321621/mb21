// Nota Pagine 259 (Ignazio 14/12/2026): «mi dice che il nome esiste, ma se lo cerco… non spunta». Il doppione era stato trovato per il NUMERO e aveva un
// altro nome. Ora l'avviso dice il perché di ogni doppione e, dal modulo del nome nuovo, ha un tasto che porta alla scheda che c'è già.
// Codice vero di lista.js e pagina-lista.js, dati finti. Uso: node tools/banco/prova_doppioni_259.js
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const { Nodo } = require('../design/mini_dom.js');
const PL = fs.readFileSync(path.join(__dirname, '../../pagina-lista.js'), 'utf8');
const tra = (da, a) => { const i = PL.indexOf(da), j = PL.indexOf(a, i); assert.ok(i >= 0 && j > i, da); return PL.slice(i, j); };
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let ok = 0; const prove = []; const prova = (n, f) => prove.push([n, f]);

const vecchio = { id: 'v1', user_id: 'u1', nome: 'Pina Finta', telefono: '+39 333 1234567' };
prova('motivoDoppione: per numero con altro nome, per nome, per tutti e due', () => {
  assert.equal(L.motivoDoppione(vecchio, { nome: 'Giuseppina Finta', telefono: '+393331234567' }), 'stesso numero, nome diverso');
  assert.equal(L.motivoDoppione(vecchio, { nome: 'pina  finta', telefono: '' }), 'stesso nome');
  assert.equal(L.motivoDoppione(vecchio, { nome: 'Pina Finta', telefono: '+39 333 1234567' }), 'stesso nome e numero');
});

function mondo(scelta) {
  const fogli = [], fatti = [];
  const ctx = { MB21Lista: L, esc, console, Promise, ST: { utente: { id: 'u1' } }, LS: { righe: [vecchio] },
    document: { createElement: () => { const n = new Nodo(); n.remove = () => fatti.push('chiuso'); fogli.push(n); return n; }, body: { appendChild() {} } },
    chiediConferma: async (t, testo) => { fatti.push('conferma: ' + testo); return scelta === 'salva'; },
    supa: { from: () => ({ insert: r => ({ select: () => ({ single: () => { fatti.push('inserito ' + r.nome); return Promise.resolve({ data: { id: 'n1', ...r }, error: null }); } }) }) }) },
    dbq: (_, p) => p, aggiornaRiga: async () => {} };
  vm.createContext(ctx);
  vm.runInContext(tra('const testoDoppioni', 'async function apriLista()') + '\nthis.salvaNomeNuovo = salvaNomeNuovo;', ctx);
  return { ctx, fogli, fatti };
}
const nuovo = { user_id: 'u1', nome: 'Giuseppina Finta', telefono: '+39 333 1234567', categoria: 'Prospect' };

prova('Dal modulo: il foglio dice chi c\'è già e perché, con «Apri la scheda»; il tocco dà la scheda che c\'è già e non salva', async () => {
  const { ctx, fogli, fatti } = mondo();
  const p = ctx.salvaNomeNuovo(nuovo, { apri: 'Apri la scheda' });
  await new Promise(r => setTimeout(r, 0));
  const h = fogli[0].innerHTML;
  assert.match(h, /Tra i tuoi nomi c'è già/);
  assert.match(h, /<b>Pina Finta<\/b> · \+39 333 1234567/);
  assert.match(h, /stesso numero, nome diverso/);
  assert.match(h, /data-doppione="0">Apri la scheda</);
  fogli[0].querySelector('[data-doppione="0"]').onclick();
  const r = await p;
  assert.deepEqual(JSON.parse(JSON.stringify(r)), { annullato: true, esistente: vecchio });
  assert.ok(!fatti.some(f => f.startsWith('inserito')));
});
prova('«Salva lo stesso» salva; «Annulla» no', async () => {
  let m = mondo(); let p = m.ctx.salvaNomeNuovo(nuovo, { apri: 'Scegli questa' }); await new Promise(r => setTimeout(r, 0));
  m.fogli[0].querySelector('#cf-si').onclick(); assert.equal((await p).riga.id, 'n1');
  m = mondo(); p = m.ctx.salvaNomeNuovo(nuovo, { apri: 'Scegli questa' }); await new Promise(r => setTimeout(r, 0));
  m.fogli[0].querySelector('#cf-no').onclick(); assert.deepEqual({ ...(await p) }, { annullato: true }); assert.ok(!m.fatti.some(f => f.startsWith('inserito')));
});
prova('Senza tasto (Benvenuto): la domanda di sempre, ora con il perché', async () => {
  const { ctx, fatti } = mondo('salva');
  const r = await ctx.salvaNomeNuovo(nuovo);
  assert.equal(r.riga.id, 'n1');
  assert.equal(fatti[0], 'conferma: Attenzione: tra i tuoi nomi c\'è già Pina Finta · +39 333 1234567 (stesso numero, nome diverso).');
});
prova('Nessun doppione: salva subito, senza domande', async () => {
  const { ctx, fatti } = mondo();
  const r = await ctx.salvaNomeNuovo({ ...nuovo, nome: 'Altra Persona', telefono: '+39 333 7654321' });
  assert.equal(r.riga.id, 'n1'); assert.deepEqual(fatti, ['inserito Altra Persona']);
});
prova('Il modulo: «Scegli questa» per l\'appuntamento, «Apri la scheda» altrimenti; scelto il doppione chiude e va lì', () => {
  assert.match(PL, /salvaNomeNuovo\(riga, \{ apri: poi\.salvato \? 'Scegli questa' : 'Apri la scheda' \}\)/);
  const b = tra('if (esito.esistente) {', 'if (esito.annullato)');
  assert.match(b, /chiudi\(\);/); assert.match(b, /if \(poi\.salvato\) return poi\.salvato\(gia\);/); assert.match(b, /return apriContattoDa\(gia\.id/);
});

(async () => {
  for (const [n, f] of prove) { try { await f(); ok++; } catch (e) { console.log('FALLITA:', n, '\n', e.message); process.exitCode = 1; } }
  console.log(`${ok}/${prove.length} prove ok`);
})();
