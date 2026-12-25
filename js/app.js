/*
 * app.js — interfaccia di "Controllo Numeri".
 * Usa Checks (js/checks.js) ed ESEMPI (js/esempi.js). Nessuna rete.
 */
(function () {
  'use strict';

  var Checks = window.Checks;
  var ESEMPI = window.ESEMPI;
  var TIPI = ['iban', 'cf', 'carta', 'ean13', 'piva'];
  var POSIZIONI_CF = [6, 7, 9, 10, 12, 13, 14];

  var ETICHETTA_CONTROLLO = {
    iban: 'Caratteri di controllo',
    cf: 'Carattere di controllo',
    carta: 'Cifra di controllo',
    ean13: 'Cifra di controllo',
    piva: 'Cifra di controllo'
  };

  // ---------- Piccoli aiuti ----------

  function byId(id) {
    return document.getElementById(id);
  }

  function esc(valore) {
    return String(valore == null ? '' : valore)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cifraSuccessiva(cifra) {
    return String((parseInt(cifra, 10) + 1) % 10);
  }

  function letteraSuccessiva(lettera) {
    return lettera === 'Z' ? 'A' : String.fromCharCode(lettera.charCodeAt(0) + 1);
  }

  function formattaIBAN(valore) {
    var pulito = String(valore || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return pulito.replace(/(.{4})/g, '$1 ').trim();
  }

  function formattaCarta(valore) {
    var cifre = String(valore || '').replace(/\D/g, '');
    return cifre.replace(/(.{4})/g, '$1 ').trim();
  }

  function formattaPerTipo(tipo, valore) {
    if (tipo === 'iban') return formattaIBAN(valore);
    if (tipo === 'carta') return formattaCarta(valore);
    return String(valore).toUpperCase();
  }

  function elementi(tipo) {
    return {
      input: byId(tipo + '-input'),
      esito: byId(tipo + '-esito'),
      calcolo: byId(tipo + '-calcolo'),
      nota: byId(tipo + '-nota')
    };
  }

  function valoreEsempio(tipo) {
    return ESEMPI.validi[tipo][0].valore;
  }

  // ---------- Pezzi di HTML per il calcolo ----------

  function passo(numero, titolo, contenuto) {
    return '<li class="passo"><span class="passo-num" aria-hidden="true">' + numero + '</span>' +
      '<div class="passo-corpo"><h3>' + esc(titolo) + '</h3>' + contenuto + '</div></li>';
  }

  function passi(elenco) {
    return '<ol class="passi">' + elenco.join('') + '</ol>';
  }

  function codice(testo) {
    return '<code class="codice-lungo">' + esc(testo) + '</code>';
  }

  function pezzo(etichetta, valore) {
    return '<span class="pezzo">' + esc(etichetta) + '<code>' + esc(valore) + '</code></span>';
  }

  function cella(html, classe) {
    return { html: html, classe: classe || '' };
  }

  function tabella(intestazioni, righe, descrizione) {
    var h = '<div class="tabella-wrap" tabindex="0" role="region" aria-label="' + esc(descrizione || 'Tabella dei calcoli') + '">' +
      '<table class="tabella"><thead><tr>';
    intestazioni.forEach(function (t) {
      h += '<th scope="col">' + esc(t) + '</th>';
    });
    h += '</tr></thead><tbody>';
    righe.forEach(function (riga) {
      var celle = riga.celle || riga;
      h += '<tr' + (riga.classe ? ' class="' + riga.classe + '"' : '') + '>';
      celle.forEach(function (corrente, indice) {
        var oggetto = typeof corrente === 'string' ? { html: corrente, classe: '' } : corrente;
        var attributo = oggetto.classe ? ' class="' + oggetto.classe + '"' : '';
        if (indice === 0) h += '<th scope="row"' + attributo + '>' + oggetto.html + '</th>';
        else h += '<td' + attributo + '>' + oggetto.html + '</td>';
      });
      h += '</tr>';
    });
    h += '</tbody></table></div>';
    return h;
  }

  // ---------- Banner dell'esito ----------

  function htmlBanner(stato, messaggi) {
    var classe, icona, titolo;
    if (stato === 'valido') {
      classe = 'ok';
      icona = '✓';
      titolo = 'Numero valido';
    } else if (stato === 'incompleto') {
      classe = 'attesa';
      icona = '…';
      titolo = 'Numero incompleto';
    } else {
      classe = 'errore';
      icona = '✗';
      titolo = 'Numero non valido';
    }
    var corpo = '<strong>' + titolo + '</strong>';
    if (messaggi.length === 1) {
      corpo += '<p>' + esc(messaggi[0]) + '</p>';
    } else if (messaggi.length > 1) {
      corpo += '<ul class="motivi">' + messaggi.map(function (m) {
        return '<li>' + esc(m) + '</li>';
      }).join('') + '</ul>';
    }
    return '<div class="banner banner-' + classe + '" role="status">' +
      '<span class="icona" aria-hidden="true">' + icona + '</span><div>' + corpo + '</div></div>';
  }

  function messaggioValido(tipo, e) {
    switch (tipo) {
      case 'iban':
        return 'Il resto del modulo 97 è 1: i caratteri di controllo corrispondono al conto.';
      case 'cf':
        return 'La somma dei 15 caratteri è ' + e.somma + '; il resto per 26 è ' + e.resto + ': la lettera di controllo «' + e.controlloAtteso + '» corrisponde.';
      case 'carta':
        return 'La somma di Luhn è ' + e.somma + ', divisibile per 10: la cifra di controllo ' + e.controllo + ' è corretta.';
      case 'ean13':
        return 'La somma pesata è ' + e.somma + '; la cifra di controllo ' + e.controllo + ' corrisponde a quella calcolata.';
      case 'piva':
        return 'La somma è ' + e.somma + '; la cifra di controllo ' + e.controllo + ' corrisponde a quella calcolata.';
      default:
        return '';
    }
  }

  function htmlControlli(tipo, e) {
    if (e.controlloAtteso == null) return '';
    var inserito = e.controllo == null ? '—' : e.controllo;
    var uguali = e.controllo != null && e.controllo === e.controlloAtteso;
    var classeInserito = e.controllo == null ? 'assente' : (uguali ? 'ok' : 'errore');
    var etichetta = ETICHETTA_CONTROLLO[tipo];
    var desinenza = tipo === 'iban' ? 'i' : (tipo === 'cf' ? 'o' : 'a');
    return '<div class="controlli-calcolati">' +
      '<div class="riquadro"><span class="etichetta">' + esc(etichetta) + ' inserit' + desinenza + '</span>' +
      '<span class="valore ' + classeInserito + '">' + esc(inserito) + '</span></div>' +
      '<div class="riquadro"><span class="etichetta">' + esc(etichetta) + ' calcolat' + desinenza + '</span>' +
      '<span class="valore ok">' + esc(e.controlloAtteso) + '</span></div>' +
      '</div>';
  }

  function disegnaEsito(tipo, e) {
    var html = '';
    if (e.stato === 'valido') html += htmlBanner('valido', [messaggioValido(tipo, e)]);
    else if (e.stato === 'incompleto') html += htmlBanner('incompleto', e.motivi);
    else html += htmlBanner('non-valido', e.motivi.length ? e.motivi : ['Il controllo non torna.']);
    html += htmlControlli(tipo, e);
    return html;
  }

  // ---------- Calcolo passo per passo: IBAN ----------

  function disegnaCalcoloIban(e) {
    if (!e.pulito) return '';
    var lista = [];

    lista.push(passo(1, 'Scrivi l\'IBAN senza spazi, in maiuscolo',
      codice(e.pulito) +
      '<p>Lunghezza: <strong>' + e.pulito.length + '</strong> caratteri' +
      (e.paese === 'IT' ? ' (un IBAN italiano ne ha 27).' : '.') + '</p>'));

    if (e.parti) {
      var pezzi = '<div class="pezzi">' +
        pezzo('Paese', e.paese) +
        pezzo('Controllo', e.controllo) +
        pezzo('CIN', e.parti.cin) +
        pezzo('ABI', e.parti.abi) +
        pezzo('CAB', e.parti.cab) +
        pezzo('Conto', e.parti.conto) +
        '</div>';
      lista.push(passo(lista.length + 1, 'Leggi la struttura dell\'IBAN italiano',
        pezzi +
        '<p>Paese (2 lettere), caratteri di controllo (2 cifre), CIN (1 lettera), ABI (5 cifre: la banca), CAB (5 cifre: la filiale), numero di conto (12 caratteri).</p>'));
    } else if (e.paese === 'IT') {
      lista.push(passo(lista.length + 1, 'Controlla la struttura italiana',
        '<p>Un IBAN italiano ha 27 caratteri: <code>IT</code> + 2 cifre di controllo + 1 lettera (CIN) + 5 cifre (ABI) + 5 cifre (CAB) + 12 caratteri (conto). Qui ce ne sono <strong>' + e.pulito.length + '</strong>.</p>'));
    } else {
      lista.push(passo(lista.length + 1, 'Paese diverso dall\'Italia',
        '<p>Questo IBAN inizia con <code>' + esc(e.paese) + '</code>: il controllo con il modulo 97 vale lo stesso, ma la struttura italiana (27 caratteri) non si applica.</p>'));
    }

    lista.push(passo(lista.length + 1, 'Sposta in fondo i primi 4 caratteri',
      codice(e.riordinato) +
      '<p>I primi 4 caratteri (<code>' + esc(e.pulito.slice(0, 4)) + '</code>: paese e controllo) passano in coda.</p>'));

    var lettere = e.lettere.map(function (l) {
      return l.lettera + ' → ' + l.numero;
    }).join(', ');
    lista.push(passo(lista.length + 1, 'Sostituisci le lettere con i numeri (A = 10, …, Z = 35)',
      codice(e.convertito) +
      (lettere ? '<p>Lettere presenti: <strong>' + esc(lettere) + '</strong>.</p>' : '<p>Non ci sono lettere da convertire.</p>')));

    var righe = e.tabella.map(function (r) {
      var carattere = r.lettera != null ? esc(r.originale) + ' (lettera)' : esc(r.originale);
      return [String(r.posizione), carattere, esc(r.cifre), cella(esc(r.calcolo), 'calcolo'), cella(String(r.resto), 'num')];
    });
    lista.push(passo(lista.length + 1, 'Dividi per 97 una cifra alla volta',
      tabella(['Pos.', 'Car.', 'Cifre', 'Calcolo', 'Resto'], righe, 'Resto del modulo 97, carattere per carattere') +
      '<p>Il numero è troppo lungo per una calcolatrice normale: si tiene solo il resto di ogni passaggio. Alla fine il resto è <strong>' + e.resto + '</strong>.</p>'));

    var finale = '<p>Un IBAN è valido solo se il resto del modulo 97 è <strong>1</strong>. Qui il resto è <strong>' + e.resto + '</strong>: ' +
      (e.resto === 1 ? 'corretto.' : 'non torna.') + '</p>';
    if (e.controlloAtteso != null) {
      finale += '<span class="formula">controllo = 98 − mod97(conto + paese + "00") = 98 − ' + e.restoAtteso + ' = ' + e.controlloAtteso + '</span>';
    }
    lista.push(passo(lista.length + 1, 'Guarda il resto e i caratteri di controllo', finale));

    return passi(lista);
  }

  // ---------- Calcolo passo per passo: codice fiscale ----------

  function disegnaCalcoloCf(e) {
    if (!e.pulito) return '';
    var lista = [];

    lista.push(passo(1, 'Scrivi il codice in maiuscolo, senza spazi',
      codice(e.pulito) +
      '<p>Lunghezza: <strong>' + e.pulito.length + '</strong> caratteri (servono 16).</p>'));

    if (e.info) {
      var info = '<div class="pezzi">' +
        pezzo('Cognome e nome', e.info.cognomeNome || '—') +
        pezzo('Anno', e.info.anno || '—') +
        pezzo('Mese', e.info.meseLetter + (e.info.meseNome ? ' = ' + e.info.meseNome : '')) +
        pezzo('Giorno', e.info.giorno != null && e.info.sesso
          ? String(e.info.giorno) + (e.info.sesso === 'F' ? ' (femmina: ' + e.info.giorno + ' + 40 = ' + (e.info.giorno + 40) + ')' : ' (maschio)')
          : '—') +
        '</div>';
      lista.push(passo(lista.length + 1, 'Leggi le prime posizioni',
        info +
        '<p>Posizioni 1–6: cognome e nome in forma codificata. 7–8: anno. 9: mese. 10–11: giorno (per le donne si aggiunge 40). 12–15: luogo di nascita.</p>'));
    }

    if (e.tabella.length) {
      var righe = e.tabella.map(function (r) {
        return [String(r.posizione), esc(r.carattere), r.dispari ? 'dispari' : 'pari', cella(String(r.valore), 'num'), cella(String(r.somma), 'num')];
      });
      lista.push(passo(lista.length + 1, 'Prendi i valori dalle tabelle dispari e pari',
        tabella(['Pos.', 'Car.', 'Posizione', 'Valore', 'Somma'], righe, 'Valori dei primi 15 caratteri del codice fiscale') +
        '<p>Posizioni dispari (1, 3, 5, …, 15): tabella dispari. Posizioni pari (2, 4, 6, …, 14): tabella pari (le cifre valgono 0–9, le lettere A = 0 … Z = 25).</p>'));

      var confronto;
      if (e.controllo != null) {
        confronto = 'Nel codice c\'è <strong>' + esc(e.controllo) + '</strong>: ' +
          (e.controllo === e.controlloAtteso ? 'corrisponde.' : 'non corrisponde.');
      } else {
        confronto = 'Manca ancora il sedicesimo carattere: quello giusto è <strong>' + e.controlloAtteso + '</strong>.';
      }
      lista.push(passo(lista.length + 1, 'Somma, dividi per 26 e trova la lettera',
        '<p>Somma dei 15 valori: <strong>' + e.somma + '</strong>.</p>' +
        '<span class="formula">' + e.somma + ' mod 26 = ' + e.resto + '<br>0 → A, 1 → B, …, ' + e.resto + ' → ' + e.controlloAtteso + '</span>' +
        '<p>La lettera di controllo calcolata è <strong>' + e.controlloAtteso + '</strong>. ' + confronto + '</p>'));
    } else {
      lista.push(passo(lista.length + 1, 'Valori dalle tabelle',
        '<p>Servono almeno 15 caratteri validi (lettere o cifre) per calcolare il carattere di controllo.</p>'));
    }

    return passi(lista);
  }

  // ---------- Calcolo passo per passo: carta (Luhn) ----------

  function disegnaCalcoloCarta(e) {
    if (!e.cifre) return '';
    var lista = [];

    lista.push(passo(1, 'Scrivi solo le cifre',
      codice(formattaCarta(e.cifre)) +
      '<p>Lunghezza: <strong>' + e.cifre.length + '</strong> cifre (di solito tra 13 e 19). L\'ultima cifra è quella di controllo.</p>'));

    if (e.tabella.length) {
      var righe = e.tabella.map(function (r) {
        var posizione = String(r.posizione) + (r.controllo ? ' (controllo)' : '');
        var raddoppia;
        if (r.controllo) raddoppia = 'no';
        else if (r.doppia) {
          raddoppia = 'sì: ' + esc(r.cifra) + '×2 = ' + r.doppio;
          if (r.doppio > 9) raddoppia += ' → ' + r.doppio + ' − 9 = ' + r.valore;
        } else raddoppia = 'no';
        return [posizione, String(r.posDaDestra), esc(r.cifra), raddoppia, cella(String(r.valore), 'num'), cella(String(r.somma), 'num')];
      });
      lista.push(passo(lista.length + 1, 'Raddoppia una cifra sì e una no, partendo da destra',
        tabella(['Pos. da sinistra', 'Pos. da destra', 'Cifra', 'Raddoppia?', 'Valore', 'Somma'], righe, 'Conto di Luhn, cifra per cifra') +
        '<p>La cifra più a destra (posizione 1 da destra) è quella di controllo e non si raddoppia. Si raddoppiano la 2ª, la 4ª, la 6ª… contando da destra. Se il doppio supera 9, si sottrae 9.</p>'));

      var contenuto = '<p>Somma di tutti i valori: <strong>' + e.somma + '</strong>.</p>' +
        '<span class="formula">' + e.somma + ' mod 10 = ' + e.resto + ' → la somma ' + (e.resto === 0 ? 'è divisibile per 10: numero valido.' : 'NON è divisibile per 10: numero sbagliato.') + '</span>';
      if (e.controlloAtteso != null) {
        contenuto += '<p>Cifra di controllo attesa, calcolata sulle prime ' + (e.cifre.length - 1) + ' cifre: ' +
          '<code>(10 − (' + e.sommaSenzaControllo + ' mod 10)) mod 10</code> = <strong>' + e.controlloAtteso + '</strong>. ' +
          'Cifra inserita: <strong>' + esc(e.controllo) + '</strong>.</p>';
      }
      lista.push(passo(lista.length + 1, 'Controlla il resto: deve essere 0', contenuto));
    } else {
      var nota = 'Servono almeno 13 cifre per vedere il conto completo di Luhn.';
      if (e.controlloAtteso != null) {
        nota = 'Servono almeno 13 cifre per il conto completo. Se l\'ultima cifra scritta è quella di controllo, quella giusta per le cifre precedenti sarebbe <strong>' + e.controlloAtteso + '</strong>.';
      }
      lista.push(passo(lista.length + 1, 'Conto di Luhn', '<p>' + nota + '</p>'));
    }

    return passi(lista);
  }

  // ---------- Calcolo passo per passo: EAN-13 ----------

  function disegnaCalcoloEan(e) {
    if (!e.cifre) return '';
    var lista = [];

    lista.push(passo(1, 'Scrivi le 13 cifre',
      codice(e.cifre) +
      '<p>Lunghezza: <strong>' + e.cifre.length + '</strong> cifre. Le prime 12 sono i dati, la tredicesima è la cifra di controllo.</p>'));

    if (e.tabella.length) {
      var righe = e.tabella.map(function (r) {
        return [String(r.posizione), esc(r.cifra), '× ' + r.peso, cella(String(r.prodotto), 'num'), cella(String(r.somma), 'num')];
      });
      lista.push(passo(lista.length + 1, 'Moltiplica le prime 12 cifre per i pesi 1 e 3',
        tabella(['Pos.', 'Cifra', 'Peso', 'Prodotto', 'Somma'], righe, 'Pesi 1 e 3 applicati ai dati dell\'EAN-13') +
        '<p>I pesi si alternano: <strong>1</strong> sulla prima cifra, <strong>3</strong> sulla seconda, <strong>1</strong> sulla terza, <strong>3</strong> sulla quarta, e così via fino alla dodicesima.</p>'));
    }

    if (e.controlloAtteso != null) {
      var contenuto = '<p>Somma pesata delle 12 cifre: <strong>' + e.somma + '</strong>.</p>' +
        '<span class="formula">(10 − (' + e.somma + ' mod 10)) mod 10 = (10 − ' + e.resto + ') mod 10 = ' + e.controlloAtteso + '</span>';
      if (e.controllo != null) {
        contenuto += '<p>Cifra di controllo inserita: <strong>' + esc(e.controllo) + '</strong>. Calcolata: <strong>' + e.controlloAtteso + '</strong>: ' +
          (e.controllo === e.controlloAtteso ? 'corrisponde.' : 'non corrisponde.') + '</p>';
      } else if (e.cifre.length === 12) {
        contenuto += '<p>Manca la tredicesima cifra: quella giusta è <strong>' + e.controlloAtteso + '</strong>.</p>';
      }
      lista.push(passo(lista.length + 1, 'Calcola la cifra di controllo', contenuto));
    } else {
      lista.push(passo(lista.length + 1, 'Ancora poche cifre',
        '<p>Servono 12 cifre di dati per calcolare la cifra di controllo. Ne mancano <strong>' + Math.max(0, 12 - e.cifre.length) + '</strong>.</p>'));
    }

    return passi(lista);
  }

  // ---------- Calcolo passo per passo: partita IVA ----------

  function disegnaCalcoloPiva(e) {
    if (!e.cifre) return '';
    var lista = [];

    lista.push(passo(1, 'Scrivi le 11 cifre',
      codice(e.cifre) +
      '<p>Lunghezza: <strong>' + e.cifre.length + '</strong> cifre. Le prime 10 sono i dati, l\'undicesima è la cifra di controllo.</p>'));

    if (e.tabella.length) {
      var righe = e.tabella.map(function (r) {
        var calcolo;
        if (r.dispari) calcolo = '= ' + r.valore;
        else if (r.doppio > 9) calcolo = '2×' + r.cifra + ' = ' + r.doppio + ' → −9 = ' + r.valore;
        else calcolo = '2×' + r.cifra + ' = ' + r.doppio;
        return [String(r.posizione), esc(r.cifra), r.dispari ? 'dispari' : 'pari', cella(esc(calcolo), 'calcolo'), cella(String(r.valore), 'num'), cella(String(r.somma), 'num')];
      });
      lista.push(passo(lista.length + 1, 'Posizioni dispari e pari',
        tabella(['Pos.', 'Cifra', 'Posizione', 'Calcolo', 'Valore', 'Somma'], righe, 'Calcolo della cifra di controllo della partita IVA') +
        '<p>Posizioni dispari (1, 3, 5, 7, 9): la cifra si somma com\'è. Posizioni pari (2, 4, 6, 8, 10): la cifra si raddoppia; se il doppio supera 9, si sottrae 9.</p>'));
    }

    if (e.controlloAtteso != null) {
      var contenuto = '<p>Somma dei 10 valori: <strong>' + e.somma + '</strong>.</p>' +
        '<span class="formula">(10 − (' + e.somma + ' mod 10)) mod 10 = (10 − ' + e.resto + ') mod 10 = ' + e.controlloAtteso + '</span>';
      if (e.controllo != null) {
        contenuto += '<p>Cifra di controllo inserita: <strong>' + esc(e.controllo) + '</strong>. Calcolata: <strong>' + e.controlloAtteso + '</strong>: ' +
          (e.controllo === e.controlloAtteso ? 'corrisponde.' : 'non corrisponde.') + '</p>';
      } else if (e.cifre.length === 10) {
        contenuto += '<p>Manca l\'undicesima cifra: quella giusta è <strong>' + e.controlloAtteso + '</strong>.</p>';
      }
      lista.push(passo(lista.length + 1, 'Calcola la cifra di controllo', contenuto));
    } else {
      lista.push(passo(lista.length + 1, 'Ancora poche cifre',
        '<p>Servono 10 cifre di dati per calcolare la cifra di controllo. Ne mancano <strong>' + Math.max(0, 10 - e.cifre.length) + '</strong>.</p>'));
    }

    return passi(lista);
  }

  function disegnaCalcolo(tipo, e) {
    switch (tipo) {
      case 'iban': return disegnaCalcoloIban(e);
      case 'cf': return disegnaCalcoloCf(e);
      case 'carta': return disegnaCalcoloCarta(e);
      case 'ean13': return disegnaCalcoloEan(e);
      case 'piva': return disegnaCalcoloPiva(e);
      default: return '';
    }
  }

  function aggiorna(tipo) {
    var el = elementi(tipo);
    var esito = Checks.esegui(tipo, el.input.value);
    el.esito.innerHTML = disegnaEsito(tipo, esito);
    el.calcolo.innerHTML = disegnaCalcolo(tipo, esito);
  }

  // ---------- Esempi, "rompi il numero", svuota ----------

  function impostaValore(tipo, valore) {
    var el = elementi(tipo);
    el.input.value = formattaPerTipo(tipo, valore);
    el.nota.textContent = '';
    aggiorna(tipo);
  }

  function rompiPayload(tipo, base) {
    var pulito, cifre, i, prima, dopo;
    if (tipo === 'iban') {
      pulito = base.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (pulito.length < 6) return null;
      i = 5 + Math.floor(Math.random() * (pulito.length - 5));
      prima = pulito.charAt(i);
      dopo = /[0-9]/.test(prima) ? cifraSuccessiva(prima) : letteraSuccessiva(prima);
      return { valore: pulito.slice(0, i) + dopo + pulito.slice(i + 1), posizione: i + 1, prima: prima, dopo: dopo };
    }
    if (tipo === 'cf') {
      pulito = base.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (pulito.length !== 16) return null;
      i = POSIZIONI_CF[Math.floor(Math.random() * POSIZIONI_CF.length)];
      prima = pulito.charAt(i);
      dopo = cifraSuccessiva(prima);
      return { valore: pulito.slice(0, i) + dopo + pulito.slice(i + 1), posizione: i + 1, prima: prima, dopo: dopo };
    }
    if (tipo === 'carta' || tipo === 'ean13' || tipo === 'piva') {
      cifre = base.replace(/\D/g, '');
      if (tipo === 'carta' && (cifre.length < 13 || cifre.length > 19)) return null;
      if (tipo === 'ean13' && cifre.length !== 13) return null;
      if (tipo === 'piva' && cifre.length !== 11) return null;
      var ultimo = tipo === 'carta' ? cifre.length - 2 : (tipo === 'ean13' ? 11 : 9);
      i = Math.floor(Math.random() * (ultimo + 1));
      prima = cifre.charAt(i);
      dopo = cifraSuccessiva(prima);
      return { valore: cifre.slice(0, i) + dopo + cifre.slice(i + 1), posizione: i + 1, prima: prima, dopo: dopo };
    }
    return null;
  }

  function rompiControllo(tipo, base) {
    var pulito, cifre, i, prima, dopo, risultato, esito;
    for (var tentativo = 0; tentativo < 30; tentativo++) {
      risultato = null;
      if (tipo === 'iban') {
        pulito = base.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (pulito.length < 4) return null;
        i = 2 + Math.floor(Math.random() * 2);
        prima = pulito.charAt(i);
        dopo = cifraSuccessiva(prima);
        risultato = { valore: pulito.slice(0, i) + dopo + pulito.slice(i + 1), posizione: i + 1, prima: prima, dopo: dopo };
      } else if (tipo === 'cf') {
        pulito = base.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (pulito.length !== 16) return null;
        prima = pulito.charAt(15);
        dopo = letteraSuccessiva(prima);
        risultato = { valore: pulito.slice(0, 15) + dopo, posizione: 16, prima: prima, dopo: dopo };
      } else {
        cifre = base.replace(/\D/g, '');
        if (cifre.length < 2) return null;
        prima = cifre.charAt(cifre.length - 1);
        dopo = cifraSuccessiva(prima);
        risultato = { valore: cifre.slice(0, -1) + dopo, posizione: cifre.length, prima: prima, dopo: dopo };
      }
      esito = Checks.esegui(tipo, risultato.valore);
      if (!esito.ok && esito.stato === 'non-valido') return risultato;
    }
    return null;
  }

  function rompi(tipo) {
    var el = elementi(tipo);
    var esitoIniziale = Checks.esegui(tipo, el.input.value);
    var base = el.input.value;
    var prefisso = '';
    if (!esitoIniziale.ok) {
      base = valoreEsempio(tipo);
      prefisso = 'Il numero scritto non era valido: ho caricato l\'esempio valido e poi ';
    }
    var risultato = null;
    for (var tentativo = 0; tentativo < 40 && !risultato; tentativo++) {
      var candidato = rompiPayload(tipo, base);
      if (!candidato) break;
      var esito = Checks.esegui(tipo, candidato.valore);
      if (!esito.ok && esito.stato === 'non-valido') risultato = candidato;
    }
    if (!risultato) risultato = rompiControllo(tipo, base);
    if (!risultato) {
      el.nota.textContent = 'Non riesco a rompere questo numero: scrivine uno completo e riprova.';
      return;
    }
    el.input.value = formattaPerTipo(tipo, risultato.valore);
    el.nota.textContent = prefisso + 'ho cambiato il carattere in posizione ' + risultato.posizione +
      ' (contando da 1, senza spazi) da «' + risultato.prima + '» a «' + risultato.dopo + '».';
    aggiorna(tipo);
  }

  // ---------- Esempi e verifica automatica ----------

  function cardEsempio(tipo, esempio, lista, indice) {
    var e = Checks.esegui(tipo, esempio.valore);
    var attesoValido = lista === 'validi';
    var giusto = attesoValido ? (e.stato === 'valido') : (e.stato === 'non-valido');
    var testoStato;
    if (attesoValido) {
      testoStato = giusto ? 'Controllo: valido ✓' : 'Controllo: ' + e.stato + ' ✗ (dovrebbe essere valido)';
    } else {
      testoStato = giusto ? 'Controllo: riconosciuto come non valido ✓' : 'Controllo: ' + e.stato + ' ✗ (dovrebbe essere non valido)';
    }
    return '<article class="esempio-card">' +
      '<span class="esempio-tipo">' + esc(ESEMPI.etichette[tipo]) + '</span>' +
      '<div class="esempio-valore">' + esc(formattaPerTipo(tipo, esempio.valore)) + '</div>' +
      '<p class="esempio-nota">' + esc(esempio.nota) + '</p>' +
      '<span class="esempio-stato ' + (giusto ? 'stato-ok' : 'stato-errore') + '">' + esc(testoStato) + '</span>' +
      '<button type="button" class="btn btn-primario btn-piccolo" data-azione="prova" data-lista="' + lista + '" data-tipo="' + tipo + '" data-indice="' + indice + '">Apri e prova</button>' +
      '</article>';
  }

  function disegnaEsempi() {
    var htmlValidi = '';
    var htmlSbagliati = '';
    TIPI.forEach(function (tipo) {
      ESEMPI.validi[tipo].forEach(function (esempio, indice) {
        htmlValidi += cardEsempio(tipo, esempio, 'validi', indice);
      });
      ESEMPI.sbagliati[tipo].forEach(function (esempio, indice) {
        htmlSbagliati += cardEsempio(tipo, esempio, 'sbagliati', indice);
      });
    });
    byId('lista-validi').innerHTML = htmlValidi;
    byId('lista-sbagliati').innerHTML = htmlSbagliati;
  }

  function eseguiVerifica() {
    var righe = [];
    var falliti = [];
    var totale = 0;
    var validi = 0;
    var sbagliati = 0;
    TIPI.forEach(function (tipo) {
      ['validi', 'sbagliati'].forEach(function (lista) {
        ESEMPI[lista][tipo].forEach(function (esempio) {
          var e = Checks.esegui(tipo, esempio.valore);
          var attesoValido = lista === 'validi';
          var passa = attesoValido ? (e.stato === 'valido' && e.ok === true) : (e.stato === 'non-valido' && e.ok === false);
          totale++;
          if (attesoValido) validi++; else sbagliati++;
          if (!passa) {
            falliti.push(ESEMPI.etichette[tipo] + ' ' + esempio.valore + ': atteso ' + (attesoValido ? 'valido' : 'non valido') + ', ottenuto ' + e.stato);
          }
          righe.push({
            classe: passa ? '' : 'riga-errore',
            celle: [
              esc(ESEMPI.etichette[tipo]),
              cella(esc(esempio.valore), 'num'),
              attesoValido ? 'valido' : 'non valido',
              esc(e.stato),
              passa ? '✓ passa' : '✗ non passa'
            ]
          });
        });
      });
    });

    var riepilogo;
    if (falliti.length === 0) {
      riepilogo = '<div class="riepilogo-verifica tutto-ok" role="status"><span aria-hidden="true">✓</span>' +
        '<span>Tutti i ' + totale + ' controlli tornano: i ' + validi + ' numeri validi risultano validi e i ' + sbagliati + ' numeri sbagliati risultano non validi.</span></div>';
    } else {
      riepilogo = '<div class="riepilogo-verifica problema" role="status"><span aria-hidden="true">✗</span>' +
        '<span>' + falliti.length + ' controlli su ' + totale + ' non tornano: ' + esc(falliti.join('; ')) + '</span></div>';
    }
    byId('esito-verifica').innerHTML = riepilogo +
      tabella(['Tipo', 'Numero', 'Atteso', 'Calcolato', 'Verifica'], righe, 'Risultati della verifica automatica degli esempi');
  }

  // ---------- Schede ----------

  var schedeButtons = Array.prototype.slice.call(document.querySelectorAll('.scheda-btn'));
  var pannelli = Array.prototype.slice.call(document.querySelectorAll('.pannello'));

  function attivaScheda(nome, aggiornaHash) {
    if (!byId('pannello-' + nome)) nome = 'iban';
    schedeButtons.forEach(function (bottone) {
      var attiva = bottone.getAttribute('data-pannello') === nome;
      bottone.classList.toggle('attiva', attiva);
      bottone.setAttribute('aria-selected', attiva ? 'true' : 'false');
      bottone.tabIndex = attiva ? 0 : -1;
    });
    pannelli.forEach(function (pannello) {
      if (pannello.getAttribute('data-pannello') === nome) pannello.removeAttribute('hidden');
      else pannello.setAttribute('hidden', '');
    });
    if (aggiornaHash !== false) {
      try {
        history.replaceState(null, '', '#' + nome);
      } catch (errore) {
        /* Alcuni browser non permettono history su file://: la scheda si apre lo stesso. */
      }
    }
  }

  // ---------- Eventi ----------

  document.addEventListener('click', function (evento) {
    var bersaglio = evento.target;
    var bottone = bersaglio && bersaglio.closest ? bersaglio.closest('button[data-azione]') : null;
    if (!bottone) return;
    var azione = bottone.getAttribute('data-azione');
    var tipo = bottone.getAttribute('data-tipo');
    if (azione === 'esempio' && tipo) {
      impostaValore(tipo, valoreEsempio(tipo));
    } else if (azione === 'rompi' && tipo) {
      rompi(tipo);
    } else if (azione === 'pulisci' && tipo) {
      var el = elementi(tipo);
      el.input.value = '';
      el.nota.textContent = '';
      aggiorna(tipo);
    } else if (azione === 'prova' && tipo) {
      var lista = bottone.getAttribute('data-lista');
      var indice = parseInt(bottone.getAttribute('data-indice'), 10);
      var esempio = ESEMPI[lista] && ESEMPI[lista][tipo] ? ESEMPI[lista][tipo][indice] : null;
      if (esempio) {
        impostaValore(tipo, esempio.valore);
        attivaScheda(tipo);
        var nav = byId('schede');
        if (nav && nav.scrollIntoView) nav.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (azione === 'verifica') {
      eseguiVerifica();
    }
  });

  window.addEventListener('hashchange', function () {
    var nome = (window.location.hash || '').replace('#', '');
    attivaScheda(nome, false);
  });

  function avvia() {
    // Schede: clic e tastiera (frecce, Home, End)
    schedeButtons.forEach(function (bottone) {
      bottone.addEventListener('click', function () {
        attivaScheda(bottone.getAttribute('data-pannello'));
      });
    });
    var tablist = document.querySelector('[role="tablist"]');
    if (tablist) {
      tablist.addEventListener('keydown', function (evento) {
        var corrente = -1;
        schedeButtons.forEach(function (b, i) {
          if (b.classList.contains('attiva')) corrente = i;
        });
        var prossimo = -1;
        if (evento.key === 'ArrowRight') prossimo = (corrente + 1) % schedeButtons.length;
        else if (evento.key === 'ArrowLeft') prossimo = (corrente - 1 + schedeButtons.length) % schedeButtons.length;
        else if (evento.key === 'Home') prossimo = 0;
        else if (evento.key === 'End') prossimo = schedeButtons.length - 1;
        if (prossimo >= 0) {
          evento.preventDefault();
          schedeButtons[prossimo].focus();
          attivaScheda(schedeButtons[prossimo].getAttribute('data-pannello'));
        }
      });
    }

    // Esempi e verifica
    disegnaEsempi();
    eseguiVerifica();

    // Ogni sezione parte con il suo esempio valido, già calcolato
    TIPI.forEach(function (tipo) {
      var el = elementi(tipo);
      impostaValore(tipo, valoreEsempio(tipo));
      el.input.addEventListener('input', function () {
        el.nota.textContent = '';
        aggiorna(tipo);
      });
      el.input.addEventListener('blur', function () {
        if (tipo === 'iban') {
          if (/^[A-Za-z0-9\s]*$/.test(el.input.value)) el.input.value = formattaIBAN(el.input.value);
          else el.input.value = el.input.value.toUpperCase();
        } else if (tipo === 'carta') {
          if (/^[0-9\s\-\.]*$/.test(el.input.value)) el.input.value = formattaCarta(el.input.value);
        } else if (tipo === 'cf') {
          el.input.value = el.input.value.toUpperCase().replace(/\s+/g, '');
        } else {
          el.input.value = el.input.value.trim();
        }
        aggiorna(tipo);
      });
    });

    var iniziale = (window.location.hash || '').replace('#', '');
    attivaScheda(iniziale || 'iban', false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
  else avvia();
})();
