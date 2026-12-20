# Composite the real VM screenshots onto the generated blank displays.
# Run from web/ after scripts/screens.sh
# uv run --no-project --with pillow --with numpy python -I scripts/laptop.py
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

# Inner display corners in source pixels, clockwise from the top left.
SCENES = {
    "morning": ("page-light", [(317, 127), (1216, 126), (1216, 679), (317, 680)]),
    "evening": ("page-dark", [(316, 126), (1216, 126), (1216, 680), (316, 680)]),
    "lattice": ("arabic-light", [(318, 177), (1225, 177), (1226, 694), (321, 696)]),
}


def lay(still: Image.Image, quad, screen: str) -> Image.Image:
    w, h = still.size
    # The screen in the photograph may be wider than the app's 16:10: the capture is
    # widened with its own paper colour at both sides, as a wider window would be, so
    # nothing is stretched or cut.
    ratio = (quad[1][0] - quad[0][0] + quad[2][0] - quad[3][0]) / (
        quad[3][1] - quad[0][1] + quad[2][1] - quad[1][1]
    )
    shot = Image.open(f"src/assets/screens/{screen}.png").convert("RGB")
    fw = max(shot.width, round(shot.height * ratio))
    frame = Image.new("RGB", (fw, shot.height), shot.getpixel((4, 900)))
    frame.paste(shot, ((fw - shot.width) // 2, 0))
    # Narrower than 16:10, the capture keeps its width and loses rows at the bottom,
    # where the status line is, rather than being squeezed. The status line goes back
    # at the bottom of what is kept.
    fh = min(shot.height, round(fw / ratio))
    if fh < shot.height:
        status = shot.crop((0, shot.height - 90, shot.width, shot.height))
        frame = frame.crop((0, 0, fw, fh))
        frame.paste(status, ((fw - shot.width) // 2, fh - 90))
    # A screen in a room reads a touch below the paper's full white.
    frame = frame.point(lambda v: round(v * 0.99))

    src = [(0, 0), (fw, 0), (fw, fh), (0, fh)]
    rows, rhs = [], []
    for (x, y), (u, v) in zip(quad, src):
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); rhs.append(u)
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y]); rhs.append(v)
    coeffs = tuple(np.linalg.solve(np.array(rows, float), np.array(rhs, float)))
    warped = frame.transform(still.size, Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BICUBIC)

    big = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(big).polygon([(x * 4, y * 4) for x, y in quad], fill=255)
    mask = big.resize(still.size, Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
    out = still.copy()
    out.paste(warped, (0, 0), mask)
    return out


for name, (screen, corners) in SCENES.items():
    photo = Image.open(f"src/assets/scenes/{name}.jpg").convert("RGB")
    # Composite at twice the source size to keep the fine type and marks sharp.
    still = photo.resize((photo.width * 2, photo.height * 2), Image.Resampling.LANCZOS)
    out = lay(still, [(2 * x, 2 * y) for x, y in corners], screen)
    out.save(f"src/assets/laptop/{name}.jpg", quality=94, subsampling=0)
