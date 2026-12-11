export function initializeTabs(onActivate) {
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = new Map(
    tabs.map((tab) => [
      tab.id,
      document.getElementById(tab.getAttribute("aria-controls")),
    ]),
  );
  let activeTabId = tabs.find(
    (tab) => tab.getAttribute("aria-selected") === "true",
  )?.id;

  function selectTab(nextTab, shouldFocus = false) {
    if (!nextTab || nextTab.id === activeTabId) return;
    activeTabId = nextTab.id;

    for (const tab of tabs) {
      const isSelected = tab.id === activeTabId;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      panels.get(tab.id).hidden = !isSelected;
    }

    onActivate(activeTabId === "tab-global" ? "global" : "page");
    if (shouldFocus) nextTab.focus();
  }

  for (const tab of tabs) {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
      const currentIndex = tabs.indexOf(tab);
      let nextIndex = currentIndex;
      if (event.key === "ArrowRight")
        nextIndex = (currentIndex + 1) % tabs.length;
      else if (event.key === "ArrowLeft")
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;
      event.preventDefault();
      selectTab(tabs[nextIndex], true);
    });
  }

  onActivate("page");
}
