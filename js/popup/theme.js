import { withViewTransition } from "./vt.js";

const THEME_ORDER = ["system", "light", "dark"];
const THEME_DETAILS = {
  system: { label: "System", icon: "▧" },
  light: { label: "Light", icon: "☀" },
  dark: { label: "Dark", icon: "☾" },
};

let themeMode = "system";
let systemThemeQuery;

function getResolvedTheme(mode) {
  if (mode !== "system") return mode;
  return systemThemeQuery.matches ? "dark" : "light";
}

function updateThemeButton(button, mode) {
  const details = THEME_DETAILS[mode];
  button.querySelector("#themeIcon").textContent = details.icon;
  button.querySelector("#themeLabel").textContent = details.label;
  button.setAttribute(
    "aria-label",
    `Theme: ${details.label}. Activate to change theme.`,
  );
}

function applyTheme(mode) {
  const rootElement = document.documentElement;
  rootElement.dataset.theme = mode;
  rootElement.dataset.resolvedTheme = getResolvedTheme(mode);
}

function setRevealOrigin(button) {
  const buttonBounds = button.getBoundingClientRect();
  const centerX = buttonBounds.left + buttonBounds.width / 2;
  const centerY = buttonBounds.top + buttonBounds.height / 2;
  const farthestCorner = Math.max(
    Math.hypot(centerX, centerY),
    Math.hypot(innerWidth - centerX, centerY),
    Math.hypot(centerX, innerHeight - centerY),
    Math.hypot(innerWidth - centerX, innerHeight - centerY),
  );
  const rootElement = document.documentElement;
  rootElement.style.setProperty("--reveal-x", `${centerX}px`);
  rootElement.style.setProperty("--reveal-y", `${centerY}px`);
  rootElement.style.setProperty("--reveal-radius", `${farthestCorner}px`);
}

async function persistTheme(mode) {
  themeMode = mode;
  try {
    localStorage.setItem("dmf-theme", mode);
  } catch {
    // Storage API remains authoritative when local storage is unavailable.
  }
  await chrome.storage.local.set({ theme: mode });
}

export async function initializeTheme(button) {
  systemThemeQuery = matchMedia("(prefers-color-scheme: dark)");
  const storedValues = await chrome.storage.local.get("theme");
  const storedMode = THEME_ORDER.includes(storedValues.theme)
    ? storedValues.theme
    : "system";
  themeMode = storedMode;
  applyTheme(themeMode);
  updateThemeButton(button, themeMode);

  button.addEventListener("click", async () => {
    const currentIndex = THEME_ORDER.indexOf(themeMode);
    const nextMode = THEME_ORDER[(currentIndex + 1) % THEME_ORDER.length];
    const transition = withViewTransition("theme", () => applyTheme(nextMode));
    if (transition) {
      setRevealOrigin(button);
      transition.ready.catch(() => {});
    }
    updateThemeButton(button, nextMode);
    await persistTheme(nextMode);
  });

  systemThemeQuery.addEventListener("change", () => {
    if (themeMode !== "system") return;
    withViewTransition("theme", () => applyTheme(themeMode));
  });
}
