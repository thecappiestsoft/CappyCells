# CappyCells

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CappyCells na CappySoft.pl](https://cappysoft.pl/2026/12/26/cappycells/)

Arkusz kalkulacyjny dla szkoły. Działa w przeglądarce, bez konta i bez internetu: otwórz `dist/CappyCells.html` (jeden plik) albo `index.html`. Po zmianach w kodzie: `node tools/bundle.js`.

**Aplikacja:** https://app.cappysoft.pl/CappyCells/ · **Cały zbiór:** https://app.cappysoft.pl/CappyOffice/

Zawiera: arkusz, wykresy, filtr, tabela przestawna, reguły kolorów, pliki XLSX, ODS i CSV, druk. Zapisane pliki sprawdzone w LibreOffice i niezależnym czytnikiem, nie w prawdziwym Excelu.

- 109 funkcji z polskimi i angielskimi nazwami; przyjmuje też nazwy z LibreOffice, np. `MAKS`.
- Cztery układy ekranu do wyboru: pasek u góry (domyślny), pasek na dole, karty, klasyczny. Mechanizm (`js/uklady.js`, `css/uklady.css`) jest wspólny dla serii Cappy.
- „Jak to policzono?” rozpisuje formułę na kolejne działania.
- „Excel / LibreOffice” pokazuje, gdzie jest to samo polecenie i jak zapisać tę samą formułę w obu programach.
- Otwiera i zapisuje XLSX i ODS: wartości, formuły, formaty, scalenia, filtr, notatki, listy wyboru, reguły kolorów, a w XLSX także wykresy. Po otwarciu obcego pliku wypisuje, czego nie przeniosła (np. makra, obrazy, nieznane funkcje). Kod: `js/pliki.js`; `js/kapi-office.js` to kopia modułu CappyOffice.
- Cała obsługa z klawiatury, kolory tekstu poprawiane do kontrastu co najmniej 4,5:1.

## Testy

    node tools/test.js
    python tools/test_przegladarka.py
    python tools/test_uklady.py
    python tools/porownaj.py
    node tools/test_pliki.js
    python tools/porownaj_pliki.py
    python tools/budowa_xlsx.py

`porownaj_pliki.py` przepuszcza zapisane pliki przez LibreOffice w obie strony. `porownaj.py` porównuje 299 formuł z LibreOffice. 11 różnic jest celowych: w tych miejscach CappyCells działa jak Excel (np. rodzaj błędu przy `PIERWIASTEK(-1)`) albo używa polskich znaków w wyniku.

## English

A spreadsheet for schools that runs in the browser, offline and without an account. Reads and writes XLSX and ODS; files were checked in LibreOffice, not in real Excel.

Licencja MIT, © 2026 CappySoft.pl

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CappyCells/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.
