"""Packs the 16 and 32 px light favicon PNGs into public/favicon.ico (PNG-in-ICO, no dependencies)."""
import struct, pathlib
here = pathlib.Path(__file__).parent
png = lambda s: (here / "out/png" / f"f1b-w-bar-mid-favicon-light-{s}.png").read_bytes()
imgs = [(16, png(16)), (32, png(32))]
head = struct.pack("<HHH", 0, 1, len(imgs))
off = 6 + 16 * len(imgs)
entries, data = b"", b""
for s, d in imgs:
    entries += struct.pack("<BBBBHHII", s, s, 0, 0, 1, 32, len(d), off + len(data))
    data += d
(here.parent.parent / "public/favicon.ico").write_bytes(head + entries + data)
