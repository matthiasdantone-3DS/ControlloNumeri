/*
 * checks.js — motore di calcolo di "Controllo Numeri".
 * Tutto il calcolo avviene nel browser: nessuna chiamata di rete.
 * Ogni funzione di controllo restituisce un oggetto con:
 *   ok       -> true solo se il numero è valido
 *   stato    -> 'valido' | 'non-valido' | 'incompleto'
 *   motivi   -> elenco di spiegazioni leggibili
 *   tabella  -> i passaggi del conto, riga per riga
 * Il file si può caricare anche in Node per i test (module.exports).
 */
(function (radice) {
  'use strict';

  function testoPulito(valore) {
    return valore == null ? '' : String(valore);
  }

  function soloLettereCifre(valore) {
    return testoPulito(valore).toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  // ============================================================
  // 1. IBAN — modulo 97 (ISO 13616)
  // ============================================================

  function ibanValoreCarattere(ch) {
    if (ch >= '0' && ch <= '9') return ch;
    return String(ch.charCodeAt(0) - 55); // A = 10, B = 11, ..., Z = 35
  }

  function ibanMod97(cifre) {
    var resto = 0;
    for (var i = 0; i < cifre.length; i++) {
      var d = cifre.charCodeAt(i) - 48;
      if (d < 0 || d > 9) return NaN;
      resto = (resto * 10 + d) % 97;
    }
    return resto;
  }

  function ibanConverti(testo) {
    var cifre = '';
    for (var i = 0; i < testo.length; i++) cifre += ibanValoreCarattere(testo.charAt(i));
    return cifre;
  }

  function ibanTabella(testo) {
    var resto = 0;
    var righe = [];
    for (var i = 0; i < testo.length; i++) {
      var ch = testo.charAt(i);
      var cifre = ibanValoreCarattere(ch);
      var passi = [];
      var dopo = resto;
      for (var j = 0; j < cifre.length; j++) {
        var d = cifre.charCodeAt(j) - 48;
        var prima = dopo;
        dopo = (prima * 10 + d) % 97;
        passi.push('(' + prima + '×10 + ' + d + ') mod 97 = ' + dopo);
      }
      righe.push({
        posizione: i + 1,
        originale: ch,
        cifre: cifre,
        lettera: ch >= 'A' ? ch.charCodeAt(0) - 55 : null,
        calcolo: passi.join('; '),
        resto: dopo
      });
      resto = dopo;
    }
    return righe;
  }

  function controllaIban(valore) {
    var pulito = soloLettereCifre(valore);
    var esito = {
      tipo: 'iban',
      ok: false,
      stato: 'incompleto',
      pulito: pulito,
      paese: '',
      controllo: null,
      controlloAtteso: null,
      strutturaOk: false,
      motivi: [],
      parti: null,
      riordinato: '',
      convertito: '',
      lettere: [],
      tabella: [],
      resto: null,
      restoAtteso: null
    };
    if (!pulito) {
      esito.motivi.push('Scrivi un IBAN per iniziare.');
      return esito;
    }
    if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]+$/.test(pulito)) {
      esito.stato = 'non-valido';
      esito.motivi.push('Formato di base errato: un IBAN inizia con 2 lettere (paese) e 2 cifre (caratteri di controllo).');
      return esito;
    }
    esito.paese = pulito.slice(0, 2);
    esito.controllo = pulito.slice(2, 4);
    var bban = pulito.slice(4);
    var lunghezza = pulito.length;
    var lunghezzaOk = lunghezza >= 15 && lunghezza <= 34;
    var strutturaOk = lunghezzaOk;
    if (!lunghezzaOk) {
      esito.motivi.push('Lunghezza errata: un IBAN ha tra 15 e 34 caratteri; qui ce ne sono ' + lunghezza + '.');
    }
    if (esito.paese === 'IT') {
      if (lunghezza !== 27) {
        strutturaOk = false;
        if (lunghezzaOk) esito.motivi.push('Un IBAN italiano ha esattamente 27 caratteri; qui ce ne sono ' + lunghezza + '.');
      }
      if (lunghezza === 27 && !/^IT[0-9]{2}[A-Z][0-9]{10}[A-Z0-9]{12}$/.test(pulito)) {
        strutturaOk = false;
        esito.motivi.push('Struttura italiana errata: dopo le 2 cifre di controllo servono 1 lettera (CIN), 5 cifre (ABI), 5 cifre (CAB) e 12 caratteri (numero di conto).');
      }
      if (lunghezza === 27) {
        esito.parti = {
          cin: pulito.slice(4, 5),
          abi: pulito.slice(5, 10),
          cab: pulito.slice(10, 15),
          conto: pulito.slice(15, 27)
        };
      }
    }
    esito.strutturaOk = strutturaOk;

    // Caratteri di controllo attesi per questo conto:
    // 98 - mod97(conto + paese + "00")
    var perControllo = ibanConverti(bban + esito.paese + '00');
    var restoPerControllo = ibanMod97(perControllo);
    if (!isNaN(restoPerControllo)) {
      esito.restoAtteso = restoPerControllo;
      esito.controlloAtteso = String(98 - restoPerControllo).padStart(2, '0');
    }

    esito.riordinato = bban + esito.paese + esito.controllo;
    esito.convertito = ibanConverti(esito.riordinato);
    esito.tabella = ibanTabella(esito.riordinato);
    esito.resto = esito.tabella.length ? esito.tabella[esito.tabella.length - 1].resto : null;

    // Elenco delle lettere presenti, con la loro conversione in numero
    var viste = {};
    for (var i = 0; i < esito.riordinato.length; i++) {
      var c = esito.riordinato.charAt(i);
      if (c >= 'A' && !viste[c]) {
        viste[c] = true;
        esito.lettere.push({ lettera: c, numero: c.charCodeAt(0) - 55 });
      }
    }

    var moduloOk = esito.resto === 1;
    esito.ok = strutturaOk && moduloOk;
    esito.stato = esito.ok ? 'valido' : 'non-valido';
    if (!moduloOk) {
      esito.motivi.push('Il resto del modulo 97 è ' + esito.resto + ' invece di 1.');
    }
    if (strutturaOk && esito.controlloAtteso && esito.controllo !== esito.controlloAtteso) {
      esito.motivi.push('I caratteri di controllo corretti per questo conto sarebbero ' + esito.controlloAtteso + ', non ' + esito.controllo + '.');
    }
    return esito;
  }

  // ============================================================
  // 2. Codice fiscale italiano — carattere di controllo
  // ============================================================

  var CF_MESI = {
    A: 'gennaio', B: 'febbraio', C: 'marzo', D: 'aprile', E: 'maggio', H: 'giugno',
    L: 'luglio', M: 'agosto', P: 'settembre', R: 'ottobre', S: 'novembre', T: 'dicembre'
  };

  // Tabella dei valori per le posizioni dispari (1, 3, 5, ..., 15)
  var CF_ODD = {
    '0': 1, '1': 0, '2': 5, '3': 7, '4': 9, '5': 13, '6': 15, '7': 17, '8': 19, '9': 21,
    A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21, K: 2, L: 4,
    M: 18, N: 20, O: 11, P: 3, Q: 6, R: 8, S: 12, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23
  };

  // Posizioni pari: le cifre valgono 0-9, le lettere valgono 0-25 (A = 0)
  function cfValorePari(ch) {
    if (ch >= '0' && ch <= '9') return ch.charCodeAt(0) - 48;
    return ch.charCodeAt(0) - 65;
  }

  function cfCalcolaControllo(primi15) {
    if (!/^[A-Z0-9]{15}$/.test(primi15)) return null;
    var somma = 0;
    var righe = [];
    for (var i = 0; i < 15; i++) {
      var ch = primi15.charAt(i);
      var dispari = i % 2 === 0; // posizione 1, 3, 5, ... (indice pari)
      var valore;
      if (dispari) {
        if (!(ch in CF_ODD)) return null;
        valore = CF_ODD[ch];
      } else {
        valore = cfValorePari(ch);
      }
      somma += valore;
      righe.push({ posizione: i + 1, carattere: ch, dispari: dispari, valore: valore, somma: somma });
    }
    var resto = somma % 26;
    return {
      somma: somma,
      resto: resto,
      lettera: String.fromCharCode(65 + resto),
      righe: righe
    };
  }

  function controllaCodiceFiscale(valore) {
    var pulito = soloLettereCifre(valore);
    var esito = {
      tipo: 'cf',
      ok: false,
      stato: 'incompleto',
      pulito: pulito,
      controllo: null,
      controlloAtteso: null,
      somma: null,
      resto: null,
      strutturaOk: false,
      motivi: [],
      info: null,
      tabella: []
    };
    if (!pulito) {
      esito.motivi.push('Scrivi un codice fiscale per iniziare.');
      return esito;
    }
    esito.stato = 'non-valido';
    var lunghezza = pulito.length;
    if (lunghezza !== 16) {
      if (lunghezza < 16) esito.stato = 'incompleto';
      esito.motivi.push('Un codice fiscale ha 16 caratteri; qui ce ne sono ' + lunghezza + '.');
    }

    if (lunghezza === 16) {
      var problemi = [];
      if (!/^[A-Z]{6}$/.test(pulito.slice(0, 6))) {
        problemi.push('Le posizioni 1–6 (cognome e nome) devono essere 6 lettere.');
      }
      if (!/^[0-9]{2}$/.test(pulito.slice(6, 8))) {
        problemi.push('Le posizioni 7–8 (anno di nascita) devono essere 2 cifre.');
      }
      if (!(pulito.charAt(8) in CF_MESI)) {
        problemi.push('La posizione 9 (mese) deve essere una di queste lettere: A B C D E H L M P R S T.');
      }
      var dueGiorno = pulito.slice(9, 11);
      if (!/^[0-9]{2}$/.test(dueGiorno)) {
        problemi.push('Le posizioni 10–11 (giorno) devono essere 2 cifre.');
      } else {
        var g = parseInt(dueGiorno, 10);
        if (!((g >= 1 && g <= 31) || (g >= 41 && g <= 71))) {
          problemi.push('Il giorno «' + dueGiorno + '» non è valido: si va da 01 a 31 (maschio) oppure da 41 a 71 (femmina, giorno + 40).');
        }
      }
      if (!/^[A-Z][0-9]{3}$/.test(pulito.slice(11, 15))) {
        problemi.push('Le posizioni 12–15 (luogo di nascita) devono essere 1 lettera e 3 cifre.');
      }
      if (!/^[A-Z]$/.test(pulito.charAt(15))) {
        problemi.push('La posizione 16 (carattere di controllo) deve essere una lettera.');
      }
      esito.strutturaOk = problemi.length === 0;
      esito.motivi = esito.motivi.concat(problemi);
    }

    var calcolo = cfCalcolaControllo(pulito.slice(0, 15));
    if (calcolo) {
      esito.somma = calcolo.somma;
      esito.resto = calcolo.resto;
      esito.controlloAtteso = calcolo.lettera;
      esito.tabella = calcolo.righe;
    }
    if (lunghezza === 16) esito.controllo = pulito.charAt(15);

    if (lunghezza >= 11) {
      var meseLet = pulito.charAt(8);
      var giornoNum = parseInt(pulito.slice(9, 11), 10);
      var giornoValido = !isNaN(giornoNum);
      esito.info = {
        cognomeNome: pulito.slice(0, 6),
        anno: pulito.slice(6, 8),
        meseLetter: meseLet,
        meseNome: CF_MESI[meseLet] || null,
        giorno: giornoValido ? (giornoNum > 40 ? giornoNum - 40 : giornoNum) : null,
        sesso: giornoValido ? (giornoNum > 40 ? 'F' : 'M') : null
      };
    }

    if (lunghezza === 16 && esito.controlloAtteso && esito.controllo !== esito.controlloAtteso) {
      esito.motivi.push('Il carattere di controllo calcolato è «' + esito.controlloAtteso + '», non «' + esito.controllo + '».');
    }

    esito.ok = lunghezza === 16 && esito.strutturaOk && !!esito.controlloAtteso && esito.controllo === esito.controlloAtteso;
    if (esito.ok) {
      esito.stato = 'valido';
    } else if (lunghezza < 16) {
      esito.stato = 'incompleto';
    } else {
      esito.stato = 'non-valido';
    }
    return esito;
  }

  // ============================================================
  // 3. Carta di credito — algoritmo di Luhn
  // ============================================================

  function soloCifreSeparatori(valore) {
    return testoPulito(valore).replace(/[\s\-\.]/g, '');
  }

  function luhnTabella(cifre, controlloIncluso) {
    var n = cifre.length;
    var somma = 0;
    var righe = [];
    for (var i = 0; i < n; i++) {
      var d = cifre.charCodeAt(i) - 48;
      var posDaDestra = n - i;
      var doppia = posDaDestra % 2 === 0;
      var doppio = d * 2;
      var valore = doppia ? (doppio > 9 ? doppio - 9 : doppio) : d;
      somma += valore;
      righe.push({
        posizione: i + 1,
        posDaDestra: posDaDestra,
        cifra: d,
        doppia: doppia,
        doppio: doppio,
        valore: valore,
        somma: somma,
        controllo: controlloIncluso && i === n - 1
      });
    }
    return { righe: righe, somma: somma, resto: somma % 10 };
  }

  // Somma di Luhn delle cifre che precedono la cifra di controllo
  // (la cifra immediatamente a sinistra del controllo viene raddoppiata).
  function luhnSommaSenzaControllo(payload) {
    var somma = 0;
    for (var i = 0; i < payload.length; i++) {
      var d = payload.charCodeAt(payload.length - 1 - i) - 48;
      var doppia = i % 2 === 0;
      var valore = doppia ? d * 2 : d;
      if (valore > 9) valore -= 9;
      somma += valore;
    }
    return somma;
  }

  function luhnCifraControllo(payload) {
    var somma = luhnSommaSenzaControllo(payload);
    return { cifra: (10 - (somma % 10)) % 10, somma: somma };
  }

  function controllaCarta(valore) {
    var senzaSeparatori = soloCifreSeparatori(valore);
    var esito = {
      tipo: 'carta',
      ok: false,
      stato: 'incompleto',
      cifre: senzaSeparatori,
      controllo: null,
      controlloAtteso: null,
      somma: null,
      resto: null,
      sommaSenzaControllo: null,
      motivi: [],
      tabella: []
    };
    if (!senzaSeparatori) {
      esito.motivi.push('Scrivi un numero di carta per iniziare.');
      return esito;
    }
    if (!/^[0-9]+$/.test(senzaSeparatori)) {
      esito.stato = 'non-valido';
      esito.motivi.push('Il numero di carta può contenere solo cifre (spazi, punti e trattini sono separatori).');
      return esito;
    }
    var cifre = senzaSeparatori;
    esito.cifre = cifre;
    var lunghezza = cifre.length;
    var lunghezzaOk = lunghezza >= 13 && lunghezza <= 19;
    if (!lunghezzaOk) {
      esito.motivi.push('Lunghezza anomala: una carta ha di solito tra 13 e 19 cifre; qui ce ne sono ' + lunghezza + '.');
    }
    if (lunghezza >= 2) {
      esito.controllo = cifre.charAt(lunghezza - 1);
      var atteso = luhnCifraControllo(cifre.slice(0, lunghezza - 1));
      esito.controlloAtteso = String(atteso.cifra);
      esito.sommaSenzaControllo = atteso.somma;
    }
    if (lunghezza >= 13) {
      var calcolo = luhnTabella(cifre, true);
      esito.tabella = calcolo.righe;
      esito.somma = calcolo.somma;
      esito.resto = calcolo.resto;
      var luhnOk = calcolo.resto === 0;
      esito.ok = luhnOk && lunghezzaOk;
      if (!luhnOk) {
        esito.motivi.push('La somma di Luhn è ' + calcolo.somma + ': il resto della divisione per 10 è ' + calcolo.resto + ', non 0.');
      }
      if (esito.controllo !== esito.controlloAtteso) {
        esito.motivi.push('La cifra di controllo calcolata per le prime ' + (lunghezza - 1) + ' cifre è ' + esito.controlloAtteso + ', non ' + esito.controllo + '.');
      }
    }
    esito.stato = esito.ok ? 'valido' : (lunghezza < 13 ? 'incompleto' : 'non-valido');
    return esito;
  }

  // ============================================================
  // 4. Codice a barre EAN-13 — pesi 1 e 3
  // ============================================================

  function eanCalcola(payload) {
    var somma = 0;
    var righe = [];
    for (var i = 0; i < payload.length && i < 12; i++) {
      var d = payload.charCodeAt(i) - 48;
      var peso = i % 2 === 0 ? 1 : 3; // posizione 1 -> 1, posizione 2 -> 3, ...
      var prodotto = d * peso;
      somma += prodotto;
      righe.push({ posizione: i + 1, cifra: d, peso: peso, prodotto: prodotto, somma: somma });
    }
    var resto = somma % 10;
    return { righe: righe, somma: somma, resto: resto, cifra: (10 - resto) % 10 };
  }

  function controllaEan13(valore) {
    var s = soloCifreSeparatori(valore);
    var esito = {
      tipo: 'ean13',
      ok: false,
      stato: 'incompleto',
      cifre: s,
      controllo: null,
      controlloAtteso: null,
      somma: null,
      resto: null,
      motivi: [],
      tabella: []
    };
    if (!s) {
      esito.motivi.push('Scrivi un codice EAN-13 per iniziare.');
      return esito;
    }
    if (!/^[0-9]+$/.test(s)) {
      esito.stato = 'non-valido';
      esito.motivi.push('Un EAN-13 contiene solo cifre (spazi, punti e trattini sono separatori).');
      return esito;
    }
    var cifre = s;
    esito.cifre = cifre;
    var lunghezza = cifre.length;
    if (lunghezza >= 12) {
      var calcolo = eanCalcola(cifre.slice(0, 12));
      esito.tabella = calcolo.righe;
      esito.somma = calcolo.somma;
      esito.resto = calcolo.resto;
      esito.controlloAtteso = String(calcolo.cifra);
    } else {
      var parziale = eanCalcola(cifre);
      esito.tabella = parziale.righe;
      esito.somma = parziale.somma;
      esito.resto = parziale.resto;
    }
    if (lunghezza === 13) esito.controllo = cifre.charAt(12);
    if (lunghezza < 13) {
      esito.motivi.push('Un EAN-13 ha 13 cifre (12 di dati + 1 di controllo); qui ce ne sono ' + lunghezza + '.');
    } else if (lunghezza > 13) {
      esito.motivi.push('Un EAN-13 ha 13 cifre; qui ce ne sono ' + lunghezza + '.');
    }
    if (lunghezza === 13 && esito.controllo !== esito.controlloAtteso) {
      esito.motivi.push('La cifra di controllo calcolata è ' + esito.controlloAtteso + ', non ' + esito.controllo + '.');
    }
    esito.ok = lunghezza === 13 && esito.controllo === esito.controlloAtteso;
    esito.stato = esito.ok ? 'valido' : (lunghezza < 13 ? 'incompleto' : 'non-valido');
    return esito;
  }

  // ============================================================
  // 5. Partita IVA italiana — cifra di controllo
  // ============================================================

  function pivaCalcola(payload) {
    var somma = 0;
    var righe = [];
    for (var i = 0; i < payload.length && i < 10; i++) {
      var d = payload.charCodeAt(i) - 48;
      var dispari = i % 2 === 0; // posizione 1, 3, 5, 7, 9
      var doppio = d * 2;
      var valore = dispari ? d : (doppio > 9 ? doppio - 9 : doppio);
      somma += valore;
      righe.push({
        posizione: i + 1,
        cifra: d,
        dispari: dispari,
        doppio: doppio,
        valore: valore,
        somma: somma
      });
    }
    var resto = somma % 10;
    return { righe: righe, somma: somma, resto: resto, cifra: (10 - resto) % 10 };
  }

  function controllaPartitaIva(valore) {
    var s = soloCifreSeparatori(valore);
    var esito = {
      tipo: 'piva',
      ok: false,
      stato: 'incompleto',
      cifre: s,
      controllo: null,
      controlloAtteso: null,
      somma: null,
      resto: null,
      motivi: [],
      tabella: []
    };
    if (!s) {
      esito.motivi.push('Scrivi una partita IVA per iniziare.');
      return esito;
    }
    if (!/^[0-9]+$/.test(s)) {
      esito.stato = 'non-valido';
      esito.motivi.push('La partita IVA contiene solo cifre (spazi, punti e trattini sono separatori).');
      return esito;
    }
    var cifre = s;
    esito.cifre = cifre;
    var lunghezza = cifre.length;
    if (lunghezza >= 10) {
      var calcolo = pivaCalcola(cifre.slice(0, 10));
      esito.tabella = calcolo.righe;
      esito.somma = calcolo.somma;
      esito.resto = calcolo.resto;
      esito.controlloAtteso = String(calcolo.cifra);
    } else {
      var parziale = pivaCalcola(cifre);
      esito.tabella = parziale.righe;
      esito.somma = parziale.somma;
      esito.resto = parziale.resto;
    }
    if (lunghezza === 11) esito.controllo = cifre.charAt(10);
    if (lunghezza < 11) {
      esito.motivi.push('La partita IVA ha 11 cifre (10 di dati + 1 di controllo); qui ce ne sono ' + lunghezza + '.');
    } else if (lunghezza > 11) {
      esito.motivi.push('La partita IVA ha 11 cifre; qui ce ne sono ' + lunghezza + '.');
    }
    if (lunghezza === 11 && esito.controllo !== esito.controlloAtteso) {
      esito.motivi.push('La cifra di controllo calcolata è ' + esito.controlloAtteso + ', non ' + esito.controllo + '.');
    }
    esito.ok = lunghezza === 11 && esito.controllo === esito.controlloAtteso;
    esito.stato = esito.ok ? 'valido' : (lunghezza < 11 ? 'incompleto' : 'non-valido');
    return esito;
  }

  // ============================================================
  // Selezione per tipo
  // ============================================================

  function esegui(tipo, valore) {
    switch (tipo) {
      case 'iban': return controllaIban(valore);
      case 'cf': return controllaCodiceFiscale(valore);
      case 'carta': return controllaCarta(valore);
      case 'ean13': return controllaEan13(valore);
      case 'piva': return controllaPartitaIva(valore);
      default: throw new Error('Tipo sconosciuto: ' + tipo);
    }
  }

  var Checks = {
    esegui: esegui,
    controllaIban: controllaIban,
    controllaCodiceFiscale: controllaCodiceFiscale,
    controllaCarta: controllaCarta,
    controllaEan13: controllaEan13,
    controllaPartitaIva: controllaPartitaIva,
    cfCalcolaControllo: cfCalcolaControllo,
    luhnCifraControllo: luhnCifraControllo,
    eanCalcola: eanCalcola,
    pivaCalcola: pivaCalcola,
    ibanMod97: ibanMod97
  };

  radice.Checks = Checks;
  if (typeof module !== 'undefined' && module.exports) module.exports = Checks;
})(typeof window !== 'undefined' ? window : globalThis);
