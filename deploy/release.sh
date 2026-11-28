#!/usr/bin/env bash
# Release manager for the portfolio on the cPanel host. Runs on the server as
# the cPanel user (no root, no sudo). Ships inside every release tarball and is
# installed to <app root>/bin/release.sh on activation.
#
#   bash release.sh activate <tarball>   unpack, preflight, switch, restart
#   bash release.sh rollback [release]   switch back (default: the previous release)
#   bash release.sh restart              ask Passenger to restart the app
#   bash release.sh status               show the active release and all releases
#
# Environment:
#   APP_ROOT_REL    app root relative to $HOME (default: apps/portfolio)
#   KEEP_RELEASES   releases to keep on disk, including the active one (default: 5)
#
# Layout under the app root:
#   server.js              Passenger startup file (installed from the release)
#   current -> releases/X  active release (a Next.js standalone bundle)
#   releases/<id>/         one directory per deploy
#   bin/release.sh         this script
#   tmp/restart.txt        touched to restart Passenger
#   .portfolio-app-root    marker created once by hand; deploys refuse without it
set -euo pipefail
umask 022

APP_ROOT_REL="${APP_ROOT_REL:-apps/portfolio}"
KEEP_RELEASES="${KEEP_RELEASES:-5}"
MARKER=".portfolio-app-root"
MIN_NODE_MAJOR=20

log()  { echo "release: $*"; }
fail() { echo "release: ERROR: $*" >&2; exit 1; }

# --- Guard rails: never touch anything except the portfolio's own app root ----

validate_app_root() {
  [[ -n "${HOME:-}" && -d "$HOME" ]] || fail "HOME is not set"
  [[ "$APP_ROOT_REL" =~ ^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$ ]] \
    || fail "APP_ROOT_REL must be a plain relative path, got '$APP_ROOT_REL'"
  case "/$APP_ROOT_REL/" in
    */../*|*/./*) fail "APP_ROOT_REL may not contain . or .. segments" ;;
    */public_html/*) fail "refusing to deploy inside public_html" ;;
  esac
  [[ "$KEEP_RELEASES" =~ ^[0-9]+$ && "$KEEP_RELEASES" -ge 2 ]] || fail "KEEP_RELEASES must be 2 or more"

  APP_ROOT="$HOME/$APP_ROOT_REL"
  [[ -d "$APP_ROOT" ]] || fail "app root $APP_ROOT does not exist; create the app in cPanel first"
  [[ -f "$APP_ROOT/$MARKER" ]] || fail "$APP_ROOT/$MARKER is missing. Create it once to confirm this \
is the portfolio app root: touch ~/$APP_ROOT_REL/$MARKER"
  # A web document root has an .htaccess; the Node app root must not be one.
  [[ ! -e "$APP_ROOT/.htaccess" ]] || fail "$APP_ROOT contains .htaccess; it looks like a document root, not the app root"

  RELEASES="$APP_ROOT/releases"
  mkdir -p "$RELEASES" "$APP_ROOT/tmp" "$APP_ROOT/bin"
}

acquire_lock() {
  LOCK="$APP_ROOT/.deploy.lock"
  if ! mkdir "$LOCK" 2>/dev/null; then
    fail "another deploy holds $LOCK. If none is running, remove it: rmdir $LOCK"
  fi
  trap 'rmdir "$LOCK" 2>/dev/null || true' EXIT
}

# --- Helpers -----------------------------------------------------------------

active_release() {
  [[ -L "$APP_ROOT/current" ]] && basename "$(readlink "$APP_ROOT/current")" || true
}

release_ids() {
  find "$RELEASES" -mindepth 1 -maxdepth 1 -type d ! -name '.*' -printf '%f\n' | sort
}

# CloudLinux's Node.js selector keeps a per-app virtualenv; fall back to PATH and alt-nodejs.
find_node() {
  local candidate
  for candidate in $(ls -d "$HOME/nodevenv/$APP_ROOT_REL"/*/bin/node 2>/dev/null | sort -V -r) \
                   "$(command -v node 2>/dev/null || true)" \
                   $(ls -d /opt/alt/alt-nodejs*/root/usr/bin/node 2>/dev/null | sort -V -r); do
    if [[ -n "$candidate" && -x "$candidate" ]]; then echo "$candidate"; return 0; fi
  done
  return 1
}

# Load the new release's native modules with the server's own Node before it goes live.
preflight() {
  local dir="$1" node major
  node="$(find_node)" || { log "WARNING: no node binary found for preflight; skipping"; return 0; }
  major="$("$node" -p 'process.versions.node.split(".")[0]')"
  log "preflight with $node ($("$node" --version))"
  (( major >= MIN_NODE_MAJOR )) || fail "Node $major is too old; select Node 22 in cPanel > Setup Node.js App"
  (cd "$dir" && "$node" -e '
    require("next/package.json");
    const sharp = require("sharp");
    console.log("release: sharp", sharp.versions.sharp, "libvips", sharp.versions.vips);
  ') || fail "release $(basename "$dir") cannot load its native modules on this server (see output above)"
}

switch_to() {
  local id="$1"
  [[ -f "$RELEASES/$id/server.js" ]] || fail "release $id has no server.js"
  ln -sfn "releases/$id" "$APP_ROOT/current.next"
  mv -Tf "$APP_ROOT/current.next" "$APP_ROOT/current"
  log "active release is now $id"
}

install_entrypoint() {
  local dir="$1" target="$APP_ROOT/server.js"
  if [[ -f "$target" ]] && ! grep -q '\[portfolio\]' "$target"; then
    mv "$target" "$target.pre-deploy.bak"
    log "kept the previous startup file as server.js.pre-deploy.bak"
  fi
  cp "$dir/passenger-server.js" "$target.next" && mv -f "$target.next" "$target"
  cp "$dir/release.sh" "$APP_ROOT/bin/release.sh.next" && mv -f "$APP_ROOT/bin/release.sh.next" "$APP_ROOT/bin/release.sh"
}

restart_app() {
  touch "$APP_ROOT/tmp/restart.txt"
  if command -v cloudlinux-selector >/dev/null 2>&1; then
    timeout 90 cloudlinux-selector restart --json --interpreter nodejs --app-root "$APP_ROOT_REL" >/dev/null 2>&1 \
      || log "cloudlinux-selector restart failed; relying on tmp/restart.txt"
  fi
  log "restart requested"
}

prune() {
  local active id
  active="$(active_release)"
  release_ids | head -n "-$KEEP_RELEASES" | while read -r id; do
    [[ -n "$id" && "$id" != "$active" ]] || continue
    rm -rf "${RELEASES:?}/$id"
    log "pruned $id"
  done
}

# --- Commands ----------------------------------------------------------------

cmd_activate() {
  local tarball="${1:-}" staging id
  [[ -f "$tarball" ]] || fail "usage: release.sh activate <tarball>"
  acquire_lock

  staging="$RELEASES/.incoming-$$"
  rm -rf "$staging"
  mkdir -p "$staging"
  tar -xzf "$tarball" -C "$staging" || { rm -rf "$staging"; fail "could not unpack $tarball"; }
  id="$(sed -n 's/^id=//p' "$staging/RELEASE" 2>/dev/null || true)"
  [[ "$id" =~ ^[0-9]{14}-[0-9a-zA-Z]+$ ]] || { rm -rf "$staging"; fail "tarball has no valid RELEASE id"; }
  [[ ! -e "$RELEASES/$id" ]] || { rm -rf "$staging"; fail "release $id already exists"; }
  for required in server.js .next/BUILD_ID .next/static public passenger-server.js release.sh; do
    [[ -e "$staging/$required" ]] || { rm -rf "$staging"; fail "tarball is missing $required"; }
  done
  [[ ! -e "$staging/.env" ]] || { rm -rf "$staging"; fail "tarball contains .env; configure env vars in cPanel instead"; }

  mv "$staging" "$RELEASES/$id"
  log "unpacked $id ($(du -sh "$RELEASES/$id" | cut -f1))"

  if ! (preflight "$RELEASES/$id"); then
    rm -rf "${RELEASES:?}/$id"
    fail "preflight failed; $id removed, the live site is unchanged"
  fi

  install_entrypoint "$RELEASES/$id"
  switch_to "$id"
  restart_app
  rm -f "$tarball"
  prune
}

cmd_rollback() {
  local target="${1:-}" active
  acquire_lock
  active="$(active_release)"
  if [[ -z "$target" ]]; then
    target="$(release_ids | awk -v a="$active" '$0 < a' | tail -n 1)"
    [[ -n "$target" ]] || fail "no release older than '${active:-none}' to roll back to"
  fi
  [[ -d "$RELEASES/$target" ]] || fail "release $target not found (try: release.sh status)"
  [[ "$target" != "$active" ]] || fail "$target is already active"
  log "rolling back from ${active:-none} to $target"
  install_entrypoint "$RELEASES/$target"
  switch_to "$target"
  restart_app
}

cmd_status() {
  local active id
  active="$(active_release)"
  log "app root: $APP_ROOT"
  log "active:   ${active:-none}"
  [[ -n "$active" ]] && sed 's/^/           /' "$RELEASES/$active/RELEASE"
  log "releases on disk:"
  release_ids | while read -r id; do
    [[ "$id" == "$active" ]] && echo "  * $id" || echo "    $id"
  done
}

main() {
  local command="${1:-}"
  shift || true
  validate_app_root
  case "$command" in
    activate) cmd_activate "$@" ;;
    rollback) cmd_rollback "$@" ;;
    restart)  restart_app ;;
    status)   cmd_status ;;
    *) fail "usage: release.sh {activate <tarball>|rollback [release]|restart|status}" ;;
  esac
}

main "$@"
