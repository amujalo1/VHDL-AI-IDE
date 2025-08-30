#!/bin/bash

# VHDL AI IDE Development Setup Script
# This script sets up the development environment

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🚀 VHDL AI IDE Development Setup${NC}"
echo ""

# Check prerequisites
echo -e "${YELLOW}🔍 Checking prerequisites...${NC}"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js 18+ first.${NC}"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Node.js version 18+ is required. Current version: $(node --version)${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js $(node --version)${NC}"

# Check npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✅ npm $(npm --version)${NC}"

# Check Go
if ! command -v go &> /dev/null; then
    echo -e "${RED}❌ Go is not installed. Please install Go 1.21+ first.${NC}"
    exit 1
fi

GO_VERSION=$(go version | grep -o 'go[0-9]\+\.[0-9]\+' | cut -d'o' -f2)
GO_MAJOR=$(echo $GO_VERSION | cut -d'.' -f1)
GO_MINOR=$(echo $GO_VERSION | cut -d'.' -f2)

if [ "$GO_MAJOR" -lt 1 ] || ([ "$GO_MAJOR" -eq 1 ] && [ "$GO_MINOR" -lt 21 ]); then
    echo -e "${RED}❌ Go version 1.21+ is required. Current version: $(go version)${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Go $(go version | grep -o 'go[0-9]\+\.[0-9]\+\.[0-9]\+')${NC}"

# Check Git
if ! command -v git &> /dev/null; then
    echo -e "${RED}❌ Git is not installed${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Git $(git --version | cut -d' ' -f3)${NC}"

echo ""

# Setup frontend
echo -e "${YELLOW}📦 Setting up frontend...${NC}"
cd frontend

if [ ! -f ".env" ]; then
    echo -e "${YELLOW}📝 Creating frontend .env file...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✅ Created frontend/.env - please edit with your configuration${NC}"
fi

echo -e "${YELLOW}📥 Installing frontend dependencies...${NC}"
npm install

echo -e "${YELLOW}🧪 Running frontend tests...${NC}"
npm run test:ci

cd ..

# Setup backend
echo -e "${YELLOW}📦 Setting up backend...${NC}"
cd backend

if [ ! -f ".env" ]; then
    echo -e "${YELLOW}📝 Creating backend .env file...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✅ Created backend/.env - please edit with your API keys${NC}"
fi

echo -e "${YELLOW}📥 Installing backend dependencies...${NC}"
go mod tidy

echo -e "${YELLOW}🧪 Running backend tests...${NC}"
go test ./... -v

cd ..

# Create development scripts
echo -e "${YELLOW}📝 Creating development scripts...${NC}"

# Create start-dev script
cat > scripts/start-dev.sh << 'EOF'
#!/bin/bash

# Start development servers
echo "🚀 Starting VHDL AI IDE Development Servers"
echo ""
echo "Backend will run on: http://localhost:8080"
echo "Frontend will run on: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all servers"

# Function to kill all background processes
cleanup() {
    echo ""
    echo "🛑 Stopping development servers..."
    kill $(jobs -p) 2>/dev/null || true
    exit 0
}

# Set up trap to catch Ctrl+C
trap cleanup SIGINT SIGTERM

# Start backend
cd backend
go run cmd/server/main.go &
BACKEND_PID=$!

# Wait a moment for backend to start
sleep 2

# Start frontend
cd ../frontend
npm run dev &
FRONTEND_PID=$!

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID
EOF

chmod +x scripts/start-dev.sh

# Create test script
cat > scripts/test-all.sh << 'EOF'
#!/bin/bash

# Run all tests
echo "🧪 Running all tests..."

echo ""
echo "📦 Frontend Tests:"
cd frontend
npm run test:all

echo ""
echo "📦 Backend Tests:"
cd ../backend
go test ./... -v -race -coverprofile=coverage.out

echo ""
echo "✅ All tests completed!"
EOF

chmod +x scripts/test-all.sh

# Make scripts executable
chmod +x scripts/*.sh

echo ""
echo -e "${GREEN}🎉 Development environment setup completed!${NC}"
echo ""
echo -e "${BLUE}📋 What's been set up:${NC}"
echo -e "  ✅ Frontend dependencies installed"
echo -e "  ✅ Backend dependencies installed"
echo -e "  ✅ Environment files created"
echo -e "  ✅ Development scripts created"
echo -e "  ✅ All tests passing"
echo ""
echo -e "${YELLOW}🔧 Next steps:${NC}"
echo -e "  1. Edit frontend/.env and backend/.env with your configuration"
echo -e "  2. Add your AI provider API keys to backend/.env"
echo -e "  3. Run: ./scripts/start-dev.sh to start development servers"
echo ""
echo -e "${BLUE}📚 Available commands:${NC}"
echo -e "  ./scripts/start-dev.sh  - Start development servers"
echo -e "  ./scripts/test-all.sh   - Run all tests"
echo -e "  ./scripts/build.sh      - Build for production"
echo -e "  make dev                - Alternative way to start dev servers"
echo -e "  make test               - Alternative way to run tests"
echo ""
echo -e "${GREEN}Happy coding! 🚀${NC}"