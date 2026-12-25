/* CappyCells – przykłady. Formuły zapisane jak w pliku (po angielsku), na ekranie widać nazwy w języku użytkownika. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const CC = G.CC, t = CC.t, S = CC.silnik, Z = { t: 'waluta', d: 2 };
  /* Układa wiersze [wartość lub '=formuła', nr stylu] w plik projektu. */
  const plik = (nazwa, W, style, szer, mroz) => JSON.stringify({ rodzaj: 'CappyCells', wersja: 1, nazwa, style, arkusze: [{ nazwa: t('Arkusz1', 'Sheet1'), szer, mroz: mroz || { r: 0, c: 0 }, k: W.flatMap((w, r) => (w || []).map((q, c) => { if (q === null || q === undefined) return null; const [v, s] = Array.isArray(q) ? q : [q]; return [r, c, typeof v === 'string' && v[0] === '=' ? { f: v } : v, s]; }).filter(Boolean)) }] });
  const TY = { b: 1, k: '#9a3412' }, NA = { b: 1, t: '#9a3412', w: 'c' }, SU = { b: 1, t: '#ffedd5', o: 1, f: Z };
  CC.przyklady = [
    { n: 'Budżet wycieczki|School trip budget', o: 'Mnożenie, suma i koszt na osobę|Multiplying, sums and cost per person', f: () => plik(t('Budżet wycieczki', 'School trip budget'), [
      [[t('Budżet wycieczki klasy 7a', 'Class 7a trip budget'), 0]], [t('Liczba uczniów', 'Number of pupils'), [24, 4]], [], [t('Wydatek', 'Item'), t('Cena', 'Price'), t('Ile', 'How many'), t('Razem', 'Total')].map(x => [x, 1]),
      ...[[t('Autokar', 'Coach'), 1850, 1], [t('Bilet do muzeum', 'Museum ticket'), 18, '=$B$2'], [t('Obiad', 'Lunch'), 32.5, '=$B$2'], [t('Przewodnik', 'Guide'), 300, 1], [t('Ubezpieczenie', 'Insurance'), 4.2, '=$B$2']].map(([a, b, c], i) => [a, [b, 2], c, [`=B${i + 5}*C${i + 5}`, 2]]),
      [[t('Razem', 'Total'), 3], ['', 3], ['', 3], ['=SUM(D5:D9)', 3]], [], [t('Koszt na ucznia', 'Cost per pupil'), ['=D10/B2', 3]], [t('Budżet na ucznia', 'Budget per pupil'), [150, 4]], [t('Czy wystarczy?', 'Is it enough?'), [`=IF(B12<=B13,"${t('tak', 'yes')}","${t('nie', 'no')}")`, 5]]
    ], [TY, NA, { f: Z }, SU, { t: '#fef9c3', o: 15 }, { b: 1, w: 'r' }], { 0: 180, 1: 110, 2: 80, 3: 120 }) },
    { n: 'Oceny z wagami|Weighted grades', o: 'Średnia ważona i warunek|Weighted average and a condition', f: () => plik(t('Oceny z wagami', 'Weighted grades'), [
      [t('Uczeń', 'Pupil'), t('Sprawdzian', 'Test'), t('Kartkówka', 'Quiz'), t('Praca domowa', 'Homework'), t('Średnia', 'Average'), t('Wynik', 'Result')].map(x => [x, 1]), [[t('Waga', 'Weight'), 2], [3, 2], [2, 2], [1, 2], ['', 2], ['', 2]],
      ...[['Ala', 5, 4, 5], ['Bartek', 3, 2, 4], ['Celina', 4, 5, 6], ['Daniel', 2, 1, 2], ['Ewa', 6, 5, 5], ['Łukasz', 3, 4, 3]].map((w, i) => [...w, [`=SUMPRODUCT($B$2:$D$2,B${i + 3}:D${i + 3})/SUM($B$2:$D$2)`, 3], [`=IF(E${i + 3}>=4.75,"${t('wyróżnienie', 'distinction')}",IF(E${i + 3}<2,"${t('do poprawy', 'needs work')}","${t('zaliczone', 'passed')}"))`, 4]]),
      [[t('Średnia klasy', 'Class average'), 5], ...['B', 'C', 'D', 'E'].map(k => [`=AVERAGE(${k}3:${k}8)`, 5]), ['', 5]]
    ], [TY, NA, { i: 1, t: '#e5e7eb' }, { f: { t: 'liczba', d: 2 } }, { w: 'c' }, { b: 1, t: '#ffedd5', o: 1, f: { t: 'liczba', d: 2 } }], { 0: 130, 1: 105, 2: 105, 3: 125, 5: 120 }, { r: 2, c: 1 }) },
    { n: 'Tabliczka mnożenia|Multiplication table', o: 'Jedna formuła skopiowana 100 razy: znak $|One formula copied 100 times: the $ sign', f: () => plik(t('Tabliczka mnożenia', 'Multiplication table'), [[['×', 1], ...Array.from({ length: 10 }, (_, i) => [i + 1, 1])], ...Array.from({ length: 10 }, (_, r) => [[r + 1, 1], ...Array.from({ length: 10 }, (_, c) => [`=$A${r + 2}*${S.nazwaKol(c + 1)}$1`, r === c ? 2 : 0])])], [{ w: 'c', o: 15 }, { ...NA, o: 15 }, { w: 'c', o: 15, b: 1, t: '#fef9c3' }], Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, 56]))) }
  ];
})(typeof globalThis !== 'undefined' ? globalThis : window);
