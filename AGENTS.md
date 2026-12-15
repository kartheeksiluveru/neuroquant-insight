## Project ownership and safe changes

- NeuroQuant's repository owns its application, build, AI, and deployment
  architecture. Model calls use the independent server-side provider
  abstraction; select the provider with `AI_PROVIDER`. Gemini is the initial
  provider, and future adapters must implement the same interface. Workflows
  must not contain provider-specific API calls. Do not use a third-party AI
  gateway. Store provider credentials only in server-side environment secrets.
- Do not add or edit `supabase/migrations/` or `drizzle/` unless an explicit task
  authorizes database schema work.
- Do not hand-edit files whose headers identify them as automatically generated.
- Do not commit secret values or expose them through browser-visible variables.
- Avoid rewriting published Git history through force-pushes, rebases, amended
  commits, or squashes.

- News providers live in server-only plugin modules and return one browser-safe news schema; this isolates feed failures and keeps credentials off the client.
- The news wire uses a route-primed Query cache with 20-second refreshes and the same aggregation service as its HTTP endpoint; this keeps initial and refreshed data consistent.
- Never infer a zero-news anomaly from failed feeds, a truncated news list, or simulated prices; incomplete coverage cannot establish zero public catalysts.
