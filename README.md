# CappyCells

Arkusz kalkulacyjny dla szkoły. Działa w przeglądarce, bez konta i bez internetu: otwórz `dist/CappyCells.html` (jeden plik) albo `index.html`. Po zmianach w kodzie: `node tools/bundle.js`.

**Stan: w budowie, nieopublikowane.** Gotowe: arkusz, wykresy, filtr, tabela przestawna, reguły kolorów, CSV i druk. W planie: XLSX i ODS.

- 109 funkcji z polskimi i angielskimi nazwami; przyjmuje też nazwy z LibreOffice, np. `MAKS`.
- Cztery układy ekranu do wyboru: pasek u góry (domyślny), pasek na dole, karty, klasyczny. Mechanizm (`js/uklady.js`, `css/uklady.css`) jest wspólny dla serii Cappy.
- „Jak to policzono?” rozpisuje formułę na kolejne działania.
- „Excel / LibreOffice” pokazuje, gdzie jest to samo polecenie i jak zapisać tę samą formułę w obu programach.
- Cała obsługa z klawiatury, kolory tekstu poprawiane do kontrastu co najmniej 4,5:1.

## Testy

    node tools/test.js
    python tools/test_przegladarka.py
    python tools/test_uklady.py
    python tools/porownaj.py

Ostatni test porównuje 299 formuł z LibreOffice. 11 różnic jest celowych: w tych miejscach CappyCells działa jak Excel (np. rodzaj błędu przy `PIERWIASTEK(-1)`) albo używa polskich znaków w wyniku.

## English

A spreadsheet for schools that runs in the browser, offline and without an account. Work in progress, not published yet.

Licencja MIT, © 2026 CappySoft.pl
