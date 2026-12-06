// Prova della nota Pagine 244 (Ignazio 06/12/2026, «A»: prime linee con i nomi): il prompt Partner «Verso il prossimo livello».
// Il conto dei livelli su un partner_id qualsiasi (MB21Check.livelliDelPartner, lo stesso del Check), i pezzi del prompt (MB21Lista.testiLivello),
// la migrazione 20261206221330 e i collegamenti nella pagina. Dati finti. Uso: node tools/banco/prova_livello_244.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const C = require('../../check.js'), L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const mig = leggi('supabase/migrations/20261206221330_prompt_verso_livello.sql');
const pag = leggi('pagina-lista.js'), idx = leggi('index.html');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };

// Un partner finto senza app (P1) con tre prime linee e due persone sotto la prima; dicembre 2026
const squadra = [
  { partner_id: 'SU', sponsor_id: null, nome: 'SOPRA, FINTO', data_ingresso: '2024-01-10' },
  { partner_id: 'P1', sponsor_id: 'SU', nome: 'FINTO, MARCO', data_ingresso: '2025-09-01' },
  { partner_id: 'A', sponsor_id: 'P1', nome: 'FINTA, LINEA A', data_ingresso: '2026-02-01' },
  { partner_id: 'B', sponsor_id: 'P1', nome: 'FINTA, LINEA B', data_ingresso: '2026-05-01' },
  { partner_id: 'C', sponsor_id: 'P1', nome: 'FINTA, LINEA C', data_ingresso: '2026-12-02' },
  { partner_id: 'A1', sponsor_id: 'A', nome: 'FINTO, SOTTO UNO', data_ingresso: '2026-10-01' },
  { partner_id: 'A2', sponsor_id: 'A', nome: 'FINTO, SOTTO DUE', data_ingresso: '2026-11-15' },
  { partner_id: 'X', sponsor_id: 'SU', nome: 'FINTO, ALTRO RAMO', data_ingresso: '2026-12-01' },   // non è nel suo ramo
];
const v = (partner_id, mese, vpp, vpg, bonus, al, dim) => ({ partner_id, mese, vpp, vpg, bonus, al_livello_successivo: al, dimensioni_gruppo: dim ?? null });
const volumi = [
  v('P1', 202609, 140, 680, 6, 520), v('P1', 202610, 150, 760, 6, 440), v('P1', 202611, 120, 640, 6, 560), v('P1', 202612, 60, 640, 6, 560, 16),
  v('A', 202612, 210, 510, 6, 90), v('B', 202612, 100, 100, 3, 100), v('C', 202612, 0, 0, 0, 200), v('X', 202612, 300, 300, 3, 300),
];
const segni = { cep: 4, bbs: 7, wes: 10 };

prova('livelliDelPartner: funziona su un partner_id senza app, con il conto del Check (prime linee, iscritti del ramo, totale, segni)', () => {
  const lv = C.livelliDelPartner({ pid: 'P1', mese: 202612, squadra, volumi, segni, pm: null });
  assert.equal(lv.mese, 202612);
  assert.equal(lv.noto, true);
  assert.deepEqual(lv.primeLinee.map(x => x.nome), ['Linea A Finta', 'Linea B Finta', 'Linea C Finta']);
  const lc = lv.righe.find(r => r.chiave === 'lc'), voce = k => lc.voci.find(x => x.chiave === k);
  assert.equal(voce('primeLinee').stato, '3 su 5');
  assert.equal(voce('iscritti').stato, '1 su 5');          // C è entrata a dicembre; X (altro ramo) non conta
  assert.equal(voce('totale').stato, '16 su 15'); assert.equal(voce('totale').fatto, true);
  assert.equal(voce('cep').stato, '4 su 5'); assert.equal(voce('wes').fatto, true);
  assert.equal(voce('planner').stato, 'non lo so');        // senza Piani Marketing del ramo
  assert.equal(voce('lineeBonus').stato, '2 su 3');        // A al 6%, B al 3%
  assert.equal(lv.doveSei, null);
});

prova('livelliDelPartner: senza file Amway → null; senza i volumi del mese il livello non è noto', () => {
  assert.equal(C.livelliDelPartner({ pid: 'P1', mese: 202612, squadra: null, volumi }), null);
  assert.equal(C.livelliDelPartner({ pid: null, mese: 202612, squadra, volumi }), null);
  assert.equal(C.livelliDelPartner({ pid: 'P1', mese: 202701, squadra, volumi }).noto, false);
});

prova('Il Check usa la stessa funzione (livelliCheck → MB21Check.livelliDelPartner), senza un conto suo', () => {
  const corpo = idx.slice(idx.indexOf('function livelliCheck('), idx.indexOf('\n}\n', idx.indexOf('function livelliCheck(')));
  assert.match(corpo, /MB21Check\.livelliDelPartner\(\{ pid, mese, squadra: CK\.amway\.squadra, volumi: CK\.amway\.volumi, segni, pm: CK\.pm/);
  assert.doesNotMatch(corpo, /MB21Check\.livelli\(|mesi21|ramoDi/);
  assert.match(corpo, /lv\.segnaLc = ST\.utente\.ruolo === 'Admin'/);
});

prova('testiLivello: storico 12 mesi, livello, Segni Vitali del prossimo livello (fatte, mancano, non note) e prime linee col nome', () => {
  const lv = C.livelliDelPartner({ pid: 'P1', mese: 202612, squadra, volumi, segni, pm: null });
  const t = L.testiLivello({ volumi: volumi.filter(x => x.partner_id === 'P1'), lv, oggi: '2026-12-06' });
  assert.equal(t.storico, 'set 2026: 140 VPP · 680 VPG · 6%; ott 2026: 150 VPP · 760 VPG · 6%; nov 2026: 120 VPP · 640 VPG · 6%; dic 2026 (fino a oggi): 60 VPP · 640 VPG · 6%');
  assert.equal(t.livello, 'nessun livello dei Segni Vitali per ora (il primo è il Leaders Club)');
  assert.match(t.segni_vitali, /^Leaders Club, dicembre 2026: 2 voci fatte su 9\. Fatte: Totale gruppo 16 su 15, Biglietti WES 10 su 10\. Mancano: /);
  assert.match(t.segni_vitali, /Bonus attività 6% su 9%/);
  assert.match(t.segni_vitali, /Prime linee 3 su 5/);
  assert.match(t.segni_vitali, /Non note: 15 Planner/);
  assert.match(t.segni_vitali, /Al 9% mancano 560 VP/);
  assert.doesNotMatch(t.segni_vitali, /passi sopra/);   // i passi sono quelli del Check, non del prompt
  assert.equal(t.prime_linee, 'Linea A Finta (6%, 210 VPP, 90 VP al 9%); Linea B Finta (3%, 100 VPP, 100 VP al 6%); Linea C Finta (0%, 0 VPP, 200 VP al 3%)');
});

prova('testiLivello: lo storico tiene solo gli ultimi 12 mesi; senza livelli i tre pezzi restano vuoti (a Claude «non noto»)', () => {
  const tanti = [];
  for (let m = 202501; m <= 202612; m = m % 100 === 12 ? m + 89 : m + 1) tanti.push(v('P1', m, 100, 200, 3, 400));
  const t = L.testiLivello({ volumi: tanti, lv: null, oggi: '2026-12-06' });
  assert.equal(t.storico.split('; ').length, 12);
  assert.match(t.storico, /^gen 2026: /);
  assert.deepEqual([t.livello, t.segni_vitali, t.prime_linee], ['', '', '']);
  assert.equal(L.testiLivello({ volumi: [], lv: null, oggi: '2026-12-06' }).storico, '');
});

prova('Il prompt compilato: nessun segnaposto rimasto; il dato che manca diventa «non noto»; «Il suo obiettivo» è il campo della tendina', () => {
  const testo = mig.match(/\$t\$([\s\S]*?)\$t\$/)[1];
  const { marcato, campi } = L.campiPrompt(testo);
  assert.deepEqual(campi, [{ n: 0, campo: 'Il suo obiettivo' }]);
  const lv = C.livelliDelPartner({ pid: 'P1', mese: 202612, squadra, volumi, segni, pm: null });
  const dati = { ...L.datiPrompt({ nome: 'Marco Finto', partner: squadra[1], volumi: volumi.filter(x => x.partner_id === 'P1'), azioni: [], oggi: '2026-12-06',
    adesso: '2026-12-06T21:00:00Z', contatto: { sesso: 'M', note: 'Aspetta un bambino a febbraio' } }), ...L.testiLivello({ volumi: volumi.filter(x => x.partner_id === 'P1'), lv, oggi: '2026-12-06' }) };
  const fuori = L.riempiPrompt(L.compilaPrompt(marcato, dati), [L.valoreCampo(['Leaders Club'], '')]);
  assert.doesNotMatch(fuori, /\{\{|\}\}/);
  assert.match(fuori, /per aiutarlo a salire/);
  assert.match(fuori, /Partner: Marco Finto — uomo — nel gruppo dal 01\/09\/2025\n/);   // la data, uguale per lei e per lui
  assert.match(fuori, /4\) cosa dire a lui: /);
  assert.match(fuori, /Le sue prime linee: Linea A Finta \(6%/);
  assert.match(fuori, /Il suo obiettivo: Leaders Club/);
  // senza file Amway: «non noto»
  const senza = { ...dati, ...L.testiLivello({ volumi: [], lv: null, oggi: '2026-12-06' }) };
  const nn = L.nonNoto(L.riempiPrompt(L.compilaPrompt(marcato, senza), []));
  assert.match(nn, /Livello raggiunto: non noto/);
  assert.match(nn, /Le sue prime linee: non noto/);
  assert.match(nn, /Il suo obiettivo: non noto/);
});

prova('Materiale N21: temi Obiettivi, Duplicazione, Costanza, Leadership e categorie Piano Marketing, Creare volume, Persone, Sistema', () => {
  assert.deepEqual(L.TEMI_PROMPT.verso_livello, { temi: ['Obiettivi', 'Duplicazione', 'Costanza', 'Leadership'], bsm: ['Piano Marketing', 'Creare volume', 'Persone', 'Sistema'] });
  const righe = [
    { id: '1', plat: 'x', oratore: 'Oratore Finto', titolo: 'Traccia sugli obiettivi', temi: ['Obiettivi', 'Costanza'], bsm: 'Piano Marketing', aggiornata_il: '2026-12-01' },
    { id: '2', plat: 'x', oratore: 'Oratore Finto', titolo: 'Traccia sui contatti', temi: ['Contatti'], bsm: 'Lista e Contatti', aggiornata_il: '2026-12-01' },
    { id: '3', plat: 'x', oratore: 'Altro Finto', titolo: 'Traccia sulla duplicazione', temi: ['Duplicazione'], bsm: 'Avvio', aggiornata_il: '2026-11-01' },
  ];
  assert.deepEqual(L.scegliPlat(righe, 'verso_livello', false).map(r => r.id), ['1', '3']);
});

prova('La migrazione: una riga nuova Partner e 8 voci; gli altri prompt non si toccano; niente drop né delete', () => {
  assert.match(mig, /insert into public\.prompt_templates \(codice, titolo, categoria, ordine, testo\) values\n\('verso_livello', 'Verso il prossimo livello', 'Partner', 50,/);
  assert.match(mig, /on conflict \(codice\) do nothing;/);
  const voci = [...mig.matchAll(/\('verso_livello', 'Il suo obiettivo', '([^']+)', (\d+)\)/g)].map(m => m[1]);
  assert.equal(voci.length, 8);
  assert.ok(voci.includes('Leaders Club') && voci.includes('Platino'));
  const codice = mig.split('\n').filter(r => !r.trimStart().startsWith('--')).join('\n');
  assert.doesNotMatch(codice, /drop |delete |update |alter /i);
  for (const s of ['{{storico}}', '{{livello}}', '{{segni_vitali}}', '{{prime_linee}}']) assert.ok(mig.includes(s));
  assert.doesNotMatch(mig, /compra|abbonati|devi /i);   // consigli, mai ordini
});

prova('La pagina: i pezzi del livello si leggono solo per «Verso il prossimo livello», col conto del Check sul partner della scheda', () => {
  assert.match(pag, /if \(scelta\.voce\.codice === 'verso_livello'\) dati = \{ \.\.\.dati, \.\.\.await livelloPromptDi\(c\) \};/);
  const corpo = pag.slice(pag.indexOf('async function livelloPromptDi('), pag.indexOf('\n}\n', pag.indexOf('async function livelloPromptDi(')));
  assert.match(corpo, /MB21Check\.livelliDelPartner\(\{ pid: a\.p\.partner_id/);
  assert.match(corpo, /supa\.rpc\('pm_del_ramo', \{ da: inizio \}\)/);
  assert.match(corpo, /MB21Mappa\.segniAl\(g, a\.p\.partner_id, oggi/);
  assert.match(pag, /LS\.promptDati = \{ id: c\.id, dati, amway: PROMPT_AMWAY \}/);
});

console.log(`${ok} prove superate`);
