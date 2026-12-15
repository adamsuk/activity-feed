# Alert relay runbook

`POST /alert` receives a Cloudflare Workers Observability alert webhook and opens a GitHub
issue labelled `factory` and `factory:triage`. Cloudflare webhooks cannot authenticate to
GitHub, so the Worker does it. Part 2 of #49 (part 1 is #55).

Behaviour: a missing or wrong `cf-webhook-auth` header gets 401 and creates nothing. If no
secret is configured the relay rejects everything. The fingerprint is a hash of the policy name
and the error text; while an open `factory` issue carries that fingerprint in its title
(`[alert <fingerprint>]`), repeats create no new issue. The payload is fenced as untrusted data.

## What the maintainer creates

1. **Alert policy**: Workers Observability error alert for the `activity-feed` Worker.
2. **Webhook destination**: a generic webhook pointing at `https://<worker-host>/alert`, with
   its secret set to a long random value (this is what Cloudflare sends as `cf-webhook-auth`).
3. **Worker secrets** (`wrangler secret put <NAME>`; never commit values):
   - `ALERT_WEBHOOK_SECRET`: the same value as the destination secret.
   - `ALERT_GITHUB_TOKEN`: a fine-grained token limited to this repo with Issues read and write.
   - `ALERT_GITHUB_REPO` (optional, plain var): `owner/repo`, defaults to `adamsuk/activity-feed`.

Not yet verified against a live Cloudflare alert: the exact payload field names. The relay
reads `name`, `data.error`, `data.message` and `text`, and falls back to empty strings.
