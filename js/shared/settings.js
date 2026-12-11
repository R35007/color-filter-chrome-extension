(function initializeSettings(global) {
  const ID_PREFIX = "dmf-";
  const SVG_CONTAINER_ID = "dmf-svgfilters";
  const SESSION_SETTINGS_PREFIX = "dmf:temporary-page:";
  const STORAGE_KEYS = Object.freeze({
    schemaVersion: "schemaVersion",
    theme: "theme",
    global: "global",
    pages: "pages",
  });
  const MESSAGES = Object.freeze({
    getState: "dmf:get-state",
    setPage: "dmf:set-page",
    resetPage: "dmf:reset-page",
    previewPage: "dmf:preview-page",
    clearPagePreview: "dmf:clear-page-preview",
    previewGlobal: "dmf:preview-global",
    clearGlobalPreview: "dmf:clear-global-preview",
  });
  const DEFAULT_SETTINGS = Object.freeze({
    filterId: "none",
    invert: 0,
    brightness: 1,
    contrast: 1,
    saturate: 1,
    grayscale: 0,
    blur: 0,
    sepia: 0,
    hueRotate: 0,
  });
  const SLIDERS = Object.freeze([
    {
      key: "brightness",
      label: "Brightness",
      min: 0.1,
      max: 2,
      step: 0.05,
      unit: "%",
      scale: 100,
    },
    {
      key: "contrast",
      label: "Contrast",
      min: 0.1,
      max: 2,
      step: 0.05,
      unit: "%",
      scale: 100,
    },
    {
      key: "saturate",
      label: "Saturation",
      min: 0,
      max: 3,
      step: 0.05,
      unit: "%",
      scale: 100,
    },
    {
      key: "grayscale",
      label: "Grayscale",
      min: 0,
      max: 1,
      step: 0.05,
      unit: "%",
      scale: 100,
    },
    {
      key: "blur",
      label: "Blur",
      min: 0,
      max: 10,
      step: 0.5,
      unit: "px",
      scale: 1,
    },
    {
      key: "sepia",
      label: "Sepia",
      min: 0,
      max: 1,
      step: 0.05,
      unit: "%",
      scale: 100,
    },
    {
      key: "hueRotate",
      label: "Hue",
      min: 0,
      max: 360,
      step: 1,
      unit: "°",
      scale: 1,
    },
  ]);
  const FILTER_IDS = new Set(global.DMF.FILTERS.map((filter) => filter.id));
  const MESSAGE_KEYS = new Set(Object.values(MESSAGES));

  function clamp(value, minimum, maximum, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(maximum, Math.max(minimum, number));
  }

  function sanitizeSettings(input) {
    const source = input && typeof input === "object" ? input : {};
    const settings = { ...DEFAULT_SETTINGS };
    settings.filterId = FILTER_IDS.has(source.filterId)
      ? source.filterId
      : "none";
    settings.invert = Number(source.invert) === 1 ? 1 : 0;

    for (const slider of SLIDERS) {
      settings[slider.key] = clamp(
        source[slider.key],
        slider.min,
        slider.max,
        DEFAULT_SETTINGS[slider.key],
      );
    }
    return settings;
  }

  function isDefaultSettings(input) {
    const settings = sanitizeSettings(input);
    return Object.keys(DEFAULT_SETTINGS).every(
      (key) => settings[key] === DEFAULT_SETTINGS[key],
    );
  }

  function normalizePageOverride(input) {
    if (!input || typeof input !== "object") return null;
    const settings = sanitizeSettings(input);
    return isDefaultSettings(settings) ? null : settings;
  }

  function originKey(url) {
    try {
      const parsedUrl = new URL(url);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:")
        return null;
      return parsedUrl.origin;
    } catch {
      return null;
    }
  }

  function sessionSettingsKey(origin) {
    return origin ? `${SESSION_SETTINGS_PREFIX}${origin}` : null;
  }

  function resolveEffectiveSettings({
    previewPage,
    session,
    preserved,
    global: globalSettings,
    previewGlobal,
  }) {
    const pagePreview = normalizePageOverride(previewPage);
    const pageSession = normalizePageOverride(session);
    const savedPage = normalizePageOverride(preserved);
    if (pagePreview) return pagePreview;
    if (pageSession) return pageSession;
    if (savedPage) return savedPage;
    return sanitizeSettings(
      previewGlobal || globalSettings || DEFAULT_SETTINGS,
    );
  }

  global.DMF = Object.freeze({
    ...global.DMF,
    ID_PREFIX,
    SVG_CONTAINER_ID,
    SESSION_SETTINGS_PREFIX,
    STORAGE_KEYS,
    MESSAGES,
    MESSAGE_KEYS,
    DEFAULT_SETTINGS,
    SLIDERS,
    sanitizeSettings,
    isDefaultSettings,
    normalizePageOverride,
    originKey,
    sessionSettingsKey,
    resolveEffectiveSettings,
  });
})(globalThis);
