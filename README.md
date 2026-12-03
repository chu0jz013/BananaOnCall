# BananaOnCall

BananaOnCall pages the person on call when Alertmanager reports an incident. It groups related alerts, reads shifts from an iCalendar feed, and sends a Telegram message with an **Ack** button. If the first responder misses the page, the escalation policy calls in the next person. A public status board shows the incident and its history.

[Documentation](https://oncall.quachuoitrenmay.com) · [Browse the Markdown](docs/README.md) · [Try the alert-flow demo](https://oncall.quachuoitrenmay.com/demo)

## Run your first alert

Follow the [local quickstart](docs/guides/quickstart.md) to install the tools and set up the LocalStack profile. Then run these commands from the repository root.

```sh
make all     # Build and start the local stack with an example roster
make fire    # Send an alert through Alertmanager
```

Open the [local Telegram inbox](http://localhost:8081), press **Ack**, and run `make sfn` to see the stopped escalation. Run `make open` to view the status board.

## Find your way around

| Directory | Contents |
| --- | --- |
| [backend](backend/) | Go Lambda handlers, domain logic, adapters and local development tools |
| [infra/cdk](infra/cdk/) | AWS CDK stack, constructs and template tests |
| [apps/status-board](apps/status-board/) | Public status board served from S3 |
| [apps/docs-site](apps/docs-site/) | React reader for the Markdown documentation and the interactive demo |
| [deploy/local](deploy/local/) | Alertmanager configuration and calendar fixture |
| [tests/e2e](tests/e2e/) | LocalStack end-to-end checks |
| [docs](docs/README.md) | Guides, architecture, reference, decision records and archived design |

To contribute, start with the [contributor guide](CONTRIBUTING.md). For the rationale behind a design choice, see the [architecture decision records](docs/adr/README.md). BananaOnCall is licensed under [Apache 2.0](LICENSE).
