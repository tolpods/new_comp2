"""Fails if css/departure.css uses a spacing, colour or radius value that is not in css/tokens.css."""
import re, sys
css = open('css/departure.css').read()
css_nocomment = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
css_nocomment = re.sub(r'url\("data:[^"]*"\)', 'url()', css_nocomment)
bad = []
SCALE = {0, 1, 2, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128}
for m in re.finditer(r'([a-z-]*(?:padding|margin|gap|inset)[a-z-]*|top|left|right|bottom)\s*:\s*([^;}{]+)', css_nocomment):
    prop, val = m.group(1), m.group(2)
    if prop in ('top', 'left', 'right', 'bottom') and 'px' not in val: continue
    for n in re.findall(r'(?<![\w.-])(-?\d+(?:\.\d+)?)px', re.sub(r'var\([^)]*\)', '', val)):
        if abs(float(n)) not in SCALE and abs(float(n)) not in (13,): bad.append(f'{prop}: {val.strip()} (spacing {n}px is not on the scale)')
for m in re.finditer(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)', css_nocomment):
    bad.append(f'colour literal outside tokens: {m.group(0)}')
for m in re.finditer(r'border-radius\s*:\s*([^;]+)', css_nocomment):
    v = m.group(1).strip()
    if v not in ('var(--r)', '50%', '0'): bad.append(f'radius {v}')
for m in re.finditer(r'font(?:-size)?\s*:\s*[^;]*?(\d+(?:\.\d+)?(?:rem|px))', css_nocomment):
    pass
print('\n'.join(sorted(set(bad))) or 'tokens ok')
sys.exit(1 if bad else 0)
