#!/usr/bin/env python3
"""Give every style and script address on the site a version, such as pages.css?v=1a2b3c4d, made from the file's contents.

Browsers may keep these files for four hours, while pages are always fetched fresh, so a returning visitor could get a new page
with old styles. A changed file gets a new address, so that can't happen.

Run it after changing anything in assets/, before committing:  python3 scripts/stamp.py
To check without changing anything:                            python3 scripts/stamp.py --check
"""
import hashlib, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
link = re.compile(r'((?:src|href)=")(/?assets/[^"?#]+\.(?:css|js))(?:\?v=[^"]*)?(")')
stale = []


def version(match):
    file = root / match[2].lstrip('/')
    if not file.exists():
        sys.exit(f'{match[2]} is linked but does not exist')
    return f'{match[1]}{match[2]}?v={hashlib.sha256(file.read_bytes()).hexdigest()[:8]}{match[3]}'


for page in sorted([*root.glob('*.html'), *root.glob('links/**/*.html')]):
    old = page.read_text(encoding='utf-8')
    new = link.sub(version, old)
    if new != old:
        stale.append(page.name)
        if '--check' not in sys.argv:
            page.write_bytes(new.encode('utf-8'))

print(('Out of date: ' if '--check' in sys.argv else 'Updated: ') + ', '.join(stale) if stale else 'Every address is up to date')
sys.exit(1 if stale and '--check' in sys.argv else 0)
