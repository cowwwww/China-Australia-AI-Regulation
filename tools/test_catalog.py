import json
import unittest
from watch import ROOT, inspect


class CatalogTests(unittest.TestCase):
    def test_references(self):
        sources = json.loads((ROOT/"docs/data/sources.json").read_text())
        records = json.loads((ROOT/"docs/data/requirements.json").read_text())
        self.assertEqual(len(records),len({r["id"] for r in records}))
        for row in records:
            self.assertIn(row["source"], {s["id"] for s in sources})
            self.assertTrue(row["pinpoint"] and row["scope"] and row["reviewed"])
        for topic in {r["topic"] for r in records}:
            self.assertEqual({r["jurisdiction"] for r in records if r["topic"]==topic},{"CN","AU"})

    def test_monitor(self):
        source = {"anchor":"Regulation","markers":["filing"]}
        body = "<h1>Regulation</h1><p>filing "+ "text "*55 + "</p>"
        first = inspect(body,source,None)
        self.assertEqual(first["status"], "first_observation")
        digest = first["observed"]
        self.assertEqual(inspect(body+"<script>today</script>",source,digest)["status"],"unchanged")
        self.assertEqual(inspect(body+"<p>New exception</p>",source,digest)["status"],"review_required")
        self.assertEqual(inspect(body.replace("filing","other"),source,None)["status"],"review_required")
        self.assertEqual(inspect("<p>Access denied</p>",source,digest)["status"],"unreadable")
