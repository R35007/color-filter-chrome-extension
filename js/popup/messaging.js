const CONTENT_FILES = chrome.runtime.getManifest().content_scripts[0].js;

export async function getActiveTab() {
  const [activeTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  return activeTab || null;
}

async function sendMessageToTab(tabId, message) {
  return chrome.tabs.sendMessage(tabId, message, { frameId: 0 });
}

export async function sendToActiveTab(tabId, message) {
  try {
    return await sendMessageToTab(tabId, message);
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: CONTENT_FILES,
    });
    return sendMessageToTab(tabId, message);
  }
}
