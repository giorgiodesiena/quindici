const assert = require('node:assert/strict');
const {harness,probe} = require('./memory-regression.cjs');
const stages = [[5,5,5],[6,5,4],[7,4,4],[8,4,3],[9,3,3],[10,3,2]];
const tests=[];
function test(name,run){tests.push({name,run});}
function counts(h,words){
  const c={difficiliAlte:0,difficiliIntermedie:0,medieAlte:0,altre:0};
  for(const w of words){const p=h.catalog[h.context.normalizza(w)];
    if(p.livello==='difficile'&&p.fascia===2)c.difficiliAlte++;
    else if(p.livello==='difficile'&&p.fascia===1)c.difficiliIntermedie++;
    else if(p.livello==='media'&&p.fascia===2)c.medieAlte++;
    else c.altre++;
  }return c;
}
function history(q=5,days=3){
  const h=harness('2026-11-13');const stage=stages[q-5];
  for(let i=0;i<days;i++)h.state.giorni.push({data:'2026-11-'+String(13-days+i).padStart(2,'0'),
    tentativi:[8,11,12,13,15].map((s,j)=>({...probe(j+1,s,'media',1,150),
      versioneLessico:5,quotaImpegnative:q,paroleImpegnativeLista:q,
      composizioneLista:{difficiliAlte:stage[0],difficiliIntermedie:stage[1],medieAlte:stage[2],altre:0}}))});
  return h;
}
test('Every step has its exact three-band composition with 15 unique words',()=>{
  for(const [a,b,c] of stages){const h=harness();h.state.difficolta='media';h.state.quotaImpegnative=a;
    const words=h.context.pescaParole();assert.equal(new Set(words).size,15);
    assert.deepEqual(counts(h,words),{difficiliAlte:a,difficiliIntermedie:b,medieAlte:c,altre:0});
    assert.equal(h.state.versioneLessicoLista,5);
    assert.equal(JSON.stringify(h.state.composizioneLista),JSON.stringify(counts(h,words)));
    assert.equal(JSON.stringify(h.state.storicoListe.at(-1).composizioneLista),JSON.stringify(counts(h,words)));
  }
});
test('Three successful comparable days advance one replacement up to 10-3-2',()=>{
  for(const q of [5,6,7,8,9,10]){const h=history(q);const p=h.context.calcolaPrescrizioneGiornaliera();
    assert.equal(p.quotaImpegnative,Math.min(10,q+1));assert.equal(p.secondi,150);}
  assert.equal(history(5,2).context.calcolaPrescrizioneGiornaliera().quotaImpegnative,5);
});
test('Previous lexical versions start at 5-5-5 without altering old results',()=>{
  const h=history(8);for(const d of h.state.giorni)for(const t of d.tentativi)t.versioneLessico=4;
  const before=JSON.stringify(h.state.giorni);assert.equal(h.context.calcolaPrescrizioneGiornaliera().quotaImpegnative,5);
  assert.equal(JSON.stringify(h.state.giorni),before);
});
test('Incomplete or missing composition never qualifies for an increase',()=>{
  for(const c of [null,{difficiliAlte:5,difficiliIntermedie:4,medieAlte:6,altre:0}]){
    const h=history();for(const t of h.state.giorni[2].tentativi)t.composizioneLista=c;
    assert.equal(h.context.calcolaPrescrizioneGiornaliera().quotaImpegnative,5);
  }
});
test('Exhaustion preserves novelty and reports real bands instead of inventing high-tier words',()=>{
  const h=harness('2026-10-01');h.state.difficolta='media';h.state.quotaImpegnative=10;
  const seen=new Set();let lowerQuota=false;
  for(let day=1;day<=35;day++){h.setDate(h.context.chiaveSpostata('2026-10-01',day-1));
    const words=h.context.pescaParole();assert.equal(words.length,15);assert.equal(new Set(words).size,15);
    assert.equal(h.state.paroleNuoveLista,15);
    if(day<=30)for(const w of words){assert(!seen.has(w));seen.add(w);}
    const c=counts(h,words);assert.equal(JSON.stringify(h.state.composizioneLista),JSON.stringify(c));
    if(c.difficiliAlte<10)lowerQuota=true;
  }assert(lowerQuota);
});
test('Report gives actual three-band counts and preserves the old version-four description',()=>{
  const h=history();h.setDate('2026-11-12');const text=h.context.testoRiepilogo();
  assert.match(text,/Difficile alta: 5/);assert.match(text,/Difficile intermedia: 5/);assert.match(text,/Media alta: 5/);
  for(const t of h.state.giorni[2].tentativi)t.versioneLessico=4;
  assert.match(h.context.testoRiepilogo(),/Parole più impegnative: 5 su 15/);
});
test('Pause and backup preserve the composition; legacy resume clears new metadata',async()=>{
  const h=harness('2026-11-13');h.context.window.scrollTo=()=>{};h.context.iniziaSessione(true);
  const words=h.state.parole.join('|');const c=JSON.stringify(counts(h,h.state.parole));
  h.context.riprendiPartita();assert.equal(h.state.parole.join('|'),words);assert.equal(JSON.stringify(h.state.composizioneLista),c);
  h.run('disegnaProgressi=function(){}');h.context.registraTentativo(8,[0,1,2,3,4,5,6]);await h.run('codaSalvataggioGiorni');
  const backup=await h.context.creaCopiaBackup();const parsed=h.context.leggiFileBackup(JSON.stringify(backup));
  assert.equal(JSON.stringify(parsed.dati['quindici:giorni'][0].tentativi[0].composizioneLista),c);
  const old=JSON.parse(h.storage.get('quindici:partita-in-pausa-v1'));delete old.stato.composizioneLista;old.stato.versioneLessicoLista=4;
  h.context.scriviLocaleOggetto('quindici:partita-in-pausa-v1',old);h.context.riprendiPartita();
  assert.equal(h.state.parole.join('|'),words);assert.equal(h.state.composizioneLista,null);
});
(async()=>{let failed=0;for(const {name,run} of tests)try{await run();console.log('PASS:',name);}catch(e){failed++;console.error('FAIL:',name,e.message);}
console.log(`${tests.length-failed}/${tests.length} three-band tests passed`);if(failed)process.exitCode=1;})();
