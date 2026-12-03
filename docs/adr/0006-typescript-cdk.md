# ADR-0006 · Define AWS infrastructure with TypeScript CDK

**Status** · Accepted · Revises G8 in design v0.1

## Context

Local development brings up an entire stack, including Lambda artifacts, IAM grants, API routes, DynamoDB, messaging and orchestration. The repository already had a bootstrapped TypeScript CDK project when the team implemented the design.

## Decision

Compose AWS resources as CDK constructs. The entry point selects environment settings and instantiates the stack. The root Makefile builds the Go handlers, synthesizes the template, bootstraps LocalStack and deploys through `cdklocal`. CDK assertions exercise the synthesized CloudFormation for local and production configurations.

## Alternatives

G8 proposed Terraform and a Terraform backend. Retaining the existing CDK bootstrap kept infrastructure definitions, artifact references and template assertions in one toolchain.

## Consequences

Infrastructure contributors need Node.js and the CDK package dependencies as well as the Go build toolchain. The deployed state is managed by CloudFormation. Terraform commands in the archived acceptance criteria describe the original proposal.

## Evidence

[App entry point](../../infra/cdk/bin/cdk.ts) · [Stack](../../infra/cdk/lib/cdk-stack.ts) · [Stack tests](../../infra/cdk/test/cdk.test.ts) · [Root Makefile](../../Makefile)
