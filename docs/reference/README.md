# Technical reference

The local API base is `http://localhost:4566/_aws/execute-api/bananalocal/prod`. On AWS, use the stack's `ApiUrl` output. Requests and responses use JSON.

## Alertmanager webhook

`POST /v1/int/{key}/alertmanager` accepts an Alertmanager v4 webhook with at least one alert. Common labels and annotations apply to each alert, with per-alert values taking precedence. A minimal example follows.

```json
{
  "version": "4",
  "status": "firing",
  "groupKey": "checkout-high-error-rate",
  "commonLabels": { "severity": "critical" },
  "alerts": [{
    "status": "firing",
    "labels": { "alertname": "HighErrorRate", "service": "checkout" }
  }]
}
```

| HTTP status | Meaning |
| --- | --- |
| 202 | SQS accepted the batch. The response contains the alert count in `accepted` and the FIFO group ID in `routingKey`. |
| 400 | Malformed body or empty alert list |
| 401 | Unrecognized integration key |
| 503 | Queue publish failed. The sender can retry. |

Run `make smoke` to try the fixture against the local endpoint. A batch whose alerts are all resolved for an incident fingerprint closes the matching open incident.

## Telegram callback

`POST /v1/tg/{secret}/webhook` receives Telegram updates. The handler requires the configured secret in the path. If the request includes `X-Telegram-Bot-Api-Secret-Token`, the value must match. `make link` registers that header value with the local Telegram mock.

The bot's inline keyboard sends `ack:<groupID>`, `res:<groupID>` or `sil:<groupID>:3600`. Successful actions return 200 with `group`, `state` and `by`. Repeating a transition to the same state returns 200 with `repeat: true`. Updates without a callback are ignored with 200. An invalid action returns 400, a credential mismatch 401, a backward state transition 409 and a storage or processing failure 500.

## Public board

`GET /v1/status` returns the board without credentials, allows any origin and sets `Cache-Control: public, max-age=15`. If a board query fails, the endpoint returns 500 with `health: "degraded"` and an error message.

| Field | Meaning |
| --- | --- |
| `generatedAt`, `health` | UTC generation time and one of `operational`, `degraded` or `down` |
| `slis` | Four indicators with their target, actual percentage, daily counts, window and error budget |
| `activeIncidents` | Firing and acknowledged incidents, with up to 20 of each |
| `recentIncidents` | Up to the 20 most recently resolved incidents |
| `mtta`, `mttr` | Mean time to acknowledge and resolve, in seconds, each with its sample size among recent resolved incidents |

An active critical incident sets health to `down`. Other active incidents or a missed indicator target set it to `degraded`. Otherwise the board reports `operational`.

| Indicator key | Good event | 28-day target |
| --- | --- | --- |
| `ingest_availability` | The webhook request avoided a 5xx response | 99.9% |
| `notification_latency` | The first message went out within 30 seconds | 99% |
| `delivery_success` | The provider confirmed receipt of the message | 99.5% |
| `escalation_correctness` | The escalation step ran within 30 seconds of its scheduled time | 99% |

The board divides the sum of good events by the sum of total events. An empty window displays 100%. The target determines the time-equivalent error budget. Local seed data supplies example counts to exercise the display.

## DynamoDB keys

The table has string keys `pk` and `sk`, on-demand billing, TTL on `ttl` and a secondary index `GSI1` with keys `gsi1pk` and `gsi1sk`.

| Partition key | Sort key | Record or access pattern |
| --- | --- | --- |
| `AG#<id>` | `META` | Incident state, count, representative alert and notification details |
| `AG#<id>` | `LOG#<timestamp>` | One timeline event |
| `FP#<fingerprint>` | `OPEN` | Conditional pointer to the current group |
| `EP#<id>` | `STEP#<order>` | One ordered escalation step |
| `SCHED#<id>` | `SHIFT#<start>` | Calendar shift with a user, start and end |
| `USER#<id>` | `CONTACT#telegram` | User-to-chat mapping |
| `SLO#<indicator>` | `DAY#<date>` | Daily good and total event counts |

Incident metadata is indexed under `STATE#firing`, `STATE#acked` or `STATE#resolved`. This lets the board query the latest incidents by state. A new incident's ID combines the opening Unix timestamp and the first eight characters of its fingerprint.

## Environment settings

`infra/cdk/lib/config.ts` supplies the environment selected by CDK. Both environments use the `primary` schedule. The local Telegram base is `http://mock-telegram:8081` and the calendar URL is `http://ical/oncall.ics`. The local API stage throttles at 200 requests per second with a burst of 400. The production values are 50 and 100. See the [deployment guide](../guides/deployment.md) for the inputs needed before a real AWS rollout.

## Make targets

Run `make help` from the repository root for the full list. These targets operate on the local stack.

| Task | Command |
| --- | --- |
| Build the handlers and mock Telegram binary | `make build` |
| Provision the local stack, seed data and publish the board | `make all` |
| Refresh the calendar after changing the fixture | `make sync-schedule` |
| Send a webhook directly or send an alert through Alertmanager | `make smoke` or `make fire` |
| Inspect messages, acknowledge the newest page or inspect escalation | `make messages`, `make ack`, `make sfn` |
| Fetch the public status or open the board | `make status`, `make open` |
| Tail the processor's Lambda logs | `make logs F=Processor` |
| Run unit and infrastructure tests or exercise the deployed stack | `make test` or `make e2e` |
