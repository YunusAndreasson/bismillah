const root = document.documentElement;
const system = matchMedia("(prefers-color-scheme: dark)");
const control = document.querySelector<HTMLElement>("[data-appearance]");
const menu = document.getElementById("themes");
const trigger = control?.querySelector("button");
const choices = Array.from(document.querySelectorAll<HTMLButtonElement>("#themes button"));

function apply() {
  const preference = root.dataset.theme ?? "system";
  const dark = preference === "system" ? system.matches : preference === "dark";
  const mode = dark ? "dark" : "light";
  const chrome = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (chrome) chrome.media = dark ? "all" : "not all";

  for (const button of choices) {
    button.setAttribute("aria-pressed", String(button.value === preference));
  }
  for (const template of document.querySelectorAll<HTMLTemplateElement>("template[data-photo]")) {
    if (template.dataset.photo === mode) continue;
    const photo = template.content.querySelectorAll("picture")[dark ? 1 : 0];
    if (!photo) continue;
    // Gecko speculatively downloads eager images even inside templates.
    const next = photo.cloneNode(true) as HTMLPictureElement;
    const hero = next.querySelector<HTMLImageElement>('img[fetchpriority="high"]');
    if (hero) hero.loading = "eager";
    if (template.dataset.photo) template.nextElementSibling?.replaceWith(next);
    else template.after(next);
    template.dataset.photo = mode;
  }
  for (const image of document.querySelectorAll<HTMLImageElement>("img[data-dark]")) {
    const url = image.dataset[mode];
    if (url && image.getAttribute("src") !== url) image.src = url;
  }
}

function close(restore = false) {
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  trigger?.setAttribute("aria-expanded", "false");
  if (restore) trigger?.focus({ preventScroll: true });
}

if (control && trigger && menu) {
  for (const template of document.querySelectorAll<HTMLTemplateElement>("template[data-capture]")) {
    template.replaceWith(template.content);
  }
  apply();
  system.addEventListener("change", apply);
  control.hidden = false;
  trigger.addEventListener("click", () => {
    if (!menu.hidden) return close(true);
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    menu.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
  });
  for (const [index, button] of choices.entries()) {
    button.addEventListener("click", () => {
      if (button.value === "system") delete root.dataset.theme;
      else root.dataset.theme = button.value;
      try {
        if (root.dataset.theme) localStorage.setItem("bismillah-theme", root.dataset.theme);
        else localStorage.removeItem("bismillah-theme");
      } catch {
        // Keep the choice for this page even when persistence is unavailable.
      }
      apply();
      close(true);
    });
    button.addEventListener("keydown", (event) => {
      const count = choices.length;
      const keys = new Map([
        ["ArrowDown", (index + 1) % count],
        ["ArrowUp", (index + count - 1) % count],
        ["Home", 0],
        ["End", count - 1],
      ]);
      const next = keys.get(event.key);
      if (next === undefined) return;
      event.preventDefault();
      choices[next]?.focus({ preventScroll: true });
    });
  }
  control.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close(true);
  });
  for (const event of ["pointerdown", "focusin"]) {
    document.addEventListener(event, ({ target }) => {
      if (target instanceof Node && !control.contains(target)) close();
    });
  }
}
