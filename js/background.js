const CONTENT_FILES = [
  "js/shared/filters.svg.js",
  "js/shared/settings.js",
  "js/shared/filter-string.js",
  "js/content/content.js",
];

const sessionStorageAccess = chrome.storage.session
  .setAccessLevel({ accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS" })
  .catch((error) => {
    console.warn("Temporary page settings are unavailable:", error.message);
  });

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local
    .get(["schemaVersion", "global", "pages", "theme"])
    .then((storedValues) => {
      const initialValues = {};
      if (storedValues.schemaVersion !== 1) initialValues.schemaVersion = 1;
      if (!storedValues.global) {
        initialValues.global = {
          filterId: "none",
          invert: 0,
          brightness: 1,
          contrast: 1,
          saturate: 1,
          grayscale: 0,
          blur: 0,
          sepia: 0,
          hueRotate: 0,
        };
      }
      if (!storedValues.pages) initialValues.pages = {};
      if (!storedValues.theme) initialValues.theme = "system";
      return Object.keys(initialValues).length
        ? chrome.storage.local.set(initialValues)
        : undefined;
    })
    .then(() => sessionStorageAccess)
    .then(injectIntoOpenTabs)
    .catch((error) =>
      console.debug("Extension setup was incomplete:", error.message),
    );
});

async function injectIntoOpenTabs() {
  const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
  await Promise.all(
    tabs.map(async (tab) => {
      if (!tab.id) return;
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: CONTENT_FILES,
        });
      } catch (error) {
        console.debug(`Skipped tab ${tab.id}:`, error.message);
      }
    }),
  );
}
