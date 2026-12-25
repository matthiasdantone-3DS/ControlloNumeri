# Controllo Numeri

App web didattica, in italiano, che spiega in modo interattivo come i sistemi controllano i numeri e perché un numero risulta sbagliato.

Copre cinque casi:

- **IBAN** — modulo 97 (ISO 13616)
- **Codice fiscale italiano** — carattere di controllo con tabelle dispari/pari e modulo 26
- **Carta di credito** — algoritmo di Luhn
- **Codice a barre EAN-13** — pesi 1 e 3
- **Partita IVA** — cifra di controllo (posizioni dispari e pari)

Per ogni numero l'app mostra il conto passo per passo, calcola la cifra di controllo in diretta e ha un pulsante **Rompi il numero** che cambia un carattere per far scattare il controllo.

Tutto funziona nel browser: nessun account, nessuna chiave, nessun dato inviato in rete.

## Struttura

- `index.html` — pagina unica con le sezioni
- `styles.css` — stile responsive (telefono e computer)
- `js/checks.js` — motore di calcolo (verificabile anche con Node)
- `js/esempi.js` — esempi validi e numeri sbagliati
- `js/app.js` — interfaccia, passi del calcolo, pulsante «Rompi il numero», verifica automatica
- `favicon.svg` — icona

## Sito online

Pubblicato con GitHub Pages dal branch `main`, cartella root: https://matthiasdantone-3ds.github.io/ControlloNumeri/

## Autore

App realizzata per Matthias Dantone, studente di informatica dell'Istituto Tecnico Buonarroti di Trento.
