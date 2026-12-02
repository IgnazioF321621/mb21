// MB21 · Sharing nella scheda contatto (cantiere 40, lavoro 4; decisioni di Ignazio 21-22/09/2026): solo definizioni.
// La scheda (pagina-lista.js → disegnaScheda) la chiama con `sezioneSharing`. La logica del consiglio è in sharing.js (MB21Sharing).
// Tre pezzi, dall'alto: il consiglio («Prossima traccia per Mario», con riassunto e «per chi è indicata» che si aprono al tocco,
// «Condivisa oggi» e «Un'altra»), il registro delle tracce condivise con l'interruttore «ascoltata», «Aggiungi a mano».
// MB21 non manda le tracce: per quello c'è l'app N21. Qui si registra e si viene guidati.

const SH = { materiali: null, saltate: [] };   // la biblioteca si legge una volta per sessione; le saltate valgono finché la scheda è aperta

async function leggiMateriali() {
  if (SH.materiali) return SH.materiali;
  const { data, error } = await letta('materiali', 'materiali', () => supa.from('materiali')   // dalla Dashboard arriva con apri_oggi() (pagina-dashboard.js)
    .select('id, tipo, titolo, autore, pack_id, per_chi, fase, ordine, straniero, solo_donne, per_lavoro, fuori_catalogo, minuti, riassunto, punti_chiave, per_chi_testo')
    .in('tipo', ['traccia', 'pack']));
  if (error) return null;
  SH.materiali = data;
  return data;
}

async function sezioneSharing() {
  const c = LS.contatto;
  const box = document.getElementById('sezione');
  box.innerHTML = '<div class="vuoto">Carico lo Sharing…</div>';
  const [materiali, cond, chi] = await Promise.all([
    leggiMateriali(),
    dbq('condivisioni', supa.from('condivisioni').select('id, materiale_id, condivisa_il, ascoltata, ascoltata_il, non_ascoltata_il, note, creato_il').eq('contatto_id', c.id).order('condivisa_il', { ascending: false }).order('creato_il', { ascending: false })),
    // la Lista non ha il sesso: si legge da `contatti` (come il compleanno)
    dbq('sesso e lavoro', supa.from('contatti').select('sesso, lavoro').eq('id', c.id).maybeSingle()),
  ]);
  if (LS.contatto !== c || LS.sezione !== 'sharing') return;
  if (!materiali || cond.error) { box.innerHTML = '<div class="avviso">Non riesco a caricare lo Sharing.</div>'; return; }
  if (!chi.error && chi.data) { c.sesso = chi.data.sesso || null; c.lavoro = chi.data.lavoro || null; }
  const condivisioni = cond.data || [];
  const perChi = MB21Sharing.perChiDi(c);
  const nome = MB21Sharing.nomeCorto(c.nome);
  const pack = id => { const p = id && materiali.find(m => m.id === id); return p ? ' · pack ' + esc(p.titolo) : ''; };
  const titolo = m => m ? esc(m.titolo) : 'traccia non più in biblioteca';

  // ── il consiglio ──
  let consiglio = '', proposta = null;
  if (perChi) {   // anche un archiviato (05/10: si lavora come gli altri)
    const r = MB21Sharing.prossima(materiali, condivisioni, c, SH.saltate);
    if (r.fine) {
      consiglio = `<div class="riquadro sh-fine">${ic('complimenti')} <b>${esc(nome)} ha ricevuto tutte le tracce del percorso.</b><div class="sotto" style="margin:4px 0 0">Se ne vuoi mandare un'altra, aggiungila a mano qui sotto.</div></div>`;
    } else {
      const t = proposta = r.traccia, av = MB21Sharing.avanzamento(MB21Sharing.percorsoDi(materiali, perChi), condivisioni, r.fase);
      consiglio = `<div class="riquadro sh-consiglio">
        <div class="sh-etichetta">${r.extra ? `Fase ${r.fase} finita · una traccia in più` : `Prossima traccia per ${esc(nome)} · fase ${r.fase}`}</div>
        <div class="sh-titolo">${esc(t.titolo)}</div>
        <div class="sh-oratore">${esc(t.autore || '')}${t.minuti ? ' · ' + t.minuti + ' min' : ''}${pack(t.pack_id)}</div>
        ${t.riassunto || t.per_chi_testo ? `<button class="sh-testo" id="sh-apri" aria-expanded="false">
          ${t.riassunto ? `<div class="sh-riassunto"><span class="sh-corto">${esc(MB21Sharing.accorcia(t.riassunto))}</span><span class="sh-intero" hidden>${esc(t.riassunto)}</span></div>` : ''}
          ${t.punti_chiave ? `<div class="sh-punti sh-intero" hidden><b>Punti chiave</b>${esc(t.punti_chiave)}</div>` : ''}
          ${t.per_chi_testo ? `<div class="sh-perchi"><b>Per chi è indicata:</b> <span class="sh-corto">${esc(MB21Sharing.accorcia(t.per_chi_testo, 150))}</span><span class="sh-intero" hidden>${esc(t.per_chi_testo)}</span></div>` : ''}
          <div class="sh-apri-riga" id="sh-apri-riga">Leggi tutto ${ic('freccia', 14)}</div>
        </button>` : ''}
        <div class="sh-azioni"><button class="primario" id="sh-condivisa">Condivisa oggi</button><button class="sh-altra" id="sh-altra">Un'altra</button></div>
        ${av.totale ? `<div class="sh-fase"><span>Fase ${r.fase}</span><div class="barra"><i style="width:${Math.round(100 * av.condivise / av.totale)}%"></i></div><span>${av.condivise} di ${av.totale}${av.ascoltate ? ` · ${av.ascoltate} ascoltate` : ''}</span></div>` : ''}
      </div>`;
      // sesso e lavoro servono solo se in questa fase c'è una traccia che li guarda e non li sappiamo: si chiedono una volta, poi si ricalcola
      chiediSeServe(c, r).then(fatto => { if (fatto && LS.contatto === c && LS.sezione === 'sharing') sezioneSharing(); });
    }
  } else if (!perChi) {
    consiglio = `<div class="sotto" style="margin:0 4px 10px">Il percorso delle tracce è per i candidati e i partner.</div>`;
  }

  // ── il registro ──
  const elenco = condivisioni.length ? `<div class="riquadro sh-elenco">${condivisioni.map(k => {
    const m = materiali.find(x => x.id === k.materiale_id);
    return `<div class="sh-riga">
      <button class="sh-riga-testo" data-modifica="${k.id}"><div class="sh-riga-titolo">${titolo(m)}</div>
        <div class="sh-riga-sotto">${m && m.autore ? esc(m.autore) + ' · ' : ''}${esc(MB21Lista.data(k.condivisa_il))}${k.note ? ' · ' + (typeof testoConTag === 'function' ? testoConTag(k.note) : esc(k.note)) : ''}</div></button>
      <button class="sh-sw ${k.ascoltata ? 'si' : 'no'}" data-ascoltata="${k.id}" aria-label="${k.ascoltata ? 'Ascoltata' : k.non_ascoltata_il ? 'Non ascoltata' : 'Da ascoltare'}"><i></i><span>${k.ascoltata ? 'ascoltata' : k.non_ascoltata_il ? 'non ascoltata' : 'da ascoltare'}</span></button>
    </div>`;
  }).join('')}</div>` : '<div class="vuoto">Nessuna traccia condivisa finora.</div>';

  box.innerHTML = `${consiglio}<h2>Tracce condivise</h2>${elenco}
    <button class="sh-mano" id="sh-mano">${ic('piu')} Aggiungi una condivisione a mano</button>`;

  // riassunto e «per chi è indicata» si aprono e si chiudono al tocco (Ignazio 22/09)
  const apri = document.getElementById('sh-apri');
  if (apri) apri.onclick = () => {
    const aperto = apri.getAttribute('aria-expanded') === 'true';
    apri.setAttribute('aria-expanded', aperto ? 'false' : 'true');
    apri.querySelectorAll('.sh-corto').forEach(e => { e.hidden = !aperto; });
    apri.querySelectorAll('.sh-intero').forEach(e => { e.hidden = aperto; });
    document.getElementById('sh-apri-riga').innerHTML = (aperto ? 'Leggi tutto ' : 'Chiudi ') + ic('freccia', 14);
    apri.classList.toggle('aperto', !aperto);
  };
  const cond1 = document.getElementById('sh-condivisa');
  if (cond1) cond1.onclick = () => registraCondivisione(c, proposta.id, materiali);
  const altra = document.getElementById('sh-altra');
  if (altra) altra.onclick = () => { SH.saltate.push(proposta.id); sezioneSharing(); };
  box.querySelectorAll('[data-ascoltata]').forEach(b => b.onclick = () => segnaAscoltata(c, condivisioni.find(k => k.id === b.dataset.ascoltata)));
  box.querySelectorAll('[data-modifica]').forEach(b => b.onclick = () => modificaCondivisione(c, condivisioni.find(k => k.id === b.dataset.modifica), materiali));
  const mano = document.getElementById('sh-mano');
  if (mano) mano.onclick = () => condivisioneAMano(c, materiali);
}

// «Condivisa oggi»: una riga nel registro, con «Annulla» per il tocco sbagliato
// La scrittura di «condivisa oggi», una sola per la linguetta Sharing e per la scheda v5 (nota 098: la traccia di apertura dentro «Prossimo»):
// { data: { id }, error }; e il suo annullamento
const scriviCondivisione = (contattoId, materialeId) => dbq('condivisa', supa.from('condivisioni')
  .insert({ user_id: ST.utente.id, contatto_id: contattoId, materiale_id: materialeId, condivisa_il: MB21Coda.oggiRoma() }).select('id').single());
const annullaCondivisione = id => dbqAvvisa('annulla condivisa', supa.from('condivisioni').delete().eq('id', id), 'Annullamento non riuscito: controlla la connessione e riprova.');
async function registraCondivisione(c, materialeId, materiali) {
  if (soloGuardo()) return;
  const t = materiali.find(m => m.id === materialeId);
  const b = document.getElementById('sh-condivisa');
  if (b) b.disabled = true;
  const { data, error } = await scriviCondivisione(c.id, materialeId);
  if (error) { if (b) b.disabled = false; return mostraToast('Non salvato: riprova.'); }
  SH.saltate = [];
  mostraToast(`Condivisa: ${t ? t.titolo : 'traccia'}`, async () => {
    await annullaCondivisione(data.id);
    if (LS.contatto === c && LS.sezione === 'sharing') sezioneSharing();
  });
  sezioneSharing();
}

// L'interruttore «ascoltata»: un tocco e cambia; la data resta per il percorso del partner (lavoro 6)
async function segnaAscoltata(c, k) {
  if (!k || soloGuardo()) return;
  const ascoltata = !k.ascoltata;
  const { error } = await dbq('ascoltata', supa.from('condivisioni').update({ ascoltata, ascoltata_il: ascoltata ? MB21Coda.oggiRoma() : null, non_ascoltata_il: null }).eq('id', k.id));
  if (error) return mostraToast('Non salvato: riprova.');
  if (LS.contatto === c && LS.sezione === 'sharing') sezioneSharing();
}

// «Aggiungi a mano»: per una traccia scelta da te o una condivisione di giorni fa. Le tracce sono quelle condivisibili, in ordine di percorso.
async function condivisioneAMano(c, materiali) {
  if (soloGuardo()) return;
  const perChi = MB21Sharing.perChiDi(c);
  const tracce = materiali.filter(m => m.tipo === 'traccia' && (m.per_chi === 'ospite' || m.per_chi === 'utente') && !m.fuori_catalogo)
    .sort((a, b) => (a.per_chi === perChi ? 0 : 1) - (b.per_chi === perChi ? 0 : 1) || (a.fase || 9) - (b.fase || 9) || (a.ordine ?? 999) - (b.ordine ?? 999) || a.titolo.localeCompare(b.titolo, 'it'));
  const voce = m => `${m.titolo}${m.autore ? ' — ' + m.autore : ''}`;
  // divise per fase (Ignazio 22/09: «capire esattamente dove ci troviamo, ma magari saltare una fase perché il candidato è pronto»)
  const gruppi = [];
  for (const m of tracce) {
    const nome = m.fase ? `Fase ${m.fase}${m.per_chi === 'ospite' ? ' (candidato)' : ' (partner)'}` : `In più, senza fase (${m.per_chi === 'ospite' ? 'candidato' : 'partner'})`;
    let g = gruppi.find(x => x.gruppo === nome);
    if (!g) gruppi.push(g = { gruppo: nome, voci: [] });
    g.voci.push(voce(m));
  }
  const valori = await moduloSemplice('Condivisione a mano', [
    { k: 'traccia', etichetta: 'Traccia', tipo: 'select', opzioni: ['Scegli la traccia', ...gruppi], valore: 'Scegli la traccia', obbligatorio: true, vuoto: 'Scegli la traccia', manca: 'Scegli la traccia' },
    { k: 'giorno', etichetta: 'Condivisa il', tipo: 'date', valore: MB21Coda.oggiRoma(), obbligatorio: true, manca: 'Scegli il giorno' },
    { k: 'ascoltata', etichetta: 'L\'ha già ascoltata?', tipo: 'select', opzioni: ['No', 'Sì'], valore: 'No' },
    { k: 'note', etichetta: 'Note', tipo: 'textarea', valore: '', righe: 2 },
  ], { persona: c });
  if (!valori) return;
  const t = tracce.find(m => voce(m) === valori.traccia);
  if (!t) return mostraToast('Scegli la traccia');
  const ascoltata = valori.ascoltata === 'Sì';
  const { error } = await dbq('condivisione a mano', supa.from('condivisioni').insert({
    user_id: ST.utente.id, contatto_id: c.id, materiale_id: t.id, condivisa_il: valori.giorno, ascoltata,
    ascoltata_il: ascoltata ? valori.giorno : null, note: valori.note.trim().slice(0, 300) || null }));
  if (error) return mostraToast('Non salvato: riprova.');
  SH.saltate = [];
  mostraToast(`Condivisa: ${t.titolo}`);
  if (LS.contatto === c && LS.sezione === 'sharing') sezioneSharing();
}

// Le due domande sulla persona, chieste la prima volta che servono al consiglio e salvate sul contatto (Ignazio 22/09):
// «è un uomo o una donna?» (una traccia «solo donne» nella fase) · «è dipendente o autonomo?» (dopo il PM: dipendenti «Siamo nel mondo
// reale», autonomi «L'impresa ideale»). «Dopo» lascia vuoto: il consiglio continua senza saltare niente. Torna true se qualcosa è stato salvato.
function chiediDato(c, campo, titolo, spiega, scelte) {
  return new Promise(risolvi => {
    const velo = document.createElement('div');
    velo.className = 'velo';
    velo.innerHTML = `<div class="foglio"><h3>${esc(titolo)}</h3><p>${esc(spiega)}</p>
      <div class="sh-sesso">${scelte.map(([v, t]) => `<button class="primario" data-scelta="${v}">${esc(t)}</button>`).join('')}</div>
      <button class="link" id="ss-dopo">Dopo</button></div>`;
    document.body.appendChild(velo);
    const fine = v => { velo.remove(); risolvi(v); };
    velo.onclick = e => { if (e.target === velo) fine(false); };
    velo.querySelector('#ss-dopo').onclick = () => fine(false);
    velo.querySelectorAll('[data-scelta]').forEach(b => b.onclick = async () => {
      const { error } = await dbq(campo, supa.from('contatti').update({ [campo]: b.dataset.scelta }).eq('id', c.id));
      if (error) { mostraToast('Non salvato: riprova.'); return fine(false); }
      c[campo] = b.dataset.scelta;
      fine(true);
    });
  });
}
const chiediSesso = c => chiediDato(c, 'sesso', `${c.nome} è un uomo o una donna?`,
  'Serve una volta sola: alcune tracce sono pensate per un pubblico femminile e non te le propongo per un uomo.', [['M', 'Uomo'], ['F', 'Donna']]);
// nota 098 (Ignazio 27/10): anche «Altro» (pensionato, studente, chi non lavora), che per le tracce vale come dipendente; le scelte sono MB21Lista.LAVORI
const chiediLavoro = c => chiediDato(c, 'lavoro', `Che tipo di lavoro fa ${c.nome}?`,
  'Serve una volta sola: a un dipendente (e a chi ha «Altro») propongo per prima «Siamo nel mondo reale», a un autonomo «L\'impresa ideale».', MB21Lista.LAVORI);
// Le domande in fila, solo quelle che il consiglio segnala; torna true se almeno una risposta è stata salvata
async function chiediSeServe(c, r) {
  let fatto = false;
  if (r.serveSesso && await chiediSesso(c)) fatto = true;
  if (r.serveLavoro && await chiediLavoro(c)) fatto = true;
  return fatto;
}

// Nota Pagine 039 (Carolina, scelta B di Ignazio 07/10): «Non l'ha ascoltata» chiude la traccia: esce dalle «Tracce condivise» della Dashboard
// e resta nella scheda come «non ascoltata». Si segnano anche i promemoria come già mandati (avviso_48_il, avviso_ascolto_il: campi che ci sono già),
// così gli avvisi sul telefono non la ricordano più, senza toccare la funzione degli avvisi.
const NON_ASCOLTATA = 'Non l\'ha ascoltata';
const CHIUDI_AVVISI = { avviso_48_il: new Date().toISOString(), avviso_ascolto_il: new Date().toISOString() };

// Un tocco sulla riga: si corregge il giorno, «ascoltata» e le note, oppure si elimina (con conferma). La traccia non si cambia: si elimina e si rifà.
async function modificaCondivisione(c, k, materiali) {
  if (!k || soloGuardo()) return;
  const m = materiali.find(x => x.id === k.materiale_id);
  const valori = await moduloSemplice(`Condivisione · ${m ? m.titolo : 'traccia'}`, [
    { k: 'giorno', etichetta: 'Condivisa il', tipo: 'date', valore: k.condivisa_il, obbligatorio: true, manca: 'Scegli il giorno' },
    { k: 'ascoltata', etichetta: 'L\'ha ascoltata?', tipo: 'select', opzioni: ['Non ancora', 'Sì', NON_ASCOLTATA], valore: k.ascoltata ? 'Sì' : k.non_ascoltata_il ? NON_ASCOLTATA : 'Non ancora' },
    { k: 'note', etichetta: 'Note', tipo: 'textarea', valore: k.note || '', righe: 2 },
  ], { persona: c, elimina: 'Elimina questa condivisione' });
  if (!valori) return;
  if (valori === 'elimina') {
    if (!await chiediConferma('Elimino la condivisione?', `${m ? m.titolo : 'La traccia'} sparisce dal registro di ${MB21Sharing.nomeCorto(c.nome)}.`, 'Elimina', true)) return;
    const { error } = await dbq('elimina condivisione', supa.from('condivisioni').delete().eq('id', k.id));
    if (error) return mostraToast('Non eliminata: riprova.');
    mostraToast('Condivisione eliminata');
  } else {
    const ascoltata = valori.ascoltata === 'Sì', non = valori.ascoltata === NON_ASCOLTATA;
    const { error } = await dbq('modifica condivisione', supa.from('condivisioni').update({
      condivisa_il: valori.giorno, ascoltata, ascoltata_il: ascoltata ? (k.ascoltata_il || valori.giorno) : null, note: valori.note.trim().slice(0, 300) || null,
      non_ascoltata_il: non ? (k.non_ascoltata_il || MB21Coda.oggiRoma()) : null, ...(non ? CHIUDI_AVVISI : {}) }).eq('id', k.id));
    if (error) return mostraToast('Non salvato: riprova.');
    mostraToast('Modifiche salvate');
  }
  if (LS.contatto === c && LS.sezione === 'sharing') sezioneSharing();
}

// ── Dopo l'esito: «Che traccia mandi a Mario?» (lavoro 5, Ignazio 22/09: «la traccia si manda subito dopo, con il candidato davanti,
// al Piano Marketing: si fissa il successivo appuntamento e si condivide una traccia audio»). Lo chiama chiudiAppuntamento dopo
// «Dare Seguito» (PM) e «Ulteriore Follow Up» (Follow Up), quando il prossimo appuntamento è già fissato o saltato.
// contatto: { id, nome, categoria }. opz.primaDelPm = giorno del PM appena fissato (Ignazio 22/09: «Tempo e denaro» si consiglia PRIMA del
// Piano Marketing, quando lo si fissa) · opz.dopoIlPm: dopo il PM la traccia «prima del PM» (ordine 0) non ha più senso per prima, va in fondo.
// Torna true se una traccia è stata registrata.
async function proponiTracciaDopo(contatto, opz = {}) {
  const [materiali, cond, chi] = await Promise.all([
    leggiMateriali(),
    dbq('condivisioni', supa.from('condivisioni').select('id, materiale_id, condivisa_il, ascoltata, creato_il').eq('contatto_id', contatto.id)),
    dbq('sesso e lavoro', supa.from('contatti').select('sesso, lavoro').eq('id', contatto.id).maybeSingle()),
  ]);
  if (!materiali || cond.error) return false;
  const c = { ...contatto, sesso: chi.data ? chi.data.sesso || null : null, lavoro: chi.data ? chi.data.lavoro || null : null };
  const condivisioni = cond.data || [];
  const nome = MB21Sharing.nomeCorto(c.nome);
  const saltate = opz.dopoIlPm ? materiali.filter(m => m.tipo === 'traccia' && m.ordine === 0).map(m => m.id) : [];
  return new Promise(risolvi => {
    const velo = document.createElement('div');
    velo.className = 'velo';
    document.body.appendChild(velo);
    const fine = v => { velo.remove(); risolvi(v); };
    velo.onclick = e => { if (e.target === velo) fine(false); };
    const disegna = () => {
      const r = MB21Sharing.prossima(materiali, condivisioni, c, saltate);
      if (r.fine) return fine(false);   // niente da proporre: si va avanti in silenzio
      const t = r.traccia, p = t.pack_id && materiali.find(m => m.id === t.pack_id);
      velo.innerHTML = `<div class="foglio"><h3>${ic('audio')} ${opz.primaDelPm ? `Prima del PM, manda a ${esc(nome)}:` : `Che traccia mandi a ${esc(nome)}?`}</h3>
        <p>${opz.primaDelPm ? `Piano Marketing ${esc(dataBreve(opz.primaDelPm))}: condividila ora dall'app N21, così arriva preparato. Poi segnala qui.` : r.extra ? `Fase ${r.fase} finita: una traccia in più.` : `Fase ${r.fase}. Condividila dall'app N21 e segnala qui.`}</p>
        <div class="sh-consiglio-foglio">
          <div class="sh-titolo">${esc(t.titolo)}</div>
          <div class="sh-oratore">${esc(t.autore || '')}${t.minuti ? ' · ' + t.minuti + ' min' : ''}${p ? ' · pack ' + esc(p.titolo) : ''}</div>
          ${t.riassunto ? `<div class="sh-riassunto">${esc(MB21Sharing.accorcia(t.riassunto, 260))}</div>` : ''}
          ${t.per_chi_testo ? `<div class="sh-perchi"><b>Per chi è indicata:</b> ${esc(MB21Sharing.accorcia(t.per_chi_testo, 320))}</div>` : ''}
        </div>
        ${opz.primaDelPm ? `<div class="sh-nota importante">${ic('attenzione', 18)} <span><b>Questa traccia ti dice quanto è interessata davvero.</b> Se non la ascolta prima del PM, il Piano Marketing può aspettare: o almeno è un segnale da pesare.</span></div>` : ''}
        <button class="primario" id="pt-si">Condivisa</button>
        <div class="sh-foglio-fondo"><button class="link" id="pt-altra">Un'altra</button><button class="link" id="pt-no">Non adesso</button></div></div>`;
      velo.querySelector('#pt-no').onclick = () => fine(false);
      velo.querySelector('#pt-altra').onclick = () => { saltate.push(t.id); disegna(); };
      velo.querySelector('#pt-si').onclick = async () => {
        velo.querySelector('#pt-si').disabled = true;
        const { error } = await dbq('condivisa dopo esito', supa.from('condivisioni')
          .insert({ user_id: ST.utente.id, contatto_id: c.id, materiale_id: t.id, condivisa_il: MB21Coda.oggiRoma() }));
        if (error) { velo.querySelector('#pt-si').disabled = false; return mostraToast('Non salvato: riprova.'); }
        mostraToast(`Condivisa: ${t.titolo} · ti ricordo tra 24 ore di chiedere se l'ha ascoltata`);
        fine(true);
      };
      // se servono sesso o lavoro (una traccia in fase li guarda), si chiedono prima e si ridisegna. Non prima del PM
      // (Ignazio 22/09: «Tempo e denaro» va a tutti; le domande arrivano dopo il PM, se il riscontro è positivo)
      if (!opz.primaDelPm) chiediSeServe(c, r).then(fatto => { if (fatto && velo.isConnected) disegna(); });
    };
    disegna();
  });
}

// ── In Dashboard: «🎧 Tracce da controllare» (lavoro 5): le condivisioni non ascoltate da 1 a 7 giorni, di chi è scelto nel Partner Select.
// La traccia dura 72 ore: a 1 giorno «l'ha ascoltata?», a 2 «ricordaglielo», da 3 «scaduta». Un tocco «Ascoltata» o la scheda (Sharing).
const TRC = { righe: [], ascoltate: [] };

// Le condivisioni degli ultimi 7 giorni di chi è scelto nel Partner Select: non ascoltate (da controllare) e ascoltate di recente
// (Ignazio 22/09: «lo sponsor dove vede che Fiammetta ha ascoltato? Mettiamo che ho 10 condivisioni, 10 persone diverse»)
async function caricaTracceDaControllare(oggi) {
  try {
    const da = MB21Agenda.spostaGiorno(oggi, -7);
    const { data, error } = await letta('tracce', 'tracce', () => supa.from('condivisioni')   // dalla Dashboard arriva con apri_oggi() (pagina-dashboard.js)
      .select('id, contatto_id, condivisa_il, ascoltata, ascoltata_il, non_ascoltata_il, segnata_dal_partner, chiede_prossima_il, contatti(nome), materiali(titolo)').in('user_id', idVisti())
      .or(`and(ascoltata.eq.false,condivisa_il.gte.${da},condivisa_il.lte.${oggi}),and(ascoltata.eq.true,ascoltata_il.gte.${da})`));
    if (error) throw error;
    let aperte = (data || []).filter(k => !k.ascoltata && !k.non_ascoltata_il);
    if (aperte.length && !('non_ascoltata_il' in aperte[0])) {   // da apri_oggi(): quali sono già chiuse con «Non l'ha ascoltata»
      const chiuse = await dbq('tracce non ascoltate', supa.from('condivisioni').select('id').in('id', aperte.map(k => k.id)).not('non_ascoltata_il', 'is', null));
      if (!chiuse.error) { const via = new Set((chiuse.data || []).map(k => k.id)); aperte = aperte.filter(k => !via.has(k.id)); }
    }
    TRC.righe = MB21Sharing.daControllare(aperte, oggi);
    TRC.letteIl = oggi;   // nota 098: lette oggi (l'Agenda non le rilegge)
    TRC.ascoltate = (data || []).filter(k => k.ascoltata).sort((a, b) => (b.chiede_prossima_il ? 1 : 0) - (a.chiede_prossima_il ? 1 : 0) || b.ascoltata_il.localeCompare(a.ascoltata_il));
  } catch (e) {
    TRC.righe = []; TRC.ascoltate = [];
  }
}

// In Dashboard una riga sola, «🎧 Tracce condivise · N» (Ignazio 22/09: «se ho 10 tracce a 10 persone la lista diventa lunga»);
// il tocco apre la pagina «Tracce condivise» con i due gruppi. I testi delle righe sono gli stessi in tutti e due i posti.
function tracceHtml() {
  if (!TRC.righe.length && !TRC.ascoltate.length) return '';
  const chiede = TRC.ascoltate.filter(k => k.chiede_prossima_il).length;
  const pezzi = [TRC.righe.length ? `${TRC.righe.length} da controllare` : '', TRC.ascoltate.length ? `${TRC.ascoltate.length} ascoltate` : '', chiede ? `${chiede} ${chiede === 1 ? 'chiede' : 'chiedono'} la prossima` : ''].filter(Boolean);
  // dal 28/09 ha lo stesso aspetto delle altre cose del giorno (zona OGGI della Dashboard)
  return rigaApribile('dash-tracce', 'catalogare', 'audio', 'Tracce condivise', esc(pezzi.join(' · ')), false, TRC.righe.length);
}

function righeTracceHtml() {
  const testo = { attesa: 'condivisa oggi · in attesa che la ascolti', chiedi: 'condivisa ieri · l\'ha ascoltata?', ricordaglielo: '2 giorni fa · ricordaglielo, scade domani', scaduta: 'scaduta: sono passati 3 giorni' };
  const spento = ST.offline || soloGuardo() ? 'disabled' : '';
  const oggi = ST.oggi || MB21Coda.oggiRoma();
  const quando = g => { const n = MB21Sharing.giorniDa(g, oggi); return n === 0 ? 'oggi' : n === 1 ? 'ieri' : `${n} giorni fa`; };
  const daControllare = TRC.righe.length ? `<h2>Da controllare · ${TRC.righe.length}</h2><div class="riquadro sh-elenco">` + TRC.righe.map(k => {
    const stato = MB21Sharing.statoControllo(k.giorni);
    return `<div class="sh-riga">
      <button class="sh-riga-testo" data-traccia-scheda="${esc(k.contatto_id)}">
        <div class="sh-riga-titolo">${esc(k.contatti ? k.contatti.nome : '')}</div>
        <div class="sh-riga-sotto">${esc(k.materiali ? k.materiali.titolo : 'traccia')} · <span class="sh-stato ${stato}">${k.giorni >= 3 ? `scaduta: ${k.giorni} giorni` : testo[stato]}</span></div></button>
      <span class="sh-tr-bottoni"><button class="sh-ok" data-traccia-ascoltata="${esc(k.id)}" ${spento}>${ic('fatto', 16)} Ascoltata</button>
        <button class="sh-ok sh-non" data-traccia-non="${esc(k.id)}" ${spento}>${ic('chiudi', 16)} Non l'ha ascoltata</button></span>
    </div>`;
  }).join('') + '</div>' : '';
  const ascoltate = TRC.ascoltate.length ? `<h2>Ascoltate di recente · ${TRC.ascoltate.length}</h2><div class="riquadro sh-elenco">` + TRC.ascoltate.map(k => `<div class="sh-riga">
      <button class="sh-riga-testo" data-traccia-scheda="${esc(k.contatto_id)}">
        <div class="sh-riga-titolo">${esc(k.contatti ? k.contatti.nome : '')}${k.chiede_prossima_il ? ' <span class="sh-chiede">chiede la prossima</span>' : ''}</div>
        <div class="sh-riga-sotto">${esc(k.materiali ? k.materiali.titolo : 'traccia')} · ascoltata ${quando(k.ascoltata_il)}${k.segnata_dal_partner ? ' · segnata da lui' : ''}</div></button>
      <span class="sh-riga-freccia">›</span>
    </div>`).join('') + '</div>' : '';
  return daControllare + ascoltate || '<div class="vuoto">Nessuna traccia condivisa negli ultimi 7 giorni.</div>';
}

// La pagina «Tracce condivise» (dalla Dashboard): stessa tab, «‹ Dashboard» per tornare
async function apriPaginaTracce() {
  // nota 098 (Ignazio 26/10): «Da seguire» sta in fondo al Giorno dell'Agenda: si torna lì
  const da = TRC.daAgenda ? 'Agenda' : 'Oggi';
  app.innerHTML = `${rigaSuHtml(`<button class="indietro" id="tr-indietro">‹ ${da}</button>`)}<h1>${ic('audio')} Tracce condivise</h1><div class="sotto">Le condivisioni degli ultimi 7 giorni${guardoAltri() ? ' di ' + esc(nomeDi(visto())) : ''}. Tocca un nome per aprire lo Sharing.</div>${righeTracceHtml()}${versione()}`;
  window.scrollTo(0, 0);
  document.getElementById('tr-indietro').onclick = () => (TRC.daAgenda ? apriAgenda() : caricaOggi());
  collegaTracce(async () => { await caricaTracceDaControllare(ST.oggi); apriPaginaTracce(); });
}

function collegaTracce(ridisegna) {
  const riga = document.getElementById('dash-tracce');
  if (riga) riga.onclick = () => { TRC.daAgenda = ST.tab === 'agenda'; apriPaginaTracce(); };
  app.querySelectorAll('[data-traccia-non]').forEach(b => b.onclick = async () => {   // nota 039: la traccia si chiude, resta nella scheda
    if (soloGuardo()) return;
    b.disabled = true;
    const { error } = await dbq('non ascoltata da dashboard', supa.from('condivisioni').update({ non_ascoltata_il: MB21Coda.oggiRoma(), ...CHIUDI_AVVISI }).eq('id', b.dataset.tracciaNon));
    if (error) { b.disabled = false; return mostraToast('Non salvato: riprova.'); }
    mostraToast('Segnata: non l\'ha ascoltata. Resta nella sua scheda.');
    if (ridisegna) return ridisegna();
    await caricaTracceDaControllare(ST.oggi);
    disegnaOggi();
  });
  app.querySelectorAll('[data-traccia-ascoltata]').forEach(b => b.onclick = async () => {
    if (soloGuardo()) return;
    b.disabled = true; b.classList.add('si');
    const { error } = await dbq('ascoltata da dashboard', supa.from('condivisioni').update({ ascoltata: true, ascoltata_il: MB21Coda.oggiRoma() }).eq('id', b.dataset.tracciaAscoltata));
    if (error) { b.disabled = false; b.classList.remove('si'); return mostraToast('Non salvato: riprova.'); }
    if (ridisegna) return ridisegna();
    await caricaTracceDaControllare(ST.oggi);
    disegnaOggi();
  });
  app.querySelectorAll('[data-traccia-scheda]').forEach(b => b.onclick = () => { LS.apriSezione = 'sharing'; apriContattoDa(b.dataset.tracciaScheda, 'oggi'); });
}

// ── In Dashboard: «🎧 Il mio percorso» (lavoro 6, decisioni di Ignazio 21/09): il partner che usa MB21 vede le tracce che il suo
// sponsor gli ha condiviso, le segna «ascoltata» con un tocco (stesso registro dello sponsor) e riceve il passo dopo: la fase in cui
// si trova, la prossima traccia in arrivo, il prossimo libro. La traccia ascoltata conta da sola nelle Tracce del suo Check (dal 22/09).
// Solo per sé stesso (non con il Partner Select su un altro), solo se ha una scheda collegata (codice Amway) con qualcosa dentro.
const MIO = { righe: null, conScheda: false, libri: [], letti: [], aperto: false };

async function caricaMioPercorso() {
  MIO.righe = null;
  if (vediTutti() || ST.offline) return;
  // Nota Admin 006 (30/10/2026): con il Partner Select su un altro l'Admin vede il percorso di quel partner, da guardare soltanto (`mio_sharing_di`, niente tasti)
  const altro = guardoAltri();
  try {
    const [mio, materiali, libri, letti] = await Promise.all([   // dalla Dashboard arrivano con apri_oggi() (pagina-dashboard.js)
      altro ? dbq('il percorso di un altro', supa.rpc('mio_sharing_di', { p_utente: visto().id })) : letta('mio_sharing', 'il mio percorso', () => supa.rpc('mio_sharing')),
      leggiMateriali(),
      letta('libri', 'libri del percorso', () => supa.from('materiali').select('id, tipo, titolo, autore, ordine_libro, solo_n21').not('ordine_libro', 'is', null).order('ordine_libro').order('titolo')),
      letta('letti', 'libri letti', () => supa.from('check_giorno').select('libro').eq('user_id', visto().id).not('libro', 'is', null)),
    ]);
    if (mio.error || !materiali) return;
    const righe = (mio.data || []);
    MIO.conScheda = righe.some(r => r.con_scheda);
    MIO.righe = righe.filter(r => r.id);
    MIO.libri = libri.data || [];
    MIO.letti = [...new Set((letti.data || []).map(x => x.libro))];
  } catch (e) {
    MIO.righe = null;
  }
}

function mioPercorsoHtml() {
  const altro = guardoAltri() && !vediTutti(), chi = altro ? nomeProprio() : '';   // nota Admin 006: del partner guardato, senza tasti
  if (!MIO.righe || !MIO.conScheda || !MIO.righe.length) return '';
  const S = MB21Sharing, materiali = SH.materiali || [], oggi = ST.oggi || MB21Coda.oggiRoma();
  const traccia = id => materiali.find(m => m.id === id);
  const daAscoltare = [...MIO.righe].filter(r => !r.ascoltata).sort((a, b) => a.condivisa_il.localeCompare(b.condivisa_il));
  const ascoltate = MIO.righe.filter(r => r.ascoltata).length;
  // la fase in cui mi trovo: la fase (1-4) della traccia più recente che mi hanno mandato
  const ultima = S.ultimaCondivisa(MIO.righe, materiali);
  const fase = ultima && ultima.fase, tot = fase ? materiali.filter(m => m.tipo === 'traccia' && m.fase === fase && !m.fuori_catalogo).length : 0;
  const mieFase = fase ? MIO.righe.filter(r => { const t = traccia(r.materiale_id); return t && t.fase === fase; }) : [];
  const fatteFase = new Set(mieFase.filter(r => r.ascoltata).map(r => r.materiale_id)).size;
  const prossimoLibro = MIO.libri.find(l => l.tipo === 'libro' && !MIO.letti.includes(l.titolo));
  const sponsor = (daAscoltare[0] || MIO.righe[0]).sponsor, suo = altro ? 'il suo sponsor' : 'il tuo sponsor';
  const testa = daAscoltare.length
    ? `${ic('audio')} ${daAscoltare.length === 1 ? 'Una traccia da ascoltare' : daAscoltare.length + ' tracce da ascoltare'}`
    : `${ic('fatto')} Tutte le tracce ascoltate`;
  const sotto = daAscoltare.length
    ? `${esc(traccia(daAscoltare[0].materiale_id) ? traccia(daAscoltare[0].materiale_id).titolo : 'traccia')} · da ${esc(sponsor || suo)}${S.giorniDa(daAscoltare[0].condivisa_il, oggi) >= 2 ? ' · scade presto' : ''}`
    : `La prossima ${altro ? 'la manda ' : 'te la manda '}${esc(sponsor || suo)}${prossimoLibro ? ` · intanto: ${esc(prossimoLibro.titolo)}` : ''}`;
  return `<div class="riquadro avv-partner mio percorso ${daAscoltare.length ? 'attivo' : ''}">
    <button class="avv-testa" id="mio-percorso"><span><b>${ic('crescita')} ${altro ? 'Il percorso di ' + esc(chi) : 'Il mio percorso'}</b><small>${testa} · ${sotto}</small></span>
      <span class="avv-conta">${fase ? `Fase ${fase}` : ''}</span></button>
    ${fase ? `<div class="sh-fase"><div class="barra"><i style="width:${tot ? Math.round(100 * fatteFase / tot) : 0}%"></i></div><span>${fatteFase} di ${tot} ascoltate</span></div>` : ''}
    ${MIO.aperto ? `<div class="mio-elenco">
      ${daAscoltare.map(r => { const t = traccia(r.materiale_id); return `<div class="sh-riga">
        <div class="sh-riga-testo"><div class="sh-riga-titolo">${t ? esc(t.titolo) : 'traccia'}</div>
          <div class="sh-riga-sotto">${t && t.autore ? esc(t.autore) + ' · ' : ''}${t && t.minuti ? t.minuti + ' min · ' : ''}da ${esc(r.sponsor || '')} il ${esc(MB21Lista.data(r.condivisa_il))}</div></div>
        ${altro ? '' : `<button class="sh-ok" data-mia-ascoltata="${esc(r.id)}">${ic('fatto', 16)} Ascoltata</button>`}</div>`; }).join('')}
      ${daAscoltare.length ? '' : `<div class="sotto" style="margin:8px 0 4px">${altro ? 'Niente da ascoltare: ha fatto tutto quello che gli è arrivato.' : 'Niente da ascoltare: hai fatto tutto quello che ti è arrivato.'}</div>`}
      ${ascoltate ? `<div class="sotto" style="margin:8px 0 0">${ic('fatto', 14)} ${ascoltate === 1 ? '1 traccia ascoltata' : ascoltate + ' tracce ascoltate'} in tutto · contano nelle Tracce ${altro ? 'del suo' : 'del tuo'} Check</div>` : ''}
      ${prossimoLibro ? `<button class="mio-libro" id="mio-libri">${ic('libro')} <span><b>Prossimo libro:</b> ${esc(prossimoLibro.titolo)}${prossimoLibro.autore ? ' — ' + esc(prossimoLibro.autore) : ''}${prossimoLibro.solo_n21 ? '<br><small>Lo trovi solo da Network 21 o al prossimo evento</small>' : ''}</span><span class="sh-riga-freccia">›</span></button>` : ''}
    </div>` : ''}
  </div>`;
}

function collegaMioPercorso(ridisegna = disegnaOggi) {   // ridisegna: la pagina che lo mostra (nota 098: anche l'Agenda)
  const testa = document.getElementById('mio-percorso');
  if (testa) testa.onclick = () => { MIO.aperto = !MIO.aperto; ridisegna(); };
  const libri = document.getElementById('mio-libri');
  if (libri) libri.onclick = () => apriLibri('oggi');
  app.querySelectorAll('[data-mia-ascoltata]').forEach(b => b.onclick = async () => {
    b.disabled = true; b.classList.add('si');
    const r = MIO.righe.find(x => x.id === b.dataset.miaAscoltata);
    // dal 03/10 (Fondamenta 017) il partner non scrive più sulla tabella: la funzione `segna_mia_traccia` tocca solo le colonne dell'ascolto
    const { error } = await dbq('la mia traccia ascoltata', supa.rpc('segna_mia_traccia', { p_id: b.dataset.miaAscoltata }));
    if (error) { b.disabled = false; return mostraToast('Non salvato: riprova.'); }
    CK.giorni = null;   // le Tracce del Check cambiano
    // Ignazio 22/09: «gli deve uscire un messaggio: vuoi che lo sponsor ti condivida un'altra traccia?». Con «Sì» lo sponsor riceve
    // «… e chiede la prossima»; con «Non ora» riceve lo stesso «ha ascoltato»: «conviene sempre sentirsi»
    const sponsor = MB21Sharing.nomeCorto(r && r.sponsor) || 'il tuo sponsor';
    if (await chiediConferma(`Vuoi che ${sponsor} ti condivida la prossima traccia?`, `${sponsor} riceve un avviso e ti manda la prossima dall'app N21. Sentitevi: è il modo migliore per andare avanti.`, 'Sì, avvisalo', false, '', 'Non ora')) {
      const { error: eChiede } = await dbq('chiede la prossima', supa.rpc('segna_mia_traccia', { p_id: b.dataset.miaAscoltata, p_chiede: true }));
      mostraToast(eChiede ? `Ascoltata: conta nelle Tracce di oggi. L'avviso a ${sponsor} non è partito: riprova più tardi.` : `${sponsor} riceve l'avviso · la traccia conta nelle Tracce di oggi`);
    } else mostraToast('Ascoltata: conta nelle Tracce di oggi');
    await caricaMioPercorso();
    ridisegna();
  });
}

// Dopo aver fissato un Piano Marketing a un candidato (cantiere 48, Ignazio 01/10): al posto del foglio «Prima del PM, manda a Mario…» la domanda
// «Hai condiviso la traccia di apertura?». No: il processo continua (`poi`), niente Sharing. Sì: si apre la scheda del contatto sullo Sharing e,
// tornando indietro, il processo continua (`poi`: di solito la chat del coach dopo l'esito). `creato`: l'appuntamento appena fissato (tipo_azione,
// categoria); se non è un Piano Marketing per un candidato non si chiede niente e il processo continua subito.
async function tracciaDiApertura(creato, contatto, poi) {
  const continua = () => (poi ? poi() : null);
  if (!creato || creato.tipo_azione !== 'Piano Marketing' || MB21Sharing.perChiDi({ categoria: creato.categoria }) !== 'ospite' || !contatto) return continua();
  const si = await chiediConferma('Hai condiviso la traccia di apertura?', `Se sì, la segni nello Sharing della scheda di ${MB21Sharing.nomeCorto(contatto.nome)}.`, 'Sì', false, '', 'No');
  if (!si) return continua();
  if (ST.tab === 'lista' && LS.contatto && LS.contatto.id === contatto.id) {   // già nella sua scheda: basta cambiare sezione
    LS.sezione = 'sharing'; disegnaScheda();
    return continua();
  }
  LS.dopo = poi ? { id: contatto.id, quando: Date.now(), fn: poi } : null;   // un solo giro: lo esegue la freccia indietro della scheda (eseguiDopoScheda)
  LS.apriSezione = 'sharing';
  return apriContattoDa(contatto.id, ST.tab === 'oggi' ? 'oggi' : ST.tab === 'agenda' ? 'agenda' : undefined);
}
