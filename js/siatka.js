/* CappyCells – siatka: rysuje tylko widoczne komórki, w czterech częściach, gdy wiersze lub kolumny są zamrożone. © 2026 CappySoft.pl, licencja MIT */
(function (G) {
  'use strict';
  const CC = G.CC, S = CC.silnik, M = CC.model, { MAXR, MAXC } = S, $ = i => document.getElementById(i), U = CC.siat = { ak: { r: 0, c: 0 }, kon: { r: 0, c: 0 }, lupa: 1, odw: [], kop: null, podgl: null, wyr: [] };
  const SZER = U.SZER = 100, FONT = '"Segoe UI",system-ui,-apple-system,Roboto,"Noto Sans",Arial,sans-serif', esc = CC.esc = s => String(s).replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
  let X = [], H = 26, HN = 26, HW = 52, mr = 0, mc = 0, cw = 0, ch = 0, plan = 0, sia, pod, wys; const ctx = document.createElement('canvas').getContext('2d');
  U.zaz = () => M.zakres(U.ak.r, U.ak.c, U.kon.r, U.kon.c);
  const uklad = () => {
    const z = U.lupa; H = Math.round(26 * z); HN = Math.round(27 * z); HW = Math.round(54 * z); X = [0]; for (let c = 0; c < MAXC; c++) X.push(X[c] + Math.round((U.podgl && U.podgl.c === c ? U.podgl.w : M.a.szer[c] || SZER) * z));
    cw = sia.clientWidth; ch = sia.clientHeight; ({ r: mr, c: mc } = M.a.mroz); if (X[mc] > (cw - HW) * .7) mc = 0; if (mr * H > (ch - HN) * .7) mr = 0;
    wys.style.width = HW + X[MAXC] + 'px'; wys.style.height = HN + MAXR * H + 'px'; pod.style.width = cw + 'px'; pod.style.height = ch + 'px'; pod.style.setProperty('--h', H - 1 + 'px'); pod.style.setProperty('--z', z);
  };
  const kolX = x => { let a = 0, b = MAXC - 1; while (a < b) { const s = (a + b + 1) >> 1; if (X[s] <= x) a = s; else b = s - 1; } return a; }, SX = () => sia.scrollLeft, SY = () => sia.scrollTop;
  /* Położenie zakresu na ekranie (w układzie #pod). */
  U.miejsce = z => { const x = c => HW + X[c] - (c >= mc ? SX() : 0), y = r => HN + r * H - (r >= mr ? SY() : 0), l = x(z.c0), g = y(z.r0); return { l, g, w: X[z.c1 + 1] - X[z.c0], h: (z.r1 - z.r0 + 1) * H, widac: (z.c0 < mc || l >= HW + X[mc] - 1) && (z.r0 < mr || g >= HN + mr * H - 1) && l < cw && g < ch }; };
  /* Co jest pod wskaźnikiem: { typ: 'k' | 'kol' | 'w' | 'rog', r, c, brzeg } */
  U.trafienie = (px, py) => { const b = pod.getBoundingClientRect(), x = px - b.left, y = py - b.top, wx = Math.max(0, x - HW), wy = Math.max(0, y - HN), c = kolX(wx < X[mc] ? wx : wx + SX()), r = Math.max(0, Math.min(MAXR - 1, Math.floor((wy < mr * H ? wy : wy + SY()) / H))); return { typ: x < HW && y < HN ? 'rog' : y < HN ? 'kol' : x < HW ? 'w' : 'k', r, c, x, y }; };
  U.przewin = (dx, dy) => { sia.scrollLeft += dx; sia.scrollTop += dy; }; U.brzeg = (x, y) => [x < HW + X[mc] + 8 && U.kon.c >= mc ? -1 : x > cw - 12 ? 1 : 0, y < HN + mr * H + 6 && U.kon.r >= mr ? -1 : y > ch - 12 ? 1 : 0];
  U.pokaz = (r, c) => { uklad(); if (c >= mc) { const w = cw - HW - X[mc], l = X[c] - X[mc]; if (l < SX()) sia.scrollLeft = l; else if (X[c + 1] - X[mc] > SX() + w) sia.scrollLeft = Math.min(l, X[c + 1] - X[mc] - w); } if (r >= mr) { const h = ch - HN - mr * H, g = (r - mr) * H; if (g < SY()) sia.scrollTop = g; else if (g + H > SY() + h) sia.scrollTop = g + H - h; } };
  U.strona = () => Math.max(1, Math.floor((ch - HN - mr * H) / H) - 1);

  /* ---------- czytelne kolory ---------- */
  const lum = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }, kontrast = CC.kontrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }, pam = new Map();
  /* Kolor tekstu na danym tle; gdy kontrast jest za mały, rozjaśnia go albo przyciemnia do 4,5:1. */
  const czytelny = U.czytelny = (k, tlo) => { const kl = k + tlo; if (pam.has(kl)) return pam.get(kl); let w = k; if (!k) w = kontrast('#17211b', tlo) >= kontrast('#ffffff', tlo) ? '#17211b' : '#ffffff'; else { const cel = lum(tlo) > .18 ? 0 : 255; for (let i = 1; i <= 20 && kontrast(w, tlo) < 5.8; i++) w = '#' + [1, 3, 5].map(j => { const v = parseInt(k.substr(j, 2), 16); return Math.round(v + (cel - v) * i / 20).toString(16).padStart(2, '0'); }).join(''); } pam.set(kl, w); return w; };
  const mierz = (s, st, z = U.lupa) => { ctx.font = `${st && st.i ? 'italic ' : ''}${st && st.b ? '700 ' : ''}${14.5 * z}px ${FONT}`; return ctx.measureText(s).width; }; U.mierz = mierz;
  const tekst = (v, st) => S.formatuj(v, st && st.f);
  /* Liczba w wąskiej kolumnie: najpierw mniej cyfr po przecinku, potem ####. */
  const zmiesc = (v, st, w) => { const s = tekst(v, st); if (typeof v !== 'number' || mierz(s, st) <= w) return s; if (!(st && st.f)) for (let d = 8; d >= 0; d--) { const n = Number(v.toFixed(d)); if (!n && v) break; const q = S.formatuj(n); if (mierz(q, st) <= w) return q; } return '#'.repeat(Math.max(1, Math.floor(w / mierz('#', st)))); };
  U.dopasuj = c => { let w = 0; M.a.K[c].forEach((k, r) => { if (!k) return; w = Math.max(w, mierz(tekst(M.sk.wynik(M.a, r, c), k.s), k.s, 1)); }); return w ? w + 14 : SZER; };

  /* ---------- rysowanie ---------- */
  const czesc = (el, r0, r1, c0, c1, ox, oy, l, g, w, h) => {
    if (w <= 0 || h <= 0) { el.style.display = 'none'; return; } el.style.cssText = `left:${l}px;top:${g}px;width:${w}px;height:${h}px`; const a = M.a, ciemny = document.documentElement.dataset.motyw === 'ciemny', TB = ciemny ? '#1d2520' : '#ffffff', kr = ciemny ? '#eef4ef' : '#17211b', o = [];
    for (let r = r0; r <= r1; r++) o.push(`<div class="lw" style="top:${(r + 1) * H - 1 - oy}px"></div>`); for (let c = c0; c <= c1; c++) o.push(`<div class="lk" style="left:${X[c + 1] - 1 - ox}px"></div>`);
    const pusta = (r, c) => { const k = a.K[c][r]; return !k || !k.f && k.v === undefined; };
    for (let c = Math.max(c0 >= mc ? mc : 0, c0 - 8); c <= c1; c++) {
      const K = a.K[c], V = a.V[c]; for (let r = r0; r <= r1; r++) {
        const k = K[r]; if (!k) continue; const s = k.s, v = V[r]; if (c < c0 && (typeof v !== 'string' || !pusta(r, c + 1))) continue; const wk = X[c + 1] - X[c], bl = S.jestB(v), w = s && s.w || (bl || typeof v === 'boolean' ? 'c' : typeof v === 'number' ? 'r' : 'l'), t = v === null || v === undefined ? '' : zmiesc(v, s, wk - 10 * U.lupa).replace(/\s*\n\s*/g, ' '); let szer = wk;
        if (typeof v === 'string' && w === 'l') { const p = mierz(t, s) + 12 * U.lupa; for (let x = c + 1; szer < p && x < MAXC && pusta(r, x) && (x >= mc || c < mc); x++) szer += X[x + 1] - X[x]; }
        const tlo = s && s.t; let st = `left:${X[c] - ox}px;top:${r * H - oy}px;width:${szer}px;height:${H}px`;
        if (szer > wk) { st += ';background:none;border-color:transparent'; o.push(`<div class="k" style="left:${X[c] - ox}px;top:${r * H - oy}px;width:${szer}px;height:${H}px;color:transparent"></div>`); } if (tlo) { st += ';background:' + (szer > wk ? `linear-gradient(${tlo},${tlo}) 0 0/${wk}px 100% no-repeat` : tlo); }
        if (s) { if (s.k || tlo) st += ';color:' + (bl && !tlo ? 'var(--er)' : czytelny(s.k || '', tlo || TB)); if (s.b) st += ';font-weight:700'; if (s.i) st += ';font-style:italic'; if (s.u) st += ';text-decoration:underline'; }
        o.push(`<div class="k ${w}${bl ? ' er' : ''}" style="${st}">${esc(t)}</div>`);
        if (s && s.o) { const lew = c && a.K[c - 1][r], gor = r && K[r - 1], q = s.o & ~((lew && lew.s && lew.s.o & 2 ? 8 : 0) | (gor && gor.s && gor.s.o & 4 ? 1 : 0)), b = (n, f) => q & n ? `<div style="position:absolute;background:${kr};${f}"></div>` : '', x = X[c] - ox, y = r * H - oy; o.push(b(1, `left:${x}px;top:${y}px;width:${wk}px;height:2px`), b(4, `left:${x}px;top:${y + H - 2}px;width:${wk}px;height:2px`), b(8, `left:${x}px;top:${y}px;width:2px;height:${H}px`), b(2, `left:${x + wk - 2}px;top:${y}px;width:2px;height:${H}px`)); }
      }
    }
    const rm = (kl, z, d = '', w = '') => { if (z.r1 < r0 || z.r0 > r1 || z.c1 < c0 || z.c0 > c1) return; o.push(`<div class="${kl}" style="left:${X[z.c0] - ox}px;top:${z.r0 * H - oy}px;width:${X[z.c1 + 1] - X[z.c0]}px;height:${(z.r1 - z.r0 + 1) * H}px;${d}">${w}</div>`); }, z = U.zaz();
    if (!U.E) { rm('zaz' + (!U.cel && z.r0 === z.r1 && z.c0 === z.c1 ? ' jedna' : ''), U.cel || z); rm('akt', { r0: U.ak.r, r1: U.ak.r, c0: U.ak.c, c1: U.ak.c }); if (z.r1 >= r0 && z.r1 <= r1 && z.c1 >= c0 && z.c1 <= c1 && z.r1 < MAXR - 1) o.push(`<div class="uchw" style="left:${X[z.c1 + 1] - ox - 9}px;top:${(z.r1 + 1) * H - oy - 9}px"></div>`); }
    if (U.kop && U.kop.a === a) rm('kop', U.kop.z); for (const q of [...U.odw, ...U.wyr]) if (q.a === a) rm('odw', q.z, `border-color:${q.k};background:${q.k}22`, q.n ? `<b style="background:${q.k}">${esc(q.n)}</b>` : ''); el.innerHTML = o.join('');
  };
  const rysuj = () => {
    plan = 0; uklad(); const fx = X[mc], fy = mr * H, sx = SX(), sy = SY(), w = cw - HW - fx, h = ch - HN - fy, c0 = Math.max(mc, kolX(fx + sx)), c1 = kolX(fx + sx + w), r0 = mr + Math.floor(sy / H), r1 = Math.min(MAXR - 1, mr + Math.floor((sy + h) / H));
    czesc($('pR'), r0, r1, c0, c1, fx + sx, fy + sy, HW + fx, HN + fy, w, h); czesc($('pG'), 0, mr - 1, 0, mc - 1, 0, 0, HW, HN, fx, fy); czesc($('pL'), 0, mr - 1, c0, c1, fx + sx, 0, HW + fx, HN, w, fy); czesc($('pD'), r0, r1, 0, mc - 1, 0, fy + sy, HW, HN + fy, fx, h);
    const z = U.zaz(), kol = c => { const l = X[c] - (c >= mc ? sx : 0); return `<div class="${c >= z.c0 && c <= z.c1 ? 'on' : ''}" style="left:${l}px;top:0;width:${X[c + 1] - X[c]}px;height:${HN}px">${S.nazwaKol(c)}</div><div class="uch" data-c="${c}" style="left:${l + X[c + 1] - X[c] - 6}px"></div>`; }, wie = r => `<div class="${r >= z.r0 && r <= z.r1 ? 'on' : ''}" style="left:0;top:${r * H - (r >= mr ? sy : 0)}px;width:${HW}px;height:${H}px">${r + 1}</div>`, L = [], W = [];
    for (let c = c0; c <= c1; c++) L.push(kol(c)); for (let c = 0; c < mc; c++) L.push(kol(c)); for (let r = r0; r <= r1; r++) W.push(wie(r)); for (let r = 0; r < mr; r++) W.push(wie(r));
    $('nK').style.cssText = `left:${HW}px;top:0;width:${cw - HW}px;height:${HN}px`; $('nK').innerHTML = L.join(''); $('nW').style.cssText = `left:0;top:${HN}px;width:${HW}px;height:${ch - HN}px`; $('nW').innerHTML = W.join(''); $('rog').style.width = HW + 'px'; $('rog').style.height = HN + 'px';
    pod.querySelectorAll('.zam').forEach(e => e.remove()); if (mc) pod.insertAdjacentHTML('beforeend', `<div class="zam" style="left:${HW + fx - 1}px;top:0;width:2px;height:${ch}px"></div>`); if (mr) pod.insertAdjacentHTML('beforeend', `<div class="zam" style="top:${HN + fy - 1}px;left:0;height:2px;width:${cw}px"></div>`);
    U.edytor();
  };
  U.edytor = () => {
    const ed = $('ed'), E = U.E, q = E ? E : U.ak, p = U.miejsce({ r0: q.r, r1: q.r, c0: q.c, c1: q.c }), wid = !!E && p.widac && E.a === M.a; ed.classList.toggle('ukryte', !wid);
    const l = Math.max(HW, Math.min(p.l, cw - 40)), g = Math.max(HN, Math.min(p.g, ch - H)); ed.style.cssText = `left:${l - 1}px;top:${g - 1}px;width:${Math.min(cw - l, Math.max(p.w + 2, wid ? mierz(ed.value) + 34 * U.lupa : 0))}px;height:${H + 2}px;line-height:${H - 4}px;font-size:${14.5 * U.lupa}px`;
  };
  U.rysuj = () => { if (!plan) plan = requestAnimationFrame(rysuj); }; U.terazRysuj = () => { cancelAnimationFrame(plan); rysuj(); };
  U.start = () => { sia = $('siatka'); pod = $('pod'); wys = $('wys'); sia.addEventListener('scroll', U.rysuj, { passive: true }); new ResizeObserver(U.rysuj).observe(sia); };
})(window);
