# VHDL AI IDE

A modern web-based Integrated Development Environment for VHDL code generation, analysis, and modification using AI models.

## Features

- **AI-Powered Code Generation**: Generate VHDL design and testbench files from natural language descriptions
- **Multiple AI Models**: Support for Groq, Claude, OpenAI, and Grok AI providers
- **Code Analysis**: Get detailed explanations of VHDL code sections
- **Code Modification**: Modify specific code sections using natural language prompts
- **Professional Editor**: Monaco Editor with VHDL syntax highlighting
- **Responsive Design**: Works on desktop and tablet devices

## Architecture

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Go + Gin framework
- **Editor**: Monaco Editor with custom VHDL language support
- **State Management**: Zustand + React Query
- **AI Integration**: Multiple provider abstraction layer

## Development Setup

### Prerequisites

- Node.js 18+ and npm/yarn
- Go 1.21+
- Git

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

### Backend Setup

```bash
cd backend
go mod tidy
cp .env.example .env
# Edit .env with your AI provider API keys
go run cmd/server/main.go
```

### Full Development

```bash
# Terminal 1 - Backend
cd backend && go run cmd/server/main.go

# Terminal 2 - Frontend
cd frontend && npm run dev
```

The application will be available at `http://localhost:3000`

## Project Structure

```
├── frontend/                 # React TypeScript frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── services/        # API services
│   │   ├── store/          # State management
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Utility functions
│   └── package.json
├── backend/                 # Go backend
│   ├── cmd/server/         # Application entry point
│   ├── internal/           # Private application code
│   │   ├── config/         # Configuration
│   │   ├── handlers/       # HTTP handlers
│   │   ├── models/         # Data models
│   │   ├── server/         # Server setup
│   │   └── services/       # Business logic
│   ├── pkg/ai/            # AI provider integrations
│   └── go.mod
└── README.md
```

## Environment Variables

### Frontend (.env)
- `VITE_API_BASE_URL`: Backend API URL
- `VITE_APP_NAME`: Application name
- `VITE_APP_VERSION`: Application version

### Backend (.env)
- `PORT`: Server port (default: 8081)
- `GIN_MODE`: Gin framework mode (debug/release)
- `GROQ_API_KEY`: Groq AI API key
- `CLAUDE_API_KEY`: Claude AI API key
- `OPENAI_API_KEY`: OpenAI API key
- `GROK_API_KEY`: Grok AI API key
- `RATE_LIMIT_REQUESTS_PER_MINUTE`: Rate limiting configuration
- `LOG_LEVEL`: Logging level
- `LOG_FORMAT`: Log output format

## Deployment

### Quick Deployment with Docker

```bash
# Clone and setup
git clone <repository-url>
cd vhdl-ai-ide

# Configure environment
cp .env.example .env
# Edit .env with your AI provider API keys

# Deploy with Docker
docker-compose up -d
```

### Production Deployment

```bash
# Build for production
./scripts/build.sh

# Deploy to server
sudo ./scripts/deploy.sh vhdl-ai-ide-*.tar.gz
```

### Available Scripts

- `./scripts/dev-setup.sh` - Set up development environment
- `./scripts/start-dev.sh` - Start development servers
- `./scripts/build.sh` - Build for production
- `./scripts/deploy.sh` - Deploy to production server
- `./scripts/e2e-test.sh` - Run end-to-end tests
- `./scripts/integration-test.sh` - Run integration tests
- `./scripts/validate-requirements.sh` - Validate all requirements

### Testing

```bash
# Run all tests
make test

# Run specific test suites
make test-fe          # Frontend tests only
make test-be          # Backend tests only
make e2e-test         # End-to-end tests

# Validate requirements
./scripts/validate-requirements.sh
```

## Documentation

- [Setup Guide](docs/SETUP.md) - Detailed setup instructions
- [Deployment Guide](docs/DEPLOYMENT.md) - Production deployment guide
- [API Documentation](docs/API.md) - REST API reference

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Run validation: `./scripts/validate-requirements.sh`
6. Submit a pull request

## License

MIT License - see LICENSE file for details