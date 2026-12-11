import "../shared/filters.svg.js";
import "../shared/settings.js";
import "../shared/filter-string.js";
import { initializeTheme } from "./theme.js";
import { initializeTabs } from "./tabs.js";
import { renderScopePanel } from "./scope-panel.js";
import { updateControls } from "./controls.js";
import {
  installFilterDefinitions,
  handleFilterGridKeydown,
  renderFilterGrid,
  updateFilterPicker,
} from "./filter-picker.js";
import {
  loadSnapshot,
  writeGlobalSettings,
  writePageSettings,
  removePageSettings,
  writeSessionSettings,
  removeSessionSettings,
  createThrottledWriter,
} from "./store.js";
import { getActiveTab, sendToActiveTab } from "./messaging.js";
import { withViewTransition } from "./vt.js";
import { announce } from "./ui.js";

const DMF = globalThis.DMF;
const appliedStatus = document.getElementById("appliedStyleStatus");
const pageElements = {
  picker: document.getElementById("pageFilterPicker"),
  controls: document.getElementById("pageControls"),
  status: document.getElementById("pageStatus"),
  remember: document.getElementById("rememberPage"),
  rememberRow: document.getElementById("rememberRow"),
  expand: document.getElementById("pageExpandFilters"),
  reset: document.getElementById("resetPage"),
};
const globalElements = {
  picker: document.getElementById("globalFilterPicker"),
  controls: document.getElementById("globalControls"),
  status: document.getElementById("globalStatus"),
  reset: document.getElementById("resetGlobal"),
};
const expandedElements = {
  popup: document.querySelector(".popup"),
  header: document.querySelector(".popup-header"),
  tabs: document.querySelector('[role="tablist"]'),
  pagePanel: document.getElementById("panel-page"),
  globalPanel: document.getElementById("panel-global"),
  view: document.getElementById("filterExpandedView"),
  title: document.getElementById("expandedFilterTitle"),
  grid: document.getElementById("expandedFilterGrid"),
  back: document.getElementById("expandedFilterBack"),
  cancel: document.getElementById("expandedFilterCancel"),
  confirm: document.getElementById("expandedFilterOk"),
};

let snapshot = {
  global: { ...DMF.DEFAULT_SETTINGS },
  pages: {},
};
let activeTab = null;
let pageOrigin = null;
let pageAvailable = false;
let pagePreserved = false;
let pageSessionSettings = null;
let pageDraftSettings = { ...DMF.DEFAULT_SETTINGS };
let pageEffectiveSettings = { ...DMF.DEFAULT_SETTINGS };
let pageFilterApplied = false;
let pageAppliedSource = "global";
let isGlobalPanelRendered = false;
let pageWriter;
let globalWriter;
let pendingPreview = null;
let previewFrameId = 0;
let previewPromise = Promise.resolve();
let expandedViewState = null;
let isExpandedClosing = false;

const EXPANDED_VIEW_OPEN_MS = 190;
const EXPANDED_VIEW_CLOSE_MS = 150;

function animateExpandedView(keyframes, duration) {
  if (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    typeof expandedElements.view.animate !== "function"
  )
    return null;

  return expandedElements.view.animate(keyframes, {
    duration,
    easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    fill: "both",
  });
}

function schedulePreview(type, settings) {
  if (!activeTab?.id) return;
  pendingPreview = {
    type,
    ...(settings ? { settings: DMF.sanitizeSettings(settings) } : {}),
  };
  if (!previewFrameId) previewFrameId = requestAnimationFrame(flushPreview);
}

function flushPreview() {
  if (previewFrameId) cancelAnimationFrame(previewFrameId);
  previewFrameId = 0;
  if (!pendingPreview || !activeTab?.id) return previewPromise;
  const preview = pendingPreview;
  pendingPreview = null;
  previewPromise = sendToActiveTab(activeTab.id, {
    type: preview.type,
    ...(preview.settings ? { settings: preview.settings } : {}),
  })
    .then((response) => {
      if (response?.effective) {
        pageEffectiveSettings = DMF.sanitizeSettings(response.effective);
      }
      if (typeof response?.filterApplied === "boolean") {
        pageFilterApplied = response.filterApplied;
      }
      if (response?.source) pageAppliedSource = response.source;
      updateAppliedStyleStatus();
    })
    .catch(() => {});
  return previewPromise;
}

function closePopupOnExit(activeTabId) {
  const closePopup = () => {
    void flushPreview();
    void pageWriter?.flush();
    void globalWriter?.flush();
    window.close();
  };
  const handleTabActivated = ({ tabId }) => {
    if (tabId !== activeTabId) closePopup();
  };
  const handleTabUpdated = (tabId, changeInfo) => {
    if (
      tabId === activeTabId &&
      (changeInfo.status === "loading" || changeInfo.url)
    ) {
      closePopup();
    }
  };
  const removeListeners = () => {
    window.removeEventListener("blur", closePopup);
    chrome.tabs.onActivated.removeListener(handleTabActivated);
    chrome.tabs.onUpdated.removeListener(handleTabUpdated);
  };

  window.addEventListener("blur", closePopup);
  chrome.tabs.onActivated.addListener(handleTabActivated);
  chrome.tabs.onUpdated.addListener(handleTabUpdated);
  window.addEventListener("pagehide", removeListeners, { once: true });
}

function getSettingsForScope(scope) {
  return scope === "page" ? getPageSettingsForEdit() : snapshot.global;
}

function setNormalViewHidden(isHidden) {
  for (const element of [
    expandedElements.header,
    expandedElements.tabs,
    expandedElements.pagePanel,
    expandedElements.globalPanel,
  ]) {
    if (isHidden) {
      element.dataset.expandedPreviousHidden = String(element.hidden);
      element.hidden = true;
    } else {
      element.hidden = element.dataset.expandedPreviousHidden === "true";
      delete element.dataset.expandedPreviousHidden;
    }
  }
}

function openExpandedFilterView(scope, trigger) {
  if (expandedViewState || isExpandedClosing) return;
  if (scope === "page" && !pageAvailable) return;
  if (scope === "global") renderGlobalPanel();

  const settings = getSettingsForScope(scope);
  expandedViewState = {
    scope,
    trigger,
    originalSettings: { ...settings },
    stagedFilterId: settings.filterId,
  };
  expandedElements.title.textContent = `Choose a filter for ${scope === "page" ? "this page" : "Global"}`;
  renderFilterGrid(expandedElements.grid, settings.filterId);
  setNormalViewHidden(true);
  expandedElements.popup.classList.add("is-expanded");
  expandedElements.view.hidden = false;
  const entranceAnimation = animateExpandedView(
    [
      { opacity: 0.7, transform: "translateY(0.45rem) scale(0.985)" },
      { opacity: 1, transform: "translateY(0) scale(1)" },
    ],
    EXPANDED_VIEW_OPEN_MS,
  );
  if (entranceAnimation) {
    entranceAnimation.onfinish = () => entranceAnimation.cancel();
  }
  expandedElements.grid.scrollTop = 0;
  expandedElements.grid
    .querySelector("input:checked")
    ?.focus({ preventScroll: true });
}

function closeExpandedFilterView({ restorePreview = true, afterReturn } = {}) {
  if (!expandedViewState || isExpandedClosing) return;
  const { scope, trigger } = expandedViewState;
  if (restorePreview) {
    const clearMessage =
      scope === "page"
        ? DMF.MESSAGES.clearPagePreview
        : DMF.MESSAGES.clearGlobalPreview;
    schedulePreview(clearMessage);
    void flushPreview();
  }
  isExpandedClosing = true;
  const exitAnimation = animateExpandedView(
    [
      { opacity: 1, transform: "translateY(0) scale(1)" },
      { opacity: 0, transform: "translateY(0.3rem) scale(0.985)" },
    ],
    EXPANDED_VIEW_CLOSE_MS,
  );

  let isCloseFinalized = false;
  const finishClose = () => {
    if (isCloseFinalized) return;
    isCloseFinalized = true;
    expandedElements.view.hidden = true;
    expandedElements.popup.classList.remove("is-expanded");
    setNormalViewHidden(false);
    expandedViewState = null;
    isExpandedClosing = false;
    trigger.focus();
    afterReturn?.();
    exitAnimation?.cancel();
  };

  if (!exitAnimation) {
    finishClose();
    return;
  }
  exitAnimation.onfinish = finishClose;
  exitAnimation.oncancel = finishClose;
}

async function applyExpandedFilterSelection() {
  if (!expandedViewState) return;
  const { scope, stagedFilterId } = expandedViewState;
  expandedElements.confirm.disabled = true;

  if (scope === "page") {
    const nextSettings = {
      ...getPageSettingsForEdit(),
      filterId: stagedFilterId,
    };
    previewPageSettings(nextSettings);
    pageWriter.schedule(nextSettings);
    await flushPreview();
    await pageWriter.flush();
  } else {
    const nextSettings = { ...snapshot.global, filterId: stagedFilterId };
    previewGlobalSettings(nextSettings);
    await flushPreview();
    await commitGlobalSettings(nextSettings);
  }

  expandedElements.confirm.disabled = false;
  const compactPicker =
    scope === "page" ? pageElements.picker : globalElements.picker;
  closeExpandedFilterView({
    restorePreview: false,
    afterReturn: () => {
      updateFilterPicker(compactPicker, stagedFilterId, {
        scrollToStart: true,
      });
      compactPicker
        .querySelector("input:checked")
        ?.focus({ preventScroll: true });
    },
  });
  announce("Filter applied.");
}

function handleExpandedGridChange(event) {
  if (
    !expandedViewState ||
    !(event.target instanceof HTMLInputElement) ||
    !event.target.checked
  )
    return;
  expandedViewState.stagedFilterId = event.target.value;
  const { scope, originalSettings, stagedFilterId } = expandedViewState;
  const previewSettings = { ...originalSettings, filterId: stagedFilterId };
  const previewMessage =
    scope === "page" ? DMF.MESSAGES.previewPage : DMF.MESSAGES.previewGlobal;
  schedulePreview(previewMessage, previewSettings);
}

function handleExpandedViewKeydown(event) {
  if (event.key === "Escape") {
    event.preventDefault();
    closeExpandedFilterView();
    return;
  }
  if (event.key !== "Tab") return;

  const focusableElements = Array.from(
    expandedElements.view.querySelectorAll(
      'button:not(:disabled), input[type="radio"]:checked:not(:disabled)',
    ),
  );
  const firstElement = focusableElements[0];
  const lastElement = focusableElements.at(-1);
  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault();
    lastElement?.focus();
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault();
    firstElement?.focus();
  }
}

function setPageControlsEnabled(isEnabled) {
  pageElements.picker.querySelectorAll("input").forEach((input) => {
    input.disabled = !isEnabled;
  });
  pageElements.controls.querySelectorAll("input").forEach((input) => {
    input.disabled = !isEnabled;
  });
  document
    .getElementById("pageInvertSlot")
    .querySelectorAll("input")
    .forEach((input) => {
      input.disabled = !isEnabled;
    });
  pageElements.remember.disabled = !isEnabled || !pageOrigin;
  pageElements.expand.disabled = !isEnabled;
  pageElements.reset.disabled = !isEnabled;
}

function updateStatus() {
  if (!pageAvailable) {
    pageElements.status.textContent =
      "This page does not allow extension filters.";
    appliedStatus.hidden = true;
    setPageControlsEnabled(false);
    return;
  }

  pageElements.status.textContent = pageOrigin
    ? `${pageOrigin} · ${pageSessionSettings ? "Temporary page settings" : pagePreserved ? "Saved for this site" : "Using global settings"}`
    : "This page cannot be saved by site.";
  pageElements.remember.checked = pagePreserved;
  setPageControlsEnabled(true);
  updateAppliedStyleStatus();
  const globalOverridesPage = Boolean(pagePreserved);
  globalElements.status.textContent = globalOverridesPage
    ? "This site has its own settings, which override Global."
    : "Applies to pages without a saved page setting.";
}

function updateAppliedStyleStatus() {
  const settings = DMF.sanitizeSettings(pageEffectiveSettings);
  if (!pageAvailable || !pageFilterApplied) {
    appliedStatus.hidden = true;
    appliedStatus.removeAttribute("aria-label");
    appliedStatus.removeAttribute("title");
    return;
  }

  const activeEffects = [];
  if (settings.filterId !== "none") {
    const filter = DMF.FILTERS.find((item) => item.id === settings.filterId);
    if (filter) activeEffects.push(filter.label);
  }
  if (settings.invert === 1) activeEffects.push("Invert");
  for (const slider of DMF.SLIDERS) {
    if (settings[slider.key] === DMF.DEFAULT_SETTINGS[slider.key]) continue;
    const displayedValue =
      slider.unit === "%"
        ? `${Math.round(settings[slider.key] * slider.scale)}%`
        : `${settings[slider.key]}${slider.unit}`;
    activeEffects.push(`${slider.label} ${displayedValue}`);
  }
  if (activeEffects.length === 0) activeEffects.push("CSS filter active");

  const isPageStyle =
    pageAppliedSource === "page" || pageAppliedSource === "preserved";
  const settingsSource = isPageStyle ? "Current page" : "Global";
  const description = `${settingsSource} style active: ${activeEffects.join(", ")}`;
  appliedStatus.dataset.source = isPageStyle ? "page" : "global";
  appliedStatus.setAttribute("aria-label", description);
  appliedStatus.title = description;
  appliedStatus.hidden = false;
}

function getPageSettingsForEdit() {
  return pageDraftSettings;
}

function getInheritedPageSettings() {
  const savedPageSettings =
    pageOrigin && pagePreserved ? snapshot.pages[pageOrigin]?.settings : null;
  return (
    DMF.normalizePageOverride(savedPageSettings) ||
    DMF.sanitizeSettings(snapshot.global)
  );
}

function previewPageSettings(settings) {
  const sanitizedSettings = DMF.sanitizeSettings(settings);
  pageDraftSettings = sanitizedSettings;
  pageSessionSettings = DMF.normalizePageOverride(sanitizedSettings);
  pageEffectiveSettings = pageSessionSettings || getInheritedPageSettings();
  schedulePreview(DMF.MESSAGES.setPage, sanitizedSettings);
  updateStatus();
}

async function persistPageSettings(settings) {
  if (!pageOrigin || !pagePreserved) return;
  snapshot.pages = await writePageSettings(
    snapshot.pages,
    pageOrigin,
    DMF.sanitizeSettings(settings),
  );
}

function previewGlobalSettings(settings) {
  snapshot.global = DMF.sanitizeSettings(settings);
  if (isGlobalPanelRendered)
    updateControls(globalElements.controls, snapshot.global);
  schedulePreview(DMF.MESSAGES.previewGlobal, snapshot.global);
}

function refreshPagePanel() {
  if (!pageAvailable) return;
  updateControls(pageElements.controls, pageDraftSettings);
  updateFilterPicker(pageElements.picker, pageDraftSettings.filterId);
  updateStatus();
}

function refreshGlobalPanel() {
  if (!isGlobalPanelRendered) renderGlobalPanel();
  updateControls(globalElements.controls, snapshot.global);
  updateFilterPicker(globalElements.picker, snapshot.global.filterId);
}

async function commitGlobalSettings(settings) {
  snapshot.global = DMF.sanitizeSettings(settings);
  globalWriter.schedule(snapshot.global);
  await globalWriter.flush();
  announce("Global settings saved.");
}

async function commitPageSettings(settings) {
  const sanitizedSettings = DMF.sanitizeSettings(settings);
  if (DMF.isDefaultSettings(sanitizedSettings)) {
    await removeSessionSettings(DMF.sessionSettingsKey(pageOrigin));
    if (pageOrigin && snapshot.pages[pageOrigin]) {
      snapshot.pages = await removePageSettings(snapshot.pages, pageOrigin);
    }
    pageSessionSettings = null;
    pageDraftSettings = { ...DMF.DEFAULT_SETTINGS };
    pagePreserved = false;
    pageEffectiveSettings = getInheritedPageSettings();
    updateControls(pageElements.controls, pageDraftSettings);
    updateFilterPicker(pageElements.picker, pageDraftSettings.filterId);
    updateStatus();
    announce("Page override cleared; Global settings are active.");
    return;
  }

  pageDraftSettings = sanitizedSettings;
  pageSessionSettings = DMF.normalizePageOverride(sanitizedSettings);
  pageEffectiveSettings = pageSessionSettings || getInheritedPageSettings();
  await writeSessionSettings(
    DMF.sessionSettingsKey(pageOrigin),
    sanitizedSettings,
  );
  await persistPageSettings(sanitizedSettings);
  announce(
    pagePreserved
      ? "Page settings saved for this site."
      : "Page settings updated for this tab.",
  );
}

function createUpdatedSettings(settings, key, value) {
  const nextSettings = { ...settings, [key]: value };
  if (key === "invert" && value === 1) nextSettings.hueRotate = 180;
  return nextSettings;
}

function handlePageUpdate(key, value) {
  const nextSettings = createUpdatedSettings(
    getPageSettingsForEdit(),
    key,
    value,
  );
  previewPageSettings(nextSettings);
  if (key === "invert" && value === 1) {
    updateControls(pageElements.controls, nextSettings);
  }
  pageWriter.schedule(nextSettings);
}

function handleGlobalUpdate(key, value) {
  const nextSettings = createUpdatedSettings(snapshot.global, key, value);
  previewGlobalSettings(nextSettings);
  globalWriter.schedule(nextSettings);
}

function renderPagePanel(settings) {
  renderScopePanel({
    scope: "page",
    picker: pageElements.picker,
    controls: pageElements.controls,
    settings,
    onUpdate: handlePageUpdate,
    onCommit: async () => {
      await flushPreview();
      await pageWriter.flush();
    },
  });
  setPageControlsEnabled(pageAvailable);
}

function renderGlobalPanel() {
  if (isGlobalPanelRendered) return;
  renderScopePanel({
    scope: "global",
    picker: globalElements.picker,
    controls: globalElements.controls,
    settings: snapshot.global,
    onUpdate: handleGlobalUpdate,
    onCommit: async (key, value) => {
      const nextSettings = { ...snapshot.global, [key]: value };
      await commitGlobalSettings(nextSettings);
    },
  });
  isGlobalPanelRendered = true;
}

async function handleRememberChange() {
  if (!pageOrigin) return;
  await pageWriter.flush();
  const currentSettings = getPageSettingsForEdit();
  const shouldRemember = pageElements.remember.checked;
  if (shouldRemember && !DMF.isDefaultSettings(currentSettings)) {
    snapshot.pages = await writePageSettings(
      snapshot.pages,
      pageOrigin,
      currentSettings,
    );
    pagePreserved = true;
    pageSessionSettings = null;
    pageEffectiveSettings = DMF.sanitizeSettings(currentSettings);
    await removeSessionSettings(DMF.sessionSettingsKey(pageOrigin));
  } else {
    pageElements.remember.checked = false;
    pagePreserved = false;
    snapshot.pages = await removePageSettings(snapshot.pages, pageOrigin);
    pageSessionSettings = DMF.normalizePageOverride(currentSettings);
    pageEffectiveSettings = pageSessionSettings || getInheritedPageSettings();
    const response = pageSessionSettings
      ? await sendToActiveTab(activeTab.id, {
          type: DMF.MESSAGES.setPage,
          settings: pageSessionSettings,
        })
      : await sendToActiveTab(activeTab.id, {
          type: DMF.MESSAGES.resetPage,
        });
    if (typeof response?.filterApplied === "boolean") {
      pageFilterApplied = response.filterApplied;
    }
    if (response?.source) pageAppliedSource = response.source;
    if (response?.effective) {
      pageEffectiveSettings = DMF.sanitizeSettings(response.effective);
    }
  }
  pageDraftSettings = DMF.sanitizeSettings(currentSettings);
  updateControls(pageElements.controls, pageDraftSettings);
  updateFilterPicker(pageElements.picker, pageDraftSettings.filterId);
  updateStatus();
  announce(
    pagePreserved
      ? "Settings will be remembered for this site."
      : "Saved settings removed for this site.",
  );
}

async function resetPage() {
  if (!pageAvailable) return;
  await flushPreview();
  await pageWriter.flush();
  withViewTransition("reset", () => {
    pageSessionSettings = null;
    pageDraftSettings = { ...DMF.DEFAULT_SETTINGS };
    pagePreserved = false;
    pageEffectiveSettings = getInheritedPageSettings();
    renderPagePanel(pageDraftSettings);
  });
  if (pageOrigin) {
    snapshot.pages = await removePageSettings(snapshot.pages, pageOrigin);
    await removeSessionSettings(DMF.sessionSettingsKey(pageOrigin));
  }
  const response = await sendToActiveTab(activeTab.id, {
    type: DMF.MESSAGES.resetPage,
  });
  if (typeof response?.filterApplied === "boolean") {
    pageFilterApplied = response.filterApplied;
  }
  if (response?.source) pageAppliedSource = response.source;
  if (response?.effective) {
    pageEffectiveSettings = DMF.sanitizeSettings(response.effective);
  }
  updateStatus();
  announce("Page settings reset.");
}

async function resetGlobal() {
  snapshot.global = { ...DMF.DEFAULT_SETTINGS };
  previewGlobalSettings(snapshot.global);
  renderGlobalPanel();
  renderScopePanel({
    scope: "global",
    picker: globalElements.picker,
    controls: globalElements.controls,
    settings: snapshot.global,
    onUpdate: handleGlobalUpdate,
    onCommit: handleGlobalUpdate,
  });
  globalWriter.schedule(snapshot.global);
  await commitGlobalSettings(snapshot.global);
  announce("Global settings reset.");
}

async function initializePopup() {
  await initializeTheme(document.getElementById("themeButton"));
  installFilterDefinitions(document.getElementById("filterDefinitions"));

  [snapshot, activeTab] = await Promise.all([loadSnapshot(), getActiveTab()]);
  if (activeTab?.id) closePopupOnExit(activeTab.id);
  snapshot.global = DMF.sanitizeSettings(snapshot.global);
  snapshot.pages ||= {};
  globalWriter = createThrottledWriter(writeGlobalSettings);
  pageWriter = createThrottledWriter(commitPageSettings);

  if (activeTab?.id) {
    try {
      const pageState = await sendToActiveTab(activeTab.id, {
        type: DMF.MESSAGES.getState,
      });
      pageAvailable = Boolean(pageState);
      pageOrigin = pageState?.origin || null;
      const savedPage = pageOrigin ? snapshot.pages[pageOrigin] : null;
      pagePreserved = Boolean(
        savedPage?.preserve && DMF.normalizePageOverride(savedPage.settings),
      );
      pageSessionSettings = DMF.normalizePageOverride(pageState?.session);
      pageDraftSettings =
        pageSessionSettings ||
        (pagePreserved
          ? DMF.normalizePageOverride(savedPage.settings)
          : { ...DMF.DEFAULT_SETTINGS });
      pageFilterApplied = Boolean(pageState.filterApplied);
      pageAppliedSource = pageState.source || "global";
      pageEffectiveSettings = DMF.sanitizeSettings(
        pageState.effective ||
          (pagePreserved ? savedPage.settings : snapshot.global),
      );
    } catch {
      pageAvailable = false;
      pageFilterApplied = false;
      pageAppliedSource = "global";
      pageDraftSettings = { ...DMF.DEFAULT_SETTINGS };
      pageEffectiveSettings = snapshot.global;
    }
  }

  renderPagePanel(pageDraftSettings);
  updateStatus();
  pageElements.remember.addEventListener("change", handleRememberChange);
  pageElements.reset.addEventListener("click", resetPage);
  globalElements.reset.addEventListener("click", resetGlobal);
  document
    .getElementById("pageExpandFilters")
    .addEventListener("click", (event) => {
      openExpandedFilterView("page", event.currentTarget);
    });
  document
    .getElementById("globalExpandFilters")
    .addEventListener("click", (event) => {
      openExpandedFilterView("global", event.currentTarget);
    });
  expandedElements.grid.addEventListener("change", handleExpandedGridChange);
  expandedElements.back.addEventListener("click", closeExpandedFilterView);
  expandedElements.cancel.addEventListener("click", closeExpandedFilterView);
  expandedElements.confirm.addEventListener("click", () => {
    applyExpandedFilterSelection().catch(() => {
      expandedElements.confirm.disabled = false;
      announce("Could not apply the selected filter.");
    });
  });
  expandedElements.view.addEventListener("keydown", handleExpandedViewKeydown);
  expandedElements.grid.addEventListener("keydown", handleFilterGridKeydown);
  initializeTabs((scope) => {
    if (scope === "global") refreshGlobalPanel();
    else refreshPagePanel();
  });
}

initializePopup().catch((error) => {
  document.getElementById("pageStatus").textContent =
    "Unable to load filter settings.";
  announce(error.message || "Unable to load filter settings.");
});
