#!/bin/bash

# VHDL AI IDE Build Script
# This script builds both frontend and backend for production deployment

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BUILD_DIR="build"
FRONTEND_DIR="frontend"
BACKEND_DIR="backend"
VERSION=$(date +%Y%m%d-%H%M%S)

echo -e "${BLUE}🚀 Starting VHDL AI IDE Build Process${NC}"
echo -e "${BLUE}Build Version: ${VERSION}${NC}"
echo ""

# Clean previous builds
echo -e "${YELLOW}🧹 Cleaning previous builds...${NC}"
rm -rf ${BUILD_DIR}
mkdir -p ${BUILD_DIR}

# Build Frontend
echo -e "${YELLOW}📦 Building Frontend...${NC}"
cd ${FRONTEND_DIR}

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📥 Installing frontend dependencies...${NC}"
    npm ci
fi

# Run tests
echo -e "${YELLOW}🧪 Running frontend tests...${NC}"
npm run test:ci

# Build for production
echo -e "${YELLOW}🔨 Building frontend for production...${NC}"
npm run build

# Copy build artifacts
echo -e "${YELLOW}📋 Copying frontend build artifacts...${NC}"
cp -r dist ../${BUILD_DIR}/frontend
cd ..

# Build Backend
echo -e "${YELLOW}📦 Building Backend...${NC}"
cd ${BACKEND_DIR}

# Download dependencies
echo -e "${YELLOW}📥 Downloading backend dependencies...${NC}"
go mod download

# Run tests
echo -e "${YELLOW}🧪 Running backend tests...${NC}"
go test ./... -v

# Build binary
echo -e "${YELLOW}🔨 Building backend binary...${NC}"
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-w -s" -o ../build/vhdl-ai-ide-server cmd/server/main.go

cd ..

# Create deployment package
echo -e "${YELLOW}📦 Creating deployment package...${NC}"
cp -r ${BACKEND_DIR}/.env.production ${BUILD_DIR}/.env
cp -r ${FRONTEND_DIR}/.env.production ${BUILD_DIR}/frontend/.env
cp README.md ${BUILD_DIR}/
cp -r docs ${BUILD_DIR}/ 2>/dev/null || echo "No docs directory found, skipping..."

# Create version file
echo "${VERSION}" > ${BUILD_DIR}/VERSION

# Create startup script
cat > ${BUILD_DIR}/start.sh << 'EOF'
#!/bin/bash
# VHDL AI IDE Startup Script

# Set environment
export GIN_MODE=release

# Start the server
./vhdl-ai-ide-server
EOF

chmod +x ${BUILD_DIR}/start.sh

# Create archive
echo -e "${YELLOW}📦 Creating deployment archive...${NC}"
tar -czf vhdl-ai-ide-${VERSION}.tar.gz -C ${BUILD_DIR} .

echo ""
echo -e "${GREEN}✅ Build completed successfully!${NC}"
echo -e "${GREEN}📦 Deployment package: vhdl-ai-ide-${VERSION}.tar.gz${NC}"
echo -e "${GREEN}📁 Build directory: ${BUILD_DIR}${NC}"
echo ""
echo -e "${BLUE}📋 Build Summary:${NC}"
echo -e "  Frontend: Built and optimized"
echo -e "  Backend: Built as static binary"
echo -e "  Tests: All passed"
echo -e "  Package: Ready for deployment"
echo ""
echo -e "${YELLOW}🚀 To deploy:${NC}"
echo -e "  1. Extract: tar -xzf vhdl-ai-ide-${VERSION}.tar.gz"
echo -e "  2. Configure: Edit .env file with your API keys"
echo -e "  3. Run: ./start.sh"