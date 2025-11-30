document.addEventListener('DOMContentLoaded', () => {
    // ===== CONFIG =====
    const DOCTOR_PASSKEY = '1234';

    // ===== STATE MANAGEMENT =====
    const state = {
        users: JSON.parse(localStorage.getItem('clinicUsers')) || [],
        appointments: JSON.parse(localStorage.getItem('clinicAppointments')) || [],
        doctorSlots: JSON.parse(localStorage.getItem('clinicSlots')) || [],
        currentUser: JSON.parse(sessionStorage.getItem('currentUser')) || null,
    };

    // Initialize with default doctors if none exist
    if (state.users.filter(u => u.role === 'doctor').length === 0) {
        state.users.push({id: 1, name: 'Dr. Smith', email: 'smith@clinic.com', password: 'p', role: 'doctor', specialty: 'Cardiology'});
        state.users.push({id: 2, name: 'Dr. Jones', email: 'jones@clinic.com', password: 'p', role: 'doctor', specialty: 'Pediatrics'});
        localStorage.setItem('clinicUsers', JSON.stringify(state.users));
    }

    // ===== DOM ELEMENTS =====
    const views = {
        landing: document.getElementById('landing-view'),
        auth: document.getElementById('auth-view'),
        dashboard: document.getElementById('dashboard-view'),
    };
    const notification = document.getElementById('notification');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const navLoginBtn = document.getElementById('nav-login-btn');
    const closeAuthModalBtn = document.getElementById('close-auth-modal');
    const loginFormContainer = document.getElementById('login-form-container');
    const registerFormContainer = document.getElementById('register-form-container');
    const showRegisterLink = document.getElementById('show-register');
    const showLoginLink = document.getElementById('show-login');
    const logoutBtn = document.getElementById('logout-btn');
    const registerRoleSelect = document.getElementById('register-role');
    const doctorPasskeyInput = document.getElementById('doctor-passkey');
    const slotManagementForm = document.getElementById('slot-management-form');
    const publicSlotsList = document.getElementById('public-slots-list');
    const userGreeting = document.getElementById('user-greeting');
    const patientDashboard = document.getElementById('patient-dashboard');
    const patientAppointmentList = document.getElementById('patient-appointment-list');
    const patientBookingSlots = document.getElementById('patient-booking-slots');
    const doctorDashboard = document.getElementById('doctor-dashboard');
    const doctorSlotList = document.getElementById('doctor-slot-list');
    const doctorAppointmentRequests = document.getElementById('doctor-appointment-requests');


    // ===== HELPERS =====
    const saveState = () => {
        localStorage.setItem('clinicUsers', JSON.stringify(state.users));
        localStorage.setItem('clinicAppointments', JSON.stringify(state.appointments));
        localStorage.setItem('clinicSlots', JSON.stringify(state.doctorSlots));
        sessionStorage.setItem('currentUser', JSON.stringify(state.currentUser));
    };

    const showView = (viewName) => {
        Object.values(views).forEach(view => view.classList.remove('active'));
        if(views[viewName]) {
            if (viewName === 'auth') {
                views[viewName].classList.add('active');
            } else {
                views.auth.classList.remove('active');
                views[viewName].classList.add('active');
            }
        }
    };

    const showNotification = (message, type = 'success') => {
        notification.textContent = message;
        notification.className = `notification ${type} show`;
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    };

    // ===== RENDERING LOGIC =====
    const renderAvailableSlots = (containerElement) => {
        containerElement.innerHTML = '';
        const doctors = state.users.filter(u => u.role === 'doctor');
        
        let slotsAvailable = false;
        doctors.forEach(doc => {
            const availableSlots = state.doctorSlots.filter(slot => slot.doctorId === doc.id && !slot.isBooked);
            
            if (availableSlots.length > 0) {
                slotsAvailable = true;
                const card = document.createElement('div');
                card.className = 'doctor-slot-card';
                
                let slotsHTML = availableSlots
                    .sort((a, b) => new Date(a.time) - new Date(b.time))
                    .map(slot => `<button class="slot-time-btn" data-slot-id="${slot.id}">${new Date(slot.time).toLocaleString()}</button>`)
                    .join('');

                card.innerHTML = `
                    <div class="doctor-slot-card-header">
                        <h4>Dr. ${doc.name}</h4>
                        <p>${doc.specialty}</p>
                    </div>
                    <div class="doctor-available-slots">
                        ${slotsHTML}
                    </div>
                `;
                containerElement.appendChild(card);
            }
        });

        if (!slotsAvailable) {
            containerElement.innerHTML = '<p>There are no appointment slots available at this time. Please check back later.</p>';
        }
    };

    const renderDashboard = () => {
        if (!state.currentUser) {
            showView('landing');
            renderAvailableSlots(publicSlotsList);
            navLoginBtn.textContent = 'Login / Register';
            return;
        }
        
        navLoginBtn.textContent = 'Dashboard';
        userGreeting.textContent = `Welcome, ${state.currentUser.name}`;
        if (state.currentUser.role === 'patient') {
            patientDashboard.style.display = 'block';
            doctorDashboard.style.display = 'none';
            renderPatientDashboard();
        } else { // Doctor
            patientDashboard.style.display = 'none';
            doctorDashboard.style.display = 'block';
            renderDoctorDashboard();
        }
        showView('dashboard');
    };

    const renderPatientDashboard = () => {
        // Render existing appointments
        patientAppointmentList.innerHTML = '';
        const myAppointments = state.appointments.filter(a => a.patientId === state.currentUser.id).sort((a,b) => new Date(b.time) - new Date(a.time));
        if(myAppointments.length === 0) {
            patientAppointmentList.innerHTML = '<p>You have no upcoming or past appointments.</p>';
        } else {
            myAppointments.forEach(app => {
                const doctor = state.users.find(u => u.id === app.doctorId);
                const card = document.createElement('div');
                card.className = 'appointment-card';
                card.innerHTML = `
                    <div>
                        <p><strong>With:</strong> Dr. ${doctor.name}</p>
                        <p><strong>Time:</strong> ${new Date(app.time).toLocaleString()}</p>
                    </div>
                    <span class="status-badge status-${app.status}">${app.status}</span>
                `;
                patientAppointmentList.appendChild(card);
            });
        }
        // Render available slots for booking
        renderAvailableSlots(patientBookingSlots);
    };

    const renderDoctorDashboard = () => {
        renderDoctorSlotManager();
        renderDoctorAppointmentRequests();
    };

    const renderDoctorSlotManager = () => {
        doctorSlotList.innerHTML = '';
        const mySlots = state.doctorSlots
            .filter(slot => slot.doctorId === state.currentUser.id)
            .sort((a, b) => new Date(a.time) - new Date(b.time));

        if (mySlots.length === 0) {
            doctorSlotList.innerHTML = '<p>You have not added any availability slots.</p>';
            return;
        }

        mySlots.forEach(slot => {
            const item = document.createElement('div');
            item.className = `doctor-slot-item ${slot.isBooked ? 'booked' : ''}`;
            
            let patientInfo = 'Available';
            if (slot.isBooked) {
                const appointment = state.appointments.find(a => a.slotId === slot.id);
                if (appointment) {
                    const patient = state.users.find(u => u.id === appointment.patientId);
                    patientInfo = `Booked by ${patient.name}`;
                }
            }
            
            item.innerHTML = `
                <div class="slot-info">
                    <p><strong class="slot-time-display">${new Date(slot.time).toLocaleString()}</strong></p>
                    <p>${patientInfo}</p>
                </div>
                <div class="slot-actions">
                    ${!slot.isBooked ? `
                    <button class="icon-btn edit-slot-btn" data-slot-id="${slot.id}"><i class="fas fa-pencil-alt"></i></button>
                    <button class="icon-btn danger-btn delete-slot-btn" data-slot-id="${slot.id}"><i class="fas fa-trash"></i></button>
                    ` : ''}
                </div>
            `;
            doctorSlotList.appendChild(item);
        });
    };
    
    const renderDoctorAppointmentRequests = () => {
        doctorAppointmentRequests.innerHTML = '';
        const myPendingAppointments = state.appointments
            .filter(a => a.doctorId === state.currentUser.id && a.status === 'pending')
            .sort((a,b) => new Date(a.time) - new Date(b.time));

        if(myPendingAppointments.length === 0) {
            doctorAppointmentRequests.innerHTML = '<p>You have no pending appointment requests.</p>';
            return;
        }

        myPendingAppointments.forEach(app => {
            const patient = state.users.find(u => u.id === app.patientId);
            const card = document.createElement('div');
            card.className = 'appointment-card';
            card.innerHTML = `
                <div>
                    <p><strong>Patient:</strong> ${patient.name}</p>
                    <p><strong>Requested Time:</strong> ${new Date(app.time).toLocaleString()}</p>
                </div>
                <button class="btn success-btn confirm-booking-btn" data-appointment-id="${app.id}">Confirm</button>
            `;
            doctorAppointmentRequests.appendChild(card);
        });
    };

    // ===== EVENT LISTENERS =====
    navLoginBtn.addEventListener('click', () => {
        if (state.currentUser) showView('dashboard');
        else showView('auth');
    });
    closeAuthModalBtn.addEventListener('click', () => showView(state.currentUser ? 'dashboard' : 'landing'));
    showRegisterLink.addEventListener('click', (e) => {
        e.preventDefault();
        loginFormContainer.style.display = 'none';
        registerFormContainer.style.display = 'block';
    });
    showLoginLink.addEventListener('click', (e) => {
        e.preventDefault();
        registerFormContainer.style.display = 'none';
        loginFormContainer.style.display = 'block';
    });
    registerRoleSelect.addEventListener('change', () => {
        doctorPasskeyInput.classList.toggle('hidden', registerRoleSelect.value !== 'doctor');
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = state.users.find(u => u.email === loginForm['login-email'].value.trim() && u.password === loginForm['login-password'].value);
        if (user) {
            state.currentUser = user;
            saveState();
            loginForm.reset();
            renderDashboard();
        } else {
            showNotification('Invalid email or password.', 'error');
        }
    });

    registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = registerForm['register-name'].value.trim();
        const email = registerForm['register-email'].value.trim();
        const password = registerForm['register-password'].value;
        const role = registerForm['register-role'].value;
        const passkey = registerForm['doctor-passkey'].value;

        if (!name || !email || !password) return showNotification('Please fill all required fields.', 'error');
        if (state.users.some(u => u.email === email)) return showNotification('An account with this email already exists.', 'error');
        if (role === 'doctor' && passkey !== DOCTOR_PASSKEY) return showNotification('Invalid doctor passkey.', 'error');

        state.users.push({ id: Date.now(), name, email, password, role, specialty: 'General Medicine' });
        saveState();
        showNotification('Registration successful! Please log in.');
        registerForm.reset();
        doctorPasskeyInput.classList.add('hidden');
        showLoginLink.click();
    });
    
    logoutBtn.addEventListener('click', () => {
        state.currentUser = null;
        sessionStorage.removeItem('currentUser');
        showNotification('You have been logged out.');
        renderDashboard();
    });

    slotManagementForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const time = slotManagementForm['new-slot-time'].value;
        if (!time) return showNotification('Please select a valid time for the slot.', 'error');

        state.doctorSlots.push({ id: Date.now(), doctorId: state.currentUser.id, time, isBooked: false });
        saveState();
        renderDoctorSlotManager();
        slotManagementForm.reset();
        showNotification('New availability slot added!');
    });

    doctorSlotList.addEventListener('click', (e) => {
        const target = e.target.closest('button');
        if (!target) return;

        const slotId = parseInt(target.dataset.slotId);

        if (target.classList.contains('delete-slot-btn')) {
            state.doctorSlots = state.doctorSlots.filter(s => s.id !== slotId);
            saveState();
            renderDoctorSlotManager();
            showNotification('Slot has been removed.', 'success');
        }

        if (target.classList.contains('edit-slot-btn')) {
            const slotItem = target.closest('.doctor-slot-item');
            const slotInfo = slotItem.querySelector('.slot-info');
            const originalTime = state.doctorSlots.find(s => s.id === slotId).time;
            
            slotInfo.innerHTML = `
                <form class="slot-edit-form" data-slot-id="${slotId}">
                    <input type="datetime-local" value="${originalTime}">
                    <button type="submit" class="icon-btn success-btn"><i class="fas fa-check"></i></button>
                    <button type="button" class="icon-btn danger-btn cancel-edit-btn"><i class="fas fa-times"></i></button>
                </form>
            `;
        }

        if (target.classList.contains('cancel-edit-btn')) {
            renderDoctorSlotManager();
        }
    });

    doctorSlotList.addEventListener('submit', (e) => {
        if(e.target.classList.contains('slot-edit-form')) {
            e.preventDefault();
            const slotId = parseInt(e.target.dataset.slotId);
            const newTime = e.target.querySelector('input').value;
            const slot = state.doctorSlots.find(s => s.id === slotId);
            if (slot && newTime) {
                slot.time = newTime;
                saveState();
                renderDoctorSlotManager();
                showNotification('Slot time updated successfully!');
            }
        }
    });
    
    doctorAppointmentRequests.addEventListener('click', (e) => {
        const target = e.target.closest('.confirm-booking-btn');
        if (target) {
            const appointmentId = parseInt(target.dataset.appointmentId);
            const appointment = state.appointments.find(a => a.id === appointmentId);
            if (appointment) {
                appointment.status = 'confirmed';
                saveState();
                renderDoctorDashboard();
                showNotification('Appointment confirmed.');
            }
        }
    });

    const handleBooking = (e) => {
        const target = e.target.closest('.slot-time-btn');
        if (!target) return;
        
        if (!state.currentUser || state.currentUser.role !== 'patient') {
            showNotification('Please log in as a patient to book.', 'error');
            showView('auth');
            return;
        }

        const slotId = parseInt(target.dataset.slotId);
        const slotToBook = state.doctorSlots.find(s => s.id === slotId);

        if (slotToBook && !slotToBook.isBooked) {
            slotToBook.isBooked = true;
            state.appointments.push({
                id: Date.now(),
                slotId: slotToBook.id,
                patientId: state.currentUser.id,
                doctorId: slotToBook.doctorId,
                time: slotToBook.time,
                status: 'pending'
            });
            
            saveState();
            showNotification('Appointment requested! Awaiting doctor confirmation.');
            renderDashboard(); // Re-render everything
        } else {
            showNotification('This slot is no longer available.', 'error');
            renderAvailableSlots(publicSlotsList);
            if(state.currentUser) renderAvailableSlots(patientBookingSlots);
        }
    };

    publicSlotsList.addEventListener('click', handleBooking);
    patientBookingSlots.addEventListener('click', handleBooking);

    // ===== INITIALIZATION =====
    renderDashboard();
});
