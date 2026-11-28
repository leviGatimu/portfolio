# Deploying levigatimu.com

The portfolio runs as a Node.js app on Namecheap shared hosting (Stellar Plus, cPanel, LiteSpeed, CloudLinux's **Setup Node.js App**, which is Passenger-compatible). Pushing to `main` builds it on GitHub Actions, uploads a self-contained release over SSH, switches to it, restarts the app and checks the live site. If the check fails, the workflow switches back to the previous release on its own.

| | |
|---|---|
| Production URL | https://levigatimu.com |
| Server | `premium193-2.web-hosting.com` (192.64.117.119), SSH port **21098** |
| Application root | `apps/portfolio` (that is, `/home/<cpanel-user>/apps/portfolio`) |
| Application startup file | `server.js` |
| Domain document root | `levigatimu.com` (managed by cPanel; nothing is deployed into it) |
| Node.js | **22.x** (CI builds with the version in `.nvmrc`). Next.js 16 needs at least 20.9. |
| Workflow | `.github/workflows/deploy.yml`, on push to `main` or run by hand |

---

## How it works

```
GitHub Actions (ubuntu, Node 22)                      Namecheap (~ = /home/<cpanel-user>)
npm ci → lint → typecheck → next build                ~/apps/portfolio/
  output: "standalone" (server + traced node_modules)   ├── server.js            ← Passenger startup file
deploy/package.sh → portfolio-<time>-<sha>.tgz ──scp──▶ ├── current -> releases/20261128…-abc1234
                                                         ├── releases/<id>/       ← one per deploy, newest 5 kept
ssh: release.sh activate                                 ├── bin/release.sh       ← activate / rollback / status
  unpack → preflight (load sharp with the server's Node) ├── tmp/restart.txt      ← touched to restart
  → swap `current` symlink → touch tmp/restart.txt       └── .portfolio-app-root  ← marker you create once
deploy/verify.sh https://levigatimu.com <sha>
  fails → release.sh rollback
```

Why this shape:

- **Nothing is installed or built on the server.** `output: "standalone"` bundles the server with only the `node_modules` files it uses (about 26 MB compressed), including the Linux build of `sharp` for `next/image`. The host never runs `npm install` or `next build`, which would hit shared hosting's CPU and memory limits.
- **No `node_modules` in the app root.** CloudLinux's selector reserves that name in the app root for a symlink to its own virtualenv. Each release keeps its `node_modules` inside `releases/<id>/`, so there is no conflict.
- **Switching is atomic and reversible.** A release goes live by repointing `current`, so rollback is the same operation pointed at an older directory.
- **Deploys can't touch other sites.** `release.sh` only works on `~/apps/portfolio`. It refuses any path inside `public_html`, any path containing `..`, any folder with an `.htaccess` (a document root), and any folder without the `.portfolio-app-root` marker.

What still works the same as on Vercel/Netlify: server rendering, the hourly GitHub revalidation (ISR, cached on disk inside the active release), `next/image` optimization, fonts, metadata and favicons. Each deploy starts with an empty cache, so the first visit after a deploy fetches GitHub data again.

---

## One-time setup

Do these in order. Nothing deploys until step 5 is done.

### 1. Create the Node.js app in cPanel

cPanel → **Software → Setup Node.js App → Create Application**:

| Field | Value |
|---|---|
| Node.js version | `22.x` (the newest 22 offered) |
| Application mode | `Production` |
| Application root | `apps/portfolio` |
| Application URL | `levigatimu.com` with the path left empty |
| Application startup file | `server.js` |
| Passenger log file | `/home/<cpanel-user>/logs/portfolio.log` (optional, keeps logs outside every web root) |

Click **Create**. cPanel creates `~/apps/portfolio`, a Node virtualenv under `~/nodevenv/apps/portfolio/22/`, a placeholder `server.js`, and an `.htaccess` in `~/levigatimu.com` that routes the domain to the app.

- **Don't** click *Run NPM Install*. The app root has no `package.json` on purpose; dependencies ship inside each release.
- **Don't** edit the cPanel-managed block in `~/levigatimu.com/.htaccess`.
- If `~/levigatimu.com` has a default `index.html` or `default.php`, rename it (for example to `index.html.bak`). LiteSpeed serves real files from the document root before it hands the request to Node, so a leftover index page would hide the app on `/`.

**Environment variables** (same screen, *Add Variable*, then *Save* and *Restart*):

| Name | Required | Value |
|---|---|---|
| `GITHUB_TOKEN` | No | A fine-grained GitHub token with **no** permissions (public data only). It raises the GitHub API rate limit for the "Always building" section. Without it the section still works, but repo counts can drop out when GitHub rate-limits the shared server IP. |

`NODE_ENV` is set by the *Production* mode. See `.env.example` for the full list. Never upload a `.env` file: the packager strips them and `release.sh` refuses a release that contains one.

### 2. Mark the app root

cPanel → **Advanced → Terminal** (or SSH), then:

```bash
touch ~/apps/portfolio/.portfolio-app-root
```

This file confirms that the folder belongs to the portfolio. Deploys refuse to run without it.

### 3. Enable SSH and create a deploy key

Namecheap shared hosting uses SSH on port **21098** with your cPanel username. If connections are refused, ask Namecheap support to enable SSH for the account.

On your own computer, create a key used only for this deploy:

```bash
ssh-keygen -t ed25519 -C "github-actions-portfolio" -f portfolio_deploy
```

Set a passphrase when asked (store it as `SSH_PASSPHRASE`) or press Enter for none. That makes `portfolio_deploy` (private key) and `portfolio_deploy.pub` (public key).

cPanel → **Security → SSH Access → Manage SSH Keys → Import Key**: paste `portfolio_deploy.pub`, leave the private key field empty, import. Then click **Manage** next to the key and **Authorize** it. If cPanel rejects ed25519 keys, use `ssh-keygen -t rsa -b 4096 …` instead.

Test from your computer:

```bash
ssh -i portfolio_deploy -p 21098 <cpanel-user>@premium193-2.web-hosting.com 'echo ok; ls -d ~/apps/portfolio'
```

### 4. Pin the server's host key

GitHub Actions only connects to a server whose host key you have confirmed.

```bash
ssh-keyscan -p 21098 premium193-2.web-hosting.com 2>/dev/null > known_hosts_portfolio
ssh-keygen -lf known_hosts_portfolio
```

Compare those fingerprints with the server's own, shown in cPanel → Terminal:

```bash
for f in /etc/ssh/ssh_host_*_key.pub; do ssh-keygen -lf "$f"; done
```

If they match, the contents of `known_hosts_portfolio` (lines starting with `[premium193-2.web-hosting.com]:21098`) are the `SSH_KNOWN_HOSTS` secret.

### 5. Add the GitHub secrets

GitHub → repository → **Settings → Secrets and variables → Actions → New repository secret** (or add them to the `production` environment, which the workflow uses):

| Secret | Value |
|---|---|
| `SSH_HOST` | `premium193-2.web-hosting.com` |
| `SSH_PORT` | `21098` (optional; 21098 is the default) |
| `SSH_USER` | Your cPanel username |
| `SSH_PRIVATE_KEY` | The whole contents of `portfolio_deploy`, including the `-----BEGIN…` and `-----END…` lines |
| `SSH_KNOWN_HOSTS` | The contents of `known_hosts_portfolio` from step 4 |
| `SSH_PASSPHRASE` | Optional. The key's passphrase, if you created it with one. The workflow unlocks the key into `ssh-agent`, so it is never written to disk decrypted. |

The build's GitHub API calls use the automatic `GITHUB_TOKEN` that Actions provides, so it needs no extra secret. Once the secrets are saved, delete `portfolio_deploy` from your computer (or keep it somewhere safe, such as a password manager).

If a secret is missing, the workflow still builds but skips the deploy and shows a "Not deployed" warning.

### 6. First deploy

GitHub → **Actions → Deploy → Run workflow** on `main`, or push to `main`. When it finishes green, the site is serving the new release. In cPanel → Setup Node.js App the app shows as started.

### 7. Stop the old hosts

The repository no longer contains Netlify or Vercel configuration, but a connected Netlify (or Vercel) project will keep building on every push. Disconnect the repository or delete the project in its dashboard.

---

## Everyday use

- **Deploy:** push or merge to `main`. Pushes queue behind each other and never interrupt a deploy that's running.
- **Redeploy without a code change:** Actions → Deploy → Run workflow.
- **Watch a deploy:** Actions → the run → *Deploy to Namecheap*. The *Verify live site* step lists each check.

### Verifying production by hand

From any machine with bash and curl (in this repo):

```bash
bash deploy/verify.sh https://levigatimu.com            # health checks
bash deploy/verify.sh https://levigatimu.com <commit>   # also waits for that commit's release
curl -sI https://levigatimu.com | head -n 20            # status and headers
```

On the server:

```bash
bash ~/apps/portfolio/bin/release.sh status   # active release, its commit, all releases on disk
```

`verify.sh` checks that the page returns 200 with the expected `data-dpl-id` (the deployed commit), a CSS chunk loads, `/_next/image` returns an image (this proves `sharp` works), a file from `public/` and the favicon load, and that an unknown path gives 404.

### Restarting the app

Any one of these:

```bash
bash ~/apps/portfolio/bin/release.sh restart     # touches tmp/restart.txt and asks cloudlinux-selector
touch ~/apps/portfolio/tmp/restart.txt           # plain Passenger restart
```

Or cPanel → Setup Node.js App → **Restart**. The app also starts by itself on the next request after LiteSpeed stops it for being idle, so the first visit after a quiet spell can take a second or two.

---

## Rollback

**Automatic:** if *Verify live site* fails after a release went live, the workflow switches back to the previous release and the run fails.

**By hand, to the previous release:**

```bash
ssh -p 21098 <cpanel-user>@premium193-2.web-hosting.com 'bash ~/apps/portfolio/bin/release.sh rollback'
```

**To a specific release:** run `release.sh status`, then `release.sh rollback <release-id>`. The last 5 releases stay on disk.

**Making it stick:** a rollback lasts until the next push. Fix the problem or `git revert` the bad commit and push, otherwise the next deploy ships it again. To rebuild an older commit, open its successful run in Actions and choose **Re-run all jobs**.

---

## Manual deployment (fallback)

Use this when Actions is unavailable. **Don't package a build made on Windows or macOS**: it would contain that platform's `sharp` binary, and the server's preflight will reject it (the live site stays as it was).

**Option A: reuse a CI build.** Actions → a successful Deploy run → *Artifacts* → download `release` and unzip it to get `portfolio-<id>.tgz`.

**Option B: build a Linux release with Docker** (from the repo root; uses a clean copy of the committed code):

```bash
mkdir -p dist
git archive HEAD | docker run --rm -i -v "$PWD/dist:/out" node:22-bookworm bash -c \
  'mkdir /w && tar -x -C /w && cd /w && npm ci && npm run build && bash deploy/package.sh /out'
```

Then upload and activate (cPanel File Manager and Terminal work too if SSH is unavailable):

```bash
H="-P 21098"; T=dist/portfolio-<id>.tgz; U=<cpanel-user>@premium193-2.web-hosting.com
ssh -p 21098 $U 'mkdir -p ~/apps/portfolio/.incoming'
scp $H "$T" deploy/release.sh $U:apps/portfolio/.incoming/
ssh -p 21098 $U "bash ~/apps/portfolio/.incoming/release.sh activate ~/apps/portfolio/.incoming/$(basename "$T")"
bash deploy/verify.sh https://levigatimu.com
```

---

## Troubleshooting

Logs live in `~/apps/portfolio/stderr.log` (CloudLinux default) and the *Passenger log file* set in cPanel, if you set one. cPanel → **Metrics → Resource Usage** shows whether the account hit its limits.

| Symptom | Likely cause | What to do |
|---|---|---|
| **503** Service Unavailable | The app failed to start, or the account hit an LVE limit (memory, processes, entry processes). | Read `stderr.log`. Check Resource Usage for limit faults. Run `bash ~/apps/portfolio/bin/release.sh status` to confirm there is an active release. Restart the app. |
| **500** on every page | A crash while serving. | `stderr.log` has the stack trace. Roll back, then fix it on a branch. |
| `[portfolio] No active release` in the log | No deploy has finished yet, or `current` was removed. | Run the workflow, or `release.sh rollback <id>` to point `current` at a release on disk. |
| App starts but shows cPanel's "It works!" page | The placeholder `server.js` is still in place. | Deploy. `release.sh` replaces it and keeps the old one as `server.js.pre-deploy.bak`. |
| Old page or a default page on `/` | An `index.html` (or similar) in `~/levigatimu.com`, or the domain isn't mapped to the app. | Rename leftover index files in the document root. Check the app's *Application URL* in cPanel. |
| Page loads without styles or scripts (404s on `/_next/static/…`) | A release packaged without `.next/static`, or a browser holding HTML from an older release. | `package.sh` always copies it, so a hard refresh usually fixes it. Check `ls ~/apps/portfolio/current/.next/static`. `deploymentId` makes clients reload when the release changes. |
| Images broken, `/_next/image` returns 500 | `sharp` can't load on the server (for example a glibc that's too old). | The preflight normally blocks such a release. Check `ldd --version` on the server. As a last resort, set `images: { unoptimized: true }` in `next.config.ts`. Images will still show, unresized. |
| Preflight: "cannot load its native modules" | The release was built on another OS or CPU, or the server's glibc is too old for `sharp`'s prebuilt binary. | Build on Linux (CI or the Docker command above). If CI builds also fail, ask Namecheap which CloudLinux version the server runs. |
| Preflight: "Node N is too old" | The app's Node version in cPanel is below 20.9. | Select 22.x in Setup Node.js App, save, and deploy again. |
| Workflow: `Could not unlock SSH_PRIVATE_KEY` | `SSH_PASSPHRASE` doesn't match the key, or the key is encrypted and the secret is missing. | Update `SSH_PASSPHRASE`. Check locally with `ssh-keygen -y -f portfolio_deploy`. |
| Workflow: `Permission denied (publickey)` | Key not authorized in cPanel, or the wrong `SSH_USER` or key. | Repeat step 3, including **Authorize**. |
| Workflow: `Host key verification failed` | `SSH_KNOWN_HOSTS` is missing or stale (the server or its key changed). | Repeat step 4 and update the secret. Don't switch off host key checking. |
| Workflow: connection timed out or refused | SSH disabled, wrong port, or the host's firewall blocked a runner IP after failed logins. | Confirm port 21098 works from your machine. Ask Namecheap support to enable SSH or unblock it. |
| `.portfolio-app-root not found` | Step 2 not done, or the app root differs from `apps/portfolio`. | Create the marker. If you moved the app, change `APP_ROOT_REL` in the workflow too. |
| `another deploy holds …/.deploy.lock` | A deploy was killed partway. | Make sure no deploy is running, then `rmdir ~/apps/portfolio/.deploy.lock`. |
| Memory use grows over days | glibc memory fragmentation from image processing (a known `sharp` issue). | Add the env var `MALLOC_ARENA_MAX=2` in the cPanel app and restart. The config already limits `sharp` to one thread and caches resized images for 30 days. |
| "Always building" shows no repo count | GitHub rate-limited the server's shared IP. | Set `GITHUB_TOKEN` in the cPanel app's environment variables. The graph and stats refresh hourly. |

---

## Security notes

- Source code, releases, logs and the deploy tooling live under `~/apps/portfolio` and `~/logs`, outside every web document root. The document root only holds cPanel's `.htaccess`. Every request goes to the Node app, which serves only `public/` and the build's static files, so `.env`, `.git` and source files are never reachable. Releases never contain them.
- If you want a second layer, add `Options -Indexes` on its own line **above** the cPanel-managed block in `~/levigatimu.com/.htaccess`.
- The app sends HSTS (`max-age=31536000`, without `includeSubDomains`), `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy` and `Permissions-Policy`, and no `X-Powered-By`. Once browsers have seen HSTS they refuse plain HTTP for this domain for a year, so keep the SSL certificate renewing (AutoSSL does this).
- The deploy key can log in as your cPanel user, and that user also owns your other sites. Use this key only for this workflow, store it only as a GitHub secret, and replace it (step 3, then update `SSH_PRIVATE_KEY`) if it may have leaked. For an extra gate, add *required reviewers* to the `production` environment in GitHub.
- Credentials exist only as GitHub secrets. The workflow writes the key to the runner's disk only for the job and deletes it at the end.
