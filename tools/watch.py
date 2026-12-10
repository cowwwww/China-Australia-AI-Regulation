"""Compare official HTML pages with review markers and a versioned first-read baseline."""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]


class Paragraphs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.blocks = []
        self.current = []
        self.active = False

    def handle_starttag(self, tag, attrs):
        if tag in ("p", "li", "h1", "h2", "h3", "h4"):
            self.finish()
            self.active = True

    def handle_endtag(self, tag):
        if tag in ("p", "li", "h1", "h2", "h3", "h4"):
            self.finish()

    def handle_data(self, data):
        if self.active:
            self.current.append(data)

    def finish(self):
        text = re.sub(r"\s+", " ", "".join(self.current)).strip()
        if text:
            self.blocks.append(text)
        self.current = []
        self.active = False


def inspect(html, source, baseline):
    parser = Paragraphs()
    parser.feed(html)
    parser.finish()
    text = "\n".join(parser.blocks)
    if len(text) < 240 or source["anchor"].casefold() not in text.casefold():
        return {"status": "unreadable", "reason": "Expected document identity missing"}
    missing = [m for m in source["markers"] if m.casefold() not in text.casefold()]
    digest = hashlib.sha256(text.encode()).hexdigest()
    if missing or (baseline and baseline != digest):
        return {"status": "review_required", "observed": digest, "baseline": baseline,
                "missing_markers": missing}
    return {"status": "unchanged" if baseline else "first_observation", "observed": digest}


def run(source, folder):
    path = folder / (source["id"] + ".sha256")
    try:
        request = Request(source["url"], headers={"User-Agent": "RegulationAtlas/1.0 (public source monitor)"})
        with urlopen(request, timeout=20) as response:
            raw = response.read(6000001)
            if len(raw) > 6000000:
                raise ValueError("Document exceeds configured size limit")
            html = raw.decode(response.headers.get_content_charset() or "utf-8-sig")
        result = inspect(html, source, path.read_text().strip() if path.exists() else None)
        if result["status"] == "first_observation":
            path.write_text(result["observed"]+"\n")
    except (OSError, ValueError) as exc:
        result = {"status": "unreadable", "reason": str(exc)}
    return dict(source=source["id"], url=source["url"], **result)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--state", type=Path, required=True)
    args = parser.parse_args()
    args.state.mkdir(exist_ok=True, parents=True)
    sources = json.loads((ROOT/"docs/data/sources.json").read_text())
    report = [run(s, args.state) for s in sources]
    print(json.dumps(report,ensure_ascii=False,indent=2))
    sys.exit(any(r["status"] in ("unreadable","review_required") for r in report))
