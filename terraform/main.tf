# =============================================================================
# Comic Orchestrator - Terraform Configuration
# =============================================================================
# This file defines the main cloud infrastructure for the Comic Orchestrator
# =============================================================================

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
    google-beta = {
      source  = "hashicorp/google-beta"
      version = "~> 5.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.5"
    }
  }

  # Uncomment to use GCS backend for state storage
  # backend "gcs" {
  #   bucket = "your-terraform-state-bucket"
  #   prefix = "comic-orchestrator"
  # }
}

# -----------------------------------------------------------------------------
# Providers
# -----------------------------------------------------------------------------
provider "google" {
  project = var.project_id
  region  = var.region
}

provider "google-beta" {
  project = var.project_id
  region  = var.region
}

# -----------------------------------------------------------------------------
# Local Variables
# -----------------------------------------------------------------------------
locals {
  service_name = "comic-orchestrator"
  
  labels = {
    project     = "comic-orchestrator"
    environment = var.environment
    managed_by  = "terraform"
  }
}

# -----------------------------------------------------------------------------
# Enable Required APIs
# -----------------------------------------------------------------------------
resource "google_project_service" "apis" {
  for_each = toset([
    "run.googleapis.com",
    "cloudbuild.googleapis.com",
    "artifactregistry.googleapis.com",
    "sqladmin.googleapis.com",
    "secretmanager.googleapis.com",
    "compute.googleapis.com",
    "vpcaccess.googleapis.com",
    "servicenetworking.googleapis.com",
  ])

  service            = each.value
  disable_on_destroy = false
}

# -----------------------------------------------------------------------------
# Service Account
# -----------------------------------------------------------------------------
resource "google_service_account" "orchestrator" {
  account_id   = "comic-orchestrator-sa"
  display_name = "Comic Orchestrator Service Account"
  description  = "Service account for Comic Orchestrator Cloud Run service"

  depends_on = [google_project_service.apis]
}

# Grant necessary roles to the service account
resource "google_project_iam_member" "orchestrator_roles" {
  for_each = toset([
    "roles/cloudsql.client",
    "roles/secretmanager.secretAccessor",
    "roles/logging.logWriter",
    "roles/monitoring.metricWriter",
    "roles/cloudtrace.agent",
  ])

  project = var.project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.orchestrator.email}"
}

# -----------------------------------------------------------------------------
# Artifact Registry
# -----------------------------------------------------------------------------
resource "google_artifact_registry_repository" "docker" {
  location      = var.region
  repository_id = "comic-orchestrator"
  description   = "Docker images for Comic Orchestrator"
  format        = "DOCKER"
  labels        = local.labels

  depends_on = [google_project_service.apis]
}

# -----------------------------------------------------------------------------
# VPC Network (for Cloud SQL private IP)
# -----------------------------------------------------------------------------
resource "google_compute_network" "main" {
  name                    = "comic-vpc"
  auto_create_subnetworks = false

  depends_on = [google_project_service.apis]
}

resource "google_compute_subnetwork" "main" {
  name          = "comic-subnet"
  ip_cidr_range = "10.0.0.0/24"
  region        = var.region
  network       = google_compute_network.main.id

  private_ip_google_access = true
}

# VPC Connector for Cloud Run
resource "google_vpc_access_connector" "connector" {
  name          = "comic-vpc-connector"
  region        = var.region
  network       = google_compute_network.main.name
  ip_cidr_range = "10.8.0.0/28"

  depends_on = [google_project_service.apis]
}

# Private IP range for Cloud SQL
resource "google_compute_global_address" "private_ip" {
  name          = "comic-private-ip"
  purpose       = "VPC_PEERING"
  address_type  = "INTERNAL"
  prefix_length = 16
  network       = google_compute_network.main.id
}

resource "google_service_networking_connection" "private_vpc" {
  network                 = google_compute_network.main.id
  service                 = "servicenetworking.googleapis.com"
  reserved_peering_ranges = [google_compute_global_address.private_ip.name]

  depends_on = [google_project_service.apis]
}

# -----------------------------------------------------------------------------
# Qdrant Vector Database (Self-hosted on GCE)
# -----------------------------------------------------------------------------
resource "google_compute_disk" "qdrant_data" {
  name  = "qdrant-data"
  type  = "pd-ssd"
  zone  = "${var.region}-a"
  size  = 20  # GB

  labels = local.labels

  depends_on = [google_project_service.apis]
}

resource "google_compute_instance" "qdrant" {
  name         = "qdrant-server"
  machine_type = "e2-small"
  zone         = "${var.region}-a"

  labels = local.labels

  boot_disk {
    initialize_params {
      image = "cos-cloud/cos-stable"
      size  = 10
      type  = "pd-standard"
    }
  }

  attached_disk {
    source      = google_compute_disk.qdrant_data.self_link
    device_name = "qdrant-data"
    mode        = "READ_WRITE"
  }

  network_interface {
    network    = google_compute_network.main.id
    subnetwork = google_compute_subnetwork.main.id
    
    # No external IP - only accessible within VPC
  }

  metadata = {
    gce-container-declaration = yamlencode({
      spec = {
        containers = [{
          name  = "qdrant"
          image = "qdrant/qdrant:latest"
          volumeMounts = [{
            name      = "qdrant-data"
            mountPath = "/qdrant/storage"
          }]
          env = [
            {
              name  = "QDRANT__SERVICE__GRPC_PORT"
              value = "6334"
            }
          ]
        }]
        volumes = [{
          name = "qdrant-data"
          gcePersistentDisk = {
            pdName = "qdrant-data"
            fsType = "ext4"
          }
        }]
        restartPolicy = "Always"
      }
    })
  }

  service_account {
    email  = google_service_account.orchestrator.email
    scopes = ["cloud-platform"]
  }

  tags = ["qdrant"]

  depends_on = [
    google_project_service.apis,
    google_compute_disk.qdrant_data
  ]
}

# Firewall rule to allow internal access to Qdrant
resource "google_compute_firewall" "qdrant_internal" {
  name    = "allow-qdrant-internal"
  network = google_compute_network.main.name

  allow {
    protocol = "tcp"
    ports    = ["6333", "6334"]
  }

  source_ranges = ["10.0.0.0/8"]
  target_tags   = ["qdrant"]
}

# -----------------------------------------------------------------------------
# Cloud SQL (PostgreSQL)
# -----------------------------------------------------------------------------
resource "random_password" "db_password" {
  length           = 32
  special          = true
  override_special = "-_"  # Only allow URL-safe special characters
}

resource "google_sql_database_instance" "main" {
  name             = "comic-db"
  database_version = "POSTGRES_16"
  region           = var.region

  settings {
    tier              = var.db_tier
    availability_type = var.environment == "production" ? "REGIONAL" : "ZONAL"
    disk_size         = var.db_disk_size
    disk_type         = "PD_SSD"
    disk_autoresize   = true

    backup_configuration {
      enabled                        = true
      start_time                     = "03:00"
      point_in_time_recovery_enabled = var.environment == "production"
      transaction_log_retention_days = 7
      backup_retention_settings {
        retained_backups = 7
      }
    }

    maintenance_window {
      day          = 7  # Sunday
      hour         = 3
      update_track = "stable"
    }

    ip_configuration {
      ipv4_enabled                                  = false
      private_network                               = google_compute_network.main.id
      enable_private_path_for_google_cloud_services = true
    }

    database_flags {
      name  = "max_connections"
      value = "100"
    }

    user_labels = local.labels
  }

  deletion_protection = var.environment == "production"

  depends_on = [
    google_project_service.apis,
    google_service_networking_connection.private_vpc
  ]
}

resource "google_sql_database" "main" {
  name     = "comic_orchestrator"
  instance = google_sql_database_instance.main.name
}

resource "google_sql_user" "main" {
  name     = "comic"
  instance = google_sql_database_instance.main.name
  password = random_password.db_password.result
}

# Store database password in Secret Manager
resource "google_secret_manager_secret" "db_password" {
  secret_id = "db-password"

  replication {
    auto {}
  }

  labels = local.labels

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "db_password" {
  secret      = google_secret_manager_secret.db_password.id
  secret_data = random_password.db_password.result
}

# -----------------------------------------------------------------------------
# Secrets
# -----------------------------------------------------------------------------
resource "google_secret_manager_secret" "gemini_api_key" {
  secret_id = "gemini-api-key"

  replication {
    auto {}
  }

  labels = local.labels

  depends_on = [google_project_service.apis]
}

# Note: You need to manually add the secret version with your API key
# gcloud secrets versions add gemini-api-key --data-file=-

resource "google_secret_manager_secret" "qdrant_api_key" {
  secret_id = "qdrant-api-key"

  replication {
    auto {}
  }

  labels = local.labels

  depends_on = [google_project_service.apis]
}

# -----------------------------------------------------------------------------
# Cloud Run Service
# -----------------------------------------------------------------------------
resource "google_cloud_run_v2_service" "orchestrator" {
  name     = local.service_name
  location = var.region

  template {
    service_account = google_service_account.orchestrator.email

    scaling {
      min_instance_count = var.cloud_run_min_instances
      max_instance_count = var.cloud_run_max_instances
    }

    vpc_access {
      connector = google_vpc_access_connector.connector.id
      egress    = "PRIVATE_RANGES_ONLY"
    }

    containers {
      image = "${var.region}-docker.pkg.dev/${var.project_id}/comic-orchestrator/comic-orchestrator:${var.image_tag}"

      ports {
        container_port = 3000
      }

      resources {
        limits = {
          cpu    = var.cloud_run_cpu
          memory = var.cloud_run_memory
        }
        cpu_idle = true
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }

      env {
        name  = "HOST"
        value = "0.0.0.0"
      }

      env {
        name  = "DATABASE_URL"
        value = "postgresql://${google_sql_user.main.name}:${urlencode(random_password.db_password.result)}@${google_sql_database_instance.main.private_ip_address}:5432/${google_sql_database.main.name}"
      }

      env {
        name  = "QDRANT_URL"
        value = "http://${google_compute_instance.qdrant.network_interface[0].network_ip}:6333"
      }

      env {
        name  = "QDRANT_COLLECTION"
        value = "character_memories"
      }

      env {
        name = "GEMINI_API_KEY"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.gemini_api_key.secret_id
            version = "latest"
          }
        }
      }

      env {
        name = "QDRANT_API_KEY"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.qdrant_api_key.secret_id
            version = "latest"
          }
        }
      }

      env {
        name  = "GEMINI_MODEL_TEXT"
        value = var.gemini_model_text
      }

      env {
        name  = "GEMINI_MODEL_EMBEDDING"
        value = var.gemini_model_embedding
      }

      startup_probe {
        http_get {
          path = "/health"
          port = 3000
        }
        initial_delay_seconds = 5
        period_seconds        = 10
        failure_threshold     = 3
        timeout_seconds       = 5
      }

      liveness_probe {
        http_get {
          path = "/health"
          port = 3000
        }
        period_seconds    = 30
        failure_threshold = 3
        timeout_seconds   = 5
      }
    }

    max_instance_request_concurrency = var.cloud_run_concurrency
    timeout                          = "300s"
  }

  traffic {
    percent = 100
    type    = "TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST"
  }

  labels = local.labels

  depends_on = [
    google_project_service.apis,
    google_artifact_registry_repository.docker,
  ]
}

# Allow unauthenticated access (optional - remove for private API)
resource "google_cloud_run_v2_service_iam_member" "public" {
  count = var.allow_unauthenticated ? 1 : 0

  location = google_cloud_run_v2_service.orchestrator.location
  name     = google_cloud_run_v2_service.orchestrator.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# -----------------------------------------------------------------------------
# Cloud Run Job for Database Migrations
# -----------------------------------------------------------------------------
resource "google_cloud_run_v2_job" "db_migrate" {
  name     = "comic-db-migrate"
  location = var.region

  template {
    template {
      service_account = google_service_account.orchestrator.email

      vpc_access {
        connector = google_vpc_access_connector.connector.id
        egress    = "PRIVATE_RANGES_ONLY"
      }

      containers {
        image = "${var.region}-docker.pkg.dev/${var.project_id}/comic-orchestrator/comic-orchestrator:${var.image_tag}"

        command = ["pnpm", "--filter", "@comic-orchestrator/doc-store", "db:migrate:deploy"]

        env {
          name  = "DATABASE_URL"
          value = "postgresql://${google_sql_user.main.name}:${urlencode(random_password.db_password.result)}@${google_sql_database_instance.main.private_ip_address}:5432/${google_sql_database.main.name}"
        }

        resources {
          limits = {
            cpu    = "1"
            memory = "512Mi"
          }
        }
      }

      max_retries = 1
      timeout     = "600s"
    }
  }

  labels = local.labels

  depends_on = [
    google_sql_database_instance.main,
    google_artifact_registry_repository.docker,
  ]
}
