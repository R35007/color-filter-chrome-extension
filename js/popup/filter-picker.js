const FILTER_PREVIEW_URL = chrome.runtime.getURL(
  "assets/thumbs/placeholder.svg",
);

function scrollSelectedOptionToStart(container) {
  const selectedOption = container
    .querySelector("input:checked")
    ?.closest(".filter-option");
  if (!selectedOption) return;

  const containerBounds = container.getBoundingClientRect();
  const optionBounds = selectedOption.getBoundingClientRect();
  const containerPadding =
    Number.parseFloat(getComputedStyle(container).paddingLeft) || 0;
  container.scrollLeft +=
    optionBounds.left - containerBounds.left - containerPadding;
}

export function installFilterDefinitions(container) {
  const markup = globalThis.DMF.buildSvgMarkup();
  const parsedSvg = new DOMParser().parseFromString(
    markup,
    "image/svg+xml",
  ).documentElement;
  parsedSvg.style.position = "absolute";
  parsedSvg.style.width = "0";
  parsedSvg.style.height = "0";
  parsedSvg.style.overflow = "hidden";
  container.replaceChildren(parsedSvg);
}

function createFilterOption(filter, groupName, selectedId) {
  const option = document.createElement("div");
  option.className = "filter-option";

  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = groupName;
  radio.id = `${groupName}-${filter.id}`;
  radio.value = filter.id;
  radio.checked = filter.id === selectedId;

  const card = document.createElement("label");
  card.className = "filter-card";
  card.htmlFor = radio.id;

  const preview = document.createElement("img");
  preview.src = filter.thumb || FILTER_PREVIEW_URL;
  preview.alt = "";
  preview.loading = "lazy";
  preview.decoding = "async";
  if (!filter.thumb && filter.id !== "none") {
    preview.style.filter = `url("#${globalThis.DMF.ID_PREFIX}${filter.id}")`;
  }

  const name = document.createElement("span");
  name.className = "filter-name";
  name.textContent = filter.label;
  if (filter.heavy) {
    const badge = document.createElement("span");
    badge.className = "heavy-tag";
    badge.textContent = "Heavy";
    name.append(badge);
  }

  card.append(preview, name);
  option.append(radio, card);
  return option;
}

export function renderFilterPicker(container, scope, selectedId, onSelect) {
  let activeFilterId = selectedId;
  const fragment = document.createDocumentFragment();
  for (const filter of globalThis.DMF.FILTERS) {
    fragment.append(createFilterOption(filter, `${scope}-filter`, selectedId));
  }
  container.replaceChildren(fragment);

  if (container.filterChangeHandler) {
    container.removeEventListener("change", container.filterChangeHandler);
  }
  if (container.filterWheelHandler) {
    container.removeEventListener("wheel", container.filterWheelHandler);
  }
  if (container.filterKeyHandler) {
    container.removeEventListener("keydown", container.filterKeyHandler);
  }
  container.filterChangeHandler = (event) => {
    const radio = event.target;
    if (
      !(radio instanceof HTMLInputElement) ||
      !radio.checked ||
      radio.value === activeFilterId
    )
      return;
    activeFilterId = radio.value;
    onSelect(activeFilterId);
  };
  container.addEventListener("change", container.filterChangeHandler);
  container.filterKeyHandler = (event) => {
    if (event.key !== "Enter") return;
    const radio = event.target;
    if (!(radio instanceof HTMLInputElement) || radio.checked) return;
    event.preventDefault();
    radio.checked = true;
    radio.dispatchEvent(new Event("change", { bubbles: true }));
  };
  container.addEventListener("keydown", container.filterKeyHandler);
  container.filterWheelHandler = (event) => {
    if (
      Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
      container.scrollWidth <= container.clientWidth
    )
      return;
    event.preventDefault();
    container.scrollLeft += event.deltaY;
  };
  container.addEventListener("wheel", container.filterWheelHandler, {
    passive: false,
  });
  container.setFilterSelection = (filterId, scrollToStart = false) => {
    activeFilterId = filterId;
    const selectedRadio = container.querySelector(
      `input[value="${CSS.escape(filterId)}"]`,
    );
    if (selectedRadio) selectedRadio.checked = true;
    if (scrollToStart) scrollSelectedOptionToStart(container);
  };

  scrollSelectedOptionToStart(container);
}

export function renderFilterGrid(container, selectedId) {
  const fragment = document.createDocumentFragment();
  for (const filter of globalThis.DMF.FILTERS) {
    fragment.append(createFilterOption(filter, "expanded-filter", selectedId));
  }
  container.replaceChildren(fragment);
}

export function handleFilterGridKeydown(event) {
  if (event.key !== "Enter") return;
  const radio = event.target;
  if (!(radio instanceof HTMLInputElement) || radio.checked) return;
  event.preventDefault();
  radio.checked = true;
  radio.dispatchEvent(new Event("change", { bubbles: true }));
}

export function updateFilterPicker(
  container,
  selectedId,
  { scrollToStart = false } = {},
) {
  if (typeof container.setFilterSelection === "function") {
    container.setFilterSelection(selectedId, scrollToStart);
    return;
  }
  const selectedRadio = container.querySelector(
    `input[value="${CSS.escape(selectedId)}"]`,
  );
  if (selectedRadio) {
    selectedRadio.checked = true;
    if (scrollToStart) scrollSelectedOptionToStart(container);
  }
}
