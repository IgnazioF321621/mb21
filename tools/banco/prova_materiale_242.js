// Prova della nota Pagine 242 (Ignazio 06/12/2026, «A»: «tasto in admin che attivo solo io a mia scelta»): in Admin la riga «Materiale N21 (BSM e IF)»
// con «Aggiorna ora» scrive una richiesta in `plat_richieste` (migrazione 20261206201500); la routine sul Mac la esegue con plat_sql.py --parziale.
// Dalla nota Pagine 250 (Ignazio 08/12/2026, «A»): niente tasto e niente orari, la riga resta solo informativa e la routine la lancia la Regia.
// Dati finti (note inventate). Uso: node tools/banco/prova_materiale_242.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { execFileSync } = require('node:child_process');
const L = require('../../lista.js');
const radice = path.join(__dirname, '../..'), leggi = f => fs.readFileSync(path.join(radice, f), 'utf8');
const MIG = leggi('supabase/migrations/20261206201500_plat_richieste.sql'), AD = leggi('admin.js'), DOC = leggi('docs/routine_materiale_n21.md');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK ', nome); };

prova('Lo stato sotto il tasto: aggiornato, in coda, in corso, com\'è andata', () => {
  const righe = [{ tipo: 'traccia', caricata_il: '2026-12-03T05:45:51Z' }, { tipo: 'traccia', caricata_il: '2026-12-03T05:45:51Z' }, { tipo: 'libro', caricata_il: '2026-12-03T05:45:51Z' }];
  assert.deepEqual(L.statoMaterialeN21(righe, null), { aperta: false, testo: 'aggiornato il 03/12 alle 06:45 · 2 tracce, 1 capitolo', base: 'aggiornato il 03/12 alle 06:45 · 2 tracce, 1 capitolo' });
  const coda = L.statoMaterialeN21(righe, { chiesta_il: '2026-12-06T19:15:00Z' });
  assert.equal(coda.aperta, true); assert.equal(coda.testo, "richiesto il 06/12 alle 20:15 · non ancora partito");   // nota 250: niente più orari
  assert.equal(L.statoMaterialeN21(righe, { chiesta_il: '2026-12-06T19:15:00Z', iniziata_il: '2026-12-06T20:00:00Z' }).testo, 'si sta aggiornando (dalle 21:00)');
  assert.equal(L.statoMaterialeN21(righe, { chiesta_il: 'x', fatta_il: '2026-12-06T20:02:00Z', riuscita: true, esito: 'Niente di nuovo da caricare' }).testo,
    'aggiornato il 06/12 alle 21:02 · 2 tracce, 1 capitolo · Niente di nuovo da caricare');   // un controllo riuscito vale come aggiornamento
  assert.equal(L.statoMaterialeN21(righe, { chiesta_il: 'x', fatta_il: '2026-12-06T20:02:00Z', riuscita: false, esito: 'Non riuscito: Evernote non risponde' }).testo,
    'aggiornato il 03/12 alle 06:45 · 2 tracce, 1 capitolo · ultimo tentativo non riuscito: Non riuscito: Evernote non risponde');
  assert.equal(L.statoMaterialeN21([], null).testo, 'ancora vuoto');
});

prova('Database: tabella nuova, legge e chiede solo l\'Admin, una richiesta aperta alla volta, niente per anon', () => {
  assert.match(MIG, /create table public\.plat_richieste/);
  assert.match(MIG, /create unique index plat_richieste_una_aperta on public\.plat_richieste \(\(true\)\) where fatta_il is null;/);
  assert.match(MIG, /for select to authenticated using \(public\.is_admin\(\)\);/);
  assert.match(MIG, /for insert to authenticated with check \(public\.is_admin\(\) and fatta_il is null and iniziata_il is null and riuscita is null and esito is null\);/);
  assert.doesNotMatch(MIG, /for update|for delete|for all/);   // la routine scrive com'è andata dalla sessione diretta del database
  assert.match(MIG, /revoke all on public\.plat_richieste from public, anon;/);
  assert.match(MIG, /grant select, insert on public\.plat_richieste to authenticated;/);
  assert.doesNotMatch(MIG.split('\n').filter(r => !r.startsWith('--')).join('\n'), /alter table public\.n21_plat|drop |delete from/);   // fuori dai commenti
});

prova('Admin: la riga «Materiale N21», solo nella pagina Admin; dalla nota 250 solo informativa, senza tasto, con «chiedi alla Regia»', () => {
  assert.match(AD, /<div class="ad6-riga" id="ad-n21">/);
  assert.match(AD, /<div class="rp-apri ad-voce" id="ad-n21">/);   // anche fuori dalla veste v5
  assert.equal((AD.match(/\$\{MATERIALE_N21_COME\}/g) || []).length, 2);
  assert.match(AD, /const MATERIALE_N21_COME = 'Per aggiornarlo, chiedi alla Regia: «aggiorna il materiale»';/);
  assert.doesNotMatch(AD, /chiediMaterialeN21|su\('ad-n21'|Aggiorna ora|plat_richieste'\)\.insert/);   // il tocco non c'è più
  assert.match(AD, /AD\.n21 = p\.error \|\| r\.error \? null :/);   // senza la tabella (prima del rilascio) la riga non c'è
  assert.match(AD, /async function apriAdmin\(\) \{\n  if \(!eAdmin\(\)\)/);   // la pagina Admin resta solo dell'Admin
});

prova('La routine: la lancia la Regia; prende la richiesta aperta o, se non c\'è, la crea', () => {
  assert.match(DOC, /select id from public\.plat_richieste where fatta_il is null order by chiesta_il limit 1;/);
  assert.match(DOC, /Se non torna nessuna riga, creala e prendi il suo id:\n`insert into public\.plat_richieste default values returning id;`/);
  assert.doesNotMatch(DOC, /Nessuna richiesta\.|fermati subito/);
  assert.match(DOC, /--parziale guid_tutti\.txt/);
  assert.match(DOC, /La crea solo la Regia, dopo il «sì» di Ignazio al rilascio/);
  // nota 250 (Ignazio 08/12): niente più orari fissi, da nessuna parte
  assert.match(DOC, /\*\*Quando:\*\* solo quando Ignazio lo chiede alla Regia/); assert.doesNotMatch(DOC, /ogni ora|quattro volte al giorno/);
  assert.doesNotMatch(AD + leggi('lista.js') + DOC, /14 o 21|alle 14 e alle 21|prossimo controllo|col Mac acceso`/);
  assert.doesNotMatch(AD + leggi('lista.js'), /entro un\\?'ora/);
});

prova('plat_sql.py --parziale: spegne solo le note che non ci sono più e quelle ricaricate; le tracce senza parole MB21 si saltano e si contano', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plat242-')), note = path.join(dir, 'note'); fs.mkdirSync(note);
  const traccia = (id, titolo, mb21) => ({ id, title: titolo, updated: '2026-12-06T10:00:00Z',
    content: `<en-note><div><b>BSM:</b> Avvio · 40 min</div><h1>PLAT</h1><h3>Punto finto uno</h3><h3>Punto finto due</h3><h2>Azioni</h2><ul><li>Azione finta</li></ul>${mb21 ? `<div>MB21: ${mb21}</div>` : ''}</en-note>` });
  fs.writeFileSync(path.join(note, 'a.json'), JSON.stringify(traccia('g-a', '[BSM] Oratore Finto - Traccia Finta [IF]', 'Avvio · Costanza')));
  fs.writeFileSync(path.join(note, 'b.json'), JSON.stringify(traccia('g-b', '[BSM] Altro Finto - Senza Parole [IF]', '')));
  fs.writeFileSync(path.join(dir, 'temi.json'), '{}');
  fs.writeFileSync(path.join(dir, 'guid.txt'), 'g-a\ng-b\ng-c\n');
  const out = execFileSync('python3', [path.join(radice, 'tools/plat/plat_sql.py'), note, path.join(dir, 'temi.json'), path.join(dir, 'carica.sql'), '--parziale', path.join(dir, 'guid.txt')], { encoding: 'utf8' });
  const conti = JSON.parse(out.trim().split('\n').pop());
  assert.deepEqual(conti, { tracce: 1, capitoli: 0, note: 2, saltate: ['Senza Parole'], libri_in_attesa: [], capitoli_senza_parole: [] });
  const sql = fs.readFileSync(path.join(dir, 'carica.sql'), 'utf8');
  assert.match(sql, /^begin;\nupdate public\.n21_plat set attivo = false where attivo and guid not in \('g-a', 'g-b', 'g-c'\);\nupdate public\.n21_plat set attivo = false where guid in \('g-a', 'g-b'\);\n/);
  assert.doesNotMatch(sql, /set attivo = false;/);   // mai tutto spento
  assert.match(sql, /values \('g-a', 'g-a', 'traccia', 'Oratore Finto', 'Traccia Finta', null, 'Avvio', array\['Avvio', 'Costanza'\]::text\[\]/);
  assert.match(sql, /commit;\n$/);
  // senza elenco dei guid non parte (non spegne tutto per sbaglio)
  fs.writeFileSync(path.join(dir, 'vuoto.txt'), '');
  assert.throws(() => execFileSync('python3', [path.join(radice, 'tools/plat/plat_sql.py'), note, path.join(dir, 'temi.json'), path.join(dir, 'x.sql'), '--parziale', path.join(dir, 'vuoto.txt')], { stdio: 'pipe' }));
  fs.rmSync(dir, { recursive: true, force: true });
});
console.log(`\n${ok} prove OK`);
