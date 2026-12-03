# ADR-0003 · Deliver alert batches through SQS FIFO

**Status** · Accepted

## Context

Alertmanager can retry a POST. A firing event and a later resolved event for the same subject must reach the processor in queue order. A fast webhook response also depends on separating acceptance from incident processing.

## Decision

Ingest publishes the normalized envelope and returns HTTP 202 after SQS accepts it. Set `MessageGroupId` to the envelope's `RoutingKey`, derived from the integration and Alertmanager's `groupKey` or, if absent, a digest of the first alert's labels. Set `MessageDeduplicationId` to the hash of the integration and raw request body. Configure explicit deduplication, a FIFO dead-letter queue, three receives before redrive and a processor batch size of one.

## Alternatives

A standard queue permits reordering. Content-based deduplication would hash the normalized message, including its receipt timestamp. D4 referred to ordering by fingerprint. The implementation distinguishes the sending integration's batch routing key from the incident fingerprint computed by the processor.

## Consequences

Unrelated subjects can progress independently. A failed message can delay the same subject until it is processed or redriven. Identical POSTs can collapse in the FIFO deduplication window. Domain-level grouping still needs its own fingerprint and conditional writes.

## Evidence

[Envelope keys](../../backend/internal/domain/ingest.go) · [Publisher](../../backend/internal/adapter/sqsx/publisher.go) · [Queue settings](../../infra/cdk/lib/constructs/queue.ts) · [Processor](../../backend/cmd/processor/main.go)
