// Synthetic-only bridge regressions. Run: node tests/bridge-regression.cjs [index.html]
const assert = require('node:assert/strict');
const {harness, probe} = require('./memory-regression.cjs');

const TODAY = '2026-09-30';
const REVIEW = 'quindici:ripasso-breve-v1';
const WORDS = ['cane','gatto','mucca','pecora','asino','pane','latte','mele','pasta','sapone','chiavi','borsa','acqua','libro','giardino'];
const tests = [];
const clone = value => JSON.parse(JSON.stringify(value));
function test(name, work) { tests.push({name, work}); }
function read(h) { return JSON.parse(h.storage.get(REVIEW) || 'null'); }
function node(h, id) { return h.context.document.getElementById(id); }
function advance(h, milliseconds) {
  const next = h.context.Date.now() + milliseconds;
  h.context.Date.now = () => next;
}
function bridgeHarness() {
  const h = harness(TODAY);
  h.context.window.scrollTo = () => {};
  // The VM has no canvas; retain the real bridge, navigation, scoring and storage.
  h.run('disegnaProgressi = () => {};');
  return h;
}
function fixture(misses = [[1,4],[4,7],[7]]) {
  const h = bridgeHarness();
  h.state.serie = {data:TODAY,parole:WORDS.slice(),listaId:'today-first',sessioneId:'first-session'};
  const attempts = [];
  for (let index = 0; index < misses.length; index++) {
    attempts.push({...probe(index + 1, 15 - misses[index].length),
      listaId:'today-first',sessioneId:'first-session',mancate:misses[index]});
  }
  h.state.giorni = [{data:TODAY,tentativi:attempts,richiamo:null,completatoAl:null}];
  return h;
}
async function reopen(h) {
  const resumed = bridgeHarness();
  for (const [key, value] of h.storage) resumed.storage.set(key, value);
  await resumed.context.caricaTutto();
  return resumed;
}

// Break caught: random choice, score-derived weakness, or indices from a different list.
test('Bridge selects the two most often missed words only from the list recalled tomorrow', () => {
  const h = fixture();
  for (let index = 0; index < 5; index++) {
    h.state.giorni[0].tentativi.push({...probe(index + 1, 0),listaId:'other-list',mancate:[0,2,3]});
  }
  h.context.preparaRipassoBreve();
  assert.deepEqual(read(h).parole, ['asino','mele']);
  assert.equal(read(h).listaId, 'today-first');
  assert.equal(read(h).tipo, 'ponte-domani');
  assert.equal(read(h).intervallo, 60);
  assert.equal(h.state.giorni[0].ripassiBrevi, undefined);
});

// Break caught: duplicate/invalid indices inflate the ranking or ties are randomized.
test('Each missed word counts at most once per attempt and tied words retain list order', () => {
  const h = fixture([[4,4,4,-1,99,'7'],[1],[7]]);
  h.context.preparaRipassoBreve();
  assert.deepEqual(read(h).parole, ['gatto','asino']);
});

// Break caught: a proposal made during a pause remains stale after more attempts,
// or its words change after the player has already built a scene.
test('An unopened bridge follows later missed words, but an already viewed scene stays stable', () => {
  const h = fixture([[1,4]]);
  h.context.preparaRipassoBreve();
  assert.deepEqual(read(h).parole, ['gatto','asino']);
  h.state.giorni[0].tentativi.push({...probe(2,13),listaId:'today-first',mancate:[4,7]});
  h.state.giorni[0].tentativi.push({...probe(3,14),listaId:'today-first',mancate:[7]});
  h.context.preparaRipassoBreve();
  assert.deepEqual(read(h).parole, ['asino','mele']);
  h.context.apriRipassoBreve(); h.context.chiudiRipassoBreve();
  for (let index = 0; index < 4; index++) {
    h.state.giorni[0].tentativi.push({...probe(index + 4,13),listaId:'today-first',mancate:[0,1]});
  }
  h.context.preparaRipassoBreve();
  assert.deepEqual(read(h).parole, ['asino','mele']);
});

// Break caught: padding with words never missed or inventing weakness from old total scores.
test('One documented missed word stays one; no identifiable missed words creates no bridge', () => {
  const single = fixture([[1],[],[1]]);
  single.context.preparaRipassoBreve();
  assert.deepEqual(read(single).parole, ['gatto']);
  for (const setup of [
    h => { for (const attempt of h.state.giorni[0].tentativi) delete attempt.mancate; },
    h => { for (const attempt of h.state.giorni[0].tentativi) attempt.mancate = []; },
    h => { h.state.serie.listaId = 'unmatched'; }
  ]) {
    const h = fixture(); setup(h); h.context.preparaRipassoBreve();
    assert.equal(read(h), null);
  }
});

// Break caught: the scene or an early answer is accidentally registered as successful recall.
test('Showing the scene does not count as recall and the existing interval must elapse', () => {
  const h = fixture();
  h.state.secondiScelti = 150; h.state.secondiTentativo = 120;
  h.context.preparaRipassoBreve(); h.context.apriRipassoBreve();
  assert(node(h, 'consegna-ripasso-breve').textContent.includes('asino'));
  assert.equal(node(h, 'risposta-ripasso-breve').style.display, 'none');
  h.context.controllaRipassoBreve();
  assert.equal(read(h).fase, 'attesa');
  assert.equal(read(h).prontoAl - h.context.Date.now(), 60000);
  assert.equal(h.state.giorni[0].ripassiBrevi, undefined);
  h.context.apriRipassoBreve();
  node(h, 'risposta-ripasso-breve').value = 'asino, mele';
  h.context.controllaRipassoBreve();
  assert.equal(read(h).prove.length, 0);
  assert.equal(h.state.giorni[0].ripassiBrevi, undefined);
  assert.equal(h.state.secondiScelti, 150);
  assert.equal(h.state.secondiTentativo, 120);
});

// Break caught: closing/reopening a finished bridge starts another cycle or counts shown words.
test('Bridge finishes after one retry and displayed corrections cannot become recalled answers', async () => {
  const h = fixture();
  h.context.preparaRipassoBreve(); h.context.apriRipassoBreve(); h.context.controllaRipassoBreve();
  advance(h, 60000); h.context.apriRipassoBreve();
  node(h, 'risposta-ripasso-breve').value = 'ASINO, asino, falso';
  h.context.controllaRipassoBreve();
  await h.run('codaSalvataggioGiorni');
  assert.equal(read(h).prove.length, 1);
  assert.equal(read(h).prove[0].punti, 1);
  assert.equal(read(h).prove[0].totale, 2);
  assert.equal(read(h).intervallo, 60);
  assert.equal(node(h, 'risposta-ripasso-breve').style.display, 'none');
  const score = clone(h.state.giorni[0].tentativi);
  h.context.chiudiRipassoBreve();
  assert.equal(h.context.document.body.dataset.schermata, 'inizio');
  assert.equal(read(h).fase, 'esito');
  const resumed = await reopen(h); resumed.context.apriRipassoBreve();
  node(resumed, 'risposta-ripasso-breve').value = 'asino, mele';
  resumed.context.controllaRipassoBreve();
  assert.equal(read(resumed).prove.length, 1);
  assert.equal(read(resumed).prove[0].punti, 1);
  assert.deepEqual(clone(resumed.state.giorni[0].tentativi), score);
  const comparison = resumed.context.confrontoRipassoDelGiornoPrima(TODAY, WORDS, ['cane']);
  assert.equal(comparison.totaleRipassate, 2);
  assert.equal(comparison.ricordateRipassate, 0);
  assert.equal(comparison.ricordateAltre, 1);
});

// Break caught: skipping loses typed draft text or creates completion metadata.
test('Returning to the game is always possible and preserves an unfinished bridge answer', async () => {
  const h = fixture(); h.context.preparaRipassoBreve(); h.context.apriRipassoBreve();
  h.context.chiudiRipassoBreve();
  assert.equal(h.context.document.body.dataset.schermata, 'inizio');
  assert.equal(read(h).fase, 'prepara');
  h.context.apriRipassoBreve(); h.context.controllaRipassoBreve();
  advance(h, 60000); h.context.apriRipassoBreve();
  node(h, 'risposta-ripasso-breve').value = 'asi';
  h.context.chiudiRipassoBreve();
  assert.equal(read(h).testoInCorso, 'asi');
  assert.equal(h.state.giorni[0].ripassiBrevi, undefined);
  const resumed = await reopen(h); advance(resumed, 60000); resumed.context.apriRipassoBreve();
  assert.equal(node(resumed, 'risposta-ripasso-breve').value, 'asi');
});

// Break caught: migration overwrites a still usable legacy three-word draft.
test('Existing three-word drafts are not replaced and remain resumable', () => {
  const h = fixture();
  const old = {data:TODAY,parole:['cane','gatto','mucca'],listaId:'today-first',
    intervallo:60,prontoAl:h.context.Date.now()-1000,prove:[],fase:'attesa',testoInCorso:'cane, ga'};
  h.storage.set(REVIEW, JSON.stringify(old));
  h.context.preparaRipassoBreve();
  assert.deepEqual(read(h), old);
  h.context.apriRipassoBreve();
  assert.equal(node(h, 'risposta-ripasso-breve').value, 'cane, ga');
});

// Break caught: a one-word bridge cannot be backed up/restored using the existing eleven keys.
test('One-word bridges round trip through the existing backup format before and after completion', async () => {
  const h = fixture([[1]]); h.context.preparaRipassoBreve();
  let backup = await h.context.creaCopiaBackup();
  assert.equal(Object.keys(backup.dati).length, 11);
  assert.deepEqual(clone(backup.dati[REVIEW].parole), ['gatto']);
  h.context.apriRipassoBreve(); h.context.controllaRipassoBreve();
  advance(h, 60000); h.context.apriRipassoBreve(); h.context.controllaRipassoBreve();
  await h.run('codaSalvataggioGiorni');
  backup = h.context.leggiFileBackup(JSON.stringify(await h.context.creaCopiaBackup()));
  assert.deepEqual(clone(backup.dati['quindici:giorni'][0].ripassiBrevi.parole), ['gatto']);
  assert.equal(backup.dati['quindici:giorni'][0].ripassiBrevi.prove[0].punti, 0);
});

// Break caught: a new-format backup can restore a multi-cycle bridge the UI cannot finish.
test('Backup validation rejects more than two bridge words or more than one bridge retry', async () => {
  const h = fixture(); h.context.preparaRipassoBreve();
  const backup = clone(await h.context.creaCopiaBackup());
  const tooManyWords = clone(backup);
  tooManyWords.dati[REVIEW].parole = ['cane','gatto','mucca'];
  assert.throws(() => h.context.leggiFileBackup(JSON.stringify(tooManyWords)));
  const tooManyRetries = clone(backup);
  tooManyRetries.dati[REVIEW].prove = [{punti:0},{punti:0}];
  assert.throws(() => h.context.leggiFileBackup(JSON.stringify(tooManyRetries)));
  const completed = clone(backup);
  completed.dati['quindici:giorni'][0].ripassiBrevi = {
    tipo:'ponte-domani',parole:['cane','gatto','mucca'],prove:[{punti:0}]
  };
  assert.throws(() => h.context.leggiFileBackup(JSON.stringify(completed)));
  delete tooManyWords.dati[REVIEW].tipo;
  assert.doesNotThrow(() => h.context.leggiFileBackup(JSON.stringify(tooManyWords)));
});

async function main() {
  let failures = 0;
  for (const {name, work} of tests) {
    try { await work(); console.log('PASS:', name); }
    catch (error) { failures++; console.error('FAIL:', name); console.error(error.stack); }
  }
  console.log(`${tests.length-failures}/${tests.length} bridge tests passed; synthetic storage only.`);
  if (failures) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
