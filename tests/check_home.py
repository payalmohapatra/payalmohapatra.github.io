"""Check homepage navigation, resource links and filters with the standard library."""

import re
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.elements = []
        self.sections = {}
        self.current = None
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        element = dict(attrs)
        if tag == "section":
            self.current = self.sections.setdefault(element["id"], [])
        if self.current is not None:
            self.current.append(element)
        self.elements.append((tag, element))

    def handle_endtag(self, tag):
        if tag == "section":
            self.current = None

    def values(self, key):
        return [attrs[key] for _, attrs in self.elements if key in attrs]


class HomepageTests(unittest.TestCase):
    def setUp(self):
        self.home = Page(ROOT / "index.html")
        self.personal = Page(ROOT / "beyond_academics/index.html")

    def test_destinations(self):
        for page, folder in [(self.home, ROOT), (self.personal, ROOT / "beyond_academics")]:
            ids = page.values("id")
            self.assertEqual(len(ids), len(set(ids)))
            for label in page.values("aria-controls") + page.values("aria-labelledby"):
                for target in label.split():
                    self.assertIn(target, ids)
            for link in page.values("href") + page.values("src"):
                parts = urlsplit(link)
                if parts.scheme:
                    self.assertIn(parts.scheme, ("mailto", "https"))
                    continue
                target = page
                if parts.path:
                    path = (folder / unquote(parts.path)).resolve()
                    self.assertTrue(path.is_file(), link)
                    if parts.fragment:
                        target = Page(path)
                if parts.fragment:
                    self.assertIn(parts.fragment, target.values("id"), link)

    def test_page_navigation(self):
        self.assertEqual(list(self.home.sections), ["about", "news", "publications", "awards"])
        self.assertNotIn("beyond-academics", self.home.sections)
        self.assertIn("beyond-academics", self.personal.sections)
        self.assertIn("beyond_academics/index.html", self.home.values("href"))
        self.assertIn("../index.html#about", self.personal.values("href"))
        for page in (self.home, self.personal):
            fragments = [urlsplit(v).fragment for v in page.values("href")]
            self.assertNotIn("questions", fragments)
            self.assertLess(fragments.index("news"), fragments.index("publications"))

    def test_legacy_links(self):
        for path, section in {
            "about.html": "about",
            "about/index.html": "about",
            "publications/index.html": "publications",
        }.items():
            page = Page(ROOT / path)
            target, = [attrs["href"] for tag, attrs in page.elements if tag == "a"]
            self.assertIn("0; url=" + target, page.values("content"))
            dest = urlsplit(target)
            self.assertEqual((ROOT / path).parent.joinpath(dest.path).resolve(), ROOT / "index.html")
            self.assertEqual(dest.fragment, section)
            self.assertIn(section, self.home.values("id"))

    def test_beyond_academics_links(self):
        original = (ROOT / "_pages/beyond_academics.md").read_text(encoding="utf-8")
        links = re.findall(r"\]\((https://[^)]+)\)", original)
        # The old Google Podcasts links now lead to a shutdown notice.
        expected = [url for url in links if urlsplit(url).netloc != "podcasts.google.com"]
        expected.extend(["https://www.hubermanlab.com/podcast",
                         "https://shows.acast.com/the-robot-brains"])
        restored = [e["href"] for e in self.personal.sections["beyond-academics"] if "href" in e]
        self.assertCountEqual(restored, expected)

    def test_contact_links(self):
        config = (ROOT / "_config.yml").read_text(encoding="utf-8")
        email = re.search(r'^  email\s*:\s*"([^"]+@[^"]+)"', config, re.MULTILINE)
        self.assertIsNotNone(email)
        for page in (self.home, self.personal):
            contacts = {url for url in page.values("href") if url.startswith("mailto:")}
            self.assertEqual(contacts, {"mailto:" + email.group(1)})
        about = self.home.sections["about"]
        profiles = [e for e in about if "href" in e and "aria-label" in e]
        self.assertEqual([urlsplit(e["href"]).netloc for e in profiles],
                         ["scholar.google.com", "www.linkedin.com", "x.com", ""])
        self.assertEqual(profiles[-1]["href"], "mailto:" + email.group(1))
        self.assertTrue(all(e["aria-label"].strip() for e in profiles))

    def test_recognition_is_unfiltered(self):
        entries = self.home.sections["awards"]
        self.assertFalse(any("data-topic" in e or "data-topics" in e for e in entries))
        videos = [e for e in entries if "video" in e.get("class", "").split()]
        self.assertTrue(videos)
        for video in videos:
            self.assertTrue(video["aria-label"].startswith("Watch video"))

    def test_paper_figures(self):
        elements = self.home.sections["publications"]
        figures = [e for e in elements if "folio-figure" in e.get("class", "").split()]
        images = [e for e in elements if e.get("src", "").startswith("assets/images/papers/")]
        self.assertTrue(figures)
        self.assertEqual(len(figures), len(images))
        for link, image in zip(figures, images):
            with self.subTest(src=image["src"]):
                source = urlsplit(link["href"])
                self.assertEqual(source.scheme, "https")
                self.assertTrue(source.fragment)
                self.assertTrue(link["data-figure"].strip())
                for label in (link["data-figure"], link["aria-label"]):
                    self.assertNotRegex(label, r"(?i)\bfig(?:ure)?\.?\s*\d+")
                self.assertTrue(image["alt"].strip())
                self.assertGreater((ROOT / image["src"]).stat().st_size, 0)

    def test_publication_filters(self):
        elements = self.home.sections["publications"]
        filters = [e["data-topic"] for e in elements if "data-topic" in e]
        groups = []
        for element in elements:
            if element.get("class") == "topic-group":
                groups.append((element["aria-labelledby"], []))
            if "data-topic" in element:
                groups[-1][1].append(element["data-topic"])
        self.assertEqual(groups, [
            ("goals-label", ["efficiency", "robustness", "adaptivity"]),
            ("modalities-label", ["multimodal", "time-series", "speech"]),
            ("applications-label", ["health", "wearables", "language-models"]),
        ])
        self.assertTrue(any(e.get("class") == "clear-topics" for e in elements))
        self.assertEqual(len(filters), len(set(filters)))
        items = [e for e in elements if "data-topics" in e]
        self.assertTrue(items)
        categories = set()
        for item in items:
            self.assertNotIn("hidden", item)
            tags = item["data-topics"].split()
            self.assertTrue(tags)
            categories.update(tags)
        self.assertEqual(categories, set(filters))


if __name__ == "__main__":
    unittest.main()
