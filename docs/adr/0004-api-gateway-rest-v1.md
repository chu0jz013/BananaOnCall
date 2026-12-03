# ADR-0004 · Expose webhooks and public status through API Gateway REST v1

**Status** · Accepted · Supersedes the HTTP API proposal in D2

## Context

D2 proposed HTTP API for cost and throttling. The project found that its LocalStack Community v4.14 environment could exercise REST API v1, while the HTTP API v2 service it required was unavailable. The end-to-end harness needs a working API Gateway stage that containerized Alertmanager can reach.

## Decision

Provision a REST API with Lambda proxy integrations and stage throttling. It exposes Alertmanager ingest, Telegram callbacks and a public read-only status endpoint. Ingest checks the integration key in the path. The Telegram handler requires the path secret and validates the Telegram header when supplied. The status endpoint permits cross-origin GETs.

## Alternatives

HTTP API was the cheaper choice in the draft's workload estimate. Using it for this stack would have required a different local API test path. The team chose to exercise the same gateway type through local deployment and end-to-end testing.

## Consequences

The stage has access logs, metrics and a locally pinned API ID to keep fixture URLs stable. LocalStack stage updates sometimes require redeployment. D6's proposed Cognito sign-in and CLI authentication are future work.

## Evidence

[REST API construct](../../infra/cdk/lib/constructs/api.ts) · [Ingest handler](../../backend/cmd/ingest/main.go) · [Callback authorization](../../backend/cmd/callback/main.go) · [Local stage repair](../../Makefile)
