# Docker Development Guide

## Quick Start

### 1. Environment Setup

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and add your Gemini API key
nano .env
```

### 2. Start All Services

```bash
# Build and start all services
docker compose up --build

# Or run in detached mode
docker compose up --build -d
```

### 3. Run Database Migrations

```bash
# Run Prisma migrations (one-time setup or after schema changes)
docker compose --profile migrate run --rm prisma-migrate
```

Alternatively, run migrations manually:

```bash
# Enter the orchestrator container
docker compose exec orchestrator sh

# Run migrations
pnpm --filter @comic-orchestrator/doc-store db:migrate
```

## Services

| Service | Port | Description |
|---------|------|-------------|
| orchestrator | 3000 | Main API service |
| postgres | 5433 | PostgreSQL database |
| qdrant | 6333/6334 | Vector database (HTTP/gRPC) |
| redis | 6379 | Redis cache (optional) |

## Common Commands

### View Logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f orchestrator
docker compose logs -f postgres
```

### Stop Services

```bash
# Stop all services
docker compose down

# Stop and remove volumes (⚠️ deletes all data)
docker compose down -v
```

### Rebuild a Single Service

```bash
docker compose up --build orchestrator
```

### Access Database

```bash
# Using psql inside container
docker compose exec postgres psql -U comic -d comic_orchestrator

# Or use Prisma Studio
pnpm db:studio
```

### Health Checks

```bash
# Check orchestrator health
curl http://localhost:3000/health

# Check Qdrant health
curl http://localhost:6333/readyz
```

## Development Workflow

### Option 1: Run Services in Docker (Recommended for dependencies)

Run only databases in Docker, run Node services locally:

```bash
# Start only databases
docker compose up -d postgres qdrant redis

# Run orchestrator locally
pnpm build
pnpm --filter @comic-orchestrator/orchestrator start
```

### Option 2: Full Docker Development

Run everything in Docker:

```bash
docker compose up --build
```

## Troubleshooting

### Database Connection Issues

1. Ensure PostgreSQL is healthy:
   ```bash
   docker compose ps
   ```

2. Check logs:
   ```bash
   docker compose logs postgres
   ```

3. Verify connection:
   ```bash
   docker compose exec postgres pg_isready -U comic
   ```

### Rebuilding After Code Changes

```bash
# Rebuild and restart
docker compose up --build -d orchestrator
```

### Clearing All Data

```bash
# Stop containers and remove volumes
docker compose down -v

# Restart fresh
docker compose up --build
```

## Production Considerations

For production deployments:

1. Use proper secrets management (not .env files)
2. Set `NODE_ENV=production`
3. Use a managed PostgreSQL instance
4. Consider Qdrant Cloud for vector storage
5. Add TLS/SSL termination
6. Configure proper resource limits in docker-compose
