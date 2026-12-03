# ADR-0001 · Run escalation timers in Step Functions Standard

**Status** · Accepted

## Context

A responder can take minutes to acknowledge a page. During that wait a Lambda may restart or a deployment may replace its code. A missed timeout can leave an incident without a second responder. The original escalation requirement was FR-3.7 in [design v0.1](../archive/design-v0.1.md).

## Decision

The processor starts a Standard execution for a new group and stores the execution ARN. Each iteration invokes the notifier. The notifier reads incident state and returns a stop flag and a policy-defined wait duration. The workflow either finishes or waits and invokes it again. A callback can stop the execution after an acknowledgment or resolution.

## Alternatives

The original D1 comparison considered a minute-by-minute sweeper, which would require timer ownership and application-level retries, and one-time EventBridge schedules, which would distribute the execution history across logs. A Step Functions execution keeps the wait and its history together.

## Consequences

A Lambda restart leaves a pending timer intact. Operators can inspect individual executions. AWS charges for state transitions, and a deployment on another platform would need an implementation of the escalation port. The current workflow also has a 12-hour execution timeout.

## Evidence

[Workflow construct](../../infra/cdk/lib/constructs/escalation.ts) · [Escalation adapter](../../backend/internal/adapter/sfnx/escalator.go) · [Notifier](../../backend/cmd/notify/main.go) · [CDK assertions](../../infra/cdk/test/cdk.test.ts)
