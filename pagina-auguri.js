// MB21 · gli auguri di buon 2027 (Ignazio 01/01/2027: «un post unico di buon 2027… cliccare sulla persona, WhatsApp, Telegram, messaggio e mandare gli auguri»).
// Una riga in Oggi, dal 1° al 10 gennaio 2027, poi sparisce da sola. Al tocco il foglio: la cartolina, il messaggio (uguale per tutti, col nome) e le persone
// con i tre tasti di sempre (contattaHtml), col nome scritto. I link che aprono la chat di una persona portano solo testo, mai un video: il video dell'animazione
// (2027/buon-2027.mp4) si salva una volta e si incolla nella chat già aperta (Ignazio 01/01/2027: «mandare l'animazione senza cliccare su GitHub»: niente più
// indirizzo nel messaggio). La pagina 2027/ resta per i messaggi mandati prima.
// Le chat già aperte restano segnate fino al 10 gennaio su tutti i dispositivi (segni, pagina-allinea.js: solo i codici). Solo definizioni.
const AU = { da: '2027-01-01', a: '2027-01-10', segno: 'auguri2027|', video: '2027/buon-2027.mp4', passo: 40 };
const AU_CHI = { lista: 'Tutti', partner: 'Partner', clienti: 'Clienti', prospect: 'Prospect', ex: 'Ex Partner/Cliente', archiviati: 'Archiviati' };
const auTempo = () => ST.oggi >= AU.da && ST.oggi <= AU.a;
const auScritti = () => segniDi(AU.segno, AU.a);   // { id: 1 }; il giorno del segno è l'ultimo giorno, così non scade a mezzanotte
function auTesto(nome) {
  const n = String(nome || '').trim().split(/\s+/)[0];
  return `Buon 2027${n ? ', ' + n : ''}! ✨🥂 Che sia un anno pieno di visione, direzione, di persone care e di sogni che prendono forma. Un abbraccio grande! 🤗`;
}
// Il video sul dispositivo: su computer e Android si scarica, su iPhone e iPad si apre la condivisione («Salva video», o subito una chat)
async function auVideo() {
  let f;
  try {
    const r = await fetch(AU.video);
    if (!r.ok) throw new Error(r.status);
    f = new File([await r.blob()], 'buon-2027.mp4', { type: 'video/mp4' });
  } catch (e) { return mostraToast('Il video non si scarica: con la rete torna.'); }
  if (!sulComputer() && !/Android/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) {
    try { return await navigator.share({ files: [f] }); } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

function auRigaHtml() {
  if (ST.offline || vediTutti() || !auTempo()) return '';
  const n = Object.keys(auScritti()).length;
  return `<button class="tc-riga au-riga" data-auguri="1">${ic('stella')}<span><b>Auguri di buon 2027</b><small>${n ? `Chat già aperte: ${n}` : 'La cartolina è pronta: scegli a chi mandarla'}</small></span><em>›</em></button>`;
}
function auCollega(su) { su('[data-auguri]', () => auFoglio()); }

// Chi si può scrivere: i nomi di chi si guarda, archiviati compresi (Ignazio 01/01/2027) e con un numero; cercando per nome escono anche quelli senza, coi tasti spenti
function auPersone(righe, { testo, chi, utenteId, codici }) {
  const prova = MB21Lista.FILTRI[chi].prova, mie = righe.filter(r => r.user_id === utenteId && prova(r, codici));
  return testo ? MB21Lista.cercaNomi(mie, { testo, utenteId, max: mie.length })
    : mie.filter(r => numeroDaChiamare(r.telefono)).sort((a, b) => String(a.nome || '').localeCompare(String(b.nome || ''), 'it', { sensitivity: 'base' }));
}
function auUnoHtml(r, scritto) {
  const sotto = !numeroDaChiamare(r.telefono) ? 'Manca il numero col prefisso' : scritto ? '✓ Chat già aperta' : r.categoria ? MB21Lista.nomeCategoria(r.categoria) : '';
  return `<div class="au-uno${scritto ? ' scritto' : ''}" data-au="${esc(r.id)}"><span><b>${esc(r.nome)}</b><small>${esc(sotto)}</small></span>${contattaHtml(r.telefono, true, auTesto(r.nome))}</div>`;
}
async function auFoglio() {
  const di = visto().id, velo = document.createElement('div');
  let righe = null, quanti = AU.passo;
  velo.className = 'velo';
  velo.innerHTML = `<div class="foglio alto"><div class="testa-foglio"><h3>Auguri di buon 2027</h3><button id="au-x" aria-label="Chiudi">${ic('chiudi')}</button></div>
    <div class="au-carta"><img src="2027/cartolina.jpg" alt="La cartolina: una stella cometa e la scritta Buon 2027"><p>${esc(auTesto('').replace('Buon 2027', 'Buon 2027, [nome]'))}</p></div>
    <button type="button" class="primario" id="au-video">${ic('condividi')} Salva il video</button>
    <p class="au-nota">${sulComputer() ? `Basta una volta: si copia il video scaricato (${tastiIncolla().replace('V', 'C')}) e in ogni chat si incolla (${tastiIncolla()}).` : 'Basta una volta: poi in ogni chat si allega dalle foto.'}</p>
    <div class="au-cerca"><input id="au-testo" type="search" placeholder="Cerca un nome" aria-label="Cerca un nome" autocomplete="off"><select id="au-chi" aria-label="Chi vedere">${Object.entries(AU_CHI).map(([k, nome]) => `<option value="${k}">${nome}</option>`).join('')}</select></div>
    <p class="au-conto" role="status">Leggo i nomi…</p><div id="au-elenco"></div></div>`;
  document.body.appendChild(velo);
  const el = s => velo.querySelector(s);
  const chiudi = () => { velo.remove(); if (ST.tab === 'oggi' && LV.vista === 'home') disegnaOggi(); };   // la riga in Oggi col conto nuovo
  velo.onclick = ev => { if (ev.target === velo) chiudi(); };
  el('#au-x').onclick = chiudi;
  el('#au-video').onclick = async ev => { const b = ev.currentTarget; b.disabled = true; try { await auVideo(); } finally { b.disabled = false; } };
  const conto = n => { const s = Object.keys(auScritti()).length; el('.au-conto').textContent = `${n === 1 ? '1 persona' : `${n.toLocaleString('it-IT')} persone`}${s ? ` · chat già aperte: ${s}` : ''}`; };
  const disegna = () => {
    if (!righe) return;
    const l = auPersone(righe, { testo: el('#au-testo').value.trim(), chi: el('#au-chi').value, utenteId: di, codici: codiciQui() }), gia = auScritti();
    conto(l.length);
    el('#au-elenco').innerHTML = l.slice(0, quanti).map(r => auUnoHtml(r, !!gia[r.id])).join('') + (l.length > quanti ? '<button type="button" class="au-altri">Mostra altri nomi</button>' : '');
    velo.querySelectorAll('.au-uno a:not(.spento)').forEach(a => { a.onclick = () => {
      const riga = a.closest('.au-uno'), r = righe.find(x => x.id === riga.dataset.au);
      mettiSegni([AU.segno + r.id], 1, AU.a);   // l'app sa che la chat si è aperta, non se il messaggio è partito
      if (guardoUno()) return;
      setTimeout(() => { if (!riga.isConnected) return; riga.classList.add('scritto'); riga.querySelector('small').textContent = '✓ Chat già aperta'; conto(l.length); }, 400);   // i tasti restano al loro posto
    }; });
    const altri = el('.au-altri');
    if (altri) altri.onclick = () => { quanti += AU.passo; disegna(); };
  };
  el('#au-testo').oninput = el('#au-chi').onchange = () => { quanti = AU.passo; disegna(); };
  // in memoria possono esserci i nomi della persona guardata prima (Partner Select): allora si rileggono
  try { if (LS.chiave !== chiaveLettura()) await leggiTuttaLaLista(); righe = await nomiDellaLista(); } catch (e) { el('.au-conto').textContent = 'I nomi non si leggono: con la rete tornano.'; return; }
  disegna();
}
