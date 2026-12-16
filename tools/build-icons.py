"""Rebuild assets/icons.svg from Lucide (github.com/lucide-icons/lucide).

Usage:  npm i -D lucide-static   then   python tools/build-icons.py
Scans every .html and assets/js/*.js for icon names and writes a sprite
containing only those icons, so pages ship a few KB instead of the full set.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "node_modules" / "lucide-static" / "icons"
if len(sys.argv) > 1:
    SRC = pathlib.Path(sys.argv[1])

names = set()
for f in list(ROOT.glob("*.html")) + list((ROOT / "assets/js").glob("*.js")):
    t = f.read_text(encoding="utf-8")
    names |= set(re.findall(r'icons\.svg#([a-z0-9-]+)', t))
    names |= set(re.findall(r'icon\(\s*"([a-z0-9-]+)"', t))
    names |= set(re.findall(r'icon:\s*"([a-z0-9-]+)"', t))
    names |= set(re.findall(r'\? "([a-z0-9-]+)" : "([a-z0-9-]+)"', t) and [x for pair in re.findall(r'\? "([a-z0-9-]+)" : "([a-z0-9-]+)"', t) for x in pair])

out = ['<svg xmlns="http://www.w3.org/2000/svg" style="display:none">',
       '<!-- Lucide icons, ISC licence: https://github.com/lucide-icons/lucide -->']
missing = []
for n in sorted(names):
    fp = SRC / f"{n}.svg"
    if not fp.exists():
        missing.append(n); continue
    body = re.search(r"<svg[^>]*>(.*)</svg>", fp.read_text(), re.S).group(1)
    body = re.sub(r"\s+", " ", body).strip()
    out.append(f'<symbol id="{n}" viewBox="0 0 24 24">{body}</symbol>')
out.append("</svg>")
(ROOT / "assets/icons.svg").write_text("\n".join(out) + "\n", encoding="utf-8")
print(f"{len(names) - len(missing)} icons written", "| missing: " + ", ".join(missing) if missing else "")
