/* CappyCells – funkcje arkusza z nazwami i opisami PL/EN oraz daty jak w Excelu. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const CC = G.CC, S = CC.silnik, fail = S.fail, jestB = S.jestB, D = S.data = {};

  /* ---------- daty ---------- */
  /* Dzień 1 to 1900-01-01. Excel uznaje nieistniejący 29 lutego 1900 (dzień 60) i tak samo liczymy tutaj. */
  const DZ = 864e5, P0 = Date.UTC(1899, 11, 30);
  D.nr = (y, m, d) => { const n = Math.round((Date.UTC(y, m - 1, d) - P0) / DZ); return n < 61 ? n - 1 : n; };
  D.z = n => { const q = Math.floor(n + 1e-9); if (q < 0 || q > 2958465) fail('num'); if (q === 60) return { y: 1900, m: 2, d: 29 }; if (q === 0) return { y: 1900, m: 1, d: 0 }; const x = new Date(P0 + (q < 60 ? q + 1 : q) * DZ); return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() }; };
  D.czas = n => { const s = Math.round((n - Math.floor(n)) * 86400) % 86400; return { h: Math.floor(s / 3600), min: Math.floor(s / 60) % 60, s: s % 60 }; };
  D.dt = n => ((Math.floor(n) - 1) % 7 + 7) % 7; /* 0 – niedziela */
  D.dniM = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const teraz = d => D.nr(d.getFullYear(), d.getMonth() + 1, d.getDate()) + (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400;
  /* „2026-12-25”, „25.12.2026”, „14:30” → { v, f }; null, gdy to nie data. */
  D.rozpoznaj = s => {
    s = s.trim(); let m, d = null, c = null; const [a, b] = s.split(/\s+/);
    const data = x => (m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(x)) ? [+m[1], +m[2], +m[3]] : (m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(x)) ? [+m[3], +m[2], +m[1]] : null, czas = x => (m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(x)) && +m[1] < 24 && +m[2] < 60 && +(m[3] || 0) < 60 ? (+m[1] * 3600 + +m[2] * 60 + +(m[3] || 0)) / 86400 : null;
    if (s.split(/\s+/).length > 2) return null; d = data(a); c = d ? b === undefined ? 0 : czas(b) : b === undefined ? czas(a) : null; if (c === null) return null;
    if (d) { const [y, mi, dn] = d; if (y < 1900 || mi < 1 || mi > 12 || dn < 1 || dn > D.dniM(y, mi)) return null; return { v: D.nr(y, mi, dn) + c, f: b === undefined ? 'data' : 'dataczas' }; } return { v: c, f: 'czas' };
  };
  D.zTekstu = s => { const q = typeof s === 'string' && s.length < 30 ? D.rozpoznaj(s) : null; return q ? q.v : null; };
  D.MIES = { pl: ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  D.DNI = { pl: ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };

  /* ---------- liczby ---------- */
  /* Zaokrąglanie jak na lekcji: 2,675 → 2,68, mimo że w pamięci jest 2,67499… */
  const zaokr = S.zaokr = (v, d, tryb = 'n') => { d = Math.max(-15, Math.min(15, Math.trunc(d))); const k = 10 ** Math.abs(d), q = Number((d < 0 ? Math.abs(v) / k : Math.abs(v) * k).toPrecision(15)), r = tryb === 'g' ? Math.ceil(q) : tryb === 'd' ? Math.floor(q) : Math.floor(q + .5), w = d < 0 ? r * k : r / k; return Number.isFinite(w) ? (v < 0 ? -w : w) || 0 : v; };
  const max = L => { let m = -Infinity; for (const x of L) if (x > m) m = x; return m; }, min = L => { let m = Infinity; for (const x of L) if (x < m) m = x; return m; };
  const sr = L => L.length ? S.suma(L) / L.length : fail('div', 'srednia');
  const odch = (L, p) => { if (L.length < (p ? 1 : 2)) fail('div', 'srednia'); const m = sr(L); return Math.sqrt(S.suma(L.map(x => (x - m) ** 2)) / (L.length - (p ? 0 : 1))); };
  const nwd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  const nat = (n, a) => { const v = Math.trunc(n); if (v < 0 || v > 2 ** 53) fail('num'); return v; };

  /* ---------- warunki ---------- */
  /* Dopasowanie z * i ? bez wyrażeń regularnych; ~ przed znakiem oznacza zwykły znak. */
  const wzor = p => { const o = []; for (let i = 0; i < p.length; i++) { if (p[i] === '~' && /[*?~]/.test(p[i + 1] || '')) o.push([p[++i]]); else o.push(p[i] === '*' ? '*' : p[i] === '?' ? '?' : [p[i]]); } return o; };
  const pasuje = (s, p) => { let i = 0, j = 0, st = -1, m = 0; while (i < s.length) { if (j < p.length && p[j] === '*') { st = j++; m = i; } else if (j < p.length && (p[j] === '?' || p[j][0] === s[i])) { i++; j++; } else if (st >= 0) { j = st + 1; i = ++m; } else return false; } while (p[j] === '*') j++; return j === p.length; };
  const warunek = q => {
    if (jestB(q)) throw q; if (typeof q !== 'string') { const w = q === null ? 0 : q; return v => v !== null && v !== undefined && S.rowne(v, w); }
    const m = /^(<=|>=|<>|=|<|>)?([^]*)$/.exec(q), o = m[1] || '=', x = m[2], n = S.liczba(x) ?? D.zTekstu(x);
    if (n !== null) return v => o === '<>' ? !(typeof v === 'number' && S.rowne(v, n)) : typeof v === 'number' && S.porownaj(o, v, n);
    if (o === '=' || o === '<>') { const p = wzor(x.toLowerCase()), L = { prawda: true, true: true, fałsz: false, false: false }[x.toLowerCase()]; return v => { const h = L !== undefined && typeof v === 'boolean' ? v === L : x === '' ? v === null || v === undefined || !m[1] && v === '' : typeof v === 'string' && pasuje(v.toLowerCase(), p); return o === '=' ? h : !h; }; }
    return v => typeof v === 'string' && S.porownaj(o, v, x);
  };
  const zajete = z => { let r = z.r0 - 1; for (let c = z.c0; c <= z.c1; c++) r = Math.max(r, Math.min(z.r1, z.a.V[c].length - 1)); return r; };
  /* Położenia (wiersz, kolumna względem zakresu) spełniające wszystkie warunki. */
  const spelnia = (X, pary, f, nazwa) => {
    const Z = pary.map(p => X.z(p[0], nazwa)), W = pary.map(p => warunek(X.w(p[1]))), z = Z[0], R = z.r1 - z.r0, C = z.c1 - z.c0; for (const q of Z) if (q.r1 - q.r0 !== R || q.c1 - q.c0 !== C) fail('arg', 'rozmiar');
    /* Puste komórki za danymi liczą się tylko wtedy, gdy warunek je dopuszcza. */
    const puste = W.every(w => w(null)), n = puste ? R : Math.max(...Z.map(q => zajete(q) - q.r0)); for (let i = 0; i <= n; i++) for (let j = 0; j <= C; j++) if (Z.every((q, k) => { const v = q.a.V[q.c0 + j][q.r0 + i]; return !jestB(v) && W[k](v === undefined ? null : v); })) f(i, j);
  };
  const paruj = (a, od) => { if ((a.length - od) % 2) fail('skl', 'args', ''); const P = []; for (let i = od; i < a.length; i += 2) P.push([a[i], a[i + 1]]); return P; };
  const zbierz = (X, n, pary, nazwa) => { const s = X.z(n, nazwa), L = [], p = X.z(pary[0][0], nazwa); if (nazwa.endsWith('S') && (p.r1 - p.r0 !== s.r1 - s.r0 || p.c1 - p.c0 !== s.c1 - s.c0)) fail('arg', 'rozmiar'); spelnia(X, pary, (i, j) => { const K = s.a.V[s.c0 + j], v = K && K[s.r0 + i]; if (jestB(v)) throw v; if (typeof v === 'number') L.push(v); }, nazwa); return L; };

  /* ---------- wyszukiwanie ---------- */
  /* Położenie wartości w wierszu lub kolumnie. Dokładne szukanie korzysta ze spisu, więc jest szybkie także w 10 000 wierszy. */
  const gdzie = (X, z, w, tryb, pion) => {
    if (jestB(w)) throw w; const n = pion ? zajete(z) - z.r0 + 1 : z.c1 - z.c0 + 1, g = i => { const v = pion ? z.a.V[z.c0][z.r0 + i] : z.a.V[z.c0 + i][z.r0]; return v === undefined || jestB(v) ? null : v; };
    if (w === null) w = 0;
    if (tryb === 0) {
      if (typeof w === 'string' && /[*?~]/.test(w)) { const p = wzor(w.toLowerCase()); for (let i = 0; i < n; i++) { const v = g(i); if (typeof v === 'string' && pasuje(v.toLowerCase(), p)) return i; } return -1; }
      const kl = v => typeof v === 'number' ? Number(v.toPrecision(15)) : typeof v === 'string' ? 's' + v.toLowerCase() : v, id = [z.a.id, z.r0, z.c0, n, pion].join(); let M = X.sk.pamiec.get(id); if (!M) { M = new Map(); for (let i = 0; i < n; i++) { const v = g(i); if (v !== null && !M.has(kl(v))) M.set(kl(v), i); } X.sk.pamiec.set(id, M); }
      const i = M.get(kl(w)); return i === undefined ? -1 : i;
    }
    let o = -1; for (let i = 0; i < n; i++) { const v = g(i); if (v === null || typeof v !== typeof w) continue; const d = S.porzadek(v, w); if (tryb > 0 ? d <= 0 : d >= 0) o = i; else break; } return o;
  };
  const brak = w => fail('na', 'na', `„${S.naTekst(w)}”`), wez = (z, i, j) => { const v = z.a.V[z.c0 + j][z.r0 + i]; if (jestB(v)) throw v; return v === undefined ? null : v; };

  /* ---------- tekst ---------- */
  let CP = null; const cp1250 = () => { if (!CP) { CP = {}; const d = new TextDecoder('windows-1250'); for (let i = 128; i < 256; i++) CP[d.decode(Uint8Array.of(i))] = i; } return CP; };
  const baza = (n, p, m) => { const v = Math.trunc(n); if (v < -(2 ** 39) || v >= 2 ** 39 || p === 2 && (v < -512 || v > 511)) fail('num'); let s = (v < 0 ? v + (p === 2 ? 1024 : 2 ** 40) : v).toString(p).toUpperCase(); if (m !== null && v >= 0) { if (m < s.length || m > 10) fail('num'); s = s.padStart(m, '0'); } return s; };
  const zBazy = (s, p) => { s = s.trim(); if (!(p === 2 ? /^[01]{0,10}$/ : /^[\da-f]{0,10}$/i).test(s)) fail('num'); const v = s ? parseInt(s, p) : 0; return s.length === 10 && v >= p ** 10 / 2 ? v - p ** 10 : v; };
  /* TEKST(liczba; wzór): 0,00  # ##0  0%  rrrr-mm-dd  gg:mm  dddd  mmmm */
  S.wzorem = (v, w) => {
    const pl = CC.lang !== 'en';
    if (/[rydgmhs]/i.test(w.replace(/"[^"]*"/g, '')) && !/[0#]/.test(w)) {
      const q = D.z(v), c = D.czas(v), dw = n => String(n).padStart(2, '0'), J = pl ? 'pl' : 'en'; let godz = false;
      return w.replace(/"([^"]*)"|r+|y+|m+|d+|g+|h+|s+/gi, (x, lit, poz) => { if (lit !== undefined) return lit; const z = x[0].toLowerCase(), n = x.length; if (z === 'r' || z === 'y') return n > 2 ? String(q.y) : dw(q.y % 100); if (z === 'g' || z === 'h') { godz = true; return n > 1 ? dw(c.h) : String(c.h); } if (z === 's') return n > 1 ? dw(c.s) : String(c.s); if (z === 'd') return n > 3 ? D.DNI[J][D.dt(v)] : n === 3 ? D.DNI[J][D.dt(v)].slice(0, 3) : n > 1 ? dw(q.d) : String(q.d); if (godz || /^[^a-z]*s/i.test(w.slice(poz + n))) { return n > 1 ? dw(c.min) : String(c.min); } return n > 3 ? D.MIES[J][q.m - 1] : n === 3 ? D.MIES[J][q.m - 1].slice(0, 3) : n > 1 ? dw(q.m) : String(q.m); });
    }
    const m = /[#0][#0 ,.\u00a0]*/.exec(w); if (!m) return w.replace(/"/g, ''); const cz = m[0].replace(/[ \u00a0]+$/, ''), dz = Math.max(cz.lastIndexOf('.'), pl ? cz.lastIndexOf(',') : -1), po = dz < 0 ? '' : cz.slice(dz + 1), ca = dz < 0 ? cz : cz.slice(0, dz), pr = w.includes('%');
    let s = Math.abs(zaokr(pr ? v * 100 : v, po.length)).toFixed(po.length), [a, b = ''] = s.split('.'); const minimum = (ca.match(/0/g) || []).length; a = a.replace(/^0+/, '').padStart(minimum, '0'); while (b.length && po[b.length - 1] === '#' && b.endsWith('0')) b = b.slice(0, -1);
    if (/[#0][ ,\u00a0][#0]/.test(ca)) a = a.replace(/\B(?=(\d{3})+$)/g, pl ? '\u00a0' : ','); return (v < 0 && Number(s) ? '-' : '') + w.slice(0, m.index).replace(/"/g, '') + a + (b ? (pl ? ',' : '.') + b : '') + w.slice(m.index + cz.length).replace(/"/g, '');
  };

  /* ---------- spis ---------- */
  S.DZIALY = { m: ['Matematyka', 'Maths'], s: ['Statystyka', 'Statistics'], l: ['Logika', 'Logic'], w: ['Wyszukiwanie', 'Lookup'], t: ['Tekst', 'Text'], d: ['Data i czas', 'Date and time'] };
  /* Polskie nazwy, które w LibreOffice są inne niż w Excelu (ze słownika LibreOffice). */
  const LO = { MAX: 'MAKS', COUNT: 'LICZBA', COUNTA: 'NIEPUSTE', LARGE: 'MAKS.K', AND: 'I', COLUMN: 'KOLUMNA' };
  const F = (en, pl, dz, min, max, f, dane, opis, o = {}) => S.dodajF(en, { pl, dz, min, max, f, dane, opis, ...o, lo: LO[en] || pl, inne: [...(o.inne || []), ...(LO[en] ? [LO[en]] : [])] }), W = 99;
  const l1 = f => (a, X) => f(X.n(a[0])), t1 = f => (a, X) => f(X.s(a[0]));

  F('SUM', 'SUMA', 'm', 1, W, (a, X) => S.suma(X.liczby(a)), 'zakres|range', 'Dodaje liczby.|Adds numbers.');
  F('SUMIF', 'SUMA.JEŻELI', 'm', 2, 3, (a, X) => { const z = X.z(a[0], 'SUMIF'), s = a[2] ? X.z(a[2], 'SUMIF') : z; return S.suma(zbierz(X, { k: 'rng', sh: s.a.nazwa, r0: s.r0, c0: s.c0, r1: s.r0 + z.r1 - z.r0, c1: s.c0 + z.c1 - z.c0 }, [[a[0], a[1]]], 'SUMIF')); }, 'zakres; warunek; [co dodać]|range, criterion, [sum range]', 'Dodaje tylko te liczby, przy których warunek jest spełniony, np. ">=4".|Adds only the numbers that meet a condition, e.g. ">=4".');
  F('SUMIFS', 'SUMA.WARUNKÓW', 'm', 3, W, (a, X) => S.suma(zbierz(X, a[0], paruj(a, 1), 'SUMIFS')), 'co dodać; zakres1; warunek1; …|sum range, range1, criterion1, …', 'Dodaje liczby spełniające kilka warunków naraz.|Adds the numbers that meet several conditions.');
  F('SUMPRODUCT', 'SUMA.ILOCZYNÓW', 'm', 1, W, (a, X) => { const T = a.map(n => X.tab(n)), { R, C } = T[0]; for (const q of T) if (q.R !== R || q.C !== C) fail('arg', 'rozmiar'); const L = [], w = T.length === 1 ? S.naLiczbe : v => typeof v === 'number' ? v : 0; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { let p = 1; for (const q of T) { const v = q.g(i, j); p *= typeof v === 'string' && T.length === 1 && X.jestZ(a[0]) ? 0 : w(v); } L.push(p); } return S.suma(L); }, 'zakres1; zakres2; …|range1, range2, …', 'Mnoży liczby parami i dodaje wyniki, np. cena × ilość.|Multiplies numbers in pairs and adds the results, e.g. price × quantity.');
  F('PRODUCT', 'ILOCZYN', 'm', 1, W, (a, X) => { const L = X.liczby(a); return L.length ? L.reduce((p, x) => p * x, 1) : 0; }, 'zakres|range', 'Mnoży liczby.|Multiplies numbers.');
  F('ROUND', 'ZAOKR', 'm', 2, 2, (a, X) => zaokr(X.n(a[0]), X.n(a[1])), 'liczba; miejsca|number, digits', 'Zaokrągla do podanej liczby miejsc po przecinku.|Rounds to the given number of decimal places.');
  F('ROUNDUP', 'ZAOKR.GÓRA', 'm', 2, 2, (a, X) => zaokr(X.n(a[0]), X.n(a[1]), 'g'), 'liczba; miejsca|number, digits', 'Zaokrągla w górę, dalej od zera.|Rounds up, away from zero.');
  F('ROUNDDOWN', 'ZAOKR.DÓŁ', 'm', 2, 2, (a, X) => zaokr(X.n(a[0]), X.n(a[1]), 'd'), 'liczba; miejsca|number, digits', 'Zaokrągla w dół, bliżej zera.|Rounds down, towards zero.');
  F('INT', 'ZAOKR.DO.CAŁK', 'm', 1, 1, l1(x => Math.floor(Number(x.toPrecision(15)))), 'liczba|number', 'Zaokrągla w dół do liczby całkowitej.|Rounds down to an integer.');
  F('TRUNC', 'LICZBA.CAŁK', 'm', 1, 2, (a, X) => zaokr(X.n(a[0]), a[1] ? X.n(a[1]) : 0, 'd'), 'liczba; [miejsca]|number, [digits]', 'Obcina cyfry po przecinku.|Cuts off the decimal digits.');
  F('MOD', 'MOD', 'm', 2, 2, (a, X) => { const x = X.n(a[0]), y = X.n(a[1]); return y === 0 ? fail('div') : Number((x - y * Math.floor(Number((x / y).toPrecision(15)))).toPrecision(15)); }, 'liczba; dzielnik|number, divisor', 'Reszta z dzielenia.|The remainder of a division.');
  F('QUOTIENT', 'CZ.CAŁK.DZIELENIA', 'm', 2, 2, (a, X) => { const y = X.n(a[1]); return y === 0 ? fail('div') : Math.trunc(Number((X.n(a[0]) / y).toPrecision(15))); }, 'liczba; dzielnik|number, divisor', 'Dzielenie bez reszty.|Division without the remainder.');
  F('ABS', 'MODUŁ.LICZBY', 'm', 1, 1, l1(Math.abs), 'liczba|number', 'Wartość bezwzględna.|The absolute value.');
  F('SIGN', 'ZNAK.LICZBY', 'm', 1, 1, l1(Math.sign), 'liczba|number', 'Znak liczby: 1, 0 albo −1.|The sign of a number: 1, 0 or −1.');
  F('SQRT', 'PIERWIASTEK', 'm', 1, 1, l1(x => x < 0 ? fail('num') : Math.sqrt(x)), 'liczba|number', 'Pierwiastek kwadratowy.|The square root.');
  F('POWER', 'POTĘGA', 'm', 2, 2, (a, X) => S.dzialanie('^', X.n(a[0]), X.n(a[1])), 'podstawa; wykładnik|base, exponent', 'Potęga, tak samo jak znak ^.|A power, the same as the ^ sign.');
  F('PI', 'PI', 'm', 0, 0, () => Math.PI, '', 'Liczba π.|The number π.');
  F('EXP', 'EXP', 'm', 1, 1, l1(Math.exp), 'liczba|number', 'Liczba e do podanej potęgi.|e raised to a power.');
  F('LN', 'LN', 'm', 1, 1, l1(x => x > 0 ? Math.log(x) : fail('num')), 'liczba|number', 'Logarytm naturalny.|The natural logarithm.');
  F('LOG', 'LOG', 'm', 1, 2, (a, X) => { const x = X.n(a[0]), b = a[1] ? X.n(a[1]) : 10; return !(x > 0) || !(b > 0) ? fail('num') : b === 1 ? fail('div') : b === 10 ? Math.log10(x) : b === 2 ? Math.log2(x) : Math.log(x) / Math.log(b); }, 'liczba; [podstawa]|number, [base]', 'Logarytm; bez podstawy dziesiętny.|A logarithm; base 10 by default.');
  F('LOG10', 'LOG10', 'm', 1, 1, l1(x => x > 0 ? Math.log10(x) : fail('num')), 'liczba|number', 'Logarytm dziesiętny.|The base-10 logarithm.');
  F('FACT', 'SILNIA', 'm', 1, 1, l1(x => { x = Math.trunc(x); if (x < 0 || x > 170) fail('num'); let r = 1; for (let i = 2; i <= x; i++) r *= i; return r; }), 'liczba|number', 'Silnia, np. 5! = 120.|The factorial, e.g. 5! = 120.');
  F('COMBIN', 'KOMBINACJE', 'm', 2, 2, (a, X) => { const n = X.i(a[0]); let k = X.i(a[1]); if (n < 0 || k < 0 || k > n) fail('num'); k = Math.min(k, n - k); let r = 1; for (let i = 1; i <= k && Number.isFinite(r); i++) r = r * (n - k + i) / i; return r < 2 ** 53 ? Math.round(r) : r; }, 'n; k|n, k', 'Na ile sposobów można wybrać k elementów z n.|In how many ways k items can be chosen from n.');
  F('GCD', 'NAJW.WSP.DZIEL', 'm', 1, W, (a, X) => X.liczby(a).map(x => nat(x)).reduce(nwd, 0), 'liczby|numbers', 'Największy wspólny dzielnik (NWD).|The greatest common divisor.');
  F('LCM', 'NAJMN.WSP.WIEL', 'm', 1, W, (a, X) => X.liczby(a).map(x => nat(x)).reduce((p, x) => p && x ? p / nwd(p, x) * x : 0, 1), 'liczby|numbers', 'Najmniejsza wspólna wielokrotność (NWW).|The least common multiple.');
  F('SIN', 'SIN', 'm', 1, 1, l1(Math.sin), 'kąt w radianach|angle in radians', 'Sinus. Stopnie zamień funkcją RADIANY.|Sine. Convert degrees with RADIANS.');
  F('COS', 'COS', 'm', 1, 1, l1(Math.cos), 'kąt w radianach|angle in radians', 'Cosinus. Stopnie zamień funkcją RADIANY.|Cosine. Convert degrees with RADIANS.');
  F('TAN', 'TAN', 'm', 1, 1, l1(Math.tan), 'kąt w radianach|angle in radians', 'Tangens. Stopnie zamień funkcją RADIANY.|Tangent. Convert degrees with RADIANS.');
  F('RADIANS', 'RADIANY', 'm', 1, 1, l1(x => x * Math.PI / 180), 'stopnie|degrees', 'Zamienia stopnie na radiany.|Converts degrees to radians.');
  F('DEGREES', 'STOPNIE', 'm', 1, 1, l1(x => x * 180 / Math.PI), 'radiany|radians', 'Zamienia radiany na stopnie.|Converts radians to degrees.');
  F('RAND', 'LOS', 'm', 0, 0, () => Math.random(), '', 'Losowa liczba od 0 do 1. Zmienia się przy każdym przeliczeniu.|A random number from 0 to 1. It changes at every recalculation.', { lotna: true });
  F('RANDBETWEEN', 'LOS.ZAKR', 'm', 2, 2, (a, X) => { const d = Math.ceil(X.n(a[0])), g = Math.floor(X.n(a[1])); return d > g ? fail('num') : d + Math.floor(Math.random() * (g - d + 1)); }, 'od; do|from, to', 'Losowa liczba całkowita z podanego przedziału.|A random integer between two numbers.', { lotna: true });
  F('BIN2DEC', 'DWÓJK.NA.DZIES', 'm', 1, 1, t1(s => zBazy(s, 2)), 'liczba dwójkowa|binary number', 'Zamienia liczbę dwójkową na dziesiętną.|Converts binary to decimal.');
  F('DEC2BIN', 'DZIES.NA.DWÓJK', 'm', 1, 2, (a, X) => baza(X.n(a[0]), 2, a[1] ? X.i(a[1]) : null), 'liczba; [cyfry]|number, [digits]', 'Zamienia liczbę od −512 do 511 na dwójkową.|Converts a number from −512 to 511 to binary.');
  F('HEX2DEC', 'SZESN.NA.DZIES', 'm', 1, 1, t1(s => zBazy(s, 16)), 'liczba szesnastkowa|hex number', 'Zamienia liczbę szesnastkową na dziesiętną.|Converts hexadecimal to decimal.');
  F('DEC2HEX', 'DZIES.NA.SZESN', 'm', 1, 2, (a, X) => baza(X.n(a[0]), 16, a[1] ? X.i(a[1]) : null), 'liczba; [cyfry]|number, [digits]', 'Zamienia liczbę dziesiętną na szesnastkową.|Converts decimal to hexadecimal.');

  F('AVERAGE', 'ŚREDNIA', 's', 1, W, (a, X) => sr(X.liczby(a)), 'zakres|range', 'Średnia arytmetyczna.|The arithmetic mean.');
  F('AVERAGEIF', 'ŚREDNIA.JEŻELI', 's', 2, 3, (a, X) => { const z = X.z(a[0], 'AVERAGEIF'), s = a[2] ? X.z(a[2], 'AVERAGEIF') : z; return sr(zbierz(X, { k: 'rng', sh: s.a.nazwa, r0: s.r0, c0: s.c0, r1: s.r0 + z.r1 - z.r0, c1: s.c0 + z.c1 - z.c0 }, [[a[0], a[1]]], 'AVERAGEIF')); }, 'zakres; warunek; [liczby]|range, criterion, [average range]', 'Średnia liczb spełniających warunek.|The mean of the numbers that meet a condition.');
  F('AVERAGEIFS', 'ŚREDNIA.WARUNKÓW', 's', 3, W, (a, X) => sr(zbierz(X, a[0], paruj(a, 1), 'AVERAGEIFS')), 'liczby; zakres1; warunek1; …|average range, range1, criterion1, …', 'Średnia liczb spełniających kilka warunków.|The mean of the numbers that meet several conditions.');
  F('MIN', 'MIN', 's', 1, W, (a, X) => { const L = X.liczby(a); return L.length ? min(L) : 0; }, 'zakres|range', 'Najmniejsza liczba.|The smallest number.');
  F('MAX', 'MAX', 's', 1, W, (a, X) => { const L = X.liczby(a); return L.length ? max(L) : 0; }, 'zakres|range', 'Największa liczba.|The largest number.');
  F('MINIFS', 'MIN.WARUNKÓW', 's', 3, W, (a, X) => { const L = zbierz(X, a[0], paruj(a, 1), 'MINIFS'); return L.length ? min(L) : 0; }, 'liczby; zakres1; warunek1; …|min range, range1, criterion1, …', 'Najmniejsza liczba spełniająca warunki.|The smallest number that meets the conditions.');
  F('MAXIFS', 'MAKS.WARUNKÓW', 's', 3, W, (a, X) => { const L = zbierz(X, a[0], paruj(a, 1), 'MAXIFS'); return L.length ? max(L) : 0; }, 'liczby; zakres1; warunek1; …|max range, range1, criterion1, …', 'Największa liczba spełniająca warunki.|The largest number that meets the conditions.');
  F('COUNT', 'ILE.LICZB', 's', 1, W, (a, X) => { let n = 0; for (const q of a) if (X.jestZ(q)) X.kazda(X.z(q), v => { if (typeof v === 'number') n++; }, true); else { const v = X.w(q); if (typeof v !== 'string' || S.liczba(v) !== null) n++; } return n; }, 'zakres|range', 'Ile komórek zawiera liczby.|How many cells contain numbers.');
  F('COUNTA', 'ILE.NIEPUSTYCH', 's', 1, W, (a, X) => { let n = 0; for (const q of a) if (X.jestZ(q)) X.kazda(X.z(q), () => { n++; }, true); else n++; return n; }, 'zakres|range', 'Ile komórek nie jest pustych.|How many cells are not empty.');
  F('COUNTBLANK', 'LICZ.PUSTE', 's', 1, 1, (a, X) => { const z = X.z(a[0], 'COUNTBLANK'); let n = (z.r1 - z.r0 + 1) * (z.c1 - z.c0 + 1); X.kazda(z, v => { if (v !== '') n--; }, true); return n; }, 'zakres|range', 'Ile komórek jest pustych.|How many cells are empty.');
  F('COUNTIF', 'LICZ.JEŻELI', 's', 2, 2, (a, X) => { let n = 0; spelnia(X, [a], () => { n++; }, 'COUNTIF'); return n; }, 'zakres; warunek|range, criterion', 'Ile komórek spełnia warunek, np. ">=4" albo "kot*".|How many cells meet a condition, e.g. ">=4" or "cat*".');
  F('COUNTIFS', 'LICZ.WARUNKI', 's', 2, W, (a, X) => { let n = 0; spelnia(X, paruj(a, 0), () => { n++; }, 'COUNTIFS'); return n; }, 'zakres1; warunek1; …|range1, criterion1, …', 'Ile wierszy spełnia kilka warunków naraz.|How many rows meet several conditions.');
  F('MEDIAN', 'MEDIANA', 's', 1, W, (a, X) => { const L = X.liczby(a).sort((p, q) => p - q), n = L.length; return n ? n % 2 ? L[n >> 1] : (L[n / 2 - 1] + L[n / 2]) / 2 : fail('num'); }, 'zakres|range', 'Mediana: środkowa liczba po ustawieniu od najmniejszej.|The median: the middle number after sorting.');
  F('MODE', 'WYST.NAJCZĘŚCIEJ', 's', 1, W, (a, X) => { const M = new Map(); let o = null, n = 1; for (const x of X.liczby(a)) M.set(x, (M.get(x) || 0) + 1); for (const [x, k] of M) if (k > n) { n = k; o = x; } return o === null ? fail('na', 'na', '–') : o; }, 'zakres|range', 'Dominanta: liczba, która powtarza się najczęściej.|The mode: the most frequent number.', { inne: ['MODE.SNGL', 'WYST.NAJCZĘŚCIEJ.WART'] });
  F('LARGE', 'MAX.K', 's', 2, 2, (a, X) => { const L = X.liczby([a[0]]).sort((p, q) => q - p), k = Math.ceil(X.n(a[1])); return k < 1 || k > L.length ? fail('num') : L[k - 1]; }, 'zakres; k|range, k', 'k-ta największa liczba.|The k-th largest number.');
  F('SMALL', 'MIN.K', 's', 2, 2, (a, X) => { const L = X.liczby([a[0]]).sort((p, q) => p - q), k = Math.ceil(X.n(a[1])); return k < 1 || k > L.length ? fail('num') : L[k - 1]; }, 'zakres; k|range, k', 'k-ta najmniejsza liczba.|The k-th smallest number.');
  F('RANK', 'POZYCJA', 's', 2, 3, (a, X) => { const x = X.n(a[0]), L = X.liczby([a[1]]), r = a[2] ? X.n(a[2]) : 0; return L.some(v => S.rowne(v, x)) ? 1 + L.filter(v => !S.rowne(v, x) && (r ? v < x : v > x)).length : brak(x); }, 'liczba; zakres; [rosnąco]|number, range, [ascending]', 'Miejsce liczby w rankingu.|The rank of a number.', { inne: ['RANK.EQ', 'POZYCJA.NAJW'] });
  F('STDEV', 'ODCH.STANDARDOWE', 's', 1, W, (a, X) => odch(X.liczby(a), false), 'zakres|range', 'Odchylenie standardowe z próby (dzieli przez n − 1).|The sample standard deviation (divides by n − 1).', { inne: ['STDEV.S', 'ODCH.STANDARD.PRÓBKI'] });
  F('STDEVP', 'ODCH.STANDARD.POPUL', 's', 1, W, (a, X) => odch(X.liczby(a), true), 'zakres|range', 'Odchylenie standardowe całej grupy (dzieli przez n), jak na lekcjach matematyki.|The population standard deviation (divides by n).', { inne: ['STDEV.P', 'ODCH.STAND.POPUL'] });

  F('IF', 'JEŻELI', 'l', 2, 3, (a, X) => X.l(a[0]) ? X.w(a[1]) : a[2] ? X.w(a[2]) : false, 'warunek; gdy tak; [gdy nie]|condition, if true, [if false]', 'Wybiera jedną z dwóch wartości zależnie od warunku.|Chooses one of two values depending on a condition.');
  F('IFS', 'WARUNKI', 'l', 2, W, (a, X) => { for (const [w, v] of paruj(a, 0)) if (X.l(w)) return X.w(v); return fail('na', 'na', '–'); }, 'warunek1; wartość1; …|condition1, value1, …', 'Zwraca wartość przy pierwszym spełnionym warunku, np. próg oceny.|Returns the value of the first condition that is true.');
  F('AND', 'ORAZ', 'l', 1, W, (a, X) => { let o = true; for (const n of a) if (X.jestZ(n)) X.kazda(X.z(n), v => { if (typeof v !== 'string' && !v) o = false; }); else if (!X.l(n)) o = false; return o; }, 'warunek1; warunek2; …|condition1, condition2, …', 'Prawda, gdy wszystkie warunki są spełnione.|True when all the conditions are true.');
  F('OR', 'LUB', 'l', 1, W, (a, X) => { let o = false; for (const n of a) if (X.jestZ(n)) X.kazda(X.z(n), v => { if (typeof v !== 'string' && v) o = true; }); else if (X.l(n)) o = true; return o; }, 'warunek1; warunek2; …|condition1, condition2, …', 'Prawda, gdy co najmniej jeden warunek jest spełniony.|True when at least one condition is true.');
  F('NOT', 'NIE', 'l', 1, 1, (a, X) => !X.l(a[0]), 'warunek|condition', 'Odwraca warunek.|Reverses a condition.');
  F('IFERROR', 'JEŻELI.BŁĄD', 'l', 2, 2, (a, X) => { try { return X.w(a[0]); } catch (e) { if (!jestB(e)) throw e; return X.w(a[1]); } }, 'formuła; gdy błąd|formula, if error', 'Podaje inną wartość, gdy formuła daje błąd.|Gives another value when the formula has an error.');
  const czy = (en, pl, f, o) => F(en, pl, 'l', 1, 1, (a, X) => { let v; try { v = X.w(a[0]); } catch (e) { if (!jestB(e)) throw e; v = e; } return f(v); }, 'komórka|cell', o);
  czy('ISNUMBER', 'CZY.LICZBA', v => typeof v === 'number', 'Sprawdza, czy to liczba.|Checks whether it is a number.'); czy('ISTEXT', 'CZY.TEKST', v => typeof v === 'string', 'Sprawdza, czy to tekst.|Checks whether it is text.');
  czy('ISBLANK', 'CZY.PUSTA', v => v === null, 'Sprawdza, czy komórka jest pusta.|Checks whether the cell is empty.'); czy('ISERROR', 'CZY.BŁĄD', jestB, 'Sprawdza, czy jest błąd.|Checks whether there is an error.');

  F('VLOOKUP', 'WYSZUKAJ.PIONOWO', 'w', 3, 4, (a, X) => { const w = X.w(a[0]), z = X.z(a[1], 'VLOOKUP'), k = X.i(a[2]); if (k < 1) fail('arg', 'wart', String(k)); if (k > z.c1 - z.c0 + 1) fail('ref', 'wart', String(k)); const i = gdzie(X, z, w, a[3] && !X.l(a[3]) ? 0 : 1, true); return i < 0 ? brak(w) : wez(z, i, k - 1); }, 'szukane; tabela; nr kolumny; FAŁSZ|value, table, column number, FALSE', 'Szuka w pierwszej kolumnie tabeli i podaje wartość z tego samego wiersza. FAŁSZ na końcu oznacza dokładne dopasowanie.|Looks in the first column of a table and returns a value from the same row. FALSE at the end means an exact match.');
  F('HLOOKUP', 'WYSZUKAJ.POZIOMO', 'w', 3, 4, (a, X) => { const w = X.w(a[0]), z = X.z(a[1], 'HLOOKUP'), k = X.i(a[2]); if (k < 1) fail('arg', 'wart', String(k)); if (k > z.r1 - z.r0 + 1) fail('ref', 'wart', String(k)); const i = gdzie(X, z, w, a[3] && !X.l(a[3]) ? 0 : 1, false); return i < 0 ? brak(w) : wez(z, k - 1, i); }, 'szukane; tabela; nr wiersza; FAŁSZ|value, table, row number, FALSE', 'Szuka w pierwszym wierszu tabeli i podaje wartość z tej samej kolumny.|Looks in the first row of a table and returns a value from the same column.');
  F('XLOOKUP', 'X.WYSZUKAJ', 'w', 3, 4, (a, X) => { const w = X.w(a[0]), z = X.z(a[1], 'XLOOKUP'), s = X.z(a[2], 'XLOOKUP'), pion = z.c0 === z.c1; if (!pion && z.r0 !== z.r1 || z.r1 - z.r0 !== s.r1 - s.r0 || z.c1 - z.c0 !== s.c1 - s.c0) fail('arg', 'rozmiar'); const i = gdzie(X, z, w, 0, pion); return i < 0 ? a[3] ? X.w(a[3]) : brak(w) : pion ? wez(s, i, 0) : wez(s, 0, i); }, 'szukane; gdzie szukać; skąd podać; [gdy brak]|value, lookup range, return range, [if missing]', 'Prostsza wersja WYSZUKAJ.PIONOWO: osobno podajesz, gdzie szukać i skąd wziąć wynik.|A simpler VLOOKUP: you give the lookup range and the return range separately.');
  F('INDEX', 'INDEKS', 'w', 2, 3, (a, X) => { const z = X.z(a[0], 'INDEX'); let r = X.i(a[1]), c = a[2] ? X.i(a[2]) : 1; if (!a[2] && z.r0 === z.r1) { c = r; r = 1; } if (r < 1 || c < 1 || r > z.r1 - z.r0 + 1 || c > z.c1 - z.c0 + 1) fail('ref', 'wart', a[2] ? `${r}; ${c}` : String(Math.max(r, c))); return wez(z, r - 1, c - 1); }, 'zakres; nr wiersza; [nr kolumny]|range, row number, [column number]', 'Wartość z podanego miejsca zakresu.|The value at a given position in a range.');
  F('MATCH', 'PODAJ.POZYCJĘ', 'w', 2, 3, (a, X) => { const w = X.w(a[0]), z = X.z(a[1], 'MATCH'), pion = z.c0 === z.c1; if (!pion && z.r0 !== z.r1) fail('na', 'rozmiar'); const i = gdzie(X, z, w, a[2] ? Math.sign(X.n(a[2])) : 1, pion); return i < 0 ? brak(w) : i + 1; }, 'szukane; zakres; 0|value, range, 0', 'Które z kolei miejsce zajmuje wartość. Zero na końcu oznacza dokładne dopasowanie.|The position of a value in a range. Zero at the end means an exact match.');
  F('CHOOSE', 'WYBIERZ', 'w', 2, W, (a, X) => { const i = X.i(a[0]); return i < 1 || i >= a.length ? fail('arg', 'wart', String(i)) : X.w(a[i]); }, 'numer; wartość1; wartość2; …|number, value1, value2, …', 'Wybiera wartość o podanym numerze.|Chooses the value with the given number.');
  F('ROW', 'WIERSZ', 'w', 0, 1, (a, X) => (a[0] ? X.z(a[0], 'ROW').r0 : X.r) + 1, '[komórka]|[cell]', 'Numer wiersza.|The row number.');
  F('COLUMN', 'NR.KOLUMNY', 'w', 0, 1, (a, X) => (a[0] ? X.z(a[0], 'COLUMN').c0 : X.c) + 1, '[komórka]|[cell]', 'Numer kolumny.|The column number.');

  F('LEN', 'DŁ', 't', 1, 1, t1(s => s.length), 'tekst|text', 'Liczba znaków.|The number of characters.');
  const ile = (a, X, i) => { const n = a[i] ? X.i(a[i]) : 1; return n < 0 ? fail('arg', 'wart', String(n)) : n; };
  F('LEFT', 'LEWY', 't', 1, 2, (a, X) => X.s(a[0]).slice(0, ile(a, X, 1)), 'tekst; [ile]|text, [count]', 'Początkowe znaki tekstu.|The first characters of a text.');
  F('RIGHT', 'PRAWY', 't', 1, 2, (a, X) => { const n = ile(a, X, 1); return n ? X.s(a[0]).slice(-n) : ''; }, 'tekst; [ile]|text, [count]', 'Końcowe znaki tekstu.|The last characters of a text.');
  F('MID', 'FRAGMENT.TEKSTU', 't', 3, 3, (a, X) => { const s = X.i(a[1]); return s < 1 ? fail('arg', 'wart', String(s)) : X.s(a[0]).slice(s - 1, s - 1 + ile(a, X, 2)); }, 'tekst; od którego; ile|text, start, count', 'Środkowy fragment tekstu.|A part from the middle of a text.');
  F('CONCATENATE', 'ZŁĄCZ.TEKSTY', 't', 1, W, (a, X) => a.map(n => X.s(n)).join(''), 'tekst1; tekst2; …|text1, text2, …', 'Łączy teksty, tak samo jak znak &.|Joins texts, the same as the & sign.');
  F('CONCAT', 'ZŁĄCZ.TEKST', 't', 1, W, (a, X) => X.wartosci(a).map(S.naTekst).join(''), 'zakres|range', 'Łączy teksty, także z całego zakresu.|Joins texts, also from a whole range.');
  F('TEXTJOIN', 'POŁĄCZ.TEKSTY', 't', 3, W, (a, X) => { const L = []; for (const n of a.slice(2)) if (X.jestZ(n)) { const z = X.z(n), r1 = n.cale ? zajete(z) : z.r1; for (let r = z.r0; r <= r1; r++) for (let c = z.c0; c <= z.c1; c++) L.push(S.naTekst(wez(z, r - z.r0, c - z.c0))); } else L.push(X.s(n)); return (X.l(a[1]) ? L.filter(Boolean) : L).join(X.s(a[0])); }, 'odstęp; pomiń puste; zakres|separator, skip empty, range', 'Łączy teksty i wstawia między nie odstęp, np. przecinek.|Joins texts with a separator, e.g. a comma.');
  F('UPPER', 'LITERY.WIELKIE', 't', 1, 1, t1(s => s.toUpperCase()), 'tekst|text', 'Zamienia litery na wielkie.|Converts to capital letters.');
  F('LOWER', 'LITERY.MAŁE', 't', 1, 1, t1(s => s.toLowerCase()), 'tekst|text', 'Zamienia litery na małe.|Converts to small letters.');
  F('PROPER', 'Z.WIELKIEJ.LITERY', 't', 1, 1, t1(s => s.toLowerCase().replace(/\p{L}+/gu, w => w[0].toUpperCase() + w.slice(1))), 'tekst|text', 'Każde słowo zaczyna wielką literą.|Starts each word with a capital letter.');
  F('TRIM', 'USUŃ.ZBĘDNE.ODSTĘPY', 't', 1, 1, t1(s => s.replace(/ +/g, ' ').replace(/^ | $/g, '')), 'tekst|text', 'Usuwa zbędne spacje.|Removes extra spaces.');
  const szukaj = (a, X, male) => { let w = X.s(a[0]), s = X.s(a[1]); const od = a[2] ? X.i(a[2]) : 1; if (od < 1 || od > s.length + 1) fail('arg', 'wart', String(od)); if (male) { w = w.toLowerCase(); s = s.toLowerCase(); if (/[*?~]/.test(w)) { const p = [...wzor(w), '*']; for (let i = od - 1; i <= s.length; i++) if (pasuje(s.slice(i), p)) return i + 1; return fail('arg', 'na', `„${w}”`); } } const i = s.indexOf(w, od - 1); return i < 0 ? fail('arg', 'na', `„${w}”`) : i + 1; };
  F('FIND', 'ZNAJDŹ', 't', 2, 3, (a, X) => szukaj(a, X, false), 'co; w czym; [od]|what, where, [start]', 'Miejsce tekstu w innym tekście. Rozróżnia wielkość liter.|The position of a text inside another. Case-sensitive.');
  F('SEARCH', 'SZUKAJ.TEKST', 't', 2, 3, (a, X) => szukaj(a, X, true), 'co; w czym; [od]|what, where, [start]', 'Miejsce tekstu w innym tekście bez względu na wielkość liter.|The position of a text inside another, ignoring case.');
  F('SUBSTITUTE', 'PODSTAW', 't', 3, 4, (a, X) => { const s = X.s(a[0]), w = X.s(a[1]), z = X.s(a[2]); if (!w) return s; if (!a[3]) return s.split(w).join(z); const n = X.i(a[3]); if (n < 1) fail('arg', 'wart', String(n)); let i = -1; for (let k = 0; k < n; k++) { i = s.indexOf(w, k ? i + w.length : 0); if (i < 0) return s; } return s.slice(0, i) + z + s.slice(i + w.length); }, 'tekst; stary; nowy; [który]|text, old, new, [which]', 'Zamienia fragment tekstu na inny.|Replaces a part of a text.');
  F('REPLACE', 'ZASTĄP', 't', 4, 4, (a, X) => { const s = X.s(a[0]), i = X.i(a[1]); return i < 1 ? fail('arg', 'wart', String(i)) : s.slice(0, i - 1) + X.s(a[3]) + s.slice(i - 1 + ile(a, X, 2)); }, 'tekst; od; ile; nowy|text, start, count, new', 'Zamienia znaki od podanego miejsca.|Replaces characters at a given position.');
  F('REPT', 'POWT', 't', 2, 2, (a, X) => { const s = X.s(a[0]), n = X.i(a[1]); return n < 0 || s.length * n > 32767 ? fail('arg', 'wart', String(n)) : s.repeat(n); }, 'tekst; ile razy|text, times', 'Powtarza tekst.|Repeats a text.');
  F('EXACT', 'PORÓWNAJ', 't', 2, 2, (a, X) => X.s(a[0]) === X.s(a[1]), 'tekst1; tekst2|text1, text2', 'Sprawdza, czy teksty są takie same, także pod względem wielkości liter.|Checks whether two texts are exactly the same.');
  F('CODE', 'KOD', 't', 1, 1, t1(s => { if (!s) fail('arg', 'wart', '""'); const k = s.charCodeAt(0); return k < 128 ? k : cp1250()[s[0]] || 63; }), 'tekst|text', 'Kod pierwszego znaku, np. KOD("A") = 65.|The code of the first character, e.g. CODE("A") = 65.');
  F('CHAR', 'ZNAK', 't', 1, 1, l1(x => { x = Math.trunc(x); return x < 1 || x > 255 ? fail('arg', 'wart', String(x)) : x < 128 ? String.fromCharCode(x) : new TextDecoder('windows-1250').decode(Uint8Array.of(x)); }), 'kod|code', 'Znak o podanym kodzie, np. ZNAK(65) = A.|The character with a given code, e.g. CHAR(65) = A.');
  F('VALUE', 'WARTOŚĆ', 't', 1, 1, (a, X) => X.n(a[0]), 'tekst|text', 'Zamienia tekst na liczbę.|Converts text to a number.');
  F('TEXT', 'TEKST', 't', 2, 2, (a, X) => { const v = X.w(a[0]); if (typeof v === 'string' && S.liczba(v) === null && D.zTekstu(v) === null) return v; return S.wzorem(X.n(a[0]), X.s(a[1])); }, 'liczba; wzór|number, pattern', 'Zapisuje liczbę lub datę według wzoru, np. "0,00" albo "rrrr-mm-dd".|Writes a number or date using a pattern, e.g. "0.00" or "yyyy-mm-dd".');

  const dzien = (a, X, i) => Math.floor(X.n(a[i]));
  F('TODAY', 'DZIŚ', 'd', 0, 0, (a, X) => Math.floor(teraz(X.sk.teraz)), '', 'Dzisiejsza data.|Today’s date.', { lotna: true, wynik: 'data' });
  F('NOW', 'TERAZ', 'd', 0, 0, (a, X) => teraz(X.sk.teraz), '', 'Dzisiejsza data i godzina.|The current date and time.', { lotna: true, wynik: 'dataczas' });
  F('DATE', 'DATA', 'd', 3, 3, (a, X) => { let y = X.i(a[0]); if (y >= 0 && y < 1900) y += 1900; const n = D.nr(y, X.i(a[1]), X.i(a[2])); return n < 0 || n > 2958465 ? fail('num') : n; }, 'rok; miesiąc; dzień|year, month, day', 'Data z roku, miesiąca i dnia.|A date from a year, month and day.', { wynik: 'data' });
  F('YEAR', 'ROK', 'd', 1, 1, l1(x => D.z(x).y), 'data|date', 'Rok z daty.|The year of a date.');
  F('MONTH', 'MIESIĄC', 'd', 1, 1, l1(x => D.z(x).m), 'data|date', 'Numer miesiąca z daty.|The month of a date.');
  F('DAY', 'DZIEŃ', 'd', 1, 1, l1(x => D.z(x).d), 'data|date', 'Dzień miesiąca z daty.|The day of a date.');
  F('WEEKDAY', 'DZIEŃ.TYG', 'd', 1, 2, (a, X) => { const d = D.dt(dzien(a, X, 0)), r = a[1] ? X.i(a[1]) : 1; return r === 1 ? d + 1 : r === 2 ? (d + 6) % 7 + 1 : r === 3 ? (d + 6) % 7 : fail('num'); }, 'data; [2]|date, [2]', 'Numer dnia tygodnia. Z liczbą 2 na końcu poniedziałek to 1.|The day of the week. With 2 at the end, Monday is 1.');
  F('DAYS', 'DNI', 'd', 2, 2, (a, X) => dzien(a, X, 0) - dzien(a, X, 1), 'koniec; początek|end, start', 'Liczba dni między datami.|The number of days between dates.');
  F('EDATE', 'NR.SER.DATY', 'd', 2, 2, (a, X) => { const q = D.z(X.n(a[0])), k = q.y * 12 + q.m - 1 + X.i(a[1]), y = Math.floor(k / 12), m = k % 12 + 1; return y < 1900 ? fail('num') : D.nr(y, m, Math.min(q.d, D.dniM(y, m))); }, 'data; miesiące|date, months', 'Data przesunięta o podaną liczbę miesięcy.|A date moved by a number of months.', { wynik: 'data' });
  F('EOMONTH', 'NR.SER.OST.DN.MIES', 'd', 2, 2, (a, X) => { const q = D.z(X.n(a[0])), k = q.y * 12 + q.m - 1 + X.i(a[1]), y = Math.floor(k / 12), m = k % 12 + 1; return y < 1900 ? fail('num') : D.nr(y, m, D.dniM(y, m)); }, 'data; miesiące|date, months', 'Ostatni dzień miesiąca.|The last day of a month.', { wynik: 'data' });
  F('NETWORKDAYS', 'DNI.ROBOCZE', 'd', 2, 3, (a, X) => { let p = dzien(a, X, 0), k = dzien(a, X, 1); const zn = p > k ? -1 : 1; if (zn < 0) [p, k] = [k, p]; if (k - p > 400000) fail('num'); const w = new Set(a[2] ? X.liczby([a[2]]).map(Math.floor) : []); let n = 0; for (let d = p; d <= k; d++) { const t = D.dt(d); if (t && t !== 6 && !w.has(d)) n++; } return n * zn; }, 'początek; koniec; [święta]|start, end, [holidays]', 'Liczba dni od poniedziałku do piątku, bez podanych świąt.|The number of weekdays, without the given holidays.');
  F('TIME', 'CZAS', 'd', 3, 3, (a, X) => { const s = X.i(a[0]) * 3600 + X.i(a[1]) * 60 + X.i(a[2]); return s < 0 ? fail('num') : s % 86400 / 86400; }, 'godzina; minuta; sekunda|hour, minute, second', 'Godzina z części.|A time from its parts.', { wynik: 'czas' });
  F('HOUR', 'GODZINA', 'd', 1, 1, l1(x => x < 0 ? fail('num') : D.czas(x).h), 'czas|time', 'Godzina.|The hour.');
  F('MINUTE', 'MINUTA', 'd', 1, 1, l1(x => x < 0 ? fail('num') : D.czas(x).min), 'czas|time', 'Minuta.|The minute.');
  F('SECOND', 'SEKUNDA', 'd', 1, 1, l1(x => x < 0 ? fail('num') : D.czas(x).s), 'czas|time', 'Sekunda.|The second.');

  /* Te funkcje w SUMA.ILOCZYNÓW działają na każdej komórce zakresu osobno. */
  for (const n of 'ROUND ROUNDUP ROUNDDOWN INT TRUNC MOD QUOTIENT ABS SIGN SQRT POWER EXP LN LOG LOG10 FACT SIN COS TAN RADIANS DEGREES IF NOT ISNUMBER ISTEXT ISBLANK LEN LEFT RIGHT MID UPPER LOWER TRIM FIND SEARCH EXACT CODE VALUE TEXT YEAR MONTH DAY WEEKDAY HOUR MINUTE'.split(' ')) S.FN[n].osobno = true;

  /* ---------- zapis komórki i wygląd wyniku ---------- */
  /* Format: { t: 'liczba' | 'procent' | 'waluta' | 'data' | 'dataczas' | 'czas' | 'tekst', d: miejsca po przecinku, w: waluta }; brak – ogólny. */
  const NB = '\u00a0';
  S.formatuj = (v, f) => {
    if (v === null || v === undefined) return ''; if (jestB(v)) return S.kod(v); if (typeof v !== 'number') return S.naTekst(v); const pl = CC.lang !== 'en', ty = f && f.t;
    if (ty === 'data' || ty === 'dataczas' || ty === 'czas') { if (v < 0 || v > 2958465) return '####'; const q = D.z(v), c = D.czas(v), p = (n, k = 2) => String(n).padStart(k, '0'), da = pl ? `${p(q.d)}.${p(q.m)}.${q.y}` : `${q.y}-${p(q.m)}-${p(q.d)}`, cz = `${p(c.h)}:${p(c.min)}` + (c.s ? ':' + p(c.s) : ''); return ty === 'data' ? da : ty === 'czas' ? cz : da + ' ' + cz; }
    if (ty === 'liczba' || ty === 'procent' || ty === 'waluta') { const d = f.d ?? (ty === 'procent' ? 0 : 2), x = zaokr(ty === 'procent' ? v * 100 : v, d); if (Math.abs(x) >= 1e15) return S.naTekst(v); let [a, b] = Math.abs(x).toFixed(d).split('.'); if (a.length > (pl ? 4 : 3)) a = a.replace(/\B(?=(\d{3})+$)/g, pl ? NB : ','); const s = (x < 0 ? '-' : '') + a + (b ? (pl ? ',' : '.') + b : ''); return s + (ty === 'procent' ? '%' : ty === 'waluta' ? NB + (f.w || 'zł') : ''); }
    const a = Math.abs(v); let s = a && (a >= 1e11 || a < 1e-9) ? Number(v.toPrecision(6)).toExponential().replace('e+', 'E+').replace('e-', 'E-') : a < 1e-6 && a ? Number(v.toPrecision(5)).toFixed(14).replace(/0+$/, '') : String(Number(v.toPrecision(10))); return pl ? s.replace('.', ',') : s;
  };
  /* Tekst wpisany przez użytkownika → { v } albo { f } i podpowiedziany format. Rzuca Blad, gdy formuła jest źle zapisana. */
  S.zWpisu = (s, tekstem) => {
    if (s === '') return null; if (tekstem) return { v: s }; if (s[0] === "'") return { v: s.slice(1) };
    if (s[0] === '=' && s.length > 1) { const f = S.doPliku(s), d = S.drzewo(f); if (d.k === 'blad') throw d.e; return { f, fmt: S.formatF(d) }; }
    const n = S.liczba(s); if (n !== null) return { v: n }; const u = s.trim(), g = u.toUpperCase(); if (g === 'PRAWDA' || g === 'TRUE') return { v: true }; if (g === 'FAŁSZ' || g === 'FALSE') return { v: false };
    let m; if (m = /^(.+?)\s*%$/.exec(u)) { const p = S.liczba(m[1]); if (p !== null) return { v: Number((p / 100).toPrecision(15)), fmt: { t: 'procent', d: Math.min(4, (m[1].split(/[.,]/)[1] || '').length) } }; }
    if (m = /^(.+?)\s*(zł|PLN|€|EUR)$/i.exec(u)) { const p = S.liczba(m[1]); if (p !== null) return { v: p, fmt: { t: 'waluta', d: 2, w: /€|eur/i.test(m[2]) ? '€' : 'zł' } }; }
    const q = D.rozpoznaj(u); return q ? { v: q.v, fmt: { t: q.f } } : { v: s };
  };
  S.formatF = d => d.k === 'naw' ? S.formatF(d.a) : d.k === 'fn' && S.FN[d.f].wynik ? { t: S.FN[d.f].wynik } : d.k === 'fn' && d.f === 'IF' ? S.formatF(d.a[1]) : null;
  /* Tekst do edycji: wpisany z powrotem daje to samo. */
  S.doEdycji = k => {
    if (!k) return ''; if (k.f) return S.dlaOka(k.f); const v = k.v, f = k.s && k.s.f; if (v === undefined) return '';
    if (typeof v === 'number') { if (f && f.t === 'procent') return S.naTekst(Number((v * 100).toPrecision(15))) + '%'; if (f && /^(data|czas)/.test(f.t) && v >= 0 && v <= 2958465) { const s = S.formatuj(v, f); if (Math.abs((D.zTekstu(s) ?? NaN) - v) < 1e-9) return s; } return S.naTekst(v); }
    if (typeof v === 'string' && !(f && f.t === 'tekst')) { let q; try { q = S.zWpisu(v); } catch { q = null; } if (!q || q.v !== v) return "'" + v; } return S.naTekst(v);
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
