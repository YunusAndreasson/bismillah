// Blocking, same-origin and before the stylesheet, so a saved choice paints first.
try {
  const choice = localStorage.getItem("bismillah-theme");
  if (choice === "light" || choice === "dark") document.documentElement.dataset.theme = choice;
} catch {
  // Storage may be disabled. CSS still follows the system.
}
const themeColor = document.querySelector('meta[name="theme-color"]');
const savedTheme = document.documentElement.dataset.theme;
if (themeColor && savedTheme) {
  themeColor.setAttribute("media", savedTheme === "dark" ? "all" : "not all");
}
