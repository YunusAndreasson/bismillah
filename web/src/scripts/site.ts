const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Runs the task once nothing has asked for it again for a while. */
function settle(task: () => void, ms: number): { soon: () => void; cancel: () => void } {
  let timer = 0;
  const cancel = () => clearTimeout(timer);
  const soon = () => {
    cancel();
    timer = window.setTimeout(task, ms);
  };
  return { soon, cancel };
}

const still = matchMedia("(prefers-reduced-motion: reduce)");

/** Whether a video waits to be played: it hasn't begun, was stopped, or is over. */
const waits = (video: HTMLVideoElement) => video.paused || video.ended;

/** 0:42, the player's time. Written out, because the first Intl formatter on a page has the
 * browser load its language library: some 130 ms on a phone, before the first paint. */
const clock = (time: number) => {
  const s = Number.isFinite(time) ? Math.round(time) : 0;
  return `${Math.trunc(s / 60)}:${String(s % 60).padStart(2, "0")}`;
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
    if (!waits(video)) {
      video.pause();
      return;
    }
    if (attach) {
      root.toggleAttribute("data-waits", true);
      // A failed import still leaves the video’s native sources available.
      await attach().catch(() => undefined);
      root.toggleAttribute("data-waits", false);
    }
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
  const rest = settle(() => {
    if (!video.paused && !controls.contains(document.activeElement)) {
      root.toggleAttribute("data-idle", true);
    }
  }, 2500);
  const wake = () => {
    root.toggleAttribute("data-idle", false);
    rest.soon();
  };

  video.addEventListener("loadedmetadata", () => {
    position.max = String(video.duration);
    total.textContent = clock(video.duration);
    position.ariaValueText = `${clock(video.currentTime)} / ${total.textContent}`;
  });
  video.addEventListener("play", () => state());
  video.addEventListener("playing", () => {
    started = true;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(run);
  });
  // One can also step to its end, and back from it, without playing it.
  const stands = () => {
    draw();
    state(video.ended ? "ended" : undefined);
  };
  for (const event of ["pause", "ended", "seeked"]) video.addEventListener(event, stands);
  for (const event of ["play", "pause", "ended"]) video.addEventListener(event, wake);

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
  if (!code || !button || !navigator.clipboard) return;
  const label = button.textContent;
  const copied = button.dataset.copied ?? label;
  button.hidden = false;

  const rest = settle(() => {
    button.textContent = label;
  }, 2000);
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText((code.textContent ?? "").trim());
    } catch {
      // Refused (no permission, or the page lost focus): the command is still there to
      // select by hand, and one click on it selects all of it.
      return;
    }
    button.textContent = copied;
    rest.soon();
    button.ariaNotify(copied);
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
  // Without any of them play() never answers.
  sources.at(-1)?.addEventListener("error", () => {
    finish((video.closest("button") ?? video).parentElement);
  });
  video.replaceChildren(...sources);
  video.load();
}

/** Whether a video was refused, as a phone saving its battery does, and not only stopped. */
const refused = (error: unknown) => !(error instanceof DOMException && error.name === "AbortError");

/** From here on the picture shows how the recording ends, not how it begins. */
function finish(root: ParentNode | null): void {
  for (const source of root?.querySelectorAll("[data-before]") ?? []) source.remove();
}

/**
 * An app screen's recording. Until it plays, and if it can't, the still shows what its name
 * says, so that somebody who only scrolls past has seen it too. It plays once, when they stop at
 * its screen, pick its tab or press its button, and rests on its last frame. With reduced motion
 * only the button plays it.
 */
function recording(panel: HTMLElement) {
  const video = panel.querySelector("video");
  const button = panel.querySelector<HTMLButtonElement>("[data-replay]");
  const word = button?.querySelector<HTMLElement>("[data-again]");
  if (!video || !button || !word) return undefined;
  const first = word.textContent;
  let seen = false;
  const narrow = matchMedia("(width <= 40rem)");

  const folder = () => (narrow.matches ? video.dataset.narrow : video.dataset.wide);

  const rest = () => {
    video.pause();
    video.hidden = true;
    word.textContent = first;
  };
  const play = () => {
    seen = true;
    load(video, folder());
    video.currentTime = 0;
    video.play().catch((error: unknown) => {
      if (!refused(error)) return;
      finish(panel);
      rest();
    });
  };
  // The still stays until there is a frame to cover it with. The visitor may have left by then.
  video.addEventListener("playing", () => {
    if (video.paused) return;
    video.hidden = false;
    finish(panel);
    word.textContent = word.dataset.again ?? first;
  });
  // The other window's recording has another shape.
  narrow.addEventListener("change", rest);
  // It is the still that grows (gallery).
  panel.querySelector("[data-zoom]")?.addEventListener("click", rest);
  button.addEventListener("click", play);
  button.hidden = false;
  return {
    play,
    rest,
    /** The first time the visitor stops here. */
    arrive: () => {
      if (!seen) play();
    },
  };
}

/**
 * The app's screens. In a window that holds the whole tour, it stands still, and the page's own
 * scrolling shows one screen after another; the names lead to a screen's place in the scroll. In a
 * tall or narrow window they lie side by side, and in a low one they follow one another. All of that
 * is done by the styles (Screens.astro). Here a recording plays once, when the visitor stops at its
 * screen, and the names become tabs.
 */
function tour(root: HTMLElement): void {
  const stage = root.querySelector("section");
  const screens: {
    tab: HTMLAnchorElement;
    panel: HTMLElement;
    step: Element;
    demo: ReturnType<typeof recording>;
  }[] = [];
  for (const tab of root.querySelectorAll<HTMLAnchorElement>('[role="tab"]')) {
    const panel = tab.ariaControlsElements?.[0];
    const step = root.querySelector(tab.hash);
    if (!(panel instanceof HTMLElement) || !step) return;
    screens.push({ tab, panel, step, demo: recording(panel) });
  }
  const start = screens[0]?.step;
  if (!stage || !start) return;
  // As in Base.astro, --tour.
  const roomy = matchMedia("(orientation: landscape) and (width > 62rem) and (height >= 42rem)");

  let current = -1;
  function select(index: number) {
    if (index === current) return;
    current = index;
    screens.forEach(({ tab, demo }, i) => {
      tab.ariaSelected = String(i === index);
      tab.tabIndex = i === index ? 0 : -1;
      if (i !== index) demo?.rest();
    });
  }
  /** Which screen the scroll shows now, where it shows one at a time. */
  const look = () => {
    if (!roomy.matches) return;
    const seen = ({ panel }: { panel: Element }) =>
      getComputedStyle(panel).visibility === "visible";
    select(Math.max(0, screens.findIndex(seen)));
  };

  /** Whether the tour stands still already, or is still behind the ink (Shot.astro). */
  const there = () =>
    start.getBoundingClientRect().top <= Math.ceil(stage.getBoundingClientRect().top);

  /** The recording of the screen in the middle of the window, unless it has played. */
  const arrive = () => {
    if (still.matches || document.querySelector("dialog:open")) return;
    if (roomy.matches && !there()) return;
    const middle = innerHeight / 2;
    const screen = screens.find(({ panel }, i) => {
      const box = panel.querySelector(".frame")?.getBoundingClientRect();
      if (!box?.height || box.top > middle || box.bottom < middle) return false;
      return roomy.matches ? i === current : box.left >= 0 && box.left < innerWidth / 2;
    });
    screen?.demo?.arrive();
  };
  const stop = settle(arrive, 450);

  const go = (index: number) => {
    const screen = screens[index];
    if (!screen) return;
    // At once: the tour stands still, so only the screen changes, in the next frame.
    screen.step.scrollIntoView({ behavior: "instant" });
    requestAnimationFrame(() => {
      select(index);
      stop.cancel();
      if (!still.matches) screen.demo?.play();
    });
  };

  /** Brings the whole screen into the row. */
  const bring = (panel: HTMLElement | null | undefined) =>
    panel?.parentElement?.scrollTo({ left: panel.offsetLeft });

  const arrange = () => {
    const hold = roomy.matches;
    for (const { tab, panel } of screens) {
      panel.role = hold ? "tabpanel" : null;
      panel.ariaLabelledByElements = hold ? [tab] : null;
    }
    look();
    if (!hold) bring(screens[current]?.panel);
  };

  screens.forEach(({ tab }, i) => {
    tab.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      go(i);
    });
    tab.addEventListener("keydown", (event) => {
      const last = screens.length - 1;
      const next = {
        ArrowDown: i === last ? 0 : i + 1,
        ArrowUp: i === 0 ? last : i - 1,
        Home: 0,
        End: last,
        " ": i,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      go(next);
      screens[next]?.tab.focus({ preventScroll: true });
    });
  });
  // So does the keyboard. Chromium is content with its edge.
  root.addEventListener("focusin", ({ target }) => {
    if (!(target instanceof Element && target.matches(":focus-visible"))) return;
    // Nor does it know that the tour is still behind the ink.
    if (roomy.matches && !there()) go(Math.max(current, 0));
    bring(target.closest<HTMLElement>(".panel"));
  });
  roomy.addEventListener("change", arrange);
  // A screen came or went (Screens.astro).
  root.addEventListener("animationstart", look);
  root.addEventListener("animationend", look);
  // In the capturing phase it hears the row of screens scroll as well.
  document.addEventListener("scroll", stop.soon, { capture: true, passive: true });
  arrange();
}

/** One of the tour's screens, enlarged. It grows out of its frame, and goes back into it. */
function gallery(dialog: HTMLDialogElement): void {
  const zoom = dialog.querySelector(".zoom");
  if (!zoom) return;
  let frame: Element | null | undefined;
  const move = (change: () => void) => {
    if (still.matches) return change();
    // Closed while it still opens, the first of the two is cut short.
    document.startViewTransition(change).ready.catch(() => undefined);
  };
  // Escape, a press beside it and its button all ask first.
  dialog.addEventListener("cancel", (event) => {
    if (!event.cancelable) return;
    event.preventDefault();
    move(() => dialog.close());
  });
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
      frame?.removeAttribute("data-enlarged");
      frame = link.closest(".frame");
      frame?.setAttribute("data-enlarged", "");
      move(() => {
        zoom.replaceChildren(large);
        dialog.showModal();
      });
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
  const tall = matchMedia("(orientation: portrait)");
  const fetch = () => {
    video.preload = "auto";
    load(video, (tall.matches && video.dataset.narrow) || video.dataset.folder);
  };
  const name = () => {
    const word = waits(video) ? root.dataset.play : root.dataset.pause;
    root.ariaLabel = `${word}: ${root.dataset.label}`;
  };
  const play = () => {
    fetch();
    if (video.ended) video.currentTime = 0;
    video.play().catch((error: unknown) => {
      if (refused(error)) finish(root.parentElement);
    });
  };
  for (const event of ["play", "pause", "ended"]) video.addEventListener(event, name);
  video.addEventListener("playing", () => root.toggleAttribute("data-shown", true));
  root.addEventListener("click", () => {
    if (waits(video)) play();
    else video.pause();
  });
  root.hidden = false;
  name();
  if (still.matches) return;

  // What rises out of the ink (Shot.astro) is in the window all the time, but small and unseen.
  const there = (entry: IntersectionObserverEntry | undefined) =>
    entry?.isIntersecting && entry.boundingClientRect.width > 0.9 * root.offsetWidth;
  const near = new IntersectionObserver(
    ([entry]) => {
      if (!there(entry)) return;
      near.disconnect();
      fetch();
    },
    // Not the second film for somebody who only looks at the first.
    { rootMargin: "60% 0px" },
  );
  near.observe(root);
  const begin = () => {
    here.disconnect();
    rising.abort();
    play();
  };
  const stay = settle(begin, 700);
  const here = new IntersectionObserver(
    ([entry]) => {
      if (there(entry)) stay.soon();
      else stay.cancel();
    },
    { threshold: 0.6 },
  );
  here.observe(root);
  // It is fetched on its way up, and begins the moment it is there.
  const rising = new AbortController();
  const rise = (type: "animationstart" | "animationend", task: () => void) =>
    root.parentElement?.addEventListener(
      type,
      ({ animationName }) => {
        const { bottom } = root.getBoundingClientRect();
        if (animationName === "rise" && bottom > 0) task();
      },
      { signal: rising.signal },
    );
  rise("animationstart", fetch);
  rise("animationend", begin);
}

/** From here on it is day (Morning.astro), for the masthead too and for the browser's own edges. */
function dawn(turn: HTMLElement): void {
  const root = document.documentElement;
  const edge = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const sky = new IntersectionObserver(
    (entries) => {
      const top = entries.at(-1)?.boundingClientRect.top ?? 1;
      root.toggleAttribute("data-day", top < 1);
      if (edge) edge.content = getComputedStyle(root).backgroundColor;
    },
    // Only the line at the top of the window.
    { rootMargin: "0px 0px -100%" },
  );
  sky.observe(turn);
}

/** The caret behind the typed headline (Typed.astro) waits once the last letter is there. */
function caret(line: HTMLElement): void {
  line.parentElement?.addEventListener(
    "animationend",
    () => {
      line.dataset.caret = "waits";
    },
    { once: true },
  );
}

/**
 * Turning a phone or resizing the window sets the whole page anew, and browsers remember only how
 * far it was scrolled. This keeps the visitor's place: the part of the page at a line that moves
 * down the window as the page goes by, so its top stays the top, and its end the end.
 */
function keep(main: HTMLElement): void {
  const parts = [...main.querySelectorAll(":scope > :not(.day), :scope > .day > *")];
  // As large as the window. A phone's own bars come and go without changing it.
  const pane = main.querySelector<HTMLElement>(".shot");
  if (!pane) return;
  const measure = () => `${pane.offsetWidth} ${pane.offsetHeight}`;
  let size: string | undefined;
  let place: { part: Element; share: number; line: number } | undefined;
  const note = () => {
    // Turned already, and only not told yet: the place is still the one from before.
    if (size !== measure()) return;
    const line = scrollY / (document.documentElement.scrollHeight - innerHeight);
    const part = parts.findLast((part) => part.getBoundingClientRect().top <= line * innerHeight);
    const box = part?.getBoundingClientRect();
    place = part && box && { part, line, share: (line * innerHeight - box.top) / box.height };
  };
  document.addEventListener("scroll", note, { passive: true });
  addEventListener("resize", () => {
    const before = size;
    size = measure();
    if (size === before || !place) return;
    const { top, height } = place.part.getBoundingClientRect();
    scrollBy({ top: top + place.share * height - place.line * innerHeight, behavior: "instant" });
  });
  // With the first frame, which lays the page out anyway. Measured here and now, the page was
  // laid out before the rest of this script had changed it, and then once more.
  requestAnimationFrame(() => {
    size = measure();
    note();
  });
}

/** Gives each part of the page that matches what it can do with a script. */
function enhance<E extends HTMLElement>(selector: string, task: (root: E) => void): void {
  for (const root of document.querySelectorAll<E>(selector)) task(root);
}
enhance("main", keep);
enhance("[data-once]", once);
enhance("[data-caret]", caret);
enhance("[data-dawn]", dawn);
enhance("[data-tour]", tour);
enhance("[data-tour] dialog", gallery);
enhance("[data-film]", film);
enhance("#make", ownCommand);
enhance("[data-command]", command);
