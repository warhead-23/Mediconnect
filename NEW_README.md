# 🏥 Shadani Clinic - Advanced Healthcare Management System

[![Node.js](https://img.shields.io/badge/Node.js-16+-green.svg)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13+-blue.svg)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Status](https://img.shields.io/badge/Status-Production%20Ready-brightgreen.svg)]()

A comprehensive, modern web application for healthcare appointment management featuring real-time communication, intelligent medical chatbot, and enterprise-grade security.

## 🚀 Key Features

### Core Functionality
- **🔐 Multi-Role Authentication** - Patient, Doctor, and Admin access levels
- **📅 Smart Appointment Booking** - Real-time slot management and booking
- **🤖 Intelligent Medical Chatbot** - AI-powered health guidance with 15-message memory
- **📧 Professional Email System** - Automated notifications with hospital branding
- **💬 Real-Time Communication** - Socket.io powered live updates
- **🛡️ Advanced Security** - Progressive rate limiting and account protection

### Advanced Features
- **📱 Responsive Design** - Mobile-first approach with Bootstrap 5
- **🎯 Role-Based Access Control** - Granular permissions system
- **📊 Comprehensive Dashboard** - Role-specific interfaces
- **🔄 Real-Time Notifications** - Instant updates across all users
- **📈 Audit Logging** - Complete activity tracking
- **🏥 Medical History Management** - Patient record management

## 🛠️ Technology Stack

### Backend
- **Node.js** v16+ - Server runtime
- **Express.js** - Web framework
- **PostgreSQL** - Primary database
- **Socket.io** - Real-time communication
- **JWT** - Authentication system
- **Nodemailer** - Email service
- **bcryptjs** - Password security

### Frontend
- **Vanilla JavaScript ES6+** - Modern client-side development
- **Bootstrap 5** - Responsive UI framework
- **Socket.io Client** - Real-time frontend updates
- **Progressive Web App** capabilities

### Security & Middleware
- **Helmet.js** - HTTP security headers
- **Express Rate Limiter** - DoS protection
- **Custom Auth Limiter** - Account-based protection
- **CORS** - Cross-origin configuration
- **Express Validator** - Input validation

## 📊 System Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend API    │    │   Database      │
│                 │    │                  │    │                 │
│ • Bootstrap UI  │◄──►│ • Express.js     │◄──►│ • PostgreSQL    │
│ • Socket.io     │    │ • JWT Auth       │    │ • 6 Core Tables │
│ • PWA Features  │    │ • Rate Limiting  │    │ • Indexes       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌──────────────────┐
                    │   External APIs  │
                    │                  │
                    │ • Email Service  │
                    │ • Notifications  │
                    │ • File Storage   │
                    └──────────────────┘
```

## 🗃️ Database Schema

### Core Tables
- **users** - Patient, Doctor, Admin profiles
- **doctor_slots** - Doctor availability management
- **appointments** - Booking and scheduling data
- **notifications** - In-app notification system
- **medical_history** - Patient medical records
- **audit_logs** - System activity tracking

### Key Relationships
```sql
users (1:many) ──► doctor_slots
users (1:many) ──► appointments  
users (1:many) ──► medical_history
appointments (many:1) ──► doctor_slots
```

## 🚀 Quick Start

### Prerequisites
- **Node.js** v16 or higher
- **PostgreSQL** v13 or higher
- **npm** v8 or higher
- **Gmail Account** (for email notifications)

### 1. Clone Repository
```bash
git clone https://github.com/your-username/shadani-clinic.git
cd shadani-clinic
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Setup
Create a `.env` file with the following configuration:

```env
# Server Configuration
NODE_ENV=development
PORT=3000
FRONTEND_URL=http://localhost:3000

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=shadani_clinic
DB_USER=postgres
DB_PASSWORD=your_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRE=7d

# Email Configuration (Gmail SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
HOSPITAL_NAME=Shadani Clinic

# Security Configuration
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
MAX_FILE_SIZE=10485760

# Admin Configuration
ADMIN_EMAIL=admin@shadaniclinic.com
DOCTOR_PASSKEY=doctor
GROQ_API_KEY=your_groq_api_key_here
```

### 4. Database Setup
```bash
# Run database migrations
npm run migrate

# Seed with sample data
npm run seed
```

### 5. Start Application
```bash
# Development mode
npm run dev

# Production mode
npm start
```

### 6. Access Application
- **Frontend:** http://localhost:3000
- **API Health:** http://localhost:3000/api/health
- **API Documentation:** See below for endpoints

## 👥 Default Accounts

After running the seed command, you can log in with these accounts:

### Admin Account
- **Email:** admin@shadaniclinic.com
- **Password:** admin123

### Doctor Accounts
- **Email:** sarah.smith@shadaniclinic.com
- **Password:** password123
- **Specialty:** Cardiology

### Patient Accounts
- **Email:** john.doe@email.com
- **Password:** password123

## 📡 API Documentation

### Authentication Endpoints

#### Register New User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword",
  "role": "patient",
  "phone": "+1-555-0123"
}
```

#### User Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securepassword"
}
```

### Appointment Management

#### Get User Appointments
```http
GET /api/appointments
Authorization: Bearer {jwt_token}
```

#### Book New Appointment
```http
POST /api/appointments
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "doctor_id": 2,
  "slot_id": 15,
  "appointment_time": "2024-03-15T10:00:00Z",
  "notes": "Follow-up consultation"
}
```

#### Confirm Appointment (Doctor)
```http
PUT /api/appointments/{id}/confirm
Authorization: Bearer {jwt_token}
```

### Medical Chatbot

#### Send Message to Chatbot
```http
POST /api/chat/message
Content-Type: application/json

{
  "message": "I have been experiencing headaches",
  "session_id": "session-123"
}
```

#### Get Chat History
```http
GET /api/chat/history/{session_id}
Authorization: Bearer {jwt_token}
```

### Doctor Slot Management

#### Get Available Slots
```http
GET /api/slots/available?doctor_id=1&date=2024-03-15
```

#### Create Doctor Slots
```http
POST /api/slots
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "slot_time": "2024-03-15T10:00:00Z",
  "duration_minutes": 30
}
```

## 🛡️ Security Features

### Advanced Rate Limiting

The system implements a sophisticated two-layer rate limiting approach:

#### Layer 1: IP-Based Protection
- **50 requests per 10 minutes** per IP address
- Protects against distributed attacks
- Configurable through environment variables

#### Layer 2: Account-Based Protection
```javascript
// Progressive delay system for failed login attempts
Attempts 1-3:   No delay (instant response)
Attempts 4-5:   1 second delay
Attempts 6-7:   3 second delay  
Attempts 8-10:  5 second delay
Attempts 11+:   10 second delay
After 15 failed: 30-minute account lockout
```

### Authentication Security
- **JWT Tokens** with configurable expiration
- **bcryptjs Password Hashing** with salt rounds
- **Role-Based Access Control** (RBAC)
- **Secure HTTP Headers** via Helmet.js

### Data Protection
- **SQL Injection Prevention** via parameterized queries
- **XSS Protection** through input sanitization
- **CORS Configuration** for cross-origin security
- **Input Validation** with Express Validator

## 🔧 Advanced Configuration

### Email Service Setup (Gmail)

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Generate App Password:**
   - Go to Google Account Settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"
3. **Update .env file:**
   ```env
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-16-digit-app-password
   ```

### Database Optimization

#### Performance Indexes
```sql
-- Critical indexes for query performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_doctor_slots_doctor_time ON doctor_slots(doctor_id, slot_time);
CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor ON appointments(doctor_id);
```

#### Automatic Triggers
```sql
-- Auto-update timestamps
CREATE TRIGGER update_users_updated_at 
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### Socket.io Configuration

#### Real-Time Events
- **appointment_confirmed** - Doctor confirms patient appointment
- **appointment_cancelled** - Appointment cancellation notifications
- **new_message** - Chat message delivery
- **system_notification** - Important system announcements

#### Connection Management
```javascript
// Auto-reconnection with exponential backoff
io.on('disconnect', () => {
  console.log('Disconnected from server');
  // Auto-reconnect logic implemented
});
```

## 🤖 Medical Chatbot Features

### Conversation Management
- **15-Message Memory** - Maintains conversation context
- **Auto-Memory Cleanup** - Prevents memory overflow
- **Session Tracking** - Individual user conversations

### Knowledge Base
```javascript
// Medical domains covered
const knowledgeDomains = {
  symptoms: ['fever', 'headache', 'chest pain', 'stomach pain'],
  wellness: ['nutrition', 'exercise', 'sleep hygiene'],
  services: ['appointment booking', 'emergency protocols']
};
```

### Safety Features
- **Medical Disclaimers** - Clear guidance limitations
- **Emergency Detection** - Urgent symptom recognition
- **Professional Referrals** - Appropriate medical direction

## 📧 Email Notification System

### Professional Templates

#### Appointment Confirmation
```html
<!DOCTYPE html>
<html>
  <head>
    <style>/* Professional clinic styling */</style>
  </head>
  <body>
    <div class="container">
      <div class="header">🏥 Shadani Clinic</div>
      <div class="content">
        <h2>Appointment Confirmed</h2>
        <div class="appointment-card">
          <p><strong>Doctor:</strong> Dr. Sarah Smith</p>
          <p><strong>Specialty:</strong> Cardiology</p>
          <p><strong>Date & Time:</strong> March 15, 2024 at 10:00 AM</p>
        </div>
      </div>
    </div>
  </body>
</html>
```

#### Template Features
- **Responsive Design** - Mobile-optimized emails
- **Hospital Branding** - Consistent visual identity
- **Doctor Information** - Specialty and contact details
- **Action Buttons** - Reschedule and cancel options

## 📱 Progressive Web App (PWA)

### PWA Features
- **Offline Capability** - Essential functions work offline
- **Push Notifications** - Appointment reminders
- **App-Like Experience** - Native mobile app feel
- **Fast Loading** - Optimized performance

### Installation
Users can install the web app directly to their device:
1. Visit the website on mobile browser
2. Tap "Add to Home Screen"
3. Access like a native app

## 🧪 Testing

### Running Tests
```bash
# Run all tests
npm test

# Run specific test suites
npm test -- --grep "Authentication"
npm test -- --grep "Appointments"
npm test -- --grep "Rate Limiting"
```

### Test Coverage
- **Unit Tests** - Individual function testing
- **Integration Tests** - API endpoint testing
- **Security Tests** - Authentication and authorization
- **Performance Tests** - Rate limiting and database queries

## 🚀 Production Deployment

### Docker Deployment
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

### PM2 Process Management
```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start ecosystem.config.js

# Monitor processes
pm2 monitor
```

### Environment Setup
```bash
# Production environment variables
export NODE_ENV=production
export PORT=3000
export DB_HOST=your-production-db-host
export JWT_SECRET=your-secure-production-secret
```

## 📊 Monitoring & Analytics

### Health Monitoring
- **Health Check Endpoint:** `/api/health`
- **Uptime Tracking** - System availability
- **Performance Metrics** - Response times
- **Error Rate Analysis** - System reliability

### Logging
- **Morgan HTTP Logging** - Request/response logging
- **Error Tracking** - Comprehensive error monitoring
- **Audit Trail** - All user actions logged
- **Performance Profiling** - Database query analysis

## 🔮 Future Roadmap

### Short Term (3-6 months)
- [ ] **Mobile App** - React Native cross-platform
- [ ] **Advanced Analytics** - Comprehensive dashboard
- [ ] **Payment Integration** - Stripe/PayPal support
- [ ] **Telemedicine** - Video consultation
- [ ] **Multi-Language** - Internationalization

### Medium Term (6-12 months)
- [ ] **AI Diagnosis** - Machine learning integration
- [ ] **Prescription System** - Digital prescriptions
- [ ] **Insurance Integration** - Claims automation
- [ ] **Advanced Scheduling** - AI-powered optimization
- [ ] **Patient Portal** - Self-service capabilities

### Long Term (12+ months)
- [ ] **IoT Integration** - Wearable device data
- [ ] **Blockchain Records** - Secure medical blockchain
- [ ] **Predictive Analytics** - Health trend analysis
- [ ] **Multi-Clinic Network** - Enterprise scaling
- [ ] **API Marketplace** - Third-party integrations

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Standards
- **ESLint** - Code quality enforcement
- **Prettier** - Consistent formatting
- **JSDoc** - Comprehensive documentation
- **Testing** - Unit and integration tests required

### Pull Request Guidelines
- Clear description of changes
- Tests for new functionality
- Documentation updates
- Security consideration review

## 🐛 Troubleshooting

### Common Issues

#### Database Connection Errors
```bash
# Check PostgreSQL service
sudo systemctl status postgresql

# Test connection
psql -h localhost -U postgres -d shadani_clinic
```

#### Email Service Issues
```bash
# Test Gmail SMTP connection
node -e "require('./services/emailService').testConnection()"
```

#### Rate Limiting Problems
```bash
# Check rate limiting logs
grep "rate limit" logs/application.log

# Reset rate limiting (development only)
npm run reset-limits
```

#### Socket.io Connection Issues
```bash
# Check WebSocket support
curl -i -N -H "Connection: Upgrade" \
     -H "Upgrade: websocket" \
     -H "Host: localhost:3000" \
     http://localhost:3000/socket.io/
```

### Performance Optimization

#### Database Optimization
```sql
-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM appointments 
WHERE patient_id = 1 AND status = 'confirmed';

-- Update table statistics
ANALYZE users, appointments, doctor_slots;
```

#### Memory Management
```bash
# Monitor Node.js memory usage
node --inspect server.js

# Check for memory leaks
npm install -g clinic
clinic doctor -- node server.js
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

### Documentation
- **Full Documentation:** [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md)
- **Rate Limiting Guide:** [RATE_LIMITING_SOLUTION.md](RATE_LIMITING_SOLUTION.md)
- **Deployment Guide:** [DEPLOYMENT.md](DEPLOYMENT.md)

### Contact
- **Email:** support@shadaniclinic.com
- **Phone:** +1 (555) 123-4567
- **Website:** https://shadaniclinic.com

### Community
- **GitHub Issues:** [Report bugs and request features](../../issues)
- **Discussions:** [Join the community discussion](../../discussions)
- **Wiki:** [Additional documentation and guides](../../wiki)

---

**Built with ❤️ by the Shadani Clinic Development Team**

*Making healthcare accessible and efficient through modern technology.*