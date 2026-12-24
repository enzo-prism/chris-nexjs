/** Room to keep above the phone action bar. */
const BOTTOM_GUTTER_PX = 96;

/**
 * Bring the focused element into view when it sits off screen or under the
 * sticky header. Safari's own focus scrolling stops as soon as one pixel of the
 * field shows, which can leave the first invalid field hidden.
 */
export function revealFocused(): void {
  const element = document.activeElement;
  if (!(element instanceof HTMLElement) || element === document.body) return;

  const { top, bottom } = element.getBoundingClientRect();
  const headerBottom =
    document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  if (top >= headerBottom + 16 && bottom <= window.innerHeight - BOTTOM_GUTTER_PX) {
    return;
  }
  element.scrollIntoView({ block: "center", behavior: "instant" });
}
