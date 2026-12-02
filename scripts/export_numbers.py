#!/usr/bin/env python3
"""Esporta la prima tabella di un file Numbers in JSON (righe di celle) per l'import.

Uso: python3 scripts/export_numbers.py FOGLIO.numbers [uscita.json]
Il JSON contiene dati personali: resta in import-data/ (ignorato da git).
"""
import json, sys, datetime
from numbers_parser import Document

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else "import-data/numbers.json"
table = Document(src).sheets[0].tables[0]

def cell(v):
    if isinstance(v, (datetime.datetime, datetime.date)):
        return v.isoformat()
    return v

rows = [[cell(c) for c in r] for r in table.rows(values_only=True)]
with open(out, "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False)
print(f"{len(rows)} righe scritte in {out}")
