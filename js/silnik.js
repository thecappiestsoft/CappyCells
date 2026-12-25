/* CappyCells – silnik: formuły PL/EN, błędy opisane słowami, przeliczanie samych zależnych komórek. Działa też w Node.
   Rozbiór formuł wyrósł z arkusza CappyBoard. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const CC = G.CC = G.CC || {}, S = CC.silnik = {};
  CC.lang = CC.lang || 'pl';
  const pl = () => CC.lang !== 'en', t = CC.t = (a, b) => pl() ? a : b;
  const MAXR = S.MAXR = 10000, MAXC = S.MAXC = 52, MAXF = S.MAXF = 4000;
  const nazwaKol = S.nazwaKol = c => c < 26 ? String.fromCharCode(65 + c) : String.fromCharCode(64 + Math.floor(c / 26)) + String.fromCharCode(65 + c % 26);
  const nrKol = S.nrKol = s => { let n = 0; for (const z of s.toUpperCase()) n = n * 26 + z.charCodeAt(0) - 64; return n - 1; };
  const adres = S.adres = (r, c) => nazwaKol(c) + (r + 1);

  /* ---------- błędy ---------- */
  /* kod: rodzaj jak w Excelu, m: opis, a: szczegół, src: komórka, w której błąd powstał */
  class Blad { constructor(kod, m, a) { this.kod = kod; this.m = m || kod; this.a = a || ''; this.src = null; } }
  S.Blad = Blad; const jestB = S.jestB = v => v instanceof Blad;
  const fail = S.fail = (kod, m, a) => { throw new Blad(kod, m, a); };
  const KODY = S.KODY = { div: ['#DZIEL/0!', '#DIV/0!'], na: ['#N/D!', '#N/A'], arg: ['#ARG!', '#VALUE!'], name: ['#NAZWA?', '#NAME?'], ref: ['#ADR!', '#REF!'], num: ['#LICZBA!', '#NUM!'], cykl: ['#CYKL!', '#CYCLE!'], skl: ['#ZAPIS!', '#SYNTAX!'] };
  const OPIS = {
    div: ['Nie można dzielić przez zero ani przez pustą komórkę.', 'You cannot divide by zero or by an empty cell.'],
    srednia: ['W podanym zakresie nie ma żadnej liczby, więc nie da się policzyć średniej.', 'There are no numbers in the range, so there is no average.'],
    na: ['Nie znaleziono szukanej wartości: @. Sprawdź pisownię i zakres.', 'The value was not found: @. Check the spelling and the range.'],
    tekst: ['Potrzebna jest liczba, a jest tekst: @.', 'A number is needed, but this is text: @.'],
    zakres: ['Zakres, np. A1:A5, musi być w funkcji, np. SUMA.', 'A range such as A1:A5 must be inside a function such as SUM.'],
    potrzebny: ['Funkcja @ potrzebuje tu zakresu komórek, np. A1:A5.', 'The function @ needs a cell range here, e.g. A1:A5.'],
    rozmiar: ['Zakresy muszą mieć tyle samo wierszy i kolumn.', 'The ranges must have the same number of rows and columns.'],
    wart: ['Nieprawidłowa wartość: @.', 'Invalid value: @.'],
    name: ['Nie znam nazwy: @. Sprawdź pisownię funkcji lub komórki.', 'Unknown name: @. Check the spelling of the function or cell.'],
    arkusz: ['Nie ma arkusza o nazwie @.', 'There is no sheet called @.'],
    ref: ['Formuła wskazuje komórkę, którą usunięto.', 'The formula points to a cell that was deleted.'],
    poza: ['Arkusz nie ma komórki @. Ostatnia to AZ10000.', 'The sheet has no cell @. The last one is AZ10000.'],
    num: ['Tego działania nie da się obliczyć w liczbach rzeczywistych albo wynik jest za duży.', 'This has no real-number result, or the result is too large.'],
    cykl: ['Zapętlenie: @. Formuła zależy od własnego wyniku.', 'Circular reference: @. The formula depends on its own result.'],
    skl: ['Nie rozumiem zapisu formuły. Sprawdź znaki i nawiasy.', 'The formula is not written correctly. Check the signs and brackets.'],
    koniec: ['Formuła jest niedokończona. Brakuje liczby, komórki, cudzysłowu albo nawiasu.', 'The formula is unfinished. A number, cell, quote or bracket is missing.'],
    znak: ['Nieznany znak w formule: @', 'Unknown character in the formula: @'],
    args: ['Funkcja @ dostała za mało lub za dużo danych.', 'The function @ got too few or too many inputs.'],
    dlugo: ['Formuła jest za długa.', 'The formula is too long.']
  };
  S.kod = e => t(...KODY[e.kod]);
  S.opis = e => { const o = OPIS[e.m] || OPIS[e.kod]; return t(...o).replace('@', () => e.m === 'args' || e.m === 'potrzebny' ? nazwaF(e.a) : e.a); };

  /* ---------- funkcje (wpisuje je funkcje.js) ---------- */
  const FN = S.FN = Object.create(null), NAZWY = Object.create(null);
  const bezZn = s => s.replace(/Ł/g, 'L').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  S.dodajF = (en, d) => { FN[en] = d; d.en = en; for (const n of [en, d.pl, ...(d.inne || [])]) { NAZWY[n] = en; NAZWY[bezZn(n)] = en; } };
  const nazwaF = S.nazwaF = (en, p = pl()) => p && FN[en] ? FN[en].pl : en;
  S.znajdzF = n => NAZWY[n.toUpperCase()] || null;

  /* ---------- rozbiór na części ---------- */
  /* Zapis w pliku jest jak w Excelu po angielsku: SUM(A1:A3,2.5). Po polsku użytkownik pisze SUMA(A1:A3;2,5). */
  const RE = {
    liczbaPl: /(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+)?/y, liczbaEn: /(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/y,
    ark: /(?:'((?:[^']|'')+)'|([\p{L}_][\p{L}\d_.]*))!/uy, kom: /(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})(?![\p{L}\d._(])/uy,
    kol: /(\$?)([A-Za-z]{1,2}):(\$?)([A-Za-z]{1,2})(?![\p{L}\d._(!])/uy, nazwa: /[\p{L}_][\p{L}\d._]*/uy, op: /<=|>=|<>/y, adr: /#(?:REF|ADR)!/y
  };
  const ZAM = { '×': '*', '·': '*', '÷': '/', '−': '-', '–': '-', '≤': '<=', '≥': '>=', '≠': '<>' }, OPY = '+-*/^%()=<>:;&';
  /* czytaj(tekst bez „=”, czy po polsku) → części; każda pamięta położenie i (początek) oraz k (koniec) w tekście. */
  const czytaj = S.czytaj = (s, p) => {
    const T = []; let i = 0; if (s.length > MAXF) fail('skl', 'dlugo');
    const at = re => { re.lastIndex = i; const m = re.exec(s); if (m) i += m[0].length; return m; };
    while (i < s.length) {
      const z = s[i], i0 = i, daj = q => { q.i = i0; q.k = i; T.push(q); }; let m;
      if (/\s/.test(z)) { i++; continue; }
      if (/["„”“]/.test(z)) {
        let q = '', ok = false;
        for (i++; i < s.length; i++) { if (/["”“„]/.test(s[i])) { if (s[i] === '"' && s[i + 1] === '"') { q += '"'; i++; continue; } ok = true; i++; break; } q += s[i]; }
        if (!ok) fail('skl', 'koniec'); daj({ t: 'str', v: q }); continue;
      }
      if (at(RE.adr)) { daj({ t: 'zly' }); continue; }
      if (m = at(p ? RE.liczbaPl : RE.liczbaEn)) { daj({ t: 'num', v: m[0].replace(',', '.') }); continue; }
      let sh = null; if (m = at(RE.ark)) { sh = m[1] !== undefined ? m[1].replace(/''/g, "'") : m[2]; if (at(RE.adr)) { daj({ t: 'zly' }); continue; } }
      if (m = at(RE.kom)) {
        const c = nrKol(m[2]), r = +m[4] - 1; if (c >= MAXC || r < 0 || r >= MAXR) fail('ref', 'poza', m[0].toUpperCase());
        daj({ t: 'ref', sh, r, c, ac: !!m[1], ar: !!m[3] }); continue;
      }
      if (m = at(RE.kol)) { const a = nrKol(m[2]), b = nrKol(m[4]); if (a >= MAXC || b >= MAXC) fail('ref', 'poza', m[0].toUpperCase()); daj({ t: 'kol', sh, c: a, c2: b, ac: !!m[1], ac2: !!m[3] }); continue; }
      if (sh !== null) fail('skl');
      if (m = at(RE.nazwa)) {
        const n = m[0].toUpperCase();
        if (n === 'PRAWDA' || n === 'TRUE') daj({ t: 'bool', v: true }); else if (n === 'FAŁSZ' || n === 'FALSZ' || n === 'FALSE') daj({ t: 'bool', v: false });
        else daj({ t: 'f', v: NAZWY[n] || n, ok: n in NAZWY }); continue;
      }
      if (m = at(RE.op)) { daj({ t: 'op', v: m[0] }); continue; }
      const o = z === ',' ? ';' : ZAM[z] || z; if (o.length === 1 && !OPY.includes(o)) fail('skl', 'znak', z); i++; daj({ t: 'op', v: o });
    }
    return T;
  };
  const cudz = S.nazwaArk = n => /^[\p{L}_][\p{L}\d_]*$/u.test(n) && !/^[A-Za-z]{1,3}\d+$/.test(n) ? n : `'${n.replace(/'/g, "''")}'`;
  const przedr = q => q.sh === null || q.sh === undefined ? '' : cudz(q.sh) + '!';
  const pisz = (q, p) => {
    switch (q.t) {
      case 'num': return p ? q.v.replace('.', ',') : q.v;
      case 'str': return `"${q.v.replace(/"/g, '""')}"`;
      case 'ref': return przedr(q) + (q.ac ? '$' : '') + nazwaKol(q.c) + (q.ar ? '$' : '') + (q.r + 1);
      case 'kol': return przedr(q) + (q.ac ? '$' : '') + nazwaKol(q.c) + ':' + (q.ac2 ? '$' : '') + nazwaKol(q.c2);
      case 'zly': return p ? '#ADR!' : '#REF!';
      case 'bool': return p ? q.v ? 'PRAWDA' : 'FAŁSZ' : q.v ? 'TRUE' : 'FALSE';
      case 'f': return q.ok ? nazwaF(q.v, p) : q.v;
      default: return q.v === ';' ? p ? ';' : ',' : q.v;
    }
  };
  const sklej = S.sklej = (T, p) => T.map((q, i) => (i && q.t !== 'op' && T[i - 1].t !== 'op' ? ' ' : '') + pisz(q, p)).join('');
  /* Formuła wpisana w bieżącym języku → zapis w pliku i z powrotem (oba ze znakiem „=”). */
  S.doPliku = (s, p = pl()) => '=' + sklej(czytaj(s.replace(/^=/, ''), p), false);
  S.dlaOka = (s, p = pl()) => { try { return '=' + sklej(czytaj(s.slice(1), false), p); } catch { return s; } };

  /* ---------- drzewo formuły ---------- */
  /* Kolejność działań jak w Excelu: %, minus przed liczbą, ^, × i :, + i −, &, porównania. Dlatego =-2^2 to 4. */
  const rozbierz = S.rozbierz = T => {
    let i = 0, gl = 0; const jest = v => T[i] && T[i].t === 'op' && T[i].v === v, zjedz = v => jest(v) && ++i, musi = v => { if (!zjedz(v)) fail('skl', i >= T.length ? 'koniec' : 'skl'); };
    const lewo = (dalej, ops) => () => { let a = dalej(); while (T[i] && T[i].t === 'op' && ops.includes(T[i].v)) { const o = T[i++].v; a = { k: 'bin', o, a, b: dalej() }; } return a; };
    const atom = () => {
      const q = T[i++]; if (!q) fail('skl', 'koniec');
      if (q.t === 'num') return { k: 'val', v: Number(q.v) }; if (q.t === 'str' || q.t === 'bool') return { k: 'val', v: q.v }; if (q.t === 'zly') { if (zjedz(':')) i++; return { k: 'zly' }; }
      if (q.t === 'kol') return { k: 'rng', sh: q.sh, r0: 0, r1: MAXR - 1, c0: Math.min(q.c, q.c2), c1: Math.max(q.c, q.c2), cale: true };
      if (q.t === 'ref') {
        if (!zjedz(':')) return { k: 'ref', sh: q.sh, r: q.r, c: q.c }; const z = T[i++]; if (!z) fail('skl', 'koniec'); if (z.t === 'zly') return { k: 'zly' }; if (z.t !== 'ref') fail('skl');
        return { k: 'rng', sh: q.sh, r0: Math.min(q.r, z.r), r1: Math.max(q.r, z.r), c0: Math.min(q.c, z.c), c1: Math.max(q.c, z.c) };
      }
      if (q.t === 'f') {
        if (!jest('(')) return { k: 'nieznana', n: q.v }; i++; const a = [];
        if (!zjedz(')')) { do a.push(jest(';') || jest(')') ? { k: 'val', v: null, brak: true } : wyr()); while (zjedz(';')); musi(')'); }
        if (!q.ok) return { k: 'nieznana', n: q.v }; const d = FN[q.v]; if (a.length < d.min || a.length > d.max) fail('skl', 'args', q.v); return { k: 'fn', f: q.v, a };
      }
      if (q.v === '(') { const e = wyr(); musi(')'); return e.k === 'bin' || e.k === 'neg' ? { k: 'naw', a: e } : e; }
      return fail('skl');
    };
    const po = () => { let a = atom(); while (zjedz('%')) a = { k: 'pct', a }; return a; }, un = () => { if (++gl > 200) fail('skl', 'dlugo'); try { return zjedz('-') ? { k: 'neg', a: un() } : zjedz('+') ? un() : po(); } finally { gl--; } };
    const pot = lewo(un, ['^']), mno = lewo(pot, ['*', '/']), dod = lewo(mno, ['+', '-']), lacz = lewo(dod, ['&']), wyr = lewo(lacz, ['=', '<>', '<', '>', '<=', '>=']);
    const e = wyr(); if (i < T.length) fail('skl'); return e;
  };
  const DRZEWA = new Map();
  const drzewo = S.drzewo = f => { let d = DRZEWA.get(f); if (!d) { try { d = rozbierz(czytaj(f.slice(1), false)); } catch (e) { if (!jestB(e)) throw e; d = { k: 'blad', e }; } if (DRZEWA.size > 50000) DRZEWA.clear(); DRZEWA.set(f, d); } return d; };
  /* Każdy zakres, z którego korzysta formuła. */
  const odwolania = S.odwolania = (n, f) => { if (!n) return; if (n.k === 'ref') f(n.sh, n.r, n.c, n.r, n.c); else if (n.k === 'rng') f(n.sh, n.r0, n.c0, n.r1, n.c1); else { if (Array.isArray(n.a)) for (const q of n.a) odwolania(q, f); else if (n.a) odwolania(n.a, f); if (n.b) odwolania(n.b, f); } };

  /* ---------- wartości ---------- */
  /* Liczba z zapisu polskiego (1 234,5) lub angielskiego (1234.5); null, gdy to nie liczba. */
  const liczba = S.liczba = s => { s = String(s).trim().replace(/[−–]/g, '-').replace(/(\d)[ \u00a0\u202f](?=\d{3}(?!\d))/g, '$1'); if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(s)) return null; const v = Number(s.replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const skrot = v => `„${String(v).slice(0, 40)}”`;
  const naLiczbe = S.naLiczbe = v => { if (v === null || v === undefined) return 0; if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; const n = liczba(v) ?? S.data.zTekstu(v); if (n === null) fail('arg', 'tekst', skrot(v)); return n; };
  const bezZer = v => String(Number(v.toPrecision(15)));
  const naTekst = S.naTekst = v => v === null || v === undefined ? '' : typeof v === 'number' ? (s => pl() ? s.replace('.', ',') : s)(bezZer(v).replace('e+', 'E+').replace('e-', 'E-')) : typeof v === 'boolean' ? t(v ? 'PRAWDA' : 'FAŁSZ', v ? 'TRUE' : 'FALSE') : v;
  const naLogike = S.naLogike = v => { if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (v === null || v === undefined) return false; const n = v.toUpperCase(); if (n === 'PRAWDA' || n === 'TRUE') return true; if (n === 'FAŁSZ' || n === 'FALSE') return false; return fail('arg', 'wart', skrot(v)); };
  const ok = v => Number.isFinite(v) ? v || 0 : fail('num');
  const tak = (a, b) => typeof a === 'number' && typeof b === 'number' ? a === b || Number(a.toPrecision(15)) === Number(b.toPrecision(15)) : typeof a === 'string' && typeof b === 'string' ? a.length === b.length && a.toLowerCase() === b.toLowerCase() : a === b;
  S.rowne = tak;
  const zbior = new Intl.Collator('pl', { sensitivity: 'accent' }), ranga = v => typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2;
  const porzadek = S.porzadek = (a, b) => { if (a === null || a === undefined) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0; if (b === null || b === undefined) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0; return tak(a, b) ? 0 : ranga(a) !== ranga(b) ? ranga(a) - ranga(b) : typeof a === 'string' ? zbior.compare(a, b) || (a < b ? -1 : 1) : a < b ? -1 : 1; };
  const porownaj = S.porownaj = (o, a, b) => { const d = porzadek(a, b); return o === '=' ? d === 0 : o === '<>' ? d !== 0 : o === '<' ? d < 0 : o === '>' ? d > 0 : o === '<=' ? d <= 0 : d >= 0; };
  /* Suma bez narastania błędu (Neumaier). */
  S.suma = L => { let s = 0, k = 0; for (const x of L) { const w = s + x; k += Math.abs(s) >= Math.abs(x) ? s - w + x : x - w + s; s = w; } return s + k; };
  const dzialanie = S.dzialanie = (o, x, y) => {
    if (o === '&') return naTekst(x) + naTekst(y); if ('=<>'.includes(o[0])) return porownaj(o, x, y);
    const a = naLiczbe(x), b = naLiczbe(y), zero = r => Math.abs(r) < Math.max(Math.abs(a), Math.abs(b)) * 1.6e-15 ? 0 : r;
    if (o === '+') return ok(zero(a + b)); if (o === '-') return ok(zero(a - b)); if (o === '*') return ok(a * b); if (o === '/') return b === 0 ? fail('div') : ok(a / b);
    return a === 0 && b < 0 ? fail('div') : a === 0 && b === 0 ? fail('num') : ok(a ** b);
  };

  /* ---------- skoroszyt ---------- */
  /* Arkusz trzyma kolumny: K[c][r] – komórka { v } albo { f } i ewentualny styl s; V[c][r] – wynik. */
  let nrArk = 0;
  class Arkusz { constructor(nazwa) { this.id = ++nrArk; this.nazwa = nazwa; this.szer = {}; this.mroz = { r: 0, c: 0 }; this.wys = {}; this.reg = []; this.filtr = null; this.wyk = []; this.scal = []; this.ukr = { r: {}, c: {} }; this.kolor = ''; this.siatka = true; this.K = Array.from({ length: MAXC }, () => []); this.czysc(); } czysc() { this.V = Array.from({ length: MAXC }, () => []); this.F = Array.from({ length: MAXC }, () => []); this.poj = new Map(); this.zak = new Map(); this.kub = Array.from({ length: MAXC }, () => new Set()); this.brud = new Int32Array(MAXC); } }
  class Skoroszyt {
    constructor() { this.ark = []; this.lotne = new Set(); this.teraz = null; this.licznik = 0; }
    dodaj(nazwa, gdzie = this.ark.length) { const a = new Arkusz(nazwa); this.ark.splice(gdzie, 0, a); return a; }
    arkusz(n) { const m = n.toLowerCase(); return this.ark.find(a => a.nazwa.toLowerCase() === m) || null; }
    kom(a, r, c) { return a.K[c][r] || null; }
    wynik(a, r, c) { const v = a.V[c][r]; return v === undefined ? null : v; }

    /* --- graf zależności --- */
    odepnij(F) {
      for (const p of F.pop) { if (p.zak) { p.zak.fs.delete(F); if (!p.zak.fs.size) { p.a.zak.delete(p.zak.id); for (let c = p.zak.c0; c <= p.zak.c1; c++) p.a.kub[c].delete(p.zak); } } else { const s = p.a.poj.get(p.id); if (s) { s.delete(F); if (!s.size) p.a.poj.delete(p.id); } } }
      this.lotne.delete(F); F.a.F[F.c][F.r] = undefined; if (F.st) { F.a.brud[F.c]--; F.st = 0; }
    }
    przypnij(a, r, c, f) {
      const F = { a, r, c, d: drzewo(f), pop: [], st: 0, n: 0 }, byly = new Set(); a.F[c][r] = F;
      odwolania(F.d, (sh, r0, c0, r1, c1) => {
        const b = sh === null ? a : this.arkusz(sh); if (!b) return; const id = r0 * 64 + c0, idz = r0 + ',' + c0 + ',' + r1 + ',' + c1, kl = b.id + ':' + idz; if (byly.has(kl)) return; byly.add(kl);
        if (r0 === r1 && c0 === c1) { let s = b.poj.get(id); if (!s) b.poj.set(id, s = new Set()); s.add(F); F.pop.push({ a: b, id, r0, c0, r1, c1, zak: null }); }
        else { let z = b.zak.get(idz); if (!z) { z = { id: idz, r0, c0, r1, c1, fs: new Set() }; b.zak.set(idz, z); for (let k = c0; k <= c1; k++) b.kub[k].add(z); } z.fs.add(F); F.pop.push({ a: b, r0, c0, r1, c1, zak: z }); }
      });
      if (lotna(F.d)) this.lotne.add(F); return F;
    }
    /* Zmienia komórki bez liczenia. L: [{ a, r, c, k }], k – komórka albo null. */
    wstaw(L) { for (const { a, r, c, k } of L) { const F = a.F[c][r]; if (F) this.odepnij(F); if (k) a.K[c][r] = k; else if (r < a.K[c].length) a.K[c][r] = undefined; if (k && k.f) this.przypnij(a, r, c, k.f); else if (k && k.v !== undefined) a.V[c][r] = k.v; else if (r < a.V[c].length) a.V[c][r] = null; } }
    ustaw(L) { this.wstaw(L); return this.przelicz(L); }
    zabrudz(F, kol) { if (F.st) return; F.st = 1; F.a.brud[F.c]++; kol.push(F); }
    /* Przelicza formuły zależne od zmienionych komórek; bez L – wszystko. Zwraca liczbę policzonych formuł. */
    przelicz(L) {
      const kol = [], wszystkie = !L || L.length > 4000; this.pamiec = new Map(); this.teraz = new Date(); this.licznik = 0;
      if (wszystkie) { for (const a of this.ark) for (let c = 0; c < MAXC; c++) for (const F of a.F[c]) if (F) this.zabrudz(F, kol); }
      else {
        const dalej = (a, r, c) => { const s = a.poj.get(r * 64 + c); if (s) for (const F of s) this.zabrudz(F, kol); for (const z of a.kub[c]) if (r >= z.r0 && r <= z.r1) for (const F of z.fs) this.zabrudz(F, kol); };
        for (const { a, r, c } of L) { const F = a.F[c][r]; if (F) this.zabrudz(F, kol); dalej(a, r, c); } for (const F of this.lotne) this.zabrudz(F, kol);
        for (let i = 0; i < kol.length; i++) dalej(kol[i].a, kol[i].r, kol[i].c);
      }
      for (const F of kol) if (F.st === 1) this.policz(F); this.pamiec = null; return this.licznik;
    }
    gotowe(F, v) { F.a.V[F.c][F.r] = v; if (F.st) { F.st = 0; F.a.brud[F.c]--; } }
    /* Najpierw komórki, od których zależy formuła. Bez rekurencji, więc długi łańcuch nie przepełni stosu. */
    policz(F0) {
      const st = [F0];
      while (st.length) {
        const F = st[st.length - 1]; if (F.st === 0) { st.pop(); continue; }
        if (F.st === 2) { st.pop(); this.licznik++; let v; try { v = this.oblicz(F.d, F.a, F.r, F.c); if (v === undefined || v === null) v = 0; if (typeof v === 'number') v = ok(v); } catch (e) { if (!jestB(e)) throw e; v = e; if (!v.src) v.src = { a: F.a, r: F.r, c: F.c }; } this.gotowe(F, v); continue; }
        F.st = 2; let petla = null; const dod = [];
        for (const p of F.pop) for (let c = p.c0; c <= p.c1; c++) { if (!p.a.brud[c]) continue; const K = p.a.F[c], n = Math.min(p.r1, K.length - 1); for (let r = p.r0; r <= n; r++) { const P = K[r]; if (!P || !P.st) continue; if (P.st === 2) petla = petla || P; else dod.push(P); } }
        if (petla) {
          const droga = st.slice(st.indexOf(petla)).filter(P => P.st === 2), im = P => (P.a === petla.a ? '' : cudz(P.a.nazwa) + '!') + adres(P.r, P.c), op = [...droga.slice(0, 6).map(im), ...(droga.length > 6 ? ['…'] : []), im(petla)].join(' → ');
          for (const P of droga) { const e = new Blad('cykl', 'cykl', op); e.src = { a: P.a, r: P.r, c: P.c }; this.gotowe(P, e); }
        } else for (let i = dod.length - 1; i >= 0; i--) st.push(dod[i]);
      }
    }

    /* --- obliczenia --- */
    oblicz(d, a, r, c) { return liczWezel(d, new Srodowisko(this, a, r, c)); }

    /* --- wstawianie i usuwanie wierszy (os 'r') lub kolumn ('c') --- */
    /* Zwraca zmienione formuły: [{ a, r, c, stara, nowa }] w położeniach PRZED zmianą. */
    zmianyFormul(fn) { const L = []; for (const a of this.ark) for (let c = 0; c < MAXC; c++) a.K[c].forEach((k, r) => { if (k && k.f) { const f = fn(k.f, a); if (f !== k.f) L.push({ a, r, c, stara: k, nowa: { ...k, f } }); } }); return L; }
    przesun(a, os, gdzie, ile) {
      if (os === 'r') for (let c = 0; c < MAXC; c++) { const K = a.K[c]; if (ile > 0) { if (gdzie < K.length) K.splice(gdzie, 0, ...Array(ile).fill(undefined)); if (K.length > MAXR) K.length = MAXR; } else K.splice(gdzie, -ile); }
      else { if (ile > 0) { a.K.splice(gdzie, 0, ...Array.from({ length: ile }, () => [])); a.K.length = MAXC; } else { a.K.splice(gdzie, -ile); while (a.K.length < MAXC) a.K.push([]); } const s = {}; for (const k in a.szer) { const x = +k; if (ile > 0) { if (x < gdzie) s[x] = a.szer[k]; else if (x + ile < MAXC) s[x + ile] = a.szer[k]; } else if (x < gdzie) s[x] = a.szer[k]; else if (x >= gdzie - ile) s[x + ile] = a.szer[k]; } a.szer = s; }
    }
    odbuduj() { this.lotne.clear(); for (const a of this.ark) a.czysc(); for (const a of this.ark) for (let c = 0; c < MAXC; c++) a.K[c].forEach((k, r) => { if (!k) return; if (k.f) this.przypnij(a, r, c, k.f); else if (k.v !== undefined) a.V[c][r] = k.v; }); this.przelicz(); }
    /* Ostatni zajęty wiersz i kolumna: { r, c }, -1 gdy pusto. */
    rozmiar(a) { let r = -1, c = -1; for (let k = 0; k < MAXC; k++) { const K = a.K[k]; let i = K.length - 1; while (i >= 0 && !(K[i] && (K[i].f || K[i].v !== undefined))) i--; if (i >= 0) { c = k; if (i > r) r = i; } } return { r, c }; }
  }
  S.Arkusz = Arkusz; S.Skoroszyt = Skoroszyt;
  const lotna = d => { if (!d) return false; if (d.k === 'fn' && FN[d.f].lotna) return true; return (Array.isArray(d.a) ? d.a.some(lotna) : d.a ? lotna(d.a) : false) || (d.b ? lotna(d.b) : false); };

  /* To, co widzi funkcja podczas liczenia. */
  class Srodowisko {
    constructor(sk, a, r, c) { this.sk = sk; this.a = a; this.r = r; this.c = c; }
    w(n) { return liczWezel(n, this); }
    n(n) { const v = liczWezel(n, this); if (typeof v === 'string') { const q = liczba(v) ?? S.data.zTekstu(v); if (q === null) fail('arg', 'tekst', (n.k === 'ref' ? adres(n.r, n.c) + ' = ' : '') + skrot(v)); return q; } return naLiczbe(v); }
    i(n) { return Math.trunc(this.n(n)); }
    s(n) { return naTekst(liczWezel(n, this)); }
    l(n) { return naLogike(liczWezel(n, this)); }
    ark(sh) { return sh === null ? this.a : this.sk.arkusz(sh) || fail('ref', 'arkusz', skrot(sh)); }
    jestZ(n) { return n.k === 'ref' || n.k === 'rng'; }
    /* Zakres jako { a, r0, c0, r1, c1 }; całe kolumny przycina do zajętych wierszy. */
    z(n, f) { if (n.k === 'zly') fail('ref'); if (n.k === 'ref') return { a: this.ark(n.sh), r0: n.r, c0: n.c, r1: n.r, c1: n.c }; if (n.k !== 'rng') fail('arg', 'potrzebny', f || ''); const a = this.ark(n.sh); return { a, r0: n.r0, c0: n.c0, r1: n.r1, c1: n.c1 }; }
    /* Woła f(wartość) dla niepustych komórek zakresu; błąd w komórce przerywa. */
    kazda(z, f, bledy) { for (let r0 = z.r0, c = z.c0; c <= z.c1; c++) { const V = z.a.V[c], n = Math.min(z.r1, V.length - 1); for (let r = r0; r <= n; r++) { const v = V[r]; if (v === null || v === undefined) continue; if (v instanceof Blad && !bledy) throw v; f(v, r, c); } } }
    /* Liczby z danych funkcji: w zakresach tekst jest pomijany, a wpisany wprost zamieniany na liczbę. */
    liczby(L) { const o = []; for (const n of L) if (this.jestZ(n)) this.kazda(this.z(n), v => { if (typeof v === 'number') o.push(v); }); else if (n.k === 'zly') fail('ref'); else o.push(this.n(n)); return o; }
    wartosci(L) { const o = []; for (const n of L) if (this.jestZ(n)) this.kazda(this.z(n), v => o.push(v)); else o.push(liczWezel(n, this)); return o; }
    /* Tablica działań na zakresach, np. (A1:A5>3)*(B1:B5): { R, C, g(i, j) }. */
    tab(n) {
      if (this.jestZ(n)) { const z = this.z(n); let r1 = z.r1; if (n.cale) { r1 = 0; for (const q of z.a.V) r1 = Math.max(r1, q.length - 1); } return { R: r1 - z.r0 + 1, C: z.c1 - z.c0 + 1, g: (i, j) => { const v = z.a.V[z.c0 + j][z.r0 + i]; if (v instanceof Blad) throw v; return v === undefined ? null : v; } }; }
      if (n.k === 'naw') return this.tab(n.a); if (n.k === 'neg' || n.k === 'pct') { const q = this.tab(n.a), k = n.k === 'neg' ? -1 : .01; return { ...q, g: (i, j) => naLiczbe(q.g(i, j)) * k }; }
      if (n.k === 'bin') { const p = this.tab(n.a), q = this.tab(n.b), R = Math.max(p.R, q.R), C = Math.max(p.C, q.C); for (const x of [p, q]) if (x.R !== 1 && x.R !== R || x.C !== 1 && x.C !== C) fail('arg', 'rozmiar'); const w = (x, i, j) => x.g(x.R === 1 ? 0 : i, x.C === 1 ? 0 : j); return { R, C, g: (i, j) => dzialanie(n.o, w(p, i, j), w(q, i, j)) }; }
      if (n.k === 'fn' && FN[n.f].osobno && n.a.some(maZakres)) { const T = n.a.map(q => this.tab(q)), R = Math.max(...T.map(q => q.R)), C = Math.max(...T.map(q => q.C)); for (const x of T) if (x.R !== 1 && x.R !== R || x.C !== 1 && x.C !== C) fail('arg', 'rozmiar'); return { R, C, g: (i, j) => FN[n.f].f(T.map(x => ({ k: 'val', v: x.g(x.R === 1 ? 0 : i, x.C === 1 ? 0 : j) })), this) }; }
      const v = liczWezel(n, this); return { R: 1, C: 1, g: () => v };
    }
  }
  const maZakres = n => n.k === 'rng' || (Array.isArray(n.a) ? FN[n.f].osobno && n.a.some(maZakres) : !!n.a && maZakres(n.a)) || !!n.b && maZakres(n.b);
  const liczWezel = (n, X) => {
    switch (n.k) {
      case 'val': return n.v;
      case 'ref': { const v = X.ark(n.sh).V[n.c][n.r]; if (v instanceof Blad) throw v; return v === undefined ? null : v; }
      case 'fn': { const v = FN[n.f].f(n.a, X); return typeof v === 'number' ? ok(v) : v; }
      case 'bin': return dzialanie(n.o, n.o === '&' || '=<>'.includes(n.o[0]) ? liczWezel(n.a, X) : X.n(n.a), n.o === '&' || '=<>'.includes(n.o[0]) ? liczWezel(n.b, X) : X.n(n.b));
      case 'naw': return liczWezel(n.a, X); case 'neg': return ok(-X.n(n.a)); case 'pct': return X.n(n.a) / 100;
      case 'rng': return fail('arg', 'zakres'); case 'zly': return fail('ref'); case 'nieznana': return fail('name', 'name', n.n);
      default: { const e = new Blad(n.e.kod, n.e.m, n.e.a); throw e; }
    }
  };

  /* ---------- przesuwanie odwołań ---------- */
  const zmien = (f, fn) => { let T; try { T = czytaj(f.slice(1), false); } catch { return f; } const N = fn(T); return N ? '=' + sklej(N, false) : f; };
  /* Kopia formuły o dr wierszy i dc kolumn dalej; adresy z $ stoją w miejscu. */
  S.kopiaF = (f, dr, dc) => dr || dc ? zmien(f, T => T.map(q => {
    if (q.t === 'ref') { const r = q.ar ? q.r : q.r + dr, c = q.ac ? q.c : q.c + dc; return r < 0 || c < 0 || r >= MAXR || c >= MAXC ? { t: 'zly' } : { ...q, r, c }; }
    if (q.t === 'kol') { const c = q.ac ? q.c : q.c + dc, c2 = q.ac2 ? q.c2 : q.c2 + dc; return Math.min(c, c2) < 0 || Math.max(c, c2) >= MAXC ? { t: 'zly' } : { ...q, c, c2 }; } return q;
  })) : f;
  /* Przechodzi po adresach i zakresach: fn(sh, r0, c0, r1, c1, czyZakres) → nowe [r0, c0, r1, c1], null (usunięte) albo undefined (bez zmian). */
  const adresy = (f, fn) => zmien(f, T => {
    const N = []; let zm = false;
    for (let i = 0; i < T.length; i++) {
      const q = T[i], z = q.t === 'ref' && T[i + 1] && T[i + 1].t === 'op' && T[i + 1].v === ':' && T[i + 2] && T[i + 2].t === 'ref' ? T[i + 2] : null;
      if (q.t === 'ref') { const w = fn(q.sh, q.r, q.c, z ? z.r : q.r, z ? z.c : q.c, !!z); if (w === undefined) { N.push(q); if (z) N.push(T[i + 1], z); } else { zm = true; if (!w) N.push({ t: 'zly' }); else { N.push({ ...q, r: w[0], c: w[1] }); if (z) N.push(T[i + 1], { ...z, r: w[2], c: w[3] }); } } if (z) i += 2; }
      else if (q.t === 'kol') { const w = fn(q.sh, null, q.c, null, q.c2, true); if (w === undefined) N.push(q); else { zm = true; N.push(w ? { ...q, c: w[1], c2: w[3] } : { t: 'zly' }); } } else N.push(q);
    } return zm ? N : null;
  });
  /* Formuła po wstawieniu (ile > 0) lub usunięciu (ile < 0) wierszy albo kolumn. tuJest: formuła leży w zmienianym arkuszu. */
  S.poZmianie = (f, tuJest, nazwa, os, gdzie, ile) => {
    const max = os === 'r' ? MAXR : MAXC, n = -ile, dotyczy = sh => sh === null ? tuJest : sh.toLowerCase() === nazwa.toLowerCase();
    const para = (x, y) => { const zam = x > y; let a = zam ? y : x, b = zam ? x : y; if (ile > 0) { if (a >= gdzie) a += ile; if (b >= gdzie) b += ile; if (a >= max) return null; b = Math.min(b, max - 1); } else { if (a >= gdzie && b < gdzie + n) return null; if (a >= gdzie) a = a < gdzie + n ? gdzie : a - n; if (b >= gdzie) b = b < gdzie + n ? gdzie - 1 : b - n; } return zam ? [b, a] : [a, b]; };
    return adresy(f, (sh, r0, c0, r1, c1) => { if (!dotyczy(sh)) return undefined; if (os === 'r') { if (r0 === null) return undefined; const p = para(r0, r1); return !p ? null : p[0] === r0 && p[1] === r1 ? undefined : [p[0], c0, p[1], c1]; } const p = para(c0, c1); return !p ? null : p[0] === c0 && p[1] === c1 ? undefined : [r0, p[0], r1, p[1]]; });
  };
  /* Formuła po przeniesieniu bloku komórek (wytnij i wklej) w tym samym arkuszu. */
  S.poPrzeniesieniu = (f, tuJest, nazwa, b, dr, dc) => adresy(f, (sh, r0, c0, r1, c1) => (sh === null ? tuJest : sh.toLowerCase() === nazwa.toLowerCase()) && r0 !== null && Math.min(r0, r1) >= b.r0 && Math.max(r0, r1) <= b.r1 && Math.min(c0, c1) >= b.c0 && Math.max(c0, c1) <= b.c1 ? [r0 + dr, c0 + dc, r1 + dr, c1 + dc] : undefined);
  /* Nowa nazwa arkusza albo null, gdy arkusz znika. */
  S.poNazwie = (f, stara, nowa) => zmien(f, T => { let zm = false, pomin = 0; const N = []; T.forEach((q, i) => { if (pomin) { pomin--; return; } if (typeof q.sh === 'string' && q.sh.toLowerCase() === stara.toLowerCase()) { zm = true; if (nowa === null) { N.push({ t: 'zly' }); if (q.t === 'ref' && T[i + 1] && T[i + 1].v === ':' && T[i + 1].t === 'op') pomin = 2; } else N.push({ ...q, sh: nowa }); } else N.push(q); }); return zm ? N : null; });
  if (typeof module !== 'undefined') module.exports = CC;
})(typeof globalThis !== 'undefined' ? globalThis : window);
