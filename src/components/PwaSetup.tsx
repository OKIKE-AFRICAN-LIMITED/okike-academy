"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "okike-install-dismissed";

/**
 * Registers the service worker (production only, so it never interferes with
 * local development) and offers an "Install app" card: Chrome/Edge/Android get
 * the browser's own install prompt, iPhone/iPad users get the Share-menu steps.
 */
export function PwaSetup() {
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  const [showIos, setShowIos] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const dismissed = Number(localStorage.getItem(DISMISS_KEY) || 0) > Date.now() - 14 * 864e5;
    if (standalone || dismissed) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    const ua = navigator.userAgent;
    const isIos = /iphone|ipad|ipod/i.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
    const timer = isIos && isSafari ? window.setTimeout(() => setShowIos(true), 4000) : undefined;

    const onInstalled = () => setInstallEvent(null);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.clearTimeout(timer);
    };
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setInstallEvent(null);
    setShowIos(false);
  };

  if (!installEvent && !showIos) return null;

  return (
    <div
      role="dialog"
      aria-label="Install Okike Academy"
      className="fixed z-[70] bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:w-[360px] rounded-xl border border-[#e7e7e1] bg-white p-4 shadow-[0_12px_40px_rgba(0,0,0,0.14)]"
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="w-11 h-11 rounded-xl shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-sm">Install Okike Academy</p>
          {installEvent ? (
            <p className="mt-0.5 text-[13px] text-[#595954]">Open your courses straight from your home screen or desktop, like an app.</p>
          ) : (
            <p className="mt-0.5 text-[13px] text-[#595954]">
              Tap <Share className="inline w-3.5 h-3.5 -mt-0.5" aria-label="Share" /> then <strong>Add to Home Screen</strong>.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Not now"
          className="w-8 h-8 -mr-1 -mt-1 inline-flex items-center justify-center rounded-lg text-[#7a7a73] hover:bg-[#f2f2ec] shrink-0"
        >
          <X className="w-4 h-4" aria-hidden />
        </button>
      </div>
      {installEvent && (
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={dismiss} className="h-9 px-3.5 rounded-lg text-[13px] font-semibold hover:bg-[#f4f4ef]">
            Not now
          </button>
          <button
            type="button"
            onClick={async () => {
              await installEvent.prompt();
              await installEvent.userChoice;
              setInstallEvent(null);
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] font-semibold bg-[#e3ee32] hover:bg-[#d6e11f]"
          >
            <Download className="w-4 h-4" aria-hidden /> Install
          </button>
        </div>
      )}
    </div>
  );
}
