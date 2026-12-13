#!/usr/bin/env bash
# D-04 screenshot-diff driver (07-07, CUT-01). REPORT-ONLY: it captures and measures; the VISUAL
# REVIEW (only the permitted Bootstrap 5 deltas remain) is the operator gate, deferred to 07-08.
#
# usage: bash vue/next/scripts/run-screenshot-diff.sh [--diff-only] [--crop-to-min] [--skip-v3] [--skip-v2]
#   (no args)      capture Vue 3, capture Vue 2, then diff the two trees
#   --diff-only    skip both captures and diff the trees already on disk
#   --skip-v3 / --skip-v2   re-capture only one leg (the other tree is reused), then diff
#   --crop-to-min  forwarded to screenshot-diff.mjs (compare the common box on a dimension mismatch)
#
# The SAME capture spec (cypress/integration/screenshot-capture.spec.js, opt-in through
# --expose SCREENSHOT_CAPTURE=1) runs against both apps, with the same fixtures, fixed 1536x754
# viewport, Date frozen, animations off, dynamic canvases recorded as mask rectangles:
#   1. Vue 3 - run-oracle.sh (Vite on 127.0.0.1:3000), screenshots in cypress/screenshots/vue3.
#   2. Vue 2 - the frozen vue/ app served by vue-cli (NODE_OPTIONS=--openssl-legacy-provider
#              VUE_APP_API_HOSTNAME=) on 127.0.0.1:3000, driven by the Vue-3-tree Cypress and this
#              spec by baseUrl, so nothing under vue/ (frozen) is edited. Screenshots in
#              cypress/screenshots/vue2.
#   3. diff  - node scripts/screenshot-diff.mjs over the two trees; per-route diff PNGs and
#              report.md / report.json in cypress/screenshots/diff.
# Everything lands under the gitignored vue/next/cypress/screenshots tree. A non-zero changed-pixel
# count is NOT a failure: the script exits non-zero only for a capture failure, a dimension-guard
# FAIL, a route missing on one leg, or a harness error. It stops only the servers it started and
# never prints the environment. Logs: ${SHOT_LOG_DIR:-${TMPDIR:-/tmp}/thinx-screenshot-diff}.
set -uo pipefail

NEXT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VUE_DIR="$(cd "${NEXT_DIR}/.." && pwd)"
LOG_DIR="${SHOT_LOG_DIR:-${TMPDIR:-/tmp}/thinx-screenshot-diff}"
HOST=127.0.0.1
PORT=3000
BASE_URL="http://${HOST}:${PORT}"
SHOTS=cypress/screenshots
V3_DIR="${SHOTS}/vue3"
V2_DIR="${SHOTS}/vue2"
OUT_DIR="${SHOTS}/diff"

do_v3=1; do_v2=1; diff_args=()
while [ "$#" -gt 0 ]; do
  case "$1" in
    --diff-only) do_v3=0; do_v2=0; shift ;;
    --skip-v3) do_v3=0; shift ;;
    --skip-v2) do_v2=0; shift ;;
    --crop-to-min) diff_args+=(--crop-to-min); shift ;;
    -h|--help) sed -n '2,26p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *) echo "run-screenshot-diff: unknown argument '$1'" >&2; exit 2 ;;
  esac
done

mkdir -p "${LOG_DIR}"
cd "${NEXT_DIR}"

echo "== run-screenshot-diff: REPORT-ONLY. The visual review of the diff is the operator gate (D-04, 07-08)."

port_free() { ! (exec 3<>"/dev/tcp/${HOST}/${PORT}") 2>/dev/null; }

overall=0
v3_state="skipped"; v2_state="skipped"

capture_args=(--config-file cypress.screenshot.config.js --spec 'cypress/integration/screenshot-capture.spec.js' --expose SCREENSHOT_CAPTURE=1)

# --- 1. Vue 3 -------------------------------------------------------------------------------
if [ "${do_v3}" -eq 1 ]; then
  echo "== [1/3] Vue 3 capture (run-oracle.sh, Vite) -> ${V3_DIR}"
  if ! port_free; then
    echo "run-screenshot-diff: ${HOST}:${PORT} is already in use; stop that server first" >&2
    v3_state="FAIL (port busy)"; overall=1
  else
    bash scripts/run-oracle.sh "${capture_args[@]}" --config "video=false,screenshotsFolder=${V3_DIR}" \
      >"${LOG_DIR}/capture-vue3.log" 2>&1
    rc=$?
    if [ "${rc}" -eq 0 ]; then v3_state="captured"; else v3_state="FAIL (exit ${rc})"; overall=1; fi
  fi
  echo "   Vue 3: ${v3_state}  (log: ${LOG_DIR}/capture-vue3.log)"
fi

# --- 2. Vue 2 -------------------------------------------------------------------------------
if [ "${do_v2}" -eq 1 ]; then
  echo "== [2/3] Vue 2 capture (frozen vue/ app via vue-cli serve) -> ${V2_DIR}"
  if ! port_free; then
    echo "run-screenshot-diff: ${HOST}:${PORT} is still in use; stop that server first" >&2
    v2_state="FAIL (port busy)"; overall=1
  else
    (
      cd "${VUE_DIR}" &&
      NODE_OPTIONS=--openssl-legacy-provider VUE_APP_API_HOSTNAME= \
        exec ./node_modules/.bin/vue-cli-service serve --host "${HOST}" --port "${PORT}"
    ) >"${LOG_DIR}/serve-vue2.log" 2>&1 &
    V2_PID=$!
    stop_v2() {
      pkill -P "${V2_PID}" 2>/dev/null || true
      kill "${V2_PID}" 2>/dev/null || true
      wait "${V2_PID}" 2>/dev/null || true
    }
    ready=0
    # vue-cli compiles the whole app before it answers: allow up to 5 minutes.
    for _ in $(seq 1 300); do
      if ! kill -0 "${V2_PID}" 2>/dev/null; then
        echo "run-screenshot-diff: vue-cli serve exited early; last log lines:" >&2
        tail -n 20 "${LOG_DIR}/serve-vue2.log" >&2
        break
      fi
      if curl -fsS -o /dev/null "${BASE_URL}/" 2>/dev/null; then ready=1; break; fi
      sleep 1
    done
    if [ "${ready}" -ne 1 ]; then
      v2_state="FAIL (server not ready)"; overall=1
      stop_v2
    else
      ./node_modules/.bin/cypress run "${capture_args[@]}" \
        --config "baseUrl=${BASE_URL},video=false,screenshotsFolder=${V2_DIR}" \
        >"${LOG_DIR}/capture-vue2.log" 2>&1
      rc=$?
      stop_v2
      if [ "${rc}" -eq 0 ]; then v2_state="captured"; else v2_state="FAIL (exit ${rc})"; overall=1; fi
    fi
  fi
  echo "   Vue 2: ${v2_state}  (log: ${LOG_DIR}/capture-vue2.log)"
fi

# --- 3. Diff --------------------------------------------------------------------------------
echo "== [3/3] diff (screenshot-diff.mjs, pixelmatch threshold 0.1, includeAA false) -> ${OUT_DIR}"
if [ ! -d "${V3_DIR}" ] || [ ! -d "${V2_DIR}" ]; then
  echo "run-screenshot-diff: need both ${V3_DIR} and ${V2_DIR}; capture first" >&2
  overall=1
else
  node scripts/screenshot-diff.mjs --v3 "${V3_DIR}" --v2 "${V2_DIR}" --out "${OUT_DIR}" "${diff_args[@]+"${diff_args[@]}"}"
  rc=$?
  if [ "${rc}" -ne 0 ]; then overall=1; fi
fi

echo "== run-screenshot-diff summary: vue3=${v3_state} vue2=${v2_state}; report: ${NEXT_DIR}/${OUT_DIR}/report.md"
echo "   REPORT-ONLY: changed-pixel counts are not failures; parity sign-off is the operator review at 07-08."
exit "${overall}"
