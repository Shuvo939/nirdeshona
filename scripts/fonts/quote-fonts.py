"""Cuts the fonts of the quote pictures to the letters they need: public/fonts/quote-<id>-{bengali,latin}.woff2.

Needs fonttools and brotli. Run from the repository root with the original files as <id>=<path>; the GPL ones
are kept in scripts/fonts/src, the others come from the addresses in public/fonts/LICENCES-quote-fonts.txt
(Baloo Da 2 at weight 800, Atma at 600):

  python scripts/fonts/quote-fonts.py december=scripts/fonts/src/16-december.ttf \\
      punarbhaba=scripts/fonts/src/ekushey-punarbhaba.ttf sumit=scripts/fonts/src/ekushey-sumit.ttf
"""
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

BENGALI = [0x20, 0x951, 0x952, 0x964, 0x965, *range(0x980, 0x9FF), 0x200C, 0x200D, 0x25CC]
LATIN = [*range(0x20, 0x7F), *range(0xA0, 0x100), *range(0x2010, 0x2028), 0x2030, 0x2032, 0x2033]

for arg in sys.argv[1:]:
    name, path = arg.split("=", 1)
    has = TTFont(path).getBestCmap()
    for part, letters in (("bengali", BENGALI), ("latin", LATIN)):
        if part == "latin" and ord("A") not in has:
            continue
        font = TTFont(path)
        o = subset.Options()
        o.layout_features = ["*"]
        o.name_IDs = ["*"]
        o.notdef_outline = True
        o.hinting = False
        cut = subset.Subsetter(o)
        cut.populate(unicodes=[x for x in letters if x in has])
        cut.subset(font)
        font.flavor = "woff2"
        font.save(f"public/fonts/quote-{name}-{part}.woff2")
