# SEO, analytics and search presence

What the site does for search engines and analytics, what you still have to set up in Google's dashboards, and what to do off the site.

## What's in the code

| Piece | Where | Notes |
|---|---|---|
| Title, description, canonical, Open Graph, X card, robots | `src/app/layout.tsx`, text in `src/lib/seo.ts` | Base URL `https://levigatimu.com`. Title: "Levi Gatimu \| Full-Stack Software Developer in Kigali, Rwanda". |
| Structured data (JSON-LD) | `src/lib/seo.ts`, rendered in `src/app/page.tsx` | `Person` (`https://levigatimu.com/#person`), `WebSite`, `ProfilePage` with the 12 projects as `CreativeWork`. All of it comes from the site's own data files. |
| Sharing image | `src/app/opengraph-image.tsx` | 1200×630, drawn once at build time. |
| `robots.txt`, `sitemap.xml` | `src/app/robots.ts`, `src/app/sitemap.ts` | The sitemap lists the one real page plus its images. `#sections` aren't pages, so they stay out. |
| www → apex | `next.config.ts` | `www.levigatimu.com/*` redirects permanently to `levigatimu.com/*`. |
| Heading | `src/components/sections/Hero.tsx` | The H1 now contains "Levi Gatimu, Software Developer" as text, not just decorative letters. |
| GTM and consent | `src/components/analytics/Analytics.tsx` | See below. |
| Event tracking | `src/lib/analytics.ts` | One typed `track()` plus one click listener for the whole page. |

**Structured data facts used.** Name, "Levi" as alternate name, Software Developer, Kigali (city only), GitHub, LinkedIn, skills from the Tech Stack section, and works for Malhot Technologies. Projects marked "built with…" credit you as `contributor`, the rest as `creator`. Nothing else is claimed. If you want NGA Coding Academy or other affiliations listed, tell me the exact, public wording first.

**Checking it:** paste `https://levigatimu.com` into https://search.google.com/test/rich-results and https://validator.schema.org. `Person` and `ProfilePage` should show with no errors. Google offers no rich result for `CreativeWork`; those entries are there to connect the projects to you.

## Google Tag Manager and GA4

### How it loads

- **GTM ID vs GA4 ID.** `GTM-NDNM7QZ4` is the Tag Manager container. GA4 has its own measurement ID (`G-XXXXXXX`), which goes **inside GTM**, not in the code.
- **The snippet Google gave you won't work as-is.** It mixes GTM's script URL with a `gtag('js')` call, which belongs to the GA4 snippet, and it never pushes `gtm.start`. The site uses the official `@next/third-parties` `GoogleTagManager` component instead, which loads after the page is interactive, so nothing blocks rendering.
- **Production only.** GTM loads only when the hostname is `levigatimu.com`. Local dev, `next start` on your machine and the CI build never load it.
- **Consent Mode v2.** Before GTM loads, consent defaults to denied for everything. Ads storage is always denied. Analytics storage becomes granted only when a visitor clicks **Allow** in the small banner. The choice is saved in `localStorage`, and the footer's **Privacy settings** button reopens it.
- **No personal data.** Events never include email addresses, phone numbers or anything a visitor typed. Contact clicks send only `email` or `phone`.

### Set up in the GTM dashboard (tagmanager.google.com)

1. **GA4:** create a GA4 property and web stream for `https://levigatimu.com` at analytics.google.com, and copy its measurement ID (`G-…`).
2. **Google tag:** in GTM, add **Tags → New → Google tag** with the `G-` ID, triggered on **Initialization – All Pages**. That sends one `page_view` per page load.
3. **Consent:** go to **Admin → Container settings** and enable **Consent overview**. On the Google tag and every GA4 event tag, set **Additional consent checks → Require `analytics_storage`**. With that, nothing fires until the visitor clicks Allow. Without it you get Consent Mode's cookieless pings.
4. **Avoid double counting.** In GA4, go to **Admin → Data streams → (stream) → Enhanced measurement** and turn off **Scrolls** and **Outbound clicks**, because the site sends its own. Also turn off **Page changes based on browser history events**: the site is one page, and section links aren't page views.
5. **Variables:** create Data Layer Variables for `project_name`, `link_url`, `link_domain`, `link_location`, `contact_method`, `nav_target`, `file_name`, `file_extension` and `percent_scrolled`.
6. **Events:** for each event below, create a **Custom Event** trigger with that exact event name and a **GA4 Event** tag. Set the tag's event name to `{{Event}}` and pass the listed parameters.
7. **GA4 dimensions:** in GA4, go to **Admin → Custom definitions** and register each parameter as an event-scoped custom dimension. `percent_scrolled` can be a metric.
8. **Key events:** mark `contact_click`, `linkedin_profile_click` and `github_profile_click` as key events.
9. **Test and publish:** test with GTM **Preview** on `https://levigatimu.com` (click Allow first), then **Submit → Publish**.

| Event | Fires when | Parameters |
|---|---|---|
| `project_click` | A link to one of the projects on the rail | `project_name`, `link_url`, `link_location` |
| `github_profile_click` | A link to github.com/leviGatimu | `link_url`, `link_location` |
| `linkedin_profile_click` | A link to your LinkedIn profile | `link_location` |
| `contact_click` | An email or phone link | `contact_method` (`email` or `phone`), `link_location` |
| `navigation_click` | A link to a page section (`#work`, `#contact`, …) | `nav_target`, `link_location` |
| `outbound_click` | Any other external link | `link_domain`, `link_url`, `link_location` |
| `file_download` | A link to a .pdf, .doc(x) or .zip file. There's no CV link on the site yet; this works as soon as one exists. | `file_name`, `file_extension`, `link_location` |
| `scroll_depth` | Once each at 25, 50, 75 and 90% of the page | `percent_scrolled` |

`link_location` is `nav`, `footer`, or the id of the section the link sits in (`work`, `contact`, …). To add a new event, add it to `AnalyticsEvents` in `src/lib/analytics.ts` (TypeScript then enforces its parameters), call `track()`, and add the GTM trigger and tag.

## Google Search Console

1. Go to https://search.google.com/search-console → **Add property → Domain** and enter `levigatimu.com`. This covers https, http and www.
2. Google shows a TXT record, `google-site-verification=…`. Copy it exactly; it's unique to your account.
3. **Where your DNS is hosted:**
   - If the domain uses Namecheap's hosting nameservers: go to cPanel → **Domains → Zone Editor** → `levigatimu.com` → **Manage → Add Record → TXT**. Name `levigatimu.com.`, TTL 14400, value = the full string from Google.
   - If the domain uses Namecheap BasicDNS: add it in Namecheap → Domain List → **Manage → Advanced DNS → Add new record → TXT**, host `@`.
4. Click **Verify**. DNS can take minutes to a few hours; you can check with `nslookup -type=TXT levigatimu.com`. Keep the record, because removing it un-verifies the property.
5. **Sitemaps:** enter `https://levigatimu.com/sitemap.xml` → Submit. You want status "Success".
6. **URL Inspection:** inspect `https://levigatimu.com/`, then **Test live URL** and **View tested page → Screenshot**. It should show the full page. Then **Request indexing**. Do this once after big content changes, not every deploy.
7. **What to watch:**
   - **Performance → Search results:** add a Query filter "contains `levi`" to see impressions, clicks and position for your name. Compare with queries like "software developer Rwanda".
   - **Pages:** indexing problems.
   - **Enhancements:** structured data problems.
   - **Core Web Vitals:** real-user speed, once there's enough traffic.

New domains often take a few weeks before name searches settle on the right site. Search Console data shows up a few days after verification.

## Project pages: proposal (not built)

Dedicated pages (`/projects/tembera`, …) would help **only** with real material behind them: the problem, your role, technical decisions, screenshots, results. Today each project has one or two sentences, a screenshot, a stack and a link. Pages built from that would be thin duplicates, which can hurt more than help.

Proposal, when you're ready to write:

- Start with the 3 or 4 projects you know best and own outright. Tembera, Study Flow and Trace are good fits; Malhot already has its own site.
- For each, write 300–600 words of your own: what it does, who it's for, what you built, one hard problem and how you solved it, and the stack.
- Each page gets its own title, description, canonical URL, sharing image and `CreativeWork`/`SoftwareApplication` data, plus a `BreadcrumbList` (Home → Projects → Tembera). The rail frames would link to them.
- This changes navigation (a new route and a way back from it), so the design is your call before I build it.

**Scour and ASCEND aren't anywhere in the portfolio.** I left them out rather than invent descriptions. Send me the facts and links and they can be added to the rail first.

## Building your presence beyond the site

Search engines connect "Levi Gatimu" to this site when your public profiles all say the same thing and point to each other.

1. **Same name, same role, same link everywhere.** Use "Levi Gatimu", "Software Developer", "Kigali, Rwanda" and `https://levigatimu.com` on each profile.
2. **GitHub:**
   - Put `levigatimu.com` in the profile's Website field, and use the same photo and bio.
   - Pin your best repos and add a profile README (a repo named `leviGatimu`) that links to the site.
   - On each project repo, set the About → Website field to the live project.
3. **LinkedIn:**
   - Put `levigatimu.com` under **Contact info → Website**, and add it as a Featured link.
   - Set a matching headline and a custom URL (`linkedin.com/in/levigatimu`). If you change the URL, update it in `src/data/site.ts` so the structured data stays correct.
   - List Malhot Technologies as your company.
4. **Project sites:** add a small "Built by Levi Gatimu" footer link to `levigatimu.com` on sites you built, where the client agrees (Malhot, Tembera, Study Flow, Trace, Vault, RwaSport). These are genuine links from real work.
5. **Custom domains:** moving the projects off `*.vercel.app` (for example `tembera.levigatimu.com`) builds your own domain's reputation. Optional.
6. **Write occasionally:** a short post on dev.to, Hashnode or LinkedIn about a real problem from a project, linking to the project and to your site. Two or three good posts beat many thin ones.
7. **Local:** add the site to local developer communities and events you take part in (meetup pages, hackathon profiles, the NGA Coding Academy profile if one exists).
8. **Avoid:** bought links, link exchanges, directories that sell placement, hidden text, and keyword-stuffed bios. They don't help and can get the site demoted.

When you add a new public profile (X, dev.to, …), add it to `socials` in `src/data/site.ts`. It then appears in the footer and in the structured data's `sameAs` at once.

## Performance notes

- **Hero image:** the portrait (the likely LCP image) already loads with priority through `next/image`. It's resized to WebP on the server and cached for 30 days.
- **GTM** loads after the page is interactive and only in production. It doesn't affect LCP or CLS. The consent banner is a fixed overlay, so it causes no layout shift.
- **Static files:** the sharing image, sitemap and robots file are generated at build time, so they add no load on the shared host.
- **JavaScript:** about 850 KB uncompressed across all chunks, mostly React, Motion and Lenis. Cutting that means rethinking animations, so it's left as is. Measure real-user Core Web Vitals in Search Console before optimizing further.
- **Run** https://pagespeed.web.dev on the live site after this deploy for a lab check.
