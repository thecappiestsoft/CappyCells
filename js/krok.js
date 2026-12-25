/* CappyCells – „Jak to policzono”: formuła rozpisana na kolejne działania. Działa też w Node. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const CC = G.CC, S = CC.silnik, t = CC.t, K = CC.krok = {}, MAXK = 40;
  const wart = v => S.jestB(v) ? S.kod(v) : typeof v === 'string' ? `"${v}"` : v === null ? t('(pusta)', '(empty)') : S.naTekst(typeof v === 'number' ? Number(v.toPrecision(12)) : v);
  const ark = n => n.sh === null ? '' : S.nazwaArk(n.sh) + '!', gdzie = n => ark(n) + (n.k === 'ref' ? S.adres(n.r, n.c) : n.cale ? S.nazwaKol(n.c0) + ':' + S.nazwaKol(n.c1) : S.adres(n.r0, n.c0) + ':' + S.adres(n.r1, n.c1)), ZN = { '*': '×', '/': ':', '-': '−', '<=': '≤', '>=': '≥', '<>': '≠' };
  /* rozpisz(skoroszyt, arkusz, r, c) → { kroki: [{ zapis, opis, wynik, blad, zakresy }], wynik }; null, gdy w komórce nie ma formuły. */
  K.rozpisz = (sk, a, r, c) => {
    const kom = a.K[c][r]; if (!kom || !kom.f) return null; const d = S.drzewo(kom.f), kroki = []; sk.pamiec = sk.pamiec || new Map(); sk.teraz = sk.teraz || new Date();
    const licz = n => { try { return sk.oblicz(n, a, r, c); } catch (e) { if (!S.jestB(e)) throw e; return e; } }, sep = t('; ', ', ');
    const dodaj = (zapis, wynik, opis, zakresy) => { if (kroki.length < MAXK) kroki.push({ zapis, opis: opis || '', wynik: wart(wynik), blad: S.jestB(wynik) ? S.opis(wynik) : '', zakresy: zakresy || [] }); return wart(wynik); };
    /* Zwraca zapis węzła po policzeniu jego części. */
    const idz = n => {
      if (n.k === 'val') return n.brak ? '' : wart(n.v); if (n.k === 'ref') return dodaj(gdzie(n), licz(n), t('wartość z komórki', 'value from the cell'), [n]); if (n.k === 'rng') return gdzie(n); if (n.k === 'zly') return t('#ADR!', '#REF!'); if (n.k === 'nieznana') return dodaj(n.n, licz(n));
      if (n.k === 'naw') return idz(n.a); if (n.k === 'neg') return dodaj('−' + naw(n.a), licz(n)); if (n.k === 'pct') { const z = idz(n.a) + '%'; return dodaj(z, licz(n)); }
      if (n.k === 'bin') { const x = naw(n.a), y = naw(n.b), v = licz(n); return dodaj(`${x} ${ZN[n.o] || n.o} ${y}`, v); }
      if (n.k !== 'fn') return ''; const F = S.FN[n.f], nazwa = S.nazwaF(n.f), zak = n.a.filter(q => q.k === 'rng');
      if (n.f === 'IF') { const w = idz(n.a[0]), v = licz(n.a[0]); if (S.jestB(v)) return dodaj(`${nazwa}(${w}${sep}…)`, licz(n)); let p; try { p = S.naLogike(v); } catch { return dodaj(`${nazwa}(${w}${sep}…)`, licz(n)); } const q = p ? n.a[1] : n.a[2], g = q ? idz(q) : wart(false); return dodaj(`${nazwa}(${w}${sep}…)`, licz(n), t(p ? 'warunek spełniony, więc liczy się druga część: ' : 'warunek niespełniony, więc liczy się trzecia część: ', p ? 'the condition is true, so the second part counts: ' : 'the condition is false, so the third part counts: ') + g); }
      if (n.f === 'IFERROR') { const w = idz(n.a[0]), b = S.jestB(licz(n.a[0])); if (b) idz(n.a[1]); return dodaj(`${nazwa}(${w}${sep}…)`, licz(n), b ? t('był błąd, więc liczy się druga część', 'there was an error, so the second part counts') : t('nie było błędu', 'there was no error')); }
      const A = F.osobno && n.a.some(maZ) || n.f === 'SUMPRODUCT' ? n.a.map(q => pisz(q)) : n.a.map(idz); return dodaj(`${nazwa}(${A.join(sep)})`, licz(n), opisF(n, zak), zak);
    };
    const maZ = n => n.k === 'rng' || (Array.isArray(n.a) ? S.FN[n.f].osobno && n.a.some(maZ) : !!n.a && maZ(n.a)) || !!n.b && maZ(n.b), naw = n => { const s = idz(n); return /^−/.test(s) || /^-/.test(s) ? `(${s})` : s; };
    const pisz = n => n.k === 'val' ? n.brak ? '' : wart(n.v) : n.k === 'ref' || n.k === 'rng' ? gdzie(n) : n.k === 'naw' ? `(${pisz(n.a)})` : n.k === 'neg' ? '−' + pisz(n.a) : n.k === 'pct' ? pisz(n.a) + '%' : n.k === 'bin' ? `${pisz(n.a)} ${ZN[n.o] || n.o} ${pisz(n.b)}` : n.k === 'fn' ? `${S.nazwaF(n.f)}(${n.a.map(pisz).join(sep)})` : '#';
    /* Przy krótkich zakresach pokazuje same liczby, przy długich ile ich jest. */
    const opisF = (n, zak) => {
      if (n.f === 'SUMPRODUCT' && zak.length === n.a.length && zak.length > 1) { const W = zak.map(z => { const b = z.sh === null ? a : sk.arkusz(z.sh), L = []; if (b && (z.r1 - z.r0 + 1) * (z.c1 - z.c0 + 1) <= 8) for (let y = z.r0; y <= z.r1; y++) for (let x = z.c0; x <= z.c1; x++) { const v = b.V[x][y]; L.push(typeof v === 'number' ? v : 0); } return L; }); if (W[0].length && W.every(w => w.length === W[0].length)) return W[0].map((_, i) => W.map(w => wart(w[i])).join(' × ')).join(' + '); }
      const op = S.FN[n.f].opis.split('|')[CC.lang === 'en' ? 1 : 0]; if (zak.length !== 1 || !['SUM', 'AVERAGE', 'MIN', 'MAX', 'COUNT', 'PRODUCT', 'MEDIAN', 'STDEV', 'STDEVP'].includes(n.f)) return op;
      const z = zak[0], b = z.sh === null ? a : sk.arkusz(z.sh), L = []; if (!b) return op; let inne = 0; for (let x = z.c0; x <= z.c1; x++) { const V = b.V[x], k = Math.min(z.r1, V.length - 1); for (let y = z.r0; y <= k; y++) { const v = V[y]; if (typeof v === 'number') L.push(v); else if (v !== null && v !== undefined && v !== '') inne++; } }
      const lista = L.length && L.length <= 8 ? L.map(v => wart(v)).join(n.f === 'SUM' || n.f === 'AVERAGE' ? ' + ' : n.f === 'PRODUCT' ? ' × ' : sep) : ''; let s = n.f === 'AVERAGE' && lista ? `(${lista}) : ${L.length}` : lista || t(`liczb w zakresie: ${L.length}`, `numbers in the range: ${L.length}`); if (inne) s += t(`; pominięto komórek z tekstem: ${inne}`, `; text cells skipped: ${inne}`); return s;
    };
    const w = idz(d); if (!kroki.length) dodaj(d.k === 'blad' ? kom.f : w, licz(d)); const v = sk.wynik(a, r, c); return { kroki, wynik: wart(v), pelne: kroki.length < MAXK };
  };
  /* Funkcje użyte w formule, bez powtórzeń. */
  K.funkcje = f => { const L = []; const idz = n => { if (!n) return; if (n.k === 'fn' && !L.includes(n.f)) L.push(n.f); if (Array.isArray(n.a)) n.a.forEach(idz); else if (n.a) idz(n.a); if (n.b) idz(n.b); }; idz(S.drzewo(f)); return L; };
})(typeof globalThis !== 'undefined' ? globalThis : window);
