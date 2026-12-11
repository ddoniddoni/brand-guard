"""Assemble .demo-frames/*.png into docs/demo.gif.

Frame files are named NNN-H.png, where H is how many 0.6s ticks to hold the
frame. Usage: python3 scripts/make-demo-gif.py (requires Pillow).
"""
from pathlib import Path

from PIL import Image

FRAMES = Path(".demo-frames")
OUT = Path("docs/demo.gif")
WIDTH = 960
TICK_MS = 600
CAPTURE_MS = 350  # analysis frames are captured roughly this far apart

paths = sorted(FRAMES.glob("*.png"))
if not paths:
    raise SystemExit("No frames. Run `npm run screenshots` first.")

frames, durations = [], []
for path in paths:
    hold = int(path.stem.split("-")[1])
    image = Image.open(path).convert("RGB")
    image = image.resize((WIDTH, round(image.height * WIDTH / image.width)), Image.LANCZOS)
    frames.append(image.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))
    durations.append(CAPTURE_MS if hold == 1 else hold * TICK_MS)

OUT.parent.mkdir(parents=True, exist_ok=True)
frames[0].save(OUT, append_images=frames[1:], duration=durations, loop=0, optimize=True, save_all=True)
print(f"{OUT}: {len(frames)} frames, {OUT.stat().st_size / 1024:.0f} KB")
