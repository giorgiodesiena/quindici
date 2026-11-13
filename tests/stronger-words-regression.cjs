// Synthetic histories exercise the shipped app, never personal player data.
const assert = require('node:assert/strict');
const {harness, probe} = require('./memory-regression.cjs');
const tests = [];
function test(name, run) { tests.push({name, run}); }
function history(quota = 5, days = 3, version = 5) {
  const h = harness('2026-11-13');
  for (let i = 0; i < days; i++) {
    h.state.giorni.push({data:'2026-11-' + String(13-days+i).padStart(2,'0'),
      tentativi:[8,11,12,13,15].map((score,j) => ({...probe(j+1,score,'media',1,150),
        versioneLessico:version,quotaImpegnative:quota,paroleImpegnativeLista:quota,
        composizioneLista:{difficiliAlte:quota,difficiliIntermedie:({5:5,6:5,7:4,8:4,9:3,10:3})[quota],
          medieAlte:({5:5,6:4,7:4,8:3,9:3,10:2})[quota],altre:0}}))});
  }
  return h;
}
test('Migration introduces five high-tier words without changing times or reusing old successes', () => {
  const h = history(3,5,3);
  const before = JSON.stringify(h.state.giorni);
  const p = h.context.calcolaPrescrizioneGiornaliera();
  assert.equal(p.quotaImpegnative,5); assert.equal(p.secondi,150);
  assert.equal(p.fasciaParole,1); assert.equal(p.livello,'media');
  assert.equal(JSON.stringify(h.state.giorni),before);
});
test('Three favourable days increase one word, capped at ten, never after only two days', () => {
  for (const [quota,days,want] of [[5,2,5],[5,3,6],[6,3,7],[7,3,8],[8,3,9],[9,3,10],[10,5,10]]) {
    const h=history(quota,days); const p=h.context.calcolaPrescrizioneGiornaliera();
    assert.equal(p.quotaImpegnative,want); assert.equal(p.secondi,150);
  }
});
test('Quota changes and old lexical versions cannot recycle favourable days', () => {
  for (const field of ['quotaImpegnative','versioneLessico']) {
    const h=history(6,3);
    for (const t of h.state.giorni[1].tentativi) t[field] = field==='versioneLessico'?3:5;
    assert.equal(h.context.calcolaPrescrizioneGiornaliera().quotaImpegnative,6);
  }
});
test('Old saved daily prescriptions migrate once; new saved prescriptions preserve earned quota', () => {
  const h=history();
  h.state.prescrizioneGiornaliera={data:'2026-11-13',livello:'media',secondi:150,fasciaParole:1,quotaImpegnative:6};
  assert.equal(h.context.calcolaPrescrizioneGiornaliera().quotaImpegnative,5);
  h.state.prescrizioneGiornaliera.quotaImpegnative=7;
  assert.equal(h.context.calcolaPrescrizioneGiornaliera().quotaImpegnative,7);
  h.state.prescrizioneGiornaliera=null;h.setDate('2026-11-12');
  for(const t of h.state.giorni[2].tentativi){t.versioneLessico=3;t.quotaImpegnative=6;}
  assert.equal(h.context.calcolaPrescrizioneGiornaliera().quotaImpegnative,5);
});
test('Fatigue, help, incomplete results and missing timing prevent escalation', () => {
  for (const change of [ts=>ts[4].durataAttivaSessione=2200,ts=>ts[4].punti=14,
    ts=>ts[0].punti=4,ts=>ts[0].aiutoPrecedente=true,
    ts=>ts.forEach(t=>t.durataAttivaSessione=null)]) {
    const h=history();change(h.state.giorni[2].tentativi);
    assert.equal(h.context.calcolaPrescrizioneGiornaliera().quotaImpegnative,5);
  }
  const h=history(7);for(const d of h.state.giorni.slice(-2))d.tentativi[4].durataAttivaSessione=2200;
  assert.equal(h.context.calcolaPrescrizioneGiornaliera().quotaImpegnative,6);
});
test('Every new list has the exact quota from intermediate tiers, never entry-tier substitutes', () => {
  for(const quota of [5,6,7,8]) {
    const h=history();h.state.difficolta='media';h.state.quotaImpegnative=quota;
    for(let day=1;day<=30;day++) {
      h.setDate('2026-10-'+String(day).padStart(2,'0'));
      const words=h.context.pescaParole();
      const hard=words.map(w=>h.catalog[h.context.normalizza(w)]).filter(p=>p.livello==='difficile'&&p.fascia===2);
      assert.equal(words.length,15);assert.equal(new Set(words).size,15);
      assert.equal(hard.length,quota);assert(hard.every(p=>p.fascia>=1));
      assert.equal(h.state.paroleNuoveLista,15);assert.equal(h.state.versioneLessicoLista,5);
    }
  }
});
test('Exhausted intermediate pool never silently fills the hard quota with entry words', () => {
  const h=history();h.state.difficolta='media';h.state.quotaImpegnative=5;
  h.state.storicoListe=[{data:'2026-11-12',parole:Object.values(h.catalog)
    .filter(p=>p.livello==='difficile'&&p.fascia>=1).map(p=>p.parola)}];
  const words=h.context.pescaParole();assert.equal(words.length,15);
  assert.equal(h.state.paroleImpegnativeLista,0);assert.equal(h.state.paroleNuoveLista,15);
});
test('Today report exposes the actual harder quota without retroactively relabelling old games', () => {
  const h=history();h.setDate('2026-11-12');
  const text=h.context.testoRiepilogo();
  assert.match(text,/Difficile alta: 5/);
  for(const t of h.state.giorni[2].tentativi)t.versioneLessico=3;
  assert(!h.context.testoRiepilogo().includes('fascia intermedia'));
});
let failed=0;
for(const {name,run} of tests)try{run();console.log('PASS:',name);}catch(e){failed++;console.error('FAIL:',name,e.message);}
console.log(`${tests.length-failed}/${tests.length} stronger-word tests passed`);
if(failed)process.exitCode=1;
