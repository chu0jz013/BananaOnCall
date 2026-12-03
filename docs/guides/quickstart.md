# Run BananaOnCall locally

Use a local Alertmanager to open an incident, receive a Telegram page in your browser and acknowledge it. Docker runs the AWS services, the calendar feed and the Telegram test double on your machine. The first build downloads dependencies and container images.

## Prepare your machine

Install Git, GNU Make, Docker with Compose, Go 1.27 (the version in the Go module), Node.js 22.12 or newer, npm, AWS CLI v2, curl and Python 3. Start Docker with support for Linux arm64 containers. Run the commands below from the repository root.

```sh
git clone https://github.com/chu0jz013/BananaOnCall.git
cd BananaOnCall
```

Add a dedicated local profile to your AWS configuration. The SDKs require credentials, and LocalStack accepts the example values.

```ini
# ~/.aws/config
[profile localstack]
region = us-east-1
endpoint_url = http://localhost:4566
```

```ini
# ~/.aws/credentials
[localstack]
aws_access_key_id = test
aws_secret_access_key = test
```

## Start the stack

```sh
make all
make status
make open
```

`make all` builds the handlers, starts four containers, bootstraps and deploys CDK into LocalStack, seeds the example data, registers the Telegram webhook, synchronizes the roster and uploads the status board to S3. Expect `make status` to print JSON containing `health`, `slis` and `activeIncidents`. If the browser does not open, follow the [local status board URL](http://bananaoncall-status-local.s3-website.localhost.localstack.cloud:4566).

## Acknowledge an alert

1. Run `make fire` to submit an alert to Alertmanager. Give it a few seconds to group and forward the alert.
2. Open the [local Telegram inbox](http://localhost:8081). Read the incident's title and service, then press **Ack**. To see escalation first, leave the page unanswered for the local policy's 20-second wait.
3. Run `make sfn` to see the stopped escalation execution. Refresh the board to see the acknowledged incident. Acknowledged incidents stay active until they resolve.

Run `make down` when you are finished with the exercise. It stops the containers and discards the local volume. Run `make all` to recreate the example. For per-service diagnostics, see [Local development](local-development.md).
