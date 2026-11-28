#!/usr/bin/env bash
# Check that a deployed portfolio is healthy.
#
#   bash deploy/verify.sh <base-url> [deployment-id]
#
# With a deployment id, first waits (up to VERIFY_TIMEOUT seconds, default 180)
# until the page is served by that release, then checks the page, a CSS chunk,
# the image optimizer, a public file and the 404 path.
set -euo pipefail

base="${1:?usage: verify.sh <base-url> [deployment-id]}"
base="${base%/}"
expected_dpl="${2:-}"
timeout_s="${VERIFY_TIMEOUT:-180}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failures=0

pass() { echo "verify: ok   $*"; }
bad()  { echo "verify: FAIL $*" >&2; failures=$((failures + 1)); }

# Prints "<status> <content-type>" on one line ("000 -" if the request failed).
probe() { curl -sS -o "$work/body" -w '%{http_code} %{content_type}\n' --max-time 30 "$1" 2>"$work/err" || echo "000 -"; }

page_url="$base/?deploy-check=$(date +%s)"
deadline=$(( $(date +%s) + timeout_s ))
while :; do
  read -r code _ < <(probe "$page_url")
  if [[ "$code" == 200 ]]; then
    served_dpl="$(grep -o 'data-dpl-id="[^"]*"' "$work/body" | head -n1 | cut -d'"' -f2 || true)"
    [[ -z "$expected_dpl" || "$served_dpl" == "$expected_dpl" ]] && break
  fi
  if (( $(date +%s) >= deadline )); then
    bad "home page: last status $code, deployment '${served_dpl:-?}', wanted '${expected_dpl:-any}' $(cat "$work/err")"
    exit 1
  fi
  sleep 5
done
pass "home page 200${expected_dpl:+, serving deployment $expected_dpl}"
cp "$work/body" "$work/page.html"

grep -q 'Levi Gatimu' "$work/page.html" && pass "page content rendered" || bad "page is missing its title text"

css="$(grep -o '/_next/static/[^"]*\.css[^"]*' "$work/page.html" | head -n1 || true)"
if [[ -n "$css" ]]; then
  read -r code type < <(probe "$base$css")
  [[ "$code" == 200 && "$type" == text/css* ]] && pass "stylesheet $css" || bad "stylesheet $css: $code $type"
else
  bad "no stylesheet linked from the page"
fi

read -r code type < <(probe "$base/_next/image?url=%2Fpeople%2Feric.jpg&w=256&q=75")
[[ "$code" == 200 && "$type" == image/* ]] && pass "image optimizer ($type)" || bad "image optimizer: $code $type (sharp missing?)"

read -r code type < <(probe "$base/projects/malhot.jpg")
[[ "$code" == 200 && "$type" == image/* ]] && pass "public file" || bad "public file: $code $type"

read -r code _ < <(probe "$base/favicon.ico")
[[ "$code" == 200 ]] && pass "favicon" || bad "favicon: $code"

read -r code _ < <(probe "$base/this-page-does-not-exist-$(date +%s)")
[[ "$code" == 404 ]] && pass "unknown path returns 404" || bad "unknown path returned $code"

(( failures == 0 )) || { echo "verify: $failures check(s) failed" >&2; exit 1; }
echo "verify: all checks passed"
