# Analisi gratuita dei siti: come funziona e come metterla online

La pagina `sito/analisi.html` chiede l'analisi alla funzione `netlify/functions/analizza.mjs`, che risponde su `/api/analizza?url=…`.

- La funzione apre la pagina iniziale del sito indicato, fa 23 controlli (sicurezza, telefono, Google, velocità, contatti e regole) e risponde con l'esito di ognuno. I pesi sono in `lib/controlli.mjs`.
- Il 24° controllo, la velocità misurata da Google PageSpeed Insights, lo chiede il browser del visitatore: dura 10–30 secondi, più di quanto può durare una funzione gratuita di Netlify.
- Non salva niente: né l'indirizzo, né la pagina, né l'IP di chi chiede.
- Protezioni: solo http e https sulle porte 80 e 443, nessun indirizzo di rete privata o interno (controllato al momento del collegamento, anche dopo ogni redirect), al massimo 5 redirect, 7 secondi e 2 MB per pagina, 8 analisi al minuto per visitatore.

## Mettere online

La funzione parte solo se Netlify prende il sito **da questo repository GitHub**. Con il caricamento manuale della cartella `sito` (trascinandola sul sito di Netlify) le pagine vanno online ma l'analisi risponde "non disponibile".

1. Su Netlify apri il sito → **Site configuration → Build & deploy → Continuous deployment**.
2. Se non è collegato, scegli **Link repository** e seleziona `Mulosia96/Sito-web`, ramo `main`.
3. **Base directory** vuota. **Publish directory** e **Functions directory** le prende da `netlify.toml` (`sito` e `netlify/functions`). Nessun comando di build.
4. Dopo la pubblicazione, apri `https://<il-tuo-sito>/api/analizza?url=example.com`: deve rispondere con un testo che inizia con `{"finalUrl"`.

## Chiave di Google PageSpeed (consigliata, gratuita)

Senza chiave Google accetta poche misure e spesso risponde "troppe richieste": l'analisi funziona lo stesso, ma senza il punteggio di velocità di Google.

1. Vai su <https://developers.google.com/speed/docs/insights/v5/get-started> e premi **Get a Key** (serve un account Google).
2. Nella Google Cloud Console, alla voce della chiave, imposta **Restrizioni per le applicazioni → Referrer HTTP** con `https://simonemulonia.netlify.app/*` (e il tuo dominio, quando ci sarà). Così la chiave funziona solo dal tuo sito.
3. Incolla la chiave in `sito/config.js`, alla voce `pagespeedKey`.

## Provare sul PC

```
npm run dev     # sito + analisi su http://localhost:8765/analisi.html
npm test        # prove automatiche dei controlli e delle protezioni
```

Con `python -m http.server` le pagine si vedono, ma l'analisi non risponde.

## Social e scheda Google (dal 7 dicembre 2026)

L'analisi controlla anche i profili social collegati dal sito (non serve niente) e, se il visitatore scrive nome e città dell'attività, la sua scheda su Google Maps con la funzione `/api/scheda-google`. Con solo il nome, se la scheda porta a un sito, l'analisi apre anche quello.

La scheda Google richiede una chiave **Google Places** (diversa da quella di PageSpeed) che resta sul server:

1. Nella Google Cloud Console (lo stesso progetto della chiave PageSpeed) attiva **Places API (New)**. Serve un account di fatturazione con la carta, ma restando sotto la soglia gratuita non si paga niente: 1.000 ricerche al mese gratis per questo tipo di dati (verificato il 7/12/2026), poi circa 35 dollari ogni 1.000.
2. **Metti il tetto**, così non paghi mai: in **API e servizi → Places API (New) → Quote**, imposta "Text Search requests per day" a **30**. Trenta al giorno fanno meno di 1.000 al mese. Oltre il tetto la pagina dice "non disponibile ora" e l'analisi del sito funziona lo stesso.
3. Crea una chiave e limitala alla sola **Places API (New)** (Restrizioni API). Non va limitata per referrer: la usa il server, non il browser.
4. Su Netlify: **Site configuration → Environment variables → Add a variable**, nome `GOOGLE_PLACES_API_KEY`, valore la chiave. Poi **Deploys → Trigger deploy**.

Senza chiave la parte della scheda Google non compare e tutto il resto funziona.

## Richieste della bozza gratis

Dopo l'analisi il visitatore può chiedere una bozza gratis con nome, email, attività, telefono facoltativo e due caselle (informativa, obbligatoria; consigli via email, facoltativa). La richiesta parte per due strade insieme:

- **Modulo di Netlify "bozza"**: Netlify la salva in **Forms** e, se lo imposti, ti manda un'email. In **Site configuration → Notifications → Form submission notifications → Add notification → Email notification**, scegli il modulo `bozza` e la tua email. Il piano gratuito di Netlify ne riceve 100 al mese.
- **CRM**, quando è online: nel CRM apri **Farsi trovare** e premi **Prepara il collegamento**; poi in Netlify aggiungi `CRM_URL` e `CRM_FORM_ID` con i due valori che ti mostra la pagina. La funzione `/api/richiesta` manda la richiesta al modulo del CRM (`POST /api/forms/<CRM_FORM_ID>/submit`): il contatto entra con punteggi, problemi, codice passaparola, provenienza e consenso; il CRM manda il grazie, ti crea l'attività "Prepara la bozza" e (se accesa) l'automazione dei consigli. Nessuna chiave segreta: il modulo è pubblico e ha l'anti-spam del CRM. Senza queste variabili la funzione risponde "ok" e basta: la richiesta ti arriva comunque con il modulo di Netlify.

## Passaparola e provenienza

Un link come `https://simonemulonia.netlify.app/analisi.html?ref=MARIO7` ricorda per 90 giorni il codice di chi ha consigliato il sito, e `?utm_source=instagram` da dove arriva il visitatore. Codice e provenienza partono con la richiesta della bozza e il CRM li usa per il regalo del passaparola e per il report "Da dove arrivano i clienti".

## Report in PDF

Il tasto **Scarica il report (PDF)** apre la stampa del browser: si sceglie "Salva come PDF". Nella stampa restano solo i punteggi e i problemi.
