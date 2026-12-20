// Prova della logica dell'Agenda (agenda.js).
// Uso: node tools/banco/prova_agenda.js
const assert = require('node:assert/strict');
const A = require('../../agenda.js');

let ok = 0;
function prova(nome, fn) { fn(); ok++; console.log('OK  ' + nome); }

prova('Tipi per categoria (Scelte.csv); Ex/Referral/Unlinked/Archiviato come Prospect (17/09); senza categoria niente', () => {
  assert.deepEqual(A.tipiPer('Prospect'), ['Contatto', 'Piano Marketing', 'Follow Up', 'Consulenza PRD']);
  assert.deepEqual(A.tipiPer('Partner'), ['Contatto', 'Piano Marketing', 'Follow Up', 'Appuntamento']);
  assert.deepEqual(A.tipiPer('Cliente'), ['Contatto', 'Consulenza PRD']);
  for (const c of ['Ex Partner/Cliente', 'Referral', 'Unlinked', 'Archiviato']) assert.deepEqual(A.tipiPer(c), A.tipiPer('Prospect'));
  assert.deepEqual(A.fasiPer('Unlinked', 'Piano Marketing', 'PM 1a1'), A.fasiPer('Prospect', 'Piano Marketing', 'PM 1a1'));
  assert.deepEqual(A.tipiPer(null), []);
  assert.deepEqual(A.CATEGORIE, ['Prospect', 'Partner', 'Cliente']);
});

prova('Fasi: per tipo, per sottotipo dentro Appuntamento; PRD Vendita/No Vendita; Contatto di Partner/Cliente', () => {
  assert.deepEqual(A.fasiPer('Prospect', 'Consulenza PRD', 'Demo'), ['Vendita', 'No Vendita']);
  assert.deepEqual(A.fasiPer('Cliente', 'Contatto', 'Telefonata'), ['Ordine', 'Ordina da solo', 'Appuntamento', 'Riconnessione', 'Richiamare', 'Telefono spento', 'No Interesse', 'No Risposta']);   // «Ordine» dal 18/09, i non andati dal 25/09
  assert.deepEqual(A.fasiPer('Partner', 'Appuntamento', 'Counseling'), ['c/Downline', 'c/Upline', 'Motivazione']);
  assert.deepEqual(A.fasiPer('Partner', 'Appuntamento', 'Meeting/Evento'), ['Incontro N21']);
  // «Laboratorio» (nota Azioni 060, 06/10): per un Partner un tipo di appuntamento con i passi dell'Avvio; per un Prospect un tipo di follow up con gli esiti del Follow Up
  assert.ok(A.sottotipiPer('Appuntamento').includes('Laboratorio') && A.sottotipiPer('Follow Up').includes('Laboratorio'));
  assert.deepEqual(A.fasiPer('Partner', 'Appuntamento', 'Laboratorio'), A.fasiPer('Partner', 'Appuntamento', 'Avvio'));
  assert.deepEqual(A.fasiPer('Prospect', 'Follow Up', 'Laboratorio'), A.fasiPer('Prospect', 'Follow Up', 'Personale'));
  assert.deepEqual(A.passiSuggeriti('Partner', 'Appuntamento', 'Laboratorio', { nuovo: true, fermo: false, fatti: ['Motivazione', 'ListaStart'] }).slice(0, 2), ['OrdineStart', 'Lista nomi']);   // il secondo incontro propone quello che manca
  assert.equal(A.validaAppuntamento({ contatto_id: 'c1', categoria: 'Prospect', area: 'Attività', tipo_azione: 'Follow Up', modalita: 'Laboratorio', giorno: '2026-10-10', ora: '18:00', ospite: '' }), null);
  assert.equal(A.fasiPer('Partner', 'Piano Marketing', 'PM 1a1')[0], 'Presentazione');
  assert.deepEqual(A.fasiPer('Cliente', 'Piano Marketing', 'PM 1a1'), []);
  assert.equal(A.conOspite('Follow Up'), true);
  assert.equal(A.conOspite('Appuntamento'), false);
});

prova('Ora di Roma: da UTC e ritorno, anche col cambio d\'ora', () => {
  assert.deepEqual(A.partiRoma('2026-09-11T07:45:00Z'), { giorno: '2026-09-11', ora: '09:45' });   // estate +2
  assert.deepEqual(A.partiRoma('2026-12-01T22:30:00Z'), { giorno: '2026-12-01', ora: '23:30' });   // inverno +1
  assert.equal(A.isoDaRoma('2026-09-11', '09:45'), '2026-09-11T07:45:00.000Z');
  assert.equal(A.isoDaRoma('2026-12-01', '00:15'), '2026-11-30T23:15:00.000Z');
});

prova('Settimana da lunedì a domenica; titolo del mese', () => {
  assert.deepEqual(A.settimana('2026-09-10'), ['2026-09-07', '2026-09-08', '2026-09-09', '2026-09-10', '2026-09-11', '2026-09-12', '2026-09-13']);
  assert.deepEqual(A.settimana('2026-09-13')[0], '2026-09-07');
  assert.equal(A.titoloMese('2026-09-10'), 'Settembre 2026');
});

const azioni = [
  { id: '1', user_id: 'io', tipo_azione: 'Piano Marketing', modalita: 'PM 1a1', area: 'Attività', esito: null, completata: false,
    inizio: '2026-09-11T16:00:00Z', fine: '2026-09-11T17:00:00Z', contatti: { nome: 'Samantha A.' } },
  { id: '2', user_id: 'altro', tipo_azione: 'Appuntamento', modalita: 'Counseling', area: 'Attività', esito: 'c/Downline', completata: true,
    inizio: '2026-09-11T07:45:00Z', fine: '2026-09-11T08:45:00Z', contatti: { nome: 'Carolina C.' }, utenti: { nome: 'Carolina' } },
  { id: '3', user_id: 'io', tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'Richiamare', completata: true,
    inizio: '2026-09-09T10:00:00Z', data_scelta: '2026-09-12T15:00:00Z', contatti: { nome: 'Anna B.' } },
];

prova('Eventi del giorno in ordine d\'ora; il Contatto conta alla data scelta; pallini della settimana', () => {
  assert.deepEqual(A.eventiDelGiorno(azioni, '2026-09-11').map(a => a.id), ['2', '1']);
  assert.deepEqual(A.eventiDelGiorno(azioni, '2026-09-12').map(a => a.id), ['3']);
  // i pallini della striscia: uno per impegno, in ordine d'ora, col colore della categoria della persona
  const punti = A.puntiGiorni(azioni, ['2026-09-10', '2026-09-11', '2026-09-12']);
  assert.deepEqual(punti['2026-09-10'], { punti: [], tanti: false, quanti: 0 });
  assert.equal(punti['2026-09-11'].quanti, 2);
  assert.equal(punti['2026-09-12'].quanti, 1);
  // oltre il massimo: gli ultimi diventano una barretta sola
  const tanti = Array.from({ length: 6 }, (_, i) => ({ id: 'x' + i, tipo_azione: 'Piano Marketing', inizio: A.isoDaRoma('2026-09-11', `0${i + 3}:00`), contatti: { categoria: 'Prospect' } }));
  const p6 = A.puntiGiorni(tanti, ['2026-09-11'])['2026-09-11'];
  assert.deepEqual([p6.quanti, p6.punti.length, p6.tanti], [6, 3, true]);
});

prova('Riga con le parole di Glide; [Partner] all\'inizio solo per l\'Admin sugli appuntamenti degli altri', () => {
  const [carolina, samantha] = A.eventiDelGiorno(azioni, '2026-09-11');
  assert.deepEqual(A.riga(carolina, { mioId: 'io', admin: true }),
    { titolo: '[Carolina] Counseling · Carolina C.', sotto: 'Attività | Counseling a un partner • ✅ Completato', colore: 'var(--az-appuntamento)' });
  assert.equal(A.riga(carolina, { mioId: 'io', admin: false }).titolo, 'Counseling · Carolina C.');
  assert.equal(A.riga(carolina, { mioId: carolina.user_id, admin: true }).titolo, 'Counseling · Carolina C.');   // Partner Select su di lei
  assert.equal(A.riga(carolina, { mioId: 'io', admin: false }).sotto, 'Attività | Counseling a un partner • ✅ Completato');
  assert.equal(A.riga(samantha, { mioId: 'io', admin: true }).sotto, 'Attività • ⏳ Da completare');
  assert.equal(A.orario(carolina), '09:45–10:45');
  const [anna] = A.eventiDelGiorno(azioni, '2026-09-12');
  assert.deepEqual(A.riga(anna, { mioId: 'io', admin: true }), { titolo: 'Telefonata · Anna B.', sotto: 'Richiamare • dalla coda', colore: 'var(--az-contatto)' });
  assert.equal(A.orario(anna), '17:00');
});

prova('Ora proposta: dopo l\'ultimo impegno del giorno, mai prima di adesso, altrimenti 18:30', () => {
  const ev = A.eventiDelGiorno(azioni, '2026-09-11');
  assert.equal(A.oraProposta(ev, '2026-09-11', '2026-09-10T08:00:00Z'), '19:00');   // PM finisce alle 19:00
  assert.equal(A.oraProposta([], '2026-09-15', '2026-09-10T08:00:00Z'), '18:30');
  assert.equal(A.oraProposta([], '2026-09-10', '2026-09-10T18:10:00Z'), '20:30');   // adesso 20:10 a Roma
});

prova('Passati senza esito: solo appuntamenti non completati già iniziati', () => {
  assert.deepEqual(A.passatiSenzaEsito(azioni, '2026-09-14T00:00:00Z').map(a => a.id), ['1']);
  assert.deepEqual(A.passatiSenzaEsito(azioni, '2026-09-10T00:00:00Z'), []);
});

prova('Nuovo appuntamento: controlli', () => {
  const v = { contatto_id: 'c', categoria: 'Partner', area: 'Attività', tipo_azione: 'Appuntamento', modalita: 'Avvio', giorno: '2026-09-15', ora: '18:30' };
  assert.equal(A.validaAppuntamento(v), null);
  assert.equal(A.validaAppuntamento({ ...v, contatto_id: null }), 'Scegli il contatto dall\'elenco.');
  assert.equal(A.validaAppuntamento({ ...v, categoria: null }), 'Il contatto non ha una categoria: scegli Prospect, Partner o Cliente.');
  assert.equal(A.validaAppuntamento({ ...v, categoria: 'Unlinked', tipo_azione: 'Piano Marketing', modalita: 'PM 1a1' }), null);
  assert.equal(A.validaAppuntamento({ ...v, categoria: 'Cliente' }), 'Scegli il tipo di azione.');
  assert.equal(A.validaAppuntamento({ ...v, modalita: 'PM 1a1' }), 'Scegli il tipo di appuntamento.');
  assert.equal(A.validaAppuntamento({ ...v, categoria: 'Prospect', tipo_azione: 'Piano Marketing', modalita: 'Avvio' }), 'Scegli il tipo di piano.');
  assert.equal(A.validaAppuntamento({ ...v, ospite: 'x'.repeat(51) }), 'Ospite: massimo 50 caratteri.');
  assert.equal(A.validaAppuntamento({ ...v, giorno: '0023-04-20' }), 'Controlla l\'anno (0023): scrivilo con 4 cifre, es. 2023.');
  assert.equal(A.controllaGiorno('2023-04-20'), null);
});

prova('Bottone «Appuntamento» della coda: tipo proposto per categoria; niente doppione in Agenda', () => {
  assert.deepEqual(A.tipoDaCoda('Prospect'), { categoria: 'Prospect', tipo: 'Piano Marketing', modalita: 'PM 1a1' });
  assert.deepEqual(A.tipoDaCoda(null), { categoria: 'Prospect', tipo: 'Piano Marketing', modalita: 'PM 1a1' });
  assert.deepEqual(A.tipoDaCoda('Referral').tipo, 'Piano Marketing');
  assert.deepEqual(A.tipoDaCoda('Partner'), { categoria: 'Partner', tipo: 'Appuntamento', modalita: null });
  assert.deepEqual(A.tipoDaCoda('Cliente').tipo, 'Consulenza PRD');
  const lista = [
    { id: 'pm', contatto_id: 'c1', tipo_azione: 'Piano Marketing', inizio: '2026-09-16T16:30:00+00:00' },
    { id: 'esito', contatto_id: 'c1', tipo_azione: 'Contatto', esito: 'PM Fissato', data_scelta: '2026-09-16T16:30:00.000Z' },
    { id: 'vecchio', contatto_id: 'c2', tipo_azione: 'Contatto', esito: 'PM Fissato', data_scelta: '2026-09-16T17:00:00.000Z' },
  ];
  assert.deepEqual(A.senzaDoppioniCoda(lista).map(a => a.id), ['pm', 'vecchio']);
});

prova('Conferme: da 12 ore prima fino all\'inizio; esclusi confermati, completati e passati', () => {
  const adesso = '2026-09-15T17:00:00Z';   // 19:00 a Roma
  const lista = [
    { id: 'domattina', tipo_azione: 'Piano Marketing', modalita: 'PM 1a1', completata: false, inizio: '2026-09-16T07:00:00Z' },   // 09:00 domani: tra 14 ore
    { id: 'stasera', tipo_azione: 'Appuntamento', modalita: 'Avvio', completata: false, inizio: '2026-09-15T19:30:00Z' },       // 21:30 oggi
    { id: 'notte', tipo_azione: 'Follow Up', modalita: 'Personale', completata: false, inizio: '2026-09-16T04:30:00Z' },        // 06:30 domani: tra 11h30
    { id: 'confermato', tipo_azione: 'Piano Marketing', completata: false, confermato_il: '2026-09-15T10:00:00Z', inizio: '2026-09-15T19:00:00Z' },
    { id: 'completato', tipo_azione: 'Piano Marketing', completata: true, inizio: '2026-09-15T19:00:00Z' },
    { id: 'passato', tipo_azione: 'Piano Marketing', completata: false, inizio: '2026-09-15T16:00:00Z' },
    { id: 'coda', tipo_azione: 'Contatto', esito: 'PM Fissato', completata: true, data_scelta: '2026-09-15T20:00:00Z' },
    { id: 'richiamo', tipo_azione: 'Contatto', esito: 'Richiamare', completata: true, data_scelta: '2026-09-15T20:00:00Z' },
  ];
  assert.deepEqual(A.confermeDaFare(lista, adesso).map(a => a.id), ['stasera', 'coda', 'notte']);
  assert.deepEqual(A.confermeDaFare(lista, '2026-09-15T19:00:01Z').map(a => a.id), ['stasera', 'coda', 'notte', 'domattina']);   // alle 21:00 entra il PM delle 9
  const [stasera, coda, notte] = A.confermeDaFare(lista, adesso);
  assert.equal(A.testoConferma(stasera, adesso), 'Da confermare · Avvio · oggi ore 21:30');
  assert.equal(A.testoConferma(notte, adesso), 'Da confermare · Personale · domani ore 06:30');
  assert.equal(A.testoConferma(coda, adesso), 'Da confermare · PM · oggi ore 22:00');
  assert.equal(A.ORE_CONFERMA, 12);
  assert.equal(A.riga({ tipo_azione: 'Piano Marketing', modalita: 'PM 1a1', area: 'Attività', completata: false, confermato_il: 'x', contatti: { nome: 'M' } }, { mioId: 'io', admin: false }).sotto,
    'Attività • ⏳ Da completare · 👍 confermato');
});

prova('Foglio unico Modifica azione: scelte dagli elenchi dell\'Agenda, valori salvati sempre sceglibili', () => {
  const pm = A.sceltePerModifica({ categoria: 'Prospect', tipo_azione: 'Piano Marketing', modalita: 'PM 1a1', esito: 'Presentazione' });
  assert.ok(pm.esiti.includes('Iscrizione') && pm.esiti.includes('No BuonFine'));
  assert.equal(pm.sottotipi[0], 'PM 1a1');
  assert.equal(pm.ospite, true);
  const ref = A.sceltePerModifica({ categoria: 'Referral', tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'No Risposta' });
  assert.ok(ref.esiti.includes('No Interesse') && ref.esiti.includes('Richiamare'));
  assert.equal(new Set(ref.esiti).size, ref.esiti.length);
  const vecchio = A.sceltePerModifica({ categoria: 'Partner', tipo_azione: 'Appuntamento', modalita: 'Vecchio', esito: 'Iscr+Ordine' });
  assert.ok(vecchio.sottotipi.includes('Vecchio') && vecchio.esiti.includes('Iscr+Ordine') && vecchio.esiti.includes('c/Upline'));
  const glide = A.sceltePerModifica({ categoria: 'Cliente', tipo_azione: 'Prodotti', modalita: null, esito: 'Vendita', ospite: 'X' });
  assert.deepEqual([glide.sottotipi, glide.esiti, glide.ospite], [[], ['Vendita'], true]);
  assert.equal(A.etichettaSottotipo('Piano Marketing'), 'Tipo di piano');
  assert.equal(A.etichettaSottotipo('Contatto'), 'Tipo di contatto');
  assert.equal(A.etichettaSottotipo('Laboratorio'), 'Tipo di laboratorio');   // un tipo nuovo ha già un nome
});

prova('Passi dell\'esito: PM in due passi (Fatto = Presentazione, poi i risultati), Follow Up con Fatto solo a video, Contatto un passo, chiusa = due righe', () => {
  const pm = { tipo_azione: 'Piano Marketing', modalita: 'PM 1a1', categoria: 'Prospect', completata: false, esito: null };
  assert.deepEqual(A.passiEsito(pm, 'Prospect'), [{ passo: 'avvenuto', titolo: 'È avvenuto?', bottoni: ['Fatto', 'Rimandato', 'No Show'], attuale: null }]);
  const pres = A.passiEsito({ ...pm, esito: 'Presentazione', completata: true }, 'Prospect');
  assert.deepEqual(pres.map(x => x.passo), ['cambia-avvenuto', 'risultato']);
  assert.equal(pres[0].attuale, 'Fatto');
  assert.deepEqual(pres[1].bottoni, ['Iscrizione', 'Dare Seguito', 'Prodotti', 'No BuonFine']);   // ordine di Ignazio 21/09: dal migliore al peggiore
  const ds = A.passiEsito({ ...pm, esito: 'Dare Seguito', completata: true }, 'Prospect');
  assert.deepEqual(ds.map(x => [x.passo, x.attuale]), [['cambia-avvenuto', 'Fatto'], ['cambia', 'Dare Seguito']]);
  const rim = A.passiEsito({ ...pm, esito: 'Rimandato', completata: true }, 'Prospect');
  assert.deepEqual(rim.map(x => [x.passo, x.attuale]), [['cambia-avvenuto', 'Rimandato']]);
  const fu = { tipo_azione: 'Follow Up', modalita: 'Personale', categoria: 'Prospect', completata: false, esito: null };
  assert.equal(A.passiEsito(fu, 'Prospect')[0].passo, 'avvenuto');
  assert.deepEqual(A.passiEsito(fu, 'Prospect', true)[1].bottoni, ['Iscrizione', 'Ulteriore Follow Up', 'Prodotti', 'No BuonFine']);
  assert.equal(A.fattoDi('Piano Marketing'), 'Presentazione');
  assert.equal(A.fattoDi('Follow Up'), null);
  assert.equal(A.chiudeRelazione('No Interesse'), true); assert.equal(A.chiudeRelazione('No BuonFine'), true); assert.equal(A.chiudeRelazione('Dare Seguito'), false);
  const ct = { tipo_azione: 'Contatto', modalita: 'Telefonata', categoria: 'Prospect', completata: false, esito: null };
  assert.equal(A.passiEsito(ct, 'Prospect')[0].passo, 'unico');
  assert.equal(A.passiEsito({ ...ct, esito: 'Richiamare', completata: true }, 'Prospect')[0].passo, 'cambia');
  assert.equal(A.passiEsito({ ...ct, data_scelta: '2026-09-18T10:00:00Z' }, 'Prospect'), null);
});

prova('Esito «Vendita» di una Consulenza PRD: si propone di registrare la vendita; per gli altri esiti e tipi no', () => {
  assert.equal(A.proponeVendita('Consulenza PRD', 'Vendita'), true);
  assert.equal(A.proponeVendita('Consulenza PRD', 'No Vendita'), false);
  assert.equal(A.proponeVendita('Piano Marketing', 'Prodotti'), false);
  assert.equal(A.proponeVendita('Contatto', 'Vendita'), false);
  assert.equal(A.proponeVendita('Contatto', 'Ordine'), true);   // telefonata al Cliente finita con un ordine (riordino)
  assert.deepEqual(A.fasiPer('Cliente', 'Contatto', 'Telefonata'), ['Ordine', 'Ordina da solo', 'Appuntamento', 'Riconnessione', 'Richiamare', 'Telefono spento', 'No Interesse', 'No Risposta']);
  assert.deepEqual(A.fasiPer('Partner', 'Contatto', 'Telefonata'), ['Appuntamento', 'Riconnessione', 'Richiamare', 'Telefono spento', 'No Risposta']);   // «Riconnessione» dal 10/12 (nota Azioni 085)
});

prova('Riordini da sentire: telefonate di riordino senza esito, da oggi indietro, le più vecchie prima', () => {
  const v = (id, inizio, piu) => ({ riordino: '2026-09-28', prodotto: 'Omega', azione: { id, inizio, completata: false, esito: null, ...piu } });
  const lista = [v('oggi', '2026-09-18T08:00:00Z'), v('ieri', '2026-09-17T08:00:00Z'), v('domani', '2026-09-19T08:00:00Z'),
    v('fatta', '2026-09-16T08:00:00Z', { completata: true, esito: 'Richiamare' }), { riordino: '2026-10-01', prodotto: 'X', azione: null }];
  const r = A.riordiniDaSentire(lista, '2026-09-18');
  assert.deepEqual(r.map(a => a.id), ['ieri', 'oggi']);
  assert.equal(r[0].riordino, '2026-09-28');
  assert.equal(r[0].prodotto, 'Omega');
  // importate da Glide: «Riordino» è un'etichetta, contano le non completate dal 1° settembre 2026 fino a oggi
  const g = (id, inizio, piu) => ({ id, inizio, glide_id: 'g' + id, esito: 'Riordino', completata: null, ...piu });
  const glide = [g('set', '2026-09-13T08:00:00Z'), g('agosto', '2026-08-30T08:00:00Z'), g('ottobre', '2026-10-04T08:00:00Z'),
    g('fatta', '2026-09-06T08:00:00Z', { completata: true }), g('chiusa', '2026-09-10T08:00:00Z', { esito: 'Ordine', completata: true })];
  assert.deepEqual(A.riordiniDaSentire(lista, '2026-09-18', glide).map(a => a.id), ['set', 'ieri', 'oggi']);
});

// ── Vista a orario (cantiere 37) ──
const ev = (id, giorno, ora, minuti, tipo) => ({
  id, tipo_azione: tipo || 'Piano Marketing', inizio: A.isoDaRoma(giorno, ora),
  fine: minuti == null ? null : new Date(Date.parse(A.isoDaRoma(giorno, ora)) + minuti * 60000).toISOString(),
});

prova('Durate: c\'è anche 45 min; il Contatto dura 5 minuti, gli altri un\'ora', () => {
  assert.deepEqual(A.DURATE.map(d => d[0]), [15, 30, 45, 60]);   // Ignazio 23/09
  assert.equal(A.durataPredefinita('Contatto'), 15);
  assert.equal(A.durataPredefinita('Piano Marketing'), 60);
  assert.equal(A.durataPredefinita('Appuntamento'), 60);
});

prova('Minuti e ore avanti e indietro; il tocco sul vuoto arrotonda al quarto d\'ora', () => {
  assert.equal(A.inMinuti('08:00'), 480);
  assert.equal(A.inMinuti('18:45'), 1125);
  assert.equal(A.daMinuti(1125), '18:45');
  assert.equal(A.daMinuti(0), '00:00');
  assert.equal(A.daMinuti(1440), '24:00');
  assert.equal(A.daMinuti(A.alQuarto(1030)), '17:15');   // 17:10 → il quarto più vicino
  assert.equal(A.daMinuti(A.alQuarto(1022)), '17:00');   // 17:02 → l'ora piena
  assert.equal(A.daMinuti(A.alQuarto(1028)), '17:15');
  assert.equal(A.alQuarto(-30), 0);
  assert.equal(A.alQuarto(99999), 1440 - 15);
});

prova('Fascia di un impegno: con la fine sua, senza fine la durata del tipo, fine sbagliata come se non ci fosse', () => {
  assert.deepEqual(A.fascia(ev('a', '2026-09-21', '11:00', 60)), { da: 660, a: 720, durata: 60 });
  assert.deepEqual(A.fascia(ev('b', '2026-09-21', '11:00', null)), { da: 660, a: 720, durata: 60 });
  assert.deepEqual(A.fascia(ev('c', '2026-09-21', '09:00', null, 'Contatto')), { da: 540, a: 555, durata: 15 });   // telefonata: 15 minuti dal 23/09
  assert.deepEqual(A.fascia(ev('d', '2026-09-21', '11:00', -30)), { da: 660, a: 720, durata: 60 });   // fine prima dell'inizio
  assert.deepEqual(A.fascia(ev('e', '2026-09-21', '23:30', 90)).a, 1440);                             // non si sfora la mezzanotte
  // richiamo dalla coda: conta `data_scelta`, non `inizio`
  assert.equal(A.fascia({ tipo_azione: 'Contatto', data_scelta: A.isoDaRoma('2026-09-21', '09:30'), inizio: A.isoDaRoma('2026-09-20', '18:00') }).da, 570);
});

prova('Disposizione del giorno: chi si accavalla va in colonne affiancate, gli altri larghi tutta la riga', () => {
  const eventi = [ev('pm', '2026-09-21', '11:00', 60), { ...ev('pino', '2026-09-21', '18:30', 60), modalita: 'PM 1a1' }, { ...ev('anna', '2026-09-21', '18:30', 30), modalita: 'PM Open' }];   // nota 103: sottotipi diversi, due impegni
  const d = A.disposizioneGiorno(eventi);
  const b = id => d.blocchi.find(x => x.ev.id === id);
  assert.equal(b('pm').colonne, 1);
  assert.equal(b('pm').sovrapposto, false);
  assert.equal(b('pino').colonne, 2);
  assert.equal(b('anna').colonne, 2);
  assert.notEqual(b('pino').col, b('anna').col);
  assert.equal(d.sovrapposti, 2);
  // nota 103 (Ignazio 27/10): stessa ora, stesso tipo e sottotipo = più persone nello stesso incontro: affiancati, ma nessun doppione
  const insieme = A.disposizioneGiorno([{ ...ev('p1', '2026-09-21', '18:30', 60), modalita: 'PM 1a1' }, { ...ev('p2', '2026-09-21', '18:30', 60), modalita: 'PM 1a1' }]);
  assert.equal(insieme.sovrapposti, 0); assert.deepEqual(insieme.blocchi.map(x => x.colonne), [2, 2]);
  assert.deepEqual(A.sovrapposti(insieme.blocchi.map(x => x.ev), A.isoDaRoma('2026-09-21', '18:30'), 60, null, null, { tipo: 'Piano Marketing', modalita: 'PM 1a1' }), []);
  assert.equal(A.sovrapposti(insieme.blocchi.map(x => x.ev), A.isoDaRoma('2026-09-21', '18:30'), 60, null, null, { tipo: 'Piano Marketing', modalita: 'PM Open' }).length, 2);   // un altro sottotipo: è un «già»
  assert.equal(A.sovrapposti(insieme.blocchi.map(x => x.ev), A.isoDaRoma('2026-09-21', '18:45'), 60, null, null, { tipo: 'Piano Marketing', modalita: 'PM 1a1' }).length, 2);   // un'altra ora: è un «già»
  // tre alla stessa ora: tre colonne
  const tre = A.disposizioneGiorno([ev('x', '2026-09-21', '10:00', 60), ev('y', '2026-09-21', '10:15', 60), ev('z', '2026-09-21', '10:30', 60)]);
  assert.deepEqual(tre.blocchi.map(x => x.colonne), [3, 3, 3]);
  assert.deepEqual(tre.blocchi.map(x => x.col), [0, 1, 2]);
  // ogni blocco sa in che gruppo di accavallati sta (serve alla settimana)
  assert.equal(b('pino').gruppo, b('anna').gruppo);
  assert.notEqual(b('pm').gruppo, b('pino').gruppo);
  // uno dopo l'altro senza toccarsi: nessuna colonna in più
  const fila = A.disposizioneGiorno([ev('m', '2026-09-21', '09:00', 60), ev('n', '2026-09-21', '10:00', 60)]);
  assert.deepEqual(fila.blocchi.map(x => x.colonne), [1, 1]);
  assert.equal(fila.sovrapposti, 0);
});

prova('Con «Tutti» due partner alla stessa ora non sono un doppione: affiancati sì, avviso no', () => {
  const mio = { ...ev('mio', '2026-09-21', '18:30', 60), user_id: 'ignazio' };
  const suo = { ...ev('suo', '2026-09-21', '18:30', 30), user_id: 'fiammetta' };
  const altro = { ...ev('altro', '2026-09-21', '18:45', 30), user_id: 'ignazio' };
  const due = A.disposizioneGiorno([mio, suo]);
  assert.equal(due.blocchi[0].colonne, 2);        // affiancati, se no si coprirebbero
  assert.equal(due.sovrapposti, 0);               // ma non è un doppione: sono due persone
  const stesso = A.disposizioneGiorno([mio, suo, altro]);
  assert.equal(stesso.sovrapposti, 2);            // i due di Ignazio sì
  // lo stesso vale per l'avviso quando si fissa
  assert.deepEqual(A.sovrapposti([mio, suo], A.isoDaRoma('2026-09-21', '18:30'), 30, null, 'fiammetta').map(e => e.id), ['suo']);
  assert.deepEqual(A.sovrapposti([mio, suo], A.isoDaRoma('2026-09-21', '18:30'), 30, null, 'ignazio').map(e => e.id), ['mio']);
  assert.deepEqual(A.sovrapposti([mio, suo], A.isoDaRoma('2026-09-21', '18:30'), 30).map(e => e.id), ['mio', 'suo']);   // senza partner: tutti
  // e per le ore libere proposte
  assert.deepEqual(A.oreProposte([mio, suo], 60, { soloDi: 'fiammetta', vicinoA: 18 * 60 + 30 }), ['17:30', '19:00', '19:30']);
});

prova('Un blocco non è mai più basso di 20 minuti, ma la sua durata vera resta quella', () => {
  const d = A.disposizioneGiorno([ev('tel', '2026-09-21', '09:00', null, 'Contatto')]);
  assert.equal(d.blocchi[0].durata, 15);
  assert.equal(d.blocchi[0].alta, 20);
  assert.equal(d.blocchi[0].fine, 555);
});

prova('La Timeline va dalle 8 alle 22 (Ignazio 23/09) e si allarga se quel giorno c\'è qualcosa prima o dopo', () => {
  assert.deepEqual([A.disposizioneGiorno([]).da, A.disposizioneGiorno([]).a], [480, 1320]);
  const presto = A.disposizioneGiorno([ev('alba', '2026-09-21', '06:30', 60)]);
  assert.equal(presto.da, 360);      // parte dalle 6
  assert.equal(presto.a, 1320);
  const sera = A.disposizioneGiorno([ev('tardi', '2026-09-21', '23:30', 30)]);
  assert.deepEqual([sera.da, sera.a], [480, 1440]);
});

prova('Avviso doppioni: si accavalla anche per un minuto; chi si sposta non litiga con sé stesso; attaccati non è accavallato', () => {
  const giornata = [{ ...ev('pino', '2026-09-21', '18:30', 60), id: 'pino' }, { ...ev('tel', '2026-09-21', '09:00', null, 'Contatto'), id: 'tel' }];
  const alle18 = A.sovrapposti(giornata, A.isoDaRoma('2026-09-21', '18:30'), 30);
  assert.deepEqual(alle18.map(e => e.id), ['pino']);
  assert.deepEqual(A.sovrapposti(giornata, A.isoDaRoma('2026-09-21', '19:00'), 30).map(e => e.id), ['pino']);   // dentro: PM 1a1 finisce alle 19:30
  assert.deepEqual(A.sovrapposti(giornata, A.isoDaRoma('2026-09-21', '19:30'), 30).map(e => e.id), []);   // attaccato dopo: libero
  assert.deepEqual(A.sovrapposti(giornata, A.isoDaRoma('2026-09-21', '18:00'), 30).map(e => e.id), []);   // attaccato prima: libero
  assert.deepEqual(A.sovrapposti(giornata, A.isoDaRoma('2026-09-21', '18:15'), 30).map(e => e.id), ['pino']);
  assert.deepEqual(A.sovrapposti(giornata, A.isoDaRoma('2026-09-21', '18:30'), 60, 'pino').map(e => e.id), []);   // sto spostando proprio quello
  assert.deepEqual(A.sovrapposti(giornata, A.isoDaRoma('2026-09-21', '09:02'), 5).map(e => e.id), ['tel']);       // la telefonata dura 15 minuti (dal 23/09)
  assert.deepEqual(A.sovrapposti(giornata, A.isoDaRoma('2026-09-21', '09:16'), 5).map(e => e.id), []);
});

prova('Ore libere: le fasce del giorno e le tre proposte, senza le ore già passate', () => {
  const giornata = [ev('pm', '2026-09-21', '11:00', 60), ev('cons', '2026-09-21', '15:00', 60)];
  const libere = A.fasceLibere(giornata, 60);
  assert.deepEqual(libere, [{ da: 480, a: 660 }, { da: 720, a: 900 }, { da: 960, a: 1320 }]);
  assert.deepEqual(A.oreProposte(giornata, 60), ['08:00', '08:30', '09:00']);
  assert.deepEqual(A.oreProposte(giornata, 60, { daMinuti: 16 * 60 + 10 }), ['16:30', '17:00', '17:30']);
  // una fascia troppo corta non si propone
  const pieno = [ev('a', '2026-09-21', '08:00', 60), ev('b', '2026-09-21', '09:30', 60)];
  assert.deepEqual(A.oreProposte(pieno, 60, { quante: 1 }), ['10:30']);
  // con «vicinoA» si propongono le ore vicine a quella che si stava provando, non quelle della mattina
  assert.deepEqual(A.oreProposte(giornata, 60, { vicinoA: 18 * 60 + 30 }), ['18:00', '18:30', '19:00']);
  assert.deepEqual(A.oreProposte(giornata, 60, { vicinoA: 9 * 60 }), ['08:30', '09:00', '09:30']);
  assert.deepEqual(A.fasceLibere(pieno, 30)[0], { da: 540, a: 570 });   // il buco di mezz'ora fra i due c'è
});

prova('Giorni e Settimana (nota 213, prima «solo le ore che servono»): sempre dalle 8 alle 22, più larghe con un impegno prima o dopo', () => {
  const b = (cima, alta) => ({ cima, alta });
  assert.deepEqual(A.oreUtili([]), { da: 480, a: 1320 });                       // vuota: 8 → 22
  assert.deepEqual(A.oreUtili([b(900, 60)]), { da: 480, a: 1320 });             // un impegno alle 15: si parte lo stesso dalle 8
  assert.deepEqual(A.oreUtili([b(720, 60), b(1290, 60)]), { da: 480, a: 1380 }); // 12:00–22:30 → 8 → 23
  assert.deepEqual(A.oreUtili([b(390, 60)]), { da: 360, a: 1320 });             // alle 6:30 → dalle 6
  assert.deepEqual(A.oreUtili([b(1380, 90)]), { da: 480, a: 1440 });            // a tarda sera: non si sfora la mezzanotte
});

prova('Riassunto della settimana: quanti impegni per tipo di lavoro, nell\'ordine dell\'app', () => {
  const g = ['2026-09-21', '2026-09-22'];
  const r = (id, giorno, ora, tipo) => ({ id, tipo_azione: tipo, inizio: A.isoDaRoma(giorno, ora) });
  const righe = [r('1', '2026-09-21', '11:00', 'Follow Up'), r('2', '2026-09-21', '18:00', 'Piano Marketing'),
    r('3', '2026-09-22', '09:00', 'Piano Marketing'), r('4', '2026-09-23', '09:00', 'Piano Marketing'),
    { id: '5', tipo_azione: 'Contatto', data_scelta: A.isoDaRoma('2026-09-22', '10:00') }];
  assert.deepEqual(A.contaPerTipo(righe, g).map(x => [x.tipo, x.quanti]),
    [['Piano Marketing', 2], ['Follow Up', 1], ['Contatto', 1]]);   // il PM del 23 è fuori settimana
  assert.equal(A.contaPerTipo(righe, g)[0].colore, 'var(--az-pm)');
  assert.deepEqual(A.contaPerTipo(righe, g).map(x => `${x.quanti} ${x.nome}`), ['2 PM', '1 Follow Up', '1 Contatto']);
  assert.equal(A.contaPerTipo([r('9', '2026-09-21', '09:00', 'Appuntamento')], g)[0].nome, 'Appuntamento');
  assert.deepEqual(A.contaPerTipo([], g), []);
});

prova('Cantiere 39 · esiti del Contatto: i buoni prima, quelli non andati su una riga loro; «Mai contattato» non è un esito', () => {
  const f = A.fasiPer('Prospect', 'Contatto', 'Telefonata');
  assert.deepEqual(f, ['PM Fissato', 'Riconnessione', 'Richiamare', 'Consulenza Prodotti', 'Telefono spento', 'No Interesse', 'No Risposta']);
  assert.deepEqual(A.esitiInDueRighe(f), [['PM Fissato', 'Riconnessione', 'Richiamare', 'Consulenza Prodotti'], ['Telefono spento', 'No Interesse', 'No Risposta']]);
  assert.deepEqual(A.esitiInDueRighe(['Appuntamento', 'Richiamare']), [['Appuntamento', 'Richiamare']]);   // solo buoni: una riga sola
  assert.deepEqual(A.esitiInDueRighe(A.fasiPer('Partner', 'Contatto', 'Telefonata')), [['Appuntamento', 'Riconnessione', 'Richiamare'], ['Telefono spento', 'No Risposta']]);
  assert.deepEqual(A.esitiInDueRighe(A.fasiPer('Cliente', 'Contatto', 'Telefonata')), [['Ordine', 'Ordina da solo', 'Appuntamento', 'Riconnessione', 'Richiamare'], ['Telefono spento', 'No Interesse', 'No Risposta']]);
  // un'azione vecchia con un esito tolto dall'elenco lo tiene sceglibile nel foglio «Modifica»
  assert.ok(A.sceltePerModifica({ categoria: 'Prospect', tipo_azione: 'Contatto', modalita: 'Telefonata', esito: 'Mai contattato o 2+ anni' }).esiti.includes('Mai contattato o 2+ anni'));
  assert.deepEqual(A.ESITI_CON_GIORNO, ['Richiamare', 'PM Fissato', 'Appuntamento']);
  // PM e Follow Up: una riga sola, dal migliore al peggiore (Ignazio 21/09)
  assert.deepEqual(A.esitiInDueRighe(A.RISULTATI['Piano Marketing'].esiti), [['Iscrizione', 'Dare Seguito', 'Prodotti', 'No BuonFine']]);
  assert.deepEqual(A.esitiInDueRighe(A.RISULTATI['Follow Up'].esiti), [['Iscrizione', 'Ulteriore Follow Up', 'Prodotti', 'No BuonFine']]);
  assert.deepEqual(A.esitiInDueRighe(['Fatto', 'Rimandato', 'No Show']), [['Fatto', 'Rimandato', 'No Show']]);
});

prova('Cantiere 39 · spostando l\'inizio la fine slitta e la durata resta quella', () => {
  assert.equal(A.fineSlittata('18:30', '20:00', '19:30'), '21:00');
  assert.equal(A.fineSlittata('18:30', '17:15', '19:15'), '18:00');
  assert.equal(A.fineSlittata('18:30', '23:30', '20:00'), '24:00');     // non oltre la mezzanotte
  assert.equal(A.fineSlittata('18:30', '20:00', '18:00'), null);        // fine già sbagliata: non si tocca
  assert.equal(A.fineSlittata('18:30', '', '19:30'), null);
});

prova('Cose da fare (cantiere 41): il riporto è una regola di lettura, le fatte restano nel loro giorno', () => {
  const cose = [
    { id: 'a', testo: 'Biglietti BBS', giorno: '2026-09-20', ordine: 0, fatto_il: null, creato_il: '2026-09-20T10:00:00Z' },   // vecchia, non fatta → oggi
    { id: 'b', testo: 'PM di giovedì', giorno: '2026-09-22', ordine: 1, fatto_il: null, creato_il: '2026-09-22T08:00:00Z' },
    { id: 'c', testo: 'Chiamare Amway', giorno: '2026-09-22', ordine: 0, fatto_il: null, creato_il: '2026-09-22T09:00:00Z' },
    { id: 'd', testo: 'Fatta ieri', giorno: '2026-09-21', ordine: 0, fatto_il: '2026-09-21T18:00:00Z', creato_il: '2026-09-21T08:00:00Z' },
    { id: 'e', testo: 'Fatta oggi', giorno: '2026-09-22', ordine: 0, fatto_il: '2026-09-22T10:00:00Z', creato_il: '2026-09-22T07:00:00Z' },
    { id: 'f', testo: 'Domani', giorno: '2026-09-23', ordine: 0, fatto_il: null, creato_il: '2026-09-22T07:00:00Z' },
    { id: 'g', testo: 'Ancora più vecchia', giorno: '2026-09-18', ordine: 0, fatto_il: null, creato_il: '2026-09-18T07:00:00Z' },
  ];
  const oggi = A.coseDelGiorno(cose, '2026-09-22', '2026-09-22');
  assert.deepEqual(oggi.map(c => c.id), ['g', 'a', 'c', 'b', 'e']);   // riportate (le più vecchie prima), poi da fare per ordine, poi fatte
  assert.equal(oggi[0].riportata, '2026-09-18');
  assert.equal(oggi[2].riportata, null);
  assert.deepEqual(A.coseDelGiorno(cose, '2026-09-20', '2026-09-22').map(c => c.id), []);        // nel giorno vecchio la non fatta non c'è più
  assert.deepEqual(A.coseDelGiorno(cose, '2026-09-21', '2026-09-22').map(c => c.id), ['d']);     // la fatta resta dov'è
  assert.deepEqual(A.coseDelGiorno(cose, '2026-09-23', '2026-09-22').map(c => c.id), ['f']);     // domani: solo le sue
  // l'ordine scelto trascinando vince sulle riportate (23/09): «b» portata in cima
  const riordinate = cose.map(c => ({ ...c, ordine: { b: 1, g: 2, a: 3, c: 4 }[c.id] || 9 }));
  assert.deepEqual(A.coseDelGiorno(riordinate, '2026-09-22', '2026-09-22').map(c => c.id), ['b', 'g', 'a', 'c', 'e']);
  assert.deepEqual(A.coseDelGiorno([], '2026-09-22', '2026-09-22'), []);
  assert.equal(A.testoCosa('  comprare   i biglietti  '), 'comprare i biglietti');
  assert.equal(A.testoCosa('   '), null);
  assert.equal(A.testoCosa('x'.repeat(300)).length, 300);   // dal 24/09 le cose da fare arrivano a 1000 lettere
  assert.equal(A.testoCosa('x'.repeat(1300)).length, 1000);
  assert.equal(A.testoTroppoLungo('x'.repeat(1000)), false); assert.equal(A.testoTroppoLungo('x'.repeat(1001)), true);
  assert.equal(A.testoTroppoLungo('  ' + 'x'.repeat(1000) + '  '), false);   // gli spazi ai bordi non contano
  // le righe dei vecchi modelli, progetti e Core (dal 05/10/2026 non fanno parte di MB Plan) e le cose su altre scale non sono cose del giorno
  const altre = [
    { id: 'm', testo: 'Leggere', giorno: '2026-09-22', modello_id: 'v1', fatto_il: '2026-09-22T10:00:00Z' },
    { id: 'p', testo: 'Riga di progetto', giorno: '2026-09-22', progetto_id: 'p1', fatto_il: null },
    { id: 'k', testo: 'Abitudine Core', giorno: '2026-09-22', core: 'pm', fatto_il: null },
    { id: 's', testo: 'Settimana', giorno: '2026-09-21', scala: 'settimana', fatto_il: null },
    { id: 'z', testo: 'A mano', giorno: '2026-09-22', scala: 'giorno', fatto_il: null },
  ];
  assert.deepEqual(A.coseDelGiorno(altre, '2026-09-22', '2026-09-22').map(c => c.id), ['z']);
});

prova('Per chi è (05/10): persona, Team, LdS, Network 21, Amway; i due campi si escludono; senza legame niente da salvare', () => {
  assert.deepEqual(A.LEGAMI.map(x => x[0]), ['Team', 'LdS', 'N21', 'Amway']);
  assert.deepEqual(A.legameDi({ legato_a: 'N21' }), { tipo: 'N21', nome: 'Network 21' });
  assert.deepEqual(A.legameDi({ legato_a: 'Team' }), { tipo: 'Team', nome: 'Team' });
  assert.deepEqual(A.legameDi({ contatto_id: 'c1', contatti: { nome: 'Laura', categoria: 'Prospect' } }), { tipo: 'persona', nome: 'Laura' });
  assert.equal(A.legameDi({ contatto_id: 'c1' }).nome, 'Persona');   // la riga letta senza il nome
  assert.equal(A.legameDi({ testo: 'vecchia, senza legame' }), null);
  assert.equal(A.legameDi({ legato_a: 'Altro' }), null);
  assert.equal(A.legameDi(null), null);
  assert.deepEqual(A.campiLegame({ tipo: 'LdS' }), { contatto_id: null, legato_a: 'LdS' });
  assert.deepEqual(A.campiLegame({ tipo: 'persona', contatto_id: 'c9' }), { contatto_id: 'c9', legato_a: null });
  assert.equal(A.campiLegame({ tipo: 'persona' }), null);      // «Una persona» scelta ma non ancora la persona
  assert.equal(A.campiLegame({ tipo: 'Pizza' }), null);
  assert.equal(A.campiLegame(null), null);
});

prova('Ripetizione (05/10): ogni settimana lo stesso giorno, ogni mese lo stesso numero (o l\'ultimo giorno); in ritardo salta quelle già passate', () => {
  const P = (c, fatta) => A.prossimaRipetizione(c, fatta);
  assert.deepEqual(P({ giorno: '2026-10-07', ripeti: 'settimana' }, '2026-10-05'), { giorno: '2026-10-14', scala: 'giorno' });   // fatta in anticipo: la prossima è quella dopo
  assert.deepEqual(P({ giorno: '2026-10-07', ripeti: 'settimana' }, '2026-10-07'), { giorno: '2026-10-14', scala: 'giorno' });
  assert.deepEqual(P({ giorno: '2026-10-07', ripeti: 'settimana' }, '2026-10-22'), { giorno: '2026-10-28', scala: 'giorno' });   // fatta con 15 giorni di ritardo: salta il 14 e il 21
  assert.deepEqual(P({ giorno: '2026-01-31', ripeti: 'mese' }, '2026-01-31'), { giorno: '2026-02-28', scala: 'giorno' });       // febbraio è più corto
  assert.deepEqual(P({ giorno: '2026-01-31', ripeti: 'mese' }, '2026-03-01'), { giorno: '2026-03-31', scala: 'giorno' });       // il 31 resta 31 (non scivola al 28)
  assert.deepEqual(P({ giorno: '2026-10-01', scala: 'mese', ripeti: 'mese' }, '2026-10-20'), { giorno: '2026-11-01', scala: 'mese' });
  assert.deepEqual(P({ giorno: '2026-10-05', scala: 'settimana', ripeti: 'settimana' }, '2026-10-06'), { giorno: '2026-10-12', scala: 'settimana' });
  assert.equal(P({ giorno: '2026-10-05', scala: 'mese', ripeti: 'settimana' }, '2026-10-20'), null);   // una cosa del mese non si ripete ogni settimana
  assert.equal(P({ giorno: '2026-10-05', scala: 'settimana', ripeti: 'mese' }, '2026-10-20'), null);
  assert.equal(P({ giorno: '2026-10-05', scala: 'periodo', ripeti: 'mese' }, '2026-10-20'), null);
  assert.equal(P({ giorno: '2026-10-05' }, '2026-10-20'), null);                                          // senza ripetizione niente
  assert.deepEqual(A.ripetizioniPer('giorno').map(x => x[0]), ['giorno', 'settimana', 'mese']);   // nota 220: + Ogni giorno
  assert.deepEqual(A.ripetizioniPer('settimana').map(x => x[0]), ['settimana']);
  assert.deepEqual(A.ripetizioniPer('mese').map(x => x[0]), ['mese']);
  assert.deepEqual(A.ripetizioniPer('anno'), []);
});

prova('Cose da fare del mese (vista Mese): riporto al mese di oggi, le fatte restano nel loro mese', () => {
  const cose = [
    { id: 'a', scala: 'mese', giorno: '2026-08-01', fatto_il: null, testo: 'Biglietti WES' },
    { id: 'b', scala: 'mese', giorno: '2026-09-01', fatto_il: null, testo: 'Counseling' },
    { id: 'c', scala: 'mese', giorno: '2026-08-01', fatto_il: '2026-08-20T10:00:00Z', testo: 'Fatta ad agosto' },
    { id: 'd', scala: 'giorno', giorno: '2026-09-22', fatto_il: null, testo: 'Del giorno' },
    { id: 'e', scala: 'mese', giorno: '2026-10-01', fatto_il: null, testo: 'Di ottobre' },
  ];
  const set = A.coseDelMese(cose, '2026-09-01', '2026-09-01');
  assert.deepEqual(set.map(c => c.id), ['a', 'b']);
  assert.equal(set[0].riportata, '2026-08-01');
  assert.deepEqual(A.coseDelMese(cose, '2026-08-01', '2026-09-01').map(c => c.id), ['c']);
  assert.deepEqual(A.coseDelMese(cose, '2026-10-01', '2026-09-01').map(c => c.id), ['e']);
  assert.equal(A.meseAccanto('2026-12-01', 1), '2027-01-01');
  // la settimana: stessa regola, giorno = il lunedì
  const sett = [{ id: 's1', scala: 'settimana', giorno: '2026-09-14', fatto_il: null }, { id: 's2', scala: 'settimana', giorno: '2026-09-21', fatto_il: null }];
  assert.deepEqual(A.coseDellaScala(sett, 'settimana', '2026-09-21', '2026-09-21').map(c => [c.id, c.riportata]), [['s1', '2026-09-14'], ['s2', null]]);
  assert.equal(A.numeroSettimana('2026-09-22'), 39);
  assert.equal(A.numeroSettimana('2026-01-01'), 1);
  assert.equal(A.numeroSettimana('2027-01-01'), 53);
  assert.equal(A.meseAccanto('2026-01-01', -1), '2025-12-01');
});

prova('Agenda P9 (Ignazio 23/10): senzaPeriodo — una cosa del vecchio Periodo WES si legge come cosa del Mese del suo giorno; mesi e giorni tra due date', () => {
  const vecchia = { id: 'p1', scala: 'periodo', giorno: '2026-10-01', testo: 'cosa finta', fatto_il: null };
  const m = A.senzaPeriodo(vecchia);
  assert.equal(m.scala, 'mese'); assert.equal(m.giorno, '2026-10-01');
  assert.equal(vecchia.scala, 'periodo');   // la riga letta resta com'è: cambia solo come si guarda
  assert.equal(A.senzaPeriodo({ id: 'p2', scala: 'periodo', giorno: '2026-11-14' }).giorno, '2026-11-01');
  const g = { id: 'g', scala: 'giorno', giorno: '2026-10-05' };
  assert.equal(A.senzaPeriodo(g), g); assert.equal(A.senzaPeriodo(null), null);
  // nel Mese di ottobre c'è, in novembre no; aperta e di un mese passato si riporta al mese di oggi, come le altre del Mese
  const cose = [vecchia, { id: 'm1', scala: 'mese', giorno: '2026-10-01' }].map(A.senzaPeriodo);
  assert.deepEqual(A.coseDelMese(cose, '2026-10-01', '2026-10-01').map(c => c.id).sort(), ['m1', 'p1']);
  assert.deepEqual(A.coseDelMese(cose, '2026-11-01', '2026-10-01'), []);
  assert.deepEqual(A.coseDelMese([A.senzaPeriodo({ ...vecchia, giorno: '2026-06-01' })], '2026-10-01', '2026-10-01').map(c => [c.id, c.riportata]), [['p1', '2026-06-01']]);
  assert.equal(A.periodoWesDi, undefined);   // il conto da WES a WES serviva solo alla vista che non c'è più
  assert.deepEqual(A.mesiTra('2026-06-01', '2026-10-01'), ['2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01']);
  assert.equal(A.giorniTra('2026-09-22', '2026-10-03'), 11);
});

prova('Dopo l\'esito si chiede solo quando risentire: un anno per No Interesse / No BuonFine, 20 giorni per Riconnessione, altrimenti niente', () => {
  assert.equal(A.giorniRisentire('No Interesse'), 365); assert.equal(A.giorniRisentire('No BuonFine'), 365);
  assert.equal(A.giorniRisentire('Riconnessione'), 20); assert.equal(A.GIORNI_RELAZIONE, 20);
  assert.equal(A.giorniRisentire('Richiamare'), null); assert.equal(A.giorniRisentire('PM Fissato'), null); assert.equal(A.giorniRisentire('Consulenza Prodotti'), null);
});

prova('Azione di più di 7 giorni fa (storico, 02/10): niente domande da coach; ieri e oggi sì', () => {
  assert.equal(A.GIORNI_STORICO, 7);
  assert.equal(A.nelPassato('2020-05-05T10:00:00Z', '2026-10-02'), true);
  assert.equal(A.nelPassato('2026-09-24T10:00:00Z', '2026-10-02'), true);     // 8 giorni
  assert.equal(A.nelPassato('2026-09-25T10:00:00Z', '2026-10-02'), false);    // 7 giorni: ancora «di questi giorni»
  assert.equal(A.nelPassato('2026-10-01T22:30:00Z', '2026-10-02'), false);
  assert.equal(A.nelPassato('2026-10-05T10:00:00Z', '2026-10-02'), false);    // nel futuro
  assert.equal(A.nelPassato(null, '2026-10-02'), false); assert.equal(A.nelPassato('2020-05-05T10:00:00Z', null), false);
});

prova('Nota Pagine 145 (29/10): un Contatto chiede «Com\'è andato il contatto?» con Telefonata, Messaggio e Presenza', () => {
  for (const modalita of ['Telefonata', 'Messaggio', 'Presenza'])
    assert.equal(A.passiEsito({ tipo_azione: 'Contatto', modalita, categoria: 'Prospect' }, 'Prospect')[0].titolo, 'Com\'è andato il contatto?');
});

prova('Cantiere 48 (29/09): la domanda dice di cosa parla; dopo una telefonata si apre lo stesso foglio della coda', () => {
  assert.equal(A.domandaEsito('Contatto'), 'Com\'è andato il contatto?'); assert.equal(A.domandaEsito('Appuntamento'), 'Com\'è andato l\'incontro?');
  assert.equal(A.domandaEsito('Piano Marketing'), 'Com\'è andato il piano?'); assert.equal(A.domandaEsito('Consulenza PRD'), 'Com\'è andata la consulenza?');
  assert.equal(A.domandaEsito('Boh'), 'Com\'è andata?');
  assert.equal(A.passiEsito({ tipo_azione: 'Contatto', modalita: 'Telefonata', categoria: 'Prospect' }, 'Prospect')[0].titolo, 'Com\'è andato il contatto?');
  assert.equal(A.passiEsito({ tipo_azione: 'Piano Marketing', modalita: 'PM 1a1', categoria: 'Prospect' }, 'Prospect', true)[1].titolo, 'Com\'è andato il piano?');
  assert.deepEqual(A.dopoTelefonata('Prospect', 'PM Fissato'), { cosa: 'appuntamento', proposta: { categoria: 'Prospect', tipo: 'Piano Marketing', modalita: 'PM 1a1' } });
  assert.deepEqual(A.dopoTelefonata('Partner', 'Appuntamento'), { cosa: 'appuntamento', proposta: { categoria: 'Partner', tipo: 'Appuntamento', modalita: null } });
  assert.deepEqual(A.dopoTelefonata('Cliente', 'Appuntamento'), { cosa: 'appuntamento', proposta: { categoria: 'Cliente', tipo: 'Consulenza PRD', modalita: null } });
  assert.deepEqual(A.dopoTelefonata('Prospect', 'Consulenza Prodotti'), { cosa: 'appuntamento', proposta: { categoria: 'Prospect', tipo: 'Consulenza PRD', modalita: null } });
  assert.deepEqual(A.dopoTelefonata('Cliente', 'Richiamare'), { cosa: 'giorno' });
  assert.deepEqual(A.dopoTelefonata('Prospect', 'Riconnessione'), { cosa: 'risentire', giorni: 20 });
  // nota Azioni 085: «Riconnessione» per ogni categoria, stesso comportamento (niente prossimo appuntamento, «Quando risentirlo?» a 20 giorni)
  for (const cat of ['Partner', 'Cliente', 'Referral', 'Ex Partner/Cliente', 'Unlinked']) {
    assert.ok(A.fasiPer(cat, 'Contatto', 'Telefonata').includes('Riconnessione'), cat);
    assert.deepEqual(A.dopoTelefonata(cat, 'Riconnessione'), { cosa: 'risentire', giorni: 20 });
  }
  assert.deepEqual(A.dopoTelefonata('Cliente', 'No Interesse'), { cosa: 'risentire', giorni: 365 });
  assert.deepEqual(A.dopoTelefonata('Cliente', 'Ordine'), { cosa: 'niente' });
  // No Risposta e Telefono spento (01/10): anche loro «Quando risentirlo?», con i giorni del rientro automatico, cambiabili
  assert.deepEqual(A.dopoTelefonata('Cliente', 'No Risposta'), { cosa: 'risentire', giorni: 2 });
  assert.deepEqual(A.dopoTelefonata('Prospect', 'Telefono spento'), { cosa: 'risentire', giorni: 7 });
  assert.equal(A.giorniRisentire('No Risposta'), A.GIORNI_NO_RISPOSTA); assert.equal(A.giorniRisentire('Telefono spento'), A.GIORNI_TELEFONO_SPENTO);
});

prova('I passi dell\'incontro: solo quelli del tipo scelto (nota 011: Counseling → solo i suoi), solo per un Partner; l\'Avvio nell\'ordine di Ignazio; «Motivazione» si legge «Il perché»', () => {
  assert.deepEqual(A.suCosaPer('Partner', 'Appuntamento', 'Avvio'), ['Motivazione', 'ListaStart', 'OrdineStart', 'Lista nomi', 'RolePlay', 'Telefonate', 'Inaugurazione']);
  assert.deepEqual(A.suCosaPer('Partner', 'Appuntamento', 'Ordine'), ['OrdineStart', 'VP Personali']);
  assert.deepEqual(A.suCosaPer('Partner', 'Appuntamento', 'Counseling'), ['c/Downline', 'c/Upline', 'Motivazione']);
  assert.deepEqual(A.suCosaPer('Partner', 'Appuntamento', 'Meeting/Evento'), ['Incontro N21']);
  for (const [c, t, m] of [['Prospect', 'Appuntamento', 'Avvio'], ['Cliente', 'Appuntamento', 'Avvio'], ['Partner', 'Piano Marketing', 'PM 1a1'], ['Partner', 'Appuntamento', null], ['Partner', 'Contatto', 'Telefonata']])
    assert.deepEqual(A.suCosaPer(c, t, m), [], `${c} ${t} ${m}`);
  assert.equal(A.nomePasso('Motivazione'), 'Il perché');
  assert.deepEqual(['ListaStart', 'OrdineStart', 'Lista nomi', 'RolePlay', 'Telefonate', 'Inaugurazione'].map(A.nomePasso), ['Lista Start', 'Ordine Start', 'Lista Nomi', 'Role Play', 'Telefonate', 'Inaugurazione']);   // come li scrive Ignazio; i nomi salvati non cambiano
  assert.deepEqual(['c/Downline', 'c/Upline'].map(A.nomePasso), ['Counseling a un partner', 'Counseling con l’upline']);   // nota 070 (Ignazio 04/10): leggibili, salvati come prima
  assert.equal(A.riga({ tipo_azione: 'Appuntamento', modalita: 'Counseling', esito: 'c/Downline', completata: true, contatti: { nome: 'Anna' } }, { mioId: 'io', admin: false }).sotto, 'Counseling a un partner • ✅ Completato');
});

prova('«Com\'è andato l\'incontro?» con i passi scelti: quelli scelti, «anche altro» con gli altri, tutti in ordine delle fasi; chiuso o senza scelta → il blocco di sempre', () => {
  const a = { tipo_azione: 'Appuntamento', modalita: 'Avvio', categoria: 'Partner', esito: null, completata: false, su_cosa: ['ListaStart', 'Motivazione'] };
  const inc = A.passiIncontro(a, 'Partner');
  assert.equal(inc.titolo, 'Com\'è andato l\'incontro?');
  assert.deepEqual(inc.scelti, ['Motivazione', 'ListaStart']);                                   // nell'ordine dell'Avvio, non in quello toccato
  assert.deepEqual(inc.altri, ['OrdineStart', 'Lista nomi', 'RolePlay', 'Telefonate', 'Inaugurazione']);
  assert.deepEqual(A.passiFatti(inc.tutti, ['Telefonate', 'Motivazione', 'Sconosciuto']), ['Motivazione', 'Telefonate']);   // il primo è l'esito
  // l'esito è il primo passo fatto nell'ordine delle fasi, gli altri righe in più; un passo di un altro tipo non conta (nota 011: nel foglio non c'è)
  const c = { ...a, modalita: 'Counseling', su_cosa: ['c/Upline'] };
  assert.deepEqual(A.esitoDaiPassi(c, 'Partner', ['c/Upline', 'c/Downline', 'Inaugurazione']), { esito: 'c/Downline', extra: ['c/Upline'] });
  assert.deepEqual(A.esitoDaiPassi(a, 'Partner', ['Telefonate', 'Motivazione']), { esito: 'Motivazione', extra: ['Telefonate'] });
  assert.deepEqual(A.esitoDaiPassi(a, 'Partner', []), { esito: null, extra: [] });
  assert.equal(A.passiIncontro({ ...a, su_cosa: null }, 'Partner'), null);
  assert.equal(A.passiIncontro({ ...a, su_cosa: [] }, 'Partner'), null);
  assert.equal(A.passiIncontro({ ...a, esito: 'RolePlay', completata: true }, 'Partner'), null);   // già chiuso: «Cambia esito» come prima
  assert.equal(A.passiIncontro({ ...a, tipo_azione: 'Piano Marketing', modalita: 'PM 1a1' }, 'Partner'), null);
  assert.equal(A.passiIncontro({ ...a, categoria: null }, 'Prospect'), null);   // un Prospect non ha «Su cosa lavorate?»
});

prova('I passi suggeriti guardano la persona (nota 055, Ignazio 05/10): partner nuovo → i passi del tipo più quelli dell\'Avvio che gli mancano; fermo → i tre della ripresa; concluso o sconosciuto → quelli del tipo', () => {
  const nuovo = { nuovo: true, fermo: false, fatti: ['Motivazione', 'OrdineStart'] };
  // Counseling con un partner nuovo che ha già «Il perché» e «Ordine Start»: i suoi due passi, più Lista Start, Role Play, Telefonate (ordine dell'Avvio prima)
  assert.deepEqual(A.passiSuggeriti('Partner', 'Appuntamento', 'Counseling', nuovo), ['ListaStart', 'RolePlay', 'Telefonate', 'c/Downline', 'c/Upline']);
  // un incontro di Avvio con lo stesso partner: i passi dell'Avvio senza quelli già spuntati (Lista nomi e Inaugurazione restano: non hanno una riga in «Il mio avvio»)
  assert.deepEqual(A.passiSuggeriti('Partner', 'Appuntamento', 'Avvio', nuovo), ['ListaStart', 'Lista nomi', 'RolePlay', 'Telefonate', 'Inaugurazione']);
  // fermo (in pausa): i passi del tipo più Il perché · Lista nomi · Telefonate
  assert.deepEqual(A.passiSuggeriti('Partner', 'Appuntamento', 'Ordine', { nuovo: false, fermo: true, fatti: ['Motivazione'] }), ['Motivazione', 'OrdineStart', 'Lista nomi', 'Telefonate', 'VP Personali']);
  assert.deepEqual(A.PASSI_RIPRESA.map(A.nomePasso), ['Il perché', 'Lista Nomi', 'Telefonate']);
  // Avvio concluso, o persona non ancora letta: i passi del tipo, come prima
  assert.deepEqual(A.passiSuggeriti('Partner', 'Appuntamento', 'Counseling', { nuovo: false, fermo: false, fatti: [] }), ['c/Downline', 'c/Upline', 'Motivazione']);
  assert.deepEqual(A.passiSuggeriti('Partner', 'Appuntamento', 'Counseling', null), ['c/Downline', 'c/Upline', 'Motivazione']);
  assert.deepEqual(A.passiSuggeriti('Prospect', 'Piano Marketing', 'PM 1a1', nuovo), []);   // non è un incontro con un Partner
  // alla chiusura i passi ammessi sono quelli del tipo più quelli scelti fissando (anche dell'Avvio), in un ordine solo; l'esito può essere uno di questi
  const c = { tipo_azione: 'Appuntamento', modalita: 'Counseling', categoria: 'Partner', esito: null, completata: false, su_cosa: ['Telefonate', 'c/Upline'] };
  assert.deepEqual(A.passiAmmessi(c, 'Partner'), ['Motivazione', 'Telefonate', 'c/Downline', 'c/Upline']);
  const inc = A.passiIncontro(c, 'Partner');
  assert.deepEqual(inc.scelti, ['Telefonate', 'c/Upline']); assert.deepEqual(inc.altri, ['Motivazione', 'c/Downline']);
  assert.deepEqual(A.esitoDaiPassi(c, 'Partner', ['c/Upline', 'Telefonate']), { esito: 'Telefonate', extra: ['c/Upline'] });
  assert.deepEqual(A.passiAmmessi({ ...c, categoria: 'Prospect', tipo_azione: 'Piano Marketing' }, 'Prospect'), []);   // senza i passi del tipo niente, anche con su_cosa
});

prova('Senza l\'app (05/10 sera): il ramo del Team o di una Linea, chi non ha un utente attivo, chi condivide escluso, in ordine di nome', () => {
  const sq = [{ partner_id: 'IO', sponsor_id: null, nome: 'FIORITO, IGNAZIO' }, { partner_id: 'A', sponsor_id: 'IO', nome: 'ROSSI, CARLA' }, { partner_id: 'A1', sponsor_id: 'A', nome: 'VERDI, DARIO' },
    { partner_id: 'A2', sponsor_id: 'A', nome: 'ALBI, ZOE' }, { partner_id: 'B', sponsor_id: 'IO', nome: 'BIANCHI, LUCA' }, { partner_id: 'X', sponsor_id: 'ALTRO', nome: 'FUORI, UNO' }];
  const ids = r => r.map(x => x.partner_id);
  assert.deepEqual(ids(A.senzaApp(sq, ['IO', 'A'], 'IO', null)), ['A2', 'B', 'A1']);      // il Team: tutti sotto Ignazio, Carla ha l'app; «Fuori» non è del ramo
  assert.deepEqual(ids(A.senzaApp(sq, ['IO', 'A'], 'IO', 'A')), ['A2', 'A1']);            // la Linea di Carla: lei (con l'app) e i suoi
  assert.deepEqual(ids(A.senzaApp(sq, ['IO'], 'IO', 'A')), ['A2', 'A', 'A1']);            // Carla senza l'app: anche lei
  assert.deepEqual(ids(A.senzaApp(sq, ['IO'], 'IO', 'B')), ['B']);
  assert.deepEqual(A.senzaApp(sq, [], null, null), []); assert.deepEqual(A.senzaApp(null, [], 'IO', null), []);
  const giro = [{ partner_id: 'P', sponsor_id: 'Q', nome: 'P' }, { partner_id: 'Q', sponsor_id: 'P', nome: 'Q' }];   // un anello nei dati non blocca
  assert.deepEqual(ids(A.senzaApp(giro, [], 'P', null)), ['Q']);
});

// ── Punti da trattare e link della chiamata (nota Pagine 026, 05/10) ──
prova('Punti: si leggono solo le righe buone, si aggiungono (puliti, al massimo 30), si spuntano e si tolgono senza toccare l\'elenco di prima', () => {
  assert.deepEqual(A.puntiDi({ punti: [{ t: 'Uno', fatto: 1 }, { t: '  ' }, null, { t: 'Due' }] }), [{ t: 'Uno', fatto: true }, { t: 'Due', fatto: false }]);
  assert.deepEqual(A.puntiDi({}), []); assert.deepEqual(A.puntiDi({ punti: 'x' }), []);
  const p = A.aggiungiPunto([], '  Il piano   in 20 minuti ');
  assert.deepEqual(p, [{ t: 'Il piano in 20 minuti', fatto: false }]);
  assert.equal(A.aggiungiPunto(p, '   '), null);
  assert.equal(A.aggiungiPunto(Array.from({ length: A.MAX_PUNTI }, () => ({ t: 'x', fatto: false })), 'uno di troppo'), null);
  assert.equal(A.aggiungiPunto([], 'a'.repeat(300))[0].t.length, A.MAX_PUNTO);
  const s = A.spuntaPunto(p, 0);
  assert.equal(s[0].fatto, true); assert.equal(p[0].fatto, false);
  assert.deepEqual(A.spuntaPunto(s, 0)[0].fatto, false);
  assert.deepEqual(A.togliPunto([{ t: 'a', fatto: false }, { t: 'b', fatto: false }], 0), [{ t: 'b', fatto: false }]);
  assert.equal(A.contoPunti(s), 'Trattati 1 su 1'); assert.equal(A.contoPunti([]), '');
  assert.deepEqual(A.puntiDaRighe('Uno\n\n  Due  \r\n'), [{ t: 'Uno', fatto: false }, { t: 'Due', fatto: false }]);
  assert.equal(A.puntiDaRighe('\n  \n'), null); assert.equal(A.puntiDaRighe(null), null);
});
prova('Link della chiamata: https:// aggiunto se manca, spazi tolti, roba senza senso → niente', () => {
  assert.equal(A.linkChiamata(' meet.google.com/abc-defg '), 'https://meet.google.com/abc-defg');
  assert.equal(A.linkChiamata('https://zoom.us/j/123?pwd=x'), 'https://zoom.us/j/123?pwd=x');
  assert.equal(A.linkChiamata('HTTP://teams.microsoft.com/l/x'), 'HTTP://teams.microsoft.com/l/x');
  assert.equal(A.linkChiamata(''), null); assert.equal(A.linkChiamata(null), null);
  assert.equal(A.linkChiamata('ci sentiamo su zoom'), null); assert.equal(A.linkChiamata('zoom'), null);
  assert.equal(A.linkChiamata('https://x.it/' + 'a'.repeat(600)).length, A.MAX_LINK);   // tagliato a 500
});
prova('«Dove»: un campo solo: un indirizzo web è il link, il resto è il posto (fino a 200), vuoto toglie tutti e due; il posto si apre nelle Mappe', () => {
  assert.deepEqual(A.doveDa(' meet.google.com/abc '), { link: 'https://meet.google.com/abc', luogo: null });
  assert.deepEqual(A.doveDa('Hotel Villa Rosa, Catania'), { link: null, luogo: 'Hotel Villa Rosa, Catania' });
  assert.deepEqual(A.doveDa('  '), { link: null, luogo: null }); assert.deepEqual(A.doveDa(null), { link: null, luogo: null });
  assert.equal(A.doveDa('x'.repeat(300)).luogo.length, A.MAX_LUOGO);
  assert.equal(A.testoDove({ link: 'https://a.it/b' }), 'https://a.it/b'); assert.equal(A.testoDove({ luogo: 'Sala Blu' }), 'Sala Blu'); assert.equal(A.testoDove({}), '');
  assert.equal(A.linkMappa('Hotel Villa Rosa, Catania'), 'https://maps.apple.com/?q=Hotel%20Villa%20Rosa%2C%20Catania');
});
prova('Il legame del punto che passa al Da fare: l\'appuntamento alla sua persona, la serata al gruppo (LOS = LdS, OPEN = Network 21); gli spazi da riempire niente punti', () => {
  assert.deepEqual(A.legamePunti({ contatto_id: 'c1' }, 'azioni'), { tipo: 'persona', contatto_id: 'c1' });
  assert.equal(A.legamePunti({}, 'azioni'), null);
  assert.deepEqual(A.legamePunti({ tipo: 'Team' }, 'spazi'), { tipo: 'Team' });
  assert.deepEqual(A.legamePunti({ tipo: 'LOS' }, 'spazi'), { tipo: 'LdS' });
  assert.deepEqual(A.legamePunti({ tipo: 'SdS/OPEN' }, 'spazi'), { tipo: 'N21' });
  assert.equal(A.legamePunti({ tipo: 'Piano Marketing' }, 'spazi'), null);
  assert.equal(A.conPunti({ tipo: 'Piano Marketing' }, 'spazi'), false); assert.equal(A.conPunti({ tipo: 'Team' }, 'spazi'), true); assert.equal(A.conPunti({}, 'azioni'), true);
  assert.deepEqual(A.campiLegame(A.legamePunti({ tipo: 'LOS' }, 'spazi')), { contatto_id: null, legato_a: 'LdS' });
  assert.deepEqual(A.campiLegame(A.legamePunti({ contatto_id: 'c1' }, 'azioni')), { contatto_id: 'c1', legato_a: null });
});

// ── Impegni condivisi (nota Pagine 027, 05/10) ──
prova('Impegni ricevuti: quelli del giorno (ora di Roma), i nuovi (non visti e non passati), il titolo «da Ignazio»', () => {
  const r = (id, inizio, o) => ({ origine: 'azione', id, inizio, fine: null, titolo: 'PM 1a1', da_nome: 'Ignazio', visto_il: null, ...o });
  const lista = [r('a', '2026-10-06T16:30:00Z'), r('b', '2026-10-06T22:30:00Z'), r('c', '2026-10-05T08:00:00Z', { visto_il: 'x' })];   // b: le 00:30 del 7 a Roma
  assert.deepEqual(A.ricevutiDelGiorno(lista, '2026-10-06').map(x => x.id), ['a']);
  assert.deepEqual(A.ricevutiDelGiorno(lista, '2026-10-07').map(x => x.id), ['b']);
  assert.deepEqual(A.ricevutiNuovi(lista, '2026-10-06T00:00:00Z').map(x => x.id), ['a', 'b']);
  assert.deepEqual(A.ricevutiNuovi(lista, '2026-10-06T17:00:00Z').map(x => x.id), ['b']);   // «a» è passato
  // Agenda P7 (23/10): «nuovo» = senza risposta: già aperto (visto) ma senza risposta torna; con la risposta no
  const p7 = [r('v', '2026-10-08T16:30:00Z', { visto_il: '2026-10-05T10:00:00Z' }), r('s', '2026-10-08T16:30:00Z', { visto_il: 'x', risposta: 'non_ci_sono' })];
  assert.deepEqual(A.ricevutiNuovi(p7, '2026-10-06T00:00:00Z').map(x => x.id), ['v']);
  assert.equal(A.titoloRicevuto(lista[0]), 'PM 1a1 · da Ignazio');
  assert.equal(A.chiaveRicevuto(lista[0]), 'azione:a');
  assert.equal(A.nomeRisposta('ci_sono'), 'Partecipo'); assert.equal(A.nomeRisposta(null), 'Senza risposta'); assert.equal(A.nomeRispostaDiLui('non_ci_sono'), 'Non può');
});
prova('Le risposte di chi riceve: il conto a parole e i nomi per gruppo', () => {
  const risposte = [{ nome: 'Anna', risposta: 'ci_sono' }, { nome: 'Bruno', risposta: 'ci_sono' }, { nome: 'Carla', risposta: 'non_ci_sono' }, { nome: 'Dino', risposta: null }];
  assert.equal(A.contoRisposte(risposte).testo, 'Partecipano 2 · Non possono 1 · Senza risposta 1');
  assert.equal(A.contoRisposte([]).testo, 'Partecipano 0 · Non possono 0 · Senza risposta 0');
  assert.deepEqual(A.nomiPerRisposta(risposte), { ci_sono: ['Anna', 'Bruno'], non_ci_sono: ['Carla'], senza: ['Dino'] });
});
prova('Chi può condividere: un appuntamento con un Partner (non una telefonata, non un Prospect); una serata di gruppo solo l\'Admin', () => {
  assert.equal(A.puoCondividereAzione({ contatto_id: 'c', tipo_azione: 'Appuntamento', contatti: { categoria: 'Partner' } }), true);
  assert.equal(A.puoCondividereAzione({ contatto_id: 'c', tipo_azione: 'Contatto', contatti: { categoria: 'Partner' } }), false);
  assert.equal(A.puoCondividereAzione({ contatto_id: 'c', tipo_azione: 'Piano Marketing', contatti: { categoria: 'Prospect' } }), false);
  assert.equal(A.puoCondividereAzione({ contatto_id: 'c', tipo_azione: 'Appuntamento', categoria: 'Partner' }), true);
  assert.equal(A.puoCondividereSpazio({ tipo: 'Team' }, true), true); assert.equal(A.puoCondividereSpazio({ tipo: 'Team' }, false), false);
  assert.equal(A.puoCondividereSpazio({ tipo: 'Piano Marketing' }, true), false);
  assert.equal(A.puoCondividereSpazio({ tipo: 'LOS' }, true), true); assert.equal(A.puoCondividereSpazio({ tipo: 'SdS/OPEN' }, true), true); assert.equal(A.puoCondividereSpazio({ tipo: 'SdS/OPEN' }, false), false);   // dall'11/10 (nota 047) la SdS/OPEN del Team, solo l'Admin
  assert.deepEqual(A.CONDIVISIONI_SPAZIO.map(x => x[1]), ['Nessuno', 'Tutto il Team', 'Una Linea']);
});

prova('Nota 005: la Linea come nella Mappa, la parte di una persona (lei compresa), il frontale sopra un codice', () => {
  const sq = [{ partner_id: 'IO', sponsor_id: null, nome: 'IO' }, { partner_id: 'R', sponsor_id: 'IO', nome: 'RUBINO' }, { partner_id: 'M', sponsor_id: 'R', nome: 'NERI, MARCO' },
    { partner_id: 'G', sponsor_id: 'R', nome: 'CONTI, GIULIA' }, { partner_id: 'A', sponsor_id: 'M', nome: 'VILLA, ANNA' }, { partner_id: 'L', sponsor_id: 'M', nome: 'BO, LUCA' },
    { partner_id: 'P', sponsor_id: 'L', nome: 'SALA, PIA' }, { partner_id: 'D', sponsor_id: 'G', nome: 'LUPO, DARIO' }];
  const r = A.ramoDellaLinea(sq, 'R');
  assert.deepEqual(r.map(x => `${x.livello}:${x.partner_id}:${x.sotto}`), ['0:R:6', '1:G:1', '2:D:0', '1:M:3', '2:L:1', '3:P:0', '2:A:0']);
  assert.deepEqual([...A.parteDi(r, 'M')], ['M', 'L', 'P', 'A']);
  assert.deepEqual([...A.parteDi(r, 'P')], ['P']);
  assert.equal(A.parteDi(r, 'X').size, 0);
  assert.equal(A.frontaleDi(sq, 'P', 'IO'), 'R'); assert.equal(A.frontaleDi(sq, 'R', 'IO'), 'R'); assert.equal(A.frontaleDi(sq, 'X', 'IO'), null);
  assert.deepEqual(A.ramoDellaLinea(sq, null), []); assert.equal(A.ramoDellaLinea(sq, 'R', 3).length, 3);
  // senzaApp con il codice della persona: solo la sua parte
  assert.deepEqual(A.senzaApp(sq, ['IO', 'M'], 'IO', 'M').map(x => x.partner_id), ['L', 'P', 'A']);
});


prova('«Ordina da solo» (nota Azioni 025; V4 Vendite 22/10): l\'esito resta per il Cliente, senza «Quando risentirlo?»; l\'attesa «ha ordinato?» non c\'è più', () => {
  assert.equal(A.ESITO_ATTESA_ORDINE, 'Ordina da solo');
  assert.ok(A.fasiPer('Cliente', 'Contatto', 'Telefonata').includes('Ordina da solo'));
  assert.equal(A.giorniRisentire('Ordina da solo'), null);   // niente «Quando risentirlo?»: ordina da solo
  assert.equal(A.attesaOrdini, undefined);   // la regola dell'attesa è tolta: l'esito segna l'account cliente (index.html, accountDaEsito)
});

prova('Nota Pagine 047: SdS/OPEN del Team, ospiti con nome (puliti, senza doppioni, al massimo 30) e chi porta chi per chi organizza', () => {
  assert.equal(A.conOspiti({ origine: 'spazio', tipo: 'SdS/OPEN' }), true);
  assert.equal(A.conOspiti({ origine: 'spazio', tipo: 'Team' }), false);
  assert.equal(A.conOspiti({ origine: 'azione', tipo: 'SdS/OPEN' }), false);
  let l = A.aggiungiOspite(null, '  Anna   Rossi ');
  assert.equal(l.join('|'), 'Anna Rossi');
  l = A.aggiungiOspite(l, 'anna rossi'); assert.equal(l.length, 1);   // doppione
  l = A.aggiungiOspite(l, '   '); assert.equal(l.length, 1);           // vuoto
  l = A.aggiungiOspite(l, 'Luca Bianchi'); assert.equal(l.join('|'), 'Anna Rossi|Luca Bianchi');
  let tanti = []; for (let i = 0; i < 40; i++) tanti = A.aggiungiOspite(tanti, 'Ospite ' + i);
  assert.equal(tanti.length, 30);
  const risp = [{ utente_id: 'u1', nome: 'Carolina', risposta: 'ci_sono' }, { utente_id: 'u2', nome: 'Luca', risposta: 'ci_sono' }, { utente_id: 'u3', nome: 'Pino', risposta: 'non_ci_sono' }];
  const o = A.ospitiPerChiOrganizza(risp, { u1: ['Anna', 'Marco'], u3: ['Zeno'] });
  assert.equal(o.totale, 2); assert.equal(o.nomi.join(' · '), 'Carolina (+ Anna, Marco) · Luca');   // chi non partecipa non conta
  assert.match(A.SDS_DEL_TEAM, /viene creata per tutto il team automaticamente/);
  assert.match(A.FRASE_OSPITI, /Puoi aggiungerli anche più tardi/);
});

prova('Nota Pagine 049: le serate ricevute contano negli scontri e nelle ore libere; «Non posso» libera l\'ora', () => {
  const ric = [{ origine: 'spazio', id: 's1', inizio: A.isoDaRoma('2026-10-12', '21:30'), fine: A.isoDaRoma('2026-10-12', '22:30'), titolo: 'SdS/OPEN', tipo: 'SdS/OPEN', da_nome: 'Ignazio', risposta: null },
    { origine: 'spazio', id: 's2', inizio: A.isoDaRoma('2026-10-12', '18:00'), fine: A.isoDaRoma('2026-10-12', '19:00'), titolo: 'Incontro di Team', tipo: 'Team', da_nome: 'Ignazio', risposta: 'non_ci_sono' },
    { origine: 'spazio', id: 's3', inizio: A.isoDaRoma('2026-10-13', '21:30'), fine: A.isoDaRoma('2026-10-13', '22:30'), titolo: 'LdS', tipo: 'LOS', da_nome: 'Ignazio', risposta: null }];
  const ev = A.ricevutiComeEventi(ric, '2026-10-12', 'io');
  assert.equal(ev.length, 1); assert.equal(ev[0].user_id, 'io'); assert.equal(ev[0]._ricevuto.id, 's1');
  assert.equal(A.sovrapposti(ev, A.isoDaRoma('2026-10-12', '21:00'), 60, null, 'io').length, 1);   // a cavallo
  assert.equal(A.sovrapposti(ev, A.isoDaRoma('2026-10-12', '20:00'), 60, null, 'io').length, 0);   // prima, non a cavallo
  assert.equal(A.sovrapposti(ev, A.isoDaRoma('2026-10-12', '18:00'), 60, null, 'io').length, 0);   // la serata a cui non va
  assert.ok(!A.oreProposte(ev, 60, { vicinoA: 21 * 60, quante: 10 }).includes('21:30'));
});
prova('Nota Pagine 051: la carta «Consegna» si riconosce (Contatto · Presenza · «Consegna · prodotto»); una visita qualsiasi no', () => {
  assert.equal(A.eConsegna({ tipo_azione: 'Contatto', modalita: 'Presenza', note: 'Consegna · Filtro di ricambio' }), true);
  assert.equal(A.eConsegna({ tipo_azione: 'Contatto', modalita: 'Presenza', note: 'passo a trovarla' }), false);
  assert.equal(A.eConsegna({ tipo_azione: 'Contatto', modalita: 'Telefonata', note: 'Riordino · Filtro' }), false);
  assert.equal(A.eConsegna(null), false);
});
prova('Nota Pagine 061: «Partecipa» toglie dalle Conferme, «Non può» le mette subito come da spostare (qualunque giorno); conta la risposta dopo l\'ultimo «Sposta»', () => {
  const adesso = '2026-10-19T10:00:00Z';
  const az = (id, giorno, ora, extra) => ({ id, tipo_azione: 'Appuntamento', modalita: 'Avvio', inizio: A.isoDaRoma(giorno, ora), completata: false, contatti: { nome: 'Valentina' }, ...extra });
  const conferme = A.confermeDaFare([az('a1', '2026-10-19', '17:15'), az('a2', '2026-10-19', '18:00')], adesso);
  assert.equal(conferme.length, 2);
  const condivise = [az('a1', '2026-10-19', '17:15', { condiviso_con: 'u-val' }), az('a2', '2026-10-19', '18:00', { condiviso_con: 'u-isa' }), az('a3', '2026-10-25', '21:00', { condiviso_con: 'u-val' })];
  const risposte = { a1: { risposta: 'ci_sono', risposto_il: '2026-10-19T09:00:00Z' }, a3: { risposta: 'non_ci_sono', risposto_il: '2026-10-19T09:30:00Z' } };
  let r = A.confermeConRisposte(conferme, condivise, risposte, adesso);
  assert.deepEqual(r.map(x => x.id + (x.nonPuo ? ':non' : '')), ['a2', 'a3:non']);   // a1 confermato dal Partner; a3 tra sei giorni, subito
  assert.match(A.testoConferma(r[1], adesso), /^Non può · da spostare · Avvio · 25\/10\/2026 ore 21:00$/);
  assert.match(A.testoConferma(r[0], adesso), /^Da confermare · /);
  // spostato dopo la risposta: la vecchia risposta non conta più, si aspetta la nuova
  const spostate = condivise.map(a => a.id === 'a3' ? { ...a, spostato_il: '2026-10-19T09:45:00Z' } : a);
  r = A.confermeConRisposte(conferme, spostate, risposte, adesso);
  assert.deepEqual(r.map(x => x.id), ['a2']);
  r = A.confermeConRisposte(conferme, spostate, { ...risposte, a3: { risposta: 'non_ci_sono', risposto_il: '2026-10-19T09:50:00Z' } }, adesso);
  assert.deepEqual(r.map(x => x.id + (x.nonPuo ? ':non' : '')), ['a2', 'a3:non']);
  // cambia idea: da «Non può» a «Partecipa» la riga sparisce
  assert.deepEqual(A.confermeConRisposte(conferme, condivise, { a3: { risposta: 'ci_sono', risposto_il: '2026-10-19T09:40:00Z' } }, adesso).map(x => x.id), ['a1', 'a2']);
  // senza risposte le Conferme restano come prima
  assert.deepEqual(A.confermeConRisposte(conferme, [], {}, adesso).map(x => x.id), ['a1', 'a2']);
});
prova('«Cosa avete fatto?» a elenco (nota Azioni 031): le voci del tipo, prima le previste; l\'esito dalle spunte; solo «Altro» → esito «Altro»', () => {
  const a = { tipo_azione: 'Appuntamento', categoria: 'Partner', modalita: 'Avvio', su_cosa: ['ListaStart'], inizio: '2026-10-19T10:00:00Z', esito: null, completata: false };
  const v = A.vociIncontro(a, 'Partner');
  assert.deepEqual(v.previsti, ['ListaStart']);
  assert.equal(v.voci[0], 'ListaStart'); assert.equal(v.voci.length, 7); assert.equal(v.ordine[0], 'Motivazione');
  assert.deepEqual(A.esitoDaVoci(v.ordine, ['RolePlay', 'Motivazione'], ''), { esito: 'Motivazione', extra: ['RolePlay'] });
  assert.deepEqual(A.esitoDaVoci(v.ordine, [], 'ci vediamo alla serata'), { esito: 'Altro', extra: [] });
  assert.deepEqual(A.esitoDaVoci(v.ordine, [], ''), { esito: null, extra: [] });
  // ogni tipo con le sue voci: il Counseling le sue tre
  assert.deepEqual(A.vociIncontro({ ...a, modalita: 'Counseling', su_cosa: null }, 'Partner').voci.slice().sort(), ['Motivazione', 'c/Downline', 'c/Upline'].sort());
  // non un appuntamento, o già chiuso: niente elenco
  assert.equal(A.vociIncontro({ ...a, tipo_azione: 'Piano Marketing' }, 'Partner'), null);
  assert.equal(A.vociIncontro({ ...a, esito: 'RolePlay', completata: true }, 'Partner'), null);
  // già chiuso e «Cambia esito» toccato (nota 032): lo stesso elenco, con l'esito già dato spuntato e il titolo «Esito»
  const c = A.vociIncontro({ ...a, modalita: 'Lista/Contatti', su_cosa: null, esito: 'Telefonate', completata: true }, 'Partner', true);
  assert.deepEqual([c.chiuso, c.fatti, c.titolo], [true, ['Telefonate'], 'Esito']);
  // chiuso con «Altro»: in «Cambia esito» resta acceso
  const g = A.passiEsito({ ...a, su_cosa: null, esito: 'Altro', completata: true }, 'Partner');
  assert.equal(g[0].attuale, 'Altro'); assert.ok(g[0].bottoni.includes('Altro'));
});

prova('Nota Azioni 080 (Ignazio 30/10): nell\'elenco degli appuntamenti «Rimandato» e «No Show»; da soli danno quell\'esito, senza passi; PM e Follow Up come prima', () => {
  const a = { tipo_azione: 'Appuntamento', categoria: 'Partner', modalita: 'Counseling', su_cosa: null, inizio: '2026-10-30T08:00:00Z', esito: null, completata: false };
  for (const m of ['Avvio', 'Laboratorio', 'Counseling', 'Lista/Contatti', 'Meeting/Evento', 'Ordine']) {
    const v = A.vociIncontro({ ...a, modalita: m }, 'Partner');
    assert.deepEqual(v.nonAvvenuti, ['Rimandato', 'No Show'], m);
    assert.ok(!v.voci.includes('Rimandato') && !v.ordine.includes('No Show'), m);   // stanno a parte, non tra le cose fatte
  }
  const v = A.vociIncontro(a, 'Partner');
  assert.deepEqual(A.esitoDaVoci(v.ordine, ['Rimandato'], ''), { esito: 'Rimandato', extra: [] });
  assert.deepEqual(A.esitoDaVoci(v.ordine, ['No Show'], ''), { esito: 'No Show', extra: [] });
  assert.deepEqual(A.esitoDaVoci(v.ordine, ['c/Upline', 'Rimandato'], 'x'), { esito: 'Rimandato', extra: [] });   // se arrivano insieme vince «non è avvenuto»
  // chiuso con «Rimandato» e «Cambia esito» toccato: l'elenco con «Rimandato» spuntato
  assert.deepEqual(A.vociIncontro({ ...a, esito: 'Rimandato', completata: true }, 'Partner', true).fatti, ['Rimandato']);
  // PM e Follow Up: il loro «È avvenuto?», com'era
  assert.deepEqual(A.passiEsito({ ...a, tipo_azione: 'Piano Marketing', categoria: 'Prospect', modalita: 'PM 1a1' }, 'Prospect')[0].bottoni, ['Fatto', 'Rimandato', 'No Show']);
  assert.deepEqual(A.passiEsito({ ...a, tipo_azione: 'Follow Up', categoria: 'Prospect', modalita: 'Personale' }, 'Prospect')[0].bottoni, ['Fatto', 'Rimandato', 'No Show']);
});

prova('Nota Pagine 066 (Ignazio 19/10): le risposte nuove a chi ha fissato: partecipa e non può; le serate in una riga; quelle già viste non tornano', () => {
  const adesso = '2026-10-19T10:00:00Z';
  const a1 = { id: 'a1', modalita: 'Avvio', inizio: A.isoDaRoma('2026-10-20', '17:15') }, a2 = { id: 'a2', tipo_azione: 'Follow Up', inizio: A.isoDaRoma('2026-10-19', '18:00') };
  const azioni = [{ a: a1, r: { utente_id: 'u1', nome: 'Valentina Pellegrini', risposta: 'ci_sono', risposto_il: 't1' } }, { a: a2, r: { utente_id: 'u2', nome: 'Mario', risposta: 'non_ci_sono', risposto_il: 't2' } }];
  const serate = [{ s: { id: 's1', inizio: A.isoDaRoma('2026-10-21', '21:30') }, titolo: 'SdS/OPEN', risposte: [
    { utente_id: '1', nome: 'Carolina', risposta: 'ci_sono' }, { utente_id: '2', nome: 'Luca Bianchi', risposta: 'ci_sono' }, { utente_id: '3', nome: 'Pino', risposta: 'non_ci_sono' }, { utente_id: '4', nome: 'Zeno', risposta: null }] }];
  const r = A.risposteNuove({ azioni, serate, viste: new Set(), adessoIso: adesso });
  assert.deepEqual(r.righe.map(x => x.testo), [
    'Mario non può · Follow Up, oggi alle 18:00 · da spostare',
    'Valentina partecipa · Avvio, domani alle 17:15',
    'SdS/OPEN di mer 21/10 alle 21:30: 3 nuove risposte · partecipano Carolina e Luca, non può Pino']);
  assert.equal(r.chiavi.length, 5);   // 2 appuntamenti + 3 risposte alla serata (chi non ha risposto non conta)
  // viste: non tornano; una risposta nuova alla serata sì, da sola
  const viste = new Set(r.chiavi);
  assert.equal(A.risposteNuove({ azioni, serate, viste, adessoIso: adesso }).righe.length, 0);
  serate[0].risposte[3].risposta = 'ci_sono';
  assert.deepEqual(A.risposteNuove({ azioni, serate, viste, adessoIso: adesso }).righe.map(x => x.testo), ['SdS/OPEN di mer 21/10 alle 21:30: 1 nuova risposta · partecipa Zeno']);
  // cambia idea: è una risposta nuova
  azioni[0].r = { ...azioni[0].r, risposta: 'non_ci_sono', risposto_il: 't3' };
  assert.match(A.risposteNuove({ azioni, serate: [], viste, adessoIso: adesso }).righe[0].testo, /^Valentina non può · Avvio, domani alle 17:15 · da spostare$/);
});
prova('Agenda P5b (23/10): personeConApp — le persone del gruppo che usano l\'app, dai dati: nel ramo, mai il codice di chi manda, una per codice', () => {
  const squadra = [{ partner_id: 'A1', sponsor_id: 'ME' }, { partner_id: 'B1', sponsor_id: 'A1' }, { partner_id: 'Z9', sponsor_id: 'ALTRO' }];
  const utenti = [{ partner_id: 'B1', nome_cognome: 'Persona B' }, { partner_id: 'ME', nome_cognome: 'Io' }, { partner_id: 'A1', nome_cognome: 'Persona A' },
    { partner_id: 'A1', nome_cognome: 'Persona A bis' }, { partner_id: 'Z9', nome_cognome: 'Fuori' }, { partner_id: null, nome_cognome: 'Senza codice' }];
  assert.deepEqual(A.personeConApp(squadra, utenti, 'ME').map(p => p.partner_id + ':' + p.nome), ['A1:Persona A', 'B1:Persona B']);
  assert.deepEqual(A.personeConApp([], utenti, 'ME'), []); assert.deepEqual(A.personeConApp(squadra, null, 'ME'), []);
});

prova('Nota 109 (Ignazio 28/10): un appuntamento con più persone resta UNO — stesso partner, stessa ora, stesso tipo e sottotipo; le telefonate restano una per riga', () => {
  const p = (id, nome, ora = '21:00', mod = 'Counseling', user = 'io', tipo = 'Appuntamento') => ({ ...ev(id, '2026-09-21', ora, 60, tipo), modalita: mod, user_id: user, contatti: { nome, categoria: 'Partner' } });
  const tutti = A.incontri([p('a', 'Persona A'), p('b', 'Persona B'), p('c', 'Persona C', '22:00'), p('d', 'Persona D', '21:00', 'Avvio'), p('e', 'Persona E', '21:00', 'Counseling', 'altro'),
    { ...p('t1', 'Persona T', '21:00', 'Telefonata', 'io', 'Contatto') }, { ...p('t2', 'Persona U', '21:00', 'Telefonata', 'io', 'Contatto') }]);
  assert.deepEqual(tutti.map(x => (x._persone ? x._persone.map(y => y.id).join('+') : x.id)), ['a+b', 'c', 'd', 'e', 't1', 't2']);
  const opz = { mioId: 'io', admin: false };
  assert.equal(A.riga(tutti[0], opz).titolo, 'Counseling · Persona A, Persona B');
  const quattro = A.incontri(['a', 'b', 'c', 'd'].map(x => p(x, 'Persona ' + x.toUpperCase())))[0];
  assert.equal(A.riga(quattro, opz).titolo, 'Counseling · Persona A, Persona B (+2)');
  // completato quando lo sono tutte
  const mezzo = A.incontri([{ ...p('a', 'Persona A'), completata: true, esito: 'Fatto' }, p('b', 'Persona B')])[0];
  assert.match(A.riga(mezzo, opz).sotto, /Da completare/);
  // un incontro, un punto nel Mese e 1 nel conto del giorno (Oggi e Agenda)
  assert.equal(A.puntiGiorni([p('a', 'Persona A'), p('b', 'Persona B')], ['2026-09-21'])['2026-09-21'].quanti, 1);
  assert.equal(A.programmaDelGiorno({ azioni: [p('a', 'Persona A'), p('b', 'Persona B'), p('c', 'Persona C', '22:00')], giorno: '2026-09-21', opz }).voci.length, 2);
});

prova('Nota 120 (Ignazio 28/10): la stessa persona non entra due volte nello stesso incontro; le scelte in più di «Cosa avete fatto?» sono una riga sola', () => {
  const p = (id, contatto, nome, esito) => ({ ...ev(id, '2026-09-21', '10:00', 60, 'Appuntamento'), modalita: 'Lista/Contatti', user_id: 'io', contatto_id: contatto, completata: true, esito, contatti: { nome, categoria: 'Partner' } });
  const opz = { mioId: 'io', admin: false };
  const una = A.incontri([p('a', 'c1', 'Persona A', 'ListaNomi'), p('b', 'c1', 'Persona A', 'Telefonate')]);
  assert.equal(una.length, 1); assert.equal(una[0].id, 'a'); assert.ok(!una[0]._persone);
  assert.deepEqual(una[0]._piuEsiti, ['Telefonate']);
  assert.equal(A.riga(una[0], opz).titolo, 'Lista/Contatti · Persona A');
  assert.match(A.riga(una[0], opz).sotto, new RegExp(`${A.nomePasso('ListaNomi')} · ${A.nomePasso('Telefonate')}`));
  // con un'altra persona: due persone, non tre; la prima tiene le sue scelte
  const due = A.incontri([p('a', 'c1', 'Persona A', 'ListaNomi'), p('x', 'c2', 'Persona B', 'ListaNomi'), p('b', 'c1', 'Persona A', 'Telefonate')]);
  assert.equal(due.length, 1); assert.deepEqual(due[0]._persone.map(x => x.id), ['a', 'x']); assert.deepEqual(due[0]._persone[0]._piuEsiti, ['Telefonate']);
  assert.equal(A.riga(due[0], opz).titolo, 'Lista/Contatti · Persona A, Persona B');
  assert.equal(A.puntiGiorni([p('a', 'c1', 'Persona A', 'ListaNomi'), p('b', 'c1', 'Persona A', 'Telefonate')], ['2026-09-21'])['2026-09-21'].quanti, 1);
});

prova('Nota 141: le schede con lo stesso codice Amway (titolare e collaboratore), prima quella col nome della Mappa; le altre della persona scelta', () => {
  const schede = [{ id: 's1', nome: 'Persona Socio', codice_amway: 'AB1' }, { id: 's2', nome: 'Carla  rossi', codice_amway: 'AB1' }, { id: 's3', nome: 'Persona Tre', codice_amway: 'CD2' }];
  assert.deepEqual(A.schedeDelCodice('AB1', schede, 'Carla Rossi').map(x => x.id), ['s2', 's1']);
  assert.deepEqual(A.schedeDelCodice(null, schede), []);
  assert.deepEqual(A.stessoCodiceDi({ id: 's1' }, schede).map(x => x.id), ['s2']);
  assert.deepEqual(A.stessoCodiceDi({ id: 's3' }, schede), []);              // solo lei con quel codice
  assert.deepEqual(A.stessoCodiceDi({ id: 'senza-codice' }, schede), []);   // un Prospect, una scheda senza codice
  assert.deepEqual(A.stessoCodiceDi({ id: null, nome: 'scheda nuova' }, schede), []);
});

prova('Note 212 e 215: le telefonate a meno di un\'ora della stessa persona diventano un blocco solo «N telefonate»; aperte col tocco tornano separate; il resto resta uguale', () => {
  const z = (h, m) => new Date(Date.UTC(2026, 10, 30, h - 1, m)).toISOString();
  const t = (id, h, m, o = {}) => ({ id, user_id: 'u1', tipo_azione: 'Contatto', inizio: z(h, m), fine: z(h, m + 5), completata: false, esito: null, contatti: { nome: id }, ...o });
  const pm = { id: 'pm', user_id: 'u1', tipo_azione: 'Piano Marketing', inizio: z(10, 0), fine: z(11, 0) };
  const ev = [t('a', 10, 0), t('b', 10, 5), t('c', 10, 20), t('d', 11, 0), t('x', 10, 5, { user_id: 'u2' }), t('q', 10, 10, { data_scelta: z(10, 10) }), pm];
  const r = A.raggruppaTelefonate(ev, new Set());
  const g = r.filter(e => e._telefonate);
  assert.equal(g.length, 1);
  assert.deepEqual(g[0]._telefonate.map(e => e.id), ['a', 'b', 'c', 'd']);   // nota 215: d comincia 35 minuti dopo la fine di c, meno di un'ora
  assert.equal(g[0].id, 'tel-a'); assert.equal(g[0].inizio, z(10, 0)); assert.equal(g[0].fine, z(11, 5));
  assert.deepEqual(r.filter(e => !e._telefonate).map(e => e.id).sort(), ['pm', 'q', 'x']);   // un'altra persona, dalla coda e appuntamenti restano a sé
  assert.deepEqual(A.raggruppaTelefonate(ev, new Set(['tel-a'])), ev);   // aperto: come prima
  assert.deepEqual(A.raggruppaTelefonate([t('a', 10, 0), t('d', 11, 10)], new Set()).map(e => e.id), ['a', 'd']);   // un'ora o più dalla fine: ognuna a sé
  const PAG = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../pagina-agenda.js'), 'utf8');
  assert.match(PAG, /A\.disposizioneGiorno\(\[\.\.\.A\.raggruppaTelefonate\(eventi, AG\.telAperti\), \.\.\.blocchiCose\]\)/);
  assert.match(PAG, /A\.disposizioneGiorno\(A\.raggruppaTelefonate\(A\.incontri\(A\.eventiDelGiorno\(AG\.azioni, g\)\), AG\.telAperti\)/);
  assert.match(PAG, /if \(tg\) return bloccoTelefonate\(tg\);/); assert.match(PAG, /if \(b\.tel\) return finePosaTelefonate\(b, velo\);/);
});

console.log(`\n${ok} prove superate`);
