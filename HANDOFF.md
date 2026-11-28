# HANDOFF

## Current Task
SEO, Google Tag Manager/GA4 with consent, and personal-brand search setup for levigatimu.com. Full details and Levi's to-dos are in SEO.md.

## Status
Code done and pushed to main (deploys via Actions). Levi still has dashboard work: GA4 property, GTM tags/triggers (SEO.md), and Search Console DNS verification.

## Progress
- [x] Metadata (title, description, canonical, OG, X card, robots), JSON-LD (Person #person, WebSite, ProfilePage + 12 projects), sitemap with images, robots, OG image 1200x630, www to apex 308
- [x] GTM GTM-NDNM7QZ4 via @next/third-parties, production host only, Consent Mode v2 (default denied, banner, footer "Privacy settings"), typed events in src/lib/analytics.ts
- [x] H1 now has real text (sr-only) instead of only decorative letters
- [ ] Levi: GTM/GA4 config, Search Console, profile consistency (SEO.md)
- [ ] Project detail pages: proposal only (SEO.md); needs Levi's write-ups. Scour and ASCEND aren't in the portfolio data.
- [ ] OG image uses the default font (Anton isn't available as a TTF)

## Working Notes
- Deployment (still current): ~/apps/portfolio with current -> releases/<id>; release.sh activate/rollback/status; push to main deploys; verify.sh checks the live site. Details in DEPLOYMENT.md.
- Analytics events never carry email/phone. To add an event, add it to AnalyticsEvents, then a GTM trigger and tag.
- Uncommitted before these tasks and still uncommitted: scroll-lag fixes (techstack, picture-rail-gallery, circular-testimonials) and the Malvyn draft testimonial. The rail's screenshot alt="" lives in picture-rail-gallery.tsx; left alone because of those uncommitted edits.

## Open Decisions For Levi
- Intro says "software and robotics", though the robotics section was rejected.
- The floating avatar still uses `levi-cutout.png` in black and white; only the hero moved to `levi2.png`.
- Hero says "Software Developer", Intro says "full-stack developer".
- The footer's "Stay connected" box sits right under Get In Touch and repeats it.
- Old unmounted sections (`Services`, `Journey`, `SelectedWork`, `About`, `Contact`, `StatsStrip`, `TerminalSection`) can be deleted. `journey.ts` and `stats.ts` dates look wrong, so verify before reusing.

## Project Notes (still current)
- Testimonials: `src/data/testimonials.ts`. All three quotes are drafts written for Levi, not things these people said. Never set `approved: true` unless Levi confirms the person agreed to the wording. Unapproved quotes are dev-only by design and don't render in production, and the on-page draft label was removed at Levi's request, so the dev view looks final even though nothing is live.
- GitHub section (`#activity`): `src/lib/github.ts`, cached for 1 hour via `fetch` `next.revalidate` (Cache Components is off). The graph reads GitHub's undocumented profile fragment because the calendar has no token-free API; if that breaks, each source just drops out. Optional `GITHUB_TOKEN` env var only raises the API rate limit.
- Get In Touch is `#contact`. Phone (`site.phone`, +250 prefix assumed from 0798978545) shows as a tel link there and in the footer Contact column. All four testimonials are approved by their authors (per Levi) and live.
- Rail: `ui/picture-rail-gallery.tsx`, data in `src/data/wall.ts`. `visible` (default 4) makes the stage wider than its scroller at md+; phones get a carousel. Dragging scrolls the rail. Navigation is dots and arrows, no scrollbar.
- Tech stacks in `wall.ts` come from repos and live sites. Weakest evidence: NGA MIS (front end seen live, backend unknown) and RMC (Tailwind inferred from class names). Years are left out on purpose.
- `src/data/stack.ts`: Python, Docker, Raspberry Pi and Arduino come from Levi's old site, not a repo. `ToolDockTile` has no default background because `cn` is plain clsx with no tailwind-merge.
- `MaskReveal` and `ContributionGraph` watch visibility on a wrapper: an element clipped to nothing never counts as in view.
- CUR MIS's firewall blocks headless browsers; don't try to get past it. Its screenshot is cropped to leave out the bank details bar.
- Rejected, don't rebuild: Experience section (repeats the rail), 3D Arduino robotics section, halftone footer, text blocks under the Intro.
- Dev traps: the dev server sometimes doesn't generate new Tailwind classes after a component edit (a real content change to `globals.css` or a restart fixes it). A hash-only navigation isn't a reload, so hot-reload glitches can survive it.

## Recently Completed
- Namecheap deployment live (commit 76ba9f1, run 46164827489); a rollback hasn't been exercised on the server yet.
- Prepared the Namecheap deployment (see Current Task); awaiting first deploy.
- Scroll lag fixes (not yet committed, not yet confirmed by Levi): (1) `ui/techstack.tsx` deal animation now uses a whole `transform` string + opacity, no blur, so it runs on the compositor (Tech Stack dropped 35 -> 0 bad frames in a test with the old animation switched off). (2) `ui/picture-rail-gallery.tsx` supersamples only the lit frame and the one settling back (`sharp()`, `data-ss`), not all 12 (rail went ~32 -> 60 fps in a test). (3) `ui/circular-testimonials.tsx` height-placeholder quotes are plain spans and live words drop their filter after the reveal (332 lingering filters before). A clean before/after on the real build was not possible: the machine was at 100% CPU (an orphan cmd.exe using 2-4 cores, many dev servers) and 0.7 GB free RAM. Test scripts lived in the session scratchpad (gone).
- Added Malvyn (fellow developer, surname unknown) as a seventh testimonial with a drafted quote, `approved: false`, so it shows in dev only. Flip to true once Malvyn OKs the wording. Photo cropped from `malvyn.webp` to `public/people/malvyn-portrait.jpg`.
- Was on Netlify (netlify.toml, now removed); Vercel Analytics removed during the Namecheap move.
- Added Deborah as a sixth testimonial (surname and title still unknown).
- Built a How I Got Here section, then removed it at Levi's request. Facts for any future history: first code 2024 (C class at NGA), SPES at NGA Coding Academy 2025 to 2028, clients since 2025. Old journey.ts dates are wrong.
- Rail now auto-slides and testimonials keep auto-changing, pausing during use and resuming.
- Replaced Ibrahim's drafted quote with his own words and swapped in a larger photo of Kheilla.
- Added Kheilla Gwiza as a fifth testimonial (no title given yet).
- Upgraded Next.js to 16.4.5 (audit clean) and changed Eric's quote from "student" to "developer" at his request.
- Removed the "Pushed most recently" repo list from Always Building; stats and graph stay.
- Added Malhot Technologies: owner and COO line in Get In Touch and first frame on the rail (Next.js, React and Tailwind detected from the live site).
- Added Alpha Mugisha as a fourth testimonial; testimonial height is now fixed and autoplay scales with quote length.
- Added phone number and turned on the three approved testimonials.
- Removed the preloader (f5a3749); added L favicon (1939048).
- Added Get In Touch, What People Say and Always Building, then pushed the project to GitHub.
