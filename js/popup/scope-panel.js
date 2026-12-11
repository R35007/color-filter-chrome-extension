import { renderFilterPicker } from "./filter-picker.js";
import { renderControls } from "./controls.js";

export function renderScopePanel({
  scope,
  picker,
  controls,
  settings,
  onUpdate,
  onCommit,
}) {
  renderFilterPicker(picker, scope, settings.filterId, (filterId) => {
    onUpdate("filterId", filterId);
    onCommit("filterId", filterId);
  });
  renderControls(controls, scope, settings, onUpdate, onCommit);
}
