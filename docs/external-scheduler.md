# External hourly scheduler (cron-job.org)

GitHub's `schedule` event is best-effort and drops a large share of hourly fires
(observed: 8 runs in ~68 h). The primary scheduler is now **cron-job.org**,
which POSTs directly to the app endpoint. GitHub Actions (`hourly-cycle.yml`)
remains as a fallback; the server-side cycle lock returns `409 already_running`
when both fire in the same window, so overlap is safe.

## Provision

1. Create a free account at https://console.cron-job.org and generate an API key
   (Settings -> API key). Treat it like a password.
2. Run the setup script with the key and the app secrets (never commit these):

   ```sh
   CRONJOB_ORG_API_KEY=... \
   APP_URL=https://<your-app> \
   CYCLE_CRON_SECRET=... \
   bash scripts/setup-cronjob-org.sh
   ```

   The script is idempotent: it updates the existing "NeuroQuant hourly cycle"
   job if present, otherwise creates it. Re-run it to change the URL or secret.

3. Dry-run without touching the API:

   ```sh
   CRONJOB_ORG_API_KEY=x APP_URL=https://example.test CYCLE_CRON_SECRET=x \
     DRY_RUN=1 bash scripts/setup-cronjob-org.sh
   ```

## What it creates

- Title: `NeuroQuant hourly cycle`
- URL: `${APP_URL}/api/cycles/hourly`
- Method: POST, header `Authorization: Bearer ${CYCLE_CRON_SECRET}`
- Timeout: 60s
- Schedule: every hour at minute 7, UTC
- Notifications: on failure (1 failure), on auto-disable, on TLS cert expiry
- Responses saved for debugging

## Verify

- cron-job.org Console -> job history shows HTTP 200 with `status: "complete"`.
- The GitHub Actions run for the same hour may show `cycle already running, skipping`
  (exit 0) when cron-job.org won the race; that is expected.

## Fallback

If cron-job.org is unavailable, GitHub Actions still fires at `7 * * * *` and
runs the same verification logic. To make GitHub the sole scheduler again,
disable the cron-job.org job in its console (do not delete the script).

## Security

- The cycle secret is stored in cron-job.org's job headers, not in this repo.
- Never commit `CRONJOB_ORG_API_KEY`, `APP_URL`, or `CYCLE_CRON_SECRET`.
- Enable IP restrictions on the cron-job.org API key when possible.
