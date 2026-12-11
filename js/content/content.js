(function startContentController(global) {
  const DMF = global.DMF;
  if (
    !DMF ||
    window !== window.top ||
    document.documentElement?.localName !== "html"
  )
    return;

  const previousController = global.__dmfController;
  previousController?.dispose();

  const rootElement = document.documentElement;
  const pageOrigin = DMF.originKey(location.href);
  const originalFilter = {
    value: rootElement.style.getPropertyValue("filter"),
    priority: rootElement.style.getPropertyPriority("filter"),
  };
  const originalBackground = {
    value: rootElement.style.getPropertyValue("background-color"),
    priority: rootElement.style.getPropertyPriority("background-color"),
  };
  const parsedSvgCache = new Map();
  const sessionKey = DMF.sessionSettingsKey(pageOrigin);
  let globalSettings = { ...DMF.DEFAULT_SETTINGS };
  let preservedSettings = null;
  let sessionSettings = null;
  let previewPageSettings = null;
  let previewGlobalSettings = null;
  let lastAppliedFilter = null;
  let lastExtensionFilter = null;
  let extensionBackgroundValue = null;
  let hasBackgroundOverride = false;
  let isApplyQueued = false;
  let isDisposed = false;
  let storageReadPromise = Promise.resolve();

  function isFilterApplied() {
    return Boolean(
      lastExtensionFilter &&
      rootElement.style.getPropertyValue("filter") === lastExtensionFilter,
    );
  }

  function getAppliedSource() {
    if (
      DMF.normalizePageOverride(previewPageSettings) ||
      DMF.normalizePageOverride(sessionSettings)
    )
      return "page";
    if (DMF.normalizePageOverride(preservedSettings)) return "preserved";
    return "global";
  }

  function respondAfterApply(sendResponse, response = {}) {
    requestAnimationFrame(() => {
      sendResponse({
        ...response,
        effective: getEffectiveSettings(),
        filterApplied: isFilterApplied(),
        source: getAppliedSource(),
      });
    });
    return true;
  }

  function parseSvg(mode) {
    if (parsedSvgCache.has(mode)) return parsedSvgCache.get(mode);
    const only = mode === "minimal" ? ["none"] : null;
    const markup = DMF.buildSvgMarkup({ prefix: DMF.ID_PREFIX, only });
    const parsedDocument = new DOMParser().parseFromString(
      markup,
      "image/svg+xml",
    );
    const svgElement = parsedDocument.documentElement;
    if (
      svgElement.localName !== "svg" ||
      parsedDocument.querySelector("parsererror")
    )
      return null;
    parsedSvgCache.set(mode, svgElement);
    return svgElement;
  }

  function ensureSvg(mode) {
    const existingSvg = document.getElementById(DMF.SVG_CONTAINER_ID);
    if (existingSvg?.dataset.mode === mode) return;

    const cachedSvg = parseSvg(mode);
    if (!cachedSvg) return;
    const nextSvg = document.importNode(cachedSvg, true);
    nextSvg.setAttribute("data-mode", mode);
    nextSvg.style.position = "absolute";
    nextSvg.style.width = "0";
    nextSvg.style.height = "0";
    nextSvg.style.overflow = "hidden";
    existingSvg
      ? existingSvg.replaceWith(nextSvg)
      : rootElement.append(nextSvg);
  }

  function removeSvg() {
    document.getElementById(DMF.SVG_CONTAINER_ID)?.remove();
  }

  function setBackgroundOverride() {
    if (hasBackgroundOverride || !document.body) return;
    const htmlBackground = getComputedStyle(rootElement).backgroundColor;
    const bodyBackground = getComputedStyle(document.body).backgroundColor;
    const isTransparent = (value) =>
      value === "rgba(0, 0, 0, 0)" || value === "transparent";
    if (!isTransparent(htmlBackground) || !isTransparent(bodyBackground))
      return;
    rootElement.style.setProperty("background-color", "Canvas", "important");
    extensionBackgroundValue =
      rootElement.style.getPropertyValue("background-color");
    hasBackgroundOverride = true;
  }

  function restoreProperty(property, original) {
    if (original.value)
      rootElement.style.setProperty(
        property,
        original.value,
        original.priority,
      );
    else rootElement.style.removeProperty(property);
  }

  function clearFilter() {
    if (
      lastExtensionFilter &&
      rootElement.style.getPropertyValue("filter") === lastExtensionFilter
    ) {
      restoreProperty("filter", originalFilter);
    }
    if (
      hasBackgroundOverride &&
      rootElement.style.getPropertyValue("background-color") ===
        extensionBackgroundValue
    ) {
      restoreProperty("background-color", originalBackground);
    }
    lastAppliedFilter = null;
    lastExtensionFilter = null;
    extensionBackgroundValue = null;
    hasBackgroundOverride = false;
    removeSvg();
  }

  function getEffectiveSettings() {
    return DMF.resolveEffectiveSettings({
      previewPage: previewPageSettings,
      session: sessionSettings,
      preserved: preservedSettings,
      global: globalSettings,
      previewGlobal: previewGlobalSettings,
    });
  }

  function applyEffectiveFilter() {
    if (isDisposed) return;
    const effectiveSettings = getEffectiveSettings();
    if (DMF.isDefaultSettings(effectiveSettings)) {
      clearFilter();
      return;
    }

    const svgMode = effectiveSettings.filterId === "none" ? "minimal" : "full";
    ensureSvg(svgMode);
    setBackgroundOverride();

    const filterValue = DMF.buildFilterString(effectiveSettings);
    if (
      filterValue === lastAppliedFilter &&
      rootElement.style.getPropertyValue("filter") === lastExtensionFilter
    )
      return;
    rootElement.style.setProperty("filter", filterValue, "important");
    lastAppliedFilter = filterValue;
    lastExtensionFilter = rootElement.style.getPropertyValue("filter");
  }

  function scheduleApply() {
    if (isApplyQueued || isDisposed) return;
    isApplyQueued = true;
    requestAnimationFrame(() => {
      isApplyQueued = false;
      applyEffectiveFilter();
    });
  }

  function readStorage() {
    const temporarySettingsPromise = sessionKey
      ? chrome.storage.session.get(sessionKey).catch(() => ({}))
      : Promise.resolve({});
    storageReadPromise = Promise.all([
      chrome.storage.local.get([
        DMF.STORAGE_KEYS.global,
        DMF.STORAGE_KEYS.pages,
      ]),
      temporarySettingsPromise,
    ])
      .then(([storedValues, sessionValues]) => {
        globalSettings = DMF.sanitizeSettings(storedValues.global);
        const pageEntry = pageOrigin ? storedValues.pages?.[pageOrigin] : null;
        preservedSettings = pageEntry?.preserve
          ? DMF.normalizePageOverride(pageEntry.settings)
          : null;
        sessionSettings = DMF.normalizePageOverride(
          sessionKey ? sessionValues[sessionKey] : null,
        );
        if (sessionKey && sessionValues[sessionKey] && !sessionSettings) {
          chrome.storage.session.remove(sessionKey).catch(() => {});
        }
        scheduleApply();
      })
      .catch(() => scheduleApply());
    return storageReadPromise;
  }

  function getState() {
    return {
      origin: pageOrigin,
      canPreserve: Boolean(pageOrigin),
      session: sessionSettings,
      preserved: preservedSettings,
      global: globalSettings,
      effective: getEffectiveSettings(),
      filterApplied: isFilterApplied(),
      source: getAppliedSource(),
    };
  }

  function handleMessage(message, sender, sendResponse) {
    if (sender.id !== chrome.runtime.id || !DMF.MESSAGE_KEYS.has(message?.type))
      return false;
    switch (message.type) {
      case DMF.MESSAGES.getState:
        storageReadPromise.then(() => {
          requestAnimationFrame(() => sendResponse(getState()));
        });
        return true;
      case DMF.MESSAGES.setPage:
        sessionSettings = DMF.normalizePageOverride(message.settings);
        const hasPageOverride = Boolean(sessionSettings);
        previewPageSettings = null;
        scheduleApply();
        if (!sessionKey) {
          return respondAfterApply(sendResponse, { ok: false });
        }
        const updateSessionSettings = hasPageOverride
          ? chrome.storage.session.set({ [sessionKey]: sessionSettings })
          : chrome.storage.session.remove(sessionKey);
        updateSessionSettings
          .then(() => respondAfterApply(sendResponse, { ok: true }))
          .catch(() => respondAfterApply(sendResponse, { ok: false }));
        return true;
      case DMF.MESSAGES.resetPage:
        sessionSettings = null;
        previewPageSettings = null;
        preservedSettings = null;
        scheduleApply();
        if (!sessionKey) {
          return respondAfterApply(sendResponse, { ok: true });
        }
        chrome.storage.session
          .remove(sessionKey)
          .then(() => respondAfterApply(sendResponse, { ok: true }))
          .catch(() => respondAfterApply(sendResponse, { ok: false }));
        return true;
      case DMF.MESSAGES.previewPage:
        previewPageSettings = DMF.normalizePageOverride(message.settings);
        scheduleApply();
        return respondAfterApply(sendResponse, { ok: true });
      case DMF.MESSAGES.clearPagePreview:
        previewPageSettings = null;
        scheduleApply();
        return respondAfterApply(sendResponse, { ok: true });
      case DMF.MESSAGES.previewGlobal:
        previewGlobalSettings = DMF.sanitizeSettings(message.settings);
        scheduleApply();
        return respondAfterApply(sendResponse, { ok: true });
      case DMF.MESSAGES.clearGlobalPreview:
        previewGlobalSettings = null;
        scheduleApply();
        return respondAfterApply(sendResponse, { ok: true });
      default:
        return false;
    }
    return false;
  }

  function handleStorageChange(changes, areaName) {
    if (areaName === "session" && sessionKey && changes[sessionKey]) {
      sessionSettings = DMF.normalizePageOverride(changes[sessionKey].newValue);
      if (changes[sessionKey].newValue && !sessionSettings) {
        chrome.storage.session.remove(sessionKey).catch(() => {});
      }
      scheduleApply();
      return;
    }
    if (areaName !== "local") return;
    if (changes.global) {
      globalSettings = DMF.sanitizeSettings(changes.global.newValue);
      previewGlobalSettings = null;
    }
    if (changes.pages && pageOrigin) {
      const pageEntry = changes.pages.newValue?.[pageOrigin];
      preservedSettings = pageEntry?.preserve
        ? DMF.sanitizeSettings(pageEntry.settings)
        : null;
    }
    scheduleApply();
  }

  function handleRootMutations(records) {
    let needsApply = false;
    for (const record of records) {
      if (record.type === "attributes") {
        const currentFilter = rootElement.style.getPropertyValue("filter");
        const currentFilterPriority =
          rootElement.style.getPropertyPriority("filter");
        if (lastExtensionFilter && currentFilter !== lastExtensionFilter) {
          originalFilter.value = currentFilter;
          originalFilter.priority = currentFilterPriority;
          lastAppliedFilter = null;
          lastExtensionFilter = null;
          needsApply = true;
        } else if (
          !lastExtensionFilter &&
          (currentFilter !== originalFilter.value ||
            currentFilterPriority !== originalFilter.priority)
        ) {
          originalFilter.value = currentFilter;
          originalFilter.priority = currentFilterPriority;
        }
        const currentBackground =
          rootElement.style.getPropertyValue("background-color");
        const currentBackgroundPriority =
          rootElement.style.getPropertyPriority("background-color");
        if (
          hasBackgroundOverride &&
          currentBackground !== extensionBackgroundValue
        ) {
          originalBackground.value = currentBackground;
          originalBackground.priority = currentBackgroundPriority;
          extensionBackgroundValue = null;
          hasBackgroundOverride = false;
          needsApply = true;
        } else if (
          !hasBackgroundOverride &&
          (currentBackground !== originalBackground.value ||
            currentBackgroundPriority !== originalBackground.priority)
        ) {
          originalBackground.value = currentBackground;
          originalBackground.priority = currentBackgroundPriority;
        }
      } else if (record.type === "childList") {
        const effectiveSettings = getEffectiveSettings();
        if (
          !DMF.isDefaultSettings(effectiveSettings) &&
          !document.getElementById(DMF.SVG_CONTAINER_ID)
        ) {
          ensureSvg(effectiveSettings.filterId === "none" ? "minimal" : "full");
        }
      }
    }
    if (needsApply) scheduleApply();
  }

  const rootObserver = new MutationObserver(handleRootMutations);
  rootObserver.observe(rootElement, {
    attributes: true,
    attributeFilter: ["style"],
    childList: true,
  });
  chrome.runtime.onMessage.addListener(handleMessage);
  chrome.storage.onChanged.addListener(handleStorageChange);
  document.addEventListener("DOMContentLoaded", scheduleApply, { once: true });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) readStorage();
  });

  const controller = {
    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      rootObserver.disconnect();
      chrome.runtime.onMessage.removeListener(handleMessage);
      chrome.storage.onChanged.removeListener(handleStorageChange);
      document.removeEventListener("DOMContentLoaded", scheduleApply);
      clearFilter();
    },
  };
  global.__dmfController = controller;
  readStorage();
})(globalThis);
