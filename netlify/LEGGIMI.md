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
