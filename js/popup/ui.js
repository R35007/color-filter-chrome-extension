export function announce(message) {
  const liveRegion = document.getElementById("announcer");
  if (liveRegion) liveRegion.textContent = message;
}
