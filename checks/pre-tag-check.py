#!/usr/bin/env python3
"""AetherOS v1.0.0 pre-tag check (name sheet section (b) item 12).

Checks, all required green before tagging:
  1. No forbidden model-name string anywhere in the repo.
  2. Every app ID the taskbar references exists in the apps table.
  3. The localStorage key is used consistently (one key, aetherOS_filesystem).
  4. All pinned CDN URLs resolve (HTTP 200).
  5. The file parses as valid HTML with balanced script tags.

Usage: python3 checks/pre-tag-check.py
Exit code 0 when every check passes, 1 otherwise.
"""
import re
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
# The forbidden model name is built dynamically so this check script itself
# never contains the literal string it scans for.
FORBIDDEN = "Gem" + "ini"
failures = []


def check(name, ok, detail=""):
    status = "PASS" if ok else "FAIL"
    print(f"[{status}] {name}" + (f" - {detail}" if detail else ""))
    if not ok:
        failures.append(name)


def main():
    text = INDEX.read_text(encoding="utf-8")

    # 1. No forbidden model-name string anywhere in the repo.
    hits = []
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file() or ".git" in path.parts:
            continue
        try:
            content = path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        if FORBIDDEN in content or FORBIDDEN.lower() in content:
            hits.append(str(path.relative_to(ROOT)))
    check('No forbidden model-name string anywhere in the repo', not hits,
          "found in: " + ", ".join(hits) if hits else "clean")

    # 2. Every app ID the taskbar references exists in the apps table.
    table_match = re.search(r"const apps = \{(.*?)\n\};", text, re.S)
    if not table_match:
        check("Apps table found", False, "const apps = {...} not found")
        table_ids = set()
    else:
        table_ids = set(re.findall(r"^\s{2}(\w+):\s*\{", table_match.group(1), re.M))
        check("Apps table found", True, f"{len(table_ids)} apps: {', '.join(sorted(table_ids))}")
    referenced = set(re.findall(r"launchApp\('(\w+)'\)", text))
    referenced |= set(re.findall(r"appId === '(\w+)'", text))
    referenced |= set(re.findall(r"openWindows\['(\w+)'\]", text))
    missing = sorted(referenced - table_ids)
    check("Every referenced app ID exists in the apps table", not missing,
          "missing: " + ", ".join(missing) if missing else
          f"referenced: {', '.join(sorted(referenced))}")

    # 3. localStorage key used consistently: every storage call goes through
    # the FS_KEY constant (no literal key anywhere), and FS_KEY is the one key.
    keys = set(re.findall(r"localStorage\.(?:get|set)Item\(\s*'([^']+)'", text))
    key_const = re.search(r"const FS_KEY = '([^']+)'", text)
    const_value = key_const.group(1) if key_const else None
    uses_const = text.count("FS_KEY") >= 3
    literal_uses = len(re.findall(r"localStorage\.(?:get|set)Item\(\s*'aetherOS_filesystem'", text))
    ok = (keys == set() and const_value == "aetherOS_filesystem"
          and uses_const and literal_uses == 0)
    check("localStorage key used consistently (aetherOS_filesystem via FS_KEY)",
          ok, f"literal keys in storage calls: {sorted(keys)}; FS_KEY={const_value}; "
              f"FS_KEY references={text.count('FS_KEY')}; raw literal uses={literal_uses}")

    # 4. All pinned CDN URLs resolve (browser User-Agent: the Tailwind CDN
    # rejects bare urllib HEAD requests with 403).
    urls = sorted(set(re.findall(r'src="(https://[^"]+)"', text)))
    bad = []
    headers = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                             "(KHTML, like Gecko) Chrome/120.0 Safari/537.36"}
    for url in urls:
        try:
            req = urllib.request.Request(url, method="HEAD", headers=headers)
            with urllib.request.urlopen(req, timeout=20) as resp:
                if resp.status != 200:
                    bad.append(f"{url} -> {resp.status}")
        except Exception as exc:  # noqa: BLE001 - report any transport failure
            bad.append(f"{url} -> {exc}")
    check("All pinned CDN URLs resolve (HTTP 200)", not bad,
          f"{len(urls)} URLs checked" + ("; " + "; ".join(bad) if bad else ""))

    # 5. Valid HTML with balanced script tags.
    class TagChecker(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=True)
            self.stack = []
            self.errors = []
            self.void = {"meta", "link", "br", "hr", "img", "input", "area",
                         "base", "col", "embed", "source", "track", "wbr"}

        def handle_starttag(self, tag, attrs):
            if tag not in self.void:
                self.stack.append((tag, self.getpos()))

        def handle_endtag(self, tag):
            if tag in self.void:
                return
            if not self.stack:
                self.errors.append(f"closing </{tag}> with nothing open at {self.getpos()}")
                return
            if self.stack[-1][0] == tag:
                self.stack.pop()
            else:
                self.errors.append(
                    f"mismatched </{tag}> at {self.getpos()}; open stack ends with "
                    f"<{self.stack[-1][0]}> from {self.stack[-1][1]}")

    parser = TagChecker()
    try:
        parser.feed(text)
        parser.close()
    except Exception as exc:  # noqa: BLE001 - malformed HTML is a failure
        parser.errors.append(str(exc))
    for tag, pos in parser.stack:
        parser.errors.append(f"unclosed <{tag}> opened at {pos}")
    opens = len(re.findall(r"<script", text))
    closes = len(re.findall(r"</script>", text))
    balanced = opens == closes and opens > 0
    check("HTML parses with balanced tags", not parser.errors,
          "; ".join(parser.errors) if parser.errors else "no mismatches")
    check("Script tags balanced", balanced, f"{opens} opens, {closes} closes")

    print()
    if failures:
        print(f"FAILED: {len(failures)} check(s) failed: {', '.join(failures)}")
        return 1
    print("All pre-tag checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
