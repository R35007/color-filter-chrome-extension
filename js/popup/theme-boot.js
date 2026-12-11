(() => {
  let themeMode = "system";
  try {
    const cachedMode = localStorage.getItem("dmf-theme");
    if (["system", "light", "dark"].includes(cachedMode))
      themeMode = cachedMode;
  } catch {
    themeMode = "system";
  }

  const systemPrefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
  const resolvedTheme =
    themeMode === "system" ? (systemPrefersDark ? "dark" : "light") : themeMode;
  document.documentElement.dataset.theme = themeMode;
  document.documentElement.dataset.resolvedTheme = resolvedTheme;
})();
