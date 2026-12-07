# Pagine per settore e per città

Pagine come `siti-per-ospitalita.html` servono a farti trovare su Google da chi cerca "sito per B&B" (e, con le città, "sito per B&B Reggio Calabria"). Oggi sono tre famiglie: ospitalità, ristorazione, attività locali e professionisti (questa copre tutto il resto). Si creano tutte insieme da un modello: non si scrivono a mano.

## Come si usa

1. Testi dei settori in `settori.json` (problemi, cosa prepari, esempio, domande frequenti).
2. Per aggiungere le città: scrivile nella lista `"citta"`, per esempio `["Reggio Calabria", "Vasto"]`. Scegli quelle dove lo **Studio di mercato** del CRM mostra più attività senza sito.
3. Dalla cartella `Sito-web`: `npm run pagine-settore`. Crea le pagine in `sito/`, la pagina `siti-per-settore.html` con l'elenco e aggiorna la sitemap.
4. Pubblica (PR su GitHub, Netlify fa il resto).

Le pagine portano all'analisi gratuita con `utm_source=pagina-<settore>`: nel CRM vedi quante richieste arrivano da ogni pagina.

Consiglio: aggiungi poche città per volta (2–3 al mese) e solo dove lavori davvero. Tante pagine quasi uguali Google le considera di poco valore.

## Pacchetto, demo e settori tolti

- `pacchetto`: cosa contiene il pacchetto sito + CRM + social del settore. Sul sito **non** si mostra il prezzo (scelta di Simone del 07/12): il prezzo è nella scheda di vendita `marketing/pacchetti-tre-settori.md`.
- `suite`: la riga della suite Studio nel pacchetto. Resta nascosta finché in `sito/config.js` non metti `suite.disponibile: true`.
- `esempio` e `altri`: i siti modello da aprire (in `sito/lavori/`).
- `vecchie`: pagine di settori tolti o uniti. Il generatore le cancella e scrive in `sito/_redirects` il reindirizzamento alla pagina nuova, così i link vecchi e Google non finiscono su una pagina vuota.
