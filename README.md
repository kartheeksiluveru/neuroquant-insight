# NeuroQuant Insight

NeuroQuant's adaptive market intelligence application. The repository owns its application, data-processing, scheduling, and AI-provider architecture.

## Development

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

## AI workflows

The server-side AI layer uses a replaceable provider interface, with Gemini as its first provider. Configure `AI_PROVIDER`, `GEMINI_API_KEY`, and optionally `GEMINI_MODEL` as server-only environment variables. See [AI infrastructure](docs/ai-infrastructure.md) for endpoint contracts, deployment secret setup, workflows, and verification. Do not put API keys in browser-visible `VITE_` variables.

## 10-minute cycle scheduler

The GitHub Actions workflow `.github/workflows/neuroquant-10m-cycle.yml` calls the deployed cycle endpoint every 10 minutes. In the repository's **Settings → Secrets and variables → Actions**, add these repository secrets:

- `NEUROQUANT_APP_URL`: the deployed app base URL, without a trailing slash.
- `CRON_SECRET`: the same secret configured as `CRON_SECRET` (or `LOVABLE_CRON_SECRET`) in the deployment environment.

You can start a cycle manually from the workflow's **Run workflow** action. A 409 response means a cycle is already in progress and is treated as a successful skip.

### cron-job.org alternative

Create a job with:

- **URL:** `https://<your-vercel-domain>/api/cycle/10m`
- **Schedule:** every 10 minutes
- **Method:** `POST`
- **Header:** `Authorization: Bearer <YOUR_CRON_SECRET>`
