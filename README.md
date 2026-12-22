# SehatKosh (सेहत कोष) - Accessible Health & Telemedicine Platform

> **"Connect With Us To Take Care of Your Health"**  
> *"Apni sehat ka dhyan rkhne ke liye hmse connect kre"*

An accessible, interactive Progressive Web App (PWA) tailored for users of all literacy levels across rural and urban India. Equipped with Multilingual Voice Assistance, Medical Report Scan AI, ABHA digital health records, and an emergency Mobile Medical Van with IVR calling.

---

## 🌟 Key New Features & Capabilities

### 1. 🌐 Multilingual Engine (English Default, Spoken Hindi, Punjabi, Tamil)
- **English First**: Loads in English by default.
- **Normal Spoken Hindi**: Written in everyday conversational language (bol-chal ki bhasha) without complex or archaic Sanskrit terms.
- **Punjabi (ਪੰਜਾਬੀ)** and **Tamil (தமிழ்)** fully integrated with real-time UI switching.
- **Language Switcher**: Dropdown in the header toolbar (`🇬🇧 English`, `🇮🇳 हिंदी`, `🇮🇳 ਪੰਜਾਬੀ`, `🇮🇳 தமிழ்`).

### 2. 📋 Report Scan AI (Medical Report Reader in Plain Language)
- Upload an image or PDF of a lab report (blood test, lipid profile, sugar test, or prescription).
- 3 built-in presets for instant demonstration:
  1. **Complete Blood Count (CBC)**: Explains low hemoglobin (anemia), symptoms, and iron-rich diet in plain language.
  2. **Blood Sugar & HbA1c**: Explains pre-diabetic elevation, walk requirements, and sugar management.
  3. **Lipid Profile (Cholesterol)**: Explains bad cholesterol (LDL), heart health, and dietary changes.
- **Listen Button**: Reads the plain-language clinical summary aloud via Text-to-Speech in the selected language.

### 3. 💳 ABHA (Ayushman Bharat Health Account) Wallet
- Login with:
  - **14-Digit ABHA ID** (e.g. `91-4092-8812-4509` with auto-hyphen formatting) OR
  - **10-Digit Mobile Number**.
- Official Government of India (National Health Authority / ABDM) style digital health card.
- Displays linked historical health records (past PHC consultations, diagnostic lab results, and CoWIN vaccine certificates).

### 4. 🚐 Mobile Medical Van & IVR Hotline (`9456678508`)
- **Official Demo Number**: `9456678508`.
- **Interactive IVR Simulator**:
  - Voice prompt: *"Welcome to SehatKosh Mobile Medical Van Helpline. Press 1 for Clinic Visit Appointment Booking. Press 2 for Emergency Medical Van Dispatch."*
  - **Press 1**: Village clinic schedule booking (Gram Rampur on Wednesday 10:00 AM).
  - **Press 2**: Dispatches Emergency Medical Van with **Live Simulated GPS Tracker**, route distance (3.2 km), ETA (11 minutes), paramedic contact, and onboard ICU equipment.

### 5. 🩺 Appointment Booking with SMS Alerts & Biometric Fingerprint
- Date & time slot selector for General Physician, Gynecologist, Pediatrician, and Ayush.
- **Aadhaar Fingerprint Biometric Scanner**: Interactive fingerprint sensor toggle for rural CSC / PHC counters.
- **Simulated SMS Alerts**: Audible SMS notification chime + instant SMS confirmation toast to patient's mobile number with a scheduled 2-hour reminder alert.

### 6. 📶 Offline Connectivity & Resilience
- **Service Worker (`sw.js`)**: Pre-caches static assets and offline shell.
- **IndexedDB (`js/offline-store.js`)**: Caches emergency first aid guides, offline appointments, and local ASHA contacts.
- **Interactive "Offline Mode Demo" button**: Instantly triggers offline mode without disabling WiFi.
- Active offline features:
  - Direct cellular dialing to `108` (Ambulance), `104` (Health), and `9456678508` (Medical Van).
  - Cached offline First-Aid guides (CPR, snakebite, severe bleeding, burns).
  - Offline ASHA worker directory.

### 7. 🩹 Zakham Scan AI & 📱 Video Teleconsultation
- Wound scanner with laser animation and presets (cut, burn, ulcer).
- Live video consultation simulator with Dr. Ananya Sharma (MBBS, MD), live timer, mute/camera controls, and slide-up digital prescription.

---

## 🚀 How to Run & Present

1. Simply double-click **`index.html`** or right-click and choose **"Open with Google Chrome" / "Open with Edge"**.
2. Or serve locally:
   ```bash
   python -m http.server 8000
   ```
   and visit `http://localhost:8000`.

---

## 🛠️ Technology Stack Architecture

- **Frontend**: HTML5, Tailwind CSS, Vanilla ES6+ Component Architecture, PWA Manifest (`manifest.json`).
- **Offline & Storage**: Service Worker (`sw.js`), IndexedDB (`js/offline-store.js`), LocalStorage.
- **Voice & Accessibility**: Web Speech API (`SpeechSynthesis` & `webkitSpeechRecognition`).
- **Multilingual**: Centralized i18n translation dictionary (`js/translations.js`).
- **Interoperability**: ABDM / ABHA FHIR R4 standard simulated data.
- **Telephony**: Interactive DTMF IVR simulator for demo number `9456678508`.
