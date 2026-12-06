// Prova della nota Pagine 226 (Ignazio 02/12/2026: «Per quanto riguarda i tag, dobbiamo ampliare, oltre a compito e note … anche nei feedback, abitudini,
// ovunque ci sia #»; «A»: un'abitudine conta una volta sola). La #parola è un tag in ogni testo libero: compiti, abitudini, note, punti e feedback degli
// appuntamenti, nome e punti degli spazi, note della scheda, Coach Yes, Sharing, note del libro, Modelli personali. Stessa regola (tagDi) e stessa pastiglia
// (testoConTag); la sezione Tag li raccoglie a gruppi dicendo dove stanno, con UNA lettura (tag_di, funzione nuova). Codice vero, dati finti.
// Uso: node tools/banco/prova_tag_ovunque_226.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const A = require('../../agenda.js');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const PA = leggi('pagina-agenda.js'), PL = leggi('pagina-lista.js'), PS = leggi('pagina-sharing.js'), PB = leggi('pagina-libri.js');
const MIG = leggi('supabase/migrations/' + fs.readdirSync(path.join(__dirname, '../../supabase/migrations')).find(f => f.endsWith('_tag_di.sql')));
const pezzo = (src, inizio) => { const da = src.indexOf(inizio); assert.ok(da >= 0, inizio); return src.slice(da, src.indexOf('\n}\n', da) + 3); };
let ok = 0;
const prove = [];
const prova = (nome, fn) => prove.push([nome, fn]);
const OGGI = '2026-12-02';
const DATI = {
  cose: [{ id: 'c1', testo: 'Chiamare Persona Uno #squadra', giorno: OGGI, scala: 'giorno' },
    { id: 'h2', testo: 'Leggere 15 minuti #crescita', giorno: OGGI, ripeti: 'giorno' },
    { id: 'h1', testo: 'Leggere 15 minuti #crescita', giorno: '2026-12-01', ripeti: 'giorno', fatto_il: '2026-12-01T20:00:00Z' },
    { id: 'h0', testo: 'Leggere 15 minuti #crescita', giorno: '2026-11-30', ripeti: 'giorno', fatto_il: '2026-11-30T20:00:00Z' }],
  azioni: [{ id: 'a1', note: 'portare il catalogo #squadra', punti: [{ t: 'parlare di #crescita' }], riflessione: [{ chiave: 'migliorare', risposta: 'ascoltare di più #crescita' }] }],
  spazi: [{ id: 's1', tipo: 'Team', nome: 'Serata #rubino', inizio: '2026-12-03T19:00:00Z', durata: 120, punti: null }],
  contatti: [{ id: 'k1', nome: 'Persona Due', categoria: 'Prospect', note: 'vedi #squadra' }],
  coach: [{ id: 'n1', contatto_id: 'k1', testo: '#1 obiettivo: ascoltare' }, { id: 'n2', contatto_id: 'k1', testo: 'riprendere #crescita' }],
  sharing: [{ id: 'd1', contatto_id: 'k1', note: 'piaciuta #squadra' }],
  libri: [{ id: 'g1', data: '2026-11-29', libro: 'Libro finto', note_libro: 'capitolo 3 #crescita' }],
  modelli: [{ id: 'm1', testo: 'Rileggere gli obiettivi #crescita', modello: 'Mattina' }],
};

prova('Ogni testo libero conta: compiti, abitudini, appuntamenti (note, punti, feedback), spazi, persone (scheda, Coach Yes, Sharing), libri, modelli', () => {
  const v = A.vociTag(DATI, OGGI);
  assert.deepEqual(v.map(x => `${x.gruppo}:${x.tag.join('/')}`), ['compiti:squadra', 'abitudini:crescita', 'appuntamenti:squadra/crescita', 'spazi:rubino',
    'persone:squadra', 'persone:crescita', 'persone:squadra', 'libri:crescita', 'modelli:crescita']);   // «#1» non è un tag
  assert.deepEqual(A.GRUPPI_TAG.map(g => g[0]), ['compiti', 'abitudini', 'appuntamenti', 'spazi', 'persone', 'libri', 'modelli']);
});
prova('«A»: un\'abitudine conta una volta sola, con la sua serie (tre copie → una voce)', () => {
  const ab = A.vociTag(DATI, OGGI).filter(x => x.gruppo === 'abitudini');
  assert.equal(ab.length, 1); assert.equal(ab[0].riga.serie, 2); assert.equal(ab[0].riga.aperta.id, 'h2');
});
prova('I conti per tag (ogni voce una volta) e dove sta il tag', () => {
  const v = A.vociTag(DATI, OGGI);
  assert.deepEqual(A.riepilogoVoci(v), [{ tag: 'crescita', n: 5 }, { tag: 'squadra', n: 4 }, { tag: 'rubino', n: 1 }]);
  const app = v.find(x => x.gruppo === 'appuntamenti');
  assert.equal(A.doveTag(app, 'crescita'), 'nei punti · nel feedback'); assert.equal(A.doveTag(app, 'squadra'), 'nelle note');
  assert.equal(A.doveTag(v.find(x => x.id === 'c:n2'), 'crescita'), 'Coach Yes');
  assert.equal(A.doveTag(v.find(x => x.gruppo === 'compiti'), 'squadra'), '');
});
prova('Una lettura sola (tag_di), e se la funzione non c\'è ancora le due letture di prima', () => {
  const l = pezzo(PA, 'async function leggiTag');
  assert.match(l, /const t = await dbq\('tag ovunque', supa\.rpc\('tag_di', \{ p_utente: visto\(\)\.id \}\)\);/);
  assert.match(l, /if \(!t\.error && t\.data && Array\.isArray\(t\.data\.cose\)\) r = /);
  assert.match(l, /dbq\('tag nei compiti'/);
});
prova('La funzione nuova: solo un\'aggiunta, security invoker, chi chiama deve essere entrato, revoke da public e anon, grant ad authenticated', () => {
  assert.doesNotMatch(MIG.replace(/^--.*$/gm, ''), /\b(alter table|create policy|create trigger|drop|insert into|delete from)\b/i);
  assert.match(MIG, /create or replace function public\.tag_di\(p_utente uuid\) returns jsonb\nlanguage plpgsql stable security invoker set search_path = public as \$\$/);
  assert.match(MIG, /if public\.utente_corrente\(\) is null then raise exception/);
  assert.match(MIG, /revoke execute on function public\.tag_di\(uuid\) from public, anon;\ngrant execute on function public\.tag_di\(uuid\) to authenticated;/);
  for (const k of ['cose', 'azioni', 'spazi', 'contatti', 'coach', 'sharing', 'libri', 'modelli']) assert.match(MIG, new RegExp(`'${k}', coalesce\\(`), k);
});
prova('La pastiglia dove quei testi si leggono: feedback, foglio dello spazio, note e Coach Yes della scheda, Sharing, I miei libri; il tocco porta alla sezione Tag', () => {
  assert.match(PA, /<span>\$\{f\.migliorare \? testoConTag\(f\.migliorare\)/); assert.match(PA, /<span class="fb-a">\$\{testoConTag\(f\.migliorare\)\}<\/span>/);
  assert.match(PA, /<h3>\$\{testoConTag\(S\.titolo\(s\)\)\}/);
  assert.match(PL, /\$\{testo\('note', 'Note', c\.note, \{ max: MB21Lista\.MAX_NOTA_PERSONA, pieno: true \}\)\}\$\{typeof tagFilaHtml === 'function' \? tagFilaHtml\(c\.note\) : ''\}/);
  assert.match(PL, /testoConTag\(n\.testo\)/); assert.match(PS, /testoConTag\(k\.note\)/); assert.match(PB, /testoConTag\(x\.testo\)/);
  assert.match(PA, /if \(ST\.tab !== 'agenda'\) \{ AG\.tag = t\.dataset\.tag; AG\.vista = 'tag';/);
});

(async () => {
  for (const [nome, fn] of prove) {
    try { await fn(); ok++; console.log('OK  ' + nome); } catch (e) { console.error('NO  ' + nome); console.error(e); process.exit(1); }
  }
  console.log(`${ok} prove superate`);
})();
