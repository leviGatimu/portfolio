"use client";

import { useEffect, useState } from "react";
import { GoogleTagManager } from "@next/third-parties/google";
import { projectWall } from "@/data/wall";
import { CONSENT_KEY, GTM_ID, isProductionHost, track, trackLinkClick } from "@/lib/analytics";

/** Footer's "Privacy settings" button dispatches this to reopen the choice. */
export const OPEN_CONSENT_EVENT = "analytics:open-consent";

type Consent = "granted" | "denied";

const SCROLL_MARKS = [25, 50, 75, 90];
const projectLinks = new Map(
  projectWall.flatMap((project) => (project.href ? [[project.href.replace(/\/$/, ""), project.title] as const] : [])),
);

// GTM's consent API reads the `arguments` object itself, not an array copy.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments as unknown as Record<string, unknown>);
}

function storedConsent(): Consent | null {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

/**
 * Loads GTM on the production host only (never in dev, previews or local
 * builds), with Consent Mode v2 defaulting to denied and ads always denied.
 * Analytics storage is granted only after the visitor allows it.
 */
export default function Analytics() {
  const [enabled, setEnabled] = useState(false);
  const [askConsent, setAskConsent] = useState(false);

  useEffect(() => {
    if (!isProductionHost(window.location.hostname)) return;
    const consent = storedConsent();
    gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: consent === "granted" ? "granted" : "denied",
    });
    // Mounting GTM and the banner after the consent default is pushed is the point here.
    /* eslint-disable react-hooks/set-state-in-effect */
    setEnabled(true);
    setAskConsent(consent === null);
    /* eslint-enable react-hooks/set-state-in-effect */

    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (anchor instanceof HTMLAnchorElement) trackLinkClick(anchor, projectLinks);
    };

    const reached = new Set<number>();
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        if (scrollable <= 0) return;
        const percent = (window.scrollY / scrollable) * 100;
        for (const mark of SCROLL_MARKS) {
          if (percent >= mark && !reached.has(mark)) {
            reached.add(mark);
            track("scroll_depth", { percent_scrolled: mark });
          }
        }
      });
    };

    const onOpen = () => setAskConsent(true);

    document.addEventListener("click", onClick, { capture: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(OPEN_CONSENT_EVENT, onOpen);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(OPEN_CONSENT_EVENT, onOpen);
      cancelAnimationFrame(frame);
    };
  }, []);

  const choose = (consent: Consent) => {
    try {
      localStorage.setItem(CONSENT_KEY, consent);
    } catch {
      // Private mode: the choice lasts for this visit only.
    }
    gtag("consent", "update", { analytics_storage: consent });
    setAskConsent(false);
  };

  if (!enabled) return null;

  return (
    <>
      <GoogleTagManager gtmId={GTM_ID} />
      {askConsent && (
        <div
          role="dialog"
          aria-label="Analytics consent"
          className="fixed inset-x-4 bottom-4 z-[60] max-w-sm rounded-2xl border border-border bg-surface p-5 text-sm text-fg shadow-lg md:left-6 md:right-auto"
        >
          <p className="leading-relaxed">
            May I count your visit with Google Analytics? It shows which projects people look at. No ads,
            and nothing that identifies you.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => choose("granted")}
              className="rounded-full bg-accent px-4 py-2 font-medium text-on-accent"
            >
              Allow
            </button>
            <button
              type="button"
              onClick={() => choose("denied")}
              className="rounded-full border border-border px-4 py-2 transition-colors hover:border-fg"
            >
              No thanks
            </button>
          </div>
        </div>
      )}
    </>
  );
}
