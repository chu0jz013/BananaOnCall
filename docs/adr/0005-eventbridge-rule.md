# ADR-0005 · Poll the iCal feed with a scheduled EventBridge rule

**Status** · Accepted

## Context

The notifier needs an answer to “Who is on call now?” while sending a page. Fetching and parsing a remote iCal feed on every page would tie notification delivery to calendar latency. D7 proposed materializing the rotation on a five-minute polling interval.

## Decision

Create an EventBridge rule with `rate(5 minutes)` targeting the schedule Lambda. The handler fetches the configured iCal URL, parses the relevant time window and writes shifts to DynamoDB. Local development serves an ICS fixture so it can exercise the same sync code.

## Alternatives

The v0.1 diagram used EventBridge Scheduler. The project's LocalStack Community environment stored those schedules without firing them. Scheduled rules in that environment actually invoked the handler.

## Consequences

Page-time roster lookup reads stored shifts. Calendar edits become visible after a successful sync. A fetch or parse error returns before any shift writes. Scheduler-based SLA rollup and healthcheck jobs from the original diagram are outside this decision.

## Evidence

[Rule and target](../../infra/cdk/lib/cdk-stack.ts) · [Sync handler](../../backend/cmd/schedule/main.go) · [Roster adapter](../../backend/internal/adapter/dynamox/roster.go) · [Schedule assertion](../../infra/cdk/test/cdk.test.ts)
