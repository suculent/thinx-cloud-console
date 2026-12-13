#!/usr/bin/env bash
# Both-apps parity driver (TEST-03 / D-01): the SAME unmodified shared Cypress specs in
# vue/cypress/integration/ run against the Vue 3 app (vue/next, Vite) AND the frozen Vue 2 app
# (vue/src, vue-cli), then the Vue-2-construct grep gate runs over vue/next/src.
#
# usage: bash vue/next/scripts/run-parity.sh [--spec <shared-spec-file>]... [--skip-gate]
#   (no args)                      full shared set (vue/cypress/integration/*.spec.js) on both apps
#   --spec devices.spec.js         ONE shared spec on both apps (the cheap both-legs discriminator);
#                                  repeatable. The name is a file under vue/cypress/integration/.
#   --skip-gate                    skip the construct gate (it is already CI-wired in test-vue-next)
#
# Legs, in order (every leg runs; the exit status is non-zero if any leg failed, and the final
# summary names each leg):
#   1. Vue 3  - vue/next/scripts/run-oracle.sh --spec '../cypress/integration/<spec>' (Vite on
#               127.0.0.1:3000). Reaches ONLY the shared specs, never the Vue-3-only specs under
#               vue/next/cypress/integration/.
#   2. Vue 2  - from vue/, the expansion of `yarn test` (start-server-and-test serve ... cy:test)
#               with NODE_OPTIONS=--openssl-legacy-provider VUE_APP_API_HOSTNAME= . vue-cli serves
#               the frozen app on 3000; `cypress run` uses vue/cypress.config.js whose specPattern
#               is exactly the shared folder. node_modules/.bin goes on PATH because
#               start-server-and-test runs the command under /bin/sh, not through yarn.
#   3. gate   - node vue/scripts/check-vue2-constructs.cjs (enforced over next/src). Referenced,
#               not reimplemented: it is already wired in CircleCI test-vue-next.
#
# The [Vue warn] failure hook and the securitypolicyviolation hook come from the frozen shared
# support file (vue/cypress/support/e2e.js), which both legs import; a warning fails the test.
# The script edits nothing under vue/ and never prints the environment. Cypress logs go to
# ${PARITY_LOG_DIR:-${TMPDIR:-/tmp}/thinx-parity}; the per-spec result tables are echoed.
set -uo pipefail

NEXT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VUE_DIR="$(cd "${NEXT_DIR}/.." && pwd)"
LOG_DIR="${PARITY_LOG_DIR:-${TMPDIR:-/tmp}/thinx-parity}"
HOST=127.0.0.1
PORT=3000

specs=()
run_gate=1
while [ "$#" -gt 0 ]; do
  case "$1" in
    --spec) specs+=("$2"); shift 2 ;;
    --skip-gate) run_gate=0; shift ;;
    -h|--help) sed -n '2,29p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *) echo "run-parity: unknown argument '$1'" >&2; exit 2 ;;
  esac
done

mkdir -p "${LOG_DIR}"

# Spec arguments per leg. Full set = the shared glob; Cypress expands it.
v3_spec=()
v2_spec=()
if [ "${#specs[@]}" -eq 0 ]; then
  v3_spec=(--spec '../cypress/integration/*.spec.js')
  v2_spec=(--spec 'cypress/integration/*.spec.js')
  scope="full shared set"
else
  v3_csv=""; v2_csv=""
  for s in "${specs[@]}"; do
    if [ ! -f "${VUE_DIR}/cypress/integration/${s}" ]; then
      echo "run-parity: '${s}' is not a shared spec (vue/cypress/integration/${s})" >&2
      exit 2
    fi
    v3_csv="${v3_csv:+${v3_csv},}../cypress/integration/${s}"
    v2_csv="${v2_csv:+${v2_csv},}cypress/integration/${s}"
  done
  v3_spec=(--spec "${v3_csv}")
  v2_spec=(--spec "${v2_csv}")
  scope="${specs[*]}"
fi

port_free() {
  ! (exec 3<>"/dev/tcp/${HOST}/${PORT}") 2>/dev/null
}

result_v3="skipped"; result_v2="skipped"; result_gate="skipped"
overall=0

echo "== run-parity: scope = ${scope}"

# --- Leg 1: Vue 3 -------------------------------------------------------------------------
echo "== [1/3] Vue 3 leg (run-oracle.sh, Vite)"
if ! port_free; then
  echo "run-parity: ${HOST}:${PORT} is already in use; stop that server first" >&2
  result_v3="FAIL (port busy)"; overall=1
else
  (cd "${NEXT_DIR}" && bash scripts/run-oracle.sh "${v3_spec[@]}" --config video=false) \
    >"${LOG_DIR}/vue3.log" 2>&1
  rc=$?
  if [ "${rc}" -eq 0 ]; then result_v3="PASS"; else result_v3="FAIL (exit ${rc})"; overall=1; fi
fi
echo "-- Vue 3 per-spec results (${result_v3}); log: ${LOG_DIR}/vue3.log"
sed -n '/(Run Finished)/,$p' "${LOG_DIR}/vue3.log" 2>/dev/null | grep -a '✔\|✖\|All specs\|failed' || true

# --- Leg 2: Vue 2 -------------------------------------------------------------------------
echo "== [2/3] Vue 2 leg (vue/ yarn test expansion, vue-cli serve)"
if ! port_free; then
  echo "run-parity: ${HOST}:${PORT} is still in use after the Vue 3 leg" >&2
  result_v2="FAIL (port busy)"; overall=1
else
  (
    cd "${VUE_DIR}" &&
    PATH="${VUE_DIR}/node_modules/.bin:${PATH}" \
    NODE_OPTIONS=--openssl-legacy-provider VUE_APP_API_HOSTNAME= \
      start-server-and-test serve "http://${HOST}:${PORT}/" \
      "cypress run ${v2_spec[0]} '${v2_spec[1]}' --config video=false"
  ) >"${LOG_DIR}/vue2.log" 2>&1
  rc=$?
  if [ "${rc}" -eq 0 ]; then result_v2="PASS"; else result_v2="FAIL (exit ${rc})"; overall=1; fi
fi
echo "-- Vue 2 per-spec results (${result_v2}); log: ${LOG_DIR}/vue2.log"
sed -n '/(Run Finished)/,$p' "${LOG_DIR}/vue2.log" 2>/dev/null | grep -a '✔\|✖\|All specs\|failed' || true

# --- Leg 3: construct gate ----------------------------------------------------------------
echo "== [3/3] Vue 2 construct gate (check-vue2-constructs.cjs over next/src)"
if [ "${run_gate}" -eq 1 ]; then
  (cd "${VUE_DIR}" && node scripts/check-vue2-constructs.cjs) >"${LOG_DIR}/gate.log" 2>&1
  rc=$?
  if [ "${rc}" -eq 0 ]; then result_gate="PASS"; else result_gate="FAIL (exit ${rc})"; overall=1; fi
  tail -n 3 "${LOG_DIR}/gate.log"
fi

# Belt and braces on top of the frozen fail-on-[Vue warn] hook: any [Vue warn] text in a Cypress
# log is a parity failure. The _gate-selftest spec deliberately seeds warnings to prove the hook
# fires, so its passing-test title lines ("Gate self-test: fail-on-[Vue warn]" and the check-mark
# test titles that name it) are excluded; a real warning surfaces in a failing test's error text.
count_warns() {
  grep -a '\[Vue warn\]' "$1" 2>/dev/null | grep -avc 'Gate self-test\|^ *✓' || true
}
warns_v3=$(count_warns "${LOG_DIR}/vue3.log")
warns_v2=$(count_warns "${LOG_DIR}/vue2.log")
if [ "${warns_v3:-0}" -ne 0 ] || [ "${warns_v2:-0}" -ne 0 ]; then
  echo "run-parity: [Vue warn] seen in logs (vue3=${warns_v3:-0}, vue2=${warns_v2:-0})" >&2
  overall=1
fi

echo "== run-parity summary: scope='${scope}'"
echo "   Vue 3 leg : ${result_v3}"
echo "   Vue 2 leg : ${result_v2}"
echo "   gate      : ${result_gate}"
echo "   [Vue warn]: vue3=${warns_v3:-0} vue2=${warns_v2:-0}"
if [ "${overall}" -eq 0 ]; then echo "   PARITY: PASS"; else echo "   PARITY: FAIL" >&2; fi
exit "${overall}"
