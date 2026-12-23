# Finish the generated photographs for the page. Run from web/ after scripts/screens.sh:
#   uv run --no-project --with pillow --with numpy --with scipy python -I scripts/photographs.py
#
# src/assets/scenes/ holds the originals and src/assets/photographs/ the finished ones:
# - the app's real screen goes onto each blank laptop display, so no text is generated
# - every picture's black becomes the page's (--page in Base.astro), so its edges vanish
# - pictures are enlarged and given one fine grain, which the enlargement took away
# - the letter's ink runs from its dry photograph to its wet one
# - the tower gets the frames in between, in which its windows go dark a few at a time
#
# With the name of a file, it writes only the letter's ink running, as lossless film for
# scripts/media.sh letter to encode.
import heapq
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates

PAGE = np.array([6, 8, 13], float)
SCENES, SCREENS, OUT = "src/assets/scenes", "src/assets/screens", "src/assets/photographs"
rng = np.random.default_rng(1)

# The display's inner corners in the original, clockwise from the top left. The recording
# plays in the same place (Hero.astro has it as a share of the picture).
DISPLAYS = {
    "hero": ("hero", [(434, 190), (1235, 190), (1235, 624), (434, 624)]),
    "hero-phone": ("hero-phone", [(83, 831), (857, 831), (857, 1238.5), (83, 1238.5)]),
}
# Each original's own black, which becomes the page's.
BLACK = {
    "hero": 6,
    "hero-phone": 2,
    "letter": 0,
    "book": 0,
    "lid": 0,
    "charcoal": 10,
    "palm": 0,
    "tower-night": 2,
    "tower-dawn": 2,
    "shavings": 9,
}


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


def smooth(t: np.ndarray | float) -> np.ndarray:
    u = np.clip(t, 0, 1)
    return u * u * (3 - 2 * u)


class Letter:
    """A line of handwriting that gives way, and the drop it becomes. Its two photographs are
    one picture and its edit, registered to the pixel, so at every moment each point is the
    dry paper, the wet one or something between them."""

    SECONDS, RATE = 9.5, 25
    SIZE = (2560, 1441)
    # Everything that changes lies in here, in the original's pixels.
    X0, X1, Y0, Y1 = 540, 1340, 230, 740
    # The drop hangs from here.
    X, EDGE = 1133.0, 560.0

    def __init__(self) -> None:
        self.dry, self.wet = (
            np.asarray(grade(scene(f"letter-{state}"), BLACK["letter"]), float)
            for state in ("dry", "run")
        )
        self.scale = self.SIZE[0] / self.dry.shape[1]
        self.arrival = self.spread()

    def spread(self) -> np.ndarray:
        """When the ink reaches each point, if it reaches the paper's edge at 1. It runs along
        its own dark core and only creeps out into the dry paper, so the feathered edge comes
        last (Dijkstra, at half the size)."""
        h, w = self.dry.shape[:2]
        taken = gaussian_filter(np.clip(self.dry - self.wet, 0, None)[..., 0], 2.2)
        core = np.clip(taken / np.percentile(taken[300:560, 600:1240], 99.5), 0, 1)
        speed = (0.10 + 2.2 * core**1.3)[::2, ::2]
        time = np.full(speed.shape, np.inf)
        # The two letters that break.
        queue = [(0.0, 180, 403), (6.0, 180, 340)]
        for t, y, x in queue:
            time[y, x] = t
        steps = [(i, j, np.hypot(i, j)) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
        while queue:
            t, y, x = heapq.heappop(queue)
            if t > time[y, x]:
                continue
            for i, j, far in steps:
                a, b = y + i, x + j
                if 120 <= a < 290 and 270 <= b < 665:
                    then = t + far * 2 / (speed[y, x] + speed[a, b])
                    if then < time[a, b]:
                        time[a, b] = then
                        heapq.heappush(queue, (then, a, b))
        edge = np.median(time[274, 545:595])
        time = np.float32(np.clip(time / edge, 0, 2.2))
        full = np.asarray(Image.fromarray(time).resize((w, h), Image.Resampling.BICUBIC), float)
        full = gaussian_filter(full, 3)
        # What is left of the word between them washes out before the drop forms.
        y, x = np.mgrid[0:h, 0:w]
        word = smooth(1.5 - np.hypot((x - 742) / 62, (y - 350) / 24))
        full = full * (1 - word) + np.minimum(full, 0.45) * word
        return full[self.Y0 : self.Y1, self.X0 : self.X1]

    def at(self, t: float) -> np.ndarray:
        """The part that changes, t seconds in."""
        box = np.s_[self.Y0 : self.Y1, self.X0 : self.X1]
        dry, wet = self.dry[box], self.wet[box]
        front = 1.02 * (1 - (1 - np.clip((t - 0.5) / 3.8, 0, 1)) ** 1.5)
        front += 1.5 * smooth((t - 3.8) / 4.6)
        soak = 0.10 + 0.16 * np.clip(self.arrival, 0, 1)
        ink = smooth((front - self.arrival) / soak)[..., None]
        # The drop swells from the edge, narrow and shallow first, and trembles once it hangs.
        grown = 1 - (1 - np.clip((t - 4.15) / 4.1, 0, 1)) ** 2.2
        late = max(t - 6.9, 0)
        tremble = 0.016 * np.sin(late * 7.5) * np.exp(-late * 2.2)
        tall = 0.10 + 0.90 * grown + tremble
        wide = 0.74 + 0.26 * smooth(grown * 1.15) - tremble / 2
        y, x = np.mgrid[self.Y0 : self.Y1, self.X0 : self.X1].astype(float)
        hangs = smooth((y - (self.EDGE - 14)) / 22)
        ys = np.where(y > self.EDGE, self.EDGE + (y - self.EDGE) / tall, y)
        xs = x * (1 - hangs) + (self.X + (x - self.X) / wide) * hangs
        drop = np.stack(
            [map_coordinates(self.wet[..., c], [ys, xs], order=1, mode="nearest") for c in range(3)],
            axis=-1,
        )
        near = smooth((y - (self.EDGE - 10)) / 10) * smooth((122 - np.abs(x - self.X)) / 18)
        near = (near * smooth((t - 4.0) / 0.5))[..., None]
        return (dry * (1 - ink) + wet * ink) * (1 - near) + drop * near

    def finish(self, picture: np.ndarray) -> Image.Image:
        global rng
        rng = np.random.default_rng(1)  # the same grain in every frame, so only the ink moves
        photo = Image.fromarray(np.uint8(np.clip(np.round(picture), 0, 255)))
        return fade(grain(photo.resize(self.SIZE, Image.Resampling.LANCZOS)), top=0.3, bottom=0.1)

    def film(self, path: str) -> None:
        """Every frame, losslessly, for scripts/media.sh to encode."""
        width, height = self.SIZE[0], self.SIZE[1] // 2 * 2
        ffmpeg = subprocess.Popen(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo"]
            + ["-pix_fmt", "rgb24", "-s", f"{width}x{height}", "-r", str(self.RATE), "-i", "-"]
            + ["-c:v", "libx264rgb", "-preset", "ultrafast", "-qp", "0", path],
            stdin=subprocess.PIPE,
        )
        assert ffmpeg.stdin
        still = self.dry.copy()
        for frame in range(round(self.SECONDS * self.RATE)):
            still[self.Y0 : self.Y1, self.X0 : self.X1] = self.at(frame / self.RATE)
            ffmpeg.stdin.write(np.asarray(self.finish(still))[:height].tobytes())
        ffmpeg.stdin.close()
        if ffmpeg.wait():
            raise SystemExit("ffmpeg failed")


if len(sys.argv) > 1:
    Letter().film(sys.argv[1])
    raise SystemExit

letter = Letter()
save(letter.finish(letter.wet), "letter")

for name, (screen, corners) in DISPLAYS.items():
    foot = 0.07 if name == "hero-phone" else 0.03
    photo = grain(enlarge(grade(scene(name), BLACK[name]), 2))
    save(lay(fade(photo, top=0.16, bottom=foot), screen, [(2 * x, 2 * y) for x, y in corners]), name)

lid = grain(enlarge(grade(scene("lid"), BLACK["lid"]), 1.5))
save(fade(lid, top=0.12, bottom=0.2), "lid")
for name, top, bottom in (("book", 0.12, 0.22), ("charcoal", 0.24, 0.24), ("shavings", 0.16, 0.2)):
    save(fade(grain(enlarge(grade(scene(name), BLACK[name]), 1.6)), top=top, bottom=bottom), name)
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
