/**
 * Tiny bridge to the page loader (src/components/PageLoader.tsx).
 *
 * Link clicks and back/forward are picked up automatically. Code that moves
 * to another page with router.push / router.replace calls startPageLoader()
 * first so the learner sees the OKIKE loader there too.
 */
export const PAGE_LOADER_START = "okike:page-loader-start";

export function startPageLoader() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PAGE_LOADER_START));
}
