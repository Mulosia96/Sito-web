# Pagine per settore e per città

Pagine come `siti-per-bnb.html` servono a farti trovare su Google da chi cerca "sito per B&B" (e, con le città, "sito per B&B Reggio Calabria"). Si creano tutte insieme da un modello: non si scrivono a mano.

## Come si usa

1. Testi dei settori in `settori.json` (problemi, cosa prepari, esempio, domande frequenti).
2. Per aggiungere le città: scrivile nella lista `"citta"`, per esempio `["Reggio Calabria", "Vasto"]`. Scegli quelle dove lo **Studio di mercato** del CRM mostra più attività senza sito.
3. Dalla cartella `Sito-web`: `npm run pagine-settore`. Crea le pagine in `sito/`, la pagina `siti-per-settore.html` con l'elenco e aggiorna la sitemap.
4. Pubblica (PR su GitHub, Netlify fa il resto).

Le pagine portano all'analisi gratuita con `utm_source=pagina-<settore>`: nel CRM vedi quante richieste arrivano da ogni pagina.

Consiglio: aggiungi poche città per volta (2–3 al mese) e solo dove lavori davvero. Tante pagine quasi uguali Google le considera di poco valore.
