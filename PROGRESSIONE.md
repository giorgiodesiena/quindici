# Progressione lessicale — 18 ottobre 2026

## Scopo

Consentire un piccolo aumento nella complessità delle parole anche quando il
ricordo a distanza è ancora debole. Nessuna modifica ai risultati salvati,
alle liste passate, al recupero guidato o al resoconto giornaliero.

## Regole del nuovo percorso

- Una giornata è agevole se la prima partita raggiunge 15/15 entro sei
  tentativi, parte da almeno 5/15, non usa aiuti e dura al massimo 25 minuti
  effettivi (studio + recupero), con durata positiva e disponibile.
- Servono almeno quattro giornate comparabili, almeno tre agevoli nelle
  ultime cinque valutate, e anche l'ultima partita deve essere agevole.
- Stessa modalità, fascia, versione del lessico e tempo iniziale assegnato;
  esposizione effettiva iniziale entro la tolleranza già usata dal gioco.
- Si considerano gli ultimi 21 giorni, con ultima partita non oltre sette
  giorni fa. Una giornata con almeno dieci tentativi o almeno 35 minuti
  effettivi nella finestra esaminata impedisce questo aumento.
- Ogni variazione di configurazione interrompe la raccolta retrospettiva:
  non si riutilizzano i vecchi successi dopo un ritorno a una fascia precedente.
- Sale una sola fascia interna (0 → 1 → 2), senza cambiare modalità o tempo
  iniziale. Per un altro aumento occorrono nuovi risultati nella nuova fascia.
- Questo percorso non forza Mix. Il percorso preesistente per il cambio di
  modalità, basato anche sul ricordo a distanza, resta distinto e invariato.
- Le impostazioni della giornata già assegnate o di una partita già avviata
  non cambiano a metà giornata.

La fascia delle parole non aggiunge più secondi al minimo suggerito di
recupero. Restano le altre regole adattive esistenti e la possibilità di
controllare subito: non vengono introdotti blocchi o durata massima.
Il tempo di studio dei tentativi successivi continua a usare la logica esistente.

## Limiti

Sono euristiche del gioco, non soglie clinicamente validate. Le fasce sono
editoriali, non misure individuali di difficoltà. La selezione conserva
varietà e protezione dalle ripetizioni recenti; se una fascia è esaurita,
può usare parole di altre fasce disponibili. Il tempo più breve da solo
non è una ragione sufficiente per aumentare la difficoltà.

## Verifiche riproducibili

Richiedono soltanto Node.js e i suoi moduli standard, nessuna dipendenza nuova:

```
node tests/lexical-progression.cjs
node tests/memory-regression.cjs
node tests/persistence-regression.cjs
```

Le prove usano cronologia e archivi sintetici, non i dati del giocatore.
Coprono progressione con richiami bassi/assenti, un solo passo, stanchezza,
aiuti, durata mancante, stabilità giornaliera, nuovo periodo di osservazione,
minimo suggerito, selezione effettiva delle parole, richiamo e backup.
