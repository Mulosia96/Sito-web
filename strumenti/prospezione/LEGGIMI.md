# Prospezione: trovare attività senza un buon sito

Lo strumento cerca le attività di un settore in una città su OpenStreetMap, apre il loro sito con la stessa analisi della pagina `analisi.html` e salva un file pronto da importare nel CRM. In cima al file trovi chi ha più bisogno di te: chi non ha un sito, chi ha solo Facebook o Instagram, chi ha un sito con punteggio basso.

## Cosa serve

- Node.js 20 o più recente (lo stesso che usi per il CRM).
- Questa cartella del repository `Sito-web` sul tuo PC.

## Come si usa

Dalla cartella `Sito-web`, nel terminale:

```
npm run prospezione -- --citta "Reggio Calabria" --settore bnb
npm run prospezione -- --citta Vasto --settore ristorante --max 40
npm run prospezione -- --citta Milano --settore nutrizionista --senza-analisi
npm run prospezione -- --citta Scilla --tag tourism=guest_house
```

| Opzione | Cosa fa |
| --- | --- |
| `--citta "Nome"` | il comune, scritto come su OpenStreetMap (con le maiuscole e gli accenti) |
| `--settore` | `bnb`, `hotel`, `agriturismo`, `ristorante`, `pizzeria`, `bar`, `gelateria`, `lido`, `parrucchiere`, `estetista`, `palestra`, `fisioterapista`, `dentista`, `nutrizionista`, `artigiano`, `negozio`, `cantina` |
| `--tag chiave=valore` | un filtro OpenStreetMap libero, al posto di `--settore` (es. `shop=bakery` per i forni) |
| `--max 60` | quante attività al massimo (fino a 500) |
| `--livello 6` | cerca in tutta la provincia invece che nel comune (4 = regione) |
| `--senza-analisi` | solo l'elenco, senza aprire i siti (più veloce) |

Con l'analisi servono pochi secondi per ogni sito: 60 attività richiedono 2–4 minuti. Il file finisce in `strumenti/prospezione/risultati/` e non va su GitHub.

## Portarlo nel CRM

1. Nel CRM: **Importa → Aziende** e scegli il file.
2. Le colonne si collegano da sole: nome, settore, telefono, sito, indirizzo, città, CAP, provincia, etichette e note.
3. **Priorità** e **Punteggio sito** restano "Non importare", a meno che tu non crei due campi personalizzati con questi nomi: allora si collegano da soli anche loro.
4. Ogni azienda arriva con le etichette `Prospezione`, `Da contattare`, il settore e la priorità. Filtra per `Priorità alta` e parti da lì.

Il file si apre anche in Excel, se preferisci una lista da stampare per le visite.

## Regole (dal piano, sezione GDPR)

Lo strumento le rispetta da solo; a te restano le ultime tre.

- Salva solo dati dell'attività: nome, settore, indirizzo, telefono pubblico, sito. **Nessuna email**, anche quando OpenStreetMap ce l'ha: le email promozionali non richieste sono vietate anche verso le aziende.
- Ogni riga dice la fonte (OpenStreetMap, licenza ODbL) e la data.
- Non manda niente a nessuno.
- **Primo contatto di persona o al telefono.** Prima di telefonare controlla che il numero non sia nel Registro pubblico delle opposizioni.
- Se qualcuno dice no, togli `Da contattare` e metti `Non disturbare`. Non ricontattarlo.
- Chi non diventa cliente va cancellato entro 12 mesi dalla data scritta nella nota.

## Se qualcosa non va

- **"Nessuna attività trovata"**: controlla il nome del comune su <https://www.openstreetmap.org> oppure prova `--livello 6`. Nei paesi piccoli OpenStreetMap ha meno dati: è normale trovarne poche.
- **"OpenStreetMap è occupato"**: il servizio gratuito Overpass ha dei limiti. Aspetta qualche minuto e riprova.
- **Un sito risulta "non si apre"** ma dal browser funziona: alcuni siti bloccano i programmi automatici. Controllalo a mano con la pagina `analisi.html`.
