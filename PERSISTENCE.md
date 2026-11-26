# Salvataggio dei richiami e copie di sicurezza

Le risposte del richiamo libero, le correzioni in revisione, la parola in scrittura
nel recupero guidato e il testo del piccolo ripasso si salvano sul dispositivo.
Le bozze del richiamo libero si riprendono solo per lo stesso giorno e la stessa
lista ancora da richiamare: non diventano un nuovo punteggio dopo il completamento.
Gli errori di scrittura nel deposito vengono segnalati; nessun browser può garantire
il recupero dopo una chiusura se lo spazio di salvataggio è negato o esaurito.

## Ponte per domani

Il ponte facoltativo usa le due parole saltate più spesso nei tentativi della
prima lista di oggi, quella che verrà richiamata domani. Conta gli indici delle
parole effettivamente mancate, solo quando il tentativo appartiene alla stessa
lista; non deduce le parole difficili dal punteggio totale. A parità di errori
mantiene l'ordine della lista. Se c'è una sola parola mancata propone quella;
se non ci sono errori per parola identificabili non propone un ponte.

La proposta può aggiornarsi dopo altri tentativi finché non è stata aperta.
Dalla prima apertura conserva le parole della scena. Dopo la breve pausa già
prevista dal gioco offre un solo richiamo, senza cambiare i tempi della partita.
Si può tornare al gioco in qualsiasi momento; il testo non ancora inviato resta
nella bozza. Le risposte mostrate alla fine non aumentano il punteggio.

Le bozze precedenti del ripasso a tre parole restano leggibili e riprendibili
con il loro percorso originale. I nuovi ponti usano la stessa chiave di deposito,
con il tipo `ponte-domani`: non aggiungono chiavi al backup e conservano i campi
dei risultati già usati. Il confronto di domani usa soltanto il richiamo spontaneo
e ponti/ripassi effettivamente completati; vedere la scena non vale come richiamo.
Questo confronto descrive ciò che è accaduto, non prova l'efficacia del ponte.

In fondo alla pagina, aprire **Copia di sicurezza dei progressi**:

1. **Salva una copia** scarica un file JSON. Verificarne la presenza in Download/File
   e conservarne una copia fuori dal telefono.
2. **Ripristina una copia salvata** legge e verifica un file creato dal gioco.
3. Il ripristino richiede una conferma: **sostituisce**, non unisce, i dati del
   dispositivo. Prima di confermare, esportare i progressi attuali.

Il file contiene risultati, parole, risposte e bozze. Non è cifrato e non viene
inviato automaticamente a un server. L'esportazione non è un backup automatico
periodico: occorre conservare il file scaricato.

Il ripristino sul sito pubblico usa soltanto le undici chiavi di deposito del
gioco. Un registro temporaneo permette di recuperare i valori precedenti se una
scrittura fallisce o se la pagina si chiude a metà operazione. Il registro resta
sul dispositivo fino al completamento del recupero; non viene esportato. Per
sicurezza, una memoria insufficiente può impedire il ripristino senza sostituire
i dati attuali. L'eventuale vecchia anteprima con `window.storage` non supporta
l'importazione: usare il sito pubblico.

## Verifiche

Dalla cartella del gioco, con Node.js:

```text
node tests/memory-regression.cjs
node tests/persistence-regression.cjs
node tests/bridge-regression.cjs
```

I test usano dati sintetici, non lo storico del giocatore. Coprono le bozze,
il file completo, dati non validi, annullamento, mancanza di spazio, ripristino
interrotto e richieste concorrenti. La suite precedente controlla anche la
selezione delle parole, l'adattamento e i riepiloghi giornalieri.
La suite del ponte controlla selezione dagli errori reali, bozza riapribile,
intervallo, singolo tentativo, separazione fra risposta e correzione mostrata,
compatibilità con le bozze precedenti e backup dei ponti con una sola parola.

Controllo manuale eseguito: apertura della sezione e download JSON nel browser
desktop, più layout a 390 pixel di larghezza. Il comportamento del selettore
File/Download va verificato sul telefono reale; non è stato simulato iOS o Android.

## Partite oltre mezzanotte (26 novembre 2026)

Lo storico conserva ogni partita sotto la data di inizio. Ogni nuovo tentativo
salva anche la data locale di registrazione. Il report giornaliero include tutte
le prove delle partite iniziate prima ma con l'ultimo tentativo registrato oggi,
insieme alle partite e al richiamo svolti oggi. Una nota indica la data di inizio;
non vengono spostati i dati né riassegnati i richiami nello storico.

Per le partite precedenti si ricava la data dell'ultimo tentativo dal timestamp
iniziale già presente nell'identificatore e dalla durata cumulativa salvata.
Questa ricostruzione ha la precisione dei secondi registrati; se mancano questi
campi non si inventa una data. Il report non recupera indiscriminatamente tutte
le partite del giorno precedente e non torna a essere settimanale.

Regressione: `node tests/overnight-report-regression.cjs`. Copre registrazione,
riapertura, partite precedenti, più partite, cambio settimana/mese/anno e storico
immutato. `tests/browser-smoke.cjs` verifica anche caricamento e condivisione
del report completo in Chrome a 390 pixel, con dati sintetici e senza inviare
messaggi reali.
