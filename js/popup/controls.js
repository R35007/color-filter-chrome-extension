function formatSliderValue(slider, value) {
  const scaledValue = value * slider.scale;
  const roundedValue = Number.isInteger(scaledValue)
    ? scaledValue
    : scaledValue.toFixed(1);
  return `${roundedValue}${slider.unit}`;
}

function createSliderRow(slider, scope, settings, onInput, onCommit) {
  const row = document.createElement("div");
  row.className = "slider-row";
  row.dataset.setting = slider.key;

  const label = document.createElement("label");
  const inputId = `${scope}-${slider.key}`;
  label.htmlFor = inputId;
  label.textContent = slider.label;

  const output = document.createElement("output");
  output.htmlFor = inputId;
  output.id = `${inputId}-output`;
  output.value = formatSliderValue(slider, settings[slider.key]);

  const input = document.createElement("input");
  input.type = "range";
  input.id = inputId;
  input.name = slider.key;
  input.min = String(slider.min);
  input.max = String(slider.max);
  input.step = String(slider.step);
  input.value = String(settings[slider.key]);
  input.setAttribute("aria-describedby", output.id);
  input.setAttribute("aria-valuetext", output.value);

  input.addEventListener("input", () => {
    const value = Number(input.value);
    output.value = formatSliderValue(slider, value);
    input.setAttribute("aria-valuetext", output.value);
    onInput(slider.key, value);
  });
  input.addEventListener("change", () =>
    onCommit(slider.key, Number(input.value)),
  );
  row.append(label, output, input);
  return row;
}

function createInvertControl(scope, settings, onInput, onCommit) {
  const row = document.createElement("label");
  row.className = "switch-row";
  const label = document.createElement("span");
  label.className = "switch-label";
  label.textContent = "Invert colors";

  const input = document.createElement("input");
  input.type = "checkbox";
  input.role = "switch";
  input.name = "invert";
  input.checked = settings.invert === 1;
  input.id = `${scope}-invert`;
  input.addEventListener("input", () =>
    onInput("invert", input.checked ? 1 : 0),
  );
  input.addEventListener("change", () =>
    onCommit("invert", input.checked ? 1 : 0),
  );
  input.setAttribute("aria-label", "Invert colors");
  row.append(label, input);
  return row;
}

export function renderControls(container, scope, settings, onInput, onCommit) {
  const fragment = document.createDocumentFragment();
  const invertSlot = container
    .closest(".adjustments-fieldset")
    ?.querySelector(".invert-slot");
  if (invertSlot) {
    invertSlot.replaceChildren(
      createInvertControl(scope, settings, onInput, onCommit),
    );
  }
  for (const slider of globalThis.DMF.SLIDERS) {
    fragment.append(
      createSliderRow(slider, scope, settings, onInput, onCommit),
    );
  }
  container.replaceChildren(fragment);
}

export function updateControls(container, settings) {
  const invertInput = container
    .closest(".adjustments-fieldset")
    ?.querySelector('input[name="invert"]');
  if (invertInput) invertInput.checked = settings.invert === 1;

  for (const slider of globalThis.DMF.SLIDERS) {
    const input = container.querySelector(`input[name="${slider.key}"]`);
    if (!input || input.value === String(settings[slider.key])) continue;
    input.value = String(settings[slider.key]);
    const output = container.querySelector(`#${CSS.escape(input.id)}-output`);
    if (output) {
      output.value = formatSliderValue(slider, settings[slider.key]);
      input.setAttribute("aria-valuetext", output.value);
    }
  }
}
