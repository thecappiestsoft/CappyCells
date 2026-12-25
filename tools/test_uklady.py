"""Test czterech układów ekranu: python tools/test_uklady.py [folder na zrzuty] [układ]. Bez układu sprawdza wszystkie naraz."""
import pathlib, subprocess, sys
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; Z = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None; sys.stdout.reconfigure(encoding='utf-8')
if len(sys.argv) < 3:
    P = [subprocess.Popen([sys.executable, __file__, str(Z or R / 'dist'), u], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding='utf-8', env={**__import__('os').environ, 'PYTHONIOENCODING': 'utf-8'}) for u in ('b', 'a', 'e', 'k', 'waski')]; print(''.join(p.communicate()[0] for p in P)); sys.exit(any(p.returncode for p in P))
u = sys.argv[2]; n = zle = 0
def ok(w, o):
    global n, zle; n += 1
    if not w: zle += 1; print('  ✗', u, o)
def rowne(a, b, o): ok(a == b, f'{o}: jest {a!r}, ma być {b!r}')
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge'); w = u == 'waski'; kx = b.new_context(viewport={'width': 390, 'height': 800} if w else {'width': 1366, 'height': 768}, locale='pl-PL', color_scheme='light', has_touch=w); g = kx.new_page(); g.set_default_timeout(6000); BL = []; k = g.keyboard; J = g.evaluate; cz = lambda ms=70: g.wait_for_timeout(ms)
    g.on('pageerror', lambda e: BL.append(str(e))); g.on('console', lambda m: BL.append(m.text) if m.type == 'error' else None); g.goto((R / 'index.html').as_uri()); J('CC.gotowe'); zr = lambda x: Z and g.screenshot(path=Z / f'u-{u}-{x}.png')
    if w: ok(not g.is_visible('dialog'), 'bez pytania na telefonie'); g.set_viewport_size({'width': 1200, 'height': 800}); g.wait_for_selector('dialog[open] [data-u]'); ok(True, 'pytanie po poszerzeniu okna'); k.press('Escape'); g.set_viewport_size({'width': 390, 'height': 800}); g.wait_for_function("document.documentElement.hasAttribute('data-waski')")
    else: ok(g.is_visible('dialog'), 'wybór przy pierwszym uruchomieniu'); rowne(J("document.querySelector('[data-u][aria-pressed=true]').dataset.u"), 'a', 'domyślny układ'); g.click(f'[data-u={u}]'); rowne(J("localStorage.getItem('cappycells-uklad')"), u, 'zapamiętany układ')
    J("CC.model.zPliku(CC.przyklady[0].f())"); g.fill('#adres', 'D5:D9'); g.press('#adres', 'Enter'); cz(150); rowne(J("document.documentElement.dataset.uk"), 'b' if w else u, 'układ'); zr('start')
    KON = """()=>{const p=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),h=c=>{p.clearRect(0,0,1,1);p.fillStyle=c;p.fillRect(0,0,1,1);const d=p.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]]},hx=a=>'#'+a.slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join(''),W=[];for(const e of document.querySelectorAll('body *')){if(!e.offsetParent||e.closest('.sr,:disabled,#ed.ukryte,option'))continue;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const s=getComputedStyle(e),f=h(s.color);if(f[3]===0)continue;let t=e,b=[0,0,0,0];while(t&&b[3]<255){b=h(getComputedStyle(t).backgroundColor);if(b[3]<255&&getComputedStyle(t).backgroundImage!=='none')break;t=t.parentElement}if(b[3]<255)continue;const k=CC.kontrast(hx(f),hx(b));if(k<4.5)W.push([e.id||e.className||e.tagName,e.textContent.slice(0,20),+k.toFixed(2)])}return W}"""
    WID = "[document.documentElement.scrollWidth<=innerWidth,document.documentElement.scrollHeight<=innerHeight,(t=>t>=0&&t<=6)(document.getElementById('gora').getBoundingClientRect().top),document.getElementById('dol').getBoundingClientRect().bottom<=innerHeight+1]"
    MA = "[...document.querySelectorAll('#gora button,#gora input,#karty button,#pas button,#pop button,#pop input,#dol button,#dol select')].filter(e=>e.offsetParent&&(e.offsetWidth<24||e.offsetHeight<24||!(e.getAttribute('aria-label')||e.textContent.trim()||e.labels&&e.labels.length))).map(e=>e.outerHTML.slice(0,90))"
    ZB = "[...document.querySelectorAll('#pas [data-p],#pop [data-p]')].map(e=>e.dataset.p).concat([...document.querySelectorAll('#pas [data-f],#pop [data-f]')].map(e=>'f:'+e.dataset.f))"; jest = set(['cofnij', 'ponow', 'krok', 'biuro', 'skroty', 'motyw'])
    def zbierz(o): cz(40); jest.update(J(ZB)); rowne(J(KON), [], 'kontrast ' + o); rowne(J(MA), [], 'rozmiar i nazwy ' + o); rowne(J("[...document.querySelectorAll('#pop button')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)"), [], 'napisy ' + o); q = J("(e=>e.hidden?null:(r=>[r.left,r.top,r.right,r.bottom])(e.getBoundingClientRect()))(document.getElementById('pop'))"); ok(not q or q[0] >= 0 and q[1] >= 0 and q[2] <= g.viewport_size['width'] and q[3] <= g.viewport_size['height'], f'okienko na ekranie {o}: {q}')
    for m in ('jasny', 'ciemny'):
        rowne(J(WID), [True] * 4, 'nic nie wystaje'); zbierz(m)
        if u in ('b', 'waski'): g.click('#wszystkie'); [(g.click(f'#pop [data-z={x}]'), zbierz(x + ' ' + m), zr(f'{x}-{m}')) for x in ('plik', 'edycja', 'wstaw', 'wyglad', 'dane', 'formuly', 'widok')]; k.press('Escape')
        elif u != 'e': [(g.click(f'#slowa [data-m={x}]'), zbierz(x + ' ' + m), zr(f'{x}-{m}')) for x in ('plik', 'edycja', 'wstaw', 'wyglad', 'dane', 'formuly', 'widok')]; k.press('Escape')
        for x in J("CC.pol.WSTAZKA.map(k=>k.id)") if u == 'e' else [None]:
            if x: g.click(f'#k-{x}'); zbierz(f'karta {x} {m}'); zr(f'{x}-{m}'); ok(J("(e=>e.scrollWidth<=e.clientWidth)(document.getElementById('pas'))"), 'karta mieści się: ' + x)
            for y in J("[...document.querySelectorAll('#pas [data-pop]')].map(e=>e.dataset.pop)"): g.click(f'#pas [data-pop={y}]'); zbierz(f'lista {y} {m}'); k.press('Escape')
        if u == 'e': g.click('#karty [data-m=plik]'); zbierz('plik ' + m); k.press('Escape'); g.click('#k-glowne')
        zr(m); g.click('#motyw')
    brak = sorted(set(J("Object.keys(CC.pol.D)")) - jest - {'suma', 'kolor', 'tlo', 'ramka', 'format', 'wielk', 'tabela', 'wykres'}); rowne(brak, [], 'każde polecenie jest w układzie'); rowne(sorted({'f:kolor', 'f:tlo', 'f:ramka', 'f:format', 'f:wielk', 'f:tabela', 'f:wykres', 'f:szybka'} - jest), [], 'każda grupa jest w układzie')
    # praca w układzie: polecenie z paska, wykres, panel
    g.fill('#adres', 'A5'); g.press('#adres', 'Enter'); g.click('#pas [data-p=b]'); rowne(J("CC.model.sk.kom(CC.model.a,4,0).s.b"), 1, 'pogrubienie z paska'); g.click('#pas [data-pop=tlo]'); g.click('#pop [data-w="#dbeafe"]'); rowne([J("CC.model.sk.kom(CC.model.a,4,0).s.t"), J("document.activeElement.id"), g.is_visible('#pop')], ['#dbeafe', 'ed', False], 'kolor z listy i powrót do siatki'); k.press('Control+z'); k.press('Control+z')
    # styl i stopka: link widoczny, uszy nie są ucięte, uchwyt zaznaczenia działa, fala nie zasłania siatki
    q = J("(e=>{const r=e.getBoundingClientRect();return [e.href,r.height>=24,r.left>=0,r.right<=innerWidth,r.bottom<=innerHeight||!!e.closest('#pop')]})([...document.querySelectorAll('.stopka a')].find(e=>e.offsetParent)||document.body)"); rowne(q, ['https://cappysoft.pl/', True, True, True, True], 'stopka'); k.press('Escape')
    q = J("(()=>{const b=document.querySelector('#arkusze [aria-selected=true]').getBoundingClientRect(),a=document.getElementById('arkusze').getBoundingClientRect(),s=document.getElementById('srodek').getBoundingClientRect(),d=document.getElementById('dol').getBoundingClientRect(),h=getComputedStyle(document.getElementById('dol'),'::before');return [b.top-10>=a.top,document.getElementById('arkusze').scrollHeight<=document.getElementById('arkusze').clientHeight,h.display==='none'||h.content==='none'||s.bottom<=d.top-14]})()"); rowne(q, [True] * 3, 'uszy i fala')
    k.press('Control+Home')
    for _ in range(3): k.press('PageDown')
    cz(); q = J("(()=>{const U=CC.siat,m=U.miejsce({r0:U.ak.r,r1:U.ak.r,c0:0,c1:0}),b=document.getElementById('pod').getBoundingClientRect(),p=document.getElementById('pas').getBoundingClientRect();return [b.top+m.g+m.h,p.top,b.bottom]})()"); ok(q[0] <= (q[1] if u == 'b' else q[2]) + 1, f'aktywna komórka widoczna: {q}'); k.press('Control+Home')
    g.fill('#adres', 'A4:B9'); g.press('#adres', 'Enter'); k.press('Control+k'); k.type('wykres'); k.press('Enter'); g.click('#pop [data-f=wykres][data-w=kol]'); cz(150); ok(g.is_visible('.wyk'), 'wykres'); zr('wykres')
    if u in ('b', 'waski'): g.click('#kon [data-w=lin]'); rowne(J("CC.model.a.wyk[0].typ"), 'lin', 'rodzaj z paska'); g.click('#kon [data-pop=wyk]'); ok(g.is_visible('#wT'), 'ustawienia wykresu'); k.press('Escape')
    k.press('Control+e'); cz(100); ok(g.is_visible('#panel') and all(J(WID)), 'panel'); zr('panel'); k.press('Control+e')
    if w:
        for sz, wy, o in ((320, 640, '320'), (640, 380, '200%')): g.set_viewport_size({'width': sz, 'height': wy}); cz(150); s = J("[document.getElementById('siatka').clientHeight,document.getElementById('siatka').clientWidth]"); ok(all(J(WID)) and s[0] > 110 and s[1] > 250, f'{o}: {s} {J(WID)}'); zr(o); J("document.getElementById('siatka').scrollTop=4000"); cz(); ok(J("document.getElementById('siatka').scrollTop") > 3000, 'przewijanie ' + o); ok(J("(e=>e.scrollWidth<=e.clientWidth)(document.getElementById('arkusze'))"), 'zakładka nie jest ucięta ' + o); ok(J("Math.abs(document.getElementById('lupa').getBoundingClientRect().top-document.getElementById('nowyark').getBoundingClientRect().top)<12"), 'dół w jednym rzędzie ' + o)
    elif u == 'b': g.set_viewport_size({'width': 1000, 'height': 700}); cz(150); ok(all(J(WID)), 'okno 1000'); zr('1000'); g.set_viewport_size({'width': 500, 'height': 700}); cz(150); ok(all(J(WID)) and J("document.getElementById('fpasek').parentNode.id") == 'app', 'zwężenie okna')
    if u == 'a':
        for sz in (1100, 794, 620): g.set_viewport_size({'width': sz, 'height': 674}); cz(150); rowne([all(J(WID)), J("document.documentElement.dataset.uk"), J("(e=>e.scrollWidth<=e.clientWidth)(document.getElementById('pas'))"), J("(e=>e.scrollWidth<=e.clientWidth)(document.getElementById('gora'))"), J("(e=>e.scrollWidth<=e.clientWidth)(document.getElementById('arkusze'))")], [True, 'a', True, True, True], f'okno {sz}'); zr(sz)
        for sz, wy in ((1366, 768), (794, 674), (620, 760)):
            g.set_viewport_size({'width': sz, 'height': wy}); cz(150)
            for x in ('plik', 'edycja', 'wstaw', 'wyglad', 'dane', 'formuly', 'widok'):
                g.click(f'#slowa [data-m={x}]'); cz(40); q = J("(m=>{const p=document.getElementById('pop'),a=p.getBoundingClientRect(),b=document.querySelector(`#slowa [data-m=${m}]`).getBoundingClientRect();return [Math.round(a.top-b.bottom),p.scrollHeight-p.clientHeight,a.right<=innerWidth,Math.round(a.width),Math.round(a.height)]})", x); ok(0 <= q[0] <= 8 and q[1] <= 1 and q[2], f'menu {x} pod słowem, bez przewijania, {sz}: {q}'); zr(f'{sz}-{x}'); k.press('Escape')
        g.set_viewport_size({'width': 1200, 'height': 760}); cz(150); ok(J("document.getElementById('pas').offsetHeight") < 60, 'bez pustego rzędu przy 1200')
    rowne(BL, [], 'błędy w konsoli'); b.close()
print('BŁĘDY:' if zle else 'OK:', u, zle or '', n, 'sprawdzeń'); sys.exit(1 if zle else 0)
