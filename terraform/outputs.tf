# =============================================================================
# Outputs
# =============================================================================

output "cloud_run_url" {
  description = "URL of the deployed Cloud Run service"
  value       = google_cloud_run_v2_service.orchestrator.uri
}

output "cloud_sql_connection_name" {
  description = "Cloud SQL connection name for Cloud SQL Proxy"
  value       = google_sql_database_instance.main.connection_name
}

output "cloud_sql_private_ip" {
  description = "Private IP of Cloud SQL instance"
  value       = google_sql_database_instance.main.private_ip_address
  sensitive   = true
}

output "artifact_registry_url" {
  description = "Artifact Registry repository URL"
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.docker.repository_id}"
}

output "service_account_email" {
  description = "Service account email for Cloud Run"
  value       = google_service_account.orchestrator.email
}

output "vpc_connector_name" {
  description = "VPC Access Connector name"
  value       = google_vpc_access_connector.connector.name
}

output "database_url" {
  description = "Database connection URL (sensitive)"
  value       = "postgresql://${google_sql_user.main.name}:<password>@${google_sql_database_instance.main.private_ip_address}:5432/${google_sql_database.main.name}"
  sensitive   = true
}

output "qdrant_internal_ip" {
  description = "Internal IP of the Qdrant server"
  value       = google_compute_instance.qdrant.network_interface[0].network_ip
}

output "qdrant_url" {
  description = "Qdrant URL for Cloud Run"
  value       = "http://${google_compute_instance.qdrant.network_interface[0].network_ip}:6333"
}
