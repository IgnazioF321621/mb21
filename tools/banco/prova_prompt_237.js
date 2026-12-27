// Prova della nota Pagine 237 (Ignazio 05/12/2026, «si va bene» alla proposta): i 4 prompt Partner più chiari. «Oggi è il …», lei/lui dal Sesso,
// chi è ({{persona}}), il massimo con il mese, il traguardo con il mese e VPP/VPG per esteso, i fatti concreti dai dati, la nota della scheda,
// da quanto è entrato. Dati finti. Uso: node tools/banco/prova_prompt_237.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);

const partner = { partner_id: 'A2', sponsor_id: 'A1', nome: 'FINTA, PERSONA', data_ingresso: '2026-03-01' };
const volumi = [
  { mese: 202609, vpp: 160, vpg: 400, bonus: 6, al_livello_successivo: 200 },
  { mese: 202610, vpp: 90, vpg: 900, bonus: 9, al_livello_successivo: 100 },
  { mese: 202611, vpp: 40, vpg: 500, bonus: 6, al_livello_successivo: 300 },
  { mese: 202612, vpp: 20, vpg: 150, bonus: 3, al_livello_successivo: 450 },
];
const azioni = [{ tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'Fatto', completata: true, inizio: '2026-11-18T18:00:00Z', punti: [{ t: 'fissare 2 PM' }] }];
const base = { nome: 'Persona Finta', partner, sponsor: 'Sponsor Finto', volumi, azioni, traguardo: null, generazione: 1,
  oggi: '2026-12-05', adesso: '2026-12-05T10:00:00Z', contatto: { sesso: 'F', note: '  Ama la montagna, due figli  ' } };

prova('Oggi, genere e chi è: donna/uomo/vuoto, con la linea', () => {
  const d = L.datiPrompt(base);
  assert.equal(d.oggi, '05/12/2026'); assert.equal(d.lui_lei, 'lei'); assert.equal(d.o_a, 'a');
  assert.equal(d.persona, 'donna, 1ª linea');
  const m = L.datiPrompt({ ...base, contatto: { sesso: 'M' } });
  assert.equal(m.persona, 'uomo, 1ª linea'); assert.equal(m.lui_lei, 'lui');
  const v = L.datiPrompt({ ...base, contatto: undefined, generazione: null });
  assert.equal(v.persona, ''); assert.equal(v.lui_lei, 'lui o lei'); assert.equal(v.o_a, 'o/a'); assert.equal(v.note_scheda, '');
});

prova('Il massimo con il mese in cui l\'ha raggiunto (a pari valore il più recente)', () => {
  assert.equal(L.datiPrompt(base).ruolo, 'Bonus 9% (ottobre 2026) · 160 VPP (settembre 2026)');
  const pari = L.datiPrompt({ ...base, volumi: [{ mese: 202610, vpp: 100, bonus: 6 }, { mese: 202611, vpp: 100, bonus: 6 }] });
  assert.equal(pari.ruolo, 'Bonus 6% (novembre 2026) · 100 VPP (novembre 2026)');
});

prova('Il traguardo: con il mese e «100 VPP nel mese (volume personale)»; senza traguardo i VPG al prossimo scaglione del bonus', () => {
  const t = L.datiPrompt({ ...base, traguardo: { nome: 'Leader 1° livello', mancano: ['arrivare a 100 VP', 'il biglietto WES'], mese: '2026-12-01' } });
  assert.equal(t.target, 'Leader 1° livello (dicembre 2026): mancano 100 VPP nel mese (volume personale), il biglietto WES');
  assert.equal(L.datiPrompt(base).target, 'mancano 450 VPG (volume di gruppo) al prossimo scaglione del bonus (dicembre 2026)');
  assert.equal(L.datiPrompt({ ...base, traguardo: { nome: 'Leaders Club', mancano: [] } }).target, 'Leaders Club (dicembre 2026)');
});

prova('Risultati: il mese in corso è «fino a oggi»', () => {
  assert.match(L.datiPrompt(base).report, /^Dicembre 2026 \(fino a oggi\): 20 VPP · 150 VPG · Bonus 3%; Novembre 2026: 40 VPP/);
});

prova('I fatti concreti: ultimo contatto con me e mesi di fila sotto i 100 VPP (almeno 2, il mese in corso non conta)', () => {
  assert.equal(L.datiPrompt(base).fatti, "l'ultimo contatto con me è del 18/11/2026 (Telefonata), 17 giorni fa; 2 mesi di fila sotto i 100 VPP");
  const una = L.datiPrompt({ ...base, azioni: [], volumi: volumi.filter(v => v.mese !== 202610) });
  assert.equal(una.fatti, 'nessun contatto con me registrato');   // novembre sotto, settembre sopra: 1 mese solo
  const ieri = L.datiPrompt({ ...base, azioni: [{ tipo_azione: 'Follow-up', completata: true, inizio: '2026-12-04T10:00:00Z' }] });
  assert.match(ieri.fatti, /^l'ultimo contatto con me è del 04\/12\/2026 \(Follow-up\), ieri/);
});

prova('Nota della scheda e da quanto è entrato', () => {
  const d = L.datiPrompt(base);
  assert.equal(d.note_scheda, 'Ama la montagna, due figli');
  assert.equal(d.da_quanto, 'entrato da 9 mesi'); assert.equal(d.data_ingresso, '01/03/2026');
  assert.equal(L.datiPrompt({ ...base, partner: null }).da_quanto, '');
});

const mig = leggi('supabase/migrations/20261205104800_prompt_partner_chiari.sql');
prova('La migrazione: solo update sui 4 prompt Partner, con controllo finale e «prima l\'app»', () => {
  const codice = mig.split('\n').filter(r => !r.startsWith('--')).join('\n');
  assert.doesNotMatch(codice, /\b(drop|alter|create|delete|insert|truncate)\b/i);
  assert.equal((codice.match(/^update public\.prompt_templates/gm) || []).length, 4);
  for (const k of ['agenda_1a1', 'feedback', 'piano_30_60_90', 'follow_up']) assert.match(codice, new RegExp(`where codice = '${k}'`));
  assert.match(codice, /raise exception 'Nota 237: i prompt non sono come atteso'/);
  assert.match(mig, /PRIMA si pubblica l'app, POI si applica questa migrazione/);
  assert.match(mig, /prompt_ripristina/);
});

prova('I testi nuovi: ogni segnaposto lo riempie datiPrompt; al Copia resta «non noto» solo dove si scrive a mano', () => {
  const testi = [...mig.matchAll(/\$t\$([\s\S]*?)\$t\$\s*\n\s*where codice = '([a-z0-9_]+)'/g)].map(m => [m[2], m[1]]);
  assert.deepEqual(testi.map(t => t[0]), ['agenda_1a1', 'feedback', 'piano_30_60_90']);
  const d = L.datiPrompt(base);
  const manuali = { agenda_1a1: 1, feedback: 3, piano_30_60_90: 2 };
  for (const [k, testo] of testi) {
    assert.ok(testo.startsWith('Oggi è il {{oggi}}.\n'), k);
    for (const [, s] of testo.matchAll(/\{\{([a-z_]+)\}\}/g)) assert.ok(s in d, k + ': segnaposto senza dato: ' + s);
    const fuori = L.compilaPrompt(testo, d);
    assert.doesNotMatch(fuori, /\{\{/);
    assert.equal((fuori.match(/\[DA COMPILARE\]/g) || []).length, manuali[k], k);
    assert.equal((L.nonNoto(fuori).match(/non noto/g) || []).length, manuali[k] + 1, k);   // + la frase finale «Dove c'è «non noto»»
    assert.doesNotMatch(testo, /livello\/ruolo|Massimo raggiunto|\[DA COMPILARE, /);
  }
  const p1 = L.compilaPrompt(testi[0][1], d);
  assert.match(p1, /^Oggi è il 05\/12\/2026\.\n/);
  assert.match(p1, /Partner: Persona Finta — donna, 1ª linea\nIl massimo che ha raggiunto: Bonus 9% \(ottobre 2026\) · 160 VPP \(settembre 2026\)/);
  assert.match(p1, /Una cosa personale di lei \(famiglia, passioni, un momento importante\): Ama la montagna, due figli/);
  // follow_up: solo la data in testa e «per {{lui_lei}}», [DA INCOLLARE] resta
  assert.match(mig, /replace\(testo, 'Scrivi un messaggio con:', 'Scrivi un messaggio per \{\{lui_lei\}\} con:'\)/);
  assert.ok('data_call' in d && 'lui_lei' in d);
});

const pag = leggi('pagina-lista.js');
prova('La scheda Partner legge anche sesso e nota e li passa a datiPrompt', () => {
  assert.match(pag, /select\('codice_amway, sesso, note, lavoro, compleanno, quello_che_so'\)/);   // nota 253: anche «Quello che so»
  assert.match(pag, /const contatto = \{ \.\.\.c, sesso: sch\.data \? sch\.data\.sesso : null, note: /);   // nota 249: con la riga della Lista, per datiRelazione
  assert.match(pag, /oggi, adesso, contatto: x \}\), \.\.\.MB21Lista\.datiRelazione\(/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
