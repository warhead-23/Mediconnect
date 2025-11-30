# Production Deployment Guide for Shadani Clinic

This guide covers deploying the Shadani Clinic application to production environments.

## 🚀 Deployment Options

### 1. VPS/Cloud Server Deployment (Recommended)

#### Prerequisites
- Ubuntu/Debian server with SSH access
- Domain name pointed to your server
- SSL certificate (Let's Encrypt recommended)

#### Step 1: Server Setup
```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Node.js (NodeSource repository)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y

# Install Nginx (reverse proxy)
sudo apt install nginx -y

# Install PM2 (process manager)
sudo npm install -g pm2

# Install Certbot for SSL
sudo apt install certbot python3-certbot-nginx -y
```

#### Step 2: Database Setup
```bash
# Switch to postgres user
sudo su - postgres

# Create database and user
psql
CREATE DATABASE shadani_clinic;
CREATE USER clinic_user WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE shadani_clinic TO clinic_user;
\q
exit
```

#### Step 3: Application Deployment
```bash
# Create application directory
sudo mkdir -p /var/www/shadani-clinic
sudo chown $USER:$USER /var/www/shadani-clinic

# Clone repository
cd /var/www/shadani-clinic
git clone <your-repository> .

# Install dependencies
npm ci --only=production

# Create production environment file
cp .env.example .env
nano .env
```

#### Step 4: Environment Configuration
```env
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://yourdomain.com

DB_HOST=localhost
DB_PORT=5432
DB_NAME=shadani_clinic
DB_USER=clinic_user
DB_PASSWORD=your_secure_password

JWT_SECRET=your_super_secure_jwt_secret_here
JWT_EXPIRE=7d

EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=noreply@yourdomain.com
EMAIL_PASS=your_app_password

ADMIN_EMAIL=admin@yourdomain.com
DOCTOR_PASSKEY=YourSecureDocPasskey2024!
```

#### Step 5: Database Migration
```bash
# Run migrations
npm run migrate

# Optionally seed with initial data
npm run seed
```

#### Step 6: PM2 Configuration
```bash
# Create PM2 ecosystem file
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'shadani-clinic',
    script: './server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: '/var/log/pm2/shadani-clinic-error.log',
    out_file: '/var/log/pm2/shadani-clinic-out.log',
    log_file: '/var/log/pm2/shadani-clinic.log',
    time: true
  }]
};
EOF

# Create log directory
sudo mkdir -p /var/log/pm2
sudo chown $USER:$USER /var/log/pm2

# Start application with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### Step 7: Nginx Configuration
```bash
# Create Nginx configuration
sudo tee /etc/nginx/sites-available/shadani-clinic << 'EOF'
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # Redirect all HTTP traffic to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Configuration (will be updated by Certbot)
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=auth:10m rate=1r/s;

    # Static files
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri @proxy;
    }

    # API routes with rate limiting
    location /api/auth {
        limit_req zone=auth burst=5 nodelay;
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location /api {
        limit_req zone=api burst=20 nodelay;
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Socket.io
    location /socket.io/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # All other routes
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location @proxy {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
EOF

# Enable the site
sudo ln -s /etc/nginx/sites-available/shadani-clinic /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Test Nginx configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

#### Step 8: SSL Certificate
```bash
# Get SSL certificate with Certbot
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Set up automatic renewal
sudo crontab -e
# Add this line:
0 12 * * * /usr/bin/certbot renew --quiet
```

#### Step 9: Firewall Configuration
```bash
# Configure UFW firewall
sudo ufw allow 22  # SSH
sudo ufw allow 80  # HTTP
sudo ufw allow 443 # HTTPS
sudo ufw enable
```

### 2. Docker Deployment

#### Create Dockerfile
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# Change ownership
RUN chown -R nextjs:nodejs /app
USER nextjs

EXPOSE 5000

CMD ["npm", "start"]
```

#### Create docker-compose.yml
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - PORT=5000
      - DB_HOST=db
      - DB_NAME=shadani_clinic
      - DB_USER=postgres
      - DB_PASSWORD=your_secure_password
    depends_on:
      - db
      - redis
    restart: unless-stopped

  db:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=shadani_clinic
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=your_secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - /etc/letsencrypt:/etc/letsencrypt:ro
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
```

### 3. Heroku Deployment

#### Step 1: Prepare for Heroku
```bash
# Install Heroku CLI
npm install -g heroku

# Login to Heroku
heroku login

# Create Heroku app
heroku create your-app-name

# Add PostgreSQL addon
heroku addons:create heroku-postgresql:hobby-dev

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-jwt-secret
heroku config:set EMAIL_USER=your-email
heroku config:set EMAIL_PASS=your-password
heroku config:set DOCTOR_PASSKEY=your-passkey
```

#### Step 2: Create Procfile
```
web: npm start
release: npm run migrate
```

#### Step 3: Deploy
```bash
# Add and commit changes
git add .
git commit -m "Prepare for production deployment"

# Deploy to Heroku
git push heroku main

# Run database seeding (optional)
heroku run npm run seed
```

## 🔧 Production Optimization

### Performance
- Enable Nginx gzip compression
- Set up proper caching headers
- Use PM2 cluster mode for load balancing
- Optimize database queries with indexes

### Security
- Keep all packages updated
- Use strong passwords and secrets
- Enable rate limiting
- Set up monitoring and alerts
- Regular security audits

### Monitoring
```bash
# Install monitoring tools
npm install -g pm2-logrotate

# Set up log rotation
pm2 install pm2-logrotate

# Monitor application
pm2 monit

# View logs
pm2 logs shadani-clinic
```

### Backup Strategy
```bash
# Daily database backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/var/backups/shadani-clinic"
mkdir -p $BACKUP_DIR

pg_dump -U clinic_user -h localhost shadani_clinic | gzip > $BACKUP_DIR/backup_$DATE.sql.gz

# Keep only last 7 days
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +7 -delete
```

### Health Checks
```bash
# Create health check script
cat > healthcheck.js << 'EOF'
const http = require('http');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/health',
  timeout: 2000,
};

const req = http.request(options, (res) => {
  if (res.statusCode === 200) {
    process.exit(0);
  } else {
    process.exit(1);
  }
});

req.on('error', () => {
  process.exit(1);
});

req.on('timeout', () => {
  req.destroy();
  process.exit(1);
});

req.end();
EOF

# Add to crontab for monitoring
*/5 * * * * /usr/bin/node /var/www/shadani-clinic/healthcheck.js || /usr/bin/pm2 restart shadani-clinic
```

## 📊 Monitoring & Maintenance

### Application Monitoring
- Set up PM2 monitoring
- Configure log rotation
- Monitor database performance
- Set up uptime monitoring

### Maintenance Tasks
- Regular database backups
- Security updates
- Performance optimization
- Log cleanup

## 🆘 Troubleshooting

### Common Issues
1. **Port conflicts** - Ensure port 5000 is available
2. **Database connection** - Check PostgreSQL service status
3. **SSL certificate** - Verify domain DNS settings
4. **Email delivery** - Check SMTP credentials
5. **Memory issues** - Monitor PM2 processes

### Useful Commands
```bash
# Check application status
pm2 status

# View logs
pm2 logs

# Restart application
pm2 restart shadani-clinic

# Check database connection
psql -U clinic_user -h localhost -d shadani_clinic

# Check Nginx status
sudo systemctl status nginx

# Test SSL certificate
curl -I https://yourdomain.com
```