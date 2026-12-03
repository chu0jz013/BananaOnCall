# Develop against LocalStack

Start with the [quickstart](quickstart.md) to install dependencies and configure the local AWS profile. Run `make help` from the repository root for the available targets.

## Find the running services

| Service | Host address | Purpose |
| --- | --- | --- |
| LocalStack Community 4.14.0 | [Health endpoint](http://localhost:4566/_localstack/health) | Runs the AWS stack and serves the status board through S3 |
| mock-telegram | [Inbox](http://localhost:8081) | Shows bot messages and delivers button presses to the callback |
| iCal fixture | [Roster](http://localhost:8082/oncall.ics) | Serves alternating weekly shifts for mai and linh |
| Alertmanager | [Alertmanager UI](http://localhost:9093) | Groups incoming alerts and sends the webhook |

The host API base is `http://localhost:4566/_aws/execute-api/bananalocal/prod`. Containers reach the same API at `http://localstack:4566/_aws/execute-api/bananalocal/prod`. The local CDK configuration pins the API ID to `bananalocal`. LocalStack starts Lambda containers on the host Docker daemon and connects them to `bananaoncall_default`, where they can resolve the names `mock-telegram` and `ical`.

## Iterate on a change

| Change or symptom | Command | What to look for |
| --- | --- | --- |
| Go handler or CDK construct changed | `make deploy` | New binaries and an updated local CloudFormation stack |
| Status board UI changed | `make web-dev` | Vite's local URL, with hot reload against the local API |
| Publish the local board | `make web-deploy` | Current build at the S3 website URL |
| Calendar fixture changed | `make sync-schedule` | Current user and number of materialized shifts |
| Local Telegram inbox receives messages but buttons fail | `make link` | Webhook registration pointing the mock to the callback |
| One webhook needs tracing | `make smoke`, then `make logs F=Ingest` | Accepted alert count and ingest log |
| A notification is late | `make messages`, `make sfn`, `make logs F=Notify` | Sent messages, execution status and notifier logs |

The seed writes policy, contacts, example SLI rollups and incidents. `make seed SEED_ARGS='-wait 300'` uses five minutes between the first steps. Restore the 20-second default with `make seed` before running the end-to-end suite.

## Recover a local stack

If all API paths return 404 after a stack update, run `make ensure-stage`, then retry `make status`. LocalStack can remove the stage with the superseded deployment. A stale CORS response after a redeploy can also require a fresh stack. For a disposable environment, `make down` followed by `make all` discards the local data and rebuilds the example.

The Community container does not persist the AWS account across restarts. Rerun `make all` after restarting it so the stack, seed data, webhook registration and calendar are all present.
