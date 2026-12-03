# Architecture

Six Go Lambda handlers connect Alertmanager, Telegram and a public status board. CDK defines the infrastructure in TypeScript. A durable queue separates accepting a webhook from the work of finding a responder.

## From alert to acknowledgement

1. **Accept.** API Gateway routes a webhook to `ingest`. It checks the integration key, normalizes the alerts and publishes an envelope to SQS FIFO. A successful publish yields HTTP 202.
2. **Group.** `processor` reads one envelope at a time. It groups alerts by integration and the `alertname`, `namespace` and `service` labels. A conditional DynamoDB write claims the open incident for that fingerprint. Matching alerts join that incident. A new group starts one Step Functions Standard escalation.
3. **Notify.** Each execution invokes `notify` for the current policy step. It checks the incident state, resolves the recipient and sends the Telegram message. The state machine waits for the configured interval. If the incident is still firing, the next step can page a named user or a group chat. The final step can repeat up to 50 additional times, subject to the execution's 12-hour timeout.
4. **Respond.** A Telegram button sends a webhook to `callback`. Ack records the responder and moves the incident to `acked`. Resolve marks it `resolved`. Silence records an acknowledgement and a one-hour silence deadline. The handler requests a stop to the execution and updates the original Telegram message. A resolved Alertmanager batch can also close the group.

Two handlers run outside that path. An EventBridge rule calls `schedule` every five minutes to materialize shifts from the iCalendar feed. At page time, the notifier queries the stored shifts and uses the fallback contact when it cannot find a current responder. The read-only `status` handler reads incident state and SLI rollups for the public board.

## Three different identities

| Key | Inputs | Job |
| --- | --- | --- |
| FIFO message group ID | Integration key and Alertmanager group key, with a first-alert label fallback | Keep deliveries for a subject ordered |
| FIFO deduplication ID | Integration key and exact request body | Collapse identical retries during the queue's deduplication window |
| Incident fingerprint | Integration key and configured grouping labels (currently a fixed list) | Join distinct alerts about the same problem |

For example, two alerts for the same service and alert name with different pod labels can increase one incident's alert count. A byte-identical redelivery inside the FIFO window is filtered before the processor sees it.

## Source layout

| Directory | Responsibility |
| --- | --- |
| `backend/cmd/` | Lambda entry points and orchestration |
| `backend/internal/domain/` | Parsing, grouping, schedule selection, policy steps and board calculations |
| `backend/internal/ports/`, `backend/internal/adapter/` | Service interfaces and DynamoDB, SQS, Step Functions and Telegram integrations |
| `backend/tools/`, `deploy/local/` | Mock Telegram, seed data, Alertmanager configuration and calendar fixture |
| `infra/cdk/` | CDK entry point, constructs and infrastructure tests |
| `apps/status-board/` | S3-hosted board and console shell |
| `apps/docs-site/`, `docs/` | Documentation renderer, demo and Markdown sources |
| `tests/e2e/` | End-to-end harness and sample alerts |

The domain package uses Go types and pure functions, so its tests can run without AWS. The separate board app fetches the public status endpoint and serves real documents at `/` and `/console/`. Its uptime strip pairs colors with text labels and a table so a reader can identify days with missed targets using either view.

Continue to the [technical reference](../reference/README.md) for wire and storage details or the [ADR index](../adr/README.md) for the design decisions.
