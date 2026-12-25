"""Porównuje wyniki silnika z LibreOffice: python tools/porownaj.py (wymaga openpyxl i LibreOffice)."""
import json, os, subprocess, sys, tempfile, openpyxl
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
LO = os.environ.get('SOFFICE', r'C:\Program Files\LibreOffice\program\soffice.exe'); T = Path(__file__).parent
q = json.loads(subprocess.run(['node', T / 'formuly.js'], capture_output=True, text=True, encoding='utf-8', check=True).stdout)
wb = openpyxl.Workbook(); s = wb.active; NOWE = ('MINIFS', 'MAXIFS', 'IFS', 'CONCAT', 'TEXTJOIN', 'XLOOKUP', 'DAYS')
for r, w in enumerate(q['D'], 1):
    for c, v in enumerate(w, 1): s.cell(r, c, v)
for r, w in enumerate(q['SKALA'], 1):
    for c, v in enumerate(w, 9): s.cell(r, c, v)
import re
for r, f in enumerate(q['F'], 1): s.cell(r, 12, re.sub(r'\b(' + '|'.join(NOWE) + r')\(', r'_xlfn.\1(', f))
with tempfile.TemporaryDirectory() as d:
    d = Path(d); (d / 'o').mkdir(); wb.save(d / 'a.xlsx')
    subprocess.run([LO, f'-env:UserInstallation={(d / "p").as_uri()}', '--headless', '--convert-to', 'xlsx', '--outdir', d / 'o', d / 'a.xlsx'], capture_output=True, timeout=120)
    b = openpyxl.load_workbook(d / 'o' / 'a.xlsx', data_only=True); w = [x[0] for x in b.active.iter_rows(min_row=1, max_row=len(q['F']), min_col=12, max_col=12, values_only=True)]; b.close()
def liczba(v):
    import datetime as t
    if isinstance(v, t.datetime): return (v - t.datetime(1899, 12, 30)).total_seconds() / 86400
    if isinstance(v, t.time): return (v.hour * 3600 + v.minute * 60 + v.second) / 86400
    if isinstance(v, t.timedelta): return v.total_seconds() / 86400
    return v
zle = 0
for f, a, b in zip(q['F'], q['W'], w):
    b = liczba(b); a, b = '' if a is None else a, '' if b is None else b
    ok = a == b and isinstance(a, bool) == isinstance(b, bool) if isinstance(a, (str, bool)) or isinstance(b, (str, bool)) else abs(a - b) <= 1e-9 * max(1, abs(a))
    if not ok: zle += 1; print(f'  ≠ {f}: CappyCells {a!r}, LibreOffice {b!r}')
print(f'Formuły: {len(w)}, zgodne: {len(w) - zle}, różne: {zle}')
