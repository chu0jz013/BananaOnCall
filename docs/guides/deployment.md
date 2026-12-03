# Deploy the stack and the documentation

The Makefile deploys the on-call service to LocalStack. CDK also has a production configuration, and GitHub Pages publishes the documentation independently of either AWS environment.

## LocalStack

Complete the AWS profile and Docker setup in the [quickstart](quickstart.md). Run `make all` from the repository root to create the local stack. For a subsequent infrastructure change, use `make deploy`. For a board change, use `make web-deploy`. Verify the deployed API with `make status` and the notification path with `make e2e`.

## AWS

The CDK app accepts `-c env=local` (default) and `-c env=prod`. The production configuration in `infra/cdk/lib/config.ts` leaves the integration keys, Telegram token, callback secret, calendar URL and site origin empty. The runtime needs real values for those inputs, a registered Telegram webhook, contacts and a policy. Secret retrieval, a public HTTPS endpoint for the board, and production validation remain deployment work.

To review the proposed infrastructure without deploying it, build the Lambda assets and synthesize the template from the repository root:

```sh
make build
(cd infra/cdk && npm ci && npx cdk synth -c env=prod)
```

The template describes the API, FIFO queue and dead-letter queue, DynamoDB table, six Lambda functions, EventBridge rule, Step Functions state machine and S3 website bucket. The production table enables point-in-time recovery and is retained when the stack is removed. Use the [roadmap](roadmap.md) to distinguish deployed local behavior from production work.

## GitHub Pages

The repository guides live under `docs/`. The hosted site and interactive demo live in `apps/docs-site/`. From the repository root, run:

```sh
cd apps/docs-site
npm ci
npm test
npm run build
npm run preview
```

Open the URL printed by the preview server. Check the changed page, follow its links and open a deep link directly. The Pages workflow builds on pushes to `master` and can also be run from the Actions tab. The repository's Pages source should be **GitHub Actions**. The published documentation uses the [existing custom domain](https://oncall.quachuoitrenmay.com).
