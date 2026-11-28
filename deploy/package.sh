#!/usr/bin/env bash
# Turn a finished `next build` (output: "standalone") into a release tarball for
# the cPanel host. Run from anywhere after `npm run build`:
#
#   bash deploy/package.sh [output-dir]      # default output-dir: dist
#
# Prints the tarball path on its last line.
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
out_dir="${1:-$repo_root/dist}"
standalone="$repo_root/.next/standalone"

fail() { echo "package: $*" >&2; exit 1; }

[[ -f "$standalone/server.js" ]] || fail "no standalone build at $standalone (run npm run build first)"
[[ -f "$repo_root/.next/BUILD_ID" ]] || fail "missing .next/BUILD_ID; the build did not finish"

sha="${GITHUB_SHA:-$(git -C "$repo_root" rev-parse HEAD 2>/dev/null || echo unknown)}"
release_id="$(date -u +%Y%m%d%H%M%S)-${sha:0:7}"

stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
release="$stage/release"

cp -a "$standalone/." "$release/"
# The standalone server serves these itself once they sit next to it.
cp -a "$repo_root/public" "$release/public"
mkdir -p "$release/.next"
cp -a "$repo_root/.next/static" "$release/.next/static"
cp "$repo_root/deploy/server.js" "$release/passenger-server.js"
cp "$repo_root/deploy/release.sh" "$release/release.sh"

# Next copies .env files into standalone output. Runtime settings belong in the
# cPanel app's environment variables, never in the uploaded bundle.
find "$release" -maxdepth 1 -name '.env*' -print -delete | sed 's/^/package: removed /' >&2

cat > "$release/RELEASE" <<EOF
id=$release_id
commit=$sha
build_id=$(cat "$repo_root/.next/BUILD_ID")
deployment_id=${DEPLOYMENT_ID:-}
built_at=$(date -u +%Y-%m-%dT%H:%M:%SZ)
built_with_node=$(node --version)
EOF

mkdir -p "$out_dir"
tarball="$out_dir/portfolio-$release_id.tgz"
tar -czf - -C "$release" . > "$tarball"
echo "package: $(du -h "$tarball" | cut -f1) $tarball" >&2
echo "$tarball"
