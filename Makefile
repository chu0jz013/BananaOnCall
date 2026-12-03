# BananaOnCall — local development against LocalStack.
#
# The whole loop is offline: no AWS account, no paid LocalStack plan, no real
# Telegram bot. See apps/docs-site/ for the documentation and
# apps/docs-site/public/design-doc-v0.1.html for the design this implements.

SHELL := /bin/bash
.DEFAULT_GOAL := help

# Lambda handlers, one directory each under backend/cmd/ and dist/.
FUNCS := ingest status processor notify callback schedule

# LocalStack Community runs Lambdas as arm64 containers on this Apple Silicon
# host; Graviton is also what we want in prod, so one target serves both.
GOOS   := linux
GOARCH := arm64

# Pinned by the `_custom_id_` tag in infra/cdk/lib/constructs/api.ts.
API_ID  := bananalocal
STAGE   := prod
KEY     := 4f9c2d7ae1b845f0932c6de8a17b40c5e6f3819d2a4b7c05e8d9f1a3b6c47e20
EDGE    := http://localhost:4566
API     := $(EDGE)/_aws/execute-api/$(API_ID)/$(STAGE)
WEBHOOK := $(API)/v1/int/$(KEY)/alertmanager

# Telegram side. SECRET is pinned in infra/cdk/lib/config.ts; TG_WEBHOOK is the URL as the
# mock-telegram container reaches it, which is the compose name, not localhost.
SECRET     := b0c8f3a15e7d429cab6f0e2d9137c845
BOT_TOKEN  := 1234567:local-bot-token
TG         := http://localhost:8081
TG_WEBHOOK := http://localstack:4566/_aws/execute-api/$(API_ID)/$(STAGE)/v1/tg/$(SECRET)/webhook

# Static site. The bucket name is fixed in infra/cdk/lib/config.ts so this needs no lookup.
SITE_BUCKET := bananaoncall-status-local
SITE_URL    := http://$(SITE_BUCKET).s3-website.localhost.localstack.cloud:4566
TABLE       := CdkStack-StateTable

LOCAL := AWS_PROFILE=localstack AWS_REGION=us-east-1

.PHONY: help
help: ## Show this help
	@grep -hE '^[a-z0-9_-]+:.*?## ' $(MAKEFILE_LIST) \
	  | awk 'BEGIN{FS=":.*?## "}{printf "  \033[1m%-14s\033[0m %s\n", $$1, $$2}'

## ---------------------------------------------------------------- build

.PHONY: build
build: $(addprefix dist/,$(FUNCS)) backend/tools/mock-telegram/bin/mock-telegram ## Cross-compile every Go binary

.PHONY: $(addprefix dist/,$(FUNCS))
$(addprefix dist/,$(FUNCS)): dist/%:
	@echo "  build  backend/cmd/$* -> $@/bootstrap"
	@mkdir -p $@
	@CGO_ENABLED=0 GOOS=$(GOOS) GOARCH=$(GOARCH) \
	  go build -C backend -trimpath -ldflags='-s -w' -o ../$@/bootstrap ./cmd/$*

.PHONY: backend/tools/mock-telegram/bin/mock-telegram
backend/tools/mock-telegram/bin/mock-telegram:
	@echo "  build  backend/tools/mock-telegram"
	@mkdir -p $(dir $@)
	@CGO_ENABLED=0 GOOS=$(GOOS) GOARCH=$(GOARCH) \
	  go build -C backend -trimpath -ldflags='-s -w' -o ../$@ ./tools/mock-telegram

## ---------------------------------------------------------------- frontend

.PHONY: web-install
web-install: apps/status-board/node_modules ## Install frontend dependencies

apps/status-board/node_modules: apps/status-board/package.json apps/status-board/package-lock.json
	cd apps/status-board && npm ci
	@touch $@

.PHONY: web-build
web-build: web-install ## Build the status board (VITE_API_BASE baked in)
	cd apps/status-board && VITE_API_BASE=$(API) npm run build

.PHONY: web-deploy
web-deploy: web-build ## Sync the built site to the S3 bucket
	@$(LOCAL) aws s3 sync apps/status-board/dist s3://$(SITE_BUCKET)/ --delete
	@echo
	@echo "  status board  $(SITE_URL)"
	@echo "  console       $(SITE_URL)/console/"

.PHONY: web-dev
web-dev: ## Run the frontend against the deployed local API, with hot reload
	cd apps/status-board && VITE_API_BASE=$(API) npm run dev

## ---------------------------------------------------------------- stack

.PHONY: up
up: build ## Start LocalStack, mock-telegram, ical and Alertmanager
	docker compose up -d --build --wait

.PHONY: down
down: ## Stop everything and drop the volume
	docker compose down -v

infra/cdk/node_modules: infra/cdk/package.json infra/cdk/package-lock.json
	cd infra/cdk && npm ci
	@touch $@

.PHONY: bootstrap
bootstrap: infra/cdk/node_modules ## CDK-bootstrap the LocalStack account (idempotent)
	cd infra/cdk && $(LOCAL) npx cdklocal bootstrap

.PHONY: deploy
deploy: build infra/cdk/node_modules ## Deploy the stack into LocalStack
	cd infra/cdk && $(LOCAL) npx cdklocal deploy --require-approval never -c env=local
	@$(MAKE) --no-print-directory ensure-stage

# A LocalStack quirk, not something the design calls for.
#
# On a CloudFormation *update*, CDK creates a fresh API Gateway deployment and
# deletes the superseded one; LocalStack drops the stage along with it. Nothing
# fails loudly — CloudFormation still reports the stage UPDATE_COMPLETE — the API
# simply stops answering, and every route 404s with "does not correspond to a
# deployed API". Re-create the stage when it has gone missing.
.PHONY: ensure-stage
ensure-stage:
	@if [ -z "$$($(LOCAL) aws apigateway get-stages --rest-api-id $(API_ID) \
	     --query 'item[].stageName' --output text 2>/dev/null)" ]; then \
	  echo "  restoring the '$(STAGE)' stage that the CFN update dropped"; \
	  $(LOCAL) aws apigateway create-deployment --rest-api-id $(API_ID) \
	    --stage-name $(STAGE) >/dev/null; \
	fi

.PHONY: seed
seed: ## Fill the table with policy, contacts, rollups and history (SEED_ARGS='-wait 300')
	@$(LOCAL) TABLE_NAME=$$($(LOCAL) aws dynamodb list-tables \
	  --query 'TableNames[?starts_with(@, `$(TABLE)`)] | [0]' --output text) \
	  go run -C backend ./tools/seed $(SEED_ARGS)

# Point the mock at our callback route, the same call the real bot makes once.
# Without it a button press has nowhere to go and __press answers 409.
.PHONY: link
link: ## Register the Telegram webhook with mock-telegram
	@curl -sS -X POST '$(TG)/bot$(BOT_TOKEN)/setWebhook' \
	  -H 'content-type: application/json' \
	  -d '{"url":"$(TG_WEBHOOK)","secret_token":"$(SECRET)"}' >/dev/null
	@echo "  telegram webhook -> $(TG_WEBHOOK)"

.PHONY: sync-schedule
sync-schedule: ## Materialize the on-call rota now, without waiting for the timer
	@out=$$(mktemp); $(LOCAL) aws lambda invoke --function-name $$($(LOCAL) aws lambda list-functions \
	  --query 'Functions[?contains(FunctionName, `ScheduleSync`)].FunctionName | [0]' \
	  --output text) --payload '{}' --cli-binary-format raw-in-base64-out "$$out" >/dev/null; \
	 cat "$$out"; echo; rm -f "$$out"

.PHONY: all
all: up bootstrap deploy seed link sync-schedule web-deploy ## Everything, from nothing to a browsable board

.PHONY: destroy
destroy: infra/cdk/node_modules ## Remove the stack from LocalStack
	cd infra/cdk && $(LOCAL) npx cdklocal destroy --force -c env=local

.PHONY: synth
synth: build infra/cdk/node_modules ## Print the synthesized template
	cd infra/cdk && npx cdk synth -c env=local

## ---------------------------------------------------------------- checks

.PHONY: test
test: infra/cdk/node_modules ## Unit tests: Go domain core plus CDK template assertions
	go test -C backend ./...
	cd infra/cdk && npm test

.PHONY: e2e
e2e: ## End-to-end checks against the running local stack
	@./tests/e2e/run.sh

.PHONY: smoke
smoke: ## Post one alert through the real path and show what ingest returned
	@curl -sS -X POST '$(WEBHOOK)' \
	  -H 'content-type: application/json' \
	  --data-binary @tests/e2e/payloads/firing.json | tee /dev/stderr | grep -q '"accepted"'
	@echo
	@echo "  queued. drain it with: make queue"

.PHONY: queue
queue: ## Peek at what is sitting on the alert queue
	@url=$$($(LOCAL) aws sqs list-queues --queue-name-prefix CdkStack \
	  --query 'QueueUrls[?contains(@, `AlertsQueue`)] | [0]' --output text); \
	 $(LOCAL) aws sqs receive-message --queue-url "$$url" \
	  --max-number-of-messages 10 --visibility-timeout 0 \
	  --query 'Messages[].Body' --output text

.PHONY: logs
logs: ## Tail a Lambda log group: make logs F=Processor (default Ingest)
	$(LOCAL) aws logs tail /aws/lambda/$$($(LOCAL) aws lambda list-functions \
	  --query 'Functions[?contains(FunctionName, `$(or $(F),Ingest)`)].FunctionName | [0]' \
	  --output text) --follow

.PHONY: fire
fire: ## Make the real Alertmanager fire an alert at us
	@curl -sS -X POST http://localhost:9093/api/v2/alerts \
	  -H 'content-type: application/json' \
	  --data-binary @tests/e2e/payloads/amtool-alert.json
	@echo "  posted to Alertmanager; it batches for group_wait (5s)"

.PHONY: status
status: ## Fetch the status board JSON
	@curl -sS '$(API)/v1/status' | python3 -m json.tool | head -40

.PHONY: open
open: ## Open the status board in a browser
	@open '$(SITE_URL)' 2>/dev/null || echo "$(SITE_URL)"

.PHONY: sfn
sfn: ## Show escalation executions and their state
	@arn=$$($(LOCAL) aws stepfunctions list-state-machines \
	  --query 'stateMachines[?contains(name, `Escalation`)].stateMachineArn | [0]' --output text); \
	 $(LOCAL) aws stepfunctions list-executions --state-machine-arn "$$arn" \
	  --query 'executions[].{incident:name,status:status,started:startDate}' --output table

.PHONY: ack
ack: ## Press Ack on the newest mock-telegram message
	@python3 tests/e2e/press.py ack

.PHONY: messages
messages: ## Show what mock-telegram has received
	@curl -sS http://localhost:8081/__messages

.PHONY: reset
reset: ## Clear mock-telegram's message log
	@curl -sS -X POST http://localhost:8081/__reset
