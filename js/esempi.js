/*
 * esempi.js — numeri di esempio usati da "Controllo Numeri".
 * I numeri di carta sono numeri di prova: non sono carte reali.
 * Gli esempi "sbagliati" servono a mostrare che il controllo li riconosce.
 */
window.ESEMPI = {
  ordine: ['iban', 'cf', 'carta', 'ean13', 'piva'],
  etichette: {
    iban: 'IBAN',
    cf: 'Codice fiscale',
    carta: 'Carta di credito',
    ean13: 'EAN-13',
    piva: 'Partita IVA'
  },
  validi: {
    iban: [
      { valore: 'IT60X0542811101000000123456', nota: 'Esempio italiano classico, usato anche su Wikipedia per il formato ISO 13616.' },
      { valore: 'IT55K1234512345000012345678', nota: 'Esempio inventato per fare pratica: stessi pezzi di un IBAN italiano, caratteri di controllo calcolati con il modulo 97.' }
    ],
    cf: [
      { valore: 'RSSMRA85T10A562S', nota: 'Mario Rossi, nato il 10 dicembre 1985 a Firenze (A562). Esempio classico.' },
      { valore: 'VRDLGI90C45H501B', nota: 'Giulia Verdi, nata il 5 marzo 1990 a Roma (H501): il giorno 45 = 5 + 40 indica una donna.' }
    ],
    carta: [
      { valore: '4539148803436467', nota: 'Numero di prova in stile Visa (usato negli ambienti di prova di Stripe). Non è una carta reale.' },
      { valore: '5555555555554444', nota: 'Numero di prova in stile Mastercard. Non è una carta reale.' },
      { valore: '4111111111111111', nota: 'Il numero di prova più famoso per Visa. Non è una carta reale.' }
    ],
    ean13: [
      { valore: '4006381333931', nota: 'Codice EAN-13 di esempio, con prefisso tedesco 400.' },
      { valore: '9780306406157', nota: 'EAN-13 di un libro: il prefisso 978 indica un ISBN.' }
    ],
    piva: [
      { valore: '00159560366', nota: 'Partita IVA di Ferrovie dello Stato Italiane S.p.A.' },
      { valore: '00484960588', nota: 'Partita IVA di Eni S.p.A.' }
    ]
  },
  sbagliati: {
    iban: [
      { valore: 'IT61X0542811101000000123456', nota: 'Cifre di controllo sbagliate: 61 invece di 60. Il resto del modulo 97 non è 1.' },
      { valore: 'IT60X0542811101000000123457', nota: 'Ultima cifra del conto cambiata da 6 a 7: il conto non corrisponde più ai caratteri di controllo.' },
      { valore: 'IT60X054281110100000012345', nota: 'Manca una cifra: 26 caratteri invece di 27.' }
    ],
    cf: [
      { valore: 'RSSMRA85T10A562T', nota: 'Carattere di controllo sbagliato: T invece di S.' },
      { valore: 'RSSMRA85T10A563S', nota: 'Cifra del luogo di nascita cambiata (563 invece di 562): il carattere di controllo non torna più.' },
      { valore: 'RSSMRA85Z10A562S', nota: 'Mese Z inesistente: le lettere valide vanno da A a T (con salti).' }
    ],
    carta: [
      { valore: '4539148803436468', nota: 'Ultima cifra cambiata da 7 a 8: la somma di Luhn non è divisibile per 10.' },
      { valore: '4111111111111112', nota: 'Cifra di controllo sbagliata: la somma di Luhn dà resto 1.' }
    ],
    ean13: [
      { valore: '4006381333932', nota: 'Cifra di controllo sbagliata: 2 invece di 1.' },
      { valore: '9780306406158', nota: 'Cifra di controllo sbagliata: 8 invece di 7.' }
    ],
    piva: [
      { valore: '00159560365', nota: 'Cifra di controllo sbagliata: 5 invece di 6.' },
      { valore: '12345678901', nota: 'Cifra di controllo sbagliata: 1 invece di 3.' }
    ]
  }
};
