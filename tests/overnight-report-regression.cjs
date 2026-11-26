const assert = require('node:assert/strict');
const {harness, probe} = require('./memory-regression.cjs');

function storedSession(start, end, idSuffix, scores) {
  const stamp = new Date(start).getTime();
  const sessioneId = start.slice(0, 10) + '-' + stamp + '-12345';
  return scores.map((score, i) => ({...probe(i + 1, score), sessioneId,
    listaId: idSuffix, durataTotaleSessione: (new Date(end).getTime() - stamp) / 1000,
    durataTotaleTentativo: 120}));
}

async function main() {
  // Real recorder: the session stays under its start date, but must be shared today.
  const h = harness('2026-11-23');
  h.run('disegnaProgressi = function () {}');
  Object.assign(h.state, {dataSessione:'2026-11-23', sessioneId:'notte', listaId:'notte',
    inizioSessioneTimestamp:h.run('Date.now()'), inizioTentativoTimestamp:h.run('Date.now()'),
    tentativo:1, secondiTentativo:150, secondiUsatiTentativo:90, secondiUsatiRecupero:120,
    inizioTentativiSessione:0, parole:['borraccia','sughero','citofono']});
  h.state.storicoListe = [{data:'2026-11-23', listaId:'notte', parole:h.state.parole.slice()}];
  h.context.registraTentativo(7, [1]);
  h.setDate('2026-11-24');
  h.state.tentativo = 2;
  h.context.registraTentativo(15, []);
  await h.run('codaSalvataggioGiorni');
  h.state.giorni.push({data:'2026-11-24', tentativi:[], completatoAl:null,
    richiamo:{da:'2026-11-23', punti:0}});
  const before = JSON.stringify(h.state.giorni);
  const report = h.context.testoRiepilogo();
  assert.match(report, /Martedì 24 novembre/);
  assert.match(report, /Completato: 15 parole su 15 al tentativo 2/);
  assert.match(report, /1\. 7 parole/);
  assert.match(report, /2\. 15 parole/);
  assert.match(report, /iniziata Lunedì 23 novembre/);
  assert.match(report, /Memoria di ieri \(Lunedì 23 novembre\): 0 parole su 15/);
  assert.match(report, /borraccia · sughero · citofono/);
  assert.equal(JSON.stringify(h.state.giorni), before, 'Sharing must not move or change history');
  assert.equal(h.state.giorni[0].tentativi.length, 2);
  assert.equal(h.state.giorni[1].tentativi.length, 0);

  const reopened = harness('2026-11-24');
  reopened.state.giorni = JSON.parse(before);
  reopened.state.storicoListe = JSON.parse(JSON.stringify(h.state.storicoListe));
  assert.equal(reopened.context.testoRiepilogo(), report, 'Report survives app restart');
  reopened.setDate('2026-11-25');
  assert.doesNotMatch(reopened.context.testoRiepilogo(), /Completato|borraccia/);
  console.log('PASS: overnight recording, recall, words, restart and unchanged history');

  // Old stored games have no explicit recording date: ID contains the start timestamp.
  for (const [start, end, label] of [
    ['2026-11-23T23:55:00','2026-11-24T00:05:00','Martedì 24 novembre'],
    ['2026-11-29T23:55:00','2026-11-30T00:05:00','Lunedì 30 novembre'],
    ['2026-11-30T23:55:00','2026-12-01T00:05:00','Martedì 1 dicembre'],
    ['2026-12-31T23:55:00','2027-01-01T00:05:00','Venerdì 1 gennaio']
  ]) {
    const old = harness(end.slice(0, 10));
    old.state.giorni = [{data:start.slice(0, 10), richiamo:null, completatoAl:1,
      tentativi:[...storedSession(start.slice(0, 10)+'T10:00:00', start.slice(0, 10)+'T10:05:00', 'earlier', [15]),
        ...storedSession(start, end, 'overnight', [8,15])]}];
    const text = old.context.testoRiepilogo();
    assert(text.includes(label));
    assert.match(text, /al tentativo 2/);
    assert.match(text, /Modalità: Media · 2 tentativi/);
    assert.doesNotMatch(text, /3 tentativi|2 partite/);
    assert.match(text, /10 minuti/);
    assert.doesNotMatch(text, /Settimana|Ricordo dopo 24 ore: da fare oggi/);
  }
  console.log('PASS: legacy sessions, midnight, Monday, month and year boundaries');

  const mixed = harness('2026-11-24');
  mixed.state.giorni = [
    {data:'2026-11-23', richiamo:null, completatoAl:2,
      tentativi:storedSession('2026-11-23T23:55:00','2026-11-24T00:05:00','overnight',[8,15])},
    {data:'2026-11-24', richiamo:null, completatoAl:2,
      tentativi:storedSession('2026-11-24T10:00:00','2026-11-24T10:10:00','today',[9,15])}
  ];
  const text = mixed.context.testoRiepilogo();
  assert.match(text, /2 partite · 4 tentativi/);
  assert.equal((text.match(/1\. 8 parole/g) || []).length, 1);
  assert.equal((text.match(/1\. 9 parole/g) || []).length, 1);
  mixed.state.giorni.shift();
  assert.doesNotMatch(mixed.context.testoRiepilogo(), /iniziata|2 partite/);
  console.log('PASS: overnight plus same-day session, no duplicated trials');

  const unknown = harness('2026-11-24');
  unknown.state.giorni = [{data:'2026-11-23', richiamo:null, tentativi:[probe(1,15)]}];
  assert.doesNotMatch(unknown.context.testoRiepilogo(), /Completato/,
    'Do not guess that any old session was finished today');
  console.log('PASS: missing legacy timestamps are not invented');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
