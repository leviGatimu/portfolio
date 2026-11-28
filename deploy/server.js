/*
 * Passenger startup file for cPanel "Setup Node.js App" (Application startup file: server.js).
 *
 * The deploy copies this file to the application root. The app itself lives in
 * `current/`, a symlink to the active release under `releases/`, which is a
 * self-contained Next.js standalone bundle. Swapping that symlink and touching
 * tmp/restart.txt switches releases; see DEPLOYMENT.md.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const entry = path.join(__dirname, "current", "server.js");

if (!fs.existsSync(entry)) {
  console.error(
    `[portfolio] No active release: ${entry} does not exist. ` +
      "Run a deploy (GitHub Actions or the manual steps in DEPLOYMENT.md).",
  );
  process.exit(1);
}

// Login shells on cPanel export HOSTNAME=<server name>, and Next's standalone
// server binds to process.env.HOSTNAME. Passenger/LiteSpeed take over listen()
// anyway; outside it (a manual smoke test over SSH) stay on loopback.
process.env.HOSTNAME = process.env.APP_LISTEN_HOST || "127.0.0.1";

require(entry);
