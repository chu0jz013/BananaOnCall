# BananaOnCall design v0.1

**Historical proposal · August 22, 2026 · Awaiting review · Apache-2.0**

This is the English edition of the original Vietnamese design. Its requirements, proposed architecture, estimates and open questions reflect the review draft. For implemented choices, see the [ADR index](../adr/README.md). For outstanding work, see the [roadmap](../guides/roadmap.md).

The proposed AWS serverless engine receives Alertmanager alerts, groups them, finds the responder on duty in Google Calendar and sends a Telegram message with an Ack button. It escalates until someone responds.

| Time on the `ep-critical` clock | Recipient |
| --- | --- |
| T+0s | Telegram direct message to the primary responder. |
| T+5m | Page the secondary responder if the alert is unacknowledged. |
| T+10m | Page the whole team in the war room group chat. |
| Every 10m thereafter | Repeat up to 50 times, then notify an administrator. |

Acknowledgment stops the clock at any point. The proposed incident states were `FIRING`, `ACKED`, `RESOLVED` and `SILENCED`. The proposed stack used Go, Terraform and DynamoDB.

## 01. Ten decisions for review

The draft asked reviewers to approve each choice before implementation. All prices and service assumptions in this archive are historical estimates from that draft.

| ID | Proposed choice | Reasoning in v0.1 |
| --- | --- | --- |
| D1 | Step Functions Standard for escalation | Built-in waits and retries, with a traceable execution graph. Estimated premium over a cron sweeper of about USD 1/month. |
| D2 | API Gateway HTTP API | The estimated USD 1 per million requests was a quarter of the REST API price. Includes throttling and custom domain support. |
| D3 | A single on-demand DynamoDB table | No idle capacity charge. TTL cleans up old records. |
| D4 | SQS FIFO with the fingerprint as `MessageGroupId` | Preserves firing-to-resolved order for each alert. The estimate assumed the first million monthly requests were free. |
| D5 | YAML configuration in Git, applied with `bananactl` | Put rotations, escalation policies and routes in one file. Review changes in pull requests and roll them back with Git. Dropping the configuration UI was the largest MVP effort saving. |
| D6 | Cognito with Google for people, tokens for webhooks | The proposal assumed no custom authentication code and a free tier below 50,000 monthly active users. Phase 2 would map Cognito groups to JWT claims for role-based access. |
| D7 | Read Google Calendar through a secret iCal URL | Poll the read-only feed every five minutes without OAuth. The draft cited Grafana OnCall's approach and estimated a week saved. |
| D8 | Deliver Telegram first and consider iOS later | The estimate allowed two to three days to implement free, in-message acknowledgment. Native iOS added a USD 99 annual fee and entitlement approval risk. |
| D9 | Host the SLA board on the existing on-premises Grafana instance | Publish CloudWatch EMF metrics through the CloudWatch data source to a public Grafana dashboard, using existing infrastructure. |
| D10 | Use a hexagonal Go core for Lambda and RKE2 | Keep AWS SDK dependencies out of the domain and provide two adapters for each port. The draft estimated 150 additional lines to preserve deployment portability. |

## 02. Why build it now?

The draft dated the Grafana OnCall OSS archive to March 24, 2026. It identified the shutdown of Cloud Connection on the same date as the loss of SMS, phone and mobile push for self-hosted installations. The team needed a replacement paging path.

| System | Ideas to adopt | Constraints that motivated this design |
| --- | --- | --- |
| Grafana OnCall | Integration → Route → Escalation Chain → Schedule, alert grouping and iCal rotations | Django, Celery, Redis and Postgres imposed idle costs. Notifications depended on Grafana Cloud. |
| GoAlert | Escalation policy → step → target, a single binary and manual shift overrides | Required Twilio and an always-running Postgres instance. Telegram was unavailable. |
| Alertmanager | Reuse the routing tree, label matchers, `group_by` and silence model | Person- and time-based escalation and acknowledgment were the gap BananaOnCall would fill. |
| PagerDuty | Urgency, per-user notification rules, maintenance windows and status pages | Per-user pricing exceeded USD 100/month for a team of five in the draft's estimate. |

## 03. MVP scope

| ID | Goal |
| --- | --- |
| G1 | Receive webhooks from Alertmanager, Grafana Alerting and arbitrary JSON senders. |
| G2 | Group and deduplicate notifications so one problem produces one alert. |
| G3 | Route by label and escalate through multiple timed steps. |
| G4 | Find the on-call responder in Google Calendar. |
| G5 | Send Telegram messages with Ack, Resolve and Silence actions. |
| G6 | Keep a complete timeline for each alert. |
| G7 | Publish an SLA board in Grafana. |
| G8 | Define infrastructure in Terraform and configuration in Git-managed YAML. |

The draft treated scope creep as the largest project risk. It deferred the full web UI in favor of CLI, Grafana and Telegram, iOS to Phase 3, and detailed RBAC beyond the MVP's admin and responder roles. It reserved space in the data model for future multi-tenancy. SMS and voice calls were considered too costly. Incident management, war rooms, postmortems and active-active multi-region deployment were deferred to Phase 4. Machine-learning alert correlation fell outside the MVP.

## 04. Functional requirements

The IDs, numbering gaps and acceptance checks below follow v0.1.

### FR-1 · Ingest

| ID | Requirement | Acceptance check |
| --- | --- | --- |
| FR-1.1 | Receive the Alertmanager webhook. | Return HTTP 202 in under 500 ms at p95. |
| FR-1.2 | Receive Grafana Alerting webhooks. | Use the same contract. |
| FR-1.3 | Map arbitrary webhook fields with JSONPath. | Test with a custom payload. |
| FR-1.4 | Authenticate using a 32-byte integration key in the path. | Return 401 for an invalid key without disclosing information. |
| FR-1.5 | Preserve accepted alerts through downstream failures. | Complete the SQS write before returning 202 and configure a dead-letter queue. |
| FR-1.6 | Suppress duplicate alerts on payload retries. | Use `MessageDeduplicationId` and a conditional write. |

### FR-2 · Grouping and deduplication

| ID | Requirement | Acceptance check |
| --- | --- | --- |
| FR-2.1 | Calculate the SHA-256 fingerprint from the integration and labels in `group_by`. | Ten alerts with one fingerprint trigger one notification. |
| FR-2.2 | Make `group_by` configurable with defaults of `alertname`, `namespace` and `service`. | Apply a YAML change and observe the new grouping. |
| FR-2.3 | Join an open group without restarting escalation. | Increment `alert_count` without sending a new message. |
| FR-2.4 | Create a new group for a recurrence after the previous group closed. | |
| FR-2.5 | Close the group when Alertmanager sends a resolved event. | Record `resolved_by system` in the timeline. |

### FR-3 · Routing and escalation

| ID | Requirement | Acceptance check |
| --- | --- | --- |
| FR-3.1 | Match labels in route order. The first match wins. | Require a default route. |
| FR-3.2 | Support multi-step policies with a target and `wait_after` at each step. | |
| FR-3.3 | Target the on-call responder, a named user or a group chat. | |
| FR-3.4 | Advance when `wait_after` expires without acknowledgment. | With a five-minute wait, the second responder receives the page at 5m ± 15s. |
| FR-3.5 | Stop escalation immediately on acknowledgment or resolution. | |
| FR-3.6 | Repeat the last step until someone answers. | Bound repeats at 50 to handle a sleeping team. |
| FR-3.7 | Keep escalation alive across deployments and Lambda restarts. | Persist state in Step Functions and DynamoDB. |

### FR-4 · On-call schedule

| ID | Requirement | Acceptance check |
| --- | --- | --- |
| FR-4.1 | Sync the Google Calendar iCal feed every five minutes. | The CLI shows the correct responder within five minutes of a calendar edit. |
| FR-4.2 | Map event titles of the form `oncall: name` to users. | |
| FR-4.3 | Support RRULE recurring events. | Test a weekly rotation. |
| FR-4.4 | Answer “Who was on call at time T?” in under 50 ms. | Materialize shifts in the database before the lookup. |
| FR-4.5 | Let a manual override take precedence over the calendar. | Apply it with one CLI command. |
| FR-4.6 | Fall back and notify an administrator if nobody is on call. | Cover both an empty calendar and a sync failure. |
| FR-4.7 | Store UTC and display times in `Asia/Ho_Chi_Minh`. | |

### FR-5 · Notification and response

| ID | Requirement | Acceptance check |
| --- | --- | --- |
| FR-5.1 | Send a Telegram DM with Ack, Resolve, Silence 1h and Runbook buttons. | Ack changes state in under two seconds. |
| FR-5.2 | Link a user's Telegram account with `/link`. | |
| FR-5.3 | Retry Telegram failures three times, then escalate immediately. | Advance before `wait_after` expires. |
| FR-5.4 | Suppress duplicate sends during retries. | Build the deduplication key from group, step, channel and user. |
| FR-5.5 | Edit the original message to read “Acked by @X” on acknowledgment. | |
| FR-5.6 | Include severity, summary, labels, time and links to the runbook and Grafana. | The responder can act from their phone. |
| FR-6.3 | Enforce valid state transitions and return 409 for invalid ones. | Remain idempotent under at-least-once delivery. |
| FR-6.5 | Record the actor, action, time and source of every change in the timeline. | |

### FR-8 · SLA and self-monitoring

| ID | Requirement | Acceptance check |
| --- | --- | --- |
| FR-8.1 | Emit CloudWatch EMF metrics for every event. | |
| FR-8.2 | Build an internal Grafana board for availability, latency, delivery, MTTA and MTTR. | |
| FR-8.3 | Publish uptime, remaining error budget and incident history for end users. | View the board without signing in. |
| FR-8.4 | Run the dead-man switch on independent infrastructure so it can report a BananaOnCall outage. | A canary on RKE2 pings every minute. After more than three minutes of silence, a second Telegram bot alerts the team. |

## 05. Proposed architecture

The section heading in v0.1 called for seven Lambdas. Its diagram names eight handlers when all three scheduled jobs are counted. Each handler has one responsibility, with related endpoints sharing a handler to keep traces understandable.

```text
On-prem RKE2: Alertmanager, Grafana Alerting, Elastic Watcher, CI
  └─ HTTPS → API Gateway HTTP API (custom domain, throttling)
       ├─ ingest: verify + parse → SQS FIFO (group = fingerprint)
       │    └─ processor: deduplicate, group, match route → StartExecution
       │         └─ Step Functions: Notify → Wait → Check → Choice
       │              ├─ DynamoDB: single table, GSI1, TTL
       │              │    AlertGroup, Shift, User, Policy, Route
       │              └─ notifier: look up responder → Telegram Bot API
       │                                               (Phase 3: APNs)
       ├─ api: ack/resolve → DynamoDB
       └─ telegram-hook: callback_query → DynamoDB

EventBridge Scheduler
  ├─ rate(5m) → schedule-sync → Google Calendar iCal
  ├─ rate(1h) → sla-rollup → DynamoDB rollup
  └─ rate(1m) → healthcheck → dead-man switch

All Lambdas → EMF → CloudWatch → on-prem Grafana → public board
```

### Escalation engine options

| Consideration | A · Step Functions | B · One-minute cron sweeper | C · One-time EventBridge schedules |
| --- | --- | --- | --- |
| Timing precision | ±1s | ±60s | ±1s |
| Tracing and debugging | Execution graph | Logs | Logs |
| Retry | Built in | Implement in application | Implement in application |
| Implementation effort | Lowest | Highest, including a distributed lock | Intermediate |
| Estimated monthly cost | USD 1.03 | USD 0.10 | USD 0.05 |
| Runs outside AWS | No | Yes | No |

The draft chose A. The estimated USD 1 monthly difference mattered less than the potential hours spent debugging. It proposed an `EscalationEngine` interface with an `sfn` implementation on Lambda and a `ticker` implementation on Kubernetes.

## 06. Example alert lifecycle

| Example time | Event |
| --- | --- |
| T+0s | Alertmanager posts to `/v1/int/{key}/alertmanager`. |
| T+0.1s | Ingest verifies the key, normalizes the alert, publishes to FIFO and returns 202 without accessing the database. |
| T+0.5s | The processor computes the fingerprint and reads the deduplication pointer with one `GetItem`. A new group triggers a route match and `StartExecution`. |
| T+1.5s | The notifier finds the on-call responder and their `chat_id`, sends a message with four buttons and records the provider's message ID for later edits. |
| T+2m | The responder taps Ack. Telegram calls the webhook. The handler checks the secret token and conditionally updates with `state = firing`, making a double tap harmless. It edits the message, records the timeline and emits `time_to_ack_seconds`. |
| T+6m30s | Step Functions checks group state. An acknowledged group ends the workflow. A firing group advances to the second responder. |
| T+25m | Alertmanager sends resolved. The group closes, its 90-day TTL starts and the service emits `time_to_resolve_seconds`. |

## 07. Data model

The design called for one table serving six access patterns, each addressable by key. Its main query, finding the open alert for a fingerprint, costs one `GetItem`.

| Entity | Partition key | Sort key | Purpose |
| --- | --- | --- | --- |
| Alert group | `AG#<ulid>` | `META` | List firing alerts through GSI1 by state. |
| Raw alert | `AG#<ulid>` | `ALERT#<ts>` | 90-day TTL. |
| Timeline | `AG#<ulid>` | `LOG#<ts>` | Read the alert and its history in one query. |
| Deduplication pointer | `FP#<int>#<fp>` | `OPEN` | Use a conditional put to claim concurrent alerts. |
| Escalation policy | `EP#<id>` | `STEP#<order>` | |
| Shift | `SCHED#<id>` | `SHIFT#<startISO>` | Query in reverse with limit one to find the responder on duty. |
| Contact | `USER#<id>` | `CONTACT#telegram` | Reverse lookup from Telegram `chat_id` with GSI1. |
| SLA rollup | `SLO#<sli>` | `DAY#<date>` | |

Two simultaneous alerts with the same fingerprint could each create a group. The design orders them with FIFO and adds a condition on the pointer. The successful writer creates the group. The other reads its `group_id` and joins it.

## 08. Proposed service objectives

The draft used a 99.9% target and a monthly error budget of 43 minutes 49 seconds.

| Indicator | Definition | Target |
| --- | --- | --- |
| Ingest availability | Share of webhook requests without a 5xx over 28 days | 99.9% |
| Notification latency | Share of alerts with a first message sent within 30 seconds | 99% |
| Delivery success | Share of messages acknowledged by the provider | 99.5% |
| Escalation correctness | Share of steps executed within 30 seconds of their deadline | 99% |

Before signing an SLA, the draft called for agreement on regional outages. It estimated single-region application availability around 99.95% and observed that one regional failure could consume a quarter's error budget. It proposed a 99.9% application-level commitment with an explicit regional outage exclusion to defer multi-region deployment.

## 09. Cost estimate

The v0.1 model assumed 3,000 alerts, 10,000 messages, 150,000 requests and five people in a single Singapore region. The draft called for verification in the AWS Pricing Calculator before committing a budget.

| Service | Historical calculation | USD/month |
| --- | --- | ---: |
| Lambda | About 200,000 invocations, mostly within the assumed free tier | 0.30 |
| API Gateway HTTP | 150,000 requests | 0.15 |
| DynamoDB on demand | About 500,000 reads and 200,000 writes | 0.50 |
| SQS FIFO | Assumed free tier | 0.00 |
| Step Functions | 45,000 state transitions, with the first 4,000 free | 1.03 |
| EventBridge Scheduler | About 45,000 invocations | 0.05 |
| CloudWatch Logs | About 2 GB ingested | 1.20 |
| CloudWatch Metrics | 15 custom metrics, the largest line item | 4.50 |
| SSM, Cognito, ACM, Telegram | Assumed free tiers | 0.00 |
| Route 53 | One hosted zone | 0.50 |
| Grafana | Existing on-prem instance | 0.00 |
| **Total as reported in v0.1** | | **8.25** |

The draft also considered remote-writing metrics to on-premises Prometheus over a VPN, saving an estimated USD 4.50/month and requiring a network path from Lambda. Its five-person comparisons were USD 105–210/month for PagerDuty and about USD 100 for Grafana Cloud IRM. It described a 15–25× cost difference and expected BananaOnCall costs to grow with alert volume.

## 10. Delivery plan

The original heading called this a four-phase plan and listed Phases 0 through 4.

### Phase 0 · Foundations, 3–4 days

Set up the repository, CI and Terraform backend. Write unit tests for the domain state machine and fingerprint, and provide in-memory adapters for local execution. Completion check: `go run ./cmd/server` accepts a webhook and prints it to the console.

### Phase 1 · MVP, 2–3 weeks

Week one covers DynamoDB, ingest, processing and deduplication. Week two covers Step Functions, notification, Telegram and Ack. Week three covers schedule sync, CLI apply, production Terraform and end-to-end tests.

The seven proposed acceptance checks were:

1. Fire an alert from a real Alertmanager on RKE2 and receive a Telegram message within 15 seconds.
2. Send ten alerts with the same fingerprint and receive one message.
3. Leave the alert unacknowledged for five minutes and verify that the second responder receives a page.
4. Tap Ack and verify that escalation stops and the original message is edited.
5. Send resolved from Alertmanager and verify that the group closes automatically.
6. Edit Google Calendar and verify that the CLI returns the correct responder after five minutes.
7. Destroy and reapply Terraform and verify that the system works from a clean start.

### Phase 2 · SLA and operations, 1–2 weeks

Complete the metrics, SLA rollups, two Grafana boards, dead-man switch, silences, maintenance windows, Cognito with three roles and the full CLI.

### Phase 3 · iOS if Telegram is insufficient, 2–3 weeks

Build a SwiftUI app, deliver notifications through APNs, allow acknowledgment from the notification and distribute it through TestFlight. The draft described Critical Alerts as requiring Apple's discretionary manual approval to bypass the silent switch. It suggested Time Sensitive notifications as an alternative for bypassing Focus mode with the silent switch still respected. It budgeted USD 99/year for the developer account.

### Phase 4 · Scale

Add a second region with Route 53 failover, Slack and email channels, a web UI if needed, multi-tenancy and inhibition rules.

## 11. Risks

| Severity | Risk | Proposed response |
| --- | --- | --- |
| Critical | BananaOnCall fails silently. | Require an independent RKE2 canary in Phase 2. Ping every minute. After more than three minutes of silence, a second Telegram bot pages the team directly. |
| High | Scope expands. | Treat the exclusions in section 03 as the MVP boundary and schedule other work from Phase 2 onward. |
| High | Telegram is blocked or unavailable. | Abstract the provider and add SES email as the final fallback in Phase 2. |
| High | AWS regional outage | Accept the exposure in the MVP and document it in the SLA. Add a second region in Phase 4. |
| Medium | Google Calendar sync fails. | Preserve old shifts after a failed fetch, provide a default target and notify an administrator after three consecutive failures. |
| Medium | A storm of thousands of alerts per minute | Buffer with SQS, reserve Lambda concurrency and group alerts. Add per-integration rate limits in Phase 2. |
| Medium | Step Functions execution history fills. | End the execution after 50 repeats and notify an administrator. |

## 12. Open questions at review time

The draft identified Q1–Q3 as the highest-priority questions before starting Phase 0.

| ID | Review question |
| --- | --- |
| Q1 | Use Step Functions or a cron sweeper? Which matters more, built-in tracing or portability to RKE2? |
| Q2 | How many people are in the rotation? Is there a primary and a secondary, or just one tier? |
| Q3 | Should the public board report uptime for BananaOnCall, the monitored services, or both? |
| Q4 | Which domain should serve the endpoint? |
| Q5 | Is Singapore (`ap-southeast-1`) the intended region? |
| Q6 | Use an existing AWS account or create one for the project? |
| Q7 | Does the team want five minutes to secondary, another five minutes to the war room, then a ten-minute repeat? |
| Q8 | Identify responders by calendar event titles of the form `oncall: name` or by attendee email? |
| Q9 | Open the repository publicly now or start private? How will that affect secret management? |
| Q10 | Should alerts also be sent to the existing Elastic or Kafka deployment for long-term retention? |
