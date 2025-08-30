#!/bin/bash

# VHDL AI IDE Deployment Script
# This script handles deployment to various environments

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Default values
ENVIRONMENT="production"
DEPLOY_DIR="/opt/vhdl-ai-ide"
SERVICE_NAME="vhdl-ai-ide"
USER="vhdl-ai-ide"

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        -e|--environment)
            ENVIRONMENT="$2"
            shift 2
            ;;
        -d|--deploy-dir)
            DEPLOY_DIR="$2"
            shift 2
            ;;
        -u|--user)
            USER="$2"
            shift 2
            ;;
        -h|--help)
            echo "Usage: $0 [OPTIONS] <package.tar.gz>"
            echo "Options:"
            echo "  -e, --environment   Deployment environment (default: production)"
            echo "  -d, --deploy-dir    Deployment directory (default: /opt/vhdl-ai-ide)"
            echo "  -u, --user          Service user (default: vhdl-ai-ide)"
            echo "  -h, --help          Show this help message"
            exit 0
            ;;
        *)
            PACKAGE_FILE="$1"
            shift
            ;;
    esac
done

if [ -z "$PACKAGE_FILE" ]; then
    echo -e "${RED}❌ Error: Package file is required${NC}"
    echo "Usage: $0 [OPTIONS] <package.tar.gz>"
    exit 1
fi

if [ ! -f "$PACKAGE_FILE" ]; then
    echo -e "${RED}❌ Error: Package file '$PACKAGE_FILE' not found${NC}"
    exit 1
fi

echo -e "${BLUE}🚀 Starting VHDL AI IDE Deployment${NC}"
echo -e "${BLUE}Environment: ${ENVIRONMENT}${NC}"
echo -e "${BLUE}Deploy Directory: ${DEPLOY_DIR}${NC}"
echo -e "${BLUE}Package: ${PACKAGE_FILE}${NC}"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}❌ This script must be run as root${NC}"
    exit 1
fi

# Stop existing service if running
echo -e "${YELLOW}🛑 Stopping existing service...${NC}"
systemctl stop ${SERVICE_NAME} 2>/dev/null || echo "Service not running"

# Create user if it doesn't exist
if ! id "$USER" &>/dev/null; then
    echo -e "${YELLOW}👤 Creating service user: ${USER}${NC}"
    useradd --system --home-dir ${DEPLOY_DIR} --shell /bin/false ${USER}
fi

# Create deployment directory
echo -e "${YELLOW}📁 Creating deployment directory...${NC}"
mkdir -p ${DEPLOY_DIR}
mkdir -p ${DEPLOY_DIR}/logs
mkdir -p ${DEPLOY_DIR}/data

# Backup existing deployment
if [ -d "${DEPLOY_DIR}/current" ]; then
    echo -e "${YELLOW}💾 Backing up existing deployment...${NC}"
    mv ${DEPLOY_DIR}/current ${DEPLOY_DIR}/backup-$(date +%Y%m%d-%H%M%S)
fi

# Extract new deployment
echo -e "${YELLOW}📦 Extracting deployment package...${NC}"
mkdir -p ${DEPLOY_DIR}/current
tar -xzf ${PACKAGE_FILE} -C ${DEPLOY_DIR}/current

# Set permissions
echo -e "${YELLOW}🔐 Setting permissions...${NC}"
chown -R ${USER}:${USER} ${DEPLOY_DIR}
chmod +x ${DEPLOY_DIR}/current/vhdl-ai-ide-server
chmod +x ${DEPLOY_DIR}/current/start.sh

# Create systemd service file
echo -e "${YELLOW}⚙️ Creating systemd service...${NC}"
cat > /etc/systemd/system/${SERVICE_NAME}.service << EOF
[Unit]
Description=VHDL AI IDE Server
After=network.target

[Service]
Type=simple
User=${USER}
Group=${USER}
WorkingDirectory=${DEPLOY_DIR}/current
ExecStart=${DEPLOY_DIR}/current/vhdl-ai-ide-server
Restart=always
RestartSec=5
StandardOutput=append:${DEPLOY_DIR}/logs/app.log
StandardError=append:${DEPLOY_DIR}/logs/error.log

# Environment
Environment=GIN_MODE=release
EnvironmentFile=${DEPLOY_DIR}/current/.env

# Security settings
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=${DEPLOY_DIR}

[Install]
WantedBy=multi-user.target
EOF

# Create nginx configuration (if nginx is installed)
if command -v nginx &> /dev/null; then
    echo -e "${YELLOW}🌐 Creating nginx configuration...${NC}"
    cat > /etc/nginx/sites-available/${SERVICE_NAME} << EOF
server {
    listen 80;
    server_name _;
    
    # Serve static files
    location / {
        root ${DEPLOY_DIR}/current/frontend;
        try_files \$uri \$uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # Proxy API requests
    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
}
EOF

    # Enable site
    ln -sf /etc/nginx/sites-available/${SERVICE_NAME} /etc/nginx/sites-enabled/
    nginx -t && systemctl reload nginx
fi

# Create log rotation
echo -e "${YELLOW}📝 Setting up log rotation...${NC}"
cat > /etc/logrotate.d/${SERVICE_NAME} << EOF
${DEPLOY_DIR}/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 ${USER} ${USER}
    postrotate
        systemctl reload ${SERVICE_NAME} > /dev/null 2>&1 || true
    endscript
}
EOF

# Reload systemd and start service
echo -e "${YELLOW}🔄 Reloading systemd and starting service...${NC}"
systemctl daemon-reload
systemctl enable ${SERVICE_NAME}
systemctl start ${SERVICE_NAME}

# Wait for service to start
echo -e "${YELLOW}⏳ Waiting for service to start...${NC}"
sleep 5

# Check service status
if systemctl is-active --quiet ${SERVICE_NAME}; then
    echo -e "${GREEN}✅ Service started successfully!${NC}"
else
    echo -e "${RED}❌ Service failed to start${NC}"
    echo -e "${YELLOW}📋 Service logs:${NC}"
    journalctl -u ${SERVICE_NAME} --no-pager -n 20
    exit 1
fi

# Health check
echo -e "${YELLOW}🏥 Performing health check...${NC}"
sleep 2
if curl -f http://localhost:8080/api/health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Health check passed!${NC}"
else
    echo -e "${YELLOW}⚠️ Health check failed, but service is running${NC}"
fi

echo ""
echo -e "${GREEN}🎉 Deployment completed successfully!${NC}"
echo ""
echo -e "${BLUE}📋 Deployment Summary:${NC}"
echo -e "  Service: ${SERVICE_NAME}"
echo -e "  Status: $(systemctl is-active ${SERVICE_NAME})"
echo -e "  Directory: ${DEPLOY_DIR}/current"
echo -e "  Logs: ${DEPLOY_DIR}/logs/"
echo ""
echo -e "${YELLOW}🔧 Management Commands:${NC}"
echo -e "  Start:   systemctl start ${SERVICE_NAME}"
echo -e "  Stop:    systemctl stop ${SERVICE_NAME}"
echo -e "  Restart: systemctl restart ${SERVICE_NAME}"
echo -e "  Status:  systemctl status ${SERVICE_NAME}"
echo -e "  Logs:    journalctl -u ${SERVICE_NAME} -f"