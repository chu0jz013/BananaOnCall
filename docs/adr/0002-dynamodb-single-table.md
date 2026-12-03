# ADR-0002 · Store incident and roster data in one on-demand DynamoDB table

**Status** · Accepted

## Context

Page processing needs keyed lookups for open incidents, policies, shifts and contacts. The public status board needs incident history and daily SLI values. Alert volume varies and can be low for long periods. D3 proposed storage priced by use.

## Decision

Use one table with string keys `pk` and `sk`, a global secondary index named `GSI1`, on-demand billing and a `ttl` attribute. Item prefixes distinguish incident metadata, timeline entries, fingerprint pointers, policies, schedules, contacts and daily SLI rows. A conditional write claims the open-incident pointer. Other deliveries can use it to join the existing group.

## Alternatives

The original design compared the operational cost of an always-running relational database with DynamoDB. The known access patterns can be served with point reads and range queries. Provisioned capacity would require choosing capacity for a bursty workload.

## Consequences

The application and seed utility must agree on key formats. New lookup patterns may require another index or a materialized item. Production configuration retains the table on stack deletion and enables point-in-time recovery. Local test data is disposable.

## Evidence

[Table definition](../../infra/cdk/lib/constructs/table.ts) · [Group records](../../backend/internal/adapter/dynamox/groups.go) · [Board queries](../../backend/internal/adapter/dynamox/board.go) · [Roster queries](../../backend/internal/adapter/dynamox/roster.go)
