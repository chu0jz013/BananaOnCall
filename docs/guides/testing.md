# Test a change

Run these commands from the repository root. Install the CDK dependencies with `npm ci --prefix infra/cdk` first.

| What changed | Command | What it exercises |
| --- | --- | --- |
| Alert parsing, grouping, policy, roster or service-level calculations | `(cd backend && go test ./...)` | Go packages and domain unit tests |
| Infrastructure | `npm --prefix infra/cdk test` | Cross-compiled Lambda assets and Jest assertions on the synthesized template |
| Backend and infrastructure together | `make test` | Both suites above |
| Status board UI | `make web-build` | Type checking and production build for the board, console and error page |
| Docs or browser simulation | `cd apps/docs-site && npm ci && npm test && npm run build` | Demo engine and published documentation build |

## Exercise the full alert loop

```sh
make all
make e2e
```

Use a local stack seeded with the default 20-second escalation waits. The suite sends a webhook, checks the accepted alert becomes an incident, then checks grouping, exact redelivery, notification, escalation, acknowledgement and resolution. It also sends an alert through the actual Alertmanager container, reads the public board and checks the S3 pages. Each assertion prints its related requirement where applicable. See the [v0.1 requirement IDs](../archive/design-v0.1.md).

Each run gives its alerts a unique name. SQS FIFO deduplicates identical messages for five minutes after a send, and Alertmanager waits for its repeat interval before notifying again about a known group. The unique name lets consecutive runs exercise a fresh incident.

For a quick manual check, run `make smoke` and look for `accepted` in the JSON response. To inspect timing or a button press, follow the [local troubleshooting commands](local-development.md).

## Limits of local tests

FR-3.7 covers recovery after a restart. A disposable LocalStack account cannot demonstrate Step Functions persistence on AWS. FR-8.1 covers CloudWatch Embedded Metric Format extraction, which this LocalStack setup does not emulate. The suite reports these gaps explicitly.
