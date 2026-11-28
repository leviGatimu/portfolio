/*
 * The one place the site talks to Google Tag Manager. Events go to `dataLayer`,
 * which exists only when GTM was loaded (production host, see
 * components/analytics/Analytics.tsx), so every call is a no-op in development.
 *
 * Never put personal data in params: no email addresses, phone numbers or
 * free text typed by visitors. Link URLs of public pages are fine.
 */

export const GTM_ID = "GTM-NDNM7QZ4";
export const PRODUCTION_HOSTS = ["levigatimu.com"];
export const CONSENT_KEY = "analytics-consent";

type LinkLocation = { link_location: string };

export interface AnalyticsEvents {
  project_click: LinkLocation & { project_name: string; link_url: string };
  github_profile_click: LinkLocation & { link_url: string };
  linkedin_profile_click: LinkLocation;
  contact_click: LinkLocation & { contact_method: "email" | "phone" };
  navigation_click: LinkLocation & { nav_target: string };
  outbound_click: LinkLocation & { link_domain: string; link_url: string };
  file_download: LinkLocation & { file_name: string; file_extension: string };
  scroll_depth: { percent_scrolled: number };
}

export type AnalyticsEventName = keyof AnalyticsEvents;

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track<E extends AnalyticsEventName>(event: E, params: AnalyticsEvents[E]) {
  if (typeof window === "undefined" || !window.dataLayer) return;
  window.dataLayer.push({ event, ...params });
}

export function isProductionHost(hostname: string) {
  return PRODUCTION_HOSTS.includes(hostname);
}

const DOWNLOAD_EXTENSIONS = /\.(pdf|docx?|zip)$/i;

/** Maps a clicked link to exactly one event, so a click is never counted twice. */
export function trackLinkClick(anchor: HTMLAnchorElement, projects: ReadonlyMap<string, string>) {
  const href = anchor.getAttribute("href") ?? "";
  const link_location =
    anchor.closest("nav") ? "nav" : anchor.closest("footer") ? "footer" : anchor.closest("section[id]")?.id ?? "page";

  if (href.startsWith("mailto:")) return track("contact_click", { contact_method: "email", link_location });
  if (href.startsWith("tel:")) return track("contact_click", { contact_method: "phone", link_location });
  if (href.startsWith("#")) return track("navigation_click", { nav_target: href.slice(1) || "top", link_location });

  let url: URL;
  try {
    url = new URL(anchor.href);
  } catch {
    return;
  }
  const link_url = `${url.origin}${url.pathname}`;

  if (DOWNLOAD_EXTENSIONS.test(url.pathname)) {
    const file_name = url.pathname.split("/").pop() ?? "";
    return track("file_download", { file_name, file_extension: file_name.split(".").pop() ?? "", link_location });
  }
  if (url.origin === window.location.origin) return;

  const project = projects.get(link_url.replace(/\/$/, ""));
  if (project) return track("project_click", { project_name: project, link_url, link_location });
  if (url.hostname === "github.com" && url.pathname.split("/").filter(Boolean).length === 1) {
    return track("github_profile_click", { link_url, link_location });
  }
  if (url.hostname.endsWith("linkedin.com") && url.pathname.startsWith("/in/")) {
    return track("linkedin_profile_click", { link_location });
  }
  track("outbound_click", { link_domain: url.hostname, link_url, link_location });
}
