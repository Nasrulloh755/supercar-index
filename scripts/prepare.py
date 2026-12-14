"""Normalisasi snapshot Kaggle v2 menjadi data statis. Python 3.10+."""
import csv
import hashlib
import json
import re
from collections import Counter
from pathlib import Path
from statistics import mean

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'data/source.csv'
SHA = 'c1481b0798ce0d10cbc9f397ab6d3547efa936ba8f029336e0d5fba780de0926'


def number(value):
    if not re.fullmatch(r'\d+|\d{1,3}(,\d{3})+', value):
        raise ValueError(value)
    return int(value.replace(',', ''))


def prepare():
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest() != SHA:
        raise ValueError('Snapshot berbeda. Periksa versi dan aturan validasi.')
    cars, seen, rejected = [], set(), {}
    with SOURCE.open(encoding='utf-8-sig', newline='') as file:
        reader = csv.reader(file)
        assert len(next(reader)) == 8
        for line, row in enumerate(reader, 2):
            make, model, year, engine, hp, torque, sprint, price = (
                ' '.join(v.split()) for v in row)
            if hp.endswith('+'):
                rejected[line] = 'HP batas bawah'
                continue
            if number(hp) == 10000:
                rejected[line] = 'HP ekstrem 10000'
                continue
            engine = f'{float(engine):g} L' if re.fullmatch(r'\d+(\.\d+)?', engine) else engine
            torque = None if torque in ('N/A', '-', '0') else number(torque)
            record = dict(make=make, model=model, year=number(year),
                          engine=None if engine in ('N/A', '-') else engine,
                          hp=number(hp), torque=torque, sprint=float(sprint), price=number(price))
            assert make and model and 1900 <= record['year'] <= 2023
            assert all(record[key] > 0 for key in ('hp', 'price', 'sprint'))
            key = tuple(record.values())
            if key in seen:
                rejected[line] = 'duplikat'
                continue
            seen.add(key)
            cars.append(dict(id=line, **record))
    (ROOT / 'public/cars.json').write_text(
        json.dumps(cars, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
    (ROOT / 'data/excluded.json').write_text(json.dumps(rejected, indent=2) + '\n', encoding='utf8')
    print(Counter(rejected.values()), len(cars), len({r['make'] for r in cars}))
    print(Counter(r['year'] for r in cars))
    print({k: mean(r[k] for r in cars) for k in ['hp', 'price']})
    print([r for r in cars if not r['torque']])
    return cars


if __name__ == '__main__':
    prepare()
