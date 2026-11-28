import type { MetadataRoute } from "next";
import { site } from "@/data/site";

/* Nothing on the site is private, and crawlers need /_next/ for CSS, JS and images. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
