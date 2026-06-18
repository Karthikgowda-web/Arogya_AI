# Arogya AI - Smart Mobile Health Companion

Arogya AI is a production-ready, full-stack (MERN) clinical assistant application designed to empower patients with automated medication tracking, real-time reminders, AI-driven prescription parsing, and multilingual accessibility. Built using Node.js, React, MongoDB, and Tailwind CSS, this platform showcases high-performance clinical utility with a clean, responsive interface.

---

## 🌟 Core Features

### 🌐 1. Multilingual Architecture
- **Global Localization**: Features a language picker in the UI supporting **English**, **Kannada (ಕನ್ನಡ)**, and **Hindi (हिंदी)**.
- **Model-Mapped Preferences**: User language selection updates are synchronized directly to user models in MongoDB, persisting preferences across login sessions.

### 🛡️ 2. Dynamic Clinical Features
- **Allergy Check & OCR Scan**: Parses scanned medical prescription documents and correlates extracted compounds against stored user allergies, instantly raising high-visibility warnings/alerts if conflict vectors exist.
- **Medication Adherence Ring**: Dynamically computes active dosage compliance metrics (e.g. 86% tracking rates) evaluated from real database states.
- **Real-Time Health Activity Analytics**: Uses database aggregation pipelines tracking active streak metrics, historical medication count logs, and scan counts.
- **jsPDF Health Summary Export**: Compiles dynamic PDF reports locally from native browser states containing active medication plans, medical history, and clinical statistics.

### ⏰ 3. Automated Communication Layer
- **background cron Worker**: A dedicated background cron routine running every minute (`* * * * *`) scans active schedules for due dosages.
- **Twilio SMS Alerts**: Dispatches SMS notification alerts to registered mobile phone numbers immediately when medications are due.
- **WebSockets / Socket.IO Integration**: Emits real-time push alerts to active client interfaces instantly.

### 🎙️ 4. Ask Arogya — Immersive Multi-Voice Assistant Feature
- **Immersive Interface**: Features a full-screen immersive interface equipped with real-time reactive waveform animations.
- **Multilingual Processing**: Dynamic Unicode script analysis for zero-toggle multilingual processing (supporting English, Kannada, and Hindi).
- **Context Mapping**: Seamless database context mapping for prescription timeline lookups.
- **Technical Stack**: Client-side integration of `window.speechSynthesis`, `window.webkitSpeechRecognition`, Framer Motion transitions, and backend LLM routing mechanisms.

---

## 📂 Project Architecture

```
Aarogya_AI/
├── backend/
│   ├── config/             # Database connection & configurations
│   ├── controllers/        # Express request controller endpoints
│   ├── models/             # Mongoose schemas (User, Medication, Reminder, History, etc.)
│   ├── routes/             # Express routing configurations
│   ├── services/           # Notification & knowledge base utility layers
│   ├── workers/            # node-cron background task scheduler
│   └── server.js           # Server application configuration
├── frontend/
│   ├── public/             # Static public assets (icons, manifest)
│   ├── src/
│   │   ├── components/     # Reusable React UI layouts & pages (Auth, Dashboard)
│   │   ├── i18n.js         # Multilingual configuration setup
│   │   └── App.jsx         # Client routing & main viewport layout
├── .gitignore              # Git ignore rules configuration
└── server.js               # Root entrypoint config loader
```

---

## ⚙️ Setup & Installation Instructions

### Prerequisites
- Node.js installed locally.
- MongoDB instance (local or Atlas cluster) connection string.
- Twilio API Credentials.

---

### Step 1: Clone and Configure Environment

Create a `.env` file in the project's root folder using the structure below:

```env
PORT=5000
MONGO_URI=mongodb+srv://your_username:your_password@cluster.mongodb.net/arogya_db
JWT_SECRET=your_super_secure_jwt_random_secret_key
TWILIO_ACCOUNT_SID=your_twilio_sid_token
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_assigned_twilio_phone_number

# AI Service Keys (Optional)
GROQ_API_KEY=your_groq_api_key
OPENAI_API_KEY=your_openai_api_key
GEMINI_API_KEY=your_gemini_api_key
```

---

### Step 2: Server Installation & Startup

Open your command line at the `/backend` folder:
```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Start the backend server directly
node server.js
```
The server will boot on `http://localhost:5000` (or your defined `PORT` value).

---

### Step 3: Frontend Installation & Startup

Open another command line window in the `/frontend` folder:
```bash
# Navigate to frontend directory
cd ../frontend

# Install dependencies
npm install

# Run the local Vite dev server
npm run dev
```
The client interface will run on `http://localhost:5173`.

---

## 💡 Production Design Considerations
- **Secure Authentication**: Includes JWT authorization flow with user password hashing handled by Mongoose pre-save hooks.
- **Graceful Failbacks**: Twilio SMS client operates on a mock-stub model in development modes when live credentials are empty, logging payloads safely to consoles instead of throwing system runtime exceptions.
- **Robust Environment Loaders**: Server paths are configured to automatically resolve the root `.env` settings directory regardless of the execution path.
