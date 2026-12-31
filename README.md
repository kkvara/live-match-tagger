# Live Match Tagger

**[Apri Live Match Tagger sul telefono o sul PC](https://kkvara.github.io/live-match-tagger/)**

Una postazione di telecronaca per segnare gli eventi di una partita e copiarli nella descrizione della diretta YouTube. Il tempo mostrato è quello dello streaming. Tutti i dati restano nel browser del dispositivo.

## Perché nasce

Durante una telecronaca, chi segue il gioco e controlla la telecamera ha pochi secondi per annotare un gol. Live Match Tagger permette di registrarlo con quattro tocchi. Il cronometro segue la durata della diretta, intervallo compreso, così il capitolo rimanda al punto giusto del video. L’anticipo predefinito di 15 secondi permette allo spettatore di vedere come è nata l’azione.

## Obiettivi e funzioni realizzate

| Esigenza sul campo | Come la risolve l’app |
| --- | --- |
| Segnare subito un’azione anche quando la maglia è illeggibile | Scegli la squadra, l’azione e **Giocatore sconosciuto**. Puoi attribuire l’evento al giocatore corretto in seguito. |
| Ritrovare il tempo dopo una telefonata o la chiusura della pagina | La partita e l’istante di avvio vengono salvati sul dispositivo. Alla riapertura il cronometro ricostruisce il tempo trascorso. |
| Riutilizzare le rose senza cambiare lo storico | Ogni partita conserva la propria copia delle squadre e dei giocatori. |
| Preparare la descrizione YouTube a fine diretta | L’esportazione ordina i capitoli per minutaggio e permette di copiarli insieme o scaricare un TXT. |

## Quale link condividere

Dopo la pubblicazione, in **Settings → Pages → Visit site** trovi l’indirizzo dell’app da mandare su WhatsApp e aprire dal telefono. Il link alla pagina del repository serve a chi vuole leggere il codice. Il file **Apri-sul-PC.html** è l’edizione autonoma da aprire sul computer dopo aver estratto lo ZIP.

## Provala subito sul PC

1. Estrai tutto lo ZIP in una cartella.
2. Apri **Apri-sul-PC.html** in Chrome o Edge. Questa edizione contiene l’interfaccia, le icone e il codice in un unico file e funziona anche senza connessione. Mantieni lo stesso percorso e lo stesso profilo browser. Per spostare la partita usa il backup JSON.
3. In **Nuova partita** scegli **Usa le squadre di esempio** per provare Portici e Lifeissoccer. In alternativa, vai in **Squadre** e prepara le tue rose. Il database iniziale è vuoto.
4. Premi **Avvia** quando inizia lo streaming. Per registrare un’azione tocca la squadra, l’azione, il giocatore e **Conferma evento**. Con Portici, Gol e Rossi selezionati, una conferma a `24:38` produce `24:23 Gol Portici - Rossi`.
5. A fine partita premi **Stop** e **Esporta capitoli YouTube**. Copia il testo oppure scaricalo in formato TXT.

Per provare su PC la versione web installabile, usa **Avvia-Windows.cmd** con Node.js 22.12 o superiore disponibile. Puoi anche eseguire `npm start` dalla cartella estratta, senza scaricare dipendenze. Apri `http://127.0.0.1:4173/` e lascia aperta la finestra del server. La cartella `dist/` contiene le risorse già compilate. Per l’installazione sul telefono usa l’indirizzo HTTPS pubblicato seguendo il paragrafo su GitHub Pages.

## Campionati e distinta

In **Squadre → Nuovo campionato** crea un torneo. Selezionalo nel filtro per rinominarlo o creare una squadra al suo interno. Con la matita puoi spostare una squadra. **Duplica in un altro campionato** crea una rosa indipendente, anche con lo stesso nome. Le squadre degli archivi precedenti partono da **Senza campionato**.

In **Nuova partita** scegli il campionato e le due squadre. L’archivio si filtra per campionato e conserva il nome del torneo al momento della creazione.

In **Live → Distinta** tocca un giocatore per selezionare anche la squadra. L’app ricorda la visualizzazione. L’icona accanto al timer apre le due rose anche senza azione. Usa la matita per correggere nome, cognome o numero e aggiungere un segno distintivo. Per i vecchi nominativi in un campo unico si presume l’ordine cognome e nome. Correggi le eccezioni dalla matita.

**Salva in distinta** conserva numero, correzioni e note nella partita. Durante la gara i nuovi giocatori vengono aggiunti alla rosa senza numero. **Salva anche in Squadre** salva la distinta e copia il solo numero nella rosa permanente. Per aggiornare una squadra intera usa **Salva tutti i numeri in Squadre** sotto il suo nome e conferma. I numeri vuoti non cancellano quelli salvati. Lo zero è valido. Per scambiare due maglie libera prima un numero in distinta, completa lo scambio e salva tutti i numeri insieme. Se resta un duplicato, la rosa non cambia. Le note restano nella partita, anche nel backup e in Archivio.

L’anteprima, il testo copiato e il TXT iniziano con `Casa - Ospiti | Campionato`, una riga vuota e gli eventi con minutaggio. Senza campionato appare solo `Casa - Ospiti`. Le note identificative rimangono escluse. Se vuoi un capitolo a zero, registra un evento generale a 00:00.

## Durante una partita

- **Squadre** permette di creare, rinominare e colorare una squadra. Dopo l’aggiunta di un giocatore il cursore torna al numero per inserire subito il successivo. Il numero è facoltativo. Lascia il campo vuoto anche per più giocatori. In Live compariranno in fondo con un trattino. Lo zero è un numero valido e i numeri assegnati devono essere unici nella rosa. Nei backup JSON usa `"number": null` per chi non ha la maglia. I vecchi numeri provvisori restano invariati finché non li cancelli.
- **Nuova partita** crea una copia delle due rose. Le aggiunte e le modifiche a nome e maglia in **Squadre** si riflettono anche in **Live** nella partita attiva, finché non viene fermata con Stop. Le altre partite e gli eventi già registrati conservano i dati originali.
- **Avvia**, **Pausa**, **Riprendi**, **Stop** e **Reset** governano il cronometro. Puoi correggere il tempo con l’icona dei cursori accanto a *Registra evento*. Il reset conserva gli eventi. Anche dopo il reset, la stessa partita riceve al massimo un capitolo iniziale automatico.
- Se lo streaming prosegue durante l’intervallo, usa **Evento generale → Fine primo tempo** e lascia correre il cronometro. Quando riprende il gioco registra **Inizio secondo tempo**. Puoi anche inserire un capitolo libero con un minutaggio manuale.
- Ogni evento sportivo conserva il tempo reale della conferma e quello corretto con l’anticipo impostato. L’anteprima si aggiorna durante la selezione. La conferma blocca il timestamp, mantiene la squadra e libera azione e giocatore.
- Se non riconosci il giocatore, scegli **Giocatore sconosciuto** sotto la rosa e conferma. Questa scelta è disponibile anche con la rosa vuota. Se lo riconosci più tardi, apri l’evento e seleziona il suo nome.
- Tocca una riga degli eventi per correggere tempo, squadra, azione, giocatore o descrizione. Lo stesso pannello permette di eliminare l’evento. **Annulla** rimuove l’ultimo evento in ordine di registrazione.
- **Archivio** permette di cercare una partita, vedere le rose originali, modificare tutti gli eventi, esportarli o riaprire la sessione in Live. Il cambio di una sessione ancora aperta richiede conferma.
- In **Impostazioni** puoi cambiare l’anticipo, il tema, il mantenimento dello schermo acceso e il feedback aptico. La conferma visiva funziona anche sui dispositivi privi di vibrazione. Se il sistema rifiuta il blocco schermo, il cronometro continua a ricostruire il tempo trascorso.
- Le segnalazioni in esportazione identificano l’assenza di 00:00, meno di tre capitoli, duplicati e intervalli inferiori a dieci secondi. I dati restano modificabili fino alla copia.

## Backup e trasferimento

In **Impostazioni → Esporta JSON** salva una copia di squadre, rose, partite, capitoli e preferenze. Sul secondo dispositivo apri l’app, scegli **Importa JSON**, seleziona il file e controlla i conteggi prima di confermare la sostituzione. Il file viene validato prima di modificare il database. Per conservare i dati già presenti sul secondo dispositivo, esportali prima dell’importazione.

Il sito pubblicato, il server locale e il file HTML possono avere archivi distinti. Anche browser, profili, modalità privata e installazione sulla Home possono disporre di archivi diversi. Per trasferire una sessione usa il backup. Eliminare i dati del sito dal sistema può cancellare l’archivio. L’app pubblicata parte sempre con i dati locali di chi la apre.

## Installare le dipendenze e sviluppare

Usa Node.js 22.12 o superiore con npm. Dalla cartella che contiene `package.json` esegui i comandi seguenti.

```sh
npm install
npm run dev
```

Apri l’indirizzo locale stampato da Vite. L’ambiente di sviluppo aggiorna l’interfaccia quando salvi i sorgenti. La cache offline viene attivata nella build di distribuzione.

```sh
npm test
npm run build
npx playwright install chromium webkit
npm run test:e2e
npm run preview
```

Su Linux, se servono le librerie di sistema dei browser, usa `npx playwright install --with-deps chromium webkit`. Playwright avvia da sé il server di test sulla porta 4173. Esegui i test su una build aggiornata. Per verifiche contro una build specifica, chiudi prima eventuali server che utilizzano la stessa porta. La build standard esegue il controllo TypeScript e produce `dist/` con Vite, Tailwind, Dexie e Vite Plugin PWA. Dopo il primo `npm install`, conserva il `package-lock.json` generato nel repository per riprodurre le dipendenze risolte.

## Pubblicare gratuitamente con GitHub Pages

1. Crea un repository pubblico GitHub con ramo principale `main`. Carica i contenuti della cartella del progetto alla radice, compresa la cartella nascosta **.github/workflows**. Il file `package.json` deve trovarsi allo stesso livello di `src/`.
2. Apri **Settings → Pages → Build and deployment → Source** e seleziona **GitHub Actions**.
3. Apri **Actions → Pubblica Live Match Tagger → Run workflow**, scegli `main` e avvia. I push successivi sul ramo avviano automaticamente la stessa procedura.
4. Il workflow installa le dipendenze, esegue Vitest, compila, esegue Playwright e pubblica la cartella `dist/` dopo il superamento dei controlli. L’URL HTTPS finale appare nel job **deploy** e in **Settings → Pages**.
5. Apri quell’indirizzo sul telefono. In **Impostazioni** verifica la dicitura **Pronta per l’uso offline** prima di andare al campo.

Il progetto usa percorsi relativi anche per icone, manifest e service worker. Le sezioni usano lo stato dell’interfaccia e funzionano sotto il percorso del repository. La pubblicazione distribuisce esclusivamente i file statici dell’app.

Riferimento ufficiale per i workflow di Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

## Installare su iPhone e Android

**iPhone con Safari.** Apri il sito HTTPS pubblicato, usa **Condividi → Aggiungi alla schermata Home**, attiva **Apri come app web** se presente, quindi conferma **Aggiungi**. Apri l’icona Live Match Tagger dalla Home mentre sei ancora online e attendi il messaggio di disponibilità offline.

**Android con Chrome.** Apri il sito HTTPS pubblicato, apri il menu **⋮** e scegli **Installa app** o **Aggiungi alla schermata Home**, quindi conferma. Apri l’icona e verifica la cache nelle impostazioni dell’app.

Riferimento per l’installazione PWA: https://web.dev/learn/pwa/installation/

## Aggiornamenti

Su GitHub Pages apri **Impostazioni → Cerca aggiornamenti**. Se una nuova versione è pronta, premi **Aggiorna ora**. Conferma prima gli eventi in bozza. L’app salva i dati locali e ricarica la pagina dopo l’attivazione del nuovo service worker. Il cronometro continua a contare dal timestamp salvato. Se il salvataggio fallisce l’aggiornamento si interrompe.

Per passare da una versione senza pulsante, apri l’app online e chiudi tutte le finestre dell’app una volta scaricata la nuova versione. Riaprila dallo stesso collegamento. Mantieni lo stesso dominio, il percorso Pages e il nome del database. Per futuri cambi di schema, aggiungi una migrazione Dexie e conserva il supporto ai backup precedenti. È possibile esportare un backup prima di ogni aggiornamento.

## Architettura

| File o cartella | Responsabilità |
| --- | --- |
| `src/domain.ts` | Modello delle rose e delle partite, orologio basato su timestamp, anticipo e formattazione dei capitoli |
| `src/storage.ts`, `src/useWorkspace.ts` | IndexedDB tramite Dexie, scritture atomiche, controllo di revisione e aggiornamento tra schede |
| `src/Live.tsx`, `src/Events.tsx` | Registrazione, capitoli generali, modifica, annullamento ed esportazione |
| `src/Teams.tsx`, `src/Setup.tsx`, `src/Archive.tsx` | Rose riutilizzabili, copie per partita e storico |
| `src/Settings.tsx`, `src/backup.ts`, `src/files.ts` | Preferenze, wake lock, validazione del backup, download e appunti |
| `src/main.tsx`, `src/ui.tsx`, `src/style.css` | Navigazione, componenti condivisi, tema e layout responsive |
| `vite.config.ts`, `manifest.mjs`, `public/icons/` | Build standard, manifesto installabile, precache e icone |
| `tests/unit/`, `tests/e2e/` | Test della logica con Vitest e dei flussi utente con Playwright |
| `.github/workflows/pages.yml` | Verifica e pubblicazione su GitHub Pages |
| `scripts/` | Server locale, generatore dell’edizione portatile e relativo adattatore IndexedDB |

Il cronometro conserva i millisecondi accumulati prima dell’ultimo avvio e il timestamp di quell’avvio. L’intervallo grafico serve a ridisegnare il display. Il tempo effettivo viene ricalcolato anche dopo la sospensione e nel gestore del tocco di conferma. Il controllo di revisione evita che una scrittura da una scheda con dati superati sovrascriva una sessione più recente.

## Edizione già compilata e verifiche

Il registro npm non era raggiungibile nell’ambiente di consegna. Per rendere l’app utilizzabile subito, lo ZIP include `dist/` e `Apri-sul-PC.html` compilati con React, Lucide ed esbuild. Questa edizione usa direttamente IndexedDB con lo stesso nome, versione e schema del progetto Dexie. Il suo service worker precalcola la cache delle risorse incluse. Si può rigenerare con `npm run build:portable`. L’HTML autonomo per PC incorpora le risorse e può aprirsi senza server. Il workflow di GitHub Pages usa sempre la build standard con Vite, Dexie e Vite Plugin PWA.

| Verifica | Esito della consegna |
| --- | --- |
| Logica del cronometro, anticipo, rose, backup ed esportazione | 12 casi eseguiti con il runner Node sulle stesse asserzioni della suite Vitest, tutti superati |
| Chrome desktop e Chrome con viewport mobile 390 × 844 | Dieci esecuzioni Playwright complessive superate sull’edizione compilata, con risorse servite da una fixture locale del browser |
| Persistenza, navigazione, doppio tocco, modifica, TXT e appunti | Verificati in Chrome, inclusi capitoli sopra un’ora, cambio squadra e conservazione dei nominativi storici |
| Più di 20 eventi e backup | Verificati la vista Live limitata a 20, l’archivio completo di 22 eventi, il rifiuto del file errato e il ripristino dopo conferma |
| File HTML per PC senza rete | Verificati la chiusura di Chrome, la riapertura dello stesso profilo, il recupero del cronometro e il salvataggio di un nuovo evento |
| Build standard, Vitest e Playwright | Completati con successo nel [workflow di pubblicazione](https://github.com/kkvara/live-match-tagger/actions/runs/45863706504) |
| Sito pubblico HTTPS e cache della PWA | Verificati l’apertura della postazione Live e il messaggio «Pronta per l’uso offline» sul sito pubblicato. L’installazione dalla Home resta da verificare su telefoni fisici. |
| Blocco schermo, passaggio tra app, wake lock e vibrazione su telefoni reali | Da verificare su iPhone e Android fisici |

### Prova sul telefono prima della prima diretta

Apri la PWA dalla Home, prepara una partita di esempio e avvia il cronometro. Controlla che la cache sia pronta, blocca il telefono per un minuto e confronta il tempo al rientro. Attiva la modalità aereo, chiudi e riapri la PWA, registra un evento ed esporta i capitoli. Verifica poi copia, TXT e backup dal menu di condivisione del dispositivo. Questa prova copre anche le differenze tra Safari, Chrome e la modalità standalone.
