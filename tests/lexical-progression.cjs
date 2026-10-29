// Synthetic histories only. No access to the player's browser or stored results.
const assert = require('node:assert/strict');
const {harness, probe} = require('./memory-regression.cjs');
const tests = [];
function test(name, work) { tests.push({name, work}); }

function history({recall = 2, tier = 0, count = 5} = {}) {
  const h = harness('2026-10-18');
  for (let i = 0; i < count; i++) {
    const date = '2026-10-' + (13 + i);
    const trials = [6, 9, 11, 12, 14, 15].map((score, j) => probe(j + 1, score, 'mix', tier, 150));
    for (const trial of trials) trial.durataAttivaSessione = trial.numero * 180;
    h.state.giorni.push({data:date, tentativi:trials, richiamo:recall === null ? null :
      {da:'2026-10-' + (12 + i), punti:recall, puntiSpontanei:recall}});
  }
  return h;
}
function prescription(h) { return h.context.calcolaPrescrizioneGiornaliera(); }

for (const recall of [null, 0, 1, 2, 4]) {
  test('One lexical step despite absent/low delayed recall: ' + recall, () => {
    const h = history({recall});
    const before = JSON.stringify(h.state.giorni);
    const next = prescription(h);
    assert.equal(next.fasciaParole, 1);
    assert.equal(next.livello, 'mix');
    assert.equal(next.secondi, 150);
    assert.equal(JSON.stringify(h.state.giorni), before, 'Never alter historical scores or guided recall');
  });
}
test('At most one step; highest Mix tier does not force Difficile on low recall', () => {
  assert.equal(prescription(history({tier:1})).fasciaParole, 2);
  const next = prescription(history({tier:2}));
  assert.equal(next.fasciaParole, 2);
  assert.equal(next.livello, 'mix');
  assert.equal(next.secondi, 150);
});
test('Three days are not enough, four comparable days can suffice', () => {
  assert.equal(prescription(history({count:3})).fasciaParole, 0);
  assert.equal(prescription(history({count:4})).fasciaParole, 1);
});
test('Short time alone, incomplete lists and helped answers cannot trigger a step', () => {
  for (const change of [
    t => { t[0].punti = 3; },
    t => { t[t.length - 1].punti = 14; },
    t => { t[1].aiutoPrecedente = {tipo:'storia'}; },
    t => { for (const p of t) { delete p.durataAttivaSessione; delete p.tempoRecuperoEffettivo; } },
    t => { for (const p of t) p.durataAttivaSessione = null; },
    t => { for (const p of t) p.durataAttivaSessione = 0; }
  ]) {
    const h = history();
    for (const day of h.state.giorni) change(day.tentativi);
    assert.equal(prescription(h).fasciaParole, 0, String(change));
  }
});
test('Latest difficult or assisted day vetoes a step despite earlier successes', () => {
  for (const change of [t => {t[0].punti = 4;}, t => {t[5].punti = 14;},
    t => {t[2].aiutoPrecedente = true;}, t => {t[5].durataAttivaSessione = 1600;}]) {
    const h = history(); change(h.state.giorni[4].tentativi);
    assert.equal(prescription(h).fasciaParole, 0);
  }
});
test('At least three agile days, no long or ten-attempt day in the comparison window', () => {
  const h = history();
  for (let i = 0; i < 3; i++) h.state.giorni[i].tentativi[0].punti = 4;
  assert.equal(prescription(h).fasciaParole, 0);
  const long = history(); long.state.giorni[0].tentativi[5].durataAttivaSessione = 2200;
  assert.equal(prescription(long).fasciaParole, 0);
  const many = history();
  many.state.giorni[0].tentativi = Array.from({length:10}, (_, i) => probe(i+1, i===9 ? 15 : 8, 'mix',0,150));
  assert.equal(prescription(many).fasciaParole, 0);
});
test('New tier requires new evidence; old matching tier cannot be recycled after a change', () => {
  const h = history(); h.state.giorni[4].tentativi.forEach(t => {t.fasciaParole = 1;});
  assert.equal(prescription(h).fasciaParole, 1);
  const reset = history(); reset.state.giorni[3].tentativi.forEach(t => {t.fasciaParole = 1;});
  assert.equal(prescription(reset).fasciaParole, 0);
});
test('Different study exposure and obsolete results do not establish readiness', () => {
  const exposure = history();
  for (let i = 0; i < 4; i++) exposure.state.giorni[i].tentativi[0].tempoStudio = 30;
  assert.equal(prescription(exposure).fasciaParole, 0);
  const old = history(); old.setDate('2026-11-18');
  assert.equal(prescription(old).fasciaParole, 0);
  const stale = history(); stale.setDate('2026-10-26');
  assert.equal(prescription(stale).fasciaParole, 0);
});
test('Saved daily settings and a game already started today remain unchanged', () => {
  const h = history();
  h.state.prescrizioneGiornaliera = {data:'2026-10-18',livello:'media',secondi:150,fasciaParole:0};
  assert.equal(prescription(h).fasciaParole, 0);
  h.state.prescrizioneGiornaliera = null;
  h.state.giorni.push({data:'2026-10-18',tentativi:[probe(1,6,'media',0,150)],richiamo:null});
  assert.equal(prescription(h).fasciaParole, 0);
});
test('A lexical increase never extends the suggested retrieval minimum or blocks checking', () => {
  for (const mode of ['media','mix','difficile']) {
    for (const scores of [[],[3],[6],[10],[12],[14],[12,6],[5,10]]) {
      const h = history(); h.state.difficolta = mode; h.state.punteggiSessione = scores;
      const base = h.context.calcolaMinimoRecuperoAdattivo().secondi;
      for (const tier of [1,2]) {
        h.state.fasciaParole = tier;
        assert.equal(h.context.calcolaMinimoRecuperoAdattivo().secondi, base);
      }
      h.state.modalita = 'sessione'; h.state.inizioRecuperoTimestamp = h.context.Date.now();
      h.state.secondiMinimiRecupero = base; h.state.parole = ['cane','gatto']; h.state.scritte = [];
      h.context.aggiornaBloccoRecupero();
      assert.equal(h.nodes.get('bottone-controlla').disabled, false);
    }
  }
});
test('Next list uses the promoted word band, without changing the number of words', () => {
  const sums = [];
  for (const tier of [0,1,2]) {
    const h = history({tier});
    h.state.difficolta = 'media'; h.state.fasciaParole = tier;
    let sum = 0;
    for (let i = 0; i < 10; i++) {
      const words = h.context.pescaParole();
      assert.equal(words.length, 15); assert.equal(new Set(words).size, 15);
      for (const word of words) sum += h.catalog[h.context.normalizza(word)].fascia;
    }
    sums.push(sum);
  }
  assert(sums[1] > sums[0]); assert(sums[2] > sums[1]);
});

let failures = 0;
for (const {name, work} of tests) {
  try {work(); console.log('PASS:', name);}
  catch (error) {failures++; console.error('FAIL:', name, error.message);}
}
console.log(`${tests.length - failures}/${tests.length} lexical progression tests passed`);
if (failures) process.exitCode = 1;
