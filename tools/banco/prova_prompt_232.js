// Prova della nota Pagine 232 (Ignazio 03/12/2026: «utilizziamo solo la parte PLAT di ogni nota elaborata con [BSM] e [IF]»; «si» ai libri):
// con «Copia» il prompt si porta dietro il PLAT corto delle 2-3 righe di `n21_plat` più adatte (regola dei temi), per tutte e due.
// Toglie anche la riga Evernote della 231. Dati finti (nessun testo vero delle note). Uso: node tools/banco/prova_prompt_232.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../../lista.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let ok = 0;
const prova = (nome, fn) => { try { fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); } };

const righe = [
  { id: 't1', tipo: 'traccia', oratore: 'Oratore Uno', titolo: 'Traccia sui no', bsm: 'Azione', temi: ['Paure', 'Costanza', 'Dare Seguito'], plat: 'Punti: finto uno', aggiornata_il: '2026-10-06' },
  { id: 't2', tipo: 'traccia', oratore: 'Oratore Due', titolo: 'Traccia sui contatti', bsm: 'Lista e Contatti', temi: ['Contatti', 'Obiettivi'], plat: 'Punti: finto due', aggiornata_il: '2026-11-26' },
  { id: 't3', tipo: 'traccia', oratore: 'Oratore Tre', titolo: 'Traccia avanzata', bsm: 'Training avanzato', temi: ['Paure', 'Dare Seguito', 'Costanza'], plat: 'Punti: finto tre', aggiornata_il: '2026-12-01' },
  { id: 'l1#1', tipo: 'libro', oratore: 'Autore Finto', titolo: 'Libro finto', capitolo: 'Cap. 1 · Non mollare', temi: ['Costanza', 'Paure'], plat: 'Punti: finto libro 1', aggiornata_il: '2026-11-01' },
  { id: 'l1#2', tipo: 'libro', oratore: 'Autore Finto', titolo: 'Libro finto', capitolo: 'Cap. 2 · Ancora', temi: ['Costanza', 'Paure', 'Dare Seguito'], plat: 'Punti: finto libro 2', aggiornata_il: '2026-11-01' },
  { id: 't4', tipo: 'traccia', oratore: 'Oratore Quattro', titolo: 'Traccia lontana', bsm: 'Ispirazione', temi: ['Famiglia'], plat: 'Punti: finto quattro', aggiornata_il: '2026-12-02' },
];

prova('Ogni prompt ha i suoi temi, solo parole della riga «MB21:» (niente «Lista» né «Persone»)', () => {
  const PAROLE = 'Tempo Soldi Paure Credere Decisione Famiglia Piramide Critiche Amici Contatti Mercato Prodotti Entusiasmo Costanza Invito Sistema PM Avvio Sponsorizzare Duplicazione Obiettivi Leadership Relazioni Mentalità'.split(' ').concat(['Dare Seguito']);
  assert.deepEqual(Object.keys(L.TEMI_PROMPT).sort(), ['agenda_1a1', 'feedback', 'follow_up', 'perche_no', 'piano_30_60_90', 'prepara_telefonata', 'primo_contatto', 'riconnessione', 'ripresa_no', 'verso_livello']);   // nota 244: + verso_livello; nota 249: + riconnessione
  for (const [k, v] of Object.entries(L.TEMI_PROMPT)) for (const t of v.temi) assert.ok(PAROLE.includes(t), k + ': ' + t);
});

prova('«Riprendere un no» (Prospect): 3 righe, più punti prima, una sola per libro, niente Training avanzato, niente sotto i 2 punti', () => {
  // le regole della scelta con i temi della nota 232 (dalla 236 i temi veri sono altri: prova_prompt_236.js)
  L.TEMI_PROMPT.no_232 = { temi: ['Paure', 'Dare Seguito', 'Costanza'], bsm: ['Azione', 'Dare Seguito'] };
  L.TEMI_PROMPT.primo_232 = { temi: ['Contatti'], bsm: ['Lista e Contatti'] };
  const s = L.scegliPlat(righe, 'no_232', true);
  assert.deepEqual(s.map(r => r.id), ['t1', 'l1#2']);   // t1: 3 temi + Azione = 7; l1#2: 3 temi = 6 (l1#1 = 4, stesso libro); t3 escluso; t2 e t4 sotto 2 punti
  assert.deepEqual(L.scegliPlat(righe, 'no_232', false).map(r => r.id), ['t1', 't3', 'l1#2']);   // per un Partner il Training avanzato entra
  assert.deepEqual(L.scegliPlat(righe, 'primo_232', true).map(r => r.id), ['t2']);
  assert.deepEqual(L.scegliPlat(righe, 'codice_sconosciuto', true), []);
  assert.deepEqual(L.scegliPlat([], 'ripresa_no', true), []);   // tabella vuota o spenta
});

prova('Il testo copiato: il prompt, una riga vuota, l\'invito a basarsi sul materiale e le righe numerate con oratore, titolo e capitolo', () => {
  const s = L.scegliPlat(righe, 'no_232', true);
  const t = L.conPlat('Prompt finto', s);
  assert.ok(t.startsWith('Prompt finto\n\nMateriale N21 per questo caso'));
  assert.match(t, /accanto a ogni consiglio scrivi da dove viene \(oratore o autore e titolo\)/);
  assert.match(t, /\n\n1\. Oratore Uno — «Traccia sui no» \(traccia BSM: Azione\)\nPunti: finto uno/);
  assert.match(t, /\n\n2\. Autore Finto — «Libro finto», cap\. «Cap\. 2 · Ancora» \(libro\)\nPunti: finto libro 2$/);
  assert.equal(L.conPlat('Prompt finto', []), 'Prompt finto');   // senza materiale: come prima
});

prova('Nella scheda: letta una volta, la riga con i nomi sotto il riquadro, «Copia» con il materiale; la riga Evernote della 231 non c\'è più', () => {
  const pag = leggi('pagina-lista.js');
  assert.match(pag, /supa\.from\('n21_plat'\)\.select\('id, tipo, oratore, titolo, capitolo, bsm, temi, plat, aggiornata_il'\)\.eq\('attivo', true\)/);
  assert.match(pag, /MB21Lista\.scegliPlat\(await leggiPlat\(\), scelta\.voce\.codice, scelta\.voce\.categoria === 'Prospect'( \|\| [^)]*\))?\)/);
  assert.match(pag, /📚 Con la copia aggiungo il materiale N21: /);
  assert.match(pag, /MB21Lista\.testoDaCopiare\(scritto, plat, ultima, traccia\) : MB21Lista\.conPlat\(scritto, plat, traccia\)/);   // dalla 246 anche la traccia scelta   // dalla nota 235 anche l'ultima risposta di Claude
  assert.doesNotMatch(pag, /conEvernote|RIGA_EVERNOTE/);
  assert.equal(L.conEvernote, undefined);
});

prova('La migrazione: tabella nuova con id, guid, tipo, capitolo; RLS, GRANT, interruttore; nessun testo delle note nel repo', () => {
  const mig = leggi('supabase/migrations/20261203120000_n21_plat.sql');
  const codice = mig.split('\n').filter(r => !r.startsWith('--')).join('\n');
  assert.match(codice, /create table if not exists public\.n21_plat/);
  assert.match(codice, /id text primary key/); assert.match(codice, /tipo text not null default 'traccia' check \(tipo in \('traccia', 'libro'\)\)/);
  assert.match(codice, /alter table public\.n21_plat enable row level security/);
  assert.match(codice, /using \(public\.utente_corrente\(\) is not null\)/);
  assert.match(codice, /revoke all on public\.n21_plat from public, anon;/);
  assert.match(codice, /revoke execute on function public\.plat_accendi\(boolean\) from public, anon;/);
  assert.match(codice, /if not public\.prompt_chi_puo\(\) then raise exception/);
  assert.doesNotMatch(codice, /insert into|\bdrop\b|alter table public\.(?!n21_plat)/i);   // solo struttura, niente dati
});

console.log(`${ok} prove superate`);
