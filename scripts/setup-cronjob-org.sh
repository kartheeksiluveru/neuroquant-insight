#!/usr/bin/env bash
# Provision (or update) a cron-job.org job that triggers the NeuroQuant hourly
# cycle every hour at :07 UTC. GitHub Actions remains the fallback scheduler.
#
# Usage:
#   CRONJOB_ORG_API_KEY=... \
#   APP_URL=https://... (or NEUROQUANT_APP_URL) \
#   CYCLE_CRON_SECRET=... \
#   bash scripts/setup-cronjob-org.sh
#
# Optional:
#   DRY_RUN=1   Print the request payload and exit without calling the API.
#
# Secrets are read from the environment only and are never printed.
set -euo pipefail

API_BASE="https://api.cron-job.org"
JOB_TITLE="NeuroQuant hourly cycle"

: "${CRONJOB_ORG_API_KEY:?Set CRONJOB_ORG_API_KEY (cron-job.org Console -> Settings -> API key)}"

app_url="${APP_URL:-${NEUROQUANT_APP_URL:-}}"
: "${app_url:?Set APP_URL or NEUROQUANT_APP_URL}"
secret="${CYCLE_CRON_SECRET:-}"
: "${secret:?Set CYCLE_CRON_SECRET}"

app_url="${app_url%/}"
endpoint="${app_url}/api/cycles/hourly"
api_auth="Authorization: Bearer ${CRONJOB_ORG_API_KEY}"

# Build the job payload with jq so secrets never touch shell argument lists.
payload="$(jq -n \
  --arg url "$endpoint" \
  --arg title "$JOB_TITLE" \
  --arg secret "$secret" \
  '{
    job: {
      title: $title,
      url: $url,
      enabled: true,
      saveResponses: true,
      requestMethod: 1,
      requestTimeout: 60,
      redirectSuccess: false,
      extendedData: { headers: { Authorization: ("Bearer " + $secret) }, body: "" },
      schedule: { timezone: "UTC", expiresAt: 0, hours: [-1], mdays: [-1], minutes: [7], months: [-1], wdays: [-1] },
      notification: { onFailure: true, onFailureCount: 1, onSuccess: false, onDisable: true, onSslCertExpiry: true, onSslCertExpirySeconds: 604800, mode: 1, selectedChannels: [] }
    }
  }')"

redact() {
  printf '%s\n' "${1:0:500}" | sed -E 's/([Bb]earer[[:space:]]+)[A-Za-z0-9._~+\/=-]+/\1[REDACTED]/g'
}

if [[ "${DRY_RUN:-0}" == "1" ]]; then
  echo "DRY RUN: would provision cron-job.org job"
  echo "  title:    ${JOB_TITLE}"
  echo "  url:      ${endpoint}"
  echo "  method:   POST"
  echo "  schedule: every hour at :07 UTC"
  echo "  timeout:  60s"
  echo "  payload:  (secret-bearing; not printed)"
  exit 0
fi

# Find an existing job with this title (idempotent).
existing_id="$(curl --silent --show-error \
  -H 'Content-Type: application/json' \
  -H "$api_auth" \
  "${API_BASE}/jobs" \
  | jq -r --arg t "$JOB_TITLE" '.jobs[]? | select(.title == $t) | .jobId' | head -n 1 || true)"

if [[ -n "${existing_id}" ]]; then
  echo "Updating existing cron-job.org job ${existing_id}..."
  http_code="$(curl --silent --show-error --output /tmp/cj_resp.json --write-out '%{http_code}' \
    -X PATCH -H 'Content-Type: application/json' -H "$api_auth" \
    -d "$payload" "${API_BASE}/jobs/${existing_id}")"
  if [[ "$http_code" != "200" ]]; then
    echo "cron-job.org PATCH failed (HTTP ${http_code}):" >&2
    redact "$(cat /tmp/cj_resp.json)" >&2
    rm -f /tmp/cj_resp.json
    exit 1
  fi
  job_id="${existing_id}"
else
  echo "Creating new cron-job.org job..."
  http_code="$(curl --silent --show-error --output /tmp/cj_resp.json --write-out '%{http_code}' \
    -X PUT -H 'Content-Type: application/json' -H "$api_auth" \
    -d "$payload" "${API_BASE}/jobs")"
  if [[ "$http_code" != "200" ]]; then
    echo "cron-job.org PUT failed (HTTP ${http_code}):" >&2
    redact "$(cat /tmp/cj_resp.json)" >&2
    rm -f /tmp/cj_resp.json
    exit 1
  fi
  job_id="$(jq -r '.jobId // empty' /tmp/cj_resp.json)"
  if [[ -z "$job_id" ]]; then
    echo "cron-job.org did not return a jobId." >&2
    redact "$(cat /tmp/cj_resp.json)" >&2
    rm -f /tmp/cj_resp.json
    exit 1
  fi
fi
rm -f /tmp/cj_resp.json

# Confirm the resulting job.
details="$(curl --silent --show-error \
  -H 'Content-Type: application/json' \
  -H "$api_auth" \
  "${API_BASE}/jobs/${job_id}")"
echo "cron-job.org job ready:"
echo "  jobId:          $(printf '%s' "$details" | jq -r '.jobDetails.jobId')"
echo "  title:          $(printf '%s' "$details" | jq -r '.jobDetails.title')"
echo "  enabled:        $(printf '%s' "$details" | jq -r '.jobDetails.enabled')"
echo "  method:         $(printf '%s' "$details" | jq -r '.jobDetails.requestMethod') (1=POST)"
echo "  url:            $(printf '%s' "$details" | jq -r '.jobDetails.url')"
echo "  schedule:       hours=$(printf '%s' "$details" | jq -c '.jobDetails.schedule.hours') minutes=$(printf '%s' "$details" | jq -c '.jobDetails.schedule.minutes') tz=$(printf '%s' "$details" | jq -r '.jobDetails.schedule.timezone')"
echo "  nextExecution:  $(printf '%s' "$details" | jq -r '.jobDetails.nextExecution')"
echo "GitHub Actions remains the fallback scheduler (hourly-cycle.yml, cron 7 * * * *)."
