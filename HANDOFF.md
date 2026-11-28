# HANDOFF

## Current Task
Move production from Netlify/Vercel to Namecheap Stellar Plus (cPanel Setup Node.js App, LiteSpeed/Passenger) with push-to-main deploys from GitHub Actions.

## Status
Prepared and tested locally; NOT yet deployed. Nothing is committed: Levi commits and pushes. The live server, SSH and secrets are untested because no credentials were used.

## Progress
- [x] `output: "standalone"`, deploymentId (= commit SHA), security headers, image TTL 30d, one sharp thread (`next.config.ts`)
- [x] Removed Vercel Analytics and the Netlify plugin/config
- [x] `deploy/`: Passenger entry `server.js`, `package.sh`, `release.sh` (activate/rollback/restart/status), `verify.sh`
- [x] `.github/workflows/deploy.yml`, `DEPLOYMENT.md`, `.env.example`, `.nvmrc` (22)
- [x] Linux e2e in Docker (node:22): npm ci, lint, typecheck, build, package, activate, verify, 2nd deploy, rollback, guard rails. All pass. actionlint and shellcheck show info-level notes only.
- [ ] Levi: one-time setup in DEPLOYMENT.md (cPanel app, marker file, SSH key, known_hosts, secrets incl. optional SSH_PASSPHRASE), then the first run
- [ ] Verify on Namecheap: SSH on port 21098, sharp preflight (glibc), Passenger/LiteSpeed taking over listen(), tmp/restart.txt restarts, LVE memory
- [ ] Disconnect the Netlify site so it stops building on push

## Working Notes
- Server layout: `~/apps/portfolio/{server.js, current -> releases/<id>, releases/, bin/release.sh, tmp/restart.txt, .portfolio-app-root}`. No node_modules in the app root, because CloudLinux reserves that name for its venv symlink. Releases are self-contained.
- release.sh refuses public_html, `..`, any dir with .htaccess, and any dir without the marker. Keeps 5 releases. A preflight loads sharp with the server's Node before switching.
- The workflow skips deploy (warning, still green) when secrets are missing. If verify fails after activation, it rolls back automatically.
- Builds made on Windows/macOS have the wrong sharp binary. Manual fallback = CI artifact or the Docker command in DEPLOYMENT.md.
- ThemeToggle: replaced the `useEffect(setMounted)` pattern with `useSyncExternalStore` (same SSR/hydration behaviour). This was the only lint error and would have failed CI.
- Analytics: none now. Free options pending Levi's choice: Cloudflare Web Analytics or GoatCounter.
- `npm start` (next start) is not the production path any more. Production = `deploy/package.sh` bundle. Dev deps have 7 moderate audit findings (minimatch via typescript-eslint); prod deps are clean.
- Uncommitted work from before this task (scroll-lag fixes, Malvyn draft testimonial) will ship with whatever Levi commits next.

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
