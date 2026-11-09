"""Outlines the Instrument Serif glyphs used by the icon into glyphs.json.
Needs: pip install fonttools uharfbuzz. Run from anywhere: python3 scripts/icons/glyphs.py"""
import json, pathlib, tempfile, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen

here = pathlib.Path(__file__).parent
p = here.parent / "og/fonts/InstrumentSerif-Regular.woff2"
f = TTFont(p); gs = f.getGlyphSet(); upm = f["head"].unitsPerEm
f.flavor = None  # harfbuzz can't read woff2 directly
ttf = pathlib.Path(tempfile.mkdtemp()) / "is.ttf"; f.save(ttf)
font = hb.Font(hb.Face(hb.Blob.from_file_path(str(ttf))))

def shape(t):
    b = hb.Buffer(); b.add_str(t); b.guess_segment_properties(); hb.shape(font, b, {"kern": True, "liga": False})
    names = f.getGlyphOrder(); out = []; x = 0
    for i, pos in zip(b.glyph_infos, b.glyph_positions):
        out.append({"g": names[i.codepoint], "x": x + pos.x_offset, "y": pos.y_offset}); x += pos.x_advance
    return out, x

res = {"upm": upm, "strings": {}, "glyphs": {}}
for key, t in {"W": "W"}.items():
    s, w = shape(t); res["strings"][key] = {"run": s, "w": w}
    for g in s:
        if g["g"] not in res["glyphs"]:
            pen = SVGPathPen(gs); gs[g["g"]].draw(pen); res["glyphs"][g["g"]] = pen.getCommands()
(here / "glyphs.json").write_text(json.dumps(res))
print(upm, {k: v["w"] for k, v in res["strings"].items()}, list(res["glyphs"]))
