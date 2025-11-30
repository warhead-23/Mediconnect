# Shadani Clinic - Healthcare Management System

A comprehensive healthcare management system with real-time appointment booking, patient management, and modern web technologies.

## 🏥 Features

### For Patients
- **Easy Registration & Login** - Secure account creation and authentication
- **Real-time Appointment Booking** - Book appointments with available doctors
- **Appointment Management** - View, reschedule, or cancel appointments
- **Email Notifications** - Confirmation and reminder emails
- **Medical History** - Access to your medical records and prescriptions
- **Real-time Updates** - Live notifications for appointment status changes

### For Doctors  
- **Schedule Management** - Create and manage appointment availability
- **Patient Management** - Review patient information and history
- **Appointment Confirmation** - Approve or decline appointment requests
- **Medical Records** - Add diagnoses, treatments, and prescriptions
- **Real-time Dashboard** - Live updates for new appointments and notifications

### For Administrators
- **User Management** - Manage doctors and patients
- **System Analytics** - View appointment statistics and usage metrics
- **Content Management** - Update clinic information and settings

## 🚀 Technology Stack

### Backend
- **Node.js** with Express.js framework
- **PostgreSQL** for robust data management
- **Socket.io** for real-time communication
- **JWT** for secure authentication
- **Bcrypt** for password hashing
- **Nodemailer** for email notifications
- **Node-cron** for scheduled tasks

### Frontend
- **Vanilla JavaScript** (ES6+) with modern async/await
- **CSS3** with CSS Grid and Flexbox
- **Font Awesome** for icons
- **Google Fonts** for typography
- **Socket.io Client** for real-time updates

### Security Features
- **Helmet.js** for security headers
- **Rate limiting** to prevent abuse
- **Input validation** with express-validator
- **CORS** configuration
- **Environment variables** for sensitive data

## 📦 Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- Git

### 1. Clone the Repository
```bash
git clone <repository-url>
cd shadani-clinic
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory:
```env
# Environment
NODE_ENV=development

# Server
PORT=5000
FRONTEND_URL=http://localhost:3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=shadani_clinic
DB_USER=postgres
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRE=7d

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Admin
ADMIN_EMAIL=admin@shadaniclinic.com
DOCTOR_PASSKEY=ShadaniDoctor2024!
```

### 4. Database Setup
```bash
# Create database
create database shadani_clinic;

# Run migrations
npm run migrate

# Seed with sample data (optional)
npm run seed
```

### 5. Start the Application
```bash
# Development mode with auto-restart
npm run dev

# Production mode
npm start
```

## 🗄️ Database Schema

### Users Table
- User authentication and profile information
- Roles: patient, doctor, admin
- Medical specialties for doctors

### Appointments Table
- Appointment booking and management
- Status tracking (pending, confirmed, completed, cancelled)
- Notes and prescriptions

### Doctor Slots Table
- Doctor availability management
- Time slot creation and booking status

### Notifications Table
- Real-time in-app notifications
- Email notification history

### Medical History Table
- Patient medical records
- Diagnoses, treatments, medications

### Audit Logs Table
- System activity tracking
- Security and compliance logging

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/change-password` - Change password

### Users
- `GET /api/users` - Get all users (admin)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user profile
- `DELETE /api/users/:id` - Delete user (admin)

### Appointments
- `GET /api/appointments` - Get appointments (filtered by role)
- `POST /api/appointments` - Book appointment
- `PATCH /api/appointments/:id/status` - Update appointment status
- `DELETE /api/appointments/:id` - Cancel appointment

### Slots
- `GET /api/slots/available` - Get available slots
- `GET /api/slots/my-slots` - Get doctor's slots
- `POST /api/slots` - Create slot (doctors)
- `PUT /api/slots/:id` - Update slot
- `DELETE /api/slots/:id` - Delete slot

## 🔄 Real-time Features

### Socket.io Events
- `appointment:new` - New appointment requests
- `appointment:status_changed` - Status updates
- `slot:new` - New availability
- `notification:new` - In-app notifications
- `user:connected` - User online status

## 📧 Email Notifications

### Automated Emails
- **Welcome Email** - New user registration
- **Appointment Confirmation** - When doctor confirms appointment
- **Appointment Reminder** - 24 hours before appointment
- **Appointment Cancellation** - When appointment is cancelled

### Scheduled Tasks
- Daily appointment reminders at 9 AM
- Hourly checks for upcoming appointments
- Weekly cleanup of old notifications

## 🔒 Security Features

### Authentication & Authorization
- JWT tokens with expiration
- Role-based access control
- Password hashing with bcrypt
- Doctor verification with passkey

### Security Headers
- Helmet.js for various security headers
- CORS configuration
- Content Security Policy

### Rate Limiting
- General API rate limiting (100 req/15min)
- Auth endpoint limiting (5 req/15min)
- IP-based protection

## 📱 Progressive Web App (PWA)

### Features
- Service Worker for offline functionality
- App manifest for mobile installation
- Responsive design for all devices
- Touch-friendly interface

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Environment Variables for Production
```env
NODE_ENV=production
PORT=80
DB_HOST=your-production-db-host
DB_PASSWORD=your-secure-password
JWT_SECRET=your-super-secure-jwt-secret
EMAIL_USER=your-production-email
EMAIL_PASS=your-production-email-password
```

### Docker Deployment (Optional)
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📊 Default Credentials

### Admin Account
- **Email:** admin@shadaniclinic.com
- **Password:** admin123

### Sample Doctor
- **Email:** sarah.smith@shadaniclinic.com
- **Password:** password123

### Sample Patient
- **Email:** john.doe@email.com
- **Password:** password123

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support and questions:
- **Email:** support@shadaniclinic.com
- **Phone:** +1 (555) 123-4567
- **Website:** https://shadaniclinic.com

## 🙏 Acknowledgments

- Font Awesome for icons
- Google Fonts for typography
- Unsplash for stock images
- Socket.io for real-time communication
- PostgreSQL for reliable data storage