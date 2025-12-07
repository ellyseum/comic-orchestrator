# =============================================================================
# Comic Orchestrator - GCP Deployment Makefile
# =============================================================================
# Usage:
#   make help              - Show all available commands
#   make setup             - Initial GCP project setup
#   make build             - Build Docker images locally
#   make push              - Push images to GCR/Artifact Registry
#   make deploy            - Deploy to Cloud Run
#   make deploy-all        - Build, push, and deploy everything
# =============================================================================

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
# Load environment variables from .env.gcp if it exists
-include .env.gcp

# GCP Configuration (override these in .env.gcp)
GCP_PROJECT ?= $(shell gcloud config get-value project 2>/dev/null)
GCP_REGION ?= us-central1
GCP_ZONE ?= us-central1-a

# Artifact Registry
ARTIFACT_REGISTRY ?= $(GCP_REGION)-docker.pkg.dev/$(GCP_PROJECT)/comic-orchestrator
IMAGE_TAG ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo "latest")

# Service names
ORCHESTRATOR_SERVICE ?= comic-orchestrator

# Cloud SQL
CLOUD_SQL_INSTANCE ?= comic-db
CLOUD_SQL_CONNECTION ?= $(GCP_PROJECT):$(GCP_REGION):$(CLOUD_SQL_INSTANCE)

# Cloud Run settings
CLOUD_RUN_MEMORY ?= 1Gi
CLOUD_RUN_CPU ?= 1
CLOUD_RUN_MIN_INSTANCES ?= 0
CLOUD_RUN_MAX_INSTANCES ?= 10
CLOUD_RUN_CONCURRENCY ?= 80

# Colors for output
CYAN := \033[36m
GREEN := \033[32m
YELLOW := \033[33m
RED := \033[31m
RESET := \033[0m

# -----------------------------------------------------------------------------
# Help
# -----------------------------------------------------------------------------
.PHONY: help
help: ## Show this help message
	@echo "$(CYAN)Comic Orchestrator - GCP Deployment$(RESET)"
	@echo ""
	@echo "$(YELLOW)Usage:$(RESET)"
	@echo "  make <target>"
	@echo ""
	@echo "$(YELLOW)Targets:$(RESET)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sed 's/^[^:]*://' | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(CYAN)%-20s$(RESET) %s\n", $$1, $$2}'

# -----------------------------------------------------------------------------
# Validation
# -----------------------------------------------------------------------------
.PHONY: check-gcp
check-gcp: ## Verify GCP CLI is configured
	@if [ -z "$(GCP_PROJECT)" ]; then \
		echo "$(RED)Error: GCP_PROJECT is not set$(RESET)"; \
		echo "Run: gcloud config set project YOUR_PROJECT_ID"; \
		exit 1; \
	fi
	@echo "$(GREEN)✓ GCP Project: $(GCP_PROJECT)$(RESET)"
	@echo "$(GREEN)✓ GCP Region: $(GCP_REGION)$(RESET)"

.PHONY: check-env
check-env: ## Check required environment variables
	@if [ ! -f .env.gcp ]; then \
		echo "$(YELLOW)Warning: .env.gcp not found. Copy from .env.gcp.example$(RESET)"; \
	fi

# -----------------------------------------------------------------------------
# GCP Setup
# -----------------------------------------------------------------------------
.PHONY: setup
setup: check-gcp ## Initial GCP project setup (run once)
	@echo "$(CYAN)Setting up GCP project...$(RESET)"
	@# Enable required APIs
	gcloud services enable \
		run.googleapis.com \
		cloudbuild.googleapis.com \
		artifactregistry.googleapis.com \
		sqladmin.googleapis.com \
		secretmanager.googleapis.com \
		compute.googleapis.com \
		vpcaccess.googleapis.com \
		--project=$(GCP_PROJECT)
	@echo "$(GREEN)✓ APIs enabled$(RESET)"
	@# Create Artifact Registry repository
	-gcloud artifacts repositories create comic-orchestrator \
		--repository-format=docker \
		--location=$(GCP_REGION) \
		--description="Comic Orchestrator Docker images" \
		--project=$(GCP_PROJECT) 2>/dev/null || true
	@echo "$(GREEN)✓ Artifact Registry created$(RESET)"
	@# Configure Docker authentication
	gcloud auth configure-docker $(GCP_REGION)-docker.pkg.dev --quiet
	@echo "$(GREEN)✓ Docker authentication configured$(RESET)"
	@echo ""
	@echo "$(GREEN)Setup complete!$(RESET)"
	@echo "Next steps:"
	@echo "  1. Copy .env.gcp.example to .env.gcp and configure"
	@echo "  2. Run 'make infra-init' to initialize Terraform"
	@echo "  3. Run 'make infra-apply' to create cloud resources"

.PHONY: setup-secrets
setup-secrets: check-gcp ## Create secrets in Secret Manager
	@echo "$(CYAN)Creating secrets in Secret Manager...$(RESET)"
	@if [ -z "$(GEMINI_API_KEY)" ]; then \
		echo "$(RED)Error: GEMINI_API_KEY not set$(RESET)"; \
		exit 1; \
	fi
	@# Create GEMINI_API_KEY secret
	echo -n "$(GEMINI_API_KEY)" | gcloud secrets create gemini-api-key \
		--data-file=- \
		--replication-policy=automatic \
		--project=$(GCP_PROJECT) 2>/dev/null || \
	echo -n "$(GEMINI_API_KEY)" | gcloud secrets versions add gemini-api-key \
		--data-file=- \
		--project=$(GCP_PROJECT)
	@echo "$(GREEN)✓ Secrets created$(RESET)"

# -----------------------------------------------------------------------------
# Build
# -----------------------------------------------------------------------------
.PHONY: build
build: ## Build Docker images locally
	@echo "$(CYAN)Building Docker images...$(RESET)"
	docker build \
		--platform linux/amd64 \
		-f services/orchestrator/Dockerfile \
		-t $(ORCHESTRATOR_SERVICE):$(IMAGE_TAG) \
		-t $(ORCHESTRATOR_SERVICE):latest \
		.
	@echo "$(GREEN)✓ Built $(ORCHESTRATOR_SERVICE):$(IMAGE_TAG)$(RESET)"

.PHONY: build-prod
build-prod: ## Build production Docker images with Cloud Build
	@echo "$(CYAN)Building with Cloud Build...$(RESET)"
	gcloud builds submit \
		--config=cloudbuild.yaml \
		--substitutions=_IMAGE_TAG=$(IMAGE_TAG) \
		--project=$(GCP_PROJECT)
	@echo "$(GREEN)✓ Cloud Build complete$(RESET)"

# -----------------------------------------------------------------------------
# Push
# -----------------------------------------------------------------------------
.PHONY: push
push: check-gcp build ## Build and push images to Artifact Registry
	@echo "$(CYAN)Pushing to Artifact Registry...$(RESET)"
	docker tag $(ORCHESTRATOR_SERVICE):$(IMAGE_TAG) $(ARTIFACT_REGISTRY)/$(ORCHESTRATOR_SERVICE):$(IMAGE_TAG)
	docker tag $(ORCHESTRATOR_SERVICE):latest $(ARTIFACT_REGISTRY)/$(ORCHESTRATOR_SERVICE):latest
	docker push $(ARTIFACT_REGISTRY)/$(ORCHESTRATOR_SERVICE):$(IMAGE_TAG)
	docker push $(ARTIFACT_REGISTRY)/$(ORCHESTRATOR_SERVICE):latest
	@echo "$(GREEN)✓ Pushed $(ARTIFACT_REGISTRY)/$(ORCHESTRATOR_SERVICE):$(IMAGE_TAG)$(RESET)"

# -----------------------------------------------------------------------------
# Deploy
# -----------------------------------------------------------------------------
.PHONY: deploy
deploy: check-gcp ## Deploy to Cloud Run
	@echo "$(CYAN)Deploying to Cloud Run...$(RESET)"
	gcloud run deploy $(ORCHESTRATOR_SERVICE) \
		--image=$(ARTIFACT_REGISTRY)/$(ORCHESTRATOR_SERVICE):$(IMAGE_TAG) \
		--platform=managed \
		--region=$(GCP_REGION) \
		--memory=$(CLOUD_RUN_MEMORY) \
		--cpu=$(CLOUD_RUN_CPU) \
		--min-instances=$(CLOUD_RUN_MIN_INSTANCES) \
		--max-instances=$(CLOUD_RUN_MAX_INSTANCES) \
		--concurrency=$(CLOUD_RUN_CONCURRENCY) \
		--port=3000 \
		--update-env-vars="NODE_ENV=production,HOST=0.0.0.0" \
		--update-secrets="GEMINI_API_KEY=gemini-api-key:latest" \
		--add-cloudsql-instances=$(CLOUD_SQL_CONNECTION) \
		--vpc-connector=comic-vpc-connector \
		--allow-unauthenticated \
		--project=$(GCP_PROJECT)
	@echo "$(GREEN)✓ Deployed to Cloud Run$(RESET)"
	@echo ""
	@gcloud run services describe $(ORCHESTRATOR_SERVICE) \
		--region=$(GCP_REGION) \
		--project=$(GCP_PROJECT) \
		--format='value(status.url)'

.PHONY: deploy-all
deploy-all: push deploy ## Build, push, and deploy everything

# -----------------------------------------------------------------------------
# Database
# -----------------------------------------------------------------------------
.PHONY: db-create
db-create: check-gcp ## Create Cloud SQL instance
	@echo "$(CYAN)Creating Cloud SQL instance...$(RESET)"
	gcloud sql instances create $(CLOUD_SQL_INSTANCE) \
		--database-version=POSTGRES_16 \
		--tier=db-f1-micro \
		--region=$(GCP_REGION) \
		--storage-type=SSD \
		--storage-size=10GB \
		--storage-auto-increase \
		--backup-start-time=03:00 \
		--maintenance-window-day=SUN \
		--maintenance-window-hour=03 \
		--project=$(GCP_PROJECT)
	@echo "$(GREEN)✓ Cloud SQL instance created$(RESET)"

.PHONY: db-create-database
db-create-database: check-gcp ## Create the database in Cloud SQL
	@echo "$(CYAN)Creating database...$(RESET)"
	gcloud sql databases create comic_orchestrator \
		--instance=$(CLOUD_SQL_INSTANCE) \
		--project=$(GCP_PROJECT)
	@echo "$(GREEN)✓ Database created$(RESET)"

.PHONY: db-set-password
db-set-password: check-gcp ## Set database password (prompts for password)
	@echo "$(CYAN)Setting database password...$(RESET)"
	gcloud sql users set-password postgres \
		--instance=$(CLOUD_SQL_INSTANCE) \
		--password=$(DB_PASSWORD) \
		--project=$(GCP_PROJECT)
	@echo "$(GREEN)✓ Password set$(RESET)"

.PHONY: db-migrate
db-migrate: check-gcp ## Run database migrations
	@echo "$(CYAN)Running database migrations...$(RESET)"
	gcloud run jobs execute comic-db-migrate \
		--region=$(GCP_REGION) \
		--wait \
		--project=$(GCP_PROJECT)
	@echo "$(GREEN)✓ Migrations complete$(RESET)"

.PHONY: db-connect
db-connect: check-gcp ## Connect to Cloud SQL via proxy
	@echo "$(CYAN)Starting Cloud SQL Proxy...$(RESET)"
	@echo "Connect with: psql -h 127.0.0.1 -p 5432 -U postgres -d comic_orchestrator"
	cloud-sql-proxy $(CLOUD_SQL_CONNECTION) --port=5432

# -----------------------------------------------------------------------------
# Infrastructure (Terraform)
# -----------------------------------------------------------------------------
.PHONY: infra-init
infra-init: ## Initialize Terraform
	@echo "$(CYAN)Initializing Terraform...$(RESET)"
	cd terraform && terraform init

.PHONY: infra-plan
infra-plan: check-gcp ## Plan Terraform changes
	@echo "$(CYAN)Planning infrastructure changes...$(RESET)"
	cd terraform && terraform plan \
		-var="project_id=$(GCP_PROJECT)" \
		-var="region=$(GCP_REGION)"

.PHONY: infra-apply
infra-apply: check-gcp ## Apply Terraform changes
	@echo "$(CYAN)Applying infrastructure changes...$(RESET)"
	cd terraform && terraform apply \
		-var="project_id=$(GCP_PROJECT)" \
		-var="region=$(GCP_REGION)"

.PHONY: infra-destroy
infra-destroy: check-gcp ## Destroy Terraform resources (DANGEROUS!)
	@echo "$(RED)WARNING: This will destroy all cloud resources!$(RESET)"
	@read -p "Are you sure? [y/N] " confirm && [ "$$confirm" = "y" ]
	cd terraform && terraform destroy \
		-var="project_id=$(GCP_PROJECT)" \
		-var="region=$(GCP_REGION)"

# -----------------------------------------------------------------------------
# Monitoring & Logs
# -----------------------------------------------------------------------------
.PHONY: logs
logs: check-gcp ## Stream Cloud Run logs
	gcloud run services logs read $(ORCHESTRATOR_SERVICE) \
		--region=$(GCP_REGION) \
		--project=$(GCP_PROJECT) \
		--tail=100

.PHONY: logs-tail
logs-tail: check-gcp ## Tail Cloud Run logs in real-time
	gcloud beta run services logs tail $(ORCHESTRATOR_SERVICE) \
		--region=$(GCP_REGION) \
		--project=$(GCP_PROJECT)

.PHONY: status
status: check-gcp ## Show deployment status
	@echo "$(CYAN)Cloud Run Services:$(RESET)"
	@gcloud run services describe $(ORCHESTRATOR_SERVICE) \
		--region=$(GCP_REGION) \
		--project=$(GCP_PROJECT) \
		--format='table(status.url, status.conditions[0].status, metadata.annotations["run.googleapis.com/client-version"])' 2>/dev/null || echo "Not deployed"
	@echo ""
	@echo "$(CYAN)Cloud SQL:$(RESET)"
	@gcloud sql instances describe $(CLOUD_SQL_INSTANCE) \
		--project=$(GCP_PROJECT) \
		--format='table(state, settings.tier, databaseVersion)' 2>/dev/null || echo "Not created"

# -----------------------------------------------------------------------------
# Cleanup
# -----------------------------------------------------------------------------
.PHONY: clean
clean: ## Clean local Docker images
	@echo "$(CYAN)Cleaning local Docker images...$(RESET)"
	-docker rmi $(ORCHESTRATOR_SERVICE):$(IMAGE_TAG) 2>/dev/null
	-docker rmi $(ORCHESTRATOR_SERVICE):latest 2>/dev/null
	-docker rmi $(ARTIFACT_REGISTRY)/$(ORCHESTRATOR_SERVICE):$(IMAGE_TAG) 2>/dev/null
	-docker rmi $(ARTIFACT_REGISTRY)/$(ORCHESTRATOR_SERVICE):latest 2>/dev/null
	@echo "$(GREEN)✓ Cleaned$(RESET)"

# -----------------------------------------------------------------------------
# Testing
# -----------------------------------------------------------------------------
.PHONY: test
test: ## Run all unit tests
	pnpm test

.PHONY: test-gemini
test-gemini: ## Run Gemini client tests
	pnpm test:gemini

.PHONY: test-memory
test-memory: ## Run memory pipeline tests
	pnpm test:memory

.PHONY: test-full
test-full: ## Run full pipeline integration test (uses development DB)
	pnpm test:full

.PHONY: test-isolated
test-isolated: docker-test-up ## Run isolated integration test (fresh containers)
	@echo "$(CYAN)Running isolated integration test...$(RESET)"
	pnpm test:isolated
	@echo "$(GREEN)✓ Isolated test complete$(RESET)"

.PHONY: test-multi-character
test-multi-character: docker-test-up ## Run multi-character integration test (fresh containers)
	@echo "$(CYAN)Running multi-character integration test...$(RESET)"
	pnpm test:multi-character
	@echo "$(GREEN)✓ Multi-character test complete$(RESET)"

.PHONY: test-http
test-http: ## Run HTTP API integration test (mirrors GCP workflow)
	@echo "$(CYAN)Running HTTP API integration test (GCP workflow)...$(RESET)"
	pnpm test:http
	@echo "$(GREEN)✓ HTTP API test complete$(RESET)"

.PHONY: test-gcp
test-gcp: check-gcp ## Test the deployed GCP Cloud Run service
	@echo "$(CYAN)Testing GCP deployment...$(RESET)"
	@SERVICE_URL=$$(gcloud run services describe $(ORCHESTRATOR_SERVICE) \
		--region=$(GCP_REGION) \
		--project=$(GCP_PROJECT) \
		--format='value(status.url)') && \
	echo "$(CYAN)Service URL: $$SERVICE_URL$(RESET)" && \
	echo "" && \
	echo "$(YELLOW)Testing health endpoint...$(RESET)" && \
	RESPONSE=$$(curl -s -w "\n%{http_code}" "$$SERVICE_URL/health") && \
	HTTP_CODE=$$(echo "$$RESPONSE" | tail -n1) && \
	BODY=$$(echo "$$RESPONSE" | sed '$$d') && \
	echo "$$BODY" | jq . && \
	if [ "$$HTTP_CODE" -ne 200 ]; then \
		echo "$(RED)✗ Health check failed with status $$HTTP_CODE$(RESET)"; \
		exit 1; \
	fi && \
	echo "" && \
	echo "$(GREEN)✓ Health check passed$(RESET)"

.PHONY: test-gcp-issues
test-gcp-issues: check-gcp ## Test GCP issue list and retrieval endpoints
	@echo "$(CYAN)Testing GCP issue endpoints...$(RESET)"
	@SERVICE_URL=$$(gcloud run services describe $(ORCHESTRATOR_SERVICE) \
		--region=$(GCP_REGION) \
		--project=$(GCP_PROJECT) \
		--format='value(status.url)') && \
	echo "$(CYAN)Service URL: $$SERVICE_URL$(RESET)" && \
	echo "" && \
	echo "$(YELLOW)Testing GET /issues (list all issues)...$(RESET)" && \
	RESPONSE=$$(curl -s -w "\n%{http_code}" "$$SERVICE_URL/issues") && \
	HTTP_CODE=$$(echo "$$RESPONSE" | tail -n1) && \
	BODY=$$(echo "$$RESPONSE" | sed '$$d') && \
	echo "$$BODY" | jq . && \
	if [ "$$HTTP_CODE" -ne 200 ]; then \
		echo "$(RED)✗ Issue list endpoint failed with status $$HTTP_CODE$(RESET)"; \
		exit 1; \
	fi && \
	echo "" && \
	echo "$(GREEN)✓ Issue list endpoint passed$(RESET)"

.PHONY: test-gcp-issue
test-gcp-issue: check-gcp ## Test GCP get issue by ID endpoint (requires ISSUE_ID env var)
	@if [ -z "$(ISSUE_ID)" ]; then \
		echo "$(RED)Error: ISSUE_ID is not set$(RESET)"; \
		echo "Usage: make test-gcp-issue ISSUE_ID=<uuid>"; \
		exit 1; \
	fi
	@echo "$(CYAN)Testing GCP get issue endpoint...$(RESET)"
	@SERVICE_URL=$$(gcloud run services describe $(ORCHESTRATOR_SERVICE) \
		--region=$(GCP_REGION) \
		--project=$(GCP_PROJECT) \
		--format='value(status.url)') && \
	echo "$(CYAN)Service URL: $$SERVICE_URL$(RESET)" && \
	echo "" && \
	echo "$(YELLOW)Testing GET /issues/$(ISSUE_ID)...$(RESET)" && \
	RESPONSE=$$(curl -s -w "\n%{http_code}" "$$SERVICE_URL/issues/$(ISSUE_ID)") && \
	HTTP_CODE=$$(echo "$$RESPONSE" | tail -n1) && \
	BODY=$$(echo "$$RESPONSE" | sed '$$d') && \
	echo "$$BODY" | jq . && \
	if [ "$$HTTP_CODE" -ne 200 ]; then \
		echo "$(RED)✗ Issue retrieval endpoint failed with status $$HTTP_CODE$(RESET)"; \
		exit 1; \
	fi && \
	echo "" && \
	echo "$(GREEN)✓ Issue retrieval endpoint passed$(RESET)"

.PHONY: test-gcp-generate
test-gcp-generate: check-gcp ## Test GCP service with a sample story generation (requires characters)
	@echo "$(CYAN)Testing story generation on GCP...$(RESET)"
	@echo "$(YELLOW)Note: This test requires characters to exist in the database$(RESET)"
	@SERVICE_URL=$$(gcloud run services describe $(ORCHESTRATOR_SERVICE) \
		--region=$(GCP_REGION) \
		--project=$(GCP_PROJECT) \
		--format='value(status.url)') && \
	echo "$(CYAN)Service URL: $$SERVICE_URL$(RESET)" && \
	echo "" && \
	echo "$(YELLOW)Testing /issues endpoint (will fail without characters)...$(RESET)" && \
	curl -s -X POST "$$SERVICE_URL/issues" \
		-H "Content-Type: application/json" \
		-d '{"premise":"A quick test of the deployment: a hero discovers something unexpected.","characterIds":["test-char-1"]}' | jq . && \
	echo "" && \
	echo "$(GREEN)✓ Generation test complete$(RESET)"

# -----------------------------------------------------------------------------
# Development Helpers
# -----------------------------------------------------------------------------
.PHONY: docker-up
docker-up: ## Start local Docker Compose stack
	docker compose up -d

.PHONY: docker-down
docker-down: ## Stop local Docker Compose stack
	docker compose down

.PHONY: docker-logs
docker-logs: ## View local Docker logs
	docker compose logs -f

.PHONY: docker-test-up
docker-test-up: ## Start isolated test Docker Compose stack
	docker compose -f docker-compose.test.yml up -d
	@echo "$(CYAN)Waiting for services to be ready...$(RESET)"
	@sleep 5

.PHONY: docker-test-down
docker-test-down: ## Stop and remove isolated test Docker Compose stack
	docker compose -f docker-compose.test.yml down -v

# -----------------------------------------------------------------------------
# CI/CD Triggers
# -----------------------------------------------------------------------------
.PHONY: trigger-create
trigger-create: check-gcp ## Create Cloud Build trigger for main branch
	gcloud builds triggers create github \
		--name="comic-orchestrator-main" \
		--repo-name="comic-orchestrator" \
		--repo-owner="$(shell git remote get-url origin | sed -n 's/.*github.com[:/]\([^/]*\)\/.*/\1/p')" \
		--branch-pattern="^main$$" \
		--build-config="cloudbuild.yaml" \
		--project=$(GCP_PROJECT)

.DEFAULT_GOAL := help
