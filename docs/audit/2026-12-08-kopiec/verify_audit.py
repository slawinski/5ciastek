"""Read-only checks of this audit package, not of bakery feasibility."""

import csv
import re
from decimal import Decimal
from pathlib import Path


root = Path(__file__).resolve().parent
repo = root.parents[2]
reports = sorted(root.glob('[0-9][0-9]-*'))
assert len(reports) == 14, f'Expected 14 report artifacts, found {len(reports)}'
assert {p.name[:2] for p in reports} == {f'{i:02}' for i in range(14)}


def rows(name):
    with (root / name).open(newline='', encoding='utf-8') as stream:
        reader = csv.DictReader(stream)
        data = list(reader)
        assert data
        for row in data:
            assert None not in row, (name, row)
            assert all(value is not None and value.strip() for value in row.values()), row
        return data


findings = rows('08-findings-and-remediation.csv')
assumptions = rows('10-assumptions-and-evidence.csv')
ids = {r['id'] for r in findings}
assert len(ids) == len(findings) == 13
assert len({r['id'] for r in assumptions}) == len(assumptions) == 16
assert all(r['linked_finding'] in ids for r in assumptions)
assert len({r['action'] for r in findings}) == 13
assert sum(r['priority'] == 'P1' for r in findings) == 8
assert sum(r['priority'] == 'P2' for r in findings) == 5

source_register = (root / '11-source-register.md').read_text(encoding='utf-8')
source_ids = set(re.findall(r'\| (SRC-\d{3}) \|', source_register))
assert len(source_ids) == 14
for path in reports:
    text = path.read_text(encoding='utf-8')
    assert set(re.findall(r'FND-\d{3}', text)) <= ids, path
    assert set(re.findall(r'SRC-\d{3}', text)) <= source_ids, path
    for target in re.findall(r'\]\(([^)]+)\)', text):
        if target.startswith(('https://', 'http://', '#')):
            continue
        assert (root / target.split('#')[0]).exists(), (path, target)
    for target in re.findall(r'(?:docs|src)/[\w/.-]+\.(?:md|ts|png|json)', text):
        if target.startswith('docs/business/'):
            continue  # Explicitly proposed paths, not claimed existing artifacts.
        assert (repo / target).exists(), (path, target)

assert 20 * 20 + 12 * 5 - (20 * 10 + 12 * 2) - 100 - 80 == 56
assert 24000 / (20 - 10) == 2400
assert 80 * 20 + 80 * 30 - 80 * 10 - 100 * 10 == 2200
assert 10 * 1 + 20 * 2 == 50
assert 4 * 4 + 20 / 60 * 60 == 36
assert 100 * 22 == 2200
assert 40000 - 30000 - 2000 - 6000 == 2000
assert 38000 - 30000 - 2000 - 6000 == 0
assert 120000 / 2000 == 60 and 120000 / 1000 == 120
assert 100 - 80 - 10 - 10 == 0
for q, price, variable, fixed, expected in (
    (2600, 20, 10, 24000, 2000),
    (2340, 20, 11, 25000, -3940),
    (2860, 20, 10, 24000, 4600),
    (2080, 19, 12, 27000, -12440),
):
    assert q * (price - variable) - fixed == expected
weighted = sum(Decimal(w) * Decimal(s) / 5 for w, s in (
    (15, 2), (10, 2), (20, 2), (25, 2), (15, 1), (5, 2), (10, 4)
))
assert weighted == 41
print('PASS: 14 reports; 13 findings (8 P1, 5 P2); 16 evidence rows; 14 sources.')
print('PASS: CSV structure, IDs, internal links, cited paths, arithmetic and 41/100 score.')
print('NOT CHECKED: source truth, legal currency, market evidence, application behavior.')
