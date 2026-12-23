# Finish the generated photographs for the page. Run from web/ after scripts/screens.sh:
#   uv run --no-project --with pillow --with numpy python -I scripts/photographs.py
#
# src/assets/scenes/ holds the originals and src/assets/photographs/ the finished ones:
# - the app's real screen goes onto each blank laptop display, so no text is generated
# - every picture's black becomes the page's (--page in Base.astro), so its edges vanish
# - pictures are enlarged and given one fine grain, which the enlargement took away
# - the tower gets the frames in between, in which its windows go dark a few at a time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PAGE = np.array([6, 8, 7], float)
SCENES, SCREENS, OUT = "src/assets/scenes", "src/assets/screens", "src/assets/photographs"
rng = np.random.default_rng(1)

# The display's inner corners in the original, clockwise from the top left.
DISPLAYS = {
    "hero": ("hero", [(379, 295), (1292, 295), (1291, 861), (380.5, 861)]),
    "hero-phone": ("hero-phone", [(108, 813.5), (903, 813.5), (902, 1352), (110, 1352)]),
}
# Each original's own black, which becomes the page's.
BLACK = {"hero": 10, "hero-phone": 4, "lid": 0, "palm": 3, "tower-night": 2, "tower-dawn": 2}


def scene(name: str) -> Image.Image:
    return Image.open(f"{SCENES}/{name}.jpg").convert("RGB")


def grade(photo: Image.Image, black: float) -> Image.Image:
    a = np.clip(np.asarray(photo, float) - black, 0, None) / (255 - black)
    return Image.fromarray(np.uint8(np.round(PAGE + a * (255 - PAGE))))


def enlarge(photo: Image.Image, scale: float) -> Image.Image:
    size = (round(photo.width * scale), round(photo.height * scale))
    return photo.resize(size, Image.Resampling.LANCZOS)


def grain(photo: Image.Image, strength: float = 2.0) -> Image.Image:
    a = np.asarray(photo, float)
    noise = np.uint8(np.clip(rng.normal(128, 40, a.shape[:2]), 0, 255))
    noise = Image.fromarray(noise).filter(ImageFilter.GaussianBlur(0.7))
    noise = np.asarray(noise, float) - 128
    noise = noise / noise.std() * strength
    # Film shows grain in the middle tones. The blacks stay clean, so they compress well
    # and still meet the page.
    light = a.mean(2) / 255
    weight = np.clip(light * 9, 0, 1) * (1 - 0.6 * light)
    return Image.fromarray(np.uint8(np.clip(np.round(a + (noise * weight)[..., None]), 0, 255)))


def fade(photo: Image.Image, **edges: float) -> Image.Image:
    """Let the picture fall into the page's black at its edges, as the light in the room
    does. Each edge takes its share of the height or width."""
    a = np.asarray(photo, float)
    h, w = a.shape[:2]
    light = np.ones((h, w))
    ease = lambda distance: (lambda t: t * t * (3 - 2 * t))(np.clip(distance, 0, 1))
    y, x = np.arange(h)[:, None] / h, np.arange(w)[None, :] / w
    for edge, share in edges.items():
        distance = {"top": y, "bottom": 1 - y, "left": x, "right": 1 - x}[edge]
        light = light * ease(distance / share)
    return Image.fromarray(np.uint8(np.round(PAGE + (a - PAGE) * light[..., None])))


def lay(photo: Image.Image, screen: str, quad: list[tuple[float, float]]) -> Image.Image:
    shot = Image.open(f"{SCREENS}/{screen}.png").convert("RGB")
    ratio = (quad[1][0] - quad[0][0]) / (quad[3][1] - quad[0][1])
    # A display wider or taller than the capture gets more of the app's own canvas, as a
    # larger window would. Nothing is stretched or cut.
    fw = max(shot.width, round(shot.height * ratio))
    fh = max(shot.height, round(fw / ratio))
    frame = Image.new("RGB", (fw, fh), shot.getpixel((4, shot.height // 2)))
    frame.paste(shot, ((fw - shot.width) // 2, (fh - shot.height) // 2))

    rows, rhs = [], []
    for (x, y), (u, v) in zip(quad, [(0, 0), (fw, 0), (fw, fh), (0, fh)]):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        rhs += [u, v]
    coeffs = np.linalg.solve(np.array(rows, float), np.array(rhs, float))
    warped = frame.transform(
        photo.size, Image.Transform.PERSPECTIVE, tuple(coeffs), Image.Resampling.BICUBIC
    )
    mask = Image.new("L", (photo.width * 2, photo.height * 2), 0)
    ImageDraw.Draw(mask).polygon([(x * 2, y * 2) for x, y in quad], fill=255)
    mask = mask.resize(photo.size, Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    out = photo.copy()
    out.paste(warped, (0, 0), mask)
    return out


def save(photo: Image.Image, name: str) -> None:
    photo.save(f"{OUT}/{name}.jpg", quality=95, subsampling=0)
    print(name, photo.size)


for name, (screen, corners) in DISPLAYS.items():
    foot = 0.07 if name == "hero-phone" else 0.03
    photo = grain(enlarge(grade(scene(name), BLACK[name]), 2))
    save(lay(fade(photo, top=0.16, bottom=foot), screen, [(2 * x, 2 * y) for x, y in corners]), name)

lid = grain(enlarge(grade(scene("lid"), BLACK["lid"]), 1.5))
save(fade(lid, top=0.12, bottom=0.2), "lid")
palm = grain(enlarge(grade(scene("palm"), BLACK["palm"]), 1.5))
save(fade(palm, top=0.1, bottom=0.14, left=0.2), "palm")

# The tower. Night and dawn are one photograph and its edit, registered to the pixel. The
# window that stays lit is taken from the night, so it never changes.
night = np.asarray(grade(scene("tower-night"), BLACK["tower-night"]), float)
dawn_photo = scene("tower-dawn").resize((night.shape[1], night.shape[0]), Image.Resampling.LANCZOS)
dawn = np.asarray(grade(dawn_photo, BLACK["tower-dawn"]), float)
h, w = night.shape[:2]


def soft(mask: np.ndarray, blur: float) -> np.ndarray:
    image = Image.fromarray(np.uint8(mask * 255)).filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(image, float)[..., None] / 255


lit = np.zeros((h, w))
lit[round(0.352 * h) : round(0.452 * h), round(0.601 * w) : round(0.698 * w)] = 1
lit = soft(lit, 3)
dawn = dawn * (1 - lit) + night * lit

# One cell for each flat, cut along the pillars and floors.
columns = [0, 0.105, 0.206, 0.304, 0.411, 0.511, 0.599, 0.703, 0.802, 0.899, 1]
floors = [0, 0.183, 0.341, 0.5, 0.659, 0.82, 1]
turn = np.random.default_rng(7).permutation(60).reshape(6, 10)
frames = {"tower-1": night}
for step, gone in ((2, 20), (3, 42)):
    dark = np.zeros((h, w))
    for f in range(6):
        for c in range(10):
            if turn[f, c] < gone:
                dark[
                    round(floors[f] * h) : round(floors[f + 1] * h),
                    round(columns[c] * w) : round(columns[c + 1] * w),
                ] = 1
    dark = soft(dark, 5)
    frames[f"tower-{step}"] = night * (1 - dark) + dawn * dark
frames["tower-4"] = dawn
for name, frame in frames.items():
    rng = np.random.default_rng(1)  # the same grain in all four, so only the light moves
    photo = enlarge(Image.fromarray(np.uint8(np.round(frame))), 1.5)
    save(fade(grain(photo, 1.6), top=0.14, bottom=0.2), name)
