# Architecture decision records

These records explain choices that shape the current implementation. The original design used identifiers D1–D10. The table below connects those proposals to the code and identifies the work still on the [roadmap](../guides/roadmap.md).

| Record | Decision | Status |
| --- | --- | --- |
| [ADR-0001](0001-step-functions-standard.md) | Run escalation timers in Step Functions Standard. | Accepted |
| [ADR-0002](0002-dynamodb-single-table.md) | Store incident and roster data in one on-demand DynamoDB table. | Accepted |
| [ADR-0003](0003-sqs-fifo.md) | Deliver alert batches through SQS FIFO. | Accepted |
| [ADR-0004](0004-api-gateway-rest-v1.md) | Expose webhooks and public status through API Gateway REST v1. | Accepted |
| [ADR-0005](0005-eventbridge-rule.md) | Poll the iCal feed with a scheduled EventBridge rule. | Accepted |
| [ADR-0006](0006-typescript-cdk.md) | Define AWS infrastructure with TypeScript CDK. | Accepted |
| [ADR-0007](0007-markdown-and-vite.md) | Author the documentation in Markdown and render it with React and Vite. | Accepted |

## Crosswalk from design v0.1

| Original ID | Current disposition |
| --- | --- |
| D1 · Durable escalation | Implemented as a Standard workflow with a policy-driven wait. [ADR-0001](0001-step-functions-standard.md) |
| D2 · HTTP API | Superseded by REST v1 for compatibility with the local end-to-end environment. [ADR-0004](0004-api-gateway-rest-v1.md) |
| D3 · Single-table storage | Implemented with on-demand billing, TTL and GSI1. [ADR-0002](0002-dynamodb-single-table.md) |
| D4 · FIFO by fingerprint | Implemented with a refinement. The FIFO group follows the envelope routing key. The downstream incident fingerprint identifies an open group in DynamoDB. [ADR-0003](0003-sqs-fifo.md) |
| D5 · Git-managed YAML | The proposed `bananactl apply` workflow is future work. The local stack seeds policies and roster data through a Go utility. [Seed utility](../../backend/tools/seed/main.go) |
| D6 · Cognito and webhook tokens | Webhook credentials are implemented. Human sign-in, Cognito and CLI authorization remain proposals. [ADR-0004](0004-api-gateway-rest-v1.md) |
| D7 · Google Calendar iCal | The sync handler polls an iCal URL and writes materialized shifts to DynamoDB. The local stack serves a fixture at that URL. [ADR-0005](0005-eventbridge-rule.md) |
| D8 · Telegram first | The notifier sends messages and the callback handler processes button presses. iOS remains a roadmap item. [Telegram adapter](../../backend/internal/adapter/telegramx/client.go) |
| D9 · Grafana SLA board | The shipped public board is a React app backed by the status API. The Grafana/EMF observability proposal remains on the roadmap. [Status board](../../apps/status-board/src/Board.tsx) |
| D10 · Hexagonal Go | The Go domain and ports are separate from external adapters. A standalone RKE2 deployment and alternate timer implementation remain proposals. [Port definitions](../../backend/internal/ports/ports.go) |

The draft also proposed Terraform under G8 and EventBridge Scheduler in its architecture diagram. Their replacements are recorded in ADR-0006 and ADR-0005. Original goals, estimates and review questions are preserved in the [v0.1 design](../archive/design-v0.1.md).

## Write a decision record

Copy the [template](template.md) to the next four-digit number and give it a short descriptive filename. Document the concrete problem, choice, alternatives, consequences and supporting evidence. Add the record to this index. Use **Proposed** for a pending choice, **Accepted** for an adopted choice and **Superseded** with a link to the decision that replaced it.
