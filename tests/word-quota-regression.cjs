// Synthetic histories only; no player data or external dependencies.
const assert = require('node:assert/strict');
const {harness, probe} = require('./memory-regression.cjs');
const tests = [];
function test(name, work) { tests.push({name, work}); }
function history(quota = 5, count = 5) {
  const h = harness('2026-10-29');
  for (let i = 0; i < count; i++) {
    const trials = [6, 9, 12, 14, 15].map((score, j) => ({
      ...probe(j + 1, score, 'media', 1, 150), versioneLessico:5,
      composizioneLista: {difficiliAlte:quota, difficiliIntermedie:({5:5,6:5,7:4,8:4,9:3,10:3})[quota],
        medieAlte:({5:5,6:4,7:4,8:3,9:3,10:2})[quota], altre:0},
      quotaImpegnative:quota, paroleImpegnativeLista:quota
    }));
    h.state.giorni.push({data:'2026-10-' + (24 + i), tentativi:trials,
      richiamo:{da:'2026-10-' + (23 + i), punti:1, puntiSpontanei:1}});
  }
  return h;
}
function prescribed(h) { return h.context.calcolaPrescrizioneGiornaliera(); }
test('Migration starts at five, not at a quota inferred from old successes', () => {
  const h = history();
  for (const d of h.state.giorni) for (const t of d.tentativi) {
    t.versioneLessico = 2; delete t.quotaImpegnative; delete t.paroleImpegnativeLista;
  }
  const next = prescribed(h);
  assert.equal(next.quotaImpegnative, 5);
  assert.equal(next.secondi, 150); assert.equal(next.livello, 'media');
  assert.equal(next.fasciaParole, 1);
});
test('One extra word after three favourable comparable days, with new evidence after each step', () => {
  assert.equal(prescribed(history(5,2)).quotaImpegnative, 5);
  assert.equal(prescribed(history(5,3)).quotaImpegnative, 6);
  assert.equal(prescribed(history(6)).quotaImpegnative, 7);
  assert.equal(prescribed(history(10)).quotaImpegnative, 10);
  const h = history();
  for (const t of h.state.giorni[4].tentativi) {t.quotaImpegnative=6;t.paroleImpegnativeLista=6;}
  assert.equal(prescribed(h).quotaImpegnative, 6);
});
test('Low recall does not force harder recall or change any historical result', () => {
  const h = history(); const before = JSON.stringify(h.state.giorni);
  const next = prescribed(h);
  assert.equal(next.quotaImpegnative,6); assert.equal(next.secondi,150);
  assert.equal(next.fasciaParole,1); assert.equal(next.livello,'media');
  assert.equal(JSON.stringify(h.state.giorni),before);
});
test('No increase on fatigue, help, incomplete lists, weak first recall or missing timing', () => {
  for (const change of [
    ts => {ts[4].durataAttivaSessione=2200;},
    ts => {ts[0].punti=4;}, ts => {ts[4].punti=14;},
    ts => {ts[1].aiutoPrecedente=true;},
    ts => {for(const t of ts){t.durataAttivaSessione=null;}},
    ts => {for(const t of ts){t.paroleImpegnativeLista=2;}}
  ]) {
    const h = history(); change(h.state.giorni[4].tentativi);
    assert.equal(prescribed(h).quotaImpegnative,5);
    assert.equal(prescribed(h).secondi,150);
  }
  const h = history(6);
  h.state.giorni[0].tentativi[4].durataAttivaSessione=2200;
  assert.equal(prescribed(h).quotaImpegnative,6);
});
test('Repeated difficult days ease only the word quota, never the times', () => {
  const h=history(7);
  for(const d of h.state.giorni.slice(-2)) d.tentativi[4].durataAttivaSessione=2200;
  const next=prescribed(h);
  assert.equal(next.quotaImpegnative,6); assert.equal(next.secondi,150);
});
test('Obsolete results and differing actual study exposure cannot increase quota', () => {
  const h=history(); h.setDate('2026-11-08');
  assert.equal(prescribed(h).quotaImpegnative,5);
  const other=history(); for(const d of other.state.giorni.slice(0,4)) d.tentativi[0].tempoStudio=30;
  assert.equal(prescribed(other).quotaImpegnative,5);
});
test('Saved daily quota stays stable across reloads and another game', () => {
  const h=history();
  h.state.prescrizioneGiornaliera={data:'2026-10-29',livello:'media',secondi:150,fasciaParole:1,quotaImpegnative:5};
  assert.equal(prescribed(h).quotaImpegnative,5);
  delete h.state.prescrizioneGiornaliera.quotaImpegnative;
  assert.equal(prescribed(h).quotaImpegnative,5);
  assert.equal(prescribed(h).secondi,150);
});
test('New Media lists contain exactly the assigned quota, unique and not yesterday words', () => {
  for (const quota of [5,6,7,8]) {
    const h=history(); h.state.difficolta='media';h.state.quotaImpegnative=quota;h.state.fasciaParole=1;
    const yesterday=['sorgente','ambulatorio','borraccia','stivale'];
    h.state.serie={data:'2026-10-28',parole:yesterday};
    const words=h.context.pescaParole();
    assert.equal(words.length,15);assert.equal(new Set(words).size,15);
    assert.equal(words.filter(w=>h.catalog[h.context.normalizza(w)].livello==='difficile' && h.catalog[h.context.normalizza(w)].fascia===2).length,quota);
    assert.equal(h.state.paroleImpegnativeLista,quota);
    assert(words.every(w=>!yesterday.includes(w)));
    assert.equal(h.state.storicoListe.at(-1).quotaImpegnative,quota);
  }
});
test('Thirty daily lists stay fresh; exhaustion does not repeat yesterday or invent a quota', () => {
  const h=harness('2026-10-01');h.state.difficolta='media';h.state.quotaImpegnative=6;
  const seen=new Set();
  for(let i=1;i<=30;i++) {
    h.setDate('2026-10-'+String(i).padStart(2,'0'));
    const words=h.context.pescaParole();
    for(const word of words){assert(!seen.has(word));seen.add(word);}
    assert.equal(h.state.paroleImpegnativeLista,6);
  }
  const x=harness('2026-10-29');x.state.difficolta='media';x.state.quotaImpegnative=3;
  const hard=Object.values(x.catalog).filter(p=>p.livello==='difficile').map(p=>p.parola);
  x.state.storicoListe=[{data:'2026-10-28',parole:hard}];
  const words=x.context.pescaParole();
  assert.equal(words.length,15);assert.equal(x.state.paroleNuoveLista,15);
  assert.equal(x.state.paroleImpegnativeLista,0);
});
test('Quota has no effect on study time adaptation or retrieval minimum', () => {
  const h=history();h.state.difficolta='media';h.state.punteggiSessione=[5,10];
  const base=h.context.calcolaMinimoRecuperoAdattivo().secondi;
  const study=h.context.calcolaTempoSuccessivo(10,15).secondi;
  for(const quota of [5,6,7,8]) {
    h.state.quotaImpegnative=quota;
    assert.equal(h.context.calcolaMinimoRecuperoAdattivo().secondi,base);
    assert.equal(h.context.calcolaTempoSuccessivo(10,15).secondi,study);
  }
});
test('New game metadata survives pause, resume and backup; legacy game keeps its original list', async () => {
  const h=harness('2026-10-29');h.context.window.scrollTo=()=>{};
  h.context.iniziaSessione(true);
  const original=h.state.parole.join('|');
  assert.equal(h.state.quotaImpegnative,5);
  h.context.riprendiPartita();
  assert.equal(h.state.parole.join('|'),original);
  assert.equal(h.state.paroleImpegnativeLista,5);
  assert.equal(h.state.versioneLessicoLista,5);
  // Layout is an external browser boundary; the behavioral browser test covers it.
  h.run('disegnaProgressi = function () {};');
  h.context.registraTentativo(5,[0,1,2,3,4,5,6,7,8,9]);
  const first=h.state.giorni[0].tentativi[0];
  assert.equal(first.quotaImpegnative,5); assert.equal(first.paroleImpegnativeLista,5);
  await h.run('codaSalvataggioGiorni');
  const backup=await h.context.creaCopiaBackup();
  const parsed=h.context.leggiFileBackup(JSON.stringify(backup));
  assert.equal(parsed.dati['quindici:giorni'][0].tentativi[0].quotaImpegnative,5);
  const old=JSON.parse(h.storage.get('quindici:partita-in-pausa-v1'));
  delete old.stato.quotaImpegnative;delete old.stato.paroleImpegnativeLista;delete old.stato.versioneLessicoLista;
  h.context.scriviLocaleOggetto('quindici:partita-in-pausa-v1',old);
  h.context.riprendiPartita();
  assert.equal(h.state.parole.join('|'),original);
  assert.equal(h.state.quotaImpegnative,null);assert.equal(h.state.paroleImpegnativeLista,null);
  assert.equal(h.state.versioneLessicoLista,2);
});
test('Downgrade followed by one success cannot recycle successes from an older quota', () => {
  const h=history(5);
  for(const t of h.state.giorni[3].tentativi) {t.quotaImpegnative=6;t.paroleImpegnativeLista=6;}
  assert.equal(prescribed(h).quotaImpegnative,5);
});
test('Mix and Difficile histories remain comparable across nullable quota metadata', () => {
  for(const mode of ['mix','difficile']) {
    const h=history();
    for(const day of h.state.giorni) for(const t of day.tentativi) {
      t.livello=mode;t.versioneLessico=2;t.fasciaParole=0;
      delete t.quotaImpegnative;delete t.paroleImpegnativeLista;
    }
    const before=prescribed(h);
    for(const t of h.state.giorni[4].tentativi) t.quotaImpegnative=null;
    assert.equal(prescribed(h).fasciaParole,before.fasciaParole);
    assert.equal(h.context.giornateComparabili(h.state.giorni[0],h.state.giorni[4].tentativi[0]),true);
  }
});
async function main() {
  let failures=0;
  for(const {name,work} of tests) {try {await work();console.log('PASS:',name);}catch(error){failures++;console.error('FAIL:',name,error.stack);}}
  console.log(`${tests.length-failures}/${tests.length} word quota tests passed`);
  if(failures)process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1;});
