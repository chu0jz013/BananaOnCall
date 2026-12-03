# Contributing to BananaOnCall

## Develop and test

Follow the [quickstart](docs/guides/quickstart.md) for tool versions and the local AWS profile. Run Make targets from the repository root. Pick the checks that exercise your change.

| Change | Check |
| --- | --- |
| Go handlers, domain or adapters | `cd backend && go test ./...` |
| CDK constructs or packaging | `make test` and `make synth` |
| Status board | `make web-build` |
| Alert flow and service integration | `make all` followed by `make e2e` |
| Documentation or demo | Run the docs-site commands below |

The [testing guide](docs/guides/testing.md) describes what each suite exercises.

## Write documentation

Write articles in English under [docs](docs/README.md). Start with one level-one title. Use GitHub Markdown headings, fenced code blocks, lists and tables. Link to other pages using relative file paths, including the `.md` extension. Link the new article from the appropriate guide or index so readers can find it.

The React site reads the files from the checkout. It builds the sidebar titles, heading anchors and links from those sources. To preview a change, run the following commands and open the local URL printed by Vite.

```sh
cd apps/docs-site
npm ci
npm run dev
```

In the same directory, run `npm test` to check the interactive demo and `npm run build` to check Markdown links and build the Pages artifact. A pull request runs those checks. A push to `master` publishes the site through GitHub Actions.

## Record an architectural decision

Copy the [ADR template](docs/adr/template.md) to the next available four-digit number in the [decision index](docs/adr/README.md), for example `NNNN-short-title.md`. Describe the problem, alternatives, decision and consequences. Link to the implementation or tests where available. Add a relative link in the index. When a later decision supersedes an earlier one, link both records so readers can follow the change.

## Open a pull request

Describe the behavior or documentation you changed and list the checks you ran. For changes to a command, route or resource, update the guide that uses it and include the outcome a contributor can verify locally.
