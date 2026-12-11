let transitionCounter = 0;

export function withViewTransition(kind, update) {
  const prefersReducedMotion = matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  if (!document.startViewTransition || prefersReducedMotion) {
    update();
    return null;
  }

  const rootElement = document.documentElement;
  const transitionId = ++transitionCounter;
  rootElement.dataset.vt = kind;
  const transition = document.startViewTransition(update);
  const clearTransitionMarker = () => {
    if (transitionId === transitionCounter) delete rootElement.dataset.vt;
  };
  transition.finished.then(clearTransitionMarker, clearTransitionMarker);
  return transition;
}
