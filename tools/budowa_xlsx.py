"""Sprawdza budowę naszych plików XLSX niezależnym czytnikiem i kolejność elementów według specyfikacji: python tools/budowa_xlsx.py (wymaga openpyxl i lxml).
LibreOffice wybacza błędy, przy których Excel proponuje naprawę pliku."""
import openpyxl, posixpath, subprocess, sys, tempfile, warnings, zipfile
from pathlib import Path
from lxml import etree
sys.stdout.reconfigure(encoding='utf-8'); warnings.simplefilter('error'); T = Path(__file__).parent; zle = 0
def ok(w, o):
    global zle
    if not w: zle += 1; print('  ✗', o)
KOL = {k: v.split() for k, v in {
    'worksheet': 'sheetPr dimension sheetViews sheetFormatPr cols sheetData sheetProtection autoFilter mergeCells conditionalFormatting dataValidations hyperlinks pageMargins pageSetup headerFooter drawing legacyDrawing tableParts',
    'workbook': 'fileVersion workbookPr bookViews sheets definedNames calcPr', 'styleSheet': 'numFmts fonts fills borders cellStyleXfs cellXfs cellStyles dxfs', 'font': 'b i strike u vertAlign sz color name family', 'rPr': 'rFont b i strike color sz u', 'border': 'left right top bottom diagonal', 'c': 'f v is',
    'ser': 'idx order tx spPr invertIfNegative marker dPt dLbls cat xVal val yVal smooth', 'barChart': 'barDir grouping varyColors ser dLbls gapWidth overlap axId', 'lineChart': 'grouping varyColors ser dLbls marker axId', 'pieChart': 'varyColors ser dLbls firstSliceAng', 'scatterChart': 'scatterStyle varyColors ser dLbls axId',
    'catAx': 'axId scaling delete axPos majorGridlines title numFmt majorTickMark minorTickMark tickLblPos spPr crossAx crosses', 'valAx': 'axId scaling delete axPos majorGridlines title numFmt majorTickMark minorTickMark tickLblPos spPr crossAx crosses', 'chart': 'title autoTitleDeleted plotArea legend plotVisOnly dispBlanksAs', 'chartSpace': 'roundedCorners chart spPr txPr'}.items()}
nz = lambda e: etree.QName(e).localname
with tempfile.TemporaryDirectory() as d:
    q = subprocess.run(['node', T / 'test_pliki.js', d], capture_output=True, text=True, encoding='utf-8'); ok(q.returncode == 0, q.stdout); L = sorted(Path(d).glob('*.xlsx')); ok(len(L) == 2, f'pliki: {L}')
    for p in L:
        with zipfile.ZipFile(p) as z:
            N = z.namelist(); ok(len(N) == len(set(N)), 'powtórzone pliki'); X = {n: etree.fromstring(z.read(n)) for n in N}
        ct = X['[Content_Types].xml']; ov = [e.get('PartName')[1:] for e in ct if nz(e) == 'Override']; ext = {e.get('Extension') for e in ct if nz(e) == 'Default'}; ok(all(o in N for o in ov) and all(n in ov or n.split('.')[-1] in ext for n in N), 'spis typów')
        for n, x in X.items():
            if n.endswith('.rels'):
                for e in x: ok(posixpath.normpath(posixpath.join(posixpath.dirname(posixpath.dirname(n)), e.get('Target'))) in N, f'{n}: brak {e.get("Target")}')
            for e in x.iter(etree.Element):
                k = KOL.get(nz(e))
                if not k or nz(e) == 'chart' and not len(e) or n.endswith('.rels') or nz(e) == 'rPr' and 'drawingml' in e.tag: continue
                D = [nz(y) for y in e]; ok(all(y in k for y in D), f'{n}: obcy element w {nz(e)}: {[y for y in D if y not in k]}'); I = [k.index(y) for y in D if y in k]; 
                if nz(e) != 'rPr': ok(I == sorted(I), f'{n}: kolejność w {nz(e)}: {D}')
            if n.startswith('xl/worksheets/sheet'):
                s = X['xl/styles.xml']; ile = len(s.find('{*}cellXfs')); ok(all(int(c.get('s', 0)) < ile for c in x.iter('{*}c')), f'{n}: nieznany styl'); P = [int(c.get('priority')) for c in x.iter('{*}cfRule')]; ok(len(P) == len(set(P)), 'priorytety reguł')
                for v in x.iter('{*}formula1'): ok(len(v.text) <= 257, 'za długa lista')
        try: w = openpyxl.load_workbook(p); a = w.worksheets[0]; print(f'  {p.name}: arkusze {len(w.sheetnames)}, wykresy {len(a._charts)}, reguły {sum(len(r.rules) for r in a.conditional_formatting)}, listy {len(a.data_validations.dataValidation)}, notatki {sum(1 for r in a.iter_rows() for c in r if c.comment)}'); w.close()
        except Exception as e: ok(False, f'{p.name}: {type(e).__name__}: {e}')
print('BŁĘDY:' if zle else 'OK', zle or ''); sys.exit(1 if zle else 0)
