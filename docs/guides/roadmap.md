# Implementation status and roadmap

The repository implements the local paging loop. An Alertmanager webhook can open an incident, a calendar shift identifies the first responder, and the Telegram buttons update the incident. The Step Functions execution advances the policy while the incident is firing. A public board shows the current state.

| Area | Available today | Proposed or pending |
| --- | --- | --- |
| Routing and policy | Incident grouping by integration and labels, a seeded escalation policy with on-call, named-user and group-chat steps | Configurable routing policies and the `bananactl` management CLI |
| Responder workflow | Telegram Ack, Resolve and Silence 1h buttons, calendar synchronization and seeded contacts | Contact self-registration and an authenticated operations console |
| Status and operations | Public board, incident history, MTTA, MTTR and display of 28-day SLI rollups | Production collection of the rollup data, monitoring and real-AWS acceptance checks |
| Deployment | CDK stack, LocalStack environment and repeatable local setup | Production secret integration, a board domain with HTTPS and validation against live services |

The original design also discusses iOS notifications if Telegram is insufficient, followed by possible extra channels and multi-region operation. These are historical proposals. Their estimates and phase numbers describe the initial design. Consult the [archived v0.1 design](../archive/design-v0.1.md), the [decision records](../adr/README.md) and the [current test coverage](testing.md) when assessing a proposed change.
