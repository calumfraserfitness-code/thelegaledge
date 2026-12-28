# WHOOP integration rollout

This change is based on the production release branch and does not change workouts, nutrition, check-ins, or other wearable ingest records.

## WHOOP developer setup
Create a Legal Edge application in the [WHOOP Developer Dashboard](https://developer.whoop.com/). Configure its single callback URL:
`https://baxvhilvrhshlfizakak.supabase.co/functions/v1/whoop`.

Optionally register the same URL as a **v2 webhook**. Signed update/delete events queue the next import; hourly reconciliation also covers missed events and non-webhook metrics.

Select scopes: offline, read:profile (only the provider account ID is retained), read:recovery, read:cycles, read:sleep, read:workout, read:body_measurement. Sandbox supports up to 10 members under current WHOOP tier rules.

In Supabase Edge Function Secrets, set `WHOOP_CLIENT_ID`, `WHOOP_CLIENT_SECRET`, and `WHOOP_TOKEN_KEY` (a securely generated unique random secret of at least 32 characters). Never put secrets into Git or the browser. The token key encrypts per-client credentials and must be retained for their lifetime.

## Controlled release
1. Apply the migration; confirm both tables have RLS enabled, no grants to anon or authenticated, and service-only grants. The migration deliberately does not enable cron.
2. Deploy function `whoop` with JWT gateway verification disabled because WHOOP callback and server worker cannot supply a Supabase JWT. POST client actions independently validate the Supabase session and client ownership; worker validates the preexisting server-only worker credential. The OAuth GET callback validates and consumes an expiring one-time state and rechecks the owner.
3. Deploy client revision; Ryan signs into his own account, opens Account → Connected health, selects WHOOP and authorizes. The coach can see the same data but cannot connect/disconnect another person's account.
4. Click Sync now. Compare readings against WHOOP across at least one scored recovery, sleep, cycle and workout, including local timezone and missing values.
5. Enable automatic hourly data reconciliation through the existing health worker: `select cron.schedule('legal-edge-whoop-sync','*/5 * * * *','select private.dispatch_whoop_sync();');`. The worker claims due connections and imports on hourly cadence. Check last successful sync, retry, and disconnect with a consenting test account. WHOOP may impose request or member limits. No live wearable account has been tested by the implementation author.
6. Disable cron with `select cron.unschedule('legal-edge-whoop-sync');` if needed.

The current implementation imports a rolling 90-day snapshot (up to 500 records per collection) rather than indefinite history or per-second streaming. The dashboard reports last sync; provider data is not fabricated. Measurements depend on hardware, API availability, and granted scopes. WHOOP does not expose every app-only feature via the standard API. No employer-facing data paths were added.

## Checks
`node supabase/tests/whoop-model.mjs` and from client-app-v3 `node tests-whoop.cjs` after dependencies are installed. Run the existing full app regression suite before promoting to production.
