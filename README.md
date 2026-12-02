# Neuroquant Insight Compass

Imported website: https://v0-neuroquant.vercel.app/

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://neuroquant-insight-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bafac8e7-f03f-4c35-991a-ca24daf51b6c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## 10-minute cycle scheduler

The GitHub Actions workflow `.github/workflows/neuroquant-10m-cycle.yml` calls the deployed
cycle endpoint every 10 minutes. In the repository's **Settings → Secrets and variables → Actions**,
add these repository secrets:

- `NEUROQUANT_APP_URL`: the base URL of the deployed app, without a trailing slash.
- `CRON_SECRET`: the same secret configured as `CRON_SECRET` (or `LOVABLE_CRON_SECRET`) in the
  deployment environment.

You can start a cycle manually from the workflow's **Run workflow** action. A 409 response means a
cycle is already in progress and is treated as a successful skip.

### cron-job.org alternative

As a zero-cost alternative to GitHub Actions, create a cron-job.org job with:

- **URL:** `https://<your-vercel-domain>/api/cycle/10m`
- **Schedule:** every 10 minutes
- **Method:** `POST`
- **Header:** `Authorization: Bearer <YOUR_CRON_SECRET>`
