# Finish the generated photographs for the page. Run from web/:
#   uv run --no-project --with pillow --with numpy --with scipy python -I scripts/photographs.py
#
# src/assets/scenes/ holds the originals and src/assets/photographs/ the finished ones:
# - every picture's black becomes the page's (--page in Base.astro), so its edges vanish, and
#   in the pictures by day the paper becomes the page's white
# - pictures are enlarged and given one fine grain, which the enlargement took away
# - ink is the same blue in every picture
# - the pen's ink spreads from its early photograph to its late one, and the letter's runs
#   from its dry one to its wet one
# - the tower gets the frames in between, in which its windows go dark a few at a time
# - the typewriter's hammer falls, once by the window's light and once by her lamp's
# - the pen by day loses the curls that an image model draws on steel, and its blue hour gets
#   the fibres of the sheet by day, so that one can dissolve into the other
# - what she writes and types leaves its paper, for the page, for the sheet where the pen stood
#   and for the letter in the shoe
#
# With names, it writes only those pictures. With `pen` or `letter` and the name of an .mkv
# file, it writes that ink moving, as lossless film for scripts/media.sh ink to encode.
import heapq
import subprocess
import sys
from collections.abc import Callable
from functools import cache

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.interpolate import PchipInterpolator, griddata
from scipy.ndimage import (
    binary_dilation,
    binary_fill_holes,
    binary_opening,
    distance_transform_edt,
    gaussian_filter,
    grey_closing,
    label,
    map_coordinates,
    minimum_filter,
)

PAGE = np.array([6, 8, 13], float)
# The app's own white, which the page turns into where it gets light (--page in Base.astro).
PAPER = np.array([247, 246, 242], float)
SCENES, OUT = "src/assets/scenes", "src/assets/photographs"

# Each original's own black, which becomes the page's.
BLACK = {
    "pen": 0,
    "ribbon": 0,
    "ribbon-dry": 0,
    "lake": 0,
    "ribbon-lamp": 0,
    "tracks": 0,
    "tracks-dawn": 0,
    "sky": 0,
    "letter": 0,
    "book": 0,
    "lid": 0,
    "door": 0,
    "charcoal": 10,
    "morning": 0,
    "tower-night": 2,
    "tower-dawn": 2,
    "shavings": 9,
    "shoe": 9,
    "shoe-phone": 7,
}


def smooth(t: np.ndarray | float) -> np.ndarray:
    u = np.clip(t, 0, 1)
    return u * u * (3 - 2 * u)


def scene(name: str) -> Image.Image:
    return Image.open(f"{SCENES}/{name}.jpg").convert("RGB")


def blue(a: np.ndarray) -> np.ndarray:
    """One ink in every picture. Some were photographed more violet than the others, and ink on
    skin looks violet too, so whatever is bluer than 224 degrees comes back to 221."""
    red, green, full = a[..., 0], a[..., 1], np.maximum(a[..., 2], 1)
    least = np.minimum(red, green)
    colour = full - least
    # Degrees past pure blue, towards violet or towards cyan.
    past = 60 * (red - green) / np.maximum(colour, 1)
    here = (full >= np.maximum(red, green)) * smooth((past + 16) / 6)
    here = here * smooth((colour / full - 0.22) / 0.25)
    a = a.copy()
    a[..., 0] = red + (least - red) * here
    a[..., 1] = green + (least + 0.32 * colour - green) * here
    return a


def grade(photo: Image.Image | np.ndarray, black: float) -> np.ndarray:
    a = np.clip(np.asarray(photo, float) - black, 0, None) / (255 - black)
    return PAGE + blue(a * 255) / 255 * (255 - PAGE)


def grain(shape: tuple[int, int], strength: float) -> np.ndarray:
    """The same for every picture of one size, so that in a film only the ink moves."""
    noise = np.uint8(np.clip(np.random.default_rng(1).normal(128, 40, shape), 0, 255))
    noise = np.asarray(Image.fromarray(noise).filter(ImageFilter.GaussianBlur(0.7)), float) - 128
    return noise / noise.std() * strength


def light(shape: tuple[int, int], **edges: float) -> np.ndarray:
    """Let the picture fall into the page's black at its edges, as the light in the room
    does. Each edge takes its share of the height or width."""
    h, w = shape
    y, x = np.arange(h)[:, None] / h, np.arange(w)[None, :] / w
    level = np.ones(shape)
    for edge, share in edges.items():
        distance = {"top": y, "bottom": 1 - y, "left": x, "right": 1 - x}[edge]
        level = level * smooth(distance / share)
    return level


def develop(
    a: np.ndarray, noise: np.ndarray, level: np.ndarray, ground: np.ndarray = PAGE
) -> np.ndarray:
    # Film shows grain in the middle tones. The blacks stay clean, so they compress well
    # and still meet the page.
    tone = a.mean(2) / 255
    a = a + (noise * np.clip(tone * 9, 0, 1) * (1 - 0.6 * tone))[..., None]
    return np.uint8(np.clip(np.round(ground + (a - ground) * level[..., None]), 0, 255))


def enlarge(a: np.ndarray, size: tuple[int, int], box: tuple[float, ...] | None = None) -> np.ndarray:
    photo = Image.fromarray(np.uint8(np.clip(np.round(a), 0, 255)))
    return np.asarray(photo.resize(size, Image.Resampling.LANCZOS, box), float)


def finish(
    a: np.ndarray, scale: float, strength: float = 2.0, ground: np.ndarray = PAGE, **edges: float
) -> Image.Image:
    large = enlarge(a, (round(a.shape[1] * scale), round(a.shape[0] * scale)))
    shape = large.shape[:2]
    return Image.fromarray(develop(large, grain(shape, strength), light(shape, **edges), ground))


def save(photo: Image.Image, name: str) -> None:
    if photo.mode == "RGBA":
        photo.save(f"{OUT}/{name}.png", optimize=True)
    else:
        photo.save(f"{OUT}/{name}.jpg", quality=95, subsampling=0)
    print(name, photo.size)


class Ink:
    """A photograph in which only the ink moves. Its two states are one picture and its edit,
    registered to the pixel, so at every moment each point is one of them or in between."""

    SIZE, RATE = (2560, 1441), 25
    SECONDS: float
    # Everything that changes lies in here, in the original's pixels: left, top, right, bottom.
    BOX: tuple[int, int, int, int]
    EDGES: dict[str, float]
    first: np.ndarray
    last: np.ndarray

    def at(self, t: float) -> np.ndarray:
        """The part that changes, t seconds in."""
        raise NotImplementedError

    def still(self, state: np.ndarray) -> Image.Image:
        shape = self.SIZE[::-1]
        return Image.fromarray(
            develop(enlarge(state, self.SIZE), grain(shape, 2.0), light(shape, **self.EDGES))
        )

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
        x0, y0, x1, y1 = self.BOX
        state = self.first.copy()
        frame = np.array(self.still(state))
        # Only what lies in the box is developed again, on the whole picture's own grid.
        sx, sy = self.SIZE[0] / state.shape[1], self.SIZE[1] / state.shape[0]
        left, top = int(x0 * sx) - 4, int(y0 * sy) - 4
        right, bottom = min(int(x1 * sx) + 4, self.SIZE[0]), min(int(y1 * sy) + 4, self.SIZE[1])
        part = np.s_[top:bottom, left:right]
        shape = self.SIZE[::-1]
        noise, level = grain(shape, 2.0)[part], light(shape, **self.EDGES)[part]
        source = (left / sx, top / sy, right / sx, bottom / sy)
        for number in range(round(self.SECONDS * self.RATE)):
            state[y0:y1, x0:x1] = self.at(number / self.RATE)
            large = enlarge(state, (right - left, bottom - top), source)
            frame[part] = develop(large, noise, level)
            ffmpeg.stdin.write(frame[:height].tobytes())
        ffmpeg.stdin.close()
        if ffmpeg.wait():
            raise SystemExit("ffmpeg failed")


class Pen(Ink):
    """A pen has rested on the page so long that its ink runs out into the paper."""

    SECONDS, EDGES = 10.0, {"top": 0.14, "bottom": 0.2}
    BOX = (440, 540, 1672, 790)
    # The point of the nib, and how much the low camera flattens the paper there.
    X, Y, FLAT = 1207.0, 644.0, 5.4
    # The far edge of the sheet.
    HORIZON = 433.0
    # What a film of this ink lets through, of red, green and blue.
    THROUGH = np.array([0.17, 0.28, 0.84])

    def __init__(self) -> None:
        early, late = (grade(scene(f"pen-{state}"), BLACK["pen"]) for state in ("early", "late"))
        h, w = late.shape[:2]
        # The lake is where the two differ. The nib hides a little of its far shore.
        changed = gaussian_filter(np.abs(early - late).mean(2), 1.0) > 7
        changed[:560] = changed[770:] = False
        parts, _ = label(binary_opening(changed))
        lake = binary_fill_holes(parts == np.argmax(np.bincount(parts.ravel())[1:]) + 1)
        shore = [(1100, 574), (1180, 574), (1290, 583), (1410, 590), (1410, 665), (1100, 665)]
        lake = lake | (drawn(shore, (w, h)) > 0)

        # The earlier photograph takes the later one's light, measured outside the lake.
        dry = np.float64(gaussian_filter(np.float64(lake), 4) < 0.01)
        near = gaussian_filter(dry, 60)
        for c in range(3):
            gain = gaussian_filter(late[..., c] * dry, 60) / np.maximum(
                gaussian_filter(early[..., c] * dry, 60), 1e-3
            )
            early[..., c] *= np.clip(np.where(near > 1e-3, gain, 1), 0.85, 1.1)

        y, x = np.mgrid[0:h, 0:w].astype(float)
        inside = distance_transform_edt(lake, sampling=(self.FLAT, 1))
        out = np.hypot(x - self.X, (y - self.Y) * self.FLAT)
        # When the ink reaches each point: 0 at the nib, 1 on the last shore. It follows the
        # fibres of the paper, so its edge is never smooth on the way.
        arrival = np.where(lake, out / (out + inside + 1e-6), 1.0)
        rng = np.random.default_rng(3)
        fibres = np.zeros((h, w))
        for share, tall, wide in ((0.5, 0.7, 3.4), (0.35, 1.4, 11), (0.35, 4, 26)):
            noise = gaussian_filter(rng.standard_normal((h, w)), (tall, wide))
            fibres += share * noise / noise.std()
        arrival += 0.03 * fibres * np.clip(3 * arrival, 0, 1) * np.clip((1 - arrival) * 7, 0, 1)

        # How deep the ink ends up, from the paper it has covered.
        deep = smooth((inside - 50) / 60)
        kept = np.clip(late[..., 0] / np.maximum(early[..., 0], 1), 0.02, 1)
        ink = np.maximum(np.clip(np.log(kept) / np.log(self.THROUGH[0]), 0, 1), deep)
        shallow = (0.55 * smooth(ink / 0.35) * (1 - deep) * lake)[..., None]
        stained = early * np.exp(np.log(self.THROUGH) * ink[..., None])
        # The shore of the finished lake is a little bluer than the photograph has it.
        self.last = late * (1 - shallow) + stained * shallow
        x0, y0, x1, y1 = self.BOX
        self.part = np.s_[y0:y1, x0:x1]
        self.arrival, self.ink, self.deep = arrival[self.part], ink[self.part], deep[self.part]
        whole = gaussian_filter(np.float64(binary_dilation(lake, iterations=5)), 2.5)
        self.whole = np.clip(whole, 0, 1)[self.part][..., None]
        # The nib stands in front of the ink.
        left = [(1194, 632), (1201, 590), (1206, 550), (1209, 510), (1220, 420)]
        right = [(1383, 420), (1318, 510), (1289, 550), (1273, 570), (1256, 590), (1242, 610)]
        nib = drawn([*left, *right, (1229, 632)], (w, h))
        self.whole *= 1 - gaussian_filter(nib, 0.8)[self.part][..., None]
        self.y, self.x = y[self.part], x[self.part]

        # Blotted and dry, the lake leaves a wash in the paper, and it is darkest along its
        # shores: the feathered one, and the one its deep middle had.
        nib = (np.abs(x - 1243) < 57) & (y < 574 + (x - 1180) * 0.082)
        lake = binary_opening(lake & ~nib)
        inside = distance_transform_edt(lake, sampling=(self.FLAT, 1))
        cloud = gaussian_filter(rng.standard_normal((h, w)), (5, 27))
        cloud /= cloud.std()
        shores = 0.41 * np.exp(-inside / 15) + 0.17 * np.exp(-inside / 52)
        shores += 0.09 * np.exp(-(((inside - 78 - 9 * cloud) / 7) ** 2))
        stain = (0.17 + 0.034 * cloud + shores) * np.where(inside > 60, 1, ink) * lake
        # The paper is in focus only where the point stood.
        near = smooth(1 - np.abs(y - self.Y) / 95)
        self.stain = gaussian_filter(stain, (0.45, 0.8)) * near
        self.stain += gaussian_filter(stain, (1.5, 2.6)) * (1 - near)
        # The film begins on its own first picture.
        self.first = self.last.copy()
        self.paper = early[self.part]
        self.first[self.part] = self.at(0)

    def at(self, t: float) -> np.ndarray:
        begun = np.clip((t - 0.6) / 8.6, 0, 1)
        # It seeps before it runs, and slows as it spreads.
        begun = begun * smooth(begun / 0.12 * 0.5 + 0.5)
        front = 0.115 + 1.165 * (1 - (1 - begun) ** 1.9)
        width = 0.10 + 0.13 * np.clip(front, 0, 1)
        wet = np.clip((front - self.arrival) / width, 0, 1)
        last = self.last[self.part]
        # The paper darkens with water just ahead of the ink.
        damp = np.exp(-np.clip(self.arrival - front, 0, None) / 0.03)
        damp = damp * (self.arrival > front) * (self.arrival < 0.999)
        paper = self.paper * (1 - 0.07 * damp * smooth(begun * 10))[..., None]
        ink = smooth(wet / 0.40) * self.ink
        stained = paper * np.exp(np.log(self.THROUGH) * ink[..., None])
        # Deep enough, it is a surface, and the window lies on it and trembles.
        sway = 1.5 * (1 - begun) ** 1.6 * self.deep
        rows = self.y - self.BOX[1]
        columns = self.x - self.BOX[0] + sway * np.sin(rows / 3.1 + t * 3.4)
        surface = moved(last, rows, columns)
        settled = smooth((wet - 0.22) / 0.70)[..., None]
        moving = stained * (1 - settled) + surface * settled
        return last * (1 - self.whole) + moving * self.whole


class Letter(Ink):
    """A line of handwriting that gives way, and the drop it becomes."""

    SECONDS, EDGES = 9.5, {"top": 0.3, "bottom": 0.1}
    BOX = (540, 230, 1340, 740)
    # The drop hangs from here.
    X, EDGE = 1133.0, 560.0

    def __init__(self) -> None:
        self.first, self.last = (
            grade(scene(f"letter-{state}"), BLACK["letter"]) for state in ("dry", "run")
        )
        self.arrival = self.spread()

    def spread(self) -> np.ndarray:
        """When the ink reaches each point, if it reaches the paper's edge at 1. It runs along
        its own dark core and only creeps out into the dry paper, so the feathered edge comes
        last (Dijkstra, at half the size)."""
        h, w = self.first.shape[:2]
        taken = gaussian_filter(np.clip(self.first - self.last, 0, None)[..., 0], 2.2)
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
        x0, y0, x1, y1 = self.BOX
        return full[y0:y1, x0:x1]

    def at(self, t: float) -> np.ndarray:
        x0, y0, x1, y1 = self.BOX
        dry, wet = self.first[y0:y1, x0:x1], self.last[y0:y1, x0:x1]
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
        y, x = np.mgrid[y0:y1, x0:x1].astype(float)
        hangs = smooth((y - (self.EDGE - 14)) / 22)
        ys = np.where(y > self.EDGE, self.EDGE + (y - self.EDGE) / tall, y)
        xs = x * (1 - hangs) + (self.X + (x - self.X) / wide) * hangs
        drop = moved(self.last, ys, xs)
        near = smooth((y - (self.EDGE - 10)) / 10) * smooth((122 - np.abs(x - self.X)) / 18)
        near = (near * smooth((t - 4.0) / 0.5))[..., None]
        return (dry * (1 - ink) + wet * ink) * (1 - near) + drop * near


def drawn(corners: list[tuple[int, int]], size: tuple[int, int]) -> np.ndarray:
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).polygon(corners, fill=1)
    return np.asarray(mask, float)


def moved(a: np.ndarray, rows: np.ndarray, columns: np.ndarray) -> np.ndarray:
    """The picture with each point taken from another place in it."""
    return np.stack(
        [map_coordinates(a[..., c], [rows, columns], order=1, mode="nearest") for c in range(3)],
        axis=-1,
    )


def soft(mask: np.ndarray, blur: float) -> np.ndarray:
    image = Image.fromarray(np.uint8(mask * 255)).filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(image, float)[..., None] / 255


@cache
def pen() -> Pen:
    return Pen()


@cache
def letter() -> Letter:
    return Letter()


def ribbon(strikes: bool = False) -> Image.Image:
    """The pen's photograph with a typewriter where the pen stood. Only what differs between
    the two originals is exchanged, so one can dissolve into the other while the lake lies
    still, until the hammer strikes."""
    exchanged = grade(mirrored(strikes), BLACK["ribbon"]) - grade(scene("pen-late"), BLACK["pen"])
    state = pen().last + exchanged
    if strikes:
        h, w = state.shape[:2]
        y, x = np.mgrid[0:h, 0:w].astype(float)
        # The lake trembles, most of all near the hammer.
        far = np.hypot(x - Pen.X, (y - Pen.Y - 26) * Pen.FLAT)
        wet = np.zeros((h, w))
        wet[pen().part] = pen().deep
        sway = 15 * np.exp(-far / 330) * wet * smooth((y - 600) / 20)
        state = struck(moved(state, y + 0.12 * sway * np.sin(far / 14), x + sway * np.sin(y / 3.4)))
    return pen().still(state)


# Where the ribbon runs, its far edge and its near one, and the outline of the hammer: down its
# left side, along its foot and up its right side.
FAR = [(0, 477), (160, 484), (400, 492), (640, 504), (800, 516), (960, 532), (1040, 543)]
FAR += [(1120, 554), (1157, 562), (1186, 575), (1222, 581), (1250, 577), (1290, 556)]
FAR += [(1360, 533), (1440, 511), (1520, 490), (1600, 468), (1672, 450)]
NEAR = [(0, 535), (160, 543), (400, 556), (640, 567), (800, 574), (880, 579), (960, 586)]
NEAR += [(1040, 593), (1120, 603), (1200, 610), (1228, 607), (1280, 598), (1360, 586)]
NEAR += [(1440, 574), (1520, 560), (1600, 546), (1672, 533)]
LEFT = [(1552, 0), (1446, 150), (1370, 257), (1320, 342), (1272, 420), (1257, 447), (1235, 463)]
LEFT += [(1160, 470), (1155, 476), (1143, 524), (1146, 530), (1158, 562)]
FOOT = [(1179, 566), (1186, 575), (1222, 584), (1250, 580), (1267, 567)]
RIGHT = [(1290, 556), (1293, 535), (1302, 510), (1324, 467), (1344, 432), (1401, 330), (1481, 215), (1640, 0)]
# How far the hammer falls. The cloth gives way under it, and less the further away.
FALL = 60.0
DENT = np.exp(-np.clip(np.abs(np.arange(1672) - 1215.0) - 45, 0, None) / 170)
DENT = np.minimum(FALL * gaussian_filter(DENT, 16), FALL - 1)


def struck(a: np.ndarray) -> np.ndarray:
    """The moment she presses the key. Hammer and ribbon are the photograph's own, further down.
    What comes into view behind them is the paper beside the hammer and above the ribbon."""
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    far, near = (PchipInterpolator(*zip(*line, strict=True))(np.arange(w)) for line in (FAR, NEAR))

    def side(line: list[tuple[int, int]]) -> np.ndarray:
        ends, rows = zip(*sorted(line, key=lambda point: point[1]), strict=True)
        return np.interp(np.arange(h), rows, ends)[:, None]

    left, right = minimum_filter(side(LEFT), (11, 1)) - 7, side(RIGHT)
    hidden = (x > left) * smooth((right + 3 - x) / 6)
    behind = a * (1 - hidden[..., None]) + moved(a, y, 2 * left - x) * hidden[..., None]
    horizon = Pen.HORIZON + 9
    seen = np.where(np.abs(np.arange(w) - 1185) < 145, np.minimum(far, 538), far) - 4
    down = far + DENT + 4
    rows = np.where(y < horizon, y, horizon + (y - horizon) * (seen - horizon) / (down - horizon))
    a, before = np.where((y < down)[..., None], moved(behind, rows, x), a), a

    cloth = np.clip(y - DENT - far + 0.5, 0, 1) * np.clip(near - y + DENT + 1.5, 0, 1)
    cloth = gaussian_filter(cloth, 0.6)[..., None]
    a = a * (1 - cloth) + moved(before, y - DENT, x) * cloth
    # The hammer turns around a point far to the right.
    arm, turn = 1500.0, FALL / 1500
    over, along = y - 576, x - 1215 - arm
    ys = 576 + along * np.sin(turn) + over * np.cos(turn)
    xs = 1215 + arm + along * np.cos(turn) - over * np.sin(turn)
    steel = gaussian_filter(drawn(LEFT + FOOT + RIGHT, (w, h)), 0.8)
    steel = map_coordinates(steel, [ys, xs], order=1, mode="nearest")[..., None]
    return a * (1 - steel) + moved(before, ys, xs) * steel


def mirrored(strikes: bool = False) -> np.ndarray:
    """In the original the lake still shows the pen that is gone, and ink runs down to it from
    the ribbon. Now it shows the ribbon, as ink would, and nothing touches the page before she
    presses the key."""
    a = np.asarray(scene("ribbon"), float)
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    # Where the nib was reflected and the thread hung, each row runs on from the ink on one side
    # to the other.
    left, right = 1178, 1330
    across = np.clip((x - left) / (right - left), 0, 1)[..., None]
    before = gaussian_filter(a[:, left - 10 : left].mean(1), (3, 0))[:, None]
    after = gaussian_filter(a[:, right : right + 14].mean(1), (3, 0))[:, None]
    nib = [(1187, 651), (1232, 650), (1262, 674), (1312, 716), (1300, 722), (1196, 722)]
    thread = [(1184, 612), (1206, 611), (1230, 609), (1262, 632), (1262, 644), (1230, 654), (1184, 654)]
    mask = np.maximum(gaussian_filter(drawn(nib, (w, h)), 2.2), gaussian_filter(drawn(thread, (w, h)), 1))
    gone = (mask * smooth((721 - y) / 9))[..., None]
    ink = a * (1 - gone) + np.minimum(a, before * (1 - across) + after * across) * gone

    # The cloth between the hammer and the lake, folded down along the waterline.
    under = [(860, 585), (960, 589), (1040, 594), (1100, 599), (1150, 604), (1185, 608)]
    under += [(1207, 609), (1228, 607), (1248, 600), (1280, 594), (1340, 586), (1500, 562)]
    over = [(1500, 498), (1420, 516), (1340, 541), (1290, 560), (1262, 577), (1240, 580)]
    over += [(1180, 573), (1150, 562), (1100, 551), (1040, 543), (960, 533), (860, 520)]
    cloth = gaussian_filter(a * drawn(under + over, (w, h))[..., None], (1.6, 2.6, 0))
    line = Pen.Y + 0.5
    if strikes:
        # Its near edge lies on the ink.
        cloth, line = moved(cloth, y - DENT, x), line + 26
    cloth = moved(cloth, 2 * line - y, x + 1.2 * np.sin(y / 3))
    # Only where the ink is deep and shows nothing else, such as the window.
    deep = smooth((40 - gaussian_filter(ink.max(2), 2)) / 22) * smooth((719 - y) / 14)
    near = smooth(1 - np.abs(x - 1215) / 330) * smooth((y - line) / 10)
    return ink + cloth * (0.3 * deep * near)[..., None]


# What her typewriter wrote, in the scan of it. Every letter is as wide as the next, so the page
# can type them one at a time. For each line: where it stands, and how many letters it has.
START, CELL = 96.0, 70.8
TYPED = {
    "typed-said": (199, 16),
    "typed-afraid": (386, 21),
    "typed-fear": (573, 20),
    "typed-shouting": (760, 9),
}
# Four points around the first line in that scan, and where the pen's camera sees them on her
# sheet. Its full stop stands where the pen stood.
SCAN = [(104, 113), (104, 196), (1192, 113), (1192, 196)]
SHEET = [(230.5, 536.4), (184.0, 551.7), (1227.7, 619.4), (1204.3, 647.7)]


def seen(
    here: list[tuple[float, float]], there: list[tuple[float, float]], x: np.ndarray, y: np.ndarray
) -> tuple[np.ndarray, np.ndarray]:
    """Where the points of one plane lie on another, given four that are known on both."""
    rows = []
    for (a, b), (c, d) in zip(here, there, strict=True):
        rows += [[a, b, 1, 0, 0, 0, -c * a, -c * b, -c], [0, 0, 0, a, b, 1, -d * a, -d * b, -d]]
    turn = np.linalg.svd(np.array(rows, float))[2][-1].reshape(3, 3)
    u, v, away = np.tensordot(turn, np.stack([x, y, np.ones_like(x)]), 1)
    return u / away, v / away


@cache
def typed() -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Her typed line, seen from where the pen was photographed: its sheet, how much ink the line
    has, and how much its full stop has. The sheet was photographed with that line on it, but its
    letters came out ragged and its full stop as a hole. They leave it, and the scan of what she
    typed lies in their place."""
    sheet = grade(scene("tracks"), BLACK["tracks"]) - PAGE
    h, w = sheet.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    # It was photographed from a hair higher up. Its horizon and the hole go where the pen's
    # horizon and its point are.
    horizon = Pen.HORIZON
    sheet = moved(sheet, 440 + (y - horizon) * (646 - 440) / (Pen.Y - horizon), x)
    # The far edge of the sheet is as soft as the pen's was.
    then = pen().first - PAGE
    near = smooth((470 - y) / 40)[..., None]
    sheet = sheet * (1 - near) + gaussian_filter(sheet, (10, 0, 0)) * near
    edge, was = (rows[:, 100:1000].mean((1, 2)) for rows in (sheet, then))
    edge, was = edge / edge[480:500].mean(), was / was[480:500].mean()
    edge = np.where(np.arange(h) < 480, np.clip(was / np.maximum(edge, 0.01), 0, 1.6), 1)
    sheet *= edge[:, None, None]

    # The camera's eye is close to the paper, so a letter further away lies flatter and is less
    # sharp. The scan is laid there four times as fine as the photograph.
    top, bottom, left, right, fine = 500, 700, 120, 1300, 4
    v, u = (np.mgrid[top * fine : bottom * fine, left * fine : right * fine] + 0.5) / fine - 0.5
    u, v = seen(SHEET, SCAN, u, v)
    line = np.clip(absorbed("typed", (0, 0, 1672, 240)) / 2.4, 0, 1.2)
    laid = map_coordinates(gaussian_filter(line, 0.6), [v, u], order=1)
    ink = np.zeros((2, h, w))
    for part, here in enumerate((u < START + 15 * CELL, u >= START + 15 * CELL)):
        small = (laid * here).reshape(bottom - top, fine, right - left, fine).mean((1, 3))
        ink[part, top:bottom, left:right] = small

    # The paper around the old letters closes over them, with fibres from further along its rows.
    old = binary_dilation(ink.sum(0) > 0.1, np.ones((9, 21)))
    hole = smooth(2.1 - np.hypot((x - Pen.X) / 38, (y - Pen.Y + 1) / 12))
    gone = np.maximum(smooth(gaussian_filter(np.float64(old), 1.5) * 1.5), hole)[..., None]
    whole = gaussian_filter(sheet * (1 - gone), (4, 16, 0))
    whole /= gaussian_filter(1 - gone, (4, 16, 0)) + 1e-6
    fibres = (sheet - gaussian_filter(sheet, (2.5, 6, 0))) * (1 - gone)
    fibres += moved(fibres, y, np.where(x < 700, x + 620, x - 620)) * gone
    sheet = sheet * (1 - gone) + (whole + fibres) * gone

    # The cloth of the ribbon touches the paper's fibres and misses the hollows between them,
    # most of all where a letter ends.
    rough = gaussian_filter(fibres.mean(2), 0.5)
    rough = np.clip(rough / (gaussian_filter(np.abs(rough), 14) + 1e-3), -2, 2)
    ink = np.clip(ink + rough * (0.05 * ink + 0.55 * ink * np.clip(1 - ink, 0, 1)), 0, 1.2)
    away = np.clip((Pen.Y - 6 - y) / 100, 0, 1)
    dull = np.stack([gaussian_filter(part, 2.3) for part in ink])
    ink = ink * (1 - away) + dull * away
    # Each letter was struck into the paper, and its near edge catches the light.
    dent = gaussian_filter(ink.sum(0), 0.8)
    sheet *= 1 + 0.14 * (np.roll(dent, 1, 0) - np.roll(dent, -1, 0))[..., None]
    return sheet, ink[0], ink[1]


def lamp(strikes: bool = False) -> Image.Image:
    """The typewriter hours later, by the light of her lamp. The lake has dried to the stain that
    `tracks` has, and her line is typed, all but its full stop. An edit of the ribbon's photograph
    has no lake, and an edit of that has the lamp's light. Edits have a fine swirling texture, so
    only their light is used: the paper and everything on it are the photograph's own."""
    a, dry, lit = (
        grade(scene(name), BLACK[name]) - PAGE for name in ("ribbon", "ribbon-dry", "ribbon-lamp")
    )
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    # The ribbon and the hammer hang in front of the sheet.
    cloth = smooth((dry[..., 2] / np.maximum(dry[..., 0], 4) - 2.0) / 0.6)
    steel = drawn([(1130, 440), (1310, 440), (1310, 585), (1130, 585)], (w, h))
    front = np.clip(gaussian_filter(np.maximum(cloth, steel), 1.2), 0, 1)
    # Where the lake was, the paper's tone is the edit's, and its fibres are those of the same
    # rows further left, which are as sharp.
    soaked = smooth(gaussian_filter(np.abs(a - dry).max(2), 3) / 7 - 0.6)
    soaked = soaked * smooth((y - 560) / 10) * smooth((x - 500) / 20) * (1 - front)
    fibres = a - gaussian_filter(a, (4, 4, 0))
    left = (np.abs((x - 540) % 880 - 440) + 40).astype(int)
    paper = gaussian_filter(dry, (4, 4, 0)) + fibres[y.astype(int), left]
    a = a * (1 - soaked[..., None]) + paper * soaked[..., None]
    _, line, _ = typed()
    ink = pen().stain * (1 - 0.75 * np.minimum(line, 1)) + line
    a *= np.exp(np.log(Pen.THROUGH) * (ink * (1 - front))[..., None])
    # The lamp's light, coarse on the paper and fine on the steel.
    coarse, fine = (
        (gaussian_filter(lit, (blur, blur, 0)) + 0.4) / (gaussian_filter(dry, (blur, blur, 0)) + 0.4)
        for blur in (9, 1.6)
    )
    near = gaussian_filter(np.maximum(front, np.float64(y < 440) * (x > 1200)), 3)[..., None]
    a *= coarse * (1 - near) + fine * near
    # It reaches a little further, because a phone shows only the right half of the picture.
    a *= 1 + 0.35 * smooth((x / w - 0.12) / 0.3)[..., None]
    if strikes:
        a = struck(a)
    return finish(PAGE + a, Ink.SIZE[0] / w, **Pen.EDGES)


def tracks() -> Image.Image:
    """The pen's sheet at daybreak, in the same frame. The lake has dried. What she typed
    crosses it, and its full stop stands where the pen stood. The dawn comes from a second
    photograph of the same line."""
    sheet, line, stop = typed()
    h, w = sheet.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    horizon, then = Pen.HORIZON, pen().first - PAGE
    sky = grade(scene("tracks-dawn"), BLACK["tracks-dawn"]) - PAGE
    sky = moved(sky, np.minimum(y, horizon - 16) + 12, x)
    # The sky goes on behind the sheet's soft edge, so no dark line parts the two.
    was = then[:, 100:1000].mean((1, 2))
    sky *= (1 - smooth(was / was[480:500].mean() / 1.1))[:, None, None]
    line = line + stop
    ink = pen().stain * (1 - 0.75 * np.minimum(line, 1)) + line
    sheet = sheet * np.exp(np.log(Pen.THROUGH) * ink[..., None])

    # Half way back to the light the pen's paper had, taken from the left, where nothing stood
    # on it. The dawn lights the far edge, and most of all the side it comes from.
    was, now = (gaussian_filter(rows[:, 100:560].mean((1, 2)), 24) for rows in (then, sheet))
    gain = 1 + (np.clip(was / np.maximum(now, 1), 0.6, 2.2) ** 0.5 - 1) * smooth((y[:, 0] - horizon - 14) / 40)
    glow = gaussian_filter(sky[380:400].mean(0), (60, 0)) / 60
    fall = np.exp(-np.clip(y - horizon, 0, None) / 90)[..., None]
    sheet = sheet * gain[:, None, None] * (1 + glow * fall)
    return finish(PAGE + sheet + sky, Ink.SIZE[0] / w, **Pen.EDGES)


def stars() -> Image.Image:
    """Only the light that comes through the holes in her page, for the moment before one sees
    the paper."""
    a = grade(scene("sky"), BLACK["sky"])
    tone = a.mean(2)
    # The paper as it would be without the holes, and what is brighter than that near one.
    away = 1 - smooth(gaussian_filter(np.float64(tone > 110), 9) * 40)
    paper = gaussian_filter(a * away[..., None], (26, 26, 0))
    paper /= gaussian_filter(away, 26)[..., None] + 1e-6
    near = smooth(gaussian_filter(np.clip(tone - 130, 0, None), 15) * 1.6)
    hole = smooth((tone - 70) / 70)[..., None]
    light = np.clip(a - paper * (1 - hole) - 2, 0, None) * np.maximum(near[..., None], hole)
    return finish(PAGE + light, 1.6, 1.0, **SKY)


BLOT = [(950, 800), (1120, 742), (1240, 700), (1390, 690), (1700, 690), (1700, 780), (1500, 816)]
BLOT += [(1300, 852), (1120, 854), (950, 842)]


def sky() -> Image.Image:
    """Her page. Holes were photographed between the lines too, where nothing is typed. They
    are stars and go out with the night, so what is left are her full stops."""
    a = grade(scene("sky"), BLACK["sky"])
    y, x = np.mgrid[0 : a.shape[0], 0 : a.shape[1]]
    stray = [(935, 162), (1457, 75), (1249, 238), (1479, 383), (843, 415), (1474, 581)]
    stray += [(1512, 665), (1111, 710), (706, 770), (1156, 822), (1399, 854)]
    gone = sum(smooth(2.4 - np.hypot(x - u, y - v) / 6) for u, v in stray)[..., None]
    # The paper round about gives its tone, and the paper beside it its grain.
    tone = gaussian_filter(a * (1 - gone), (9, 9, 0)) / (gaussian_filter(1 - gone, (9, 9, 0)) + 1e-6)
    grains = np.clip(a - gaussian_filter(a, (5, 5, 0)), -7, 7)
    a = a * (1 - gone) + (tone + np.roll(grains, 34, 1)) * gone
    # It was photographed with the blot of the pen on it. But that is on her other sheet.
    blot = smooth(gaussian_filter(drawn(BLOT, (a.shape[1], a.shape[0])), 9) * 1.5)[..., None]
    grains = np.clip(a - gaussian_filter(a, (5, 5, 0)), -7, 7) * (gaussian_filter(a, (3, 3, 0)) < 80)
    paper = gaussian_filter(a * (1 - blot), (34, 60, 0)) / (gaussian_filter(1 - blot, (34, 60, 0)) + 1e-6)
    return finish(a * (1 - blot) + (paper + np.roll(grains, 140, 0)) * blot, 1.6, **SKY)


def door() -> Image.Image:
    """The line of light leaned by half a degree. The app's caret comes after it, so it stands
    upright, and is as blue as that."""
    a = grade(scene("door"), BLACK["door"]) - PAGE
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    a = moved(a, y, x + (400 - y) * 5.2 / 560)
    # What little light there is reaches a little further into the room, but not to the wall
    # that the words stand on.
    tone = a.max(2, keepdims=True) / 255 + 1e-6
    a *= np.minimum(tone ** (0.8 - 1), 2.3) * [0.74, 0.87, 1.04]
    a *= (0.22 + 0.78 * smooth((x - 460) / 640))[..., None]
    # The line, and its light on the floor and on the folds of his blanket.
    line = smooth(1.6 - np.abs(x - 1161) / 6) * smooth((y - 58) / 8) * smooth((654 - y) / 6)
    floor = np.exp(-(((y - 655 - (1160 - x) * 0.13) / 26) ** 2)) * smooth((x - 640) / 300)
    floor *= smooth((1175 - x) / 30) * (y > 640)
    a *= (1 + 0.42 * line + 0.6 * floor)[..., None]
    folds = a - gaussian_filter(a, (9, 9, 0))
    a = np.clip(a + 0.75 * folds * smooth((y - 640) / 60)[..., None], 0, None)
    # The dark is as dark as the page.
    a = np.clip(a - [2.5, 3.5, 5], 0, None) * 1.06
    return finish(PAGE + a, 1.5, top=0.12, bottom=0.12, left=0.3)


@cache
def tower() -> list[np.ndarray]:
    """Night and dawn are one photograph and its edit, registered to the pixel. In between the
    windows go dark a few at a time. The one that stays lit is taken from the night, so it
    never changes."""
    night = grade(scene("tower-night"), BLACK["tower-night"])
    size = (night.shape[1], night.shape[0])
    dawn = grade(scene("tower-dawn").resize(size, Image.Resampling.LANCZOS), BLACK["tower-dawn"])
    h, w = night.shape[:2]
    lit = np.zeros((h, w))
    lit[round(0.352 * h) : round(0.452 * h), round(0.601 * w) : round(0.698 * w)] = 1
    lit = soft(lit, 3)
    dawn = dawn * (1 - lit) + night * lit

    # And the same building with her lamp out. The folds of her curtain stay, in the grey that
    # the curtains round it have.
    top, bottom, left, right = (round(v) for v in (0.352 * h, 0.452 * h, 0.601 * w, 0.698 * w))
    window = night[top:bottom, left:right] - PAGE
    tone = window.mean(2)
    folds = np.clip(tone / (gaussian_filter(tone, 14) + 2), 0.5, 1.5)
    grey = (dawn[round(0.36 * h) : round(0.44 * h), round(0.53 * w) : round(0.58 * w)] - PAGE).mean((0, 1))
    asleep = dawn.copy()
    asleep[top:bottom, left:right] = PAGE + grey * folds[..., None]
    asleep = dawn * (1 - lit) + asleep * lit

    # One cell for each flat, cut along the pillars and floors.
    columns = [0, 0.105, 0.206, 0.304, 0.411, 0.511, 0.599, 0.703, 0.802, 0.899, 1]
    floors = [0, 0.183, 0.341, 0.5, 0.659, 0.82, 1]
    turn = np.random.default_rng(7).permutation(60).reshape(6, 10)
    frames = [night]
    for gone in (20, 42):
        dark = np.zeros((h, w))
        for f in range(6):
            for c in range(10):
                if turn[f, c] < gone:
                    dark[
                        round(floors[f] * h) : round(floors[f + 1] * h),
                        round(columns[c] * w) : round(columns[c + 1] * w),
                    ] = 1
        dark = soft(dark, 5)
        frames.append(night * (1 - dark) + dawn * dark)
    return [*frames, asleep, dawn]


def book() -> Image.Image:
    """Both stains were photographed ending on one leaf, as if cut with a ruler. Below it they
    creep on, as they do above it: along a leaf, down between a few, along the next."""
    a = grade(scene("book"), BLACK["book"]) - PAGE
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    rng = np.random.default_rng(5)
    # The leaves rise and fall a little, and each is stained in its own way.
    y = y - 588 - 1.4 * np.sin(x / 61 + 1)
    leaves = gaussian_filter(rng.standard_normal((h, w)), (0.8, 26))
    ragged = gaussian_filter(rng.standard_normal((h, w)), (0.7, 3.5))
    leaves, ragged = leaves / leaves.std(), ragged / ragged.std()
    # Old blood lets the red through. Then the leaves each stain runs along: how far down,
    # where, how wide and how strong.
    blood = np.array([0.72, 0.25, 0.2])
    runs = [
        (Pen.THROUGH, [(-3, 1118, 66, 0.3), (27, 1104, 47, 0.36), (51, 1113, 24, 0.27), (69, 1109, 9, 0.12)]),
        (blood, [(-3, 1352, 74, 0.34), (15, 1330, 58, 0.5), (39, 1309, 36, 0.42), (62, 1297, 15, 0.2)]),
    ]
    for through, along in runs:
        depth = np.zeros((h, w))
        for (top, x0, wide0, much0), (end, x1, wide1, much1) in zip(along, along[1:], strict=False):
            t = np.clip((y - top) / (end - top), 0, 1)
            # Narrow between two leaves, and wide where it meets the next.
            waist = 1 - 0.62 * np.sin(np.pi * t**0.8) ** 0.7
            half = (wide0 + (wide1 - wide0) * t) * waist * (1 + 0.16 * leaves + 0.1 * ragged)
            off = np.abs(x - (x0 + (x1 - x0) * t)) / np.maximum(half, 1)
            inside = smooth((1.12 - off) / 0.34) * (y > top) * (y <= end + 1.5)
            much = (much0 + (much1 - much0) * t) * (0.62 + 0.5 * np.exp(-((y - end) ** 2) / 7))
            depth = np.maximum(depth, inside * much * (1 + 0.22 * leaves))
        depth = gaussian_filter(np.clip(depth, 0, 1), (0.6, 1.1)) * smooth((y + 2) / 3)
        a *= np.exp(np.log(through) * depth[..., None])
    return finish(PAGE + a, 1.6, top=0.12, bottom=0.22)


def charcoal() -> Image.Image:
    """Set a little smaller into the dark, so that the words beside it have bare stone."""
    a = grade(scene("charcoal"), BLACK["charcoal"])
    h, w = a.shape[:2]
    small = enlarge(a, (round(w * 0.92), round(h * 0.92)))
    wide = np.full((h, w, 3), PAGE)
    top = (h - small.shape[0]) // 2
    wide[top : top + small.shape[0], w - small.shape[1] :] = small
    # The light comes through one small opening, and falls off all round.
    y, x = np.mgrid[0:h, 0:w].astype(float)
    lit = smooth((1.0 - np.hypot((x / w - 0.74) / 0.72, (y / h - 0.5) / 0.47)) / 0.5)
    return finish(PAGE + (wide - PAGE) * lit[..., None], 1.6)


LID, LOWER = {"top": 0.1, "bottom": 0.12, "left": 0.24}, 56


def lid() -> Image.Image:
    """The ink on her finger was photographed fainter and more violet than ink is, and the wood
    of the table browner than the night in the other pictures."""
    a = grade(scene("lid"), BLACK["lid"]) - PAGE
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(float)
    # The more blue the skin has beside its red, the more ink there is on it.
    near = smooth(1.6 - np.hypot((x - 1534) / 34, (y - 322) / 34))
    skin = gaussian_filter(a, (0.8, 0.8, 0)) + 4
    ink = np.log(np.maximum(skin[..., 2] / skin[..., 0] / 0.8, 1)) / np.log(4.94)
    a *= np.exp(np.log(Pen.THROUGH) * np.clip(3 * ink * near, 0, 0.95)[..., None])
    wood = (smooth((y - 560) / 60) * smooth((585 - x) / 60))[..., None]
    a = a * (1 - wood) + a.mean(2, keepdims=True) * [0.7, 0.92, 1.4] * wood
    # The table goes on below the photograph for a while, so its front edge is out of the fade.
    below = a[-1:] * np.linspace(1, 0, LOWER)[:, None, None]
    return finish(PAGE + np.concatenate([a[LOWER:], below]) * [0.95, 0.98, 1.07], 1.5, **LID)


# What she writes by hand, in its scene: left, top, right, bottom.
HAND = {
    "hand-son": (56, 30, 1616, 449),
    "hand-these-words": (45, 485, 952, 655),
    "hand-are-mine": (960, 485, 1625, 655),
    "hand-eat": (40, 675, 1636, 887),
    "hand-mama": (40, 929, 1120, 1214),
}


def absorbed(name: str, box: tuple[int, int, int, int]) -> np.ndarray:
    """How much of the light her ink took from the white paper. Blue ink takes the red first."""
    red = np.asarray(scene(name).crop(box), float)[..., 0]
    return -np.log(np.clip(red / 254, 0.01, 1))


def lifted(lost: np.ndarray, scale: float) -> Image.Image:
    """Ink without its paper, to stand on the page's black. Where the pen hurried or the ribbon
    was dry it is fainter, and where there was most of it, it is as bright as it gets."""
    ink = Image.fromarray(np.float32(lost))
    size = (round(ink.width * scale), round(ink.height * scale))
    ink = np.asarray(ink.resize(size, Image.Resampling.LANCZOS), float)
    line = smooth((gaussian_filter(ink, 0.9 * scale) - 0.3) / 0.7)
    most = np.clip((gaussian_filter(ink, 1.5 * scale) - 0.6) / 2.4, 0, 1)
    faint, full = np.array([76, 116, 217]), np.array([102, 140, 238])
    a = faint + (full - faint) * most[..., None]
    return Image.fromarray(np.uint8(np.dstack([a, 255 * line * (0.78 + 0.22 * most)])), "RGBA")


def hand(name: str) -> Image.Image:
    return lifted(absorbed("hand", HAND[name]), 1.6)


def struck_line(name: str) -> Image.Image:
    """One line of her typing, exactly as wide as its letters and as tall as two of them."""
    down, letters = TYPED[name]
    box = (round(START), down - 104, round(START + letters * CELL), down + 38)
    return lifted(absorbed("typed", box), 1.2)


def written() -> np.ndarray:
    """Her letter from straight above: how much ink lies on it. The lake that the pen left dried
    around the first full stop she typed, and what stands above and below the typed lines is in
    her hand."""
    left, first, size = 150.0, 392.0, 26 / CELL
    v, u = np.mgrid[0:1536, 0:1024].astype(float)
    ink = np.zeros(u.shape)
    lake = np.s_[270:560, 330:700]
    x, y = seen(SCAN, SHEET, START + (u[lake] - left) / size, 199 + (v[lake] - first) / size)
    dried = map_coordinates(pen().stain, [y, x], order=1)
    # The pen hid a little of its far shore, which goes on from one side of it to the other.
    shore = np.s_[70:122, 180:246]
    dried[shore] = np.maximum(dried[shore], grey_closing(dried, size=(5, 45))[shore])
    ink[lake] = gaussian_filter(dried, 0.8)

    def add(lost: np.ndarray, x: float, y: float, width: float) -> None:
        line = Image.fromarray(np.float32(lost))
        line = line.resize((round(width), round(width * line.height / line.width)), Image.Resampling.LANCZOS)
        here = np.s_[round(y) : round(y) + line.height, round(x) : round(x) + line.width]
        line = np.clip(np.asarray(line, float), 0, 1)
        ink[here] = ink[here] * (1 - 0.75 * line) + line

    for down, letters in TYPED.values():
        box = (round(START), down - 104, round(START + letters * CELL), down + 38)
        add(absorbed("typed", box) / 3.6, left, first + (down - 199 - 104) * size, letters * 26)
    for name, x, y, width in (
        ("hand-son", 135, 130, 330),
        ("hand-these-words", 146, 704, 313),
        ("hand-are-mine", 474, 704, 229),
        ("hand-eat", 138, 822, 590),
        ("hand-mama", 142, 958, 300),
    ):
        add(absorbed("hand", HAND[name]) / 1.9, x, y, width)
    return ink


Row = tuple[float, list[tuple[float, float]]]


def shoe(name: str, rows: list[Row], **edges: float) -> Image.Image:
    """The sheet in the shoe was photographed blank, and her letter from straight above, so that
    its words are the right ones. The letter bends as the sheet does. Each row is a line across
    the sheet, which are its upper edge, its two folds and one inside the shoe: how far down the
    letter it lies, and its way through the photograph from the left edge to the right one."""
    a = grade(scene(name), BLACK[name])
    h, w = a.shape[:2]
    a = enlarge(a, (round(w * 1.6), round(h * 1.6)))
    # Whatever is as bright as paper is the sheet. The shoe is not.
    paper = smooth((gaussian_filter(a.mean(2), 2) - 34) / 16)
    # Day comes in under the door, so the higher up, the darker, all but the sheet.
    level = 0.25 + 0.75 * smooth(np.arange(len(a))[:, None] / len(a) / 0.5)
    a = PAGE + (a - PAGE) * np.maximum(level, paper)[..., None]
    # Her margins are wide, so the letter is a little larger than the sheet.
    left, right = 30, 930
    here, there = [], []
    for down, line in rows:
        x, y = np.array(line, float).T
        across = np.linspace(x[0], x[-1], 40)
        here.append(np.stack([across, PchipInterpolator(x, y)(across)], 1))
        there.append(np.stack([np.linspace(left, right, 40), np.full(40, down)], 1))
    x0, y0 = np.int64(np.concatenate(here).min(0) * 1.6)
    x1, y1 = np.int64(np.concatenate(here).max(0) * 1.6)
    y, x = np.mgrid[y0:y1, x0:x1] / 1.6
    u, v = np.moveaxis(
        griddata(np.concatenate(here), np.concatenate(there), (x, y), fill_value=-99), 2, 0
    )
    sheet, paper = a[y0:y1, x0:x1], paper[y0:y1, x0:x1]
    ink = map_coordinates(gaussian_filter(written(), 0.55), [v, u], order=1) * paper
    sheet *= np.exp(np.log(Pen.THROUGH) * np.clip(1.45 * ink, 0, 1.1)[..., None])
    return finish(a, 1, **edges)


def lake() -> Image.Image:
    """Ink at night, and not blue paint: it is deeper, and the paper at its shore stays as it is."""
    a = grade(scene("lake"), BLACK["lake"]) - PAGE
    tone = gaussian_filter(a.mean(2) / 255, 3)
    return finish(PAGE + a * (0.5 + 0.5 * smooth(tone / 0.55))[..., None], 1.55)


def steel(grey: np.ndarray) -> tuple[np.ndarray, int]:
    """Where the pen lies on its white sheet, as the one dark thing, and the row its point is in."""
    parts, _ = label(grey < 176)
    pen = parts == 1 + np.bincount(parts.ravel())[1:].argmax()
    # The light on its upper edge belongs to it, though it is as white as the sheet.
    return binary_dilation(pen, iterations=16), np.flatnonzero(pen.any(1))[-1]


def brushed(a: np.ndarray, sheet: np.ndarray) -> np.ndarray:
    """The pen's steel was photographed with curls all over it. Each point becomes the mean of a
    stroke in the direction of the edges near it, so the curls go and the slit stays sharp."""
    grey = gaussian_filter(sheet.mean(2), 1)
    pen, point = steel(grey)
    box = np.s_[: point + 1, np.flatnonzero(pen.any(0))[0] - 24 :]
    # Not in the hair's breadth under its point.
    there = soft(pen[box], 3) * smooth((point - 4 - np.arange(point + 1)) / 12)[:, None, None]
    down, across = np.gradient(grey[box])
    turn = 0.5 * np.arctan2(
        2 * gaussian_filter(across * down, 7), gaussian_filter(across**2 - down**2, 7)
    )
    way = np.stack([np.cos(turn), -np.sin(turn)])
    part, start = a[box], np.indices(turn.shape, float)
    mean, weight = part.copy(), 1.0
    for step in (way, -way):
        at = start
        for near in np.exp(-0.5 * (np.arange(1, 23) / 11) ** 2):
            at = at + step
            follow = np.stack([map_coordinates(w, at, order=1, mode="nearest") for w in way])
            step = follow * np.where((follow * step).sum(0) < 0, -1, 1)
            mean += near * moved(part, *at)
            weight += near
    # Curls cancel out over a few points. What doesn't, as at the round hole, has its own shape.
    change = mean / weight - part
    odd = np.abs(gaussian_filter(change.mean(2), 3)) / (gaussian_filter(part.mean(2), 3) + 12)
    there *= smooth(1.5 - odd / 0.13)[..., None]
    a = a.copy()
    a[box] = part + change * there
    return a


def by_day(name: str, scale: float, pen: bool = False, **edges: float) -> Image.Image:
    """The empty sheet becomes the page's own white all over, and only shadows stay on it."""
    a = np.asarray(scene(name), float)
    a = blue(brushed(a, a) if pen else a)
    empty = minimum_filter(gaussian_filter(a.mean(2), 2), 61) > 222
    near = gaussian_filter(empty.astype(float), 90)[..., None]
    white = gaussian_filter(a * empty[..., None], (90, 90, 0)) / np.maximum(near, 1e-3)
    known = np.clip(3 * near, 0, 1)
    white = white * known + np.median(a[empty], 0) * (1 - known)
    return finish(a / white * PAPER, scale, 1.3, PAPER, **edges)


def blue_hour(name: str, low: int) -> Image.Image:
    """The same sheet before sunrise, an edit that lies some pixels too low. Where it is sharp, at
    the height of the point, the paper has curls as well, so there the light falls on the fibres of
    the sheet by day."""
    a = grade(scene(f"{name}-blue"), BLACK["morning"])
    day = np.asarray(scene(name), float)
    a = brushed(a[np.clip(np.arange(len(a)) + low, 0, len(a) - 1)], day)
    sheet = day.mean(2, keepdims=True)
    pen, point = steel(gaussian_filter(sheet[..., 0], 1))
    paper = 1.0 - pen[..., None]

    def even(photo: np.ndarray) -> np.ndarray:
        near = [gaussian_filter(p, (9, 9, 0)) for p in (photo * paper, paper)]
        return near[0] / np.maximum(near[1], 1e-3)

    fibres = np.clip(sheet / np.maximum(even(sheet), 1), 0.9, 1.1) ** 3.2
    strip = smooth(2.4 - np.abs(np.arange(len(a)) - point) / 60)[:, None, None]
    clear = gaussian_filter(paper, (4, 4, 0)) * strip
    return finish(a + (even(a) * fibres - a) * clear, 1.55, 1.8)


def plain(name: str, scale: float, **edges: float) -> Callable[[], Image.Image]:
    return lambda: finish(grade(scene(name), BLACK[name]), scale, **edges)


SKY = {"top": 0.14, "bottom": 0.18}
STILLS: dict[str, Callable[[], Image.Image]] = {
    "pen-early": lambda: pen().still(pen().first),
    "pen": lambda: pen().still(pen().last),
    "letter-dry": lambda: letter().still(letter().first),
    "letter": lambda: letter().still(letter().last),
    "ribbon": ribbon,
    "ribbon-struck": lambda: ribbon(strikes=True),
    "lake": lake,
    "lamp": lamp,
    "lamp-struck": lambda: lamp(strikes=True),
    "stars": stars,
    "sky": sky,
    "book": book,
    "lid": lid,
    "door": door,
    "charcoal": charcoal,
    "morning": lambda: by_day("morning", 1.55, pen=True, bottom=0.2),
    "morning-blue": lambda: blue_hour("morning", 3),
    "morning-phone": lambda: by_day("morning-phone", 1.55, pen=True, bottom=0.14),
    "morning-phone-blue": lambda: blue_hour("morning-phone", -1),
    "stick": lambda: by_day("stick", 1.6, top=0.1, bottom=0.18),
    **{
        f"tower-{i + 1}": lambda i=i: finish(tower()[i], 1.5, 1.6, top=0.14, bottom=0.2)
        for i in range(5)
    },
    "shavings": plain("shavings", 1.6, top=0.16, bottom=0.2),
    "tracks": tracks,
    **{name: lambda name=name: hand(name) for name in HAND},
    **{name: lambda name=name: struck_line(name) for name in TYPED},
    "shoe": lambda: shoe(
        "shoe",
        [
            (70, [(994, 139), (1040, 145), (1130, 153), (1200, 147), (1300, 131), (1371, 126)]),
            (578, [(964, 329), (1050, 338), (1150, 347), (1250, 353), (1344, 360)]),
            (985, [(942, 476), (1050, 487), (1150, 496), (1250, 502), (1312, 506)]),
            (1440, [(905, 640), (1290, 670)]),
        ],
        top=0.1,
        bottom=0.16,
        right=0.12,
    ),
    "shoe-phone": lambda: shoe(
        "shoe-phone",
        [
            (85, [(334, 872), (400, 871), (460, 862), (540, 843), (620, 828), (680, 826)]),
            (514, [(357, 1039), (425, 1030), (500, 1020), (575, 1008), (650, 998), (702, 990)]),
            (880, [(377, 1163), (450, 1152), (500, 1144), (600, 1130), (716, 1112)]),
            (1300, [(400, 1305), (740, 1255)]),
        ],
        top=0.12,
        bottom=0.14,
    ),
}

if len(sys.argv) == 3 and sys.argv[2].endswith(".mkv"):
    {"pen": pen, "letter": letter}[sys.argv[1]]().film(sys.argv[2])
else:
    for name in sys.argv[1:] or STILLS:
        save(STILLS[name](), name)
