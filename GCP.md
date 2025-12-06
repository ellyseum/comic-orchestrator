# GCP Deployment Guide

This guide covers deploying Comic Orchestrator to Google Cloud Platform using Cloud Run, Cloud SQL, and related services.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Google Cloud Platform                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│    ┌─────────────────┐         ┌──────────────────────────────────────┐    │
│    │  Cloud Build    │────────▶│        Artifact Registry             │    │
│    │  (CI/CD)        │         │   (Docker images)                    │    │
│    └─────────────────┘         └──────────────────────────────────────┘    │
│                                              │                              │
│    ┌─────────────────┐                       ▼                              │
│    │ Secret Manager  │◀───────────┌──────────────────────────────────┐     │
│    │ - GEMINI_API_KEY│            │          Cloud Run               │     │
│    │ - DB_PASSWORD   │◀───────────│    (comic-orchestrator)          │     │
│    │ - QDRANT_API_KEY│            │                                  │     │
│    └─────────────────┘            └──────────────────────────────────┘     │
│                                              │                              │
│                                    VPC Connector                            │
│                                              │                              │
│    ┌─────────────────────────────────────────┴───────────────────────┐     │
│    │                         VPC Network                              │     │
│    │  ┌───────────────────────────────┐                              │     │
│    │  │        Cloud SQL              │                              │     │
│    │  │   (PostgreSQL 16)             │                              │     │
│    │  │   Private IP only             │                              │     │
│    │  └───────────────────────────────┘                              │     │
│    └─────────────────────────────────────────────────────────────────┘     │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
                        ┌──────────────────────────────┐
                        │       Qdrant Cloud           │
                        │   (Vector Database)          │
                        │   External Service           │
                        └──────────────────────────────┘
```

## Prerequisites

1. **Google Cloud Account** with billing enabled
2. **gcloud CLI** installed and authenticated
3. **Terraform** >= 1.5.0 installed
4. **Docker** installed locally
5. **Qdrant Cloud** account (or self-hosted Qdrant)
6. **Gemini API Key** from Google AI Studio

## Quick Start

### 1. Initial Setup

```bash
# Clone and navigate to the project
cd comic-orchestrator

# Copy environment configuration
cp .env.gcp.example .env.gcp

# Edit .env.gcp with your values
nano .env.gcp
```

### 2. GCP Project Setup

```bash
# Set your project
gcloud config set project YOUR_PROJECT_ID

# Run initial setup (enables APIs, creates Artifact Registry)
make setup

# Create secrets in Secret Manager
export GEMINI_API_KEY=your-api-key
make setup-secrets
```

### 3. Deploy Infrastructure with Terraform

```bash
# Copy Terraform variables
cp terraform/terraform.tfvars.example terraform/terraform.tfvars

# Edit with your project details
nano terraform/terraform.tfvars

# Initialize Terraform
make infra-init

# Preview changes
make infra-plan

# Apply infrastructure
make infra-apply
```

### 4. Build and Deploy

```bash
# Build, push, and deploy in one command
make deploy-all

# Or step by step:
make build    # Build Docker image locally
make push     # Push to Artifact Registry
make deploy   # Deploy to Cloud Run
```

### 5. Run Database Migrations

```bash
make db-migrate
```

## Makefile Commands Reference

### Setup & Configuration

| Command | Description |
|---------|-------------|
| `make setup` | Initial GCP project setup (run once) |
| `make setup-secrets` | Create secrets in Secret Manager |
| `make check-gcp` | Verify GCP CLI configuration |

### Build & Deploy

| Command | Description |
|---------|-------------|
| `make build` | Build Docker images locally |
| `make build-prod` | Build with Cloud Build |
| `make push` | Push images to Artifact Registry |
| `make deploy` | Deploy to Cloud Run |
| `make deploy-all` | Build, push, and deploy |

### Infrastructure (Terraform)

| Command | Description |
|---------|-------------|
| `make infra-init` | Initialize Terraform |
| `make infra-plan` | Preview infrastructure changes |
| `make infra-apply` | Apply infrastructure changes |
| `make infra-destroy` | Destroy all resources (dangerous!) |

### Database

| Command | Description |
|---------|-------------|
| `make db-create` | Create Cloud SQL instance |
| `make db-migrate` | Run database migrations |
| `make db-connect` | Connect via Cloud SQL Proxy |

### Monitoring

| Command | Description |
|---------|-------------|
| `make logs` | View Cloud Run logs |
| `make logs-tail` | Tail logs in real-time |
| `make status` | Show deployment status |

## Environment Variables

### Required for Deployment

| Variable | Description |
|----------|-------------|
| `GCP_PROJECT` | GCP project ID |
| `GCP_REGION` | GCP region (default: us-central1) |
| `GEMINI_API_KEY` | Gemini API key |
| `QDRANT_URL` | Qdrant Cloud URL |
| `QDRANT_API_KEY` | Qdrant API key |

### Optional Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `CLOUD_RUN_MEMORY` | 1Gi | Memory per instance |
| `CLOUD_RUN_CPU` | 1 | CPUs per instance |
| `CLOUD_RUN_MIN_INSTANCES` | 0 | Min instances (0 = scale to zero) |
| `CLOUD_RUN_MAX_INSTANCES` | 10 | Max instances |

## Terraform Resources Created

The Terraform configuration creates:

- **VPC Network** with private subnet
- **VPC Access Connector** for Cloud Run
- **Cloud SQL** PostgreSQL 16 instance (private IP)
- **Artifact Registry** for Docker images
- **Secret Manager** secrets
- **Service Account** with minimal permissions
- **Cloud Run Service** for the orchestrator
- **Cloud Run Job** for database migrations

## Cost Estimation

For development/small workloads:

| Resource | Tier | Estimated Monthly Cost |
|----------|------|------------------------|
| Cloud Run | Pay per use | $0-10 |
| Cloud SQL | db-f1-micro | ~$8 |
| Artifact Registry | Storage | ~$1 |
| VPC Connector | Minimal | ~$7 |
| **Total** | | **~$16-26/month** |

For production, consider:
- Cloud SQL `db-custom-2-4096` (~$50/month)
- Cloud Run min instances = 1 (~$20/month)
- Qdrant Cloud (~$25/month)

## CI/CD with Cloud Build

### Automatic Deployments

Create a Cloud Build trigger for automatic deployments:

```bash
make trigger-create
```

This creates a trigger that:
1. Builds Docker image on push to `main`
2. Pushes to Artifact Registry
3. Deploys to Cloud Run
4. Runs database migrations

### Manual Builds

```bash
# Build with Cloud Build
make build-prod

# Or directly with gcloud
gcloud builds submit --config=cloudbuild.yaml
```

## Qdrant Options

### Option 1: Qdrant Cloud (Recommended)

1. Sign up at [cloud.qdrant.io](https://cloud.qdrant.io)
2. Create a cluster in `us-central1` (same region as GCP)
3. Get your URL and API key
4. Add to Secret Manager

### Option 2: Self-Hosted on GCE

Deploy Qdrant on a GCE instance:

```bash
# Create a GCE instance
gcloud compute instances create qdrant-server \
  --machine-type=e2-medium \
  --zone=us-central1-a \
  --image-family=cos-stable \
  --image-project=cos-cloud \
  --boot-disk-size=50GB

# SSH and run Qdrant
gcloud compute ssh qdrant-server --zone=us-central1-a
docker run -d -p 6333:6333 -v qdrant_storage:/qdrant/storage qdrant/qdrant
```

## Troubleshooting

### Cloud Run Deployment Fails

```bash
# Check build logs
gcloud builds list --limit=5
gcloud builds log BUILD_ID

# Check Cloud Run logs
make logs

# Describe the service
gcloud run services describe comic-orchestrator --region=us-central1
```

### Database Connection Issues

```bash
# Verify Cloud SQL is running
gcloud sql instances describe comic-db

# Test connection via proxy
make db-connect

# Check VPC connector
gcloud compute networks vpc-access connectors describe comic-vpc-connector --region=us-central1
```

### Secret Access Issues

```bash
# List secrets
gcloud secrets list

# Check secret access
gcloud secrets versions access latest --secret=gemini-api-key

# Verify service account permissions
gcloud projects get-iam-policy $GCP_PROJECT \
  --flatten="bindings[].members" \
  --filter="bindings.members:comic-orchestrator-sa@"
```

## Security Best Practices

1. **Use Private IP** for Cloud SQL (already configured)
2. **VPC Connector** for secure communication
3. **Secret Manager** for all sensitive values
4. **Service Account** with minimal permissions
5. **Enable audit logging** for compliance
6. **Set up Cloud Armor** for DDoS protection (production)

## Cleanup

To remove all GCP resources:

```bash
# Destroy Terraform resources
make infra-destroy

# Or manually delete
gcloud run services delete comic-orchestrator --region=us-central1
gcloud sql instances delete comic-db
gcloud artifacts repositories delete comic-orchestrator --location=us-central1
```
