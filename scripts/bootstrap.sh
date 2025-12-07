#!/usr/bin/env bash
# =============================================================================
# Comic Orchestrator Bootstrap Script
# =============================================================================
# This script sets up a fresh development environment for the project.
#
# Usage:
#   ./scripts/bootstrap.sh          # Full bootstrap
#   ./scripts/bootstrap.sh --skip-docker  # Skip Docker containers
#   ./scripts/bootstrap.sh --help   # Show help
# =============================================================================

set -euo pipefail

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
REQUIRED_NODE_VERSION=20
REQUIRED_PNPM_VERSION=8

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Flags
SKIP_DOCKER=false
VERBOSE=false

# -----------------------------------------------------------------------------
# Helper Functions
# -----------------------------------------------------------------------------
log_info() {
    echo -e "${CYAN}ℹ${NC} $1"
}

log_success() {
    echo -e "${GREEN}✓${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

log_error() {
    echo -e "${RED}✗${NC} $1"
}

log_step() {
    echo ""
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${CYAN}  $1${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

show_help() {
    cat << EOF
Comic Orchestrator Bootstrap Script

Usage:
    ./scripts/bootstrap.sh [options]

Options:
    --skip-docker    Skip starting Docker containers
    --verbose        Show verbose output
    --help           Show this help message

Examples:
    ./scripts/bootstrap.sh                # Full bootstrap
    ./scripts/bootstrap.sh --skip-docker  # Skip Docker (if already running)
EOF
    exit 0
}

check_command() {
    if ! command -v "$1" &> /dev/null; then
        return 1
    fi
    return 0
}

version_gte() {
    # Compare versions: returns 0 if $1 >= $2
    printf '%s\n%s\n' "$2" "$1" | sort -V -C
}

wait_for_postgres() {
    local max_attempts=30
    local attempt=1
    
    log_info "Waiting for PostgreSQL to be ready..."
    
    while [ $attempt -le $max_attempts ]; do
        if docker exec comic-postgres pg_isready -U comic -d comic_orchestrator &> /dev/null; then
            log_success "PostgreSQL is ready"
            return 0
        fi
        
        if [ $VERBOSE = true ]; then
            echo "  Attempt $attempt/$max_attempts..."
        fi
        
        sleep 1
        ((attempt++))
    done
    
    log_error "PostgreSQL failed to start within $max_attempts seconds"
    return 1
}

wait_for_qdrant() {
    local max_attempts=30
    local attempt=1
    
    log_info "Waiting for Qdrant to be ready..."
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s http://localhost:6333/readyz &> /dev/null; then
            log_success "Qdrant is ready"
            return 0
        fi
        
        if [ $VERBOSE = true ]; then
            echo "  Attempt $attempt/$max_attempts..."
        fi
        
        sleep 1
        ((attempt++))
    done
    
    log_error "Qdrant failed to start within $max_attempts seconds"
    return 1
}

# -----------------------------------------------------------------------------
# Parse Arguments
# -----------------------------------------------------------------------------
while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-docker)
            SKIP_DOCKER=true
            shift
            ;;
        --verbose)
            VERBOSE=true
            shift
            ;;
        --help|-h)
            show_help
            ;;
        *)
            log_error "Unknown option: $1"
            echo "Use --help for usage information"
            exit 1
            ;;
    esac
done

# -----------------------------------------------------------------------------
# Main Script
# -----------------------------------------------------------------------------
cd "$PROJECT_ROOT"

echo ""
echo -e "${CYAN}╔═══════════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║                                                                           ║${NC}"
echo -e "${CYAN}║              🎨  Comic Orchestrator Bootstrap Script  🎨                 ║${NC}"
echo -e "${CYAN}║                                                                           ║${NC}"
echo -e "${CYAN}╚═══════════════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# -----------------------------------------------------------------------------
# Step 1: Check Prerequisites
# -----------------------------------------------------------------------------
log_step "Step 1: Checking Prerequisites"

# Check Node.js
if ! check_command node; then
    log_error "Node.js is not installed"
    echo "  Please install Node.js $REQUIRED_NODE_VERSION or higher:"
    echo "  https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VERSION" -lt "$REQUIRED_NODE_VERSION" ]; then
    log_error "Node.js version $REQUIRED_NODE_VERSION+ required (found v$(node -v | sed 's/v//'))"
    exit 1
fi
log_success "Node.js $(node -v)"

# Check pnpm
if ! check_command pnpm; then
    log_warning "pnpm is not installed. Installing via npm..."
    npm install -g pnpm
fi

PNPM_VERSION=$(pnpm -v | cut -d. -f1)
if [ "$PNPM_VERSION" -lt "$REQUIRED_PNPM_VERSION" ]; then
    log_error "pnpm version $REQUIRED_PNPM_VERSION+ required (found $(pnpm -v))"
    exit 1
fi
log_success "pnpm $(pnpm -v)"

# Check Docker
if ! check_command docker; then
    log_error "Docker is not installed"
    echo "  Please install Docker Desktop:"
    echo "  https://www.docker.com/products/docker-desktop/"
    exit 1
fi

if ! docker info &> /dev/null; then
    log_error "Docker daemon is not running"
    echo "  Please start Docker Desktop"
    exit 1
fi
log_success "Docker $(docker -v | grep -oE '[0-9]+\.[0-9]+\.[0-9]+')"

# Check Docker Compose
if ! docker compose version &> /dev/null; then
    log_error "Docker Compose is not available"
    echo "  Please ensure Docker Compose is installed"
    exit 1
fi
log_success "Docker Compose $(docker compose version --short)"

# -----------------------------------------------------------------------------
# Step 2: Environment Setup
# -----------------------------------------------------------------------------
log_step "Step 2: Environment Setup"

if [ ! -f .env ]; then
    if [ -f .env.example ]; then
        cp .env.example .env
        log_success "Created .env from .env.example"
        log_warning "Please edit .env and add your GEMINI_API_KEY"
    else
        log_error ".env.example not found"
        exit 1
    fi
else
    log_success ".env file already exists"
fi

# Check if GEMINI_API_KEY is set
if grep -q "GEMINI_API_KEY=your-gemini-api-key-here" .env 2>/dev/null; then
    log_warning "GEMINI_API_KEY is not configured in .env"
    log_info "The project will not be fully functional until you add your API key"
fi

# Load environment variables for subsequent commands
log_info "Loading environment variables from .env..."
set -a
# shellcheck source=/dev/null
source .env
set +a
log_success "Environment variables loaded"

# -----------------------------------------------------------------------------
# Step 3: Install Dependencies
# -----------------------------------------------------------------------------
log_step "Step 3: Installing Dependencies"

pnpm install
log_success "Dependencies installed"

# -----------------------------------------------------------------------------
# Step 4: Start Docker Services
# -----------------------------------------------------------------------------
if [ "$SKIP_DOCKER" = false ]; then
    log_step "Step 4: Starting Docker Services"
    
    # Check if containers are already running
    if docker ps --format '{{.Names}}' | grep -q "comic-postgres"; then
        log_info "Docker containers already running"
        docker compose ps
    else
        docker compose up -d
        log_success "Docker containers started"
    fi
    
    # Wait for services to be healthy
    wait_for_postgres
    wait_for_qdrant
else
    log_step "Step 4: Skipping Docker Services (--skip-docker)"
    log_info "Make sure PostgreSQL and Qdrant are running"
fi

# -----------------------------------------------------------------------------
# Step 5: Database Setup
# -----------------------------------------------------------------------------
log_step "Step 5: Database Setup"

# Generate Prisma client
log_info "Generating Prisma client..."
pnpm db:generate
log_success "Prisma client generated"

# Run migrations
log_info "Running database migrations..."
pnpm db:migrate
log_success "Database migrations applied"

# -----------------------------------------------------------------------------
# Step 6: Build Packages
# -----------------------------------------------------------------------------
log_step "Step 6: Building Packages"

pnpm build
log_success "All packages built"

# -----------------------------------------------------------------------------
# Complete!
# -----------------------------------------------------------------------------
echo ""
echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                                                                           ║${NC}"
echo -e "${GREEN}║                    ✨  Bootstrap Complete!  ✨                           ║${NC}"
echo -e "${GREEN}║                                                                           ║${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════════════════╝${NC}"
echo ""

echo -e "${CYAN}Next Steps:${NC}"
echo ""
if grep -q "GEMINI_API_KEY=your-gemini-api-key-here" .env 2>/dev/null; then
    echo -e "  ${YELLOW}1. Add your Gemini API key to .env${NC}"
    echo "     Get one at: https://aistudio.google.com/apikey"
    echo ""
    echo "  2. Run tests:"
    echo "     pnpm test              # Unit tests"
    echo "     pnpm test:http         # HTTP API integration tests"
    echo ""
else
    echo "  1. Run tests:"
    echo "     pnpm test              # Unit tests"
    echo "     pnpm test:http         # HTTP API integration tests"
    echo ""
fi

echo "  View services:"
echo "     pnpm db:studio           # Prisma database GUI"
echo "     docker compose logs -f   # Docker logs"
echo ""
echo "  Start development:"
echo "     pnpm dev                 # Start all services in dev mode"
echo ""

exit 0
