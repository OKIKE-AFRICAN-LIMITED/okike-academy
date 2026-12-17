"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { PAGE_LOADER_START } from "@/lib/page-loader";

/**
 * The OKIKE page loader.
 *
 * When a learner moves to another page (a link click, back/forward, or code
 * that calls startPageLoader()), a thin bar runs across the top and, if the
 * page takes more than a moment, the OKIKE mark appears in the middle of the
 * screen with its rings turning. It goes away as soon as the new page is in.
 *
 * Nothing is held back on purpose: fast pages never show the mark, and once
 * the mark is up it stays only long enough not to flicker.
 */

// Wait this long before showing anything, so instant pages stay calm.
const BAR_DELAY_MS = 80;
// Show the logo only when a page takes longer than this.
const MARK_DELAY_MS = 180;
// Once the logo is up, keep it at least this long so it doesn't blink.
const MARK_MIN_VISIBLE_MS = 350;
// Fade-out length; matches the CSS.
const EXIT_MS = 260;
// Give up if a page never arrives (offline, or a link that was cancelled).
const SAFETY_MS = 10_000;

type Phase = "idle" | "waiting" | "bar" | "mark" | "exit";

function isPlainLeftClick(e: MouseEvent) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/** Returns true when clicking this link moves to another page of this site. */
function leadsToAnotherPage(a: HTMLAnchorElement) {
  if (a.hasAttribute("download") || a.dataset.noLoader !== undefined) return false;
  const target = a.getAttribute("target");
  if (target && target !== "_self") return false;
  const href = a.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;

  let url: URL;
  try {
    url = new URL(a.href, window.location.href);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.origin !== window.location.origin) return false;
  // API routes are files and data, not pages.
  if (url.pathname.startsWith("/api/")) return false;
  // Same page (or only a #section on it): nothing to load.
  return url.pathname !== window.location.pathname || url.search !== window.location.search;
}

export function PageLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;

  const [phase, setPhase] = useState<Phase>("idle");
  const [grow, setGrow] = useState(false);
  const [withMark, setWithMark] = useState(false);
  const phaseRef = useRef<Phase>("idle");
  const timers = useRef<number[]>([]);
  const markShownAt = useRef(0);
  const routeAtStart = useRef(routeKey);
  const currentRoute = useRef(routeKey);

  const set = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const finish = useCallback(() => {
    const p = phaseRef.current;
    if (p === "idle" || p === "exit") return;
    clearTimers();
    if (p === "waiting") {
      // The page arrived before anything showed. Stay invisible.
      set("idle");
      return;
    }
    const wait = p === "mark" ? Math.max(0, MARK_MIN_VISIBLE_MS - (Date.now() - markShownAt.current)) : 0;
    later(() => {
      set("exit");
      later(() => {
        set("idle");
        setGrow(false);
      }, EXIT_MS);
    }, wait);
  }, [clearTimers, later, set]);

  const start = useCallback(() => {
    const p = phaseRef.current;
    if (p === "waiting" || p === "bar" || p === "mark") return;
    clearTimers();
    setGrow(false);
    setWithMark(false);
    routeAtStart.current = currentRoute.current;
    set("waiting");
    later(() => {
      if (phaseRef.current !== "waiting") return;
      set("bar");
      // Let the bar paint at zero first, then let it creep forward.
      requestAnimationFrame(() => requestAnimationFrame(() => setGrow(true)));
    }, BAR_DELAY_MS);
    later(() => {
      if (phaseRef.current !== "bar") return;
      markShownAt.current = Date.now();
      setWithMark(true);
      set("mark");
    }, MARK_DELAY_MS);
    later(finish, SAFETY_MS);
  }, [clearTimers, finish, later, set]);

  // The new page is in: the route changed since the loader started.
  useEffect(() => {
    currentRoute.current = routeKey;
    if (routeKey !== routeAtStart.current) finish();
  }, [routeKey, finish]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (!isPlainLeftClick(e)) return;
      const el = e.target instanceof Element ? e.target.closest("a") : null;
      if (el instanceof HTMLAnchorElement && leadsToAnotherPage(el)) start();
    }
    function onPageShow(e: PageTransitionEvent) {
      // Coming back to a page the browser kept in memory: clear any leftover loader.
      if (e.persisted) {
        clearTimers();
        set("idle");
        setGrow(false);
      }
    }
    // Capture phase, so the loader starts even if the link's own handler stops the event.
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", start);
    window.addEventListener(PAGE_LOADER_START, start);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", start);
      window.removeEventListener(PAGE_LOADER_START, start);
      window.removeEventListener("pageshow", onPageShow);
      clearTimers();
    };
  }, [start, clearTimers, set]);

  if (phase === "idle" || phase === "waiting") return null;

  const exiting = phase === "exit";
  const showMark = phase === "mark" || (exiting && withMark);

  return (
    <>
      <div
        className={`okl-bar${grow ? " is-growing" : ""}${exiting ? " is-done" : ""}`}
        aria-hidden
      />
      {showMark && (
        <div className={`okl-overlay${exiting ? " is-leaving" : ""}`} role="status" aria-live="polite">
          <div className="okl-mark" aria-hidden>
            <span className="okl-ring okl-outer" />
            <span className="okl-ring okl-inner" />
            <span className="okl-dot" />
          </div>
          <span className="sr-only">Loading page</span>
        </div>
      )}
    </>
  );
}
