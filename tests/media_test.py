"""Check every catalog label and the actual local WebP bitstreams."""
from pathlib import Path
import hashlib
import json
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1] / 'public'


class MediaTest(unittest.TestCase):
    def test_catalog(self):
        cars = json.loads((ROOT / 'cars.json').read_text(encoding='utf8'))
        photos = json.loads((ROOT / 'photos.json').read_text(encoding='utf8'))
        names = {car['make'] + ' ' + car['model'] for car in cars}
        self.assertEqual(len(names), 178)
        self.assertEqual(set(photos), names)
        self.assertEqual(len({v['origin'] for v in photos.values()}), len(names))
        paths = set()
        hashes = set()
        for name, item in photos.items():
            with self.subTest(model=name):
                self.assertRegex(item['id'], r'^\d{3}$')
                path = ROOT / 'photos' / (item['id'] + '.webp')
                paths.add(path)
                thumb = (ROOT / 'thumbs' / path.name).read_bytes()
                self.assertEqual(thumb[8:16], b'WEBPVP8 ')
                self.assertLessEqual(int.from_bytes(thumb[26:28],'little') & 16383,420)
                self.assertLessEqual(int.from_bytes(thumb[28:30],'little') & 16383,280)
                self.assertNotIn(b'EXIF', thumb)
                self.assertNotIn(b'XMP ', thumb)
                b = path.read_bytes()
                hashes.add(hashlib.sha256(b).digest())
                self.assertEqual(b[:4], b'RIFF')
                self.assertEqual(b[8:16], b'WEBPVP8 ')
                self.assertEqual(len(b), int.from_bytes(b[4:8],'little')+8)
                self.assertNotIn(b'EXIF', b)
                self.assertNotIn(b'XMP ', b)
                width = int.from_bytes(b[26:28], 'little') & 16383
                height = int.from_bytes(b[28:30], 'little') & 16383
                self.assertEqual((width,height), (item['width'],item['height']))
                self.assertGreaterEqual(width,1280)
                self.assertGreaterEqual(height,720)
                self.assertTrue(item['artist'] and item['title'])
                self.assertEqual(urlsplit(item['origin']).netloc, 'commons.wikimedia.org')
                self.assertEqual(urlsplit(item['terms']).netloc, 'creativecommons.org')
                self.assertRegex(item['license'], r'^CC(?:0| BY(?:-SA)? [234]\.0(?: (?:de|it))?)$')
        self.assertEqual(len(hashes), len(names))
        self.assertEqual({p.name for p in paths},{p.name for p in (ROOT/'thumbs').glob('*.webp')})
        self.assertEqual(paths,set((ROOT/'photos').glob('*.webp')))


if __name__ == '__main__':
    unittest.main()
