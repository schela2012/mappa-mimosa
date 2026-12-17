# Mappa interattiva – Camping La Mimosa

## Come è fatto
- `sito/` – la mappa (index.html) e le icone. Non serve toccarla.
- `foto/` – **qui si mettono le foto**, una cartella per ogni categoria della mappa.
- `genera-elenco-foto.js` e `vercel.json` – a ogni pubblicazione Vercel legge le cartelle e crea l'elenco delle foto. Non serve installare niente.

## Aggiungere o cambiare foto (da GitHub)
1. Apri la cartella, es. `foto/servizi/market`.
2. **Add file → Upload files**, trascina le foto, **Commit changes**.
3. Dopo circa un minuto le foto sono sulla mappa.

Regole:
- Formati `.jpg .jpeg .png .webp`. Meglio lato lungo 1200–1600 px e sotto 400 KB.
- L'ordine è quello del nome: `01.jpg`, `02.jpg`, `03.jpg`… La prima foto è la copertina.
- **Foto di un solo alloggio:** dentro la cartella della tipologia crea una sottocartella con il numero dell'alloggio (es. `foto/sistemazioni/genziana/18`). Le sue foto si vedono solo in quell'alloggio, prima di quelle della tipologia. Le foto messe direttamente in `foto/sistemazioni/genziana` valgono per tutte le Genziana.
- Per toglierne una: apri la foto su GitHub → menu **⋯** → **Delete file** → **Commit changes**.
- Il file `LEGGIMI.txt` in ogni cartella serve solo a non lasciarla vuota (GitHub non tiene le cartelle vuote). Lascialo.

Nomi delle sottocartelle per gli alloggi: il numero o nome scritto in minuscolo, con i trattini al posto degli spazi (es. `casa-2`, `r1`, `18`).

## Pubblicazione su Vercel
Add New → Project → importa il repository. Lascia tutte le impostazioni come sono (le legge da `vercel.json`) → **Deploy**.

## Collegamento dal sito del campeggio
Icona che apre la mappa:
```html
<a href="https://mappa.campinglamimosa.it/" target="_blank" rel="noopener" aria-label="Mappa del campeggio">
  <img src="https://mappa.campinglamimosa.it/icona-192.png" width="96" height="96" alt="Mappa del campeggio">
</a>
```
Mappa dentro l'homepage (widget, senza iframe e senza popup) – da dare al programmatore:
```html
<!-- dove deve comparire la mappa -->
<div id="mimosa-mappa"></div>
<!-- una volta sola, prima di </body> -->
<script src="https://mappa.campinglamimosa.it/widget.js" defer></script>
```
- Il widget crea la mappa direttamente nel `div` (Shadow DOM): gli stili del sito non toccano la mappa e quelli della mappa non toccano il sito.
- Altezza: predefinita 80vh (min 480px, max 900px). Per cambiarla: `<div id="mimosa-mappa" data-altezza="650px"></div>`, oppure un'altezza CSS sul div.
- Aprire subito una scheda: `<div id="mimosa-mappa" data-cerca="Piscina"></div>`.
- La mappa si carica solo quando l'utente arriva vicino al riquadro (non rallenta l'apertura dell'homepage).
- Sul computer: la rotellina fa scorrere la pagina; dopo un clic sulla mappa la rotellina la ingrandisce (uscendo col mouse dal riquadro torna a scorrere la pagina). Ci sono anche i tasti + e − sempre visibili. Sul telefono si tocca la mappa per usarla.
- Pulsante ⛶ in alto a sinistra: schermo intero dentro la stessa pagina (✕ o Esc per tornare).
- Stampa: stampa solo il foglio della mappa, non l'homepage.
- Pagina di prova: `https://mappa.campinglamimosa.it/prova-widget.html`.
- Funziona con qualsiasi sito HTML, anche su un dominio diverso da quello della mappa (le intestazioni CORS sono già in `vercel.json`).
- Una mappa per pagina.

Link diretto a una scheda: `…/#cerca=CASA%202`, `…/#cerca=Piscina`, `…/#cerca=P50`.
