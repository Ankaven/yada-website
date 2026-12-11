"""Static QA for the YADA site.

Checks, for every HTML file:
  * every internal link and asset resolves to a real file
  * every in-page anchor (#id) exists in the target document
  * images have alt text
  * exactly one H1, plus a title and meta description of sensible length
  * canonical and Open Graph tags are present
  * embedded JSON-LD parses

Run from the site root:  python tools/check_site.py
"""
import json
import os
import re
import sys
from html.parser import HTMLParser
from urllib.parse import urldefrag, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

problems = []
warnings = []
external = {}


class Collector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.assets = []
        self.ids = set()
        self.anchors = []
        self.imgs = []
        self.h1 = 0
        self.title = ""
        self.meta = {}
        self.jsonld = []
        self._in_title = False
        self._in_script = None
        self._buf = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
            self.anchors.append(a.get("href"))
        if tag in ("img", "script", "source", "iframe"):
            src = a.get("src")
            if src:
                self.assets.append((tag, src))
            if tag == "img":
                self.imgs.append(a)
        if tag == "link" and a.get("href"):
            self.assets.append(("link", a["href"]))
        if a.get("id"):
            self.ids.add(a["id"])
        if a.get("name") and tag == "a":
            self.ids.add(a["name"])
        if tag == "h1":
            self.h1 += 1
        if tag == "title":
            self._in_title = True
        if tag == "meta":
            key = a.get("name") or a.get("property")
            if key and a.get("content") is not None:
                self.meta.setdefault(key, a["content"])
        if tag == "script" and a.get("type") == "application/ld+json":
            self._in_script = "jsonld"
            self._buf = []

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        if tag == "script" and self._in_script == "jsonld":
            self.jsonld.append("".join(self._buf))
            self._in_script = None

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._in_script == "jsonld":
            self._buf.append(data)


def html_files():
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in ("_originals", "tools", ".git")]
        for name in files:
            if name.endswith(".html"):
                yield os.path.join(base, name)


def resolve(from_file, target):
    path = target.split("#")[0].split("?")[0]
    if not path:
        return from_file
    if path.startswith("/"):
        return os.path.join(ROOT, path.lstrip("/"))
    return os.path.normpath(os.path.join(os.path.dirname(from_file), path))


def main():
    docs = {}
    for path in html_files():
        with open(path, encoding="utf-8") as fh:
            src = fh.read()
        parser = Collector()
        parser.feed(src)
        docs[path] = parser

    rel = lambda p: os.path.relpath(p, ROOT).replace("\\", "/")

    for path, doc in docs.items():
        name = rel(path)

        # --- links ---
        for href in doc.links:
            if href.startswith(("mailto:", "tel:", "javascript:", "data:")):
                continue
            if href.startswith(("http://", "https://", "//")):
                external.setdefault(href, set()).add(name)
                continue
            target, frag = urldefrag(href)
            target_path = resolve(path, target) if target else path
            if target and not os.path.exists(target_path):
                problems.append("%s: broken link -> %s" % (name, href))
                continue
            if frag and target_path in docs and frag not in docs[target_path].ids:
                problems.append("%s: missing anchor #%s in %s" % (name, frag, rel(target_path)))

        # --- assets ---
        for tag, src in doc.assets:
            if src.startswith(("http://", "https://", "//", "data:")):
                external.setdefault(src, set()).add(name)
                continue
            asset = resolve(path, src)
            if not os.path.exists(asset):
                problems.append("%s: missing asset (%s) -> %s" % (name, tag, src))

        # --- images ---
        for img in doc.imgs:
            if not img.get("alt"):
                problems.append("%s: image without alt -> %s" % (name, img.get("src")))

        # --- structure ---
        if doc.h1 != 1:
            problems.append("%s: expected exactly 1 <h1>, found %d" % (name, doc.h1))
        if not doc.title.strip():
            problems.append("%s: missing <title>" % name)
        elif len(doc.title.strip()) > 70:
            warnings.append("%s: title is %d chars" % (name, len(doc.title.strip())))
        desc = doc.meta.get("description", "")
        if not desc:
            problems.append("%s: missing meta description" % name)
        elif len(desc) > 170:
            warnings.append("%s: meta description is %d chars" % (name, len(desc)))
        for key in ("og:title", "og:description", "og:image", "og:url"):
            if key not in doc.meta and "noindex" not in doc.meta.get("robots", ""):
                warnings.append("%s: missing %s" % (name, key))
        if "noindex" not in doc.meta.get("robots", "") and 'rel="canonical"' not in open(path, encoding="utf-8").read():
            problems.append("%s: missing canonical link" % name)

        # --- structured data ---
        for block in doc.jsonld:
            try:
                json.loads(block)
            except Exception as exc:  # noqa: BLE001
                problems.append("%s: invalid JSON-LD (%s)" % (name, exc))

    print("HTML files checked: %d" % len(docs))
    print("External URLs referenced: %d" % len(external))
    for url in sorted(external):
        print("   %s  <- %s" % (url, ", ".join(sorted(external[url]))))

    print("\nWarnings (%d):" % len(warnings))
    for w in warnings:
        print("  ! " + w)

    print("\nProblems (%d):" % len(problems))
    for p in problems:
        print("  X " + p)

    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
