import "./appearance";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** 0:42, the player's time. */
const clock = (seconds: number) => {
  const s = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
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

  const state = (next: "idle" | "playing" | "paused" | "ended") => {
    root.dataset.state = next;
    play.ariaLabel =
      (next === "playing" ? play.dataset.labelPause : play.dataset.labelPlay) ?? null;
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
      else state(video.currentTime > 0 ? "paused" : "idle");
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
      if (root.dataset.state === "playing" && !controls.contains(document.activeElement)) {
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
    state("playing");
    wake();
  });
  video.addEventListener("playing", () => {
    started = true;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(run);
  });
  video.addEventListener("pause", () => {
    if (!video.ended) state("paused");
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
    root.toggleAttribute("data-muted", video.muted);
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
function ownCommand(stick: HTMLElement): void {
  const own = computer();
  const boxes = [...stick.querySelectorAll<HTMLElement>("[data-os]")];
  if (!own || !boxes.some((box) => box.dataset.os === own)) return;
  for (const box of boxes) box.hidden = box.dataset.os !== own;
  for (const label of stick.querySelectorAll<HTMLElement>(".label")) label.hidden = true;
}

/** Keep the static list until every tab has a corresponding panel. */
function tour(list: HTMLElement): void {
  const tabs: { tab: HTMLButtonElement; panel: HTMLElement }[] = [];
  for (const tab of list.querySelectorAll("button")) {
    const panel = tab.ariaControlsElements?.[0];
    if (!(panel instanceof HTMLElement)) return;
    tabs.push({ tab, panel });
  }

  function select(index: number) {
    tabs.forEach(({ tab, panel }, i) => {
      const current = i === index;
      tab.ariaSelected = String(current);
      tab.tabIndex = current ? 0 : -1;
      panel.hidden = !current;
    });
  }

  tabs.forEach(({ tab, panel }, i) => {
    panel.role = "tabpanel";
    panel.setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", () => select(i));
    tab.addEventListener("keydown", (event) => {
      let next: number;
      switch (event.key) {
        case "ArrowRight":
          next = (i + 1) % tabs.length;
          break;
        case "ArrowLeft":
          next = (i + tabs.length - 1) % tabs.length;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = tabs.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      select(next);
      tabs[next]?.tab.focus();
    });
  });
  select(0);
  list.hidden = false;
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
      large.dataset.dark = image.dataset.dark;
      large.dataset.light = image.dataset.light;
      large.alt = image.alt;
      zoom.replaceChildren(large);
      dialog.showModal();
      // Start on the subject, including right-aligned Arabic and Files on the left.
      const centre = Number(link.dataset.centre ?? image.dataset.centre);
      zoom.scrollTo(zoom.scrollWidth * centre - zoom.clientWidth / 2, 0);
    });
  }
}

const list = document.querySelector<HTMLElement>('#app [role="tablist"]');
if (list) tour(list);
const dialog = document.querySelector("#app dialog");
if (dialog instanceof HTMLDialogElement) gallery(dialog);
const player = document.querySelector<HTMLElement>("[data-film]");
if (player) film(player);
const stick = document.getElementById("stick");
if (stick) {
  ownCommand(stick);
  for (const box of stick.querySelectorAll<HTMLElement>("[data-command]")) command(box);
}

const ending = document.querySelector("[data-caret]");
if (ending) {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) {
      ending.toggleAttribute("data-awake", true);
      observer.disconnect();
    }
  });
  observer.observe(ending);
}
