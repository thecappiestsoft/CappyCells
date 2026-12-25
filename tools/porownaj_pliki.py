"""Przepuszcza nasze pliki XLSX i ODS przez LibreOffice i sprawdza, czy nic się nie zmieniło: python tools/porownaj_pliki.py (wymaga LibreOffice)."""
import os, subprocess, sys, tempfile
from pathlib import Path
sys.stdout.reconfigure(encoding='utf-8')
LO = os.environ.get('SOFFICE', r'C:\Program Files\LibreOffice\program\soffice.exe'); T = Path(__file__).parent
with tempfile.TemporaryDirectory() as d:
    d = Path(d); test = lambda: subprocess.run(['node', T / 'test_pliki.js', d], text=True, encoding='utf-8', capture_output=True)
    q = test(); print(q.stdout.strip(), q.stderr.strip()) if q.returncode else None
    P = [subprocess.Popen([LO, f'-env:UserInstallation={(d / ("p" + a + b)).as_uri()}', '--headless', '--convert-to', b, '--outdir', d / f'{a}-{b}', d / f'wzor.{a}'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for a in ('xlsx', 'ods') for b in ('xlsx', 'ods')]
    for q in P: q.wait(120)
    brak = [f'{a}-{b}' for a in ('xlsx', 'ods') for b in ('xlsx', 'ods') if not (d / f'{a}-{b}' / f'wzor.{b}').exists()]
    q = test(); print(q.stdout.strip(), q.stderr.strip()); print('LibreOffice: wszystkie cztery zamiany' if not brak else f'LibreOffice nie zapisał: {brak}'); sys.exit(1 if brak else q.returncode)
