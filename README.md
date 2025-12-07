# Comic Orchestrator 🎨

An AI-powered comic book generation engine that orchestrates multiple LLM agents to create complete comic issues from simple premises.

[![Node.js](https://img.shields.io/badge/Node.js-20+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Tested%20with-Vitest-yellow.svg)](https://vitest.dev/)
[![License](https://img.shields.io/badge/License-CC%20BY--NC--ND%204.0-purple.svg)](LICENSE)

## Overview

Comic Orchestrator uses a multi-agent architecture powered by Google's Gemini AI to transform a story premise into a fully structured comic book issue. The system handles:

- **Story Planning** - Expanding premises into multi-act storylines with beats
- **Page Layout** - Generating dynamic panel arrangements
- **Scene Management** - Breaking down pages into detailed panel descriptions
- **Character Acting** - Generating contextual dialogue with character memories
- **Lettering** - Planning speech bubbles, captions, and SFX placement
- **Art Prompts** - Creating detailed image generation prompts

## Architecture

```
┌────────────────────────────────────────────────--─────────────────┐
├───────────────────────────────────────────────────────────────────┤
│                        Orchestrator Service                       │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                     8 LLM Brain Agents                      │  │
│  │  ┌───────────-┐ ┌──────────┐ ┌─────────-┐ ┌───────────────┐ │  │
│  │  │   Story    │ │  Layout  │ │  Scene   │ │    Context    │ │  │
│  │  │Orchestrator│ │  Engine  │ │ Manager  │ │    Builder    │ │  │
│  │  └───────────-┘ └──────────┘ └─────────-┘ └───────────────┘ │  │
│  │  ┌──────────-─┐ ┌──────────┐ ┌────────-─┐ ┌───────────────┐ │  │
│  │  │ Character  │ │Lettering │ │Art Prompt│ │    Memory     │ │  │
│  │  │   Actor    │ │  Engine  │ │Generator │ │    Writer     │ │  │
│  │  └───────────-┘ └──────────┘ └─────────-┘ └───────────────┘ │  │
│  └─────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────┘
         │                    │                    │
         ▼                    ▼                    ▼
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│   Doc Store     │  │  Vector Store   │  │   Gemini API    │
│   (Postgres)    │  │    (Qdrant)     │  │   (LLM + Emb)   │
└─────────────────┘  └─────────────────┘  └─────────────────┘
```

## Packages

```
┌────────────────────────────────────┬──────────────────────────────────────────────┐
│ Package                            | Description                                  │
|────────────────────────────────────┼──────────────────────────────────────────────┤
│ `@comic-orchestrator/shared`       │ Shared types, config, and Gemini client      │
│ `@comic-orchestrator/llm-agents`   │ 8 specialized LLM brain agents               │
│ `@comic-orchestrator/doc-store`    │ PostgreSQL repositories with Prisma          │
│ `@comic-orchestrator/vector-store` │ Qdrant vector embeddings for memories        │
│ `@comic-orchestrator/orchestrator` │ Main service coordinating everything         │
└────────────────────────────────────┴──────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 8+
- Docker & Docker Compose
- Google Gemini API key

### 1. Clone and Install

```bash
git clone https://github.com/ellyseum/comic-orchestrator.git
cd comic-orchestrator
```

### 2. Bootstrap (Recommended)

The bootstrap script handles all setup automatically:

```bash
./scripts/bootstrap.sh
# Or: pnpm bootstrap
```

This will:
- Check prerequisites (Node.js 20+, pnpm 8+, Docker)
- Create `.env` from `.env.example`
- Install dependencies
- Start Docker containers (PostgreSQL, Qdrant, Redis)
- Run database migrations
- Build all packages

### 3. Manual Setup (Alternative)

If you prefer manual setup:

```bash
pnpm install
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
pnpm docker:up
pnpm db:migrate
pnpm build
```

### 4. Start the Service

```bash
# Start the orchestrator service
pnpm --filter @comic-orchestrator/orchestrator start
```

The API will be available at `http://localhost:3000`.

## API Endpoints

### Generate Issue

```http
POST /issues
Content-Type: application/json

{
  "premise": "A young hero discovers their mentor is secretly a villain",
  "characterIds": ["char-uuid-1", "char-uuid-2"],
  "constraints": {
    "page_count": 22,
    "tone": "dramatic",
    "act_structure": 3,
    "genre": "superhero"
  }
}
```

**Response:**
```json
{
  "issueId": "issue-uuid",
  "title": "The Betrayal",
  "pageCount": 22
}
```

### Get Issue

```http
GET /issues/:issueId
```

Returns the full issue with all details including pages, panels, characters, and dialogue.

### List Issues

```http
GET /issues
```

Returns all issues with basic metadata.

### Health Check

```http
GET /health
```

## Development

### Available Scripts

```bash
# Development
pnpm dev              # Watch mode for all packages
pnpm build            # Build all packages
pnpm typecheck        # Type check all packages

# Testing
pnpm test             # Run all tests (38 tests)
pnpm test:shared      # Run shared package tests
pnpm test:vector-store # Run vector-store tests
pnpm test:orchestrator # Run orchestrator tests

# Database
pnpm db:generate      # Generate Prisma client
pnpm db:migrate       # Run migrations
pnpm db:push          # Push schema changes
pnpm db:studio        # Open Prisma Studio

# Docker
pnpm docker:up        # Start containers
pnpm docker:down      # Stop containers
pnpm docker:logs      # View logs
```

### Project Structure

```
comic-orchestrator/
├── packages/
│   └── shared/                 # Shared utilities and types
│       └── src/
│           ├── config.ts       # Environment configuration
│           ├── llm/            # Gemini client
│           └── types/          # TypeScript interfaces
├── services/
│   ├── doc-store/              # PostgreSQL data layer
│   │   ├── prisma/             # Database schema
│   │   └── src/repositories/   # CRUD operations
│   ├── llm-agents/             # LLM brain agents
│   │   └── src/
│   │       ├── storyOrchestrator.ts
│   │       ├── layoutEngine.ts
│   │       ├── sceneManager.ts
│   │       ├── characterContextBuilder.ts
│   │       ├── characterActor.ts
│   │       ├── letteringEngine.ts
│   │       ├── panelArtPromptGenerator.ts
│   │       └── characterMemoryWriter.ts
│   ├── vector-store/           # Qdrant vector embeddings
│   │   └── src/
│   │       ├── qdrantClient.ts
│   │       └── embeddingPipeline.ts
│   └── orchestrator/           # Main API service
│       └── src/
│           ├── httpServer.ts
│           └── orchestratorService.ts
├── terraform/                  # GCP infrastructure as code
│   ├── main.tf                 # Cloud Run, Cloud SQL, VPC
│   ├── variables.tf            # Configuration variables
│   └── outputs.tf              # Deployment outputs
├── Makefile                    # Deployment automation
├── cloudbuild.yaml             # CI/CD pipeline
├── docker-compose.yml
├── DOCKER.md
└── GCP.md                      # Cloud deployment guide
```

## LLM Brain Agents

### 1. Story Orchestrator
Expands a premise into a structured multi-page storyline with acts and beats.

### 2. Layout Engine
Generates panel arrangements for each page based on narrative impact.

### 3. Scene Manager
Creates detailed panel descriptions including characters, actions, and camera angles.

### 4. Character Context Builder
Retrieves relevant character memories for contextual dialogue generation.

### 5. Character Actor
Generates dialogue, inner thoughts, and emotional reactions for each character.

### 6. Lettering Engine
Plans speech bubble styles, positions, and SFX placements.

### 7. Panel Art Prompt Generator
Creates detailed positive/negative prompts for image generation.

### 8. Character Memory Writer
Extracts and stores character memories for future context retrieval.

## Database Schema

The system uses PostgreSQL for structured data:

- **Characters** - Profiles, appearances, personalities
- **Issues** - Comic issues with metadata
- **Pages** - Page layouts and scene descriptions
- **Panels** - Individual panels with art prompts
- **DialogueLines** - Character dialogue
- **LetteringInstructions** - Bubble and SFX placement
- **CharacterMemories** - Long-term character knowledge

Qdrant stores vector embeddings for semantic memory search.

## Docker Development

See [DOCKER.md](./DOCKER.md) for detailed Docker instructions.

```bash
# Full Docker development
docker compose up --build

# Run migrations in Docker
docker compose --profile migrate run --rm prisma-migrate
```

## GCP Cloud Deployment

Deploy to Google Cloud Platform using Cloud Run, Cloud SQL, and Terraform.

See [GCP.md](./GCP.md) for detailed deployment instructions.

### Quick Deploy

```bash
# Initial setup (run once)
make setup

# Deploy infrastructure with Terraform
make infra-init
make infra-apply

# Build and deploy to Cloud Run
make deploy-all

# Run database migrations
make db-migrate
```

### Make Commands
```
┌────────────────────┬────────────────────────────────┐
│ Command            │ Description                    │
├────────────────────┼────────────────────────────────┤
│ `make help`        │ Show all available commands    │
│ `make setup`       │ Initial GCP project setup      │
│ `make build`       │ Build Docker images locally    │
│ `make push`        │ Push to Artifact Registry      │
│ `make deploy`      │ Deploy to Cloud Run            │
│ `make deploy-all`  │ Build, push, and deploy        │
│ `make infra-apply` │ Apply Terraform infrastructure │
│ `make logs`        │ View Cloud Run logs            │
│ `make status`      │ Show deployment status         │
╰────────────────────┴────────────────────────────────╯
```
## Testing

The project uses Vitest for testing with 38 tests across 3 suites:

```bash
# Run all tests
pnpm test

# With coverage
pnpm test:shared -- --coverage

# Bootstrap a fresh development environment
pnpm bootstrap
```

**Test Coverage:**
- `GeminiClient` - HTTP mocking, error handling
- `EmbeddingPipeline` - Gemini/Qdrant mocking
- `OrchestratorService` - Full pipeline integration

## Configuration
```
┌──────────────────────────┬──────────────────────────────┬─────────────────────────┐
│ Variable                 │ Description                  │ Default                 │
├──────────────────────────┼──────────────────────────────┼─────────────────────────┤
│ `GEMINI_API_KEY`         │ Google Gemini API key        │ Required                │
│ `GEMINI_MODEL_TEXT`      │ Text generation model        │ `gemini-3-pro-preview`  │
│ `GEMINI_MODEL_EMBEDDING` │ Embedding model              │ `gemini-embedding-001`  │
│ `DATABASE_URL`           │ PostgreSQL connection string │ See `.env.example`      │
│ `QDRANT_URL`             │ Qdrant vector DB URL         │ `http://localhost:6333` │
│ `ORCHESTRATOR_PORT`      │ API server port              │ `3000`                  │
╰──────────────────────────┴──────────────────────────────┴─────────────────────────╯
```

## Roadmap

- [x] Image generation integration (Gemini Imagen 3)
- [ ] Web UI for comic preview
- [ ] Real-time generation progress
- [ ] Multi-language support
- [ ] Character design agent
- [ ] Style consistency enforcement

## Contributing

1. Fork the repository
2. Create a feature branch
3. Run tests: `pnpm test`
4. Submit a pull request

## License

This work is licensed under [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) © [Ellyseum](https://github.com/ellyseum)
