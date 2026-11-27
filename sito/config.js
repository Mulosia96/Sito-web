/* =========================================================
   Configurazione del sito: compila questi campi prima di pubblicare.
   I canali lasciati vuoti non compaiono sul sito.
   Li usano tutte le pagine, compresa privacy.html.
   ========================================================= */
window.CONFIG = {
  name: "Simone Mulonia",
  city: "Milano",
  email: "simone.mulonia@gmail.com",   // compare anche nell'informativa privacy
  whatsapp: "393459523395",          // solo numeri, con il prefisso 39 dell'Italia
  fiverr: "https://www.fiverr.com/simonemulonia",
  upwork: "https://www.upwork.com/freelancers/~01362dc7bde94477ad",
  malt: "https://www.malt.com/profile/simonemulonia",

  // Chiave gratuita di Google PageSpeed Insights per l'analisi dei siti (analisi.html).
  // Senza chiave funziona lo stesso, ma Google limita molto le misure.
  // Va limitata al dominio del sito nella Google Cloud Console (vedi netlify/LEGGIMI.md).
  pagespeedKey: "",

  // Premio per chi sblocca tutti gli obiettivi del sito.
  // Il codice è visibile a chi legge il codice sorgente: è un gioco, non una password.
  reward: {
    code: "GAMEOVER10",
    it: "10% di sconto sul primo lavoro e un check-up gratuito del tuo sito attuale.",
    en: "10% off your first project and a free check-up of your current website."
  }
};
