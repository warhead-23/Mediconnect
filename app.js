// ===== MODERN CLINIC APP WITH API INTEGRATION =====
class ClinicApp {
  constructor() {
    // Configuration
    this.config = {
      API_BASE_URL: window.location.hostname === 'localhost' 
        ? 'http://localhost:3000/api' 
        : '/api',
      SOCKET_URL: window.location.hostname === 'localhost' 
        ? 'http://localhost:3000' 
        : window.location.origin,
      DOCTOR_PASSKEY: 'doctor'
    };

    // State management
    this.state = {
      user: null,
      token: localStorage.getItem('clinic_token'),
      isOnline: navigator.onLine,
      loading: false
    };

    // Chatbot state management
    this.chatState = {
      isOpen: false,
      messageCount: 0,
      lastActivity: null,
      conversationStarted: false,
      sessionId: this.generateSessionId()
    };

    // Socket connection
    this.socket = null;

    // DOM elements
    this.elements = {};

    // Session timeout handling
    this.sessionTimeout = null;
    this.SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

    // Initialize app
    this.init();
    
    // Start session monitoring
    this.startSessionMonitoring();
  }

  generateSessionId() {
    return Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  startSessionMonitoring() {
    // Clear existing timeout
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout);
    }

    // Only monitor if user is logged in
    if (this.state.user && this.state.token) {
      this.sessionTimeout = setTimeout(() => {
        this.handleSessionTimeout();
      }, this.SESSION_TIMEOUT);
    }
  }

  handleSessionTimeout() {
    this.showNotification('Your session has expired for security. Please log in again.', 'warning');
    this.clearAuth();
    this.renderInitialView();
  }

  resetSessionTimer() {
    if (this.state.user && this.state.token) {
      this.startSessionMonitoring();
    }
  }

  // ===== INITIALIZATION =====
  async init() {
    console.log('🏥 Initializing Shadani Clinic App');
    
    try {
      this.bindElements();
      this.bindEvents();
      this.setupNetworkListeners();
      
      // Check if user is logged in
      if (this.state.token) {
        await this.validateToken();
      }
      
      // Setup socket connection if authenticated
      if (this.state.user) {
        this.setupSocket();
      }
      
      this.renderInitialView();
      this.loadAvailableSlots();
      
      console.log('✅ Clinic App initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing app:', error);
      this.showNotification('Failed to initialize app', 'error');
    }
  }

  bindElements() {
    // Views
    this.elements.views = {
      landing: document.getElementById('landing-view'),
      auth: document.getElementById('auth-view'),
      dashboard: document.getElementById('dashboard-view')
    };

    // Navigation
    this.elements.navLoginBtn = document.getElementById('nav-login-btn');
    this.elements.logoutBtn = document.getElementById('logout-btn');
    this.elements.userGreeting = document.getElementById('user-greeting');

    // Auth modal
    this.elements.authModal = {
      modal: document.getElementById('auth-view'),
      closeBtn: document.getElementById('close-auth-modal'),
      loginContainer: document.getElementById('login-form-container'),
      registerContainer: document.getElementById('register-form-container'),
      loginForm: document.getElementById('login-form'),
      registerForm: document.getElementById('register-form'),
      showRegister: document.getElementById('show-register'),
      showLogin: document.getElementById('show-login'),
      registerRole: document.getElementById('register-role'),
      doctorPasskey: document.getElementById('doctor-passkey'),
      doctorPasskeyHint: document.getElementById('doctor-passkey-hint')
    };

    // Dashboard elements
    this.elements.dashboard = {
      patient: document.getElementById('patient-dashboard'),
      doctor: document.getElementById('doctor-dashboard'),
      patientAppointments: document.getElementById('patient-appointment-list'),
      patientBookingSlots: document.getElementById('patient-booking-slots'),
      doctorSlots: document.getElementById('doctor-slot-list'),
      doctorRequests: document.getElementById('doctor-appointment-requests'),
      slotForm: document.getElementById('slot-management-form')
    };

    // Public elements
    this.elements.publicSlots = document.getElementById('public-slots-list');
    this.elements.notification = document.getElementById('notification');
    
    // Chatbot elements
    this.elements.chatbot = {
      widget: document.getElementById('chatbot-widget'),
      toggle: document.getElementById('chatbot-toggle'),
      window: document.getElementById('chatbot-window'),
      close: document.getElementById('chatbot-close'),
      messages: document.getElementById('chatbot-messages'),
      input: document.getElementById('chatbot-input'),
      send: document.getElementById('chatbot-send')
    };
  }

  bindEvents() {
    // Navigation events
    this.elements.navLoginBtn?.addEventListener('click', () => {
      if (this.state.user) {
        this.showView('dashboard');
      } else {
        this.showView('auth');
      }
    });

    this.elements.logoutBtn?.addEventListener('click', () => this.logout());

    // Auth modal events
    this.elements.authModal.closeBtn?.addEventListener('click', () => {
      this.showView(this.state.user ? 'dashboard' : 'landing');
    });

    this.elements.authModal.showRegister?.addEventListener('click', (e) => {
      e.preventDefault();
      this.toggleAuthForm('register');
    });

    this.elements.authModal.showLogin?.addEventListener('click', (e) => {
      e.preventDefault();
      this.toggleAuthForm('login');
    });

    this.elements.authModal.registerRole?.addEventListener('change', () => {
      const isDoctor = this.elements.authModal.registerRole.value === 'doctor';
      this.elements.authModal.doctorPasskey.classList.toggle('hidden', !isDoctor);
      this.elements.authModal.doctorPasskeyHint?.classList.toggle('hidden', !isDoctor);
    });

    // Form submissions
    this.elements.authModal.loginForm?.addEventListener('submit', (e) => this.handleLogin(e));
    this.elements.authModal.registerForm?.addEventListener('submit', (e) => this.handleRegister(e));
    this.elements.dashboard.slotForm?.addEventListener('submit', (e) => this.handleCreateSlot(e));

    // Slot booking events
    this.elements.publicSlots?.addEventListener('click', (e) => this.handleBookingClick(e));
    this.elements.dashboard.patientBookingSlots?.addEventListener('click', (e) => this.handleBookingClick(e));

    // Doctor dashboard events
    this.elements.dashboard.doctorSlots?.addEventListener('click', (e) => this.handleSlotManagement(e));
    this.elements.dashboard.doctorRequests?.addEventListener('click', (e) => this.handleAppointmentAction(e));
    
    // Patient appointments events
    this.elements.dashboard.patientAppointments?.addEventListener('click', (e) => this.handleAppointmentAction(e));
    
    // Chatbot events
    this.elements.chatbot.toggle?.addEventListener('click', () => this.toggleChatbot());
    this.elements.chatbot.close?.addEventListener('click', () => this.closeChatbot());
    this.elements.chatbot.send?.addEventListener('click', () => this.sendChatMessage());
    this.elements.chatbot.input?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendChatMessage();
    });
  }

  setupNetworkListeners() {
    window.addEventListener('online', () => {
      this.state.isOnline = true;
      this.showNotification('Connection restored', 'success');
      if (this.state.user && !this.socket?.connected) {
        this.setupSocket();
      }
    });

    window.addEventListener('offline', () => {
      this.state.isOnline = false;
      this.showNotification('Connection lost. Some features may be unavailable.', 'warning');
    });

    // User activity monitoring to extend session
    const activityEvents = ['click', 'keypress', 'scroll', 'mousemove'];
    activityEvents.forEach(event => {
      document.addEventListener(event, () => {
        if (this.state.user && this.state.token) {
          this.resetSessionTimer();
        }
      }, { passive: true });
    });
  }

  // ===== API METHODS =====
  async apiCall(endpoint, options = {}) {
    this.setLoading(true);
    
    try {
      const url = `${this.config.API_BASE_URL}${endpoint}`;
      const config = {
        headers: {
          'Content-Type': 'application/json',
          ...(this.state.token && { Authorization: `Bearer ${this.state.token}` })
        },
        ...options
      };

      if (options.body && typeof options.body === 'object') {
        config.body = JSON.stringify(options.body);
      }

      const response = await fetch(url, config);
      
      // Handle network errors
      if (!response) {
        throw new Error('Network request failed - please check your connection');
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        throw new Error('Server response was invalid');
      }

      // Handle authentication errors
      if (response.status === 401) {
        console.log('401 Unauthorized - clearing auth');
        this.clearAuth();
        throw new Error('Your session has expired. Please log in again.');
      }

      // Handle rate limiting errors with detailed information
      if (response.status === 429) {
        const rateLimitError = new Error(data.error?.message || 'Too many requests');
        rateLimitError.status = 429;
        rateLimitError.code = data.error?.code;
        rateLimitError.retryAfter = data.error?.retryAfter;
        rateLimitError.attemptCount = data.error?.attemptCount;
        rateLimitError.warning = data.error?.warning;
        throw rateLimitError;
      }

      if (!response.ok) {
        const apiError = new Error(data.error?.message || `Request failed with status ${response.status}`);
        apiError.status = response.status;
        apiError.code = data.error?.code;
        apiError.attemptCount = data.error?.attemptCount;
        apiError.warning = data.error?.warning;
        throw apiError;
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      
      // Handle specific error types
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Connection failed. Please check your network and try again.');
      }
      
      throw error;
    } finally {
      this.setLoading(false);
    }
  }

  async validateToken() {
    if (!this.state.token) {
      return false;
    }
    
    try {
      const response = await this.apiCall('/auth/me');
      this.state.user = response.user;
      return true;
    } catch (error) {
      console.log('Token validation failed:', error);
      this.clearAuth();
      return false;
    }
  }

  // ===== AUTHENTICATION =====
  async handleLogin(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const credentials = {
      email: formData.get('login-email'),
      password: formData.get('login-password')
    };

    // Disable form during login attempt
    const submitButton = event.target.querySelector('button[type="submit"]');
    const originalText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Signing in...';

    try {
      const response = await this.apiCall('/auth/login', {
        method: 'POST',
        body: credentials
      });

      this.state.user = response.user;
      this.state.token = response.token;
      localStorage.setItem('clinic_token', response.token);

      this.showNotification(`Welcome back, ${response.user.name}!`, 'success');
      this.elements.authModal.loginForm.reset();
      
      this.setupSocket();
      this.startSessionMonitoring(); // Start session monitoring
      this.renderDashboard();
    } catch (error) {
      console.error('Login error:', error);
      
      // Handle specific rate limiting errors
      if (error.status === 429) {
        if (error.code === 'ACCOUNT_LOCKED') {
          this.showNotification(
            `Account temporarily locked. ${error.message} Please check your email for unlock instructions or wait 30 minutes.`, 
            'error', 
            10000
          );
        } else {
          const retryTime = error.retryAfter ? `Please try again in ${Math.ceil(error.retryAfter / 60)} minutes.` : '';
          this.showNotification(
            `Too many login attempts. ${error.message} ${retryTime}`, 
            'error', 
            8000
          );
        }
      } else if (error.attemptCount && error.attemptCount > 5) {
        this.showNotification(
          `${error.message} (Attempt ${error.attemptCount}/15) ${error.warning || ''}`, 
          'warning'
        );
      } else {
        this.showNotification(error.message || 'Login failed. Please check your credentials.', 'error');
      }
    } finally {
      // Re-enable form
      submitButton.disabled = false;
      submitButton.textContent = originalText;
    }
  }

  async handleRegister(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const userData = {
      name: formData.get('register-name'),
      email: formData.get('register-email'),
      password: formData.get('register-password'),
      role: formData.get('register-role'),
      phone: formData.get('register-phone') || '',
      specialty: formData.get('register-specialty') || 'General Medicine'
    };

    // Basic client-side validation
    if (!userData.name.trim()) {
      this.showNotification('Please enter your full name', 'error');
      return;
    }

    if (!this.isValidEmail(userData.email)) {
      this.showNotification('Please enter a valid email address (e.g., user@example.com)', 'error');
      return;
    }

    if (userData.password.length < 4) {
      this.showNotification('Password must be at least 4 characters long', 'error');
      return;
    }

    if (userData.role === 'doctor') {
      userData.doctorPasskey = formData.get('doctor-passkey');
      if (!userData.doctorPasskey) {
        this.showNotification('Doctor passkey is required for doctor registration', 'error');
        return;
      }
    }

    try {
      const response = await this.apiCall('/auth/register', {
        method: 'POST',
        body: userData
      });

      this.state.user = response.user;
      this.state.token = response.token;
      localStorage.setItem('clinic_token', response.token);

      this.showNotification(`Account created successfully! Welcome, ${response.user.name}!`, 'success');
      this.elements.authModal.registerForm.reset();
      this.elements.authModal.doctorPasskey.classList.add('hidden');
      this.elements.authModal.doctorPasskeyHint?.classList.add('hidden');
      
      this.setupSocket();
      this.startSessionMonitoring(); // Start session monitoring
      this.renderDashboard();
    } catch (error) {
      console.error('Registration error:', error);
      let errorMessage = 'Registration failed. Please try again.';
      
      if (error.message && error.message.includes('email')) {
        errorMessage = 'Please enter a valid email address';
      } else if (error.message && error.message.includes('passkey')) {
        errorMessage = 'Invalid doctor passkey. Contact admin for the correct passkey.';
      } else if (error.message && error.message.includes('exists')) {
        errorMessage = 'An account with this email already exists. Please use a different email or try logging in.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      this.showNotification(errorMessage, 'error');
    }
  }

  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  async logout() {
    try {
      // Clear chatbot memory on logout
      if (this.state.token && this.state.user) {
        try {
          await this.apiCall('/chat/memory', { method: 'DELETE' });
        } catch (error) {
          console.log('Failed to clear chat memory:', error);
        }
      }
      
      await this.apiCall('/auth/logout', { method: 'POST' });
    } catch (error) {
      console.log('Logout API call failed:', error);
    } finally {
      this.clearAuth();
      this.showNotification('You have been logged out', 'info');
      this.renderInitialView();
    }
  }

  clearAuth() {
    // Clear session timeout
    if (this.sessionTimeout) {
      clearTimeout(this.sessionTimeout);
      this.sessionTimeout = null;
    }
    
    // Clear user state
    this.state.user = null;
    this.state.token = null;
    localStorage.removeItem('clinic_token');
    
    // Clean up socket connection
    if (this.socket) {
      try {
        this.socket.removeAllListeners();
        this.socket.disconnect();
      } catch (error) {
        console.log('Error disconnecting socket:', error);
      } finally {
        this.socket = null;
      }
    }
    
    // Clear chatbot memory and state
    this.chatState = {
      isOpen: false,
      messageCount: 0,
      lastActivity: null,
      conversationStarted: false,
      sessionId: this.generateSessionId()
    };
    
    // Reset chatbot UI if open
    if (this.elements.chatbot?.window?.classList.contains('active')) {
      this.closeChatbot();
      if (this.elements.chatbot.messages) {
        this.elements.chatbot.messages.innerHTML = '';
      }
    }
  }

  // ===== SOCKET.IO REAL-TIME FEATURES =====
  setupSocket() {
    if (!this.state.token || !this.state.isOnline) {
      console.log('Cannot setup socket: missing token or offline');
      return;
    }

    // Clean up existing socket first
    if (this.socket) {
      console.log('Cleaning up existing socket connection');
      try {
        this.socket.removeAllListeners();
        this.socket.disconnect();
      } catch (error) {
        console.log('Error cleaning up socket:', error);
      }
      this.socket = null;
    }

    try {
      console.log('Setting up new socket connection');
      this.socket = io(this.config.SOCKET_URL, {
        auth: { token: this.state.token },
        timeout: 10000,
        reconnection: true,
        reconnectionDelay: 2000,
        reconnectionAttempts: 5
      });

      this.socket.on('connect', () => {
        console.log('🔗 Socket connected successfully');
        this.updateOnlineStatus(true);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('🔗 Socket disconnected:', reason);
        this.updateOnlineStatus(false);
        
        // Don't show error for manual disconnects
        if (reason !== 'io client disconnect' && reason !== 'io server disconnect') {
          console.log('Socket disconnected unexpectedly, will attempt to reconnect');
        }
      });

      this.socket.on('connect_error', (error) => {
        console.log('🚫 Socket connection error:', error);
        this.updateOnlineStatus(false);
      });

      this.socket.on('reconnect', (attemptNumber) => {
        console.log('🔗 Socket reconnected after', attemptNumber, 'attempts');
        this.updateOnlineStatus(true);
      });

      this.socket.on('reconnect_failed', () => {
        console.log('🚫 Socket reconnection failed');
        this.showNotification('Connection lost. Please refresh the page.', 'error');
      });

      // Listen for real-time updates
      this.socket.on('appointment:new', (data) => {
        if (this.state.user.role === 'doctor') {
          this.showNotification(`New appointment request from ${data.patientName} for ${new Date(data.appointmentTime).toLocaleString()}`, 'info', 'New Appointment Request');
          this.refreshDoctorDashboard();
        }
      });

      this.socket.on('appointment:status_changed', (data) => {
        if (this.state.user.role === 'patient') {
          let message = data.message;
          let type = 'info';
          
          if (data.status === 'confirmed') {
            message = `Great news! Dr. ${data.doctorName} has confirmed your appointment.`;
            type = 'success';
          } else if (data.status === 'cancelled') {
            message = `Dr. ${data.doctorName} has cancelled your appointment. Please book a new slot.`;
            type = 'warning';
          } else if (data.status === 'completed') {
            message = `Your appointment with Dr. ${data.doctorName} has been completed.`;
            type = 'info';
          }
          
          this.showNotification(message, type, 'Appointment Update');
          this.refreshPatientDashboard();
        }
      });

      this.socket.on('slot:new', (data) => {
        this.showNotification(`New appointment slot available with Dr. ${data.doctorName}`, 'success');
        this.loadAvailableSlots();
      });

      this.socket.on('notification:new', (data) => {
        this.showNotification(data.message, data.type, data.title);
      });

      this.socket.on('error', (error) => {
        console.error('Socket error:', error);
        this.showNotification('Real-time connection error', 'warning');
      });

    } catch (error) {
      console.error('Socket setup error:', error);
    }
  }

  // ===== UI RENDERING =====
  showView(viewName) {
    Object.values(this.elements.views).forEach(view => {
      view?.classList.remove('active');
    });

    if (this.elements.views[viewName]) {
      if (viewName === 'auth') {
        this.elements.views[viewName].classList.add('active');
      } else {
        this.elements.views.auth.classList.remove('active');
        this.elements.views[viewName].classList.add('active');
      }
    }
  }

  toggleAuthForm(form) {
    if (form === 'register') {
      this.elements.authModal.loginContainer.style.display = 'none';
      this.elements.authModal.registerContainer.style.display = 'block';
    } else {
      this.elements.authModal.registerContainer.style.display = 'none';
      this.elements.authModal.loginContainer.style.display = 'block';
    }
  }

  renderInitialView() {
    if (this.state.user) {
      this.renderDashboard();
    } else {
      this.showView('landing');
      this.elements.navLoginBtn.textContent = 'Login / Register';
    }
  }

  async renderDashboard() {
    if (!this.state.user) {
      this.showView('landing');
      return;
    }

    this.elements.navLoginBtn.textContent = 'Dashboard';
    this.elements.userGreeting.textContent = `Welcome, ${this.state.user.name}`;

    if (this.state.user.role === 'patient') {
      this.elements.dashboard.patient.style.display = 'block';
      this.elements.dashboard.doctor.style.display = 'none';
      await this.renderPatientDashboard();
    } else if (this.state.user.role === 'doctor') {
      this.elements.dashboard.patient.style.display = 'none';
      this.elements.dashboard.doctor.style.display = 'block';
      await this.renderDoctorDashboard();
    }

    this.showView('dashboard');
  }

  async renderPatientDashboard() {
    try {
      // Load patient appointments
      const appointmentsData = await this.apiCall('/appointments');
      this.renderAppointmentsList(appointmentsData.appointments, this.elements.dashboard.patientAppointments);
      
      // Load available slots for booking
      await this.loadAvailableSlots(this.elements.dashboard.patientBookingSlots);
    } catch (error) {
      console.error('Error loading patient dashboard:', error);
      this.showNotification('Error loading dashboard data', 'error');
    }
  }

  async renderDoctorDashboard() {
    try {
      // Load doctor's slots
      const slotsData = await this.apiCall('/slots/my-slots');
      this.renderDoctorSlots(slotsData.slots);
      
      // Load pending appointment requests
      const appointmentsData = await this.apiCall('/appointments?status=pending');
      this.renderAppointmentRequests(appointmentsData.appointments);
    } catch (error) {
      console.error('Error loading doctor dashboard:', error);
      this.showNotification('Error loading dashboard data', 'error');
    }
  }

  async loadAvailableSlots(container = this.elements.publicSlots) {
    if (!container) return;

    try {
      // Get unique doctors instead of all slots to avoid duplicates
      const data = await this.apiCall('/slots/doctors/available');
      this.renderAvailableDoctors(data.doctors, container);
    } catch (error) {
      console.error('Error loading available doctors:', error);
      container.innerHTML = '<p class="text-center text-muted">Error loading available doctors</p>';
    }
  }

  renderAvailableDoctors(doctors, container) {
    if (!container) return;

    container.innerHTML = '';

    if (!doctors || doctors.length === 0) {
      container.innerHTML = '<p class="text-center text-muted">No doctors available at this time.</p>';
      return;
    }

    doctors.forEach(doctor => {
      const card = document.createElement('div');
      card.className = 'doctor-slot-card fade-in';
      
      const nextSlot = new Date(doctor.next_slot);
      
      card.innerHTML = `
        <div class="doctor-slot-card-header">
          <h4>Dr. ${doctor.doctor_name}</h4>
          <p>${doctor.specialty}</p>
        </div>
        <div class="doctor-available-slots">
          <div class="slot-info">
            <span class="next-available">Next Available:</span>
            <span class="slot-time">${nextSlot.toLocaleDateString()} ${nextSlot.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
          </div>
          <button class="book-appointment-btn" data-doctor-id="${doctor.doctor_id}">
            <i class="fas fa-calendar-plus"></i> View & Book Slots
          </button>
        </div>
      `;

      container.appendChild(card);
    });
  }

  renderAvailableSlots(slots, container) {
    if (!container) return;

    container.innerHTML = '';

    if (!slots || slots.length === 0) {
      container.innerHTML = '<p class="text-center text-muted">No appointment slots available at this time.</p>';
      return;
    }

    // Group slots by doctor
    const slotsByDoctor = slots.reduce((acc, slot) => {
      const doctorId = slot.doctor_id;
      if (!acc[doctorId]) {
        acc[doctorId] = {
          doctor: { id: doctorId, name: slot.doctor_name, specialty: slot.specialty },
          slots: []
        };
      }
      acc[doctorId].slots.push(slot);
      return acc;
    }, {});

    Object.values(slotsByDoctor).forEach(doctorData => {
      const card = document.createElement('div');
      card.className = 'doctor-slot-card fade-in';
      
      const slotsHTML = doctorData.slots
        .sort((a, b) => new Date(a.slot_time) - new Date(b.slot_time))
        .map(slot => {
          const slotDate = new Date(slot.slot_time);
          return `<button class="slot-time-btn" data-slot-id="${slot.id}">
            <span>${slotDate.toLocaleDateString()} ${slotDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
          </button>`;
        })
        .join('');

      card.innerHTML = `
        <div class="doctor-slot-card-header">
          <h4>Dr. ${doctorData.doctor.name}</h4>
          <p>${doctorData.doctor.specialty}</p>
        </div>
        <div class="doctor-available-slots">
          ${slotsHTML}
        </div>
      `;

      container.appendChild(card);
    });
  }

  // ===== APPOINTMENT HANDLING =====
  async handleBookingClick(event) {
    const bookBtn = event.target.closest('.book-appointment-btn');
    const slotBtn = event.target.closest('.slot-time-btn');
    
    if (bookBtn) {
      // Show doctor's available slots for booking
      event.preventDefault();
      const doctorId = bookBtn.dataset.doctorId;
      if (doctorId) {
        await this.showDoctorSlots(parseInt(doctorId));
      }
    } else if (slotBtn) {
      // Direct slot booking
      await this.handleSlotBooking(event);
    }
  }

  async handleSlotBooking(event) {
    const target = event.target.closest('.slot-time-btn');
    if (!target) return;

    event.preventDefault();

    if (!this.state.user || this.state.user.role !== 'patient') {
      this.showNotification('Please log in as a patient to book appointments', 'warning');
      this.showView('auth');
      return;
    }

    const slotId = parseInt(target.dataset.slotId);
    if (!slotId) return;

    try {
      const response = await this.apiCall('/appointments', {
        method: 'POST',
        body: { slot_id: slotId }
      });

      this.showNotification('Appointment request sent successfully! The doctor will review your request and respond soon.', 'success');
      
      // Emit socket event for real-time update to doctor
      if (this.socket) {
        this.socket.emit('appointment:book', {
          doctorId: response.appointment.doctor_id,
          appointmentTime: response.appointment.appointment_time,
          patientName: this.state.user.name
        });
      }

      // Refresh displays
      await this.loadAvailableSlots();
      if (this.state.user.role === 'patient') {
        await this.renderPatientDashboard();
      }

      // Close any modal
      const modal = document.querySelector('.slot-selection-modal');
      if (modal) modal.remove();

    } catch (error) {
      this.showNotification(error.message, 'error');
    }
  }

  async showDoctorSlots(doctorId) {
    if (!this.state.user || this.state.user.role !== 'patient') {
      this.showNotification('Please log in as a patient to book appointments', 'warning');
      this.showView('auth');
      return;
    }

    try {
      const data = await this.apiCall(`/slots/available?doctorId=${doctorId}`);
      
      if (!data.slots || data.slots.length === 0) {
        this.showNotification('No available slots for this doctor at the moment', 'info');
        return;
      }

      // Create a modal to show all slots for this doctor
      const modal = document.createElement('div');
      modal.className = 'slot-selection-modal';
      modal.innerHTML = `
        <div class="modal-content">
          <div class="modal-header">
            <h3><i class="fas fa-calendar-check"></i> Select Appointment Time</h3>
            <button class="close-modal">&times;</button>
          </div>
          <div class="modal-body">
            <div class="doctor-info">
              <h4>Dr. ${data.slots[0].doctor_name} - ${data.slots[0].specialty}</h4>
              <p class="text-muted">Choose an available time slot below:</p>
            </div>
            <div class="available-slots-container"></div>
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      // Render slots in modal with enhanced styling
      this.renderSlotButtons(data.slots, modal.querySelector('.available-slots-container'));
      
      // Add event listeners for modal
      modal.querySelector('.close-modal').addEventListener('click', () => {
        modal.remove();
      });
      
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.remove();
        }
      });

      // Add event listeners for slot booking
      modal.addEventListener('click', (e) => {
        if (e.target.closest('.slot-time-btn')) {
          this.handleSlotBooking(e);
        }
      });
      
    } catch (error) {
      this.showNotification('Error loading doctor slots', 'error');
      console.error('Error in showDoctorSlots:', error);
    }
  }

  renderSlotButtons(slots, container) {
    if (!container) return;

    container.innerHTML = '';

    if (!slots || slots.length === 0) {
      container.innerHTML = '<p class="text-center text-muted">No appointment slots available.</p>';
      return;
    }

    const slotsHTML = slots
      .sort((a, b) => new Date(a.slot_time) - new Date(b.slot_time))
      .map(slot => {
        const slotDate = new Date(slot.slot_time);
        const isToday = slotDate.toDateString() === new Date().toDateString();
        const isTomorrow = slotDate.toDateString() === new Date(Date.now() + 86400000).toDateString();
        
        let dateLabel = slotDate.toLocaleDateString();
        if (isToday) dateLabel = 'Today';
        else if (isTomorrow) dateLabel = 'Tomorrow';
        
        return `
          <button class="slot-time-btn" data-slot-id="${slot.id}">
            <div class="slot-date">${dateLabel}</div>
            <div class="slot-time">${slotDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
          </button>
        `;
      })
      .join('');

    const slotsWrapper = document.createElement('div');
    slotsWrapper.className = 'slots-grid';
    slotsWrapper.innerHTML = slotsHTML;
    
    container.appendChild(slotsWrapper);
  }

  async handleCreateSlot(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const slotData = {
      slot_time: formData.get('new-slot-time'),
      duration_minutes: 30
    };

    try {
      const response = await this.apiCall('/slots', {
        method: 'POST',
        body: slotData
      });

      this.showNotification('New appointment slot created successfully!', 'success');
      event.target.reset();
      
      // Emit socket event for real-time update
      if (this.socket) {
        this.socket.emit('slot:create', {
          slotTime: slotData.slot_time
        });
      }

      await this.renderDoctorDashboard();
      await this.loadAvailableSlots();
    } catch (error) {
      this.showNotification(error.message, 'error');
    }
  }

  async handleAppointmentAction(event) {
    const confirmBtn = event.target.closest('.confirm-appointment');
    const modifyBtn = event.target.closest('.modify-appointment');
    const cancelBtn = event.target.closest('.cancel-appointment');
    const completeBtn = event.target.closest('.complete-appointment');
    const rejectBtn = event.target.closest('.reject-appointment');
    
    if (!confirmBtn && !modifyBtn && !cancelBtn && !completeBtn && !rejectBtn) return;

    let action, appointmentId, newStatus;

    if (confirmBtn) {
      action = 'confirm';
      appointmentId = parseInt(confirmBtn.dataset.appointmentId);
      newStatus = 'confirmed';
    } else if (modifyBtn) {
      action = 'modify';
      appointmentId = parseInt(modifyBtn.dataset.appointmentId);
    } else if (cancelBtn) {
      action = 'cancel';
      appointmentId = parseInt(cancelBtn.dataset.appointmentId);
      newStatus = 'cancelled';
    } else if (completeBtn) {
      action = 'complete';
      appointmentId = parseInt(completeBtn.dataset.appointmentId);
      newStatus = 'completed';
    } else if (rejectBtn) {
      action = 'reject';
      appointmentId = parseInt(rejectBtn.dataset.appointmentId);
      newStatus = 'cancelled';
    }

    try {
      if (action === 'modify') {
        // Show modify time modal
        this.showModifyAppointmentModal(appointmentId);
        return;
      }

      // Confirm action with user
      if (!confirm(`Are you sure you want to ${action} this appointment?`)) {
        return;
      }

      await this.apiCall(`/appointments/${appointmentId}/status`, {
        method: 'PATCH',
        body: { status: newStatus }
      });

      this.showNotification(`Appointment ${action}ed successfully!`, 'success');
      
      // Emit socket event for real-time update
      if (this.socket) {
        this.socket.emit('appointment:status_update', {
          appointmentId,
          status: newStatus
        });
      }

      // Refresh appropriate dashboard
      if (this.state.user.role === 'doctor') {
        await this.renderDoctorDashboard();
      } else {
        await this.renderPatientDashboard();
      }
    } catch (error) {
      this.showNotification(error.message, 'error');
    }
  }

  showModifyAppointmentModal(appointmentId) {
    const modal = document.createElement('div');
    modal.className = 'modal fade-in';
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header">
          <h3>Modify Appointment Time</h3>
          <button type="button" class="close-modal">&times;</button>
        </div>
        <form class="modify-appointment-form">
          <div class="form-group">
            <label for="new-appointment-time">New Appointment Time:</label>
            <input 
              type="datetime-local" 
              id="new-appointment-time"
              name="newTime"
              required
              min="${new Date().toISOString().slice(0, 16)}"
            >
          </div>
          <div class="form-group">
            <label for="modify-notes">Notes (optional):</label>
            <textarea 
              id="modify-notes"
              name="notes"
              rows="3"
              placeholder="Add any notes about the time change..."
            ></textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn secondary-btn close-modal">Cancel</button>
            <button type="submit" class="btn primary-btn">Update Time</button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(modal);

    // Event listeners
    modal.querySelector('.close-modal').addEventListener('click', () => {
      modal.remove();
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });

    modal.querySelector('.modify-appointment-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      
      try {
        await this.apiCall(`/appointments/${appointmentId}/modify`, {
          method: 'PATCH',
          body: {
            newTime: formData.get('newTime'),
            notes: formData.get('notes')
          }
        });

        this.showNotification('Appointment time updated successfully!', 'success');
        modal.remove();

        // Emit socket event for real-time update
        if (this.socket) {
          this.socket.emit('appointment:modified', {
            appointmentId,
            newTime: formData.get('newTime')
          });
        }

        // Refresh dashboard
        if (this.state.user.role === 'doctor') {
          await this.renderDoctorDashboard();
        } else {
          await this.renderPatientDashboard();
        }
      } catch (error) {
        this.showNotification(error.message, 'error');
      }
    });
  }

  // ===== UTILITY METHODS =====
  setLoading(isLoading) {
    this.state.loading = isLoading;
    
    // Update UI to show loading state
    const loadingElements = document.querySelectorAll('.btn');
    loadingElements.forEach(btn => {
      if (isLoading) {
        btn.classList.add('loading');
        btn.disabled = true;
      } else {
        btn.classList.remove('loading');
        btn.disabled = false;
      }
    });

    // Show/hide loading overlay if needed
    let overlay = document.querySelector('.loading-overlay');
    if (isLoading && !overlay) {
      overlay = document.createElement('div');
      overlay.className = 'loading-overlay';
      overlay.innerHTML = `
        <div class="loading-spinner"></div>
        <div class="loading-text">Loading...</div>
      `;
      document.body.appendChild(overlay);
    } else if (!isLoading && overlay) {
      overlay.remove();
    }
  }

  updateOnlineStatus(isOnline) {
    const indicator = document.querySelector('.online-indicator') || this.createOnlineIndicator();
    indicator.textContent = isOnline ? 'Connected' : 'Offline';
    indicator.className = `${isOnline ? 'online' : 'offline'}-indicator`;
  }

  createOnlineIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'online-indicator';
    this.elements.userGreeting?.appendChild(indicator);
    return indicator;
  }

  showNotification(message, type = 'info', title = '') {
    const notification = this.elements.notification;
    if (!notification) return;

    const iconMap = {
      success: 'fas fa-check-circle',
      error: 'fas fa-exclamation-circle',
      warning: 'fas fa-exclamation-triangle',
      info: 'fas fa-info-circle'
    };

    notification.innerHTML = `
      <i class="notification-icon ${iconMap[type] || iconMap.info}"></i>
      <div>
        ${title && `<div class="notification-title">${title}</div>`}
        <div class="notification-message">${message}</div>
      </div>
      <button class="notification-close">&times;</button>
    `;

    notification.className = `notification ${type}`;
    notification.classList.add('show');

    // Auto-hide notification
    setTimeout(() => {
      notification.classList.remove('show');
    }, 5000);

    // Close button handler
    notification.querySelector('.notification-close')?.addEventListener('click', () => {
      notification.classList.remove('show');
    });
  }

  renderAppointmentsList(appointments, container) {
    if (!container) return;

    container.innerHTML = '';

    if (!appointments || appointments.length === 0) {
      container.innerHTML = '<div class="empty-state"><p class="text-center text-muted">No appointments found.</p></div>';
      return;
    }

    // Separate appointments by status for better organization
    const pendingAppointments = appointments.filter(apt => apt.status === 'pending');
    const confirmedAppointments = appointments.filter(apt => apt.status === 'confirmed');
    const otherAppointments = appointments.filter(apt => !['pending', 'confirmed'].includes(apt.status));

    // Show pending requests first for patients
    if (this.state.user?.role === 'patient' && pendingAppointments.length > 0) {
      const pendingHeader = document.createElement('div');
      pendingHeader.className = 'appointments-section-header';
      pendingHeader.innerHTML = `
        <h4><i class="fas fa-hourglass-half"></i> Pending Requests (${pendingAppointments.length})</h4>
        <p class="text-muted">Waiting for doctor confirmation</p>
      `;
      container.appendChild(pendingHeader);
      
      this.renderAppointmentCards(pendingAppointments, container);
    }

    // Show confirmed appointments
    if (confirmedAppointments.length > 0) {
      const confirmedHeader = document.createElement('div');
      confirmedHeader.className = 'appointments-section-header';
      confirmedHeader.innerHTML = `
        <h4><i class="fas fa-check-circle"></i> Confirmed Appointments (${confirmedAppointments.length})</h4>
      `;
      container.appendChild(confirmedHeader);
      
      this.renderAppointmentCards(confirmedAppointments, container);
    }

    // Show other appointments
    if (otherAppointments.length > 0) {
      const otherHeader = document.createElement('div');
      otherHeader.className = 'appointments-section-header';
      otherHeader.innerHTML = `
        <h4><i class="fas fa-list"></i> Other Appointments (${otherAppointments.length})</h4>
      `;
      container.appendChild(otherHeader);
      
      this.renderAppointmentCards(otherAppointments, container);
    }
  }

  renderAppointmentCards(appointments, container) {
    appointments.forEach(appointment => {
      const card = document.createElement('div');
      card.className = 'appointment-card fade-in';
      
      const appointmentDate = new Date(appointment.appointment_time);
      const doctorInfo = this.state.user.role === 'patient' 
        ? `Dr. ${appointment.doctor_name} - ${appointment.doctor_specialty}`
        : `${appointment.patient_name}`;

      // Status styling based on appointment status
      const statusClass = appointment.status === 'pending' ? 'warning' : 
                         appointment.status === 'confirmed' ? 'success' :
                         appointment.status === 'completed' ? 'info' : 'danger';

      // Add action buttons for doctors on pending appointments
      let actionsHTML = '';
      if (this.state.user.role === 'doctor' && appointment.status === 'pending') {
        actionsHTML = `
          <div class="appointment-actions mt-3">
            <button class="btn btn-success confirm-appointment me-2" data-appointment-id="${appointment.id}">
              <i class="fas fa-check"></i> Confirm
            </button>
            <button class="btn btn-warning modify-appointment me-2" data-appointment-id="${appointment.id}">
              <i class="fas fa-edit"></i> Modify Time
            </button>
            <button class="btn btn-danger reject-appointment" data-appointment-id="${appointment.id}">
              <i class="fas fa-times"></i> Reject
            </button>
          </div>`;
      } else if (this.state.user.role === 'doctor' && appointment.status === 'confirmed') {
        actionsHTML = `
          <div class="appointment-actions mt-3">
            <button class="btn btn-info complete-appointment me-2" data-appointment-id="${appointment.id}">
              <i class="fas fa-check-circle"></i> Mark Complete
            </button>
            <button class="btn btn-warning modify-appointment" data-appointment-id="${appointment.id}">
              <i class="fas fa-edit"></i> Modify Time
            </button>
          </div>`;
      }

      // Status message for patients
      let statusMessage = '';
      if (this.state.user.role === 'patient') {
        if (appointment.status === 'pending') {
          statusMessage = '<div class="status-message pending"><i class="fas fa-clock"></i> Waiting for doctor confirmation</div>';
        } else if (appointment.status === 'confirmed') {
          statusMessage = '<div class="status-message confirmed"><i class="fas fa-check"></i> Appointment confirmed</div>';
        }
      }

      card.innerHTML = `
        <div class="appointment-header">
          <div class="appointment-info">
            <h5><i class="fas fa-user-md"></i> ${doctorInfo}</h5>
            <p class="appointment-time"><i class="fas fa-calendar-alt"></i> ${appointmentDate.toLocaleString()}</p>
            ${appointment.notes ? `<p class="appointment-notes"><i class="fas fa-sticky-note"></i> ${appointment.notes}</p>` : ''}
          </div>
          <div class="appointment-status">
            <span class="status-badge status-${statusClass}">${appointment.status.toUpperCase()}</span>
          </div>
        </div>
        ${statusMessage}
        ${actionsHTML}
      `;

      container.appendChild(card);
    });
  }

  renderDoctorSlots(slots) {
    const container = this.elements.dashboard.doctorSlots;
    if (!container) return;

    container.innerHTML = '';

    if (!slots || slots.length === 0) {
      container.innerHTML = '<p class="text-center text-muted">You have not added any appointment slots.</p>';
      return;
    }

    slots.forEach(slot => {
      const item = document.createElement('div');
      item.className = `doctor-slot-item ${!slot.is_available ? 'booked' : ''} fade-in`;
      
      const slotDate = new Date(slot.slot_time);
      const patientInfo = slot.is_available 
        ? 'Available' 
        : `Booked by ${slot.patient_name || 'Patient'}`;

      item.innerHTML = `
        <div class="slot-info">
          <p><strong>${slotDate.toLocaleString()}</strong></p>
          <p>${patientInfo}</p>
        </div>
        <div class="slot-actions">
          ${slot.is_available ? `
            <button class="icon-btn edit-slot-btn" data-slot-id="${slot.id}" title="Edit">
              <i class="fas fa-pencil-alt"></i>
            </button>
            <button class="icon-btn danger-btn delete-slot-btn" data-slot-id="${slot.id}" title="Delete">
              <i class="fas fa-trash"></i>
            </button>
          ` : ''}
        </div>
      `;

      container.appendChild(item);
    });
  }

  renderAppointmentRequests(requests) {
    const container = this.elements.dashboard.doctorRequests;
    if (!container) return;

    container.innerHTML = '';

    if (!requests || requests.length === 0) {
      container.innerHTML = '<div class="empty-state"><p class="text-center text-muted">No pending appointment requests.</p></div>';
      return;
    }

    // Add a header for pending requests
    const headerDiv = document.createElement('div');
    headerDiv.className = 'requests-header';
    headerDiv.innerHTML = `
      <h4><i class="fas fa-clock"></i> Pending Appointment Requests (${requests.length})</h4>
      <p class="text-muted">Review and respond to patient appointment requests</p>
    `;
    container.appendChild(headerDiv);

    requests.forEach(request => {
      const card = document.createElement('div');
      card.className = 'appointment-request-card fade-in';
      
      const requestDate = new Date(request.appointment_time);
      const isUrgent = requestDate <= new Date(Date.now() + 24 * 60 * 60 * 1000); // Within 24 hours

      card.innerHTML = `
        <div class="request-header ${isUrgent ? 'urgent' : ''}">
          <div class="patient-info">
            <h5><i class="fas fa-user"></i> ${request.patient_name}</h5>
            <p class="patient-contact"><i class="fas fa-envelope"></i> ${request.patient_email}</p>
            ${request.patient_phone ? `<p class="patient-contact"><i class="fas fa-phone"></i> ${request.patient_phone}</p>` : ''}
          </div>
          ${isUrgent ? '<span class="urgent-badge"><i class="fas fa-exclamation-triangle"></i> Urgent</span>' : ''}
        </div>
        <div class="request-details">
          <p class="requested-time"><i class="fas fa-calendar-alt"></i> 
            <strong>Requested Time:</strong> ${requestDate.toLocaleString()}
          </p>
          ${request.notes ? `<p class="request-notes"><i class="fas fa-sticky-note"></i> 
            <strong>Notes:</strong> ${request.notes}</p>` : ''}
        </div>
        <div class="request-actions">
          <button class="btn btn-success confirm-appointment" data-appointment-id="${request.id}">
            <i class="fas fa-check"></i> Confirm Appointment
          </button>
          <button class="btn btn-warning modify-appointment" data-appointment-id="${request.id}">
            <i class="fas fa-edit"></i> Modify Time
          </button>
          <button class="btn btn-danger reject-appointment" data-appointment-id="${request.id}">
            <i class="fas fa-times"></i> Reject Request
          </button>
        </div>
      `;

      container.appendChild(card);
    });
  }

  async refreshPatientDashboard() {
    if (this.state.user?.role === 'patient') {
      await this.renderPatientDashboard();
    }
  }

  async refreshDoctorDashboard() {
    if (this.state.user?.role === 'doctor') {
      await this.renderDoctorDashboard();
    }
  }

  // ===== CHATBOT FUNCTIONALITY =====

  toggleChatbot() {
    this.chatState.isOpen = !this.chatState.isOpen;
    this.elements.chatbot.window?.classList.toggle('active');
    
    if (this.chatState.isOpen && !this.chatState.conversationStarted) {
      this.initializeChatbot();
    }
    
    // Update last activity
    this.chatState.lastActivity = Date.now();
  }

  closeChatbot() {
    this.chatState.isOpen = false;
    this.elements.chatbot.window?.classList.remove('active');
  }

  initializeChatbot() {
    if (this.chatState.conversationStarted) return;
    
    // Add welcome message with context
    setTimeout(() => {
      const welcomeMessage = this.state.user 
        ? `Hello ${this.state.user.name}! 👋 I'm your virtual health assistant. I can help with health information, appointment scheduling, and wellness guidance. What would you like to know?`
        : `Hello! 👋 I'm your virtual health assistant. I can provide health information and guidance. How can I help you today?`;
      
      this.addChatMessage(welcomeMessage, 'bot');
      this.chatState.conversationStarted = true;
      
      // Add quick actions after welcome message
      setTimeout(() => {
        this.addQuickActions();
      }, 1000);
    }, 1000);
  }

  async sendChatMessage() {
    const input = this.elements.chatbot.input;
    const message = input?.value.trim();
    
    if (!message) return;
    
    if (!this.state.user || !this.state.token) {
      this.showNotification('Please log in to use the chat feature', 'warning');
      this.closeChatbot();
      return;
    }

    // Check message length
    if (message.length > 500) {
      this.showNotification('Message too long. Please keep it under 500 characters.', 'warning');
      return;
    }

    // Add user message to chat
    this.addChatMessage(message, 'user');
    input.value = '';
    this.chatState.messageCount++;
    this.chatState.lastActivity = Date.now();

    // Show typing indicator with realistic delay
    this.showChatTyping();

    try {
      const response = await this.apiCall('/chat', {
        method: 'POST',
        body: { message }
      });

      // Remove typing indicator and add bot response
      this.hideChatTyping();
      
      // Enhanced bot message with conversation awareness
      let botMessage = response.message;
      
      // Add conversation count indicator
      if (response.conversationCount && response.conversationCount >= 14) {
        botMessage += '\n\n🔄 *Our conversation is getting quite long! I\'ll start fresh soon to keep things organized.*';
      }
      
      this.addChatMessage(botMessage, 'bot');
      
      // Auto-clear memory after 15 interactions
      if (response.conversationCount >= 15) {
        setTimeout(() => {
          this.clearChatMemory();
        }, 2000);
      }
      
    } catch (error) {
      this.hideChatTyping();
      
      let errorMessage = 'I apologize for the technical difficulty. Please try again in a moment.';
      
      // Handle specific error types
      if (error.message.includes('session has expired')) {
        errorMessage = 'Your session has expired. Please log in again to continue chatting.';
        setTimeout(() => {
          this.closeChatbot();
        }, 2000);
      } else if (error.message.includes('Network') || error.message.includes('Connection')) {
        errorMessage = 'Network connection issue. Please check your connection and try again.';
      }
      
      this.addChatMessage(errorMessage, 'bot');
    }
  }

  async clearChatMemory() {
    try {
      await this.apiCall('/chat/memory', {
        method: 'DELETE'
      });
      
      // Add system message
      this.addChatMessage('🔄 *Starting a fresh conversation! Previous context has been cleared.*', 'system');
      
      // Reset local state
      this.chatState.messageCount = 0;
      this.chatState.conversationStarted = false;
      
      // Re-initialize after a moment
      setTimeout(() => {
        this.initializeChatbot();
      }, 1500);
      
    } catch (error) {
      console.error('Failed to clear chat memory:', error);
    }
  }

  containsMedicalKeywords(message) {
    const medicalKeywords = [
      'symptom', 'pain', 'medicine', 'medication', 'treatment', 'diagnosis', 'disease',
      'fever', 'headache', 'chest pain', 'shortness of breath', 'emergency', 'urgent',
      'blood pressure', 'diabetes', 'heart', 'cancer', 'surgery', 'prescription',
      'side effect', 'allergy', 'infection', 'injury', 'wellness', 'health', 'sick',
      'nausea', 'vomiting', 'dizziness', 'fatigue', 'cough', 'cold', 'flu'
    ];
    
    const lowerMessage = message.toLowerCase();
    return medicalKeywords.some(keyword => lowerMessage.includes(keyword));
  }

  addChatMessage(message, type) {
    const messagesContainer = this.elements.chatbot.messages;
    if (!messagesContainer) return;

    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${type}`;
    
    // Enhanced avatars and styling
    const avatars = {
      user: this.state.user?.name?.charAt(0).toUpperCase() || 'U',
      bot: '🏥',
      system: 'ℹ️'
    };
    
    const avatar = avatars[type] || '?';
    
    // Format message with better HTML handling
    let formattedMessage = message;
    
    // Convert markdown-style formatting
    formattedMessage = formattedMessage
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
    
    // Add timestamp for system messages
    const timestamp = type === 'system' ? '' : `<small class="message-time">${new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</small>`;

    messageDiv.innerHTML = `
      <div class="avatar ${type}">${avatar}</div>
      <div class="chat-bubble ${type}">
        ${formattedMessage}
        ${timestamp}
      </div>
    `;

    messagesContainer.appendChild(messageDiv);
    
    // Enhanced auto-scroll with smooth behavior
    setTimeout(() => {
      messagesContainer.scrollTo({
        top: messagesContainer.scrollHeight,
        behavior: 'smooth'
      });
    }, 100);

    // Clean up old messages if too many (keep last 50)
    const allMessages = messagesContainer.querySelectorAll('.chat-message');
    if (allMessages.length > 50) {
      const excessMessages = allMessages.length - 50;
      for (let i = 0; i < excessMessages; i++) {
        allMessages[i].remove();
      }
    }
  }

  showChatTyping() {
    const messagesContainer = this.elements.chatbot.messages;
    if (!messagesContainer) return;

    // Remove any existing typing indicator
    this.hideChatTyping();

    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message bot typing-indicator';
    typingDiv.innerHTML = `
      <div class="avatar bot">🏥</div>
      <div class="chat-bubble bot">
        <div class="chatbot-typing">
          <span class="dot"></span>
          <span class="dot"></span>
          <span class="dot"></span>
        </div>
        <small class="typing-text">Assistant is typing...</small>
      </div>
    `;

    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTo({
      top: messagesContainer.scrollHeight,
      behavior: 'smooth'
    });
  }

  hideChatTyping() {
    const typingIndicator = this.elements.chatbot.messages?.querySelector('.typing-indicator');
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }

  // Add quick action buttons for common queries
  addQuickActions() {
    const quickActionsContainer = this.elements.chatbot.messages;
    if (!quickActionsContainer) return;

    const quickActionsDiv = document.createElement('div');
    quickActionsDiv.className = 'quick-actions';
    quickActionsDiv.innerHTML = `
      <div class="quick-action-title">Quick Actions:</div>
      <div class="quick-action-buttons">
        <button class="quick-action-btn" onclick="app.handleQuickAction('book appointment')">📅 Book Appointment</button>
        <button class="quick-action-btn" onclick="app.handleQuickAction('health tips')">💡 Health Tips</button>
        <button class="quick-action-btn" onclick="app.handleQuickAction('emergency info')">🚨 Emergency Info</button>
        <button class="quick-action-btn" onclick="app.handleQuickAction('clinic hours')">🕒 Clinic Hours</button>
      </div>
    `;

    quickActionsContainer.appendChild(quickActionsDiv);
    quickActionsContainer.scrollTo({
      top: quickActionsContainer.scrollHeight,
      behavior: 'smooth'
    });
  }

  handleQuickAction(action) {
    // Simulate user clicking quick action
    this.elements.chatbot.input.value = action;
    this.sendChatMessage();
  }
}

// ===== INITIALIZE APP =====
document.addEventListener('DOMContentLoaded', () => {
  window.clinicApp = new ClinicApp();
});

// ===== SERVICE WORKER FOR PWA (Optional) =====
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('SW registered: ', registration);
      })
      .catch((registrationError) => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}