# Progressione lessicale e ponte per domani — aggiornamento 13 novembre 2026

## Nuovo percorso Media: quota graduale

Il percorso approvato sostituisce in Media la precedente quota di 5–8 parole
intermedie. La prima nuova lista contiene tre gruppi esatti: 5 Difficile alta,
5 Difficile intermedia e 5 Media alta. Mix non è una raccolta separata:
il gruppo centrale concordato con l'utente corrisponde a Difficile intermedia.
Le aree semantiche e l'ordine sono mescolati. La modalità visualizzata resta
Media; la composizione compare esplicitamente nel report.

| Passo | Difficile alta | Difficile intermedia | Media alta |
|---|---:|---:|---:|
| Iniziale | 5 | 5 | 5 |
| 1 | 6 | 5 | 4 |
| 2 | 7 | 4 | 4 |
| 3 | 8 | 4 | 3 |
| 4 | 9 | 3 | 3 |
| 5 | 10 | 3 | 2 |

Ogni passo sostituisce una sola parola di una fascia inferiore con una
Difficile alta, senza superare le 15 parole. Le fasce sono classificazioni
editoriali, non misure validate della difficoltà per il singolo giocatore.

- Dopo almeno tre giornate comparabili, almeno tre agevoli nelle ultime
  cinque e l'ultima agevole, la quota sale di una sola parola.
- Restano i criteri prudenziali di giornata agevole e comparabilità riportati
  sotto. Si confrontano anche quota e versione del lessico; dopo ogni cambio
  servono nuove giornate. I risultati precedenti non saltano la quota di 5.
- Massimo 10 parole Difficile alta su 15.
  Due giornate faticose comparabili possono ridurre la quota di una parola,
  senza scendere sotto 5. Un richiamo di ieri basso non aumenta il suo carico.
- In Media restano invariati modalità e tempo iniziale precedente.
  La vecchia fascia di base resta nei dati, ma le nuove liste usano le tre
  fasce esatte della tabella, non la vecchia selezione probabilistica.
  Per un nuovo profilo resta il valore iniziale preesistente di 3 minuti.
- Non cambiano le formule di studio dei tentativi successivi né il minimo
  suggerito di recupero. Nessun blocco o durata massima viene introdotto.
- Mix e Difficile conservano le regole precedenti. Una partita già avviata
  riprende la stessa lista e i tempi salvati, senza conversioni.

Le nuove liste Media registrano versioneLessico 5. quotaImpegnative indica
ora l'obiettivo Difficile alta, paroleImpegnativeLista il suo numero effettivo,
composizioneLista i conteggi di tutti e tre i gruppi e delle eventuali altre
fasce. Questi dati persistono in liste, tentativi, pausa/ripresa e backup.
I vecchi risultati e le partite già iniziate non vengono convertiti.

La raccolta Difficile alta ha 282 parole: al passo massimo non copre 30
liste da 10 senza ripetizioni. Se una fascia nuova si esaurisce, si completa
prima con Difficile intermedia, poi Media alta, infine le altre parole Media
disponibili. Non si aggiungono parole Difficile alta oltre l'obiettivo per
compensare altri gruppi esauriti. Le parole di ieri restano escluse; il
ripiego sulle Media meno recenti resta solo per esaurimento della raccolta.
Il report mostra i conteggi effettivi, senza attribuire una fascia falsa.
Una composizione incompleta o diversa dall'obiettivo non giustifica aumenti.

Questa è una modifica del gioco richiesta dall'utente, non una dimostrazione
di maggiore efficacia riabilitativa. Una durata breve da sola non basta per
salire: restano necessari risultati favorevoli comparabili e senza aiuti.

## Ponte per domani

Il ripasso facoltativo esistente seleziona le due parole più spesso mancate
della prima lista di oggi, destinata a domani. Usa solo errori effettivamente
registrati nella stessa lista. Se è documentata una sola parola fragile,
ne propone una; senza dati affidabili non inventa fragilità.

Propone una piccola scena creata dal giocatore e, dopo l'intervallo breve già
previsto, una sola riprova senza parole visibili. Poi mostra cosa è stato
ritrovato e cosa è da rivedere e termina. Tornare al gioco è sempre possibile.
Una proposta non ancora aperta si aggiorna dopo altri tentativi; dopo la
prima apertura rimane stabile. Le vecchie bozze già iniziate restano compatibili.

Il richiamo libero di domani precede gli aiuti. Il recupero guidato resta
disponibile e nessuna parola di ieri viene forzata nella nuova lista.
Il confronto spontaneo delle parole ripassate usa solo ripassi effettivamente
svolti. Una risposta mostrata non conta come ricordata spontaneamente.

Sono euristiche di gioco, non criteri clinici o una terapia validata. Le
parole del ponte sono selezionate proprio perché fragili: confrontarle con
tutte le altre non dimostra da solo l'efficacia dell'esercizio.

## Verifiche aggiuntive

```
node tests/word-quota-regression.cjs
node tests/stronger-words-regression.cjs
node tests/three-band-regression.cjs
node tests/bridge-regression.cjs
```

Test browser facoltativo: `node tests/browser-smoke.cjs` con Playwright già
installato, profilo isolato, dati sintetici e viewport mobile. Le variabili
`PLAYWRIGHT_MODULE`, `BROWSER_CHANNEL` o `BROWSER_EXECUTABLE` consentono di
usare runtime e browser esistenti senza installazioni.

## Regole precedenti: riferimento per Mix e Difficile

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
