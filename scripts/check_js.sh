#!/usr/bin/env bash
# Syntax-check every JavaScript file in assets/. Files with import/export statements
# (the prebuilt menu bundle) are checked as ES modules, the rest as classic scripts.
set -euo pipefail
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
status=0
for f in assets/*.js; do
  if grep -qE '(^|[;}])[[:space:]]*(import|export)[[:space:]]*[{*"]' "$f"; then
    cp "$f" "$tmp/check.mjs"; target="$tmp/check.mjs"; kind="module"
  else
    target="$f"; kind="script"
  fi
  if node --check "$target"; then echo "ok    $f ($kind)"; else echo "FAIL  $f ($kind)"; status=1; fi
done
exit $status
