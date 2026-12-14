// Nota Pagine 258 (Ignazio 14/12): «Ordina dal suo account quando vuole…» solo con «Sì», nei Dati e nel modulo Nuovo contatto
const fs = require('fs'), path = require('path');
const s = fs.readFileSync(path.join(__dirname, '../../pagina-lista.js'), 'utf8');
let ok = 0, ko = 0;
const prova = (nome, v) => { if (v) ok++; else { ko++; console.log('FALLITA', nome); } };
const frase = 'Ordina dal suo account quando vuole';
// Dati: la frase dentro il ramo ${dal ? … : ''}
const i = s.indexOf("posto.innerHTML = `<small>Cliente con account</small>");
const blocco = s.slice(i, s.indexOf("posto.querySelectorAll('[data-acc]')", i));
const ramo = blocco.slice(blocco.indexOf('${dal ? `'), blocco.lastIndexOf(": ''}"));
prova('Dati: frase solo nel ramo con dal', ramo.includes(frase) && blocco.split(frase).length === 2);
// Valuto il pezzo con dal vuoto e pieno
const esc = x => x, MB21Coda = { oggiRoma: () => '2026-12-14' };
const tpl = blocco.slice(blocco.indexOf('`'), blocco.lastIndexOf('`') + 1);
const rendi = dal => eval(tpl);
prova('Dati con No: niente frase', !rendi(null).includes(frase));
prova('Dati con Sì: frase', rendi('2026-01-01').includes(frase));
// Modulo: la frase dentro il posto del «Dal», che si nasconde con «No»
const m = s.slice(s.indexOf('const campoAccount = `'), s.indexOf('const datiPersona'));
const posto = m.slice(m.indexOf('id="f-account-dal-posto"'));
prova('Modulo: una frase sola', m.split(frase).length === 2);
prova('Modulo: frase dentro il posto del Dal', posto.indexOf(frase) < posto.indexOf('</div></div></div>'));
prova('Modulo: il posto del Dal si nasconde con No', /\$\('f-account-dal-posto'\)\.style\.display = account\.si \? '' : 'none'/.test(s));
console.log(`${ok} ok, ${ko} fallite`);
process.exit(ko ? 1 : 0);
