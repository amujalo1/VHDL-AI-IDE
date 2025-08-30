# VHDL AI IDE Setup Guide

This guide will help you set up the VHDL AI IDE development environment and get the application running locally.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Manual Setup](#manual-setup)
- [Configuration](#configuration)
- [Development Workflow](#development-workflow)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

## Prerequisites

### System Requirements

- **Operating System**: Windows 10+, macOS 10.15+, or Linux (Ubuntu 18.04+)
- **RAM**: 8GB minimum, 16GB recommended
- **Storage**: 5GB free space
- **Network**: Internet connection for AI provider APIs

### Required Software

1. **Node.js 18+**
   - Download from [nodejs.org](https://nodejs.org/)
   - Verify installation: `node --version`

2. **Go 1.21+**
   - Download from [golang.org](https://golang.org/)
   - Verify installation: `go version`

3. **Git**
   - Download from [git-scm.com](https://git-scm.com/)
   - Verify installation: `git --version`

### Optional Software

- **Docker**: For containerized development
- **VS Code**: Recommended IDE with Go and TypeScript extensions
- **Postman**: For API testing

## Quick Start

The fastest way to get started is using the automated setup script:

### 1. Clone the Repository

```bash
git clone <repository-url>
cd vhdl-ai-ide
```

### 2. Run Setup Script

```bash
# Make script executable (Linux/macOS)
chmod +x scripts/dev-setup.sh

# Run setup
./scripts/dev-setup.sh
```

### 3. Configure API Keys

Edit the environment files with your AI provider API keys:

```bash
# Edit backend configuration
nano backend/.env

# Add your API keys:
AI_GROQ_API_KEY=your_groq_api_key_here
AI_CLAUDE_API_KEY=your_claude_api_key_here
AI_OPENAI_API_KEY=your_openai_api_key_here
AI_GROK_API_KEY=your_grok_api_key_here
```

### 4. Start Development Servers

```bash
# Start both frontend and backend
./scripts/start-dev.sh

# Or use Make
make dev
```

### 5. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8081
- **API Health Check**: http://localhost:8081/api/health

## Manual Setup

If you prefer to set up manually or the automated script doesn't work:

### Backend Setup

1. **Navigate to backend directory**:
   ```bash
   cd backend
   ```

2. **Install Go dependencies**:
   ```bash
   go mod tidy
   ```

3. **Create environment file**:
   ```bash
   cp .env.example .env
   ```

4. **Edit environment file**:
   ```bash
   # Edit .env with your preferred editor
   nano .env
   ```

5. **Run tests**:
   ```bash
   go test ./... -v
   ```

6. **Start backend server**:
   ```bash
   go run cmd/server/main.go
   ```

### Frontend Setup

1. **Navigate to frontend directory**:
   ```bash
   cd frontend
   ```

2. **Install Node.js dependencies**:
   ```bash
   npm install
   ```

3. **Create environment file**:
   ```bash
   cp .env.example .env
   ```

4. **Run tests**:
   ```bash
   npm test
   ```

5. **Start development server**:
   ```bash
   npm run dev
   ```

## Configuration

### Backend Configuration (.env)

```bash
# Server Configuration
SERVER_PORT=8081
SERVER_HOST=localhost
GIN_MODE=debug

# AI Provider Configuration
AI_GROQ_API_KEY=your_groq_api_key_here
AI_GROQ_ENABLED=true

AI_CLAUDE_API_KEY=your_claude_api_key_here
AI_CLAUDE_ENABLED=true

AI_OPENAI_API_KEY=your_openai_api_key_here
AI_OPENAI_ENABLED=true

AI_GROK_API_KEY=your_grok_api_key_here
AI_GROK_ENABLED=true

# Database Configuration
DATABASE_DRIVER=sqlite
DATABASE_DATABASE=vhdl_ai_ide_dev.db

# Logging Configuration
LOGGING_LEVEL=debug
LOGGING_FORMAT=text
```

### Frontend Configuration (.env)

```bash
# API Configuration
VITE_API_BASE_URL=http://localhost:8081/api

# Application Configuration
VITE_APP_NAME=VHDL AI IDE
VITE_APP_VERSION=1.0.0
VITE_APP_ENVIRONMENT=development

# Development Features
VITE_ENABLE_DEVTOOLS=true
VITE_LOG_LEVEL=debug
```

### AI Provider Setup

You need at least one AI provider API key. Here's how to get them:

#### Groq API Key

1. Visit [console.groq.com](https://console.groq.com)
2. Sign up or log in
3. Navigate to API Keys
4. Create a new API key
5. Copy the key to your `.env` file

#### Claude API Key (Anthropic)

1. Visit [console.anthropic.com](https://console.anthropic.com)
2. Sign up or log in
3. Go to API Keys section
4. Generate a new key
5. Add to your `.env` file

#### OpenAI API Key

1. Visit [platform.openai.com](https://platform.openai.com)
2. Sign up or log in
3. Navigate to API Keys
4. Create a new secret key
5. Add to your `.env` file

#### Grok API Key (X.AI)

1. Visit [x.ai](https://x.ai)
2. Sign up for API access
3. Generate API key
4. Add to your `.env` file

## Development Workflow

### Starting Development

1. **Start both servers**:
   ```bash
   ./scripts/start-dev.sh
   ```

2. **Or start individually**:
   ```bash
   # Terminal 1 - Backend
   cd backend && go run cmd/server/main.go
   
   # Terminal 2 - Frontend
   cd frontend && npm run dev
   ```

### Making Changes

1. **Frontend changes**: Hot reload is enabled, changes appear immediately
2. **Backend changes**: Restart the Go server to see changes
3. **Environment changes**: Restart both servers

### Running Tests

```bash
# Run all tests
./scripts/test-all.sh

# Or run individually
cd frontend && npm test
cd backend && go test ./... -v
```

### Building for Production

```bash
# Build everything
./scripts/build.sh

# Or build individually
cd frontend && npm run build
cd backend && go build -o bin/server cmd/server/main.go
```

## Testing

### Frontend Testing

```bash
cd frontend

# Unit tests
npm run test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# Component tests
npm run test:components

# Integration tests
npm run test:integration

# Accessibility tests
npm run test:accessibility
```

### Backend Testing

```bash
cd backend

# Unit tests
go test ./... -v

# With race detection
go test ./... -v -race

# With coverage
go test ./... -v -coverprofile=coverage.out

# Integration tests
go test ./... -tags=integration -v

# Load tests
go test ./internal/handlers -run TestLoadTest -v
```

### End-to-End Testing

```bash
# Make sure both servers are running, then:
./scripts/e2e-test.sh
```

## Troubleshooting

### Common Issues

#### Port Already in Use

```bash
# Find process using port 8081
lsof -i :8081

# Kill the process
kill -9 <PID>

# Or change port in .env file
SERVER_PORT=8081
```

#### Node.js Version Issues

```bash
# Check Node.js version
node --version

# If using nvm, switch to Node 18+
nvm install 18
nvm use 18
```

#### Go Module Issues

```bash
# Clean module cache
go clean -modcache

# Re-download dependencies
go mod download
go mod tidy
```

#### API Key Issues

1. **Verify API keys are correct**
2. **Check API key permissions**
3. **Ensure API keys are not expired**
4. **Test API keys directly**:
   ```bash
   curl -H "Authorization: Bearer $GROQ_API_KEY" \
        https://api.groq.com/openai/v1/models
   ```

#### Frontend Build Issues

```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

#### Backend Build Issues

```bash
# Clean Go build cache
go clean -cache

# Rebuild
go build cmd/server/main.go
```

### Performance Issues

#### Slow Development Server

1. **Check system resources** (RAM, CPU)
2. **Close unnecessary applications**
3. **Use SSD storage if possible**
4. **Increase Node.js memory limit**:
   ```bash
   export NODE_OPTIONS="--max-old-space-size=4096"
   ```

#### Slow API Responses

1. **Check internet connection**
2. **Verify AI provider API status**
3. **Monitor backend logs**
4. **Test with different AI providers**

### Getting Help

1. **Check logs**:
   ```bash
   # Backend logs
   cd backend && go run cmd/server/main.go

   # Frontend logs
   cd frontend && npm run dev
   ```

2. **Enable debug mode**:
   ```bash
   # In backend/.env
   LOGGING_LEVEL=debug
   
   # In frontend/.env
   VITE_LOG_LEVEL=debug
   ```

3. **Test API endpoints**:
   ```bash
   curl http://localhost:8081/api/health
   curl http://localhost:8081/api/v1/models
   ```

4. **Check system requirements**
5. **Review error messages carefully**
6. **Search for similar issues online**

## Next Steps

Once you have the development environment running:

1. **Explore the codebase** - Start with `frontend/src/App.tsx` and `backend/cmd/server/main.go`
2. **Read the API documentation** - Check `docs/API.md`
3. **Try the features** - Generate some VHDL code, explain code sections, modify code
4. **Run the test suite** - Ensure everything works correctly
5. **Make your first change** - Try modifying a component or adding a feature

## Development Tips

1. **Use VS Code** with Go and TypeScript extensions
2. **Enable auto-save** for faster development
3. **Use the browser dev tools** for frontend debugging
4. **Monitor the backend logs** for API issues
5. **Test with different AI providers** to ensure compatibility
6. **Write tests** for new features
7. **Follow the existing code style** and patterns

Happy coding! 🚀