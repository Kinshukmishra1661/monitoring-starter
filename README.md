# monitoring-starter

Monitoring for a small production setup (one server, its containers, and the websites or APIs it serves) that you can start with one command and keep as code.

```bash
cp .env.example .env                                   # set a Grafana admin password
echo "<telegram bot token>" > secrets/telegram_bot_token
# put your chat id in alertmanager/alertmanager.yml and your URLs in prometheus/targets/sites.yml
docker compose up -d
ssh -L 3000:127.0.0.1:3000 your-server                 # then open http://localhost:3000
```

## What's in it

| Part | Job |
|---|---|
| Prometheus | Collects metrics every 30s, keeps 30 days, evaluates alert rules |
| node-exporter | Server CPU, memory, disk, network |
| blackbox-exporter | Checks each URL in `sites.yml`: up or down, response time, TLS certificate expiry |
| Loki + Alloy | Every container's logs, searchable in Grafana, kept 7 days |
| Alertmanager | Sends alerts to Telegram (Slack example included), groups them, and sends "resolved" messages |
| Grafana | A provisioned **Service overview** dashboard: sites up/down, firing alerts, days to TLS expiry, response times, CPU, memory, disk, and error lines from logs |

## Alerts

Each alert says what's wrong and what to check first:

| Alert | Fires when |
|---|---|
| TargetDown | A monitored component stops answering for 2 minutes |
| SiteDown | A URL fails for 2 minutes |
| SiteSlow | Average response time is over 2s for 10 minutes (muted while the site is down) |
| CertificateExpiringSoon | A TLS certificate has less than 14 days left |
| HighCpu | Over 90% for 15 minutes |
| LowMemory | Less than 10% available for 10 minutes |
| DiskAlmostFull | Less than 10% free |
| DiskWillFillIn24h | The 6-hour trend says the disk fills within a day |

The `for:` durations stop one-off blips from waking anyone up. `prometheus/tests/alerts_test.yml` unit-tests the rules with `promtool`. For example, it checks that a 1-minute outage does **not** alert and a 3-minute one does.

## Security defaults

- Every UI listens on `127.0.0.1` only. Reach Grafana through an SSH tunnel or a reverse proxy with authentication.
- Grafana: no sign-up, no anonymous access, and the admin password comes from `.env` (compose refuses to start without it).
- The Telegram token is read from a file in `secrets/`, which is git-ignored, and never sits in a config file.
- Image versions are pinned.

## What CI checks

`.github/workflows/ci.yml`, on every push:
1. Validates every config with the real tools: `promtool check config/rules`, `promtool test rules`, `amtool check-config`, Loki `-verify-config`, `alloy fmt`, `docker compose config`.
2. Starts the whole stack and checks:
   - every scrape target is up
   - the uptime probe succeeds
   - 8 alert rules are loaded
   - container logs arrive in Loki
   - the dashboard is provisioned
3. Saves a screenshot of the dashboard as a build artifact.

## Adapting it

- **More servers:** run `node-exporter` on each and add them to the `node` job.
- **Your app's metrics:** add a scrape job for its `/metrics` endpoint.
- **Database:** add `postgres-exporter` with a read-only monitoring user.
- **Managed alternative:** the same rules and dashboard work with Grafana Cloud. Point Prometheus `remote_write` and Alloy at it.

## License

MIT
