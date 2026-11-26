// Optional real-browser smoke test. Uses an already installed Playwright module.
// No installation, external services or real player data.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({headless:true,
    channel:process.env.BROWSER_CHANNEL || undefined,
    executablePath:process.env.BROWSER_EXECUTABLE || undefined});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(pathToFileURL(path.join(__dirname,'..','index.html')).href);
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(()=>document.body.dataset.schermata==='inizio');
    const list=await page.evaluate(()=>{
      iniziaSessione(true);
      return {words:stato.parole.slice(),hard:stato.paroleImpegnativeLista,quota:stato.quotaImpegnative};
    });
    assert.equal(list.words.length,15);assert.equal(list.hard,5);assert.equal(list.quota,5);
    const tiers=await page.evaluate(()=>stato.parole.map(w=>SCHEDE_PAROLE[normalizza(w)])
      .filter(p=>p.livello==='difficile').map(p=>p.fascia));
    assert.equal(tiers.filter(tier=>tier===2).length,5);
    assert.equal(tiers.filter(tier=>tier===1).length,5);
    await page.evaluate(()=>{
      clearInterval(stato.idTimer);
      const data=chiaveData(new Date());
      stato.serie={data,parole:stato.parole.slice(),listaId:stato.listaId};
      stato.giorni=[{data,richiamo:null,tentativi:[
        {numero:1,punti:12,mancate:[0,1,2],listaId:stato.listaId},
        {numero:2,punti:13,mancate:[0,1],listaId:stato.listaId},
        {numero:3,punti:15,mancate:[],listaId:stato.listaId}
      ]}];
      stato.partitaInCorso=false;
      preparaRipassoBreve();mostraSchermata('inizio');aggiornaPannelliNuovi();
    });
    await page.locator('#apri-ripasso-breve').click();
    await page.locator('#controlla-ripasso-breve').click();
    const chosen=await page.evaluate(()=>{
      // Advance only this synthetic review's due timestamp, not app game timers.
      const draft=leggiLocaleOggetto(CHIAVE_RIPASSO);draft.prontoAl=Date.now()-1000;
      scriviLocaleOggetto(CHIAVE_RIPASSO,draft);aggiornaPannelliNuovi();return draft.parole;
    });
    assert.equal(chosen.length,2);
    await page.locator('#apri-ripasso-breve').click();
    assert(!(await page.locator('#consegna-ripasso-breve').innerText()).includes(chosen[0]));
    await page.locator('#risposta-ripasso-breve').fill(chosen[0]);
    await page.locator('#controlla-ripasso-breve').click();
    const result=await page.evaluate(()=>({
      scores:trovaGiorno(chiaveData(new Date())).ripassiBrevi.prove.map(p=>p.punti),
      overflow:document.documentElement.scrollWidth>window.innerWidth,
      total:trovaGiorno(chiaveData(new Date())).tentativi.length
    }));
    assert.deepEqual(result.scores,[1]);assert.equal(result.total,3);assert.equal(result.overflow,false);
    await page.locator('#chiudi-ripasso-breve').click();
    assert.equal(await page.locator('#pannello-ripasso-breve').isVisible(),false);
    await page.reload();await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('#pannello-ripasso-breve').isVisible(),false);
    await page.evaluate(async () => {
      const oggi = chiaveData(new Date());
      const ieri = chiaveSpostata(oggi, -1);
      const inizio = new Date(ieri + 'T23:55:00').getTime();
      const fine = new Date(oggi + 'T00:05:00').getTime();
      stato.giorni = [{data:ieri, richiamo:null, completatoAl:2, tentativi:[8,15].map((punti,i) => ({
        numero:i+1, punti, livello:'media', secondi:150,
        sessioneId:ieri+'-'+inizio+'-12345', durataTotaleSessione:(fine-inizio)/1000,
        durataTotaleTentativo:120, tempoStudio:60, tempoRecuperoEffettivo:60
      }))}, {data:oggi, tentativi:[], richiamo:{da:ieri, punti:0}, completatoAl:null}];
      await salvaGiorni();
    });
    await page.reload();await page.waitForLoadState('networkidle');
    const shared = await page.evaluate(async () => {
      let messaggio;
      // Intercept only the operating-system share sheet; no real message is sent.
      Object.defineProperty(navigator, 'share', {configurable:true, value:async ({text}) => {messaggio=text;}});
      await condividiRiepilogo();
      return messaggio;
    });
    assert.match(shared, /Completato: 15 parole su 15 al tentativo 2/);
    assert.match(shared, /Partita iniziata/);
    assert.match(shared, /Memoria di ieri/);
    assert.match(shared, /2\. 15 parole/);
    assert.deepEqual(errors,[]);
    console.log('PASS: mobile 390px, quota, bridge preparation/recall/result/reload, no JS errors or overflow');
    console.log('PASS: overnight report loaded from storage and passed complete to native sharing');
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
