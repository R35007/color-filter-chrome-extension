const COMMIT_DELAY_MS = 150;

export async function loadSnapshot() {
  return chrome.storage.local.get([
    "schemaVersion",
    "theme",
    "global",
    "pages",
  ]);
}

export async function writeGlobalSettings(settings) {
  await chrome.storage.local.set({ global: settings, schemaVersion: 1 });
}

export async function writeSessionSettings(key, settings) {
  if (key) await chrome.storage.session.set({ [key]: settings });
}

export async function removeSessionSettings(key) {
  if (key) await chrome.storage.session.remove(key);
}

export async function writePageSettings(pages, origin, settings) {
  const nextPages = {
    ...pages,
    [origin]: { preserve: true, settings, updatedAt: Date.now() },
  };
  await chrome.storage.local.set({ pages: nextPages, schemaVersion: 1 });
  return nextPages;
}

export async function removePageSettings(pages, origin) {
  const nextPages = { ...pages };
  delete nextPages[origin];
  await chrome.storage.local.set({ pages: nextPages, schemaVersion: 1 });
  return nextPages;
}

export function createThrottledWriter(write) {
  let timerId = 0;
  let pendingValue;
  let writeQueue = Promise.resolve();

  function flush() {
    if (timerId) clearTimeout(timerId);
    timerId = 0;
    if (pendingValue === undefined) return writeQueue;
    const value = pendingValue;
    pendingValue = undefined;
    writeQueue = writeQueue.then(() => write(value));
    return writeQueue;
  }

  function schedule(value) {
    pendingValue = value;
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(flush, COMMIT_DELAY_MS);
  }

  return { schedule, flush };
}
