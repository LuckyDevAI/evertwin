# Riferimento: guida ScrapingBee

Fonte scelta dall’utente: https://www.scrapingbee.com/blog/web-scraping-101-with-python/

Titolo: *Python Web Scraping Tutorial for 2026 with Examples & Best Practices*.
Autore: Kevin Sahin. Aggiornamento dichiarato dalla pagina: 28 maggio 2026.
Lettura: 9 novembre 2026. Sintesi originale, non copia dell’articolo.

## Contenuto effettivamente trattato

| Necessità | Tecnica mostrata |
| --- | --- |
| HTML statico | `requests.get`, timeout, `raise_for_status`, parsing Beautiful Soup con `lxml` |
| Selezione | CSS con `select`/`select_one`, attributi `.get`, `get_text(" ", strip=True)` |
| URL relativi | `urllib.parse.urljoin` |
| Contenuti JavaScript | Playwright, Chromium headless, attesa di un selettore, estrazione con locator |
| Crawling | Scrapy, callback e link «next», ritardo e concorrenza per dominio |
| Riuso connessioni | `requests.Session` e adapter per retry |
| Dati | dataclass, dizionari/liste, pandas, CSV, JSON, JSONL, SQLite |
| Provenienza | URL, titolo, data di raccolta e Markdown per documenti |

La demo HTML estrae cinque notizie Hacker News. La demo Playwright legge cinque citazioni da una pagina JavaScript. Lo spider Scrapy estrae titolo, prezzo, disponibilità, rating e URL da Books to Scrape, con limite di tre pagine, ritardo di un secondo e due richieste concorrenti per dominio. Questi valori sono esempi didattici, non limiti universali.

La fonte mostra un timeout Requests `(5, 15)` e retry `total=3`, `backoff_factor=1`, limitati ai GET e agli status `429, 500, 502, 503, 504`. Non adottare automaticamente quel retry del 429: prima rispettare `Retry-After` e i limiti del sito; se il blocco si ripete, fermarsi.

## Esempio minimo illustrativo

Adattare URL, selettori e campi a un sito autorizzato. Non eseguire su destinazioni arbitrarie.

```python
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

def fetch_records(url: str) -> list[dict]:
    response = requests.get(url, timeout=(5, 15))
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "lxml")
    records = []
    for item in soup.select("article"):
        link = item.select_one("h2 a")
        if link is None:
            continue
        href = link.get("href")
        if not isinstance(href, str) or not href.strip():
            continue
        records.append({
            "title": link.get_text(" ", strip=True),
            "url": urljoin(response.url, href),
        })
    return records
```

È un esempio originale di lettura e parsing, non uno scraper completo: mancano policy sul dominio/redirect, log, schema richiesto e verifica di completezza.

## Limiti della guida

- XPath è menzionato, non spiegato né dimostrato. `lxml` è usato come parser Beautiful Soup, non come API XPath.
- Login, cookie, CSRF e OAuth non sono implementati. Lo stato autenticato è solo citato come possibile motivo per usare un browser.
- Click, scroll, «Load more» e form sono casi d’uso citati; la demo non implementa paginazione dinamica.
- Selenium è citato come alternativa, senza codice.
- La sezione commerciale descrive ScrapingBee e costi/crediti: non rende il servizio necessario e non ne autorizza l’attivazione.
- Gli esempi dell’articolo non sono stati eseguiti durante la lettura: verificarli prima di considerarli compatibili con librerie e siti attuali.

## Valutazioni critiche aggiunte alla sintesi

Questi accorgimenti derivano dalla revisione degli esempi, non vanno attribuiti alla fonte:

- Il primo intero trovato da una regex non è un parser generico di prezzi, decimali o numeri localizzati.
- Un numero mancante non equivale a zero: mantenere `None`/null o un errore di validazione.
- Un link senza `href` non deve diventare artificiosamente la homepage tramite `urljoin`.
- Attendere il primo elemento Playwright non prova che una lista progressiva sia completa.
- Scrapy `-O` e SQLite `if_exists="replace"` sovrascrivono risultati: non usarli senza consenso sui dati esistenti.
- Convertire un DataFrame intero in JSONL non crea una pipeline a memoria limitata.
- Lo snippet screenshot omette timeout e controllo HTTP durante il download: aggiungerli se si adatta l’esempio.
- Un timeout Requests connessione/lettura non è una scadenza globale di tutta la raccolta: limitare anche durata e numero di richieste.

## Compliance riportata dalla fonte

Preferire API ufficiali se adeguate; verificare condizioni d’uso, `robots.txt`, licenze e finalità. `robots.txt` non concede da solo diritto di accesso o riutilizzo. Minimizzare i dati, considerare privacy e copyright e non aggirare accessi riservati, paywall o CAPTCHA. Fermarsi su 403/429 ripetuti. Non disabilitare la verifica TLS; la guida non propone `verify=False`. Queste indicazioni non sostituiscono una valutazione legale.