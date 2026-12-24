const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const digits = new Intl.DurationFormat("en", {
  minutes: "numeric",
  minutesDisplay: "always",
  seconds: "2-digit",
  secondsDisplay: "always",
});
/** 0:42, the player's time. */
const clock = (time: number) => {
  const s = Number.isFinite(time) ? Math.round(time) : 0;
  return digits.format({ minutes: Math.trunc(s / 60), seconds: s % 60 });
};

const HLS = "application/vnd.apple.mpegurl";
/** The film's HLS renditions: H.264 and AAC in fragmented MP4. */
const HLS_CODECS = 'video/mp4; codecs="avc1.640028,mp4a.40.2"';

/**
 * Where the browser plays no HLS of its own (Firefox and its forks), plays the film's
 * HLS through hls.js, and says so; elsewhere returns nothing and the <source>s choose.
 * Without it Firefox would take the one AV1 file, and that file can't be streamed from
 * here: Cloudflare's static hosting ignores Range, so when Firefox has read ahead and
 * lets the connection idle, the edge drops it about 30 s later and Firefox can't resume
 * (MediaError 2, half a minute in). hls.js fetches the same four-second segments the
 * other browsers play, each a whole file. The module loads only here and only once,
 * when the visitor first reaches for the player. Its worker is off: it starts from a
 * blob: URL, which Trusted Types refuse, and the film plays as well without it. If the
 * stream fails for good, the <source>s take over (the AV1 file, for browsers without
 * H.264).
 */
function stream(video: HTMLVideoElement): (() => Promise<void>) | undefined {
  const master = video.querySelector<HTMLSourceElement>(`source[type="${HLS}"]`)?.src;
  if (!master || video.canPlayType(HLS) || !window.MediaSource?.isTypeSupported(HLS_CODECS)) {
    return undefined;
  }
  let attached: Promise<void> | undefined;
  return () =>
    (attached ??= import("hls.js/light").then(({ default: Hls }) => {
      if (!Hls.isSupported()) return;
      const hls = new Hls({ enableWorker: false, capLevelToPlayerSize: true });
      let retries = 0;
      let recoveries = 0;
      hls.on(Hls.Events.FRAG_LOADED, () => {
        retries = 0;
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && retries++ < 3) {
          hls.startLoad();
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && recoveries++ < 2) {
          hls.recoverMediaError();
        } else {
          hls.destroy();
          video.removeAttribute("src");
          video.load();
        }
      });
      hls.loadSource(master);
      hls.attachMedia(video);
    }));
}

function film(root: HTMLElement): void {
  const video = root.querySelector<HTMLVideoElement>("[data-video]");
  const controls = root.querySelector<HTMLElement>("[data-controls]");
  const hit = root.querySelector<HTMLButtonElement>("[data-hit]");
  const play = root.querySelector<HTMLButtonElement>("[data-play]");
  const now = root.querySelector<HTMLElement>("[data-now]");
  const total = root.querySelector<HTMLElement>("[data-total]");
  const position = root.querySelector<HTMLInputElement>("[data-position]");
  const mute = root.querySelector<HTMLButtonElement>("[data-mute]");
  const full = root.querySelector<HTMLButtonElement>("[data-full]");
  if (!video || !controls || !hit || !play || !now || !total || !position || !mute || !full) return;

  video.controls = false;
  // Firefox still stops at a video without controls, beside the button that plays it.
  video.tabIndex = -1;
  controls.hidden = false;
  hit.hidden = false;
  const captions = root.querySelector<HTMLButtonElement>("[data-cc]");
  const track = video.querySelector("track")?.track;
  if (captions && track) {
    const sync = () => {
      captions.ariaPressed = String(track.mode === "showing");
    };
    captions.addEventListener("click", () => {
      track.mode = track.mode === "showing" ? "disabled" : "showing";
      sync();
    });
    video.textTracks.addEventListener("change", sync);
    sync();
  } else if (captions) {
    captions.hidden = true;
  }

  // The styles read :playing, :paused and :muted from the video itself. Only a film not yet
  // begun and one that has ended need saying.
  const state = (next?: "idle" | "ended") => {
    if (next) root.dataset.state = next;
    else delete root.dataset.state;
    play.ariaLabel =
      (video.paused || next ? play.dataset.labelPlay : play.dataset.labelPause) ?? null;
  };

  // The playhead moves every frame while the film plays, so the caret glides.
  let frame = 0;

  // Only surface a startup failure before playback. The stream can recover dropped segments.
  let started = false;
  const line = root.querySelector<HTMLElement>(".error");
  const giveUp = () => {
    if (started) return;
    cancelAnimationFrame(frame);
    controls.hidden = true;
    hit.hidden = true;
    state("idle");
    if (line?.dataset.cannot) line.textContent = line.dataset.cannot;
  };
  video.querySelector("source:last-of-type")?.addEventListener("error", giveUp);
  video.addEventListener("error", giveUp);

  // Fetched as the pointer or focus comes to the player, so the click doesn't wait.
  const attach = stream(video);
  if (attach) {
    const warm = () => void import("hls.js/light").catch(() => undefined);
    root.addEventListener("pointerover", warm, { once: true });
    root.addEventListener("focusin", warm, { once: true });
  }

  const toggle = async () => {
    if (!video.paused && !video.ended) {
      video.pause();
      return;
    }
    // A failed import still leaves the video’s native sources available.
    if (attach) await attach().catch(() => undefined);
    try {
      await video.play();
    } catch (error) {
      if (error instanceof DOMException && error.name === "NotSupportedError") giveUp();
      else state(video.currentTime > 0 ? undefined : "idle");
    }
  };

  const draw = () => {
    const duration = Number.isFinite(video.duration) ? video.duration : Number(position.max);
    position.valueAsNumber = video.currentTime;
    const time = clock(video.currentTime);
    if (time !== now.textContent) {
      position.ariaValueText = `${time} / ${clock(duration)}`;
      now.textContent = time;
    }
  };
  const run = () => {
    draw();
    if (!video.paused) frame = requestAnimationFrame(run);
  };

  // The controls rest while the film plays, and come back for the pointer or the keys.
  let rest = 0;
  const wake = () => {
    root.toggleAttribute("data-idle", false);
    clearTimeout(rest);
    rest = window.setTimeout(() => {
      if (!video.paused && !controls.contains(document.activeElement)) {
        root.toggleAttribute("data-idle", true);
      }
    }, 2500);
  };

  video.addEventListener("loadedmetadata", () => {
    position.max = String(video.duration);
    total.textContent = clock(video.duration);
    position.ariaValueText = `${clock(video.currentTime)} / ${total.textContent}`;
  });
  video.addEventListener("play", () => {
    state();
    wake();
  });
  video.addEventListener("playing", () => {
    started = true;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(run);
  });
  video.addEventListener("pause", () => {
    if (!video.ended) state();
    wake();
  });
  video.addEventListener("ended", () => {
    state("ended");
    wake();
  });
  video.addEventListener("seeked", draw);

  play.addEventListener("click", toggle);
  hit.addEventListener("click", toggle);
  position.addEventListener("input", () => {
    video.currentTime = position.valueAsNumber;
    draw();
  });

  mute.addEventListener("click", () => {
    video.muted = !video.muted;
  });
  video.addEventListener("volumechange", () => {
    mute.ariaLabel = (video.muted ? mute.dataset.labelUnmute : mute.dataset.labelMute) ?? null;
  });

  full.addEventListener("click", () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (root.requestFullscreen) {
      void root.requestFullscreen();
    } else {
      // iPhone: only the video itself goes full screen, with the system's controls.
      (
        video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
      ).webkitEnterFullscreen?.();
    }
  });

  root.addEventListener("pointermove", wake);
  root.addEventListener("focusin", wake);
  root.addEventListener("keydown", (event) => {
    switch (event.key) {
      case " ":
      case "k":
        if (event.target instanceof HTMLButtonElement && event.key === " ") return;
        event.preventDefault();
        toggle();
        break;
      case "ArrowLeft":
      case "ArrowRight":
        if (event.target === position) return;
        event.preventDefault();
        video.currentTime = clamp(
          video.currentTime + (event.key === "ArrowLeft" ? -5 : 5),
          0,
          video.duration || 0,
        );
        break;
      case "m":
        mute.click();
        break;
      case "f":
        full.click();
        break;
      default:
        return;
    }
    wake();
  });
}

function command(box: HTMLElement): void {
  const code = box.querySelector("code");
  const button = box.querySelector<HTMLButtonElement>("[data-copy]");
  const status = box.querySelector<HTMLElement>("[data-copy-status]");
  if (!code || !button || !status || !navigator.clipboard) return;
  const label = button.textContent;
  const copied = button.dataset.copied ?? label;
  button.hidden = false;

  let rest = 0;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText((code.textContent ?? "").trim());
    } catch {
      // Refused (no permission, or the page lost focus): the command is still there to
      // select by hand, and one click on it selects all of it.
      return;
    }
    button.textContent = copied;
    status.textContent = copied;
    clearTimeout(rest);
    rest = window.setTimeout(() => {
      button.textContent = label;
      status.textContent = "";
    }, 2000);
  });
}

/**
 * Which command this computer runs: "windows", "unix" (macOS and Linux), or null for a
 * phone, a tablet or a Chromebook, which can't make a stick, or a platform not read.
 */
function computer(): "windows" | "unix" | null {
  const hints = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
  const platform = hints?.platform || navigator.platform || "";
  if (/android|cros|chrome os|iphone|ipad/i.test(`${platform} ${navigator.userAgent}`)) return null;
  if (/^win/i.test(platform)) return "windows";
  // An iPad asks for the desktop site as a Mac; only it has a touch screen.
  if (/^mac/i.test(platform)) return navigator.maxTouchPoints > 1 ? null : "unix";
  if (/^linux/i.test(platform)) return "unix";
  return null;
}

/** Only this computer's command and where to paste it, without the label that tells the
 * commands apart. Without the script, or on a computer that can't make a stick, both
 * stay. */
function ownCommand(make: HTMLElement): void {
  const own = computer();
  const boxes = make.querySelectorAll<HTMLElement>("[data-os]");
  if (!own || !boxes.values().some((box) => box.dataset.os === own)) return;
  for (const box of boxes) box.hidden = box.dataset.os !== own;
  for (const label of make.querySelectorAll<HTMLElement>(".label")) label.hidden = true;
}

/** Gives a video the recording in a folder of public/media/, unless it has it already. Safari
 * can't play a bare MP4 from here (AGENTS.md, Video and Range). */
function load(video: HTMLVideoElement, base: string | undefined): void {
  if (!base || video.dataset.loaded === base) return;
  video.dataset.loaded = base;
  const sources = [
    [`${base}/index.m3u8`, HLS],
    [`${base}/h264.mp4`, "video/mp4"],
  ].map(([src, type]) => Object.assign(document.createElement("source"), { src, type }));
  video.replaceChildren(...sources);
  video.load();
}

/** Whether a video was refused, as a phone saving its battery does, and not only stopped. */
const refused = (error: unknown) => !(error instanceof DOMException && error.name === "AbortError");

/**
 * An app screen's recording. Until it plays, the page stands as it was before anybody wrote on
 * it (`begin`), so that no text a visitor is reading disappears when it starts. It plays once,
 * when they stop at its screen, pick its tab or press its button, and rests on its last frame.
 * With reduced motion only the button plays it, and until then, or if it can't play, the still
 * shows the finished page.
 */
function recording(
  panel: HTMLElement,
): { begin: () => void; play: () => void; rest: () => void } | undefined {
  const video = panel.querySelector("video");
  const button = panel.querySelector<HTMLButtonElement>("[data-replay]");
  const word = button?.querySelector<HTMLElement>("[data-again]");
  if (!video || !button || !word) return undefined;
  const first = word.textContent;
  const narrow = matchMedia("(width <= 40rem)");

  const folder = () => (narrow.matches ? video.dataset.narrow : video.dataset.wide);

  const rest = () => {
    video.pause();
    video.hidden = true;
    word.textContent = first;
  };
  const begin = () => {
    video.poster = `${folder()}/first.webp`;
    video.hidden = false;
  };
  const play = () => {
    load(video, folder());
    video.currentTime = 0;
    video.play().catch((error: unknown) => {
      if (refused(error)) rest();
    });
  };
  // The still stays until there is a frame to cover it with.
  video.addEventListener("playing", () => {
    video.hidden = false;
    word.textContent = word.dataset.again ?? first;
  });
  // The other window's recording has another shape.
  narrow.addEventListener("change", rest);
  button.addEventListener("click", play);
  button.hidden = false;
  return { begin, play, rest };
}

/**
 * The app's screens. In a window that holds the whole tour, it stands still (Screens.astro)
 * and the page's own scrolling goes through the screens; the names jump to a screen's place
 * in the scroll. In a narrow window they lie side by side, and in a low one, or in a wide one
 * without the script, they follow one another. Either way a recording plays once, when the
 * visitor stops at its screen.
 */
function tour(root: HTMLElement): void {
  const stage = root.querySelector<HTMLElement>("section");
  const list = root.querySelector<HTMLElement>('[role="tablist"]');
  if (!stage || !list) return;
  const screens: {
    tab: HTMLButtonElement;
    panel: HTMLElement;
    demo: ReturnType<typeof recording>;
    seen: boolean;
  }[] = [];
  for (const tab of list.querySelectorAll("button")) {
    const panel = tab.ariaControlsElements?.[0];
    if (!(panel instanceof HTMLElement)) return;
    screens.push({ tab, panel, demo: recording(panel), seen: false });
  }
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const roomy = matchMedia("(width > 62rem) and (height >= 42rem)");
  root.style.setProperty("--screens", String(screens.length));

  let current = -1;
  function select(index: number) {
    if (index === current) return;
    current = index;
    screens.forEach(({ tab, panel, demo, seen }, i) => {
      tab.ariaSelected = String(i === index);
      tab.tabIndex = i === index ? 0 : -1;
      panel.hidden = i !== index;
      if (i !== index && seen) demo?.rest();
    });
  }

  /** How far the tour has been held, and how much of that each screen gets. */
  const held = () => {
    const step = (root.offsetHeight - stage.offsetHeight) / (screens.length - 0.5);
    return { step, offset: stage.getBoundingClientRect().top - root.getBoundingClientRect().top };
  };
  const follow = () => {
    const { step, offset } = held();
    select(Math.min(screens.length - 1, Math.max(0, Math.floor(offset / step))));
  };

  if (!still.matches) {
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        for (const { demo, seen } of screens) if (!seen) demo?.begin();
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(root);
  }

  /** The recording of the screen in the middle of the window, unless it has played. */
  const arrive = () => {
    if (still.matches || document.querySelector("dialog:open")) return;
    const middle = innerHeight / 2;
    const screen = screens.find(({ panel }) => {
      const box = panel.querySelector(".frame")?.getBoundingClientRect();
      if (!box?.height || box.top > middle || box.bottom < middle) return false;
      return roomy.matches || (box.left >= 0 && box.left < innerWidth / 2);
    });
    if (!screen || screen.seen) return;
    screen.seen = true;
    screen.demo?.play();
  };
  let pause = 0;
  const wait = () => {
    clearTimeout(pause);
    pause = window.setTimeout(arrive, 450);
  };

  const go = (index: number) => {
    const screen = screens[index];
    if (!screen) return;
    const { step } = held();
    const start =
      scrollY +
      root.getBoundingClientRect().top -
      Number.parseFloat(getComputedStyle(stage).insetBlockStart);
    // At once: the tour stands still, so only the screen changes.
    scrollTo({ top: start + (index ? (index + 0.25) * step : 0), behavior: "instant" });
    select(index);
    clearTimeout(pause);
    screen.seen = true;
    if (!still.matches) screen.demo?.play();
  };

  const arrange = () => {
    const hold = roomy.matches;
    root.toggleAttribute("data-held", hold);
    list.hidden = !hold;
    current = -1;
    for (const { tab, panel } of screens) {
      panel.role = hold ? "tabpanel" : null;
      panel.ariaLabelledByElements = hold ? [tab] : null;
      panel.hidden = false;
    }
    if (hold) follow();
  };

  list.ariaOrientation = "vertical";
  screens.forEach(({ tab }, i) => {
    tab.addEventListener("click", () => go(i));
    tab.addEventListener("keydown", (event) => {
      const last = screens.length - 1;
      const next = {
        ArrowDown: i === last ? 0 : i + 1,
        ArrowUp: i === 0 ? last : i - 1,
        Home: 0,
        End: last,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      go(next);
      screens[next]?.tab.focus({ preventScroll: true });
    });
  });
  // The keyboard brings the whole screen into the row. Chromium is content with its edge.
  root.addEventListener("focusin", ({ target }) => {
    if (!(target instanceof Element && target.matches(":focus-visible"))) return;
    const panel = target.closest<HTMLElement>(".panel");
    const row = panel?.parentElement;
    if (panel && row) row.scrollTo({ left: panel.offsetLeft - row.offsetLeft });
  });
  roomy.addEventListener("change", arrange);
  document.addEventListener(
    "scroll",
    () => {
      if (roomy.matches) follow();
      wait();
    },
    // In the capturing phase it hears the row of screens scroll as well.
    { capture: true, passive: true },
  );
  arrange();
}

function gallery(dialog: HTMLDialogElement): void {
  const zoom = dialog.querySelector(".zoom");
  if (!zoom) return;
  dialog.addEventListener("close", () => zoom.replaceChildren());
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-zoom]")) {
    const image = document.getElementById(`capture-${link.dataset.zoom}`);
    if (!(image instanceof HTMLImageElement)) continue;
    link.ariaHasPopup = "dialog";
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const large = new Image(
        Number(image.getAttribute("width")),
        Number(image.getAttribute("height")),
      );
      large.src = link.href;
      large.alt = image.alt;
      zoom.replaceChildren(large);
      dialog.showModal();
    });
  }
}

/**
 * A film over its picture (Once.astro): it is fetched just before, plays once when most of
 * it is in view, and rests on its last frame. A press pauses it, or plays it again. With
 * reduced motion only a press plays it.
 */
function once(root: HTMLButtonElement): void {
  const video = root.querySelector("video");
  if (!video) return;
  const fetch = () => {
    video.preload = "auto";
    load(video, video.dataset.folder);
  };
  const name = () => {
    const word = video.paused || video.ended ? root.dataset.play : root.dataset.pause;
    root.ariaLabel = `${word}: ${root.dataset.label}`;
  };
  const play = () => {
    fetch();
    if (video.ended) video.currentTime = 0;
    video.play().catch((error: unknown) => {
      if (!refused(error)) return;
      // The picture shows how it would end.
      for (const source of root.parentElement?.querySelectorAll("[data-before]") ?? []) {
        source.remove();
      }
    });
  };
  for (const event of ["play", "pause", "ended"]) video.addEventListener(event, name);
  video.addEventListener("playing", () => root.toggleAttribute("data-shown", true));
  root.addEventListener("click", () => {
    if (video.paused || video.ended) play();
    else video.pause();
  });
  root.hidden = false;
  name();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const near = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      near.disconnect();
      fetch();
    },
    // Not the second film for somebody who only looks at the first.
    { rootMargin: "60% 0px" },
  );
  near.observe(root);
  let pause = 0;
  const here = new IntersectionObserver(
    ([entry]) => {
      clearTimeout(pause);
      if (!entry?.isIntersecting) return;
      pause = window.setTimeout(() => {
        here.disconnect();
        play();
      }, 700);
    },
    { threshold: 0.6 },
  );
  here.observe(root);
}

/** The caret at the end of a line (Door.astro) starts to wait when the visitor gets there. */
function caret(line: HTMLElement): void {
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      seen.disconnect();
      line.dataset.caret = "waits";
    },
    { rootMargin: "0px 0px -25% 0px" },
  );
  seen.observe(line);
}

for (const root of document.querySelectorAll<HTMLButtonElement>("[data-once]")) once(root);
for (const line of document.querySelectorAll<HTMLElement>("[data-caret]")) caret(line);
const screens = document.querySelector<HTMLElement>("[data-tour]");
if (screens) tour(screens);
const dialog = document.querySelector("[data-tour] dialog");
if (dialog instanceof HTMLDialogElement) gallery(dialog);
const player = document.querySelector<HTMLElement>("[data-film]");
if (player) film(player);
const make = document.getElementById("make");
if (make) {
  ownCommand(make);
  for (const box of make.querySelectorAll<HTMLElement>("[data-command]")) command(box);
}
