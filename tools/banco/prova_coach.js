// Prova del coach che parla (coach.js, cantiere 42): quale chat si apre, come si monta, cosa si salva.
// I messaggi veri stanno nell'archivio privato: qui si usa una batteria finta, con la stessa forma.
// Uso: node tools/banco/prova_coach.js
const assert = require('node:assert/strict');
const C = require('../../coach.js');

let ok = 0;
let coda = Promise.resolve();   // le prove una dopo l'altra, anche quelle che aspettano (la carta del Training)
function prova(nome, fn) { coda = coda.then(async () => { await fn(); ok++; console.log('OK  ' + nome); }); }
// pagina-coach.js vero; nota 093 (Ignazio 27/10): il coach è spento (COACH_ACCESO = false), le prove di prima lo riaccendono per controllare che funzioni ancora
const PAGINA_COACH = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../pagina-coach.js'), 'utf8');
const coachAcceso = () => { assert.equal(PAGINA_COACH.split('\nconst COACH_ACCESO = false;\n').length, 2); return PAGINA_COACH.replace('\nconst COACH_ACCESO = false;\n', '\nconst COACH_ACCESO = true;\n'); };

const B = {
  situazione: 'telefonata',
  esiti: ['PM Fissato', 'Riconnessione', 'No Interesse'],
  reazione: {
    'PM Fissato': [[{ c: 'Ottimo, {io}! Piano con {chi}.' }], [{ c: '{io}, missione compiuta con {chi}.' }]],
    'Riconnessione': [[{ c: 'Bella telefonata con {chi}.' }]],
    'No Interesse': [[{ c: 'Un no pesa, {io}.' }]],
  },
  domanda_obiezione: { c: '{chi} ti ha fatto domande?', nessuna: 'Nessuna', altro: 'Altro', avanti: 'Avanti' },
  senza_obiezione: ['Riconnessione'],
  obiezioni: {
    'Non ho tempo': { passi: [{ c: 'Tu cosa hai detto?' }, { salva: 'risposta', chiedi: [['Ho insistito', [{ c: 'Meglio un caffè.' }]], ['Caffè', []]] }],
      frase: 'Proporre un caffè', manuale: 'pagina 13' },
    'È Amway?': { passi: [{ c: 'Come hai risposto?' }, { salva: 'risposta', chiedi: [['Ho chiesto perché', []]] }], frase: 'Rispondere con una domanda', manuale: 'pagina 14' },
  },
  altro: { passi: [{ c: 'Cosa ti ha chiesto?' }, { scrivi: 'Per esempio…', salta: 'Lascio stare', salva: 'altro' }], frase: 'Fissare e basta', manuale: 'pagina 13 (tutte)' },
  nessuna: { 'PM Fissato': [{ c: 'Invito chiaro.' }] },
  extra: { 'No Interesse': [{ c: 'Chiedi il permesso di risentirvi.' }] },
  prossima: { c: 'Cosa farai la prossima volta?', frasi: { 'PM Fissato': ['Confermare il giorno prima'], 'Riconnessione': ['Risentire {chi}'] },
    poi: { 'PM Fissato': 'Ottima scelta: segnata.', 'Riconnessione': 'Bene: segnata.' } },
  bussola: { 'PM Fissato': { c: 'Massimo Bini dice spesso: telefonate.', fonte: ['un CEP', false] } },
  manuale: { 'PM Fissato': 'pagina 15' },
};
const nomi = { io: 'Fiammetta', chi: 'Anna' };

prova('Quale chat: la telefonata, solo se ci hai parlato; Partner e Clienti con i loro messaggi; PM e Follow Up dopo il risultato (e Rimandato, No Show); Consulenza e Appuntamento', () => {
  assert.equal(C.situazione('Contatto', 'Telefonata', 'Prospect', 'PM Fissato'), 'telefonata');
  assert.equal(C.situazione('Contatto', undefined, undefined, 'Richiamare'), 'telefonata');          // dalla coda, Referral o senza categoria
  assert.equal(C.situazione('Contatto', 'Telefonata', 'Ex Partner/Cliente', 'No Interesse'), 'telefonata');
  assert.equal(C.situazione('Contatto', 'Telefonata', 'Partner', 'Richiamare'), 'telefonata_partner');
  assert.equal(C.situazione('Contatto', undefined, 'Cliente', 'Ordine'), 'telefonata_cliente');
  for (const e of ['No Risposta', 'Telefono spento', null]) for (const cat of ['Prospect', 'Partner', 'Cliente']) assert.equal(C.situazione('Contatto', 'Telefonata', cat, e), null);
  for (const m of ['Messaggio', 'Presenza']) assert.equal(C.situazione('Contatto', m, 'Prospect', 'PM Fissato'), null);
  // Piano Marketing e Follow Up: dopo il risultato del «Com'è andata?», per ogni categoria; non dopo «Fatto» (Presentazione), Rimandato, No Show
  for (const e of ['Iscrizione', 'Dare Seguito', 'Prodotti', 'No BuonFine']) assert.equal(C.situazione('Piano Marketing', 'PM 1a1', 'Prospect', e), 'piano_marketing');
  for (const e of ['Iscrizione', 'Ulteriore Follow Up', 'Prodotti', 'No BuonFine']) assert.equal(C.situazione('Follow Up', null, 'Partner', e), 'follow_up');
  for (const t of ['Piano Marketing', 'Follow Up']) for (const e of ['Presentazione', 'Fatto', null]) assert.equal(C.situazione(t, null, 'Prospect', e), null);
  // Rimandato e No Show di PM e Follow Up: una chat sola, per ogni categoria; negli altri tipi non esistono
  for (const t of ['Piano Marketing', 'Follow Up']) for (const e of ['Rimandato', 'No Show']) assert.equal(C.situazione(t, 'PM 1a1', 'Partner', e), 'non_avvenuto');
  for (const t of ['Appuntamento', 'Consulenza PRD']) assert.equal(C.situazione(t, null, 'Partner', 'No Show'), null);
  assert.equal(C.situazione('Follow Up', null, 'Prospect', 'Dare Seguito'), null);   // «Dare Seguito» è un risultato del PM
  // Appuntamento con un Partner: dopo un esito del suo tipo; gli esiti vecchi di Glide niente
  for (const [m, e] of [['Avvio', 'Lista nomi'], ['Avvio', 'OrdineStart'], ['Counseling', 'c/Upline'], ['Lista/Contatti', 'Telefonate'], ['Meeting/Evento', 'Incontro N21'], ['Ordine', 'VP Personali']])
    assert.equal(C.situazione('Appuntamento', m, 'Partner', e), 'appuntamento_partner');
  assert.equal(C.situazione('Appuntamento', 'Counseling', 'Ex Partner/Cliente', 'c/Downline'), 'appuntamento_partner');   // la categoria non conta
  for (const [m, e] of [['Avvio', 'Prodotti'], ['Ordine', 'Iscr+Ordine'], ['Counseling', 'Telefonate'], ['Team Meeting', null], [null, 'Lista nomi']])
    assert.equal(C.situazione('Appuntamento', m, 'Partner', e), null);
  // Consulenza prodotti: dopo Vendita o No Vendita, per ogni categoria e ogni tipo di consulenza
  for (const [m, cat, e] of [['Demo', 'Prospect', 'Vendita'], ['Riordino', 'Cliente', 'No Vendita'], [null, undefined, 'Vendita'], ['Presentazione', 'Ex Partner/Cliente', 'No Vendita']])
    assert.equal(C.situazione('Consulenza PRD', m, cat, e), 'consulenza');
  for (const e of ['Demo', 'Promo/Sconto', null]) assert.equal(C.situazione('Consulenza PRD', null, 'Cliente', e), null);   // gli esiti vecchi di Glide
  // stesso montatore per tutte; una situazione senza montatore: niente chat
  for (const sit of ['telefonata', 'telefonata_partner', 'telefonata_cliente', 'piano_marketing', 'follow_up', 'consulenza', 'appuntamento_partner', 'non_avvenuto']) assert.deepEqual(C.monta(sit, B, 'PM Fissato', nomi, 0), C.telefonata(B, 'PM Fissato', nomi, 0));
  assert.equal(C.monta('piano', B, 'PM Fissato', nomi, 0), null);
  // i partner salvano «freni» invece di «obiezioni»
  const Bp = { ...B, domanda_obiezione: { ...B.domanda_obiezione, salva: 'freni', nessuna: 'Niente' } };
  assert.equal(C.telefonata(Bp, 'PM Fissato', nomi, 0).find(p => p.piu).salva, 'freni');
});

prova('L\'imbuto: si parte dall\'esito (niente «com\'è andata?»), i nomi al loro posto, la variante cambia a ogni chat', () => {
  const t = C.telefonata(B, 'PM Fissato', nomi, 0);
  assert.deepEqual(t[0], { rif: ['manuale', 'pagina 15'] });                 // il manuale dell'esito va tra gli approfondimenti
  assert.equal(t[1].c, 'Ottimo, Fiammetta! Piano con Anna.');
  assert.equal(C.telefonata(B, 'PM Fissato', nomi, 1)[1].c, 'Fiammetta, missione compiuta con Anna.');
  assert.equal(C.telefonata(B, 'PM Fissato', nomi, 2)[1].c, t[1].c);
  assert.ok(C.telefonata(B, 'PM Fissato', nomi, -7));
  assert.equal(t[2].c, 'Anna ti ha fatto domande?');
  assert.equal(C.telefonata(B, 'Richiamare', nomi, 0), null);               // esito senza messaggi: nessuna chat
  assert.equal(C.telefonata(null, 'PM Fissato', nomi, 0), null);
  assert.equal(JSON.stringify(C.telefonata(B, 'PM Fissato', { io: '$&', chi: '$1' }, 0)).includes('Ottimo, $&! Piano con $1.'), true);   // nomi strani restano com'erano
  // le domande di prima (dopo un piano «cosa ha colpito di più»): dopo la reazione e prima delle obiezioni, uguali per ogni esito
  const Bprima = { ...B, prima: [{ c: 'Cosa ha colpito {chi}?' }, { salva: 'colpito', chiedi: [['Il reddito', []]] }] };
  assert.deepEqual(C.telefonata(Bprima, 'PM Fissato', nomi, 0).slice(1, 5).map(p => p.c || p.salva),
    ['Ottimo, Fiammetta! Piano con Anna.', 'Cosa ha colpito Anna?', 'colpito', 'Anna ti ha fatto domande?']);
  assert.equal(C.telefonata(Bprima, 'Riconnessione', nomi, 0)[1].c, 'Cosa ha colpito Anna?');
});

prova('Domande, dubbi, obiezioni: più scelte + «Altro» + «Nessuna»; ogni blocco porta la sua frase e il suo manuale', () => {
  const t = C.telefonata(B, 'PM Fissato', nomi, 0), piu = t.find(p => p.piu);
  assert.deepEqual(piu.piu.map(x => x[0]), ['Non ho tempo', 'È Amway?', 'Altro']);
  assert.equal(piu.salva, 'obiezioni');
  assert.deepEqual(piu.nessuna, ['Nessuna', [{ c: 'Invito chiaro.' }]]);
  const tempo = piu.piu[0][1];
  assert.deepEqual(tempo.slice(0, 2), [{ proponi: 'Proporre un caffè' }, { rif: ['manuale', 'pagina 13'] }]);
  assert.equal(tempo[3].obiezione, 'Non ho tempo');                          // la risposta si salva con il nome dell'obiezione
  assert.equal(tempo[3].salva, 'risposta');
  const altro = piu.piu[2][1];
  assert.equal(altro[0].proponi, 'Fissare e basta');
  assert.ok(altro.some(p => p.scrivi && p.salva === 'altro'));
  // Riconnessione: niente domanda sulle obiezioni; No Interesse senza «nessuna» sua: nessun fumetto, si va avanti
  assert.ok(!C.telefonata(B, 'Riconnessione', nomi, 0).some(p => p.piu));
  assert.deepEqual(C.telefonata(B, 'No Interesse', nomi, 0).find(p => p.piu).nessuna[1], []);
});

prova('La fine: l\'aiuto dell\'esito, la frase per la prossima volta da salvare, la frase per chiudere', () => {
  const t = C.telefonata(B, 'No Interesse', nomi, 0);
  const i = t.findIndex(p => p.c === 'Chiedi il permesso di risentirvi.');
  assert.ok(i > t.findIndex(p => p.piu));                                    // l'aiuto viene dopo le domande
  const frase = C.telefonata(B, 'Riconnessione', nomi, 0).find(p => p.frase);
  assert.deepEqual(frase, { frase: ['Risentire Anna'], poi: 'Bene: segnata.', salva: 'prossima' });
  assert.equal(C.telefonata(B, 'PM Fissato', nomi, 0).at(-1).c, 'Massimo Bini dice spesso: telefonate.');
});

prova('Cosa si salva: solo le risposte date, nell\'ordine; niente risposte = niente riflessione', () => {
  assert.equal(C.riflessioneDa([]), null);
  assert.equal(C.riflessioneDa(null), null);
  assert.equal(C.riflessioneDa([{ chiave: 'prossima', domanda: 'Cosa farai?', risposta: '  ' }, { chiave: 'obiezioni', domanda: 'D?', risposta: [] }]), null);
  const r = [
    { chiave: 'obiezioni', domanda: 'Anna ti ha fatto domande?', risposta: ['Non ho tempo', 'Altro'] },
    { chiave: 'risposta', domanda: 'Tu cosa hai detto?', risposta: 'Ho insistito', obiezione: 'Non ho tempo' },
    { chiave: 'altro', domanda: 'Cosa ti ha chiesto?', risposta: 'Quanto si guadagna?' },
    { chiave: 'prossima', domanda: 'Cosa farai la prossima volta?', risposta: 'Proporre un caffè' },
  ];
  assert.deepEqual(C.riflessioneDa(r), r);
  assert.notEqual(C.riflessioneDa(r)[0], r[0]);                              // copie, non gli stessi oggetti
});

prova('Il promemoria «Ti eri detto…»: per ogni contatto l\'ultima frase per la prossima volta, con le domande di quella volta', () => {
  const az = [
    { id: 'a1', contatto_id: 'anna', inizio: '2026-09-20T09:00:00+00:00', riflessione: [{ chiave: 'prossima', risposta: 'Frase vecchia' }] },
    { id: 'a2', contatto_id: 'anna', inizio: '2026-09-24T08:30:00+00:00', riflessione: [
      { chiave: 'obiezioni', risposta: ['Non ho tempo', 'Altro'] }, { chiave: 'risposta', obiezione: 'Non ho tempo', risposta: 'Ho insistito' },
      { chiave: 'altro', risposta: 'Quanto si guadagna?' }, { chiave: 'prossima', risposta: ' Proporre un caffè ' }] },
    { id: 'a3', contatto_id: 'anna', inizio: '2026-09-25T10:00:00+00:00', riflessione: [{ chiave: 'obiezioni', risposta: ['È Amway?'] }, { chiave: 'gestita', risposta: 'No' }] },   // dal coach corto: obiezione e «L'hai gestita?», senza frase
    { id: 'b1', contatto_id: 'luca', inizio: null, creato_il: '2026-09-23T20:00:00+00:00', riflessione: [{ chiave: 'obiezioni', risposta: ['Nessuna'] }, { chiave: 'prossima', risposta: 'Confermare il giorno prima' }] },
    { id: 'c1', contatto_id: 'bea', inizio: '2026-09-22T10:00:00+00:00', riflessione: [{ chiave: 'andata', risposta: 'Bene' }, { chiave: 'prossima', risposta: 'Dal foglietto' }] },
    { id: 'd1', contatto_id: 'dino', inizio: '2026-09-22T10:00:00+00:00', riflessione: [{ chiave: 'Tipo-1', risposta: 'chiavi vecchie del 23/09' }] },
  ];
  const r = C.ricordi(az);
  assert.deepEqual(r.anna, { frase: null, obiezioni: ['È Amway?'], daFreni: false, daRipassare: true, azione: 'a3', quando: '2026-09-25T10:00:00+00:00' });   // l'ultima chat decide
  assert.deepEqual(C.ricordi(az.filter(a => a.id !== 'a3')).anna, { frase: 'Proporre un caffè', obiezioni: ['Non ho tempo', '«Quanto si guadagna?»'], daFreni: false, daRipassare: false, azione: 'a2', quando: '2026-09-24T08:30:00+00:00' });
  assert.deepEqual(r.luca.obiezioni, []);                                    // «Nessuna» non si ripete
  assert.equal(C.ricordi([...az, { id: 'a4', contatto_id: 'anna', inizio: '2026-09-26T10:00:00+00:00', riflessione: [{ chiave: 'obiezioni', risposta: ['Nessuna'] }] }]).anna, null);   // l'ultima volta niente: le volte prima non tornano
  assert.equal(r.luca.frase, 'Confermare il giorno prima');                  // senza inizio vale la data di creazione
  assert.equal(r.bea.frase, 'Dal foglietto');                                 // anche le riflessioni del foglietto
  assert.equal(r.dino, undefined);
  assert.deepEqual(C.ricordi([]), {});
  assert.deepEqual(C.ricordi(null), {});
  assert.deepEqual(C.ricordi([{ id: 'x', contatto_id: 'y', riflessione: [{ chiave: 'obiezioni', risposta: ['Altro'] }, { chiave: 'prossima', risposta: 'Ok' }] }]).y.obiezioni, []);   // «Altro» senza riga: niente
  assert.deepEqual(C.ricordi([{ id: 'p', contatto_id: 'isa', riflessione: [{ chiave: 'freni', risposta: ['Poco tempo', 'Niente'] }, { chiave: 'prossima', risposta: 'Fare il punto sul Core' }] }]).isa.obiezioni, ['Poco tempo']);
  assert.equal(C.ricordi([{ id: 'p', contatto_id: 'isa', riflessione: [{ chiave: 'freni', risposta: ['Poco tempo'] }] }]).isa.daFreni, true);   // i freni dei partner si dicono diversamente   // i freni dei partner
});

// ── il coach corto dopo la telefonata (cantiere 48) ──
// Un piccolo «attore» che percorre i passi come il motore (chat): risponde con i tocchi dati, in ordine, e raccoglie fumetti e cosa si salva.
async function percorri(passi, tocchi) {
  const fum = [], salvati = [], proposte = [], rif = [], t = [...tocchi];
  async function recita(lista) {
    for (const p of lista) {
      if (p.rif) rif.push(p.rif[1]);
      if (p.proponi) proposte.push(p.proponi);
      if (p.c) fum.push(p.c);
      else if (p.dopo) await recita(await p.dopo());
      else if (p.chiedi) {
        const x = t.shift();
        const y = p.chiedi.find(z => z[0] === x);
        assert.ok(y, `il bottone «${x}» non c'è tra: ${p.chiedi.map(z => z[0]).join(' · ')}`);
        fum.push('> ' + x);
        if (y[2] !== null && p.salva) salvati.push({ chiave: p.salva, risposta: p.elenco && typeof (y[2] !== undefined ? y[2] : x) === 'string' ? [y[2] !== undefined ? y[2] : x] : (y[2] !== undefined ? y[2] : x) });
        await recita(y[1]);
      } else if (p.scrivi) { const x = t.shift(); fum.push('> ' + (x || p.salta)); if (x) { salvati.push({ chiave: p.salva, risposta: x }); if (p.poi) fum.push(p.poi); } }
      else if (p.frase) { const x = t.shift(); fum.push('> ' + x); if (p.salva) salvati.push({ chiave: p.salva, risposta: x }); if (p.poi) fum.push(p.poi); }
    }
  }
  await recita(passi);
  assert.deepEqual(t, [], 'tocchi non usati');
  return { fum, salvati, proposte, rif };
}
const MAZZI = [
  { percorso: { id: 'contattare', titolo: 'Contattare' }, carte: [
    { id: 'con-10', tipo: 'scena', obiezione: 'Di cosa si tratta?', versioni: [{ scena: 'Un amico ti chiede: di cosa si tratta?', risposte: ['Gli dico che voglio spiegarglielo di persona'] }] },
    { id: 'con-21', tipo: 'scena', obiezione: 'Non ho tempo', perche: 'Il manuale lo usa a favore.', versioni: [{ scena: '«Non ho tempo.»', risposte: ['«Ti capisco: è proprio per questo che ti ho chiamato.» E propongo un caffè'] }] },
    { id: 'con-22', tipo: 'frase', obiezione: 'Non ho tempo', davanti: 'x', dietro: 'y' }] },
  { percorso: { id: 'clienti', titolo: 'I clienti' }, carte: [
    { id: 'cl-15', tipo: 'scena', obiezione: 'Non ne ho bisogno', situazioni: ['consulenza', 'telefonata_cliente'], versioni: [{ scena: '«Non ne ho bisogno.»', risposte: ['Gli chiedo cosa usa adesso e come si trova'] }] }] },
];
const carta = sits => async ob => C.cartaDi(MAZZI, ob, sits);

prova('La carta del Training per un\'obiezione: la scena giusta per quella chat, mai una frase o un vero/falso', () => {
  assert.deepEqual(C.cartaDi(MAZZI, 'Non ho tempo', ['telefonata']), { id: 'con-21', scena: '«Non ho tempo.»', giusta: '«Ti capisco: è proprio per questo che ti ho chiamato.» E propongo un caffè', perche: 'Il manuale lo usa a favore.', percorso: 'Contattare' });
  assert.equal(C.cartaDi(MAZZI, 'Non ne ho bisogno', ['telefonata']), null);                          // è dei clienti
  assert.equal(C.cartaDi(MAZZI, 'Non ne ho bisogno', ['telefonata_cliente']).id, 'cl-15');
  assert.equal(C.cartaDi(MAZZI, 'Non ne ho bisogno', ['telefonata', 'consulenza']).id, 'cl-15');       // Prospect chiamato per una consulenza prodotti
  assert.equal(C.cartaDi(MAZZI, 'Non esiste', ['telefonata']), null);
  assert.equal(C.cartaDi(null, 'Non ho tempo', ['telefonata']), null);
});

prova('Coach corto: Riconnessione un fumetto solo, niente chat; No Interesse chiede l\'obiezione come gli altri esiti (01/10: «così ce lo ritroviamo segnato»)', async () => {
  const rel = C.corta(B, 'Riconnessione', nomi, 0, {});
  assert.deepEqual(rel.map(p => p.c), ['Bella telefonata con Anna.']);
  const B2 = { ...B, reazione: { ...B.reazione, 'No Interesse': [[{ c: 'Un no pesa, {io}, ma non è un no a te.' }, { c: 'Seconda riga.' }]] }, nessuna: { 'No Interesse': [{ c: 'Solo un no.' }] } };
  const ni = C.corta(B2, 'No Interesse', nomi, 0, {});
  assert.equal(ni[0].c, 'Un no pesa, Fiammetta, ma non è un no a te. Anna ti ha fatto domande?');           // la reazione e la domanda in un fumetto solo
  const r = await percorri(ni, ['Non ho tempo']);
  assert.deepEqual(r.salvati, [{ chiave: 'obiezioni', risposta: ['Non ho tempo'] }]);                        // l'obiezione si segna
  assert.equal(C.corta(B, 'Sconosciuto', nomi, 0, {}), null);
  assert.equal(C.corta(null, 'PM Fissato', nomi, 0, {}), null);
  // nota Azioni 085 (Ignazio 11/12, scelta B): «Riconnessione» con Partner e Clienti senza frasi nella loro batteria → niente chat (nessun fumetto vuoto)
  assert.equal(C.situazione('Contatto', 'Telefonata', 'Partner', 'Riconnessione'), 'telefonata_partner');
  assert.equal(C.corta({ ...B, reazione: { Richiamare: B.reazione.Richiamare || [[{ c: 'x' }]] } }, 'Riconnessione', nomi, 0, { sit: 'telefonata_partner' }), null);
  assert.equal(C.monta('telefonata_cliente', { ...B, reazione: {} }, 'Riconnessione', nomi, 0, {}), null);
});

prova('Coach corto, incontro fissato: un tocco sull\'obiezione e solo dove ripassarla (tolti «l\'hai superata» e la risposta del manuale, 01/10; «Ripassa» anche qui, 02/10)', async () => {
  const passi = C.corta(B, 'PM Fissato', nomi, 0, { carta: carta(['telefonata']) });
  const r = await percorri(passi, ['Non ho tempo']);
  assert.equal(r.fum[0], 'Ottimo, Fiammetta! Piano con Anna. Anna ti ha fatto domande?');   // reazione e domanda in un fumetto solo (01/10)
  assert.ok(!r.fum.some(f => /superata|Se torna fuori|manuale|gestita|prossima volta/.test(f)));
  assert.deepEqual(r.fum.filter(f => !f.startsWith('>')).slice(-1), ['La ritrovi in «Ripassa», nel Training, quando vuoi.']);   // solo dove ripassare (02/10)
  assert.deepEqual(r.salvati, [{ chiave: 'obiezioni', risposta: ['Non ho tempo'] }]);                 // un elenco, come il Training se lo aspetta
  assert.deepEqual(r.rif, []);                                                                        // niente «Per approfondire»
  const nessuna = await percorri(passi, ['Nessuna']);
  assert.deepEqual(nessuna.salvati, [{ chiave: 'obiezioni', risposta: ['Nessuna'] }]);
  assert.ok(nessuna.fum.includes('Invito chiaro.'));                                                   // la risposta del coach a «Nessuna» (la prima riga)
});

prova('Coach corto, da richiamare: un tocco sull\'obiezione e basta; il coach dice che la ritrovi in «Ripassa»', async () => {
  const B2 = { ...B, esiti: [...B.esiti, 'Richiamare'], reazione: { ...B.reazione, Richiamare: [[{ c: 'Un richiamo è una porta aperta.' }]] } };
  const passi = C.corta(B2, 'Richiamare', nomi, 0, { carta: carta(['telefonata']) });
  const r = await percorri(passi, ['Non ho tempo']);
  assert.deepEqual(r.fum.filter(f => !f.startsWith('>')).slice(-1), ['La ritrovi in «Ripassa», nel Training, quando vuoi.']);
  assert.ok(!r.fum.some(f => /gestita|Cosa farai|La risposta del manuale/.test(f)));               // tolti il 01/10: un tocco solo
  assert.deepEqual(r.salvati.map(x => x.chiave), ['obiezioni']);
  // senza carta per quell'obiezione (o senza rete): nessuna frase in più
  const senza = await percorri(C.corta(B2, 'Richiamare', nomi, 0, {}), ['Non ho tempo']);
  assert.ok(!senza.fum.some(f => f.includes('Ripassa')));
  // «Altro»: si scrive una riga (facoltativa)
  const altro = await percorri(passi, ['Altro', 'Quanto si guadagna?']);
  assert.deepEqual(altro.salvati.map(x => x.chiave), ['obiezioni', 'altro']);
});

prova('Coach corto con memoria: «L\'altra volta Anna diceva…»; «Sì» riprende quell\'obiezione, «No» la chiude, «Un\'altra» fa scegliere', async () => {
  const ricordo = { frase: 'Proporre un caffè', obiezioni: ['Non ho tempo'], daRipassare: false };
  const passi = () => C.corta(B, 'PM Fissato', nomi, 0, { ricordo, carta: carta(['telefonata']) });
  assert.ok(passi().some(p => p.c === 'Ottimo, Fiammetta! Piano con Anna. L’altra volta Anna diceva «Non ho tempo»: è tornato fuori?'));
  const si = await percorri(passi(), ['Sì']);
  assert.deepEqual(si.salvati, [{ chiave: 'obiezioni', risposta: ['Non ho tempo'] }]);               // si salva l'obiezione, non «Sì»
  assert.ok(!si.fum.some(f => /superata/.test(f)));                                                  // dopo il tocco solo dove ripassare
  assert.deepEqual(si.fum.filter(f => !f.startsWith('>')).slice(-1), ['La ritrovi in «Ripassa», nel Training, quando vuoi.']);
  const no = await percorri(passi(), ['No']);
  assert.deepEqual(no.salvati, [{ chiave: 'obiezioni', risposta: ['Nessuna'] }]);
  assert.ok(no.fum.includes('Bene: superata.'));
  const altra = await percorri(passi(), ['Un’altra', 'È Amway?']);
  assert.deepEqual(altra.salvati, [{ chiave: 'obiezioni', risposta: ['È Amway?'] }]);                // «Un'altra» non si salva
  // un'obiezione di una chat di un altro tipo (non nell'elenco di questa): domanda normale
  assert.ok(C.corta(B, 'PM Fissato', nomi, 0, { ricordo: { obiezioni: ['Costa troppo'] } }).some(p => p.c === 'Ottimo, Fiammetta! Piano con Anna. Anna ti ha fatto domande?'));
});

prova('Coach corto: Ordine solo la reazione; per i partner nessun freno (la reazione e basta); Prospect per una consulenza prodotti: le obiezioni dei prodotti', async () => {
  const BC = { ...B, esiti: ['Ordine'], senza_obiezione: ['Ordine'], reazione: { Ordine: [[{ c: 'Un ordine!' }]] } };
  assert.deepEqual(C.corta(BC, 'Ordine', nomi, 0, {}).map(x => x.c), ['Un ordine!']);
  const BP = { ...B, domanda_obiezione: { c: 'C’è qualcosa che frena {chi}? Tocca tutto quello che è uscito.', nessuna: 'Niente', altro: 'Altro', avanti: 'Avanti', salva: 'freni' },
    reazione: { Appuntamento: [[{ c: 'Bene: vi vedete.' }]], Richiamare: [[{ c: 'Vi risentite.' }]] }, obiezioni: { 'Poco tempo': { passi: [], frase: 'Organizzare l’agenda' } }, nessuna: {} };
  // con un Partner niente freni dopo la telefonata (Ignazio 29/09): la reazione e basta (e, con l'incontro fissato, il giorno e i passi: prova sotto)
  assert.deepEqual(C.corta(BP, 'Appuntamento', nomi, 0, {}).map(x => x.c), ['Bene: vi vedete.']);
  assert.deepEqual(C.corta(BP, 'Richiamare', nomi, 0, {}).map(x => x.c), ['Vi risentite.']);
  const BCP = { ...B, reazione: { ...B.reazione, 'Consulenza Prodotti': [[{ c: 'Consulenza fissata.' }]] } };
  const cp = C.corta(BCP, 'Consulenza Prodotti', nomi, 0, {});
  assert.deepEqual(cp[1].chiedi.map(x => x[0]).slice(0, 5), ['Nessuna', 'Di cosa si tratta?', 'Non ho tempo', 'Non ne ho bisogno', 'Compro già altro']);
  const r = await percorri(C.corta(BCP, 'Consulenza Prodotti', nomi, 0, { carta: carta(['telefonata', 'consulenza']) }), ['Non ne ho bisogno']);
  assert.deepEqual(r.salvati, [{ chiave: 'obiezioni', risposta: ['Non ne ho bisogno'] }]);
  assert.ok(!r.fum.some(f => /Se torna fuori/.test(f)));
});

prova('Quale montatore: con `ctx` le telefonate hanno la forma corta, senza (pagina di prova privata) quella lunga; gli altri come prima', () => {
  assert.ok(C.monta('telefonata', B, 'PM Fissato', nomi, 0, {}).length < C.monta('telefonata', B, 'PM Fissato', nomi, 0).length);
  // dopo il piano, il follow up e la consulenza la forma corta c'è, senza le domande di prima (tolte il 01/10: un tocco solo)
  const BP = { ...B, prima: [{ c: 'Cosa ha colpito di più {chi}?' }, { salva: 'colpito', chiedi: [['Il reddito', [{ c: 'Il reddito colpisce quasi tutti.' }]]] }] };
  for (const sit of ['piano_marketing', 'follow_up', 'consulenza']) {
    const passi = C.monta(sit, BP, 'PM Fissato', nomi, 0, {});
    assert.ok(passi.length < C.monta(sit, BP, 'PM Fissato', nomi, 0).length);
    assert.ok(!passi.some(p => p.c === 'Cosa ha colpito di più Anna?'));
    assert.ok(passi.some(p => p.chiedi));
  }
  // dal 04/10 (nota 050) anche l'Appuntamento con un Partner e Rimandato / No Show hanno la forma corta con `ctx` (prove apposta più sotto)
  for (const sit of ['appuntamento_partner', 'non_avvenuto'])
    assert.ok(C.monta(sit, B, 'PM Fissato', nomi, 0, {}).length <= C.monta(sit, B, 'PM Fissato', nomi, 0).length);
});

// Il motore vero (C.chat) con un finto foglio: i fumetti si leggono, i bottoni si toccano
function foglioFinto() {
  const el = { fumetti: [], matite: [], bolle: [], box: null, isConnected: true };
  el.bolla = nodo => nodo.bolla || (nodo.bolla = (el.bolle.push({ insertAdjacentHTML(_, h) { el.matite.push(h); this.lastElementChild = { onclick: null }; this.matita = this.lastElementChild; } }), el.bolle[el.bolle.length - 1]));
  el.insertAdjacentHTML = (_, html) => {
    const nodo = { remove() { if (el.box === nodo) el.box = null; }, html,
      querySelector: sel => (sel === '.cch-bolla' && html.includes('cch-bolla') && !html.includes('cch-mio') ? el.bolla(nodo) : null) };
    if (html.includes('cch-risposte')) {
      nodo.bottoni = [...html.matchAll(/<button type="button"([^>]*)>([^<]*)<\/button>/g)].map(m => ({ attr: m[1], testo: m[2].replace(/&#39;|&amp;/g, x => (x === '&amp;' ? '&' : "'")) }));
      el.box = nodo;
    } else if (html.includes('cch-puntini')) { /* puntini: niente */ }
    else { const t = html.match(/cch-bolla">([^<]*)/); el.fumetti.push((html.includes('cch-mio') ? '> ' : '') + (t ? t[1] : '')); }
    el.lastElementChild = nodo;
  };
  el.tocca = async etichetta => {   // aspetta che ci sia un box di risposte, poi tocca il bottone
    for (let i = 0; i < 50 && !el.box; i++) await new Promise(r => setTimeout(r, 0));
    assert.ok(el.box, `nessun bottone da toccare («${etichetta}»)`);
    const box = el.box, i = box.bottoni.findIndex(b => b.testo === etichetta && !/data-(invia|io|salta)/.test(b.attr));
    assert.ok(i >= 0, `«${etichetta}» non c'è tra: ${box.bottoni.map(b => b.testo).join(' · ')}`);
    box.onclick({ target: { closest: () => ({ dataset: { i: String(i) }, hasAttribute: () => false, classList: { contains: () => false }, disabled: false }) } });
  };
  return el;
}
prova('Il motore: il tocco sull\'obiezione si salva come elenco, «Sì» dell\'altra volta salva l\'obiezione, la carta del Training arriva a chat in corso', async () => {
  const foglio = foglioFinto();
  const passi = C.corta(B, 'PM Fissato', nomi, 0, { ricordo: { obiezioni: ['Non ho tempo'] }, carta: carta(['telefonata']) });
  const { stato, fine } = C.chat(foglio, passi, { veloce: true });
  await foglio.tocca('Sì');
  const salvate = await fine;
  assert.deepEqual(salvate, [{ chiave: 'obiezioni', domanda: 'Ottimo, Fiammetta! Piano con Anna. L’altra volta Anna diceva «Non ho tempo»: è tornato fuori?', risposta: ['Non ho tempo'] }]);
  assert.ok(foglio.fumetti.includes('> Sì'));
  assert.ok(!foglio.fumetti.some(f => /Se torna fuori|superata/.test(f)));
  assert.ok(!foglio.fumetti.includes('Per approfondire quello che ci siamo detti:'));                // tolto il 01/10
  assert.deepEqual(stato.rif, []);
  // da richiamare: obiezione nuova → una riga e basta, senza altri tocchi
  const f2 = foglioFinto();
  const B2 = { ...B, reazione: { ...B.reazione, Richiamare: [[{ c: 'Porta aperta.' }]] } };
  const r2 = C.chat(f2, C.corta(B2, 'Richiamare', nomi, 0, { carta: carta(['telefonata']) }), { veloce: true });
  await f2.tocca('Non ho tempo');
  const salvate2 = await r2.fine;
  assert.deepEqual(salvate2.map(x => [x.chiave, x.risposta]), [['obiezioni', ['Non ho tempo']]]);
  assert.ok(f2.fumetti.includes('La ritrovi in «Ripassa», nel Training, quando vuoi.'));
});

prova('Un passo che non riesce non lascia la chat appesa: finisce e restano le risposte già date', async () => {
  const foglio = foglioFinto(), err = console.error; console.error = () => {};
  const passi = [{ c: 'Come va?' }, { salva: 'obiezioni', elenco: true, chiedi: [['Non ho tempo', [{ dopo: async () => { throw new Error('rete'); } }]]] }];
  const { fine } = C.chat(foglio, passi, { veloce: true });
  await foglio.tocca('Non ho tempo');
  const salvate = await fine; console.error = err;
  assert.deepEqual(salvate.map(x => [x.chiave, x.risposta]), [['obiezioni', ['Non ho tempo']]]);
});

prova('Tentativi a vuoto di fila: al 2° «Telefono spento» o al 3° «No Risposta» il coach propone un altro canale, con le parole di Ignazio', () => {
  assert.deepEqual(C.SOGLIA_VUOTI, { 'Telefono spento': 2, 'No Risposta': 3 });
  assert.equal(C.vuotiDiFila(['Telefono spento', 'Telefono spento', 'Riconnessione', 'Telefono spento'], 'Telefono spento'), 2);   // di fila: si ferma al primo diverso
  assert.equal(C.vuotiDiFila(['No Risposta', 'Telefono spento'], 'No Risposta'), 1);
  assert.equal(C.vuotiDiFila([], 'No Risposta'), 0);
  assert.equal(C.altroCanale('Telefono spento', 1, 'Mario'), null);
  assert.equal(C.altroCanale('Telefono spento', 2, 'Mario'), 'Il telefono di Mario risulta spento per due volte di fila: cerca un altro canale.');
  assert.equal(C.altroCanale('No Risposta', 2, 'Mario'), null);
  assert.equal(C.altroCanale('No Risposta', 3, 'Mario'), 'Mario non risponde per tre volte di fila: cerca un altro canale.');
  assert.equal(C.altroCanale('Telefono spento', 9, 'Mario'), 'Il telefono di Mario risulta spento per 9 volte di fila: cerca un altro canale.');
  assert.equal(C.altroCanale('Richiamare', 5, 'Mario'), null);
  assert.deepEqual(C.CANALI, ['Messaggio', 'Di persona', 'Chiedo a chi me’ha dato'.replace('me’ha', 'me l’ha'), 'Lo archivio']);
});

prova('Tentativi a vuoto, nell\'app: i quattro tocchi fanno quello che dicono (Messaggio e Di persona → Nuovo appuntamento, «Chiedo…» → cosa da fare, «Lo archivio» → Archiviati, con Annulla)', async () => {
  const vm = require('node:vm'), fs = require('node:fs');
  const chiamate = [];
  const ctx = { document: { addEventListener() {} }, eAdmin: () => false, MB21Coach: C, MB21Agenda: { spostaGiorno: (g, n) => `${g}+${n}` }, MB21Coda: { oggiRoma: () => '2026-09-30' }, ST: { utente: { id: 'io' } },
    esc: x => x, ic: () => '', console,
    mostraToast: t => chiamate.push(['toast', t]),
    nuovoAppuntamento: async o => { chiamate.push(['appuntamento', o.titolo, o.modalita, o.tipo, o.giorno, o.contatto.id, o.userId]); return { id: 'n' }; },
    chiediRientro: async (...a) => { chiamate.push(['rientro', ...a]); return '2026-10-20'; }, contattiMiei: 'x', LS: { righe: ['x'] }, aggiornaRiga: id => chiamate.push(['riga', id]) };   // Lista Nomi L7: solo la riga della persona
  let esiti = [];
  ctx.supa = { rpc: (n, p) => { chiamate.push(['rpc', n, p.p_contatto]); return { error: null }; }, from: t => { const q = { t, _ins: null,
    select() { return q; }, eq() { return q; }, not() { return q; }, limit() { return q; },
    order() { return q; }, insert(r) { chiamate.push(['insert', t, r]); q._ins = true; return q; },
    then(res) { res(t === 'azioni' ? { data: esiti.map(esito => ({ esito })), error: null } : q._ins ? { data: null, error: null } : { data: [{ ordine: 7 }], error: null }); } }; return q; } };
  ctx.dbq = (_, p) => Promise.resolve(p);
  vm.createContext(ctx);
  vm.runInContext(coachAcceso(), ctx);
  const e = { id: 'az1', contatto_id: 'c1', user_id: 'u1', tipo_azione: 'Contatto', modalita: 'Telefonata', contatti: { nome: 'Mario Rossi', categoria: 'Prospect' } };
  let scelta, testo;
  ctx.recitaCoach = async (_e, _es, passi) => { testo = passi[0].c; return [{ chiave: 'canale', risposta: scelta }]; };
  // un solo «Telefono spento»: niente
  esiti = ['Telefono spento', 'Riconnessione'];
  assert.equal(await ctx.chiediRiflessione(e, 'Telefono spento'), null);
  assert.equal(testo, undefined);
  // due di fila: il coach parla
  esiti = ['Telefono spento', 'Telefono spento'];
  scelta = 'Messaggio'; await ctx.chiediRiflessione(e, 'Telefono spento');
  assert.equal(testo, 'Il telefono di Mario risulta spento per due volte di fila: cerca un altro canale.');
  assert.deepEqual(chiamate.pop(), ['appuntamento', 'Messaggio · Mario Rossi', 'Messaggio', 'Contatto', '2026-09-30+1', 'c1', 'u1']);
  scelta = 'Di persona'; await ctx.chiediRiflessione(e, 'Telefono spento');
  assert.deepEqual(chiamate.pop().slice(0, 4), ['appuntamento', 'Di persona · Mario Rossi', 'Presenza', 'Contatto']);
  scelta = 'Chiedo a chi me l’ha dato'; await ctx.chiediRiflessione(e, 'Telefono spento');
  assert.deepEqual(JSON.parse(JSON.stringify(chiamate.splice(0))), [['insert', 'cose_da_fare', { user_id: 'u1', contatto_id: 'c1', testo: 'Chiedere di Mario a chi ti ha dato il nome', giorno: '2026-09-30+1', scala: 'giorno', ordine: 8 }], ['toast', 'Te lo trovi in Agenda, domani']]);
  chiamate.length = 0; scelta = 'Lo archivio'; await ctx.chiediRiflessione(e, 'Telefono spento');
  assert.deepEqual(chiamate, [['rpc', 'archivia_contatto', 'c1'], ['riga', 'c1'], ['toast', 'Mario Rossi spostato in Archiviati']]);        // niente «Quando risentirlo?»: esce dalla coda; la Lista rilegge solo la sua riga (L7)
  // chiusa senza scegliere: non succede altro
  scelta = undefined; ctx.recitaCoach = async () => null; chiamate.length = 0;
  assert.equal(await ctx.chiediRiflessione(e, 'Telefono spento'), null);
  assert.deepEqual(chiamate, []);
  // No Risposta: servono tre
  scelta = 'Messaggio'; ctx.recitaCoach = async (_e, _es, passi) => { testo = passi[0].c; return [{ chiave: 'canale', risposta: scelta }]; };
  testo = undefined; esiti = ['No Risposta', 'No Risposta']; await ctx.chiediRiflessione(e, 'No Risposta'); assert.equal(testo, undefined);
  esiti = ['No Risposta', 'No Risposta', 'No Risposta']; await ctx.chiediRiflessione(e, 'No Risposta'); assert.equal(testo, 'Mario non risponde per tre volte di fila: cerca un altro canale.');
  // senza rete (errore nella lettura) o per un Messaggio/Presenza: niente
  testo = undefined; await ctx.chiediRiflessione({ ...e, modalita: 'Messaggio' }, 'Telefono spento'); assert.equal(testo, undefined);
  await ctx.chiediRiflessione({ ...e, contatto_id: null }, 'Telefono spento'); assert.equal(testo, undefined);
});

prova('Incontro con un Partner: «Giovedì con Anna lavorate su Il perché e ListaStart», poi come prepararli dal manuale, senza freni né frase', async () => {
  const BP = { ...B, reazione: { Appuntamento: [[{ c: 'Bene: vi vedete.' }, { c: 'Seconda riga.' }]] }, domanda_obiezione: { c: 'Freni?', nessuna: 'Niente', salva: 'freni' }, obiezioni: {},
    prossima: { c: 'Cosa farai la prossima volta?', frasi: { Appuntamento: ['Preparare'] }, poi: {} } };
  const prep = { apertura: '{quando} con {chi} lavorate su {passi}.', passi: {
    Motivazione: { c: 'Il manuale suggerisce tre domande.', fonte: ['Manuale di Avvio, pagina 28', true], manuale: 'leggi il Manuale di Avvio, pagina 28' },
    ListaStart: { c: 'Il manuale propone di partire da 20-30 persone.', fonte: ['Manuale di Avvio, pagina 29', true], manuale: 'leggi il Manuale di Avvio, pagina 29' },
    RolePlay: { c: 'Esercitarsi con l’upline.', fonte: ['Manuale di Avvio, pagina 8', true] } } };
  const passi = C.corta(BP, 'Appuntamento', nomi, 0, { incontro: { su_cosa: ['Motivazione', 'ListaStart'], quando: 'Giovedì' }, preparazione: prep });
  assert.deepEqual(passi.map(p => p.c), ['Bene: vi vedete.', 'Giovedì con Anna lavorate su Il perché e Lista Start.', 'Il manuale suggerisce tre domande.', 'Il manuale propone di partire da 20-30 persone.']);
  assert.deepEqual(passi[2].fonte, ['Manuale di Avvio, pagina 28', true]);
  assert.ok(!passi.some(p => p.rif));                                                                 // niente «Per approfondire»: la pagina è già sotto il fumetto
  assert.ok(!passi.some(p => p.chiedi || p.frase));                                                   // niente freni, niente frase: l'incontro è fissato
  // un passo solo; tre passi (virgola e «e»); un passo che la preparazione non conosce si salta
  assert.equal(C.corta(BP, 'Appuntamento', nomi, 0, { incontro: { su_cosa: ['RolePlay'], quando: 'Domani' }, preparazione: prep })[1].c, 'Domani con Anna lavorate su Role Play.');
  assert.equal(C.corta(BP, 'Appuntamento', nomi, 0, { incontro: { su_cosa: ['Motivazione', 'ListaStart', 'RolePlay'], quando: 'Oggi' }, preparazione: prep })[1].c, 'Oggi con Anna lavorate su Il perché, Lista Start e Role Play.');
  assert.equal(C.corta(BP, 'Appuntamento', nomi, 0, { incontro: { su_cosa: ['Inaugurazione'], quando: 'Oggi' }, preparazione: prep }).length, 1);
  // senza passi scelti, o senza la riga di preparazione (niente rete): solo la reazione
  assert.equal(C.corta(BP, 'Appuntamento', nomi, 0, { incontro: { su_cosa: [], quando: 'Oggi' }, preparazione: prep }).length, 1);
  assert.equal(C.corta(BP, 'Appuntamento', nomi, 0, { incontro: { su_cosa: ['RolePlay'], quando: 'Oggi' } }).length, 1);
  // i Prospect non cambiano: niente di tutto questo
  assert.ok(C.corta(B, 'PM Fissato', nomi, 0, { incontro: { su_cosa: ['RolePlay'], quando: 'Oggi' }, preparazione: prep }).some(p => p.chiedi));
});

prova('Nota 050: l\'incontro con un Partner in forma corta: reazione e la domanda sui freni in un fumetto, i freni da toccare, «Ripassa» se la carta c\'è; dopo la telefonata i freni restano fuori', async () => {
  const BA = { reazione: { 'Lista nomi': [[{ c: '{io}, con {chi} avete lavorato sulla lista.' }, { c: 'Bene.' }]] },
    domanda_obiezione: { c: 'Durante l’incontro, è venuto fuori qualcosa che frena {chi}? Tocca tutto quello che è uscito.', nessuna: 'Niente', salva: 'freni' },
    obiezioni: { 'Poco tempo': { frase: 'x' }, 'Lista finita': { frase: 'y' } }, nessuna: { 'Lista nomi': [{ c: 'Niente che frena {chi}: bene, si va avanti.' }] },
    extra: { 'Lista nomi': [{ c: 'Il manuale chiede 200 nomi.' }, { c: 'A che punto è la lista di {chi}?' }, { chiedi: [['Meno di 50', [{ c: 'È un inizio.' }]]] }] } };
  const carta = async ob => (ob === 'Poco tempo' ? { id: 'k1' } : null);
  const passi = C.monta('appuntamento_partner', BA, 'Lista nomi', nomi, 0, { carta });
  assert.equal(passi[0].c, 'Fiammetta, con Anna avete lavorato sulla lista. Durante l’incontro, è venuto fuori qualcosa che frena Anna?');   // un fumetto solo
  assert.equal(passi[1].salva, 'freni');
  assert.deepEqual(passi[1].chiedi.map(x => x[0]), ['Niente', 'Poco tempo', 'Lista finita']);
  assert.equal(passi[1].chiedi[0][1][0].c, 'Niente che frena Anna: bene, si va avanti.');
  assert.deepEqual(await passi[1].chiedi[1][1][0].dopo(), [{ c: 'La ritrovi in «Ripassa», nel Training, quando vuoi.' }]);   // la carta c'è
  assert.deepEqual(await passi[1].chiedi[2][1][0].dopo(), []);
  assert.equal(passi.length, 2);   // niente «A che punto è la lista?» né il resto della chat lunga
  // nota 040: il passo dopo dell'Avvio, prima della domanda sui freni; con l'avvio finito (niente passo) la chat è quella di prima
  const conPasso = C.monta('appuntamento_partner', BA, 'Lista nomi', nomi, 0, { carta, passoDopo: { nome: 'Role Play', descr: 'Esercitazione e prove' } });
  assert.deepEqual(conPasso.slice(0, 3).map(p => p.c), ['Fiammetta, con Anna avete lavorato sulla lista.', 'Il passo dopo nell’Avvio di Anna, per il manuale: Role Play (esercitazione e prove).', 'Durante l’incontro, è venuto fuori qualcosa che frena Anna?']);
  assert.equal(conPasso[3].salva, 'freni');
  assert.equal(C.monta('telefonata_partner', { ...BA, reazione: { Appuntamento: [[{ c: 'Bene.' }]] } }, 'Appuntamento', nomi, 0, { passoDopo: { nome: 'Role Play' } }).length, 1);   // solo dopo l'incontro
  // la telefonata al Partner resta senza freni (Ignazio 29/09)
  const BT = { ...BA, reazione: { Appuntamento: [[{ c: 'Bene: vi vedete.' }]] } };
  assert.deepEqual(C.monta('telefonata_partner', BT, 'Appuntamento', nomi, 0, {}).map(p => p.c), ['Bene: vi vedete.']);
});

prova('Nota 050: Rimandato / No Show in forma corta: la reazione, il consiglio dei leader, «Cosa è successo?» con i motivi (senza «Per approfondire»)', () => {
  const BN = { reazione: { 'No Show': [[{ c: '{io}, l’incontro con {chi} è saltato.' }, { c: 'Capita a chiunque.' }]] }, senza_obiezione: ['No Show', 'Rimandato'],
    extra: { 'No Show': [{ c: 'Il consiglio dei leader: una telefonata il giorno dopo.' }, { c: 'Se è {chi} a chiedere di rifissare, bene.' }, { c: 'Cosa è successo?' },
      { chiedi: [['Imprevisto vero', [{ c: 'Succede. Conta la nuova data.' }]], ['Scusa, poco interesse', [{ c: 'È un’informazione preziosa.' }, { c: 'Massimo Bini consiglia di non insistere.', fonte: ['BSM', true], rif: ['traccia', 'ascolta…'] }]]], salva: 'motivo' }] } };
  const passi = C.monta('non_avvenuto', BN, 'No Show', nomi, 0, {});
  assert.deepEqual(passi.map(p => p.c), ['Fiammetta, l’incontro con Anna è saltato.', 'Il consiglio dei leader: una telefonata il giorno dopo.', 'Cosa è successo?', undefined]);
  assert.equal(passi[3].salva, 'motivo');
  assert.deepEqual(passi[3].chiedi[0], ['Imprevisto vero', [{ c: 'Succede. Conta la nuova data.' }]]);
  assert.deepEqual(passi[3].chiedi[1][1], [{ c: 'È un’informazione preziosa.' }, { c: 'Massimo Bini consiglia di non insistere.', fonte: ['BSM', true] }]);   // niente rif
  // senza i passi lunghi, o senza la domanda con i motivi: solo la reazione
  assert.equal(C.monta('non_avvenuto', { ...BN, extra: {} }, 'No Show', nomi, 0, {}).length, 1);
  assert.equal(C.monta('non_avvenuto', { ...BN, extra: { 'No Show': [{ c: 'Solo un consiglio.' }] } }, 'No Show', nomi, 0, {}).length, 1);
});

prova('Regola 4 (nota Azioni 020): dopo «Consulenza Prodotti» fissata come Presentazione, «Giovedì presenti a Anna.» e il consiglio di prepararla, con la fonte', () => {
  const BC = { ...B, reazione: { 'Consulenza Prodotti': [[{ c: 'Bene: le fai vedere i prodotti.' }]] }, domanda_obiezione: { c: 'Domande o dubbi?', nessuna: 'Nessuna' }, obiezioni: {} };
  const prep = { presentazione: { c: 'Conviene ripassare il prodotto e il marchio che presenti, la garanzia di soddisfazione e come si diventa cliente registrato.', apertura: '{quando} presenti a {chi}.', fonte: 'Regola del coach n. 4 · Ignazio, 29/09/2026' } };
  const passi = C.corta(BC, 'Consulenza Prodotti', nomi, 0, { presentazione: { quando: 'Giovedì' }, preparazione: prep });
  assert.equal(passi[0].c, 'Bene: le fai vedere i prodotti.');
  assert.equal(passi[1].c, 'Giovedì presenti a Anna. Conviene ripassare il prodotto e il marchio che presenti, la garanzia di soddisfazione e come si diventa cliente registrato.');
  assert.deepEqual(passi[1].fonte, ['Regola del coach n. 4 · Ignazio, 29/09/2026', true]);
  assert.equal(passi[2].c, 'Domande o dubbi?');   // poi la domanda sulle obiezioni «a vedersi», come prima
  assert.ok(passi[3].chiedi);
  // senza la Presentazione (Demo, o foglio annullato), o senza la riga nell'archivio (niente rete): la chat di prima, reazione e domanda in un fumetto solo
  assert.equal(C.corta(BC, 'Consulenza Prodotti', nomi, 0, { preparazione: prep })[0].c, 'Bene: le fai vedere i prodotti. Domande o dubbi?');
  assert.equal(C.corta(BC, 'Consulenza Prodotti', nomi, 0, { presentazione: { quando: 'Oggi' } })[0].c, 'Bene: le fai vedere i prodotti. Domande o dubbi?');
  assert.equal(C.corta(BC, 'Consulenza Prodotti', nomi, 0, { presentazione: { quando: 'Oggi' }, preparazione: prep, fissato: false }).length, 2);   // foglio annullato: niente «presenti a»
});

prova('Prima telefonata: la riga di preparazione solo per chi non è mai stato chiamato, mai insieme a «Ti eri detto…», mai un ordine', async () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
  const righe = { riflessione: [], esiti: [{ contatto_id: 'vecchio' }] };
  const ctx = { document: { addEventListener() {} }, eAdmin: () => false, MB21Coach: C, ST: {}, esc: x => x, ic: () => '', console, mostraToast() {},
    supa: { from: (t) => { const q = { _s: null, select(c) { q._s = c; return q; }, eq() { return q; }, in() { return q; }, order() { return q; }, limit() { return q; },
      maybeSingle() { q._m = true; return q; }, not() { return q; },
      then(res) { if (t === 'coach_batterie') return res({ data: { batteria: { prima_telefonata: { c: 'Il manuale consiglia due date pronte.', fonte: 'Manuale di Avvio, pagine 8-11' } } }, error: null });
        res({ data: q._s === 'contatto_id' ? righe.esiti : righe.riflessione, error: null }); } }; return q; } } };
  ctx.dbq = (_, p) => Promise.resolve(p);
  vm.createContext(ctx);
  vm.runInContext(coachAcceso(), ctx);
  assert.equal(ctx.preparaChiamataHtml('nuovo'), '');                                   // prima di leggere niente: niente
  await ctx.caricaRicordi(['nuovo', 'vecchio']);
  assert.match(ctx.preparaChiamataHtml('nuovo'), /Il manuale consiglia due date pronte\..*Manuale di Avvio, pagine 8-11/);
  assert.equal(ctx.preparaChiamataHtml('vecchio'), '');                                 // ha già un esito: non è la prima volta
  assert.equal(ctx.preparaChiamataHtml('sconosciuto'), '');                             // non letto: niente
  vm.runInContext("RICORDI.nuovo = { frase: 'x', obiezioni: [] }", ctx);
  assert.equal(ctx.preparaChiamataHtml('nuovo'), '');                                   // con «Ti eri detto…» non si somma
  assert.ok(!/\b(Prepara|Chiama|Scegli)\b/.test(ctx.preparaChiamataHtml('nuovo') + 'Il manuale consiglia'));
});

prova('Correggere dal fumetto (solo Admin): un ✎ in ogni frase del coach, mai nelle tue risposte; il foglio salva la frase, la chat, il motivo e cosa cambiare in coach_correzioni', async () => {
  const foglio = foglioFinto(), segnate = [];
  const ch = C.chat(foglio, [{ c: 'Prima frase del coach.' }, { chiedi: [['Sì', [{ c: 'Seconda frase.' }]]] }], { veloce: true, correggi: (frase, b) => segnate.push([frase, b]) });
  await foglio.tocca('Sì'); await ch.fine;
  assert.equal(foglio.matite.length, 2);                                                            // le due frasi del coach; la tua risposta «Sì» non ha il ✎
  foglio.bolle[1].matita.onclick();
  assert.equal(segnate.length, 1); assert.equal(segnate[0][0], 'Seconda frase.');                   // il tocco passa la frase com'è scritta
  // senza `correggi` (un partner) nessun ✎
  const f2 = foglioFinto(); const c2 = C.chat(f2, [{ c: 'Frase.' }], { veloce: true }); await c2.fine;
  assert.equal(f2.matite.length, 0);
});

prova('Il foglio «Correggi questa frase»: motivo o testo, poi coach_correzioni; senza niente il bottone è spento', async () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
  const righe = [], toast = [];
  const stubs = {}, motivi = [{ dataset: { m: 'non_chiara' }, classList: { toggle() {} } }, { dataset: { m: 'lunga' }, classList: { toggle() {} } }];
  const el = sel => stubs[sel] || (stubs[sel] = { disabled: false, value: '', textContent: '' });
  let rimosso = false;
  const velo = { set innerHTML(h) { this.h = h; }, querySelector: el, querySelectorAll: sel => (sel === '[data-m]' ? motivi : []), remove() { rimosso = true; } };
  const ctx = { MB21Coach: C, ST: { utente: { id: 'ignazio' } }, esc: x => x, ic: () => '', console, mostraToast: t => toast.push(t),
    document: { createElement: () => velo, body: { appendChild() {} }, addEventListener() {} },
    supa: { from: t => ({ insert: r => { righe.push([t, r]); return { error: null }; } }) }, dbq: (_, p) => Promise.resolve(p), eAdmin: () => true };
  vm.createContext(ctx);
  vm.runInContext(coachAcceso(), ctx);
  const bottone = { disabled: false, textContent: '✎' };
  ctx.foglioCorreggiCoach({ situazione: 'telefonata', esito: 'PM Fissato', categoria: 'Prospect', frase: 'Ottimo, Ignazio!' }, bottone);
  motivi[0].onclick(); assert.equal(el('#cch-corr-invia').disabled, false);                          // un motivo: acceso
  motivi[0].onclick(); assert.equal(el('#cch-corr-invia').disabled, true);                           // tolto: niente motivo né testo, spento
  motivi[1].onclick();                                                                              // «È troppo lunga»
  el('textarea').value = ' Più corta, per favore '; el('textarea').oninput();
  await el('#cch-corr-invia').onclick();
  assert.deepEqual(JSON.parse(JSON.stringify(righe)), [['coach_correzioni', { user_id: 'ignazio', situazione: 'telefonata', esito: 'PM Fissato', categoria: 'Prospect', frase: 'Ottimo, Ignazio!', motivo: 'lunga', testo: 'Più corta, per favore', visto: { dove: 'chat' } }]]);
  assert.equal(rimosso, true); assert.equal(bottone.disabled, true); assert.equal(bottone.textContent, '✓');
  assert.deepEqual(toast, ['Frase segnata per la correzione.']);
});

prova('«Ti eri detto…» con le parole giuste: dice chi ha detto cosa («È vendita?» sembrava una vendita fatta) e rimanda al Training', () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
  const ctx = { document: { addEventListener() {} }, eAdmin: () => false, MB21Coach: C, ST: {}, esc: x => x, ic: () => '', console, TRAINING_VISIBILE: true,
    supa: {}, dbq: () => Promise.resolve({}) };
  vm.createContext(ctx);
  vm.runInContext(coachAcceso(), ctx);
  const dai = (id, r) => { vm.runInContext(`RICORDI[${JSON.stringify(id)}] = ${JSON.stringify(r)}`, ctx); return ctx.ricordoHtml(id, 'Mario Rossi'); };
  const h = dai('a', { frase: null, obiezioni: ['È vendita?'], daFreni: false });
  assert.match(h, /L'ultima volta Mario ha detto: «È vendita\?»/);
  assert.ok(!/Ti eri detto|con Mario:/.test(h));
  assert.match(h, /data-vai-ripasso[^>]*>Ripassa nel Training ›/);                                  // la carta per gestire l'obiezione
  assert.match(dai('b', { frase: null, obiezioni: ['Non ho tempo', '«Quanto si guadagna?»'], daFreni: false }), /ha detto: «Non ho tempo» · «Quanto si guadagna\?»/);   // niente virgolette doppie
  assert.match(dai('c', { frase: null, obiezioni: ['Poco tempo'], daFreni: true }), /Mario frenava per: Poco tempo/);
  assert.match(dai('d', { frase: 'Proporre un caffè', obiezioni: [], daFreni: false }), /Ti eri detto: <b>«Proporre un caffè»<\/b>/);   // le chat vecchie con la frase
  assert.ok(!/Ripassa nel Training/.test(dai('d', { frase: 'x', obiezioni: [] })));                  // senza obiezioni niente rimando
  assert.equal(ctx.ricordoHtml('sconosciuto', 'Mario'), '');
});

prova('Nota 093: con il coach spento niente chat dopo l\'esito, niente tentativi a vuoto, niente «Ti eri detto…» né righe di preparazione, e nessuna lettura', async () => {
  const vm = require('node:vm');
  let letture = 0, chat = 0;
  const ctx = { document: { addEventListener() {} }, eAdmin: () => true, MB21Coach: C, ST: {}, esc: x => x, ic: () => '', console, mostraToast() {},
    supa: { from: () => { letture++; throw new Error('nessuna lettura'); }, rpc: () => { letture++; throw new Error('nessuna lettura'); } }, dbq: () => { letture++; return Promise.resolve({ data: null, error: null }); } };
  vm.createContext(ctx);
  vm.runInContext(PAGINA_COACH, ctx);
  ctx.recitaCoach = async () => { chat++; return []; };
  const e = { id: 'az1', contatto_id: 'c1', user_id: 'u1', tipo_azione: 'Contatto', modalita: 'Telefonata', contatti: { nome: 'Persona A', categoria: 'Prospect' } };
  assert.equal(await ctx.chiediRiflessione(e, 'PM Fissato'), null);        // la chat
  assert.equal(await ctx.chiediRiflessione(e, 'Telefono spento'), null);   // i tentativi a vuoto
  await ctx.caricaRicordi(['c1', 'c2']);
  assert.equal(letture, 0); assert.equal(chat, 0);
  // anche con un ricordo o un consiglio già in memoria non si vede niente
  vm.runInContext("RICORDI.c1 = { frase: 'x', obiezioni: ['Non ho tempo'] }; PRIME_VOLTE.c2 = true; COACH.batterie.preparazione_incontro = { prima_telefonata: { c: 'consiglio' }, presentazione: { c: 'consiglio' } };", ctx);
  assert.equal(ctx.ricordoHtml('c1', 'Persona A'), '');
  assert.equal(ctx.preparaChiamataHtml('c2'), '');
  assert.equal(ctx.preparaPresentazioneHtml({ tipo_azione: 'Consulenza PRD', modalita: 'Presentazione' }), '');
  // la riga del consiglio sotto il nome nella coda (veste di prima) dietro lo stesso interruttore; Coach Yes spento in index.html
  const leggi = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '../..', f), 'utf8');
  assert.match(leggi('pagina-dashboard.js'), /\$\{r\.coach && r\.contattato && COACH_ACCESO \? `<span class="rc-coach">/);
  assert.match(leggi('index.html'), /\nconst COACH_YES = false;\n/);
});

coda.then(() => console.log(`\n${ok} prove superate`));
