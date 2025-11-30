#!/bin/bash

# Shadani Clinic Production Setup Script
# This script sets up the production environment for the Shadani Clinic application

set -e

echo "🏥 Shadani Clinic - Production Setup"
echo "===================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [ "$EUID" -eq 0 ]; then
    print_error "Please do not run this script as root"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

# Check if PostgreSQL is installed
if ! command -v psql &> /dev/null; then
    print_error "PostgreSQL is not installed. Please install PostgreSQL first."
    exit 1
fi

print_status "Starting production setup..."

# Install dependencies
print_status "Installing Node.js dependencies..."
npm ci --only=production

# Check if .env file exists
if [ ! -f .env ]; then
    print_warning ".env file not found. Creating from template..."
    cp .env.example .env
    print_warning "Please edit .env file with your production settings before continuing."
    exit 1
fi

# Source environment variables
set -a
source .env
set +a

print_status "Environment loaded"

# Check database connection
print_status "Checking database connection..."
if psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -c "SELECT 1;" > /dev/null 2>&1; then
    print_status "Database connection successful"
else
    print_error "Cannot connect to database. Please check your database settings."
    exit 1
fi

# Run database migrations
print_status "Running database migrations..."
npm run migrate

# Check if we should seed the database
read -p "Do you want to seed the database with sample data? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    print_status "Seeding database..."
    npm run seed
fi

# Install PM2 globally if not already installed
if ! command -v pm2 &> /dev/null; then
    print_status "Installing PM2 process manager..."
    sudo npm install -g pm2
fi

# Create log directory
sudo mkdir -p /var/log/pm2
sudo chown $USER:$USER /var/log/pm2

# Stop existing application if running
print_status "Stopping existing application..."
pm2 delete shadani-clinic 2>/dev/null || true

# Start application with PM2
print_status "Starting application with PM2..."
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Setup PM2 startup script
sudo env PATH=$PATH:/usr/bin pm2 startup -u $USER --hp /home/$USER

print_status "Application is now running!"
print_status "You can monitor it with: pm2 monit"
print_status "View logs with: pm2 logs shadani-clinic"

# Display application URL
echo
echo "🎉 Setup complete!"
echo "Application is running at: http://localhost:${PORT:-5000}"
echo
echo "Default admin credentials:"
echo "Email: ${ADMIN_EMAIL:-admin@shadaniclinic.com}"
echo "Password: admin123"
echo
echo "Remember to:"
echo "1. Set up Nginx reverse proxy"
echo "2. Configure SSL certificate"
echo "3. Set up firewall rules"
echo "4. Configure automated backups"
echo
print_warning "Please change default passwords before going live!"