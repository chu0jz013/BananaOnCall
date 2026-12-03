# BananaOnCall documentation

BananaOnCall connects Alertmanager to the person on call. It groups related alerts into incidents, looks up the current shift from an iCalendar feed, and sends a Telegram message. A responder can acknowledge the incident in chat. If nobody answers, the escalation policy pages the next recipient. The public status board shows open incidents, recent resolutions and service-level indicators.

| To… | Read |
| --- | --- |
| Run the stack and acknowledge your first alert | [Quickstart](guides/quickstart.md) |
| Watch the escalation clock in a browser | [Alert-flow demo](guides/demo.md) |
| Develop against LocalStack or troubleshoot a local deploy | [Local development](guides/local-development.md) |
| Follow an alert through the handlers and persistence layer | [Architecture](architecture/overview.md) |
| Look up a webhook, response, data key or indicator | [Technical reference](reference/README.md) |
| Choose and run the relevant checks | [Testing](guides/testing.md) |
| Understand the local stack, AWS configuration and docs hosting | [Deployment](guides/deployment.md) |
| See what ships today and what is still proposed | [Roadmap](guides/roadmap.md) |

For the choices behind the current implementation, read the [architecture decision records](adr/README.md). The [original v0.1 design](archive/design-v0.1.md) preserves the requirements and proposals that the code and tests refer to.
