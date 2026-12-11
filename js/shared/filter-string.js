(function initializeFilterString(global) {
  function buildFilterString(input) {
    const settings = global.DMF.sanitizeSettings(input);
    return [
      `url("#${global.DMF.ID_PREFIX}${settings.filterId}")`,
      `invert(${settings.invert})`,
      `brightness(${settings.brightness})`,
      `contrast(${settings.contrast})`,
      `saturate(${settings.saturate})`,
      `grayscale(${settings.grayscale})`,
      `blur(${settings.blur}px)`,
      `sepia(${settings.sepia})`,
      `hue-rotate(${settings.hueRotate}deg)`,
    ].join(" ");
  }

  global.DMF = Object.freeze({ ...global.DMF, buildFilterString });
})(globalThis);
