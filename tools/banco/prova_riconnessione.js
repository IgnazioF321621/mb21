// Prova dell'esito «Relazione» → «Riconnessione» (Ignazio 20/12/2026: «per la voce in agenda utilizziamo riconnessione, così si distingue da tutto»;
// «Cambio completo» sulla scelta: un nome solo ovunque, anche nel database, come il 21/09 per «Telefono spento»). Uso: node tools/banco/prova_riconnessione.js
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const leggi = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const A = require('../../agenda.js'), R = require('../../report.js');
const MIGR = leggi('supabase/migrations/20261220153044_esito_relazione_a_riconnessione.sql');
let ok = 0;
const prova = (nome, fn) => { fn(); ok++; console.log('OK  ' + nome); };

prova('Nell\'app l\'esito si chiama «Riconnessione», non più «Relazione» (Agenda, rientro a 20 giorni, coach, dashboard, Report)', () => {
  for (const f of ['agenda.js', 'coach.js', 'report.js', 'pagina-dashboard.js', 'index.html', 'pagina-mappa.js'])
    assert.doesNotMatch(leggi(f).replace(/\/\/.*$/gm, ''), /'Relazione'|\(Relazione,/, f);
  assert.equal(A.giorniRisentire('Riconnessione'), A.GIORNI_RELAZIONE);
  assert.ok(R.CONTATTO_PARLATO.includes('Riconnessione') && !R.CONTATTO_PARLATO.includes('Relazione'));
});

prova('Migrazione: copia prima (chiusa), nome nuovo in azioni e sequenze, esito_il rimesso com\'era, vista uguale a report.js, stessi permessi', () => {
  const sql = MIGR.replace(/^--.*$/gm, '');
  assert.match(sql, /create table if not exists public\.copia_riconnessione[^;]*esito_il date/);
  assert.match(sql, /alter table public\.copia_riconnessione enable row level security;/);
  assert.match(sql, /revoke all on public\.copia_riconnessione from anon, authenticated;/);
  assert.ok(sql.indexOf('insert into public.copia_riconnessione') < sql.indexOf('update public.azioni'), 'la copia prima');
  assert.match(sql, /update public\.azioni {3}set esito = 'Riconnessione' where esito = 'Relazione';/);
  assert.match(sql, /update public\.sequenze set fase {2}= 'Riconnessione' where fase {2}= 'Relazione';/);
  assert.match(sql, /update public\.coach_batterie set batteria = replace\(batteria::text, '"Relazione"', '"Riconnessione"'\)::jsonb/);   // il coach della telefonata
  assert.match(sql, /insert into public\.copia_riconnessione \(tabella, id, dato\) select 'coach_batterie'/);
  assert.match(sql, /update public\.azioni a set esito_il = k\.esito_il from public\.copia_riconnessione k/);   // il trigger mb21_azione_esito_il metterebbe «oggi»
  const arr = sql.match(/a\.esito = ANY \(ARRAY\[([^\]]+)\]\)/)[1].split(',').map(x => x.trim().replace(/'/g, ''));
  assert.deepEqual(arr, R.CONTATTO_PARLATO);   // cosa conta come Contatto: la vista e il Report si cambiano insieme
  assert.match(sql, /create or replace view public\.azioni_conti with \(security_invoker = true\)/);
  assert.match(sql, /revoke select[^;]*on public\.azioni_conti from anon;/);
  assert.match(sql, /grant select on public\.azioni_conti to authenticated, service_role;/);
  assert.match(sql, /raise exception 'Riconnessione: restano righe con «Relazione»'/);
});

console.log(`\n${ok} prove superate`);
