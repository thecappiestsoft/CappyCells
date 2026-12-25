/* CappyCells – skoroszyt na ekranie: zmiany z cofaniem, wypełnianie, sortowanie, zapis. Działa też w Node. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const CC = G.CC, S = CC.silnik, t = CC.t, { MAXR, MAXC } = S, M = CC.model = { sk: null, a: null, nazwa: '', hist: [], poz: 0, wer: 0, poZmianie: () => {} };
  const HMAX = 200, kom = (a, r, c) => a.K[c][r] || null;
  M.zakres = (r0, c0, r1, c1) => ({ r0: Math.min(r0, r1), c0: Math.min(c0, c1), r1: Math.max(r0, r1), c1: Math.max(c0, c1) });
  M.nazwaZ = z => S.adres(z.r0, z.c0) + (z.r0 === z.r1 && z.c0 === z.c1 ? '' : ':' + S.adres(z.r1, z.c1));
  M.nowy = () => { M.sk = new S.Skoroszyt(); M.a = M.sk.dodaj(t('Arkusz1', 'Sheet1')); M.nazwa = t('Bez nazwy', 'Untitled'); M.hist = []; M.poz = 0; M.wer++; };

  /* ---------- cofanie ---------- */
  /* Wpis: przed/po – komórki { a, r, c, k }; st – wstawione lub usunięte wiersze i kolumny; uk – [obiekt, pole, stare, nowe]; ark – kolejność arkuszy. */
  const zapamietaj = w => { w.a = M.a; M.hist.length = M.poz; M.hist.push(w); if (M.hist.length > HMAX) M.hist.shift(); M.poz = M.hist.length; M.poZmianie(); };
  const nanies = (w, po) => {
    M.wer++;    const L = po ? w.po : w.przed; if (w.ark) M.sk.ark = (po ? w.ark[1] : w.ark[0]).slice();
    if (w.st) { const { a, os, gdzie, ile } = w.st; M.sk.przesun(a, os, gdzie, po ? ile : -ile); } for (const [o, p, x, y] of w.uk || []) o[p] = po ? y : x;
    if (w.st || w.ark || w.pelne) { for (const q of L) q.a.K[q.c][q.r] = q.k || undefined; M.sk.odbuduj(); } else M.sk.ustaw(L);
    if (!M.sk.ark.includes(M.a)) M.a = M.sk.ark[0];
  };
  const wykonaj = (po, w = {}) => { w.po = po; w.przed = w.przed || po.map(q => ({ ...q, k: kom(q.a, q.r, q.c) })); if (!po.length && !w.st && !w.uk && !w.ark) return false; nanies(w, true); zapamietaj(w); return true; };
  M.zmien = (L, w) => wykonaj(L, w);
  M.cofnij = () => { if (!M.poz) return null; const w = M.hist[--M.poz]; nanies(w, false); if (M.sk.ark.includes(w.a)) M.a = w.a; M.poZmianie(); return w; };
  M.ponow = () => { if (M.poz >= M.hist.length) return null; const w = M.hist[M.poz++]; nanies(w, true); if (M.sk.ark.includes(w.aPo || w.a)) M.a = w.aPo || w.a; M.poZmianie(); return w; };

  /* ---------- komórki ---------- */
  const czysta = k => k && k.v === undefined && !k.f && !k.s ? null : k;
  const zeStylem = (k, s) => { const n = {}; for (const p in s) if (s[p] !== null && s[p] !== undefined && s[p] !== false && s[p] !== 0) n[p] = s[p]; const o = k && k.f ? { f: k.f } : k && k.v !== undefined ? { v: k.v } : {}; if (Object.keys(n).length) o.s = n; return czysta(o); };
  M.wpisz = (r, c, tekst, z) => {
    const st = kom(M.a, r, c), sty = st && st.s, q = S.zWpisu(tekst, sty && sty.f && sty.f.t === 'tekst'), L = []; z = z || { r0: r, c0: c, r1: r, c1: c };
    for (let y = z.r0; y <= z.r1; y++) for (let x = z.c0; x <= z.c1; x++) { const k = kom(M.a, y, x), s = k && k.s; let n = null; if (q) n = zeStylem(q.f ? { f: S.kopiaF(q.f, y - r, x - c) } : q, s && s.f || !q.fmt ? s : { ...s, f: q.fmt }); else if (s) n = { s }; L.push({ a: M.a, r: y, c: x, k: n }); }
    const inne = L.filter(n => { const k = kom(n.a, n.r, n.c), a = n.k; return (k ? k.f : 0) !== (a ? a.f : 0) || (k ? k.v : undefined) !== (a ? a.v : undefined) || JSON.stringify(k && k.s) !== JSON.stringify(a && a.s); }); return wykonaj(inne);
  };
  M.wyczysc = z => { const L = []; kazda(z, (r, c, k) => { if (k.f || k.v !== undefined) L.push({ a: M.a, r, c, k: k.s ? { s: k.s } : null }); }); return wykonaj(L); };
  const kazda = (z, f) => { for (let c = z.c0; c <= z.c1; c++) { const K = M.a.K[c], n = Math.min(z.r1, K.length - 1); for (let r = z.r0; r <= n; r++) if (K[r]) f(r, c, K[r]); } };
  /* Duże zaznaczenie (całe kolumny) kończy się na danych, żeby nie tworzyć setek tysięcy pustych komórek. */
  M.przytnij = z => (z.r1 - z.r0 + 1) * (z.c1 - z.c0 + 1) <= 20000 ? z : { ...z, r1: Math.max(z.r0, Math.min(z.r1, Math.max(M.sk.rozmiar(M.a).r, 199))) };
  M.styl = (z, zm) => { z = M.przytnij(z); const L = []; for (let c = z.c0; c <= z.c1; c++) for (let r = z.r0; r <= z.r1; r++) { const k = kom(M.a, r, c), p = typeof zm === 'function' ? zm(k && k.s || {}, r, c) : zm, n = zeStylem(k, p === null ? {} : { ...(k && k.s), ...p }); if (JSON.stringify(n) !== JSON.stringify(k)) L.push({ a: M.a, r, c, k: n }); } return wykonaj(L); };
  /* Ramka: 1 góra, 2 prawo, 4 dół, 8 lewo. */
  M.ramka = (z, typ) => M.styl(z, (s, r, c) => ({ o: typ === 'brak' ? 0 : typ === 'siatka' ? 15 : (s.o || 0) | (r === z.r0 ? 1 : 0) | (c === z.c1 ? 2 : 0) | (r === z.r1 ? 4 : 0) | (c === z.c0 ? 8 : 0) }));

  /* ---------- wypełnianie ---------- */
  const LISTY = [S.data.DNI.pl, S.data.DNI.en, S.data.MIES.pl, S.data.MIES.en].map(L => L.map(x => x.toLowerCase())), jakWzor = (n, w) => w === w.toUpperCase() && w.length > 1 ? n.toUpperCase() : w[0] === w[0].toUpperCase() ? n[0].toUpperCase() + n.slice(1) : n;
  /* Kolejna wartość serii: L – wartości źródła, i – numer kolejny (0 to pierwsza za źródłem, −1 pierwsza przed nim). */
  M.seria = (L, daty) => {
    const n = L.length; if (L.every(v => typeof v === 'number')) { if (n === 1) return daty ? i => L[0] + (i >= 0 ? i + 1 : i) : () => L[0]; const d = L[1] - L[0]; if (L.every((v, i) => !i || Math.abs(v - L[i - 1] - d) < 1e-9 * Math.max(1, Math.abs(v)))) return i => Number((i >= 0 ? L[n - 1] + d * (i + 1) : L[0] + d * i).toPrecision(14)); }
    if (n === 1 && typeof L[0] === 'string') { const s = L[0].toLowerCase(); for (const q of LISTY) { const p = q.indexOf(s); if (p >= 0) return i => jakWzor(q[(((p + (i >= 0 ? i + 1 : i)) % q.length) + q.length) % q.length], L[0]); } const m = /^(.*?)(\d{1,9})(\D{0,3})$/.exec(L[0]); if (m && (m[1] || m[3])) return i => m[1] + String(Math.abs(+m[2] + (i >= 0 ? i + 1 : i))).padStart(m[2][0] === '0' ? m[2].length : 1, '0') + m[3]; }
    return i => L[((i % n) + n) % n];
  };
  /* Rozciąga zakres z na zakres d, który go obejmuje (w dół, w górę, w prawo albo w lewo). */
  M.wypelnij = (z, d) => {
    const L = [], pion = d.r0 !== z.r0 || d.r1 !== z.r1, dl = pion ? z.r1 - z.r0 + 1 : z.c1 - z.c0 + 1, A = pion ? [z.c0, z.c1] : [z.r0, z.r1];
    for (let p = A[0]; p <= A[1]; p++) {
      const zr = Array.from({ length: dl }, (_, i) => pion ? kom(M.a, z.r0 + i, p) : kom(M.a, p, z.c0 + i)), wart = zr.every(k => k && !k.f && k.v !== undefined) ? M.seria(zr.map(k => k.v), zr.every(k => k.s && k.s.f && k.s.f.t === 'data')) : null;
      const wstaw = (poz, i) => { const j = ((i % dl) + dl) % dl, k = zr[j], sk = (pion ? z.r0 : z.c0) + j, n = k && k.f ? { ...k, f: S.kopiaF(k.f, pion ? poz - sk : 0, pion ? 0 : poz - sk) } : k && wart ? { ...k, v: wart(i) } : k; L.push(pion ? { a: M.a, r: poz, c: p, k: n } : { a: M.a, r: p, c: poz, k: n }); };
      const [z0, z1, d0, d1] = pion ? [z.r0, z.r1, d.r0, d.r1] : [z.c0, z.c1, d.c0, d.c1]; for (let q = z1 + 1, i = 0; q <= d1; q++, i++) wstaw(q, i); for (let q = z0 - 1, i = -1; q >= d0; q--, i--) wstaw(q, i);
    } return wykonaj(L);
  };
  /* Ctrl+D i Ctrl+R: pierwszy wiersz (kolumna) zaznaczenia na resztę, bez tworzenia serii. */
  M.powiel = (z, os) => { const L = []; for (let c = z.c0; c <= z.c1; c++) for (let r = z.r0; r <= z.r1; r++) { const k = os === 'r' ? kom(M.a, z.r0, c) : kom(M.a, r, z.c0), dr = os === 'r' ? r - z.r0 : 0, dc = os === 'r' ? 0 : c - z.c0; if (dr || dc) L.push({ a: M.a, r, c, k: k && k.f ? { ...k, f: S.kopiaF(k.f, dr, dc) } : k }); } return wykonaj(L); };

  /* ---------- schowek ---------- */
  M.kopiuj = z => { z = M.przytnij(z); const K = []; for (let r = z.r0; r <= z.r1; r++) { const w = []; for (let c = z.c0; c <= z.c1; c++) w.push(kom(M.a, r, c)); K.push(w); } return { a: M.a, z, K }; };
  M.tekst = z => { z = M.przytnij(z); const W = []; for (let r = z.r0; r <= z.r1; r++) { const w = []; for (let c = z.c0; c <= z.c1; c++) { const k = kom(M.a, r, c), s = S.formatuj(M.sk.wynik(M.a, r, c), k && k.s && k.s.f).replace(/\u00a0/g, ' '); w.push(/[\t\n"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s); } W.push(w.join('\t')); } return W.join('\r\n'); };
  /* Tekst ze schowka (Excel, LibreOffice, Arkusze Google) → tablica. */
  M.zTekstu = (s, sep = '\t') => { s = s.replace(/\r\n?/g, '\n').replace(/\n$/, ''); const W = [[]]; let i = 0; while (i <= s.length) { let p = ''; if (s[i] === '"' && (sep === '\t' ? /^"(?:[^"]|"")*"(?=\t|\n|$)/ : /^"(?:[^"]|"")*"(?=[;,]|\n|$)/).test(s.slice(i, i + 40000))) { for (i++; i < s.length; i++) { if (s[i] === '"') { if (s[i + 1] === '"') i++; else { i++; break; } } p += s[i]; } } else while (i < s.length && s[i] !== sep && s[i] !== '\n') p += s[i++]; W[W.length - 1].push(p); if (i >= s.length) break; if (s[i++] === '\n') W.push([]); } return W; };
  const zeSchowka = s => { if (s === '') return null; try { const q = S.zWpisu(s); return q.fmt ? zeStylem(q, { f: q.fmt }) : q; } catch { return { v: s }; } };
  /* Wkleja blok K (z kopiuj albo z tekstu) od z; gdy zaznaczenie jest wielokrotnością bloku, powtarza go. Zwraca zajęty zakres. */
  M.wklej = (blok, z, tylkoWart) => {
    const K = blok.K || blok.map(w => w.map(zeSchowka)), H = K.length, W = Math.max(...K.map(w => w.length)), h = z.r1 - z.r0 + 1, w = z.c1 - z.c0 + 1, R = h % H ? H : h, C = w % W ? W : w; if (z.r0 + R > MAXR || z.c0 + C > MAXC) return null;
    const L = [], wn = { r0: z.r0, c0: z.c0, r1: z.r0 + R - 1, c1: z.c0 + C - 1 }; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const r = z.r0 + i, c = z.c0 + j; let k = K[i % H][j % W] || null; if (k && blok.z) { if (tylkoWart) { const v = blok.a.V[blok.z.c0 + j % W][blok.z.r0 + i % H], st = kom(M.a, r, c); k = S.jestB(v) || v === undefined || v === null ? null : zeStylem({ v }, st && st.s); } else if (k.f) k = { ...k, f: S.kopiaF(k.f, r - blok.z.r0 - i % H, c - blok.z.c0 - j % W) }; } L.push({ a: M.a, r, c, k }); }
    wykonaj(L); return wn;
  };
  /* Wytnij i wklej: formuły w całym skoroszycie wskazują nowe miejsce. */
  M.przenies = (blok, r, c) => {
    const { a, z, K } = blok, H = z.r1 - z.r0, W = z.c1 - z.c0; if (r + H >= MAXR || c + W >= MAXC || a !== M.a) return null; const dr = r - z.r0, dc = c - z.c0, wn = { r0: r, c0: c, r1: r + H, c1: c + W }; if (!dr && !dc) return wn;
    const N = new Map(), kl = (b, y, x) => b.id + ',' + y + ',' + x, daj = (b, y, x, k) => N.set(kl(b, y, x), { a: b, r: y, c: x, k }), pop = (f, b) => S.poPrzeniesieniu(f, b === a, a.nazwa, z, dr, dc);
    for (const q of M.sk.zmianyFormul(pop)) if (!(q.a === a && q.r >= z.r0 && q.r <= z.r1 && q.c >= z.c0 && q.c <= z.c1)) daj(q.a, q.r, q.c, q.nowa);
    for (let y = z.r0; y <= z.r1; y++) for (let x = z.c0; x <= z.c1; x++) daj(a, y, x, null); K.forEach((w, i) => w.forEach((k, j) => daj(a, r + i, c + j, k && k.f ? { ...k, f: pop(k.f, a) } : k))); wykonaj([...N.values()]); return wn;
  };

  /* ---------- wiersze, kolumny, arkusze ---------- */
  M.uklad = (os, gdzie, ile) => {
    const a = M.a, n = Math.abs(ile), max = os === 'r' ? MAXR : MAXC, roz = M.sk.rozmiar(a); if (ile > 0 && roz[os] + n >= max && roz[os] >= gdzie) return false;
    const przed = [], po = [], nowe = x => ile > 0 ? x >= gdzie ? x + ile : x : x >= gdzie ? x + ile : x;
    if (ile < 0) for (let c = 0; c < MAXC; c++) a.K[c].forEach((k, r) => { const x = os === 'r' ? r : c; if (k && x >= gdzie && x < gdzie + n) przed.push({ a, r, c, k }); });
    for (const q of M.sk.zmianyFormul((f, b) => S.poZmianie(f, b === a, a.nazwa, os, gdzie, ile))) { const x = os === 'r' ? q.r : q.c, usun = q.a === a && ile < 0 && x >= gdzie && x < gdzie + n; if (usun) continue; przed.push({ a: q.a, r: q.r, c: q.c, k: q.stara }); po.push({ a: q.a, r: q.a === a && os === 'r' ? nowe(q.r) : q.r, c: q.a === a && os === 'c' ? nowe(q.c) : q.c, k: q.nowa }); }
    const szer = a.szer; const kopia = { K: Array.from({ length: MAXC }, () => []), szer: { ...szer } }; M.sk.przesun(kopia, os, gdzie, ile); return wykonaj(po, { przed, st: { a, os, gdzie, ile }, uk: [[a, 'szer', szer, kopia.szer], ...M.przesPola(a, os, gdzie, ile)] });
  };
  M.szerokosc = (L, w) => { const a = M.a, n = { ...a.szer }; for (const c of L) { if (w === null) delete n[c]; else n[c] = Math.max(24, Math.min(600, Math.round(typeof w === 'function' ? w(c) : w))); } return wykonaj([], { uk: [[a, 'szer', a.szer, n]] }); };
  M.zamroz = (r, c) => wykonaj([], { uk: [[M.a, 'mroz', M.a.mroz, { r, c }]] });
  const zlaNazwa = n => !n || n.length > 31 || /[\\/?*[\]:]/.test(n) || /^'|'$/.test(n);
  M.dodajArkusz = () => { let i = M.sk.ark.length + 1; while (M.sk.arkusz(t('Arkusz', 'Sheet') + i)) i++; const st = M.sk.ark.slice(), a = new S.Arkusz(t('Arkusz', 'Sheet') + i), w = { ark: [st, [...st, a]], aPo: a }; wykonaj([], w); M.a = a; };
  M.usunArkusz = a => { if (M.sk.ark.length < 2) return false; const L = M.sk.zmianyFormul(f => S.poNazwie(f, a.nazwa, null)).filter(q => q.a !== a), st = M.sk.ark.slice(); return wykonaj(L.map(q => ({ a: q.a, r: q.r, c: q.c, k: q.nowa })), { ark: [st, st.filter(b => b !== a)] }); };
  /* Zwraca opis kłopotu albo ''. */
  M.nazwijArkusz = (a, n) => { n = n.trim(); if (n === a.nazwa) return ''; if (zlaNazwa(n)) return t('Nazwa arkusza może mieć do 31 znaków, bez \\ / ? * [ ] :', 'A sheet name can have up to 31 characters, without \\ / ? * [ ] :'); const b = M.sk.arkusz(n); if (b && b !== a) return t('Arkusz o tej nazwie już jest.', 'A sheet with this name already exists.'); const L = M.sk.zmianyFormul(f => S.poNazwie(f, a.nazwa, n)); wykonaj(L.map(q => ({ a: q.a, r: q.r, c: q.c, k: q.nowa })), { uk: [[a, 'nazwa', a.nazwa, n]], pelne: true }); return ''; };

  /* ---------- sortowanie ---------- */
  /* Obszar danych wokół komórki, jak Ctrl+A w Excelu. */
  M.obszar = (r, c) => { const pel = (y, x) => { const k = y >= 0 && x >= 0 && y < MAXR && x < MAXC && M.a.K[x][y]; return !!k && (k.f || k.v !== undefined); }; let z = { r0: r, c0: c, r1: r, c1: c }, zm = true; while (zm) { zm = false; const w = y => { for (let x = z.c0 - 1; x <= z.c1 + 1; x++) if (pel(y, x)) return true; return false; }, k = x => { for (let y = z.r0 - 1; y <= z.r1 + 1; y++) if (pel(y, x)) return true; return false; }; while (z.r0 > 0 && w(z.r0 - 1)) { z.r0--; zm = true; } while (z.r1 < MAXR - 1 && w(z.r1 + 1)) { z.r1++; zm = true; } while (z.c0 > 0 && k(z.c0 - 1)) { z.c0--; zm = true; } while (z.c1 < MAXC - 1 && k(z.c1 + 1)) { z.c1++; zm = true; } } return z; };
  /* Pierwszy wiersz to nagłówek, gdy ma sam tekst, a pod nim w którejś kolumnie jest liczba. */
  M.naglowek = z => { if (z.r1 === z.r0) return false; let l = false; for (let c = z.c0; c <= z.c1; c++) { const v = M.sk.wynik(M.a, z.r0, c); if (v !== null && typeof v !== 'string') return false; if (v !== null && typeof M.sk.wynik(M.a, z.r0 + 1, c) !== 'string' && M.sk.wynik(M.a, z.r0 + 1, c) !== null) l = true; } return l; };
  /* Układa wiersze zakresu: na miejsce od + i trafia wiersz P[i]; reszta zakresu zostaje pusta. */
  M.przestaw = (z, od, P) => { const L = []; for (let i = 0; od + i <= z.r1; i++) { const skad = P[i], dokad = od + i; if (skad !== dokad) for (let x = z.c0; x <= z.c1; x++) { const k = skad === undefined ? null : kom(M.a, skad, x); L.push({ a: M.a, r: dokad, c: x, k: k && k.f ? { ...k, f: S.kopiaF(k.f, dokad - skad, 0) } : k }); } } return wykonaj(L); };
  M.sortuj = (z, c, rosn, nagl) => {
    z = { ...z, r1: Math.min(z.r1, M.sk.rozmiar(M.a).r) }; const od = z.r0 + (nagl ? 1 : 0), W = []; if (od >= z.r1) return false; for (let r = od; r <= z.r1; r++) W.push(r); const w = r => M.sk.wynik(M.a, r, c), kon = v => v === null ? 2 : S.jestB(v) ? 1 : 0;
    const P = W.slice().sort((p, q) => { const x = w(p), y = w(q), d = kon(x) - kon(y); return d || (kon(x) ? 0 : S.porzadek(x, y) * (rosn ? 1 : -1)) || p - q; }); return M.przestaw(z, od, P);
  };
  /* Zakres liczb nad komórką albo na lewo od niej, do przycisku Suma. */
  M.zgadnij = (r, c) => { const l = (y, x) => y >= 0 && x >= 0 && typeof M.sk.wynik(M.a, y, x) === 'number'; let y = r - 1; while (l(y, c)) y--; if (y < r - 1) return { r0: y + 1, c0: c, r1: r - 1, c1: c }; let x = c - 1; while (l(r, x)) x--; return x < c - 1 ? { r0: r, c0: x + 1, r1: r, c1: c - 1 } : null; };
  M.podsumuj = (z, pomin) => { let n = 0, l = 0, min = Infinity, max = -Infinity; const L = []; for (let c = z.c0; c <= z.c1; c++) { const V = M.a.V[c], k = Math.min(z.r1, V.length - 1); for (let r = z.r0; r <= k; r++) { const v = V[r]; if (v === null || v === undefined || v === '' || pomin && pomin[r]) continue; n++; if (typeof v === 'number') { l++; L.push(v); if (v < min) min = v; if (v > max) max = v; } } } return { n, l, suma: S.suma(L), sr: l ? S.suma(L) / l : null, min, max }; };

  /* ---------- plik projektu ---------- */
  M.KOLORY = ['#1f2937', '#b91c1c', '#c2410c', '#a16207', '#15803d', '#0f766e', '#1d4ed8', '#7e22ce', '#be185d', '#ffffff']; M.TLA = ['#fee2e2', '#ffedd5', '#fef9c3', '#dcfce7', '#ccfbf1', '#dbeafe', '#f3e8ff', '#fce7f3', '#e5e7eb', '#166534'];
  const FT = new Set(['liczba', 'procent', 'waluta', 'data', 'dataczas', 'czas', 'tekst']), hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
  /* Styl z obcego pliku: zostają tylko znane pola i wartości. */
  M.czystyStyl = s => { if (!s || typeof s !== 'object') return undefined; const o = {}; for (const p of ['b', 'i', 'u', 'q', 'x', 'p']) if (s[p]) o[p] = 1; if (M.WIELK.includes(s.h)) o.h = s.h; for (const p of ['l', 'n']) if (typeof s[p] === 'string' && s[p]) o[p] = s[p].slice(0, 2000); if (hex(s.k)) o.k = s.k; if (hex(s.t)) o.t = s.t; if (['l', 'c', 'r'].includes(s.w)) o.w = s.w; if (Number.isInteger(s.o) && s.o > 0 && s.o < 16) o.o = s.o; if (s.f && FT.has(s.f.t)) { o.f = { t: s.f.t }; if (Number.isInteger(s.f.d) && s.f.d >= 0 && s.f.d <= 10) o.f.d = s.f.d; if (typeof s.f.w === 'string' && s.f.w.length < 6) o.f.w = s.f.w; } return Object.keys(o).length ? o : undefined; };
  M.doPliku = () => { const sty = [], spis = new Map(); return JSON.stringify({ rodzaj: 'CappyCells', wersja: 1, nazwa: M.nazwa, aktywny: M.sk.ark.indexOf(M.a), arkusze: M.sk.ark.map(a => { const k = []; a.K.forEach((K, c) => K.forEach((q, r) => { if (!q) return; const w = [r, c, q.f ? { f: q.f } : q.v === undefined ? null : q.v]; if (q.s) { const j = JSON.stringify(q.s); if (!spis.has(j)) { spis.set(j, sty.length); sty.push(q.s); } w.push(spis.get(j)); } k.push(w); })); return { nazwa: a.nazwa, szer: a.szer, mroz: a.mroz, wys: a.wys, reg: a.reg, filtr: a.filtr, wyk: a.wyk, scal: a.scal, ukr: a.ukr, kolor: a.kolor, siatka: a.siatka, k }; }), style: sty }); };
  M.zPliku = txt => {
    let p; try { p = JSON.parse(txt); } catch { throw new Error(t('To nie jest plik CappyCells.', 'This is not a CappyCells file.')); } if (!p || p.rodzaj !== 'CappyCells' || !Array.isArray(p.arkusze) || !p.arkusze.length) throw new Error(t('To nie jest plik CappyCells.', 'This is not a CappyCells file.')); if (p.wersja > 1) throw new Error(t('Ten plik zapisała nowsza wersja CappyCells.', 'This file was saved by a newer version of CappyCells.'));
    const sk = new S.Skoroszyt(), sty = (Array.isArray(p.style) ? p.style : []).map(M.czystyStyl), nr = (v, m) => Number.isInteger(v) && v >= 0 && v < m;
    for (const q of p.arkusze.slice(0, 100)) { let n = typeof q.nazwa === 'string' && !zlaNazwa(q.nazwa) ? q.nazwa : t('Arkusz', 'Sheet') + (sk.ark.length + 1); while (sk.arkusz(n)) n = n.slice(0, 28) + '_2'; const a = sk.dodaj(n); for (const c in q.szer || {}) if (nr(+c, MAXC) && q.szer[c] >= 24 && q.szer[c] <= 600) a.szer[+c] = +q.szer[c]; if (q.mroz) a.mroz = { r: nr(q.mroz.r, 20) ? q.mroz.r : 0, c: nr(q.mroz.c, 10) ? q.mroz.c : 0 };
      M.polaZPliku(a, q); for (const w of Array.isArray(q.k) ? q.k : []) { if (!Array.isArray(w) || !nr(w[0], MAXR) || !nr(w[1], MAXC)) continue; const v = w[2], k = {}; if (v && typeof v === 'object') { if (typeof v.f === 'string' && v.f[0] === '=') k.f = v.f.slice(0, S.MAXF); } else if (typeof v === 'string') k.v = v.slice(0, 32767); else if (typeof v === 'boolean' || typeof v === 'number' && Number.isFinite(v)) k.v = v; if (sty[w[3]]) k.s = sty[w[3]]; if (czysta(k)) a.K[w[1]][w[0]] = k; } }
    M.sk = sk; M.a = sk.ark[nr(p.aktywny, sk.ark.length) ? p.aktywny : 0]; M.nazwa = String(p.nazwa || '').slice(0, 100) || t('Bez nazwy', 'Untitled'); M.hist = []; M.poz = 0; sk.odbuduj(); M.wer++;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
/* Szukanie i zamiana: w wartościach i w zapisie formuł (tak, jak widzi go użytkownik). */
(function (CC) {
  'use strict';
  const S = CC.silnik, M = CC.model, idz = f => { for (let c = 0; c < S.MAXC; c++) M.a.K[c].forEach((k, r) => { if (k && (k.f || k.v !== undefined)) f(r, c, k); }); };
  M.szukaj = q => { const L = [], m = q.toLowerCase(); if (!m) return L; idz((r, c, k) => { const s = S.formatuj(M.sk.wynik(M.a, r, c), k.s && k.s.f).replace(/\u00a0/g, ' '); if (s.toLowerCase().includes(m) || S.doEdycji(k).toLowerCase().includes(m)) L.push({ r, c, s }); }); return L.sort((a, b) => a.r - b.r || a.c - b.c); };
  /* Zwraca { ile, zle }: zle – komórki, w których po zamianie formuła byłaby niepoprawna (zostają bez zmian). */
  M.zamien = (q, na) => { const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), P = []; let zle = 0; idz((r, c, k) => { const s = S.doEdycji(k), n = s.replace(re, () => na); if (n === s) return; try { const w = S.zWpisu(n, k.s && k.s.f && k.s.f.t === 'tekst'), o = w ? w.f ? { f: w.f } : { v: w.v } : {}; if (k.s) o.s = k.s; P.push({ a: M.a, r, c, k: w || k.s ? o : null }); } catch (e) { if (!S.jestB(e)) throw e; zle++; } }); if (P.length) M.zmien(P); return { ile: P.length, zle }; };
})((typeof globalThis !== 'undefined' ? globalThis : window).CC);
