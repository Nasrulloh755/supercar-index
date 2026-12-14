"""Independent checks of the deployed sample against the unmodified Kaggle file."""
import csv
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class TestSnapshot(unittest.TestCase):
    def test_coverage(self):
        with (ROOT / 'data/source.csv').open(encoding='utf-8-sig', newline='') as file:
            source = dict(enumerate(list(csv.reader(file))[1:], 2))
        rows = json.loads((ROOT / 'public/cars.json').read_text(encoding='utf-8'))
        excluded = json.loads((ROOT / 'data/excluded.json').read_text())
        ids = {r['id'] for r in rows}
        self.assertEqual((len(source), len(ids), len(rows)), (1007, 711, 711))
        self.assertEqual(set(source), ids | set(map(int, excluded)))
        self.assertFalse(ids & set(map(int, excluded)))
        self.assertEqual(len(set(r['make'] for r in rows)), 38)
        self.assertEqual(len(set(tuple(v for k, v in row.items() if k != 'id') for row in rows)), 711)
        for row in rows:
            make, model, year, _, hp, _, sprint, price = source[row['id']]
            self.assertEqual((row['make'], row['model']), (make.strip(), model.strip()))
            self.assertEqual(row['year'], int(year))
            self.assertEqual(row['hp'], int(hp.replace(',', '')))
            self.assertEqual(row['sprint'], float(sprint))
            self.assertEqual(row['price'], int(price.replace(',', '')))
        self.assertEqual(round(sum(r['hp'] for r in rows) / len(rows), 2), 624.19)
        self.assertEqual(round(sum(r['price'] for r in rows) / len(rows), 2), 388255.20)


if __name__ == '__main__':
    unittest.main()
