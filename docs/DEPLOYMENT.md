# VHDL AI IDE Deployment Guide

This guide covers various deployment options for the VHDL AI IDE application.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Environment Configuration](#environment-configuration)
- [Deployment Options](#deployment-options)
  - [Docker Deployment](#docker-deployment)
  - [Traditional Server Deployment](#traditional-server-deployment)
  - [Cloud Deployment](#cloud-deployment)
- [Production Considerations](#production-considerations)
- [Monitoring and Maintenance](#monitoring-and-maintenance)
- [Troubleshooting](#troubleshooting)

## Prerequisites

### System Requirements

- **CPU**: 2+ cores recommended
- **RAM**: 4GB minimum, 8GB recommended
- **Storage**: 10GB minimum for application and logs
- **Network**: Internet access for AI provider APIs

### Software Requirements

- **Docker**: 20.10+ (for containerized deployment)
- **Docker Compose**: 2.0+ (for multi-container setup)
- **Go**: 1.21+ (for building from source)
- **Node.js**: 18+ (for building frontend)
- **Nginx**: 1.20+ (optional, for reverse proxy)

## Environment Configuration

### AI Provider API Keys

Before deployment, you need to obtain API keys from at least one AI provider:

1. **Groq**: Visit [console.groq.com](https://console.groq.com)
2. **Claude (Anthropic)**: Visit [console.anthropic.com](https://console.anthropic.com)
3. **OpenAI**: Visit [platform.openai.com](https://platform.openai.com)
4. **Grok (X.AI)**: Visit [x.ai](https://x.ai)

### Environment Variables

Create a `.env` file with your configuration:

```bash
# AI Provider API Keys
GROQ_API_KEY=your_grok_api_key_here
CLAUDE_API_KEY=your_claude_api_key_here
OPENAI_API_KEY=your_openai_api_key_here
GROK_API_KEY=your_grok_api_key_here

# Server Configuration
SERVER_PORT=8081
SERVER_HOST=0.0.0.0
GIN_MODE=release

# Optional: Database configuration
DATABASE_DRIVER=sqlite
DATABASE_DATABASE=vhdl_ai_ide.db
```

## Deployment Options

### Docker Deployment (Recommended)

Docker deployment is the easiest and most reliable method.

#### Quick Start

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd vhdl-ai-ide
   ```

2. **Create environment file**:
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

3. **Build and run**:
   ```bash
   docker-compose up -d
   ```

4. **Access the application**:
   - Application: http://localhost:8081
   - With Nginx proxy: http://localhost

#### Production Docker Setup

For production with Nginx reverse proxy:

```bash
# Start with production profile
docker-compose --profile production up -d

# Or build and deploy
./scripts/build.sh
docker build -t vhdl-ai-ide .
docker run -d \
  --name vhdl-ai-ide \
  -p 8081:8081 \
  --env-file .env \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/logs:/app/logs \
  vhdl-ai-ide
```

### Traditional Server Deployment

For deployment on a traditional Linux server:

#### Using Build Script

1. **Build the application**:
   ```bash
   ./scripts/build.sh
   ```

2. **Deploy using deployment script**:
   ```bash
   sudo ./scripts/deploy.sh vhdl-ai-ide-*.tar.gz
   ```

#### Manual Deployment

1. **Build frontend**:
   ```bash
   cd frontend
   npm install
   npm run build
   cd ..
   ```

2. **Build backend**:
   ```bash
   cd backend
   go build -o vhdl-ai-ide-server cmd/server/main.go
   cd ..
   ```

3. **Create deployment directory**:
   ```bash
   sudo mkdir -p /opt/vhdl-ai-ide
   sudo cp backend/vhdl-ai-ide-server /opt/vhdl-ai-ide/
   sudo cp -r frontend/dist /opt/vhdl-ai-ide/frontend
   sudo cp backend/.env.production /opt/vhdl-ai-ide/.env
   ```

4. **Create systemd service**:
   ```bash
   sudo tee /etc/systemd/system/vhdl-ai-ide.service > /dev/null <<EOF
   [Unit]
   Description=VHDL AI IDE Server
   After=network.target

   [Service]
   Type=simple
   User=vhdl-ai-ide
   WorkingDirectory=/opt/vhdl-ai-ide
   ExecStart=/opt/vhdl-ai-ide/vhdl-ai-ide-server
   Restart=always
   RestartSec=5
   EnvironmentFile=/opt/vhdl-ai-ide/.env

   [Install]
   WantedBy=multi-user.target
   EOF
   ```

5. **Start the service**:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable vhdl-ai-ide
   sudo systemctl start vhdl-ai-ide
   ```

### Cloud Deployment

#### AWS EC2

1. **Launch EC2 instance** (t3.medium or larger recommended)
2. **Install Docker**:
   ```bash
   sudo yum update -y
   sudo yum install -y docker
   sudo systemctl start docker
   sudo systemctl enable docker
   sudo usermod -a -G docker ec2-user
   ```

3. **Deploy application**:
   ```bash
   git clone <repository-url>
   cd vhdl-ai-ide
   # Configure .env file
   docker-compose up -d
   ```

4. **Configure security group** to allow HTTP (80) and HTTPS (443) traffic

#### Google Cloud Platform

1. **Create Compute Engine instance**
2. **Install Docker and Docker Compose**
3. **Deploy using Docker Compose**
4. **Configure firewall rules**

#### Azure Container Instances

1. **Create resource group**
2. **Deploy using Azure Container Instances**
3. **Configure networking and DNS**

## Production Considerations

### Security

1. **HTTPS Configuration**:
   ```nginx
   server {
       listen 443 ssl http2;
       ssl_certificate /path/to/cert.pem;
       ssl_certificate_key /path/to/key.pem;
       # ... rest of configuration
   }
   ```

2. **Firewall Configuration**:
   ```bash
   # Allow only necessary ports
   sudo ufw allow 22    # SSH
   sudo ufw allow 80    # HTTP
   sudo ufw allow 443   # HTTPS
   sudo ufw enable
   ```

3. **API Key Security**:
   - Use environment variables for API keys
   - Rotate API keys regularly
   - Monitor API usage

### Performance Optimization

1. **Resource Allocation**:
   - Minimum 4GB RAM for production
   - SSD storage recommended
   - Multiple CPU cores for concurrent requests

2. **Caching**:
   - Enable Nginx caching for static assets
   - Configure browser caching headers
   - Consider Redis for session storage

3. **Load Balancing**:
   ```nginx
   upstream vhdl_ai_ide {
       server app1:8081;
       server app2:8081;
   }
   ```

### Backup and Recovery

1. **Database Backup**:
   ```bash
   # Backup SQLite database
   cp /opt/vhdl-ai-ide/data/vhdl_ai_ide.db /backup/
   ```

2. **Configuration Backup**:
   ```bash
   # Backup configuration
   tar -czf config-backup.tar.gz /opt/vhdl-ai-ide/.env
   ```

3. **Automated Backups**:
   ```bash
   # Add to crontab
   0 2 * * * /opt/vhdl-ai-ide/scripts/backup.sh
   ```

## Monitoring and Maintenance

### Health Monitoring

1. **Health Check Endpoint**:
   ```bash
   curl http://localhost:8081/api/health
   ```

2. **Service Status**:
   ```bash
   systemctl status vhdl-ai-ide
   ```

3. **Log Monitoring**:
   ```bash
   journalctl -u vhdl-ai-ide -f
   ```

### Log Management

1. **Log Rotation**:
   ```bash
   # Configured automatically by deployment script
   cat /etc/logrotate.d/vhdl-ai-ide
   ```

2. **Log Analysis**:
   ```bash
   # View error logs
   grep ERROR /opt/vhdl-ai-ide/logs/app.log
   
   # Monitor API usage
   grep "POST /api" /opt/vhdl-ai-ide/logs/app.log
   ```

### Updates and Maintenance

1. **Application Updates**:
   ```bash
   # Build new version
   ./scripts/build.sh
   
   # Deploy update
   sudo ./scripts/deploy.sh vhdl-ai-ide-*.tar.gz
   ```

2. **System Updates**:
   ```bash
   # Update system packages
   sudo apt update && sudo apt upgrade -y
   
   # Restart services if needed
   sudo systemctl restart vhdl-ai-ide
   ```

## Troubleshooting

### Common Issues

1. **Service Won't Start**:
   ```bash
   # Check logs
   journalctl -u vhdl-ai-ide --no-pager -n 50
   
   # Check configuration
   sudo -u vhdl-ai-ide /opt/vhdl-ai-ide/vhdl-ai-ide-server --check-config
   ```

2. **API Errors**:
   ```bash
   # Test API endpoints
   curl -X GET http://localhost:8081/api/health
   curl -X GET http://localhost:8081/api/v1/models
   ```

3. **High Memory Usage**:
   ```bash
   # Monitor memory usage
   htop
   
   # Check for memory leaks
   ps aux | grep vhdl-ai-ide
   ```

4. **AI Provider Issues**:
   ```bash
   # Test API keys
   curl -H "Authorization: Bearer $GROQ_API_KEY" \
        https://api.groq.com/openai/v1/models
   ```

### Performance Issues

1. **Slow Response Times**:
   - Check AI provider API latency
   - Monitor server resources
   - Review database queries

2. **High CPU Usage**:
   - Check concurrent request handling
   - Monitor AI processing tasks
   - Consider scaling horizontally

### Recovery Procedures

1. **Service Recovery**:
   ```bash
   # Restart service
   sudo systemctl restart vhdl-ai-ide
   
   # If that fails, restore from backup
   sudo systemctl stop vhdl-ai-ide
   # Restore backup
   sudo systemctl start vhdl-ai-ide
   ```

2. **Database Recovery**:
   ```bash
   # Restore database from backup
   sudo systemctl stop vhdl-ai-ide
   cp /backup/vhdl_ai_ide.db /opt/vhdl-ai-ide/data/
   sudo systemctl start vhdl-ai-ide
   ```

## Support

For additional support:

1. Check the application logs
2. Review the troubleshooting section
3. Consult the API documentation
4. Contact the development team

---

**Note**: Always test deployments in a staging environment before deploying to production.