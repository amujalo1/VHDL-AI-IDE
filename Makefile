# VHDL AI IDE Development Makefile

.PHONY: help install dev build test clean setup deploy docker e2e-test

# Default target
help:
	@echo "Available commands:"
	@echo ""
	@echo "Development:"
	@echo "  setup      - Set up development environment"
	@echo "  install    - Install dependencies for both frontend and backend"
	@echo "  dev        - Start development servers (frontend and backend)"
	@echo "  frontend   - Start only frontend development server"
	@echo "  backend    - Start only backend development server"
	@echo ""
	@echo "Testing:"
	@echo "  test       - Run tests for both frontend and backend"
	@echo "  test-fe    - Run only frontend tests"
	@echo "  test-be    - Run only backend tests"
	@echo "  e2e-test   - Run end-to-end tests"
	@echo ""
	@echo "Building & Deployment:"
	@echo "  build      - Build both frontend and backend for production"
	@echo "  docker     - Build and run with Docker"
	@echo "  deploy     - Deploy to production (requires build artifacts)"
	@echo ""
	@echo "Maintenance:"
	@echo "  clean      - Clean build artifacts and dependencies"
	@echo "  clean-all  - Clean everything including Docker images"

# Install dependencies
install:
	@echo "Installing frontend dependencies..."
	cd frontend && npm install
	@echo "Installing backend dependencies..."
	cd backend && go mod tidy
	@echo "Dependencies installed successfully!"

# Development servers
dev:
	@echo "Starting development servers..."
	@echo "Backend will run on http://localhost:8081"
	@echo "Frontend will run on http://localhost:3000"
	@make -j2 backend frontend

frontend:
	cd frontend && npm run dev

backend:
	cd backend && go run cmd/server/main.go

# Build for production
build:
	@echo "Building frontend..."
	cd frontend && npm run build
	@echo "Building backend..."
	cd backend && go build -o bin/server cmd/server/main.go
	@echo "Build completed!"

# Run tests
test:
	@echo "Running frontend tests..."
	cd frontend && npm test
	@echo "Running backend tests..."
	cd backend && go test ./...
	@echo "All tests completed!"

# Clean build artifacts
clean:
	@echo "Cleaning build artifacts..."
	rm -rf frontend/dist
	rm -rf frontend/node_modules
	rm -rf backend/bin
	cd backend && go clean
	@echo "Clean completed!"

# Setup development environment
setup:
	@echo "Setting up development environment..."
	chmod +x scripts/*.sh
	./scripts/dev-setup.sh

# Testing targets
test-fe:
	@echo "Running frontend tests..."
	cd frontend && npm run test:all

test-be:
	@echo "Running backend tests..."
	cd backend && go test ./... -v -race

e2e-test:
	@echo "Running end-to-end tests..."
	./scripts/e2e-test.sh

# Docker targets
docker:
	@echo "Building and running with Docker..."
	docker-compose up --build -d

docker-prod:
	@echo "Running production Docker setup..."
	docker-compose --profile production up --build -d

# Deployment targets
deploy:
	@echo "Deploying to production..."
	./scripts/build.sh
	@echo "Build completed. Use './scripts/deploy.sh <package>' to deploy."

# Enhanced clean targets
clean-all: clean
	@echo "Cleaning Docker images..."
	docker-compose down --rmi all --volumes --remove-orphans 2>/dev/null || true
	docker system prune -f 2>/dev/null || true

# Setup environment files
setup-env:
	@echo "Setting up environment files..."
	cp frontend/.env.example frontend/.env
	cp backend/.env.example backend/.env
	@echo "Environment files created. Please edit them with your API keys."