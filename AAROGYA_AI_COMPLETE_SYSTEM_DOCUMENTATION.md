# 🩺 Aarogya AI (Dr. Aarogya) — Complete System Architecture & Engineering Blueprint

> **Master System Documentation**  
> *A comprehensive, end-to-end technical analysis covering Frontend, Backend, Database, AI/ML Pipelines, Background Schedulers, Security Model, and Step-by-Step Construction Guide.*

---

## 📑 Table of Contents
1. [Executive Summary & Problem Statement](#1-executive-summary--problem-statement)
2. [High-Level Technical Architecture & System Topology](#2-high-level-technical-architecture--system-topology)
3. [Frontend Engineering Deep Dive (React 19 + Vite)](#3-frontend-engineering-deep-dive-react-19--vite)
4. [Backend Engineering Deep Dive (Node.js + Express.js)](#4-backend-engineering-deep-dive-nodejs--expressjs)
++++++++
5. [Database Architecture & Data Models (MongoDB Atlas)](#5-database-architecture--data-models-mongodb-atlas)
6. [AI, Vision, Speech & RAG Pipelines](#6-ai-vision-speech--rag-pipelines)
7. [Asynchronous Background Engines & Telephony Schedulers](#7-asynchronous-background-engines--telephony-schedulers)
8. [End-to-End System Workflows & Sequence Diagrams](#8-end-to-end-system-workflows--sequence-diagrams)
9. [Security, Privacy & Zero-Trust Access Control](#9-security-privacy--zero-trust-access-control)
10. [Step-by-Step Guide: How to Build This Project From Scratch](#10-step-by-step-guide-how-to-build-this-project-from-scratch)
11. [Deployment, Environment Configurations & Operations](#11-deployment-environment-configurations--operations)

---

## 1. Executive Summary & Problem Statement

### 1.1 The Clinical Crisis
In modern outpatient healthcare, **medication non-adherence** is a silent global epidemic. Clinical studies show that more than **50% of patients with chronic diseases** (hypertension, diabetes, coronary artery disease) fail to adhere to their prescribed medication schedules. In developing and multilingual countries like India, this crisis is exacerbated by:
- **Illegible Doctor Prescriptions**: Handwritten slips frequently result in patient misunderstanding, incorrect dosages, and missed timings.
- **Linguistic & Vernacular Barriers**: Diagnostic slips and instructions are printed or written in English/Latin, whereas millions of patients understand only regional Indian languages (*Kannada, Hindi, etc.*).
- **Complex Multidrug Regimens**: Elderly patients often consume 4 to 8 medications daily with varying frequencies (*1-0-1, b.i.d, before meals, after meals*).
- **Dangerous Drug Allergies & Interactions**: Prescriptions can inadvertently contain allergens or contraindicated drugs.
- **Caregiver Blind Spots**: Working family members have no real-time visibility into whether elderly parents or children have consumed their doses.

### 1.2 What Aarogya AI Does
**Aarogya AI** is a state-of-the-art, full-stack digital health companion that bridges these gaps through multimodal AI:
1. **AI Prescription OCR Scanner**: Ingests camera snapshots of handwritten doctor prescriptions, extracts medications, dosages, and frequencies using **Google Gemini Vision / Groq Vision**, and validates them against patient allergies.
2. **Automated Medication Scheduler**: Automatically parses Latin frequency codes (*e.g., 1-0-1, 0-0-1, b.i.d*) into discrete 24-hour time slots, rendering an interactive daily checklist.
3. **Multi-Channel Timely Alerts**: Dispatches synchronized real-time notifications via **WebSockets (Socket.io)**, carrier **SMS (Twilio)**, and push alerts.
4. **Vernacular Voice Assistant**: A voice-activated clinical triage assistant speaking fluent **Kannada**, **Hindi**, and **English**, rendering clean native scripts (ಕನ್ನಡ / हिंदी) and natural speech synthesis.
5. **Clinical Lab / Blood Report Analyzer**: Scans PDF/image diagnostic reports, extracts biomarkers (Hemoglobin, WBC, Platelets, Cholesterol), checks biological reference ranges, and explains metrics in supportive plain language.
6. **Drug-Drug Interaction & Allergy Interceptor**: Analyzes combinations of active drugs for severe pharmacological conflicts and raises immediate warning banners.
7. **Zero-Trust Family Caregiver Dashboard**: Enables primary users to manage multiple family dependents (parents, children) with isolated prescriptions, schedules, and medication records under secure cryptographic session scoping.

---

## 2. High-Level Technical Architecture & System Topology

Aarogya AI follows a modern, decoupled **Client-Server-Microservice-Cloud** architecture:

```mermaid
graph TB
    subgraph ClientLayer ["Client Layer (Browser / Mobile PWA)"]
        UI["React 19 SPA (Vite)"]
        VoiceAgent["Web Speech API / Audio Recorder"]
        Storage["LocalStorage (JWT & Offline Cache)"]
        SocketClient["Socket.io Client"]
    end

    subgraph GatewayLayer ["Application Gateway & Server Layer"]
        Express["Express.js Server (Node.js v22)"]
        AuthMiddleware["JWT Auth Guard (Bearer Token)"]
        TranslationMiddleware["Auto-Translation Middleware"]
        MulterStorage["Multer Disk/Memory Storage"]
        SocketServer["Socket.io WebSocket Server"]
    end

    subgraph BackgroundLayer ["Background Workers & Daemons"]
        CronHourly["Hourly Prescription Sweeper"]
        CronMinute["Every-Minute Due Dose Cron"]
        AdherenceCron["10-Min Non-Compliance Worker"]
        MidnightReset["00:00 Daily Status Reset"]
    end

    subgraph DataLayer ["Data & Storage Layer"]
        MongoDB[("MongoDB Atlas Cloud Database")]
        VectorStore[("Local Semantic Vector Store (BM25)")]
        UploadsDir["/uploads (Prescriptions / Audio)"]
    end

    subgraph AILayer ["External AI & Cloud Services"]
        GeminiVision["Google Gemini 1.5 Flash (OCR Vision)"]
        GeminiVoice["Google Gemini 2.5 Flash (Multilingual Voice)"]
        GroqWhisper["Groq Cloud Whisper-large-v3-turbo (STT)"]
        GroqLlama["Groq Cloud Llama-3.3-70b-versatile (Clinical LLM)"]
        TwilioSMS["Twilio Telephony Carrier SMS Gateway"]
    end

    UI -->|HTTPS REST API| Express
    UI <-->|WebSocket Bi-Directional Events| SocketServer
    Express --> AuthMiddleware
    AuthMiddleware --> TranslationMiddleware
    TranslationMiddleware --> MulterStorage

    Express --> MongoDB
    Express --> VectorStore
    Express --> GeminiVision
    Express --> GeminiVoice
    Express --> GroqWhisper
    Express --> GroqLlama

    CronHourly --> MongoDB
    CronHourly --> SocketServer
    CronMinute --> MongoDB
    CronMinute --> TwilioSMS
    CronMinute --> SocketServer
    AdherenceCron --> MongoDB
    AdherenceCron --> TwilioSMS
    MidnightReset --> MongoDB
```

### System Technology Stack Matrix

| Architectural Layer | Technologies Employed | Core Purpose |
|---|---|---|
| **Frontend Framework** | **React 19**, **Vite 8** | Ultra-fast client-side reactive rendering and modern bundle compilation. |
| **Styling & Animation** | **Tailwind CSS v4**, **Framer Motion**, Vanilla CSS | Responsive healthcare UX, micro-animations, glassmorphism, and color psychology. |
| **Icons & Visuals** | **Tabler Icons React**, **Lucide React** | Medical, diagnostic, and navigation iconography. |
| **Internationalization** | **i18next**, **react-i18next**, **i18next-browser-languagedetector** | Real-time multilingual switching (English, Hindi, Kannada). |
| **Network & Comms** | **Axios** (with centralized Bearer interceptors), **Socket.io-client** | REST API calls, automatic session expiry redirection, and real-time socket events. |
| **Client Document Export** | **jsPDF** | Client-side generation and export of medical summaries. |
| **Backend Runtime** | **Node.js (v22+)**, **Express.js (v5.x)** | Asynchronous HTTP REST API router, stream handling, and middleware pipeline. |
| **Database & ODM** | **MongoDB Atlas**, **Mongoose (v9.x)** | NoSQL document storage, schema enforcement, indexing, and pre-save bcrypt hooks. |
| **Real-Time WebSockets** | **Socket.io (v4.8+)** | Instant push notifications for medication reminders and allergy conflict alerts. |
| **Background Cron Tasks** | **node-cron (v4.2+)** | Minute-by-minute alert checking, 10-minute adherence audits, and midnight daily resets. |
| **Telephony Gateway** | **Twilio SDK (v6.x)** | E.164 phone verification, automated SMS dispatch for scheduled pill times and missed doses. |
| **Vision OCR Engine** | **Google Generative AI (`gemini-1.5-flash`)** | Reading handwritten doctor slips, extracting medicines, frequencies, and instructions. |
| **Speech-to-Text (STT)** | **Groq Cloud Whisper (`whisper-large-v3-turbo`)** | Sub-second audio transcription for voice symptom queries in regional accents. |
| **Clinical Reasoning LLM** | **Groq Cloud Llama 3.3 (`llama-3.3-70b-versatile`)** | Triage analysis, drug interaction checking, RAG-grounded health answering. |
| **Multilingual Voice Engine** | **Google Gemini (`gemini-2.5-flash`)** | Script-strict vernacular consultation (ಕನ್ನಡ, हिंदी, English) with DB context injection. |

---

## 3. Frontend Engineering Deep Dive (React 19 + Vite)

The frontend application (`/frontend`) is structured as a single-page progressive web application (PWA) with high performance and mobile-first responsiveness.

```
frontend/
├── index.html                  # HTML5 shell with PWA manifest links & viewport tags
├── vite.config.js              # Vite compiler configuration with Tailwind & React plugins
├── package.json                # Frontend package dependencies & build scripts
├── src/
│   ├── main.jsx                # React root mount with AppProvider & i18n initialization
│   ├── App.jsx                 # Master orchestration component, navigation & modal controller
│   ├── App.css                 # Custom layout styling & mobile viewport frame
│   ├── index.css               # Core design tokens, CSS variables, and Tailwind imports
│   ├── api.js                  # Centralized Axios instance with JWT interceptor & auto-logout
│   ├── config.js               # API URL & WebSocket endpoint resolution (Vite env aware)
│   ├── i18n.js                 # Tri-lingual resource bundle (en, hi, kn)
│   ├── context/
│   │   └── AppContext.jsx      # Global context for active profile (user vs. dependent)
│   ├── screens/
│   │   └── VoiceAssistantScreen.jsx # Full-screen vernacular voice consultation UI
│   └── components/
│       ├── Home.jsx            # Core dashboard (HealthScore ring, timeline, quick actions)
│       ├── AuthPage.jsx        # Dual-mode authentication (Login/Register with phone E.164)
│       ├── PrescriptionResultCard.jsx # Formatted display of OCR-extracted medications
│       ├── ScanUploadZone.jsx  # Drag-and-drop / camera capture upload container
│       ├── SymptomCheckerModal.jsx # Voice/text clinical triage modal
│       ├── BloodReportAnalyzer.jsx # Diagnostic lab report scanner & biomarker bounds visualizer
│       ├── DrugInteractionsModal.jsx # Drug-to-drug contraindication screener
│       ├── MedicationReminderModal.jsx # Per-pill SMS/Push channel activation modal
│       ├── MedsView.jsx        # Smart Medicine Cabinet inventory & supply tracker
│       ├── ActivityHistoryView.jsx # Chronological audit trail of scans & doses
│       ├── ProfileView.jsx     # Health Passport, PDF health export & dependent manager
│       ├── AskArogyaChat.jsx   # Interactive RAG-based AI chat window
│       ├── HealthTimelineItem.jsx # Collapsible historical prescription card
│       ├── LiveClock.jsx       # Real-time ticking clock component
│       ├── Header.jsx          # Top bar with greeting & dependent context tag
│       └── NativeVoiceAgent.jsx # Browser speech recognition fallback agent
```

### 3.1 Master Orchestrator: `App.jsx`
- **Authentication Guard**: Rehydrates JWT session from `localStorage` (`aarogya_token`). If no token exists, unauthenticated users are gated behind `AuthPage.jsx`.
- **Bottom Navigation**: Tab switcher supporting `home`, `scan`, `history`, `meds`, `voice`, and `profile`.
- **Dynamic Dependent Context Bar**: If a caregiver is actively managing a dependent profile (*e.g., "Father"*), a sticky high-contrast banner reminds the user: *"You are managing [Name]'s health dashboard remotely"*.
- **Offline Detection**: An `OfflineBanner` listens to `navigator.onLine` and alerts the patient when network connectivity is lost.
- **Global Modals**: Controls modal mount states for `SymptomCheckerModal`, `DrugInteractionsModal`, and `MedicationReminderModal`.

### 3.2 Secure Network Layer: `api.js`
All outbound HTTP requests pass through a centralized Axios interceptor:
```javascript
// Request Interceptor: Automatically attaches Bearer token to headers
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aarogya_token') || localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response Interceptor: Catches HTTP 401 Unauthorized and flushes stale sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('aarogya_token');
      localStorage.removeItem('aarogya_user');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);
```

### 3.3 Core UI Components & Capabilities
1. **Health Score Visualizer (`HealthScoreRing` in `Home.jsx`)**: An animated circular SVG ring displaying an adherence score (0-100) computed from taken vs. missed doses, motivating chronic care patients.
2. **Caregiver Profile Switcher**: Caregivers can toggle between their personal dashboard and multiple dependent profiles (*Mother, Father, Child*) with a single click. The active profile context changes the data scope for all queries.
3. **Prescription Decoder (`PrescriptionResultCard.jsx`)**: Renders extracted doctor details, diagnosis, medication cards, dosages, frequencies, and a primary action button: *"Schedule This Prescription"*.
4. **Blood Report Analyzer (`BloodReportAnalyzer.jsx`)**: Visualizes biomarkers with status badges (`Normal` = green pill, `Warning` = amber pill, `Critical` = red alert) alongside plain-language medical translations.
5. **Medicine Cabinet (`MedsView.jsx`)**: Calculates daily dose consumption rates and dynamically projects the remaining supply in days, notifying users before pills run out.

---

## 4. Backend Engineering Deep Dive (Node.js + Express.js)

The backend (`/backend`) is built on **Node.js (v22+)** and **Express.js (v5.x)**, hosting 17 dedicated REST routes, a WebSocket server, and automated cron background workers.

```
backend/
├── server.js                   # Main application entry point & WebSocket bootstrap
├── package.json                # Dependencies, start scripts, and metadata
├── config/
│   └── db.js                   # Mongoose connection with retry logic
├── middleware/
│   ├── auth.js                 # JWT verification middleware (req.user population)
│   └── translation.js          # Automatic request/response translation interceptor
├── controllers/
│   └── authController.js       # Register and Login business logic with bcrypt
├── models/
│   ├── User.js                 # User schema, Health Passport, dependents & metrics
│   ├── Prescription.js         # Scanned doctor prescriptions & medicine lists
│   ├── Reminder.js             # Discrete scheduled dose slots & alert times
│   ├── Notification.js         # In-app push notifications & allergy warnings
│   ├── History.js              # Historical audit trail of scans & checks
│   ├── Encounter.js            # Voice symptom triage sessions
│   ├── Medication.js           # Supplementary medication inventory schema
│   └── Patient.js              # Multi-patient profile schema
├── routes/
│   ├── auth.js                 # POST /api/auth/register, POST /api/auth/login
│   ├── ocr.js                  # POST /api/ocr (Prescription Vision Extraction)
│   ├── reminders.js            # POST /bulk-schedule, POST /check, GET /today, POST /activate
│   ├── symptoms.js             # POST /voice-analyze (Whisper), POST /analyze-text (RAG)
│   ├── bloodReport.js          # POST /api/blood-report/analyze (Gemini Biomarker Parser)
│   ├── interactions.js         # POST /api/interactions/check (Drug Interaction Screener)
│   ├── chat.js                 # POST /api/chat/ask-arogya (RAG Clinical Answering)
│   ├── geminiVoice.js          # POST /api/voice/chat (Vernacular Voice Assistant)
│   ├── vapiWebhook.js          # POST /api/voice/vapi-webhook (Telephony Voice AI Webhook)
│   ├── user.js                 # GET /profile, PATCH /profile/update, POST /dependents, GET /stats
│   ├── prescriptions.js        # GET /api/prescriptions/active, GET /:id
│   ├── notifications.js        # GET /api/notifications, PATCH /:id/read
│   ├── activity.js             # GET /api/activity (History logs)
│   ├── translate.js            # POST /api/translate (Text translation)
│   ├── translateAll.js         # POST /api/translate-all (Batch string translation)
│   ├── appLocalization.js      # POST /api/app-localization/translate (UI dictionary translation)
│   └── api.js                  # Legacy/diagnostic symptom and transcription routes
├── services/
│   ├── reminderScheduler.js    # Hourly & minute-level medication cron engine
│   ├── adherenceScheduler.js   # 10-minute missed-dose auditor & midnight reset
│   ├── knowledgeStore.js       # BM25-lite semantic search over clinical PDF index
│   └── notificationService.js  # SMS alert dispatcher wrapper
├── workers/
│   └── reminderCron.js         # Secondary cron worker for scheduled dose notifications
├── utils/
│   └── smsGateway.js           # Twilio SMS dispatch helper with dev-mode fallback
└── data/
    ├── vector_store.json       # Pre-indexed clinical guidelines and normal lab values
    ├── coding_guidelines.pdf   # Clinical guideline document
    ├── lab_ranges.pdf          # Reference medical laboratory range tables
    └── normal-lab-values.pdf   # Laboratory reference data
```

### 4.1 Server Initialization (`server.js`)
1. **Express & HTTP Server**: Attaches Express to native Node.js `http.createServer(app)`.
2. **CORS Security**: Strictly whitelists `localhost` development ports and production Vercel cloud domains (`*.vercel.app`).
3. **Payload Limits**: Supports up to 10MB JSON and URL-encoded bodies to comfortably accommodate base64 documents.
4. **WebSocket Server**: Initializes `socket.io` and injects `io` into `app.set('io', io)` so any route can broadcast real-time alerts.
5. **Background Daemons**: Starts `startReminderScheduler(io)`, mounts `workers/reminderCron`, and activates `adherenceScheduler`.

### 4.2 Comprehensive REST API Route Catalog

| Method | Endpoint Path | Auth Guard | Core Responsibility |
|---|---|:---:|---|
| `POST` | `/api/auth/register` | ❌ Public | Validates E.164 phone number, verifies unique email, hashes password with bcrypt, creates `User`, returns signed 7-day JWT. |
| `POST` | `/api/auth/login` | ❌ Public | Validates credentials against hashed DB password, signs and returns JWT token + user profile. |
| `POST` | `/api/ocr` | ✅ `protect` | Ingests prescription image via Multer, forwards to `gemini-1.5-flash`, saves `Prescription`, performs instant **allergy cross-check**, emits Socket.io alert on match. |
| `POST` | `/api/reminders/bulk-schedule` | ✅ `protect` | Parses extracted medicine frequencies, removes stale pending slots, creates time-stamped `Reminder` records, writes to `History`. |
| `POST` | `/api/reminders/check` | ✅ `protect` | Marks a dose as `'taken'`, verifies user or dependent ownership, writes timestamped log to `History`. |
| `GET` | `/api/reminders/today` | ✅ `protect` | Fetches today's scheduled pills for the active user/dependent, sorted chronologically. |
| `POST` | `/api/reminders/activate` | ✅ `protect` | Sets specific alert times (e.g., `21:00`), enables carrier SMS or Web push channels, stores target phone number. |
| `POST` | `/api/symptoms/voice-analyze` | ❌ Public | Ingests spoken audio (`.mp3`/`.wav`), transcribes via **Groq Whisper**, passes transcript to **Llama 3.3-70b** for triage (Condition, Urgency, Care Steps). |
| `POST` | `/api/symptoms/analyze-text` | ❌ Public | RAG-assisted symptom triage querying `knowledgeStore` BM25 index + Llama 3.3-70b. |
| `POST` | `/api/blood-report/analyze` | ❌ Public | Sends lab report image/PDF to **Gemini 2.5 Flash**, extracts biomarkers (Hemoglobin, WBC, etc.), validates ranges, returns plain-English summary. |
| `POST` | `/api/interactions/check` | ❌ Public | Evaluates multi-drug lists via **Llama 3.3-70b** for dangerous drug-drug interactions, severe side-effect overlaps, and food contraindications. |
| `POST` | `/api/chat/ask-arogya` | ❌ Public | Semantic RAG health chat assistant retrieving top context chunks from `knowledgeStore` and answering with clinical grounding. |
| `POST` | `/api/voice/chat` | ❌ Public | Vernacular conversational voice agent (**Gemini 2.5 Flash**) with injected DB user context (active meds, recent biomarkers) and strict native script enforcement (ಕನ್ನಡ / हिंदी). |
| `POST` | `/api/voice/vapi-webhook` | ❌ Public | Webhook for dynamic AI phone calls, dynamically providing user name and prescription context to the telephony agent. |
| `GET` | `/api/user/profile` | ✅ `protect` | Retrieves the authenticated user's complete profile, Health Passport, metrics, and dependents. |
| `PATCH`| `/api/user/profile/update` | ✅ `protect` | Deep-merges partial updates into user subdocuments (allergies, blood group, preferences). |
| `POST` | `/api/user/dependents` | ✅ `protect` | Appends a new family dependent (name, relation, blood group, allergies) under the authenticated caregiver profile. |
| `GET` | `/api/user/stats` | ✅ `protect` | Aggregates live database counts: total scans, lab reports count, day streaks, and taken medications. |
| `GET` | `/api/user/profile/export` | ✅ `protect` | Streams user medical history and Health Passport as an exportable PDF document. |
| `GET` | `/api/prescriptions/active` | ✅ `protect` | Fetches current prescription and calculates inventory capacity and days of supply remaining. |
| `GET` | `/api/notifications` | ✅ `protect` | Retrieves unread system alerts, reminders, and allergy notifications. |
| `POST` | `/api/app-localization/translate` | ❌ Public | Uses a Groq LLM fallback cascade (`llama-3.3-70b` -> `llama-3.1-8b` -> `llama3-8b`) to translate frontend UI dictionaries. |

---

## 5. Database Architecture & Data Models (MongoDB Atlas)

Aarogya AI uses **MongoDB Atlas** with **Mongoose (v9.x)** for schema validation, relational referencing, and automated timestamp tracking.

```mermaid
erDiagram
    USER ||--o{ PRESCRIPTION : "owns"
    USER ||--o{ REMINDER : "has scheduled"
    USER ||--o{ NOTIFICATION : "receives"
    USER ||--o{ HISTORY : "logs"
    USER ||--o{ DEPENDENT : "manages"
    DEPENDENT ||--o{ PRESCRIPTION : "assigned"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string phoneNumber
        string password
        object healthPassport
        object metrics
        object preferences
        array dependents
        date createdAt
    }

    DEPENDENT {
        ObjectId _id PK
        string name
        string relation
        string bloodGroup
        array allergies
        array prescriptions FK
    }

    PRESCRIPTION {
        ObjectId _id PK
        ObjectId userId FK
        string doctorName
        string doctorDetails
        string diagnosis
        string summarySentence
        array medications
        object rawOcrResult
        string imageUrl
        date createdAt
    }

    REMINDER {
        ObjectId _id PK
        ObjectId userId FK
        string medicationName
        string dosage
        string timeString
        int hourTarget
        string status
        string alertTime
        boolean isPushActive
        boolean isSmsActive
        string phoneNumber
        date createdAt
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId recipientId FK
        ObjectId profileContextId FK
        string type
        string title
        string message
        boolean isRead
        date createdAt
    }

    HISTORY {
        ObjectId _id PK
        ObjectId userId FK
        string logType
        string title
        string metaDetails
        array extractedItems
        date exactTimestamp
    }
```

### 5.1 Deep Schema Analysis

#### 1. `User` Model (`models/User.js`)
- `name`: Full name of primary user.
- `email`: Unique, lowercase, validated email index.
- `phoneNumber`: Formatted strictly according to **E.164** standards (`/^\+?[1-9]\d{1,14}$/`) for reliable Twilio SMS delivery.
- `password`: Bcrypt-hashed string, configured with `select: false` to ensure passwords are never leaked during normal queries.
- `healthPassport`: Subdocument holding `bloodGroup`, `age`, `weight`, `allergies`, and `activeCondition`.
- `metrics`: Tracks `totalScans`, `adherenceRate` (0-100%), `dayStreak`, and `weeklyStreak` (array of 7 Mon-Sun boolean flags).
- `preferences`: User settings for `language` (`'en'`, `'kn'`, `'hi'`), `medicationReminders` (boolean), `smsReminders` (boolean), and `darkMode`.
- `dependents`: Embedded array of subdocuments containing dependent `name`, `relation`, `bloodGroup`, `allergies`, and an array of referenced `Prescription` IDs.
- **Pre-save hook**: Automatically checks `this.isModified('password')` and applies `bcrypt.hash(password, 10)` before persisting.

#### 2. `Prescription` Model (`models/Prescription.js`)
- `userId`: Refers to `User`.
- `doctorName` & `doctorDetails`: Doctor credentials, clinic name, registration details.
- `diagnosis`: Detected clinical diagnosis (*e.g., "Acute Bronchitis"*).
- `medications`: Array of structured medicine objects containing:
  - `name`: Generic or brand name (*e.g., "Amoxicillin 500mg"*).
  - `dosage`: Dose quantity (*e.g., "1 capsule"*).
  - `frequency`: Frequency string (*e.g., "1-0-1", "Twice daily after food"*).
  - `duration`: Length of course (*e.g., "5 days"*).
  - `instruction`: Usage instruction (*e.g., "Take after meals"*).
  - `status`: Compliance flag (`'Pending'`, `'Taken'`, `'Missed'`).
- `rawOcrResult`: Unmodified JSON payload returned by the AI vision model for historical auditability.

#### 3. `Reminder` Model (`models/Reminder.js`)
- `userId`: ObjectId linking to user or dependent.
- `medicationName`: Target medicine.
- `dosage`: Specific dosage for the slot.
- `timeString`: Formatted display time (*e.g., "08:00 AM", "01:00 PM", "08:00 PM"*).
- `hourTarget`: 24-hour integer (`0` to `23`) for deterministic cron matching.
- `alertTime`: 24-hour clock string (*e.g., "20:00"*) matching minute-cron evaluations.
- `channels`: `isPushActive`, `isSmsActive`, and target `phoneNumber`.
- `status`: Current state (`'pending'`, `'active'`, `'taken'`, `'missed'`).

#### 4. `History` Model (`models/History.js`)
- `userId`: Owner of the log.
- `logType`: Strict enumeration: `'medication_taken'` or `'prescription_scanned'`.
- `title`: Short event description (*e.g., "Prescription Scan", "Metformin 500mg"*).
- `metaDetails`: Contextual data (*e.g., "Extracted 3 medications", "Scheduled for 08:00 AM"*).
- `extractedItems`: Array storing individual drug names, dosages, and frequencies at the moment of scanning.
- `exactTimestamp`: Immutable ISO date when the event occurred.

#### 5. `Notification` Model (`models/Notification.js`)
- `userId` & `recipientId`: References for recipient routing.
- `profileContextId`: Null for primary user; populated with Dependent ObjectId if an alert belongs to a family member.
- `type`: Category (*e.g., `'allergy_alert'`, `'medication_reminder'`, `'compliance_warning'`*).
- `title` & `message`: Content rendered in the UI notification tray.
- `isRead`: Boolean indicating acknowledgement.

---

## 6. AI, Vision, Speech & RAG Pipelines

Aarogya AI incorporates a multimodal AI stack to handle vision, speech, reasoning, and context retrieval:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            AAROGYA AI ENGINE STACK                           │
├─────────────────────┬──────────────────────────┬─────────────────────────────┤
│      CAPABILITY     │         AI MODEL         │           PURPOSE           │
├─────────────────────┼──────────────────────────┼─────────────────────────────┤
│ Vision OCR          │ Google Gemini 1.5 Flash  │ Decrypting handwritten rx   │
│ Speech-to-Text      │ Groq Whisper-large-v3    │ Sub-second voice symptom STT│
│ Clinical Triage     │ Groq Llama 3.3-70b       │ Diagnosis & urgency triage  │
│ Interaction Checker │ Groq Llama 3.3-70b       │ Drug-drug contraindications │
│ Vernacular Voice    │ Google Gemini 2.5 Flash  │ Native script voice dialog  │
│ Telephony AI Agent  │ OpenAI GPT-4o-mini (Vapi)│ Inbound/Outbound voice calls│
│ RAG Semantic Store  │ BM25-lite In-Memory      │ Clinical reference querying │
└─────────────────────┴──────────────────────────┴─────────────────────────────┘
```

### 6.1 Vision OCR Prescription Decoding Pipeline
1. **Image Ingestion**: The user captures or uploads a photo through `ScanUploadZone.jsx`.
2. **Multipart Forwarding**: Multer saves the image to `/uploads` or memory buffer.
3. **Base64 Transformation**: The image is base64-encoded into a Gemini inline data part (`image/jpeg` or `image/png`).
4. **Structured JSON Extraction**: The model is prompted with a strict JSON-only system instruction:
   ```json
   [
     {
       "name": "Medication Name",
       "dosage": "500mg",
       "frequency": "Twice a day",
       "duration": "5 days",
       "instructions": "Take after meals"
     }
   ]
   ```
5. **Post-Processing & Allergy Conflict Matching**:
   - The backend checks the target profile's recorded allergies (`user.healthPassport.allergies` or `dependent.allergies`).
   - If an extracted drug (*e.g., "Amoxicillin"*) matches a recorded allergy token (*e.g., "penicillin"* or *"amoxicillin"*), an immediate `allergy_alert` is saved to `Notification` and broadcast over Socket.io.
6. **Persistence**: The extracted prescription is saved into MongoDB and linked to the active profile.

### 6.2 Multilingual Vernacular Voice Engine (`geminiVoice.js`)
A major innovation in Aarogya AI is its vernacular natural language processor:
- **Zero-Latency Language Switching**: Automatically detects whether the user is speaking English, Hindi, Kannada, or hybrid vernaculars (*Kanglish* or *Hinglish*).
- **Strict Native Script Rule**: If Kannada or Kanglish is spoken, the AI outputs strictly in **Kannada script (ಕನ್ನಡ)**. If Hindi or Hinglish is spoken, it outputs in **Devanagari script (हिंदी)**.
- **Metric Transliteration**: English dosage units like *"500mg"* are phonetically transliterated into native scripts (*e.g., "500 ಎಂಜಿ" in Kannada, "500 एमजी" in Hindi*) to prevent browser speech synthesis engines from glitching or switching to English accents mid-sentence.
- **Live Database Injection**: The route fetches the patient's active prescriptions and most recent blood report biomarkers from MongoDB, injecting them into the system prompt:
  ```
  User Prescriptions: [Medication: Metformin 500mg, Timing: 08:00 AM]
  Extracted Biomarkers: [Hemoglobin: 14.2 g/dL, Cholesterol: 180 mg/dL]
  ```
  This allows the voice assistant to answer contextual queries like *"Can I take my medicine now?"* or *"What did my blood report say?"* with personal clinical grounding.

### 6.3 Retrieval-Augmented Generation (RAG) & Knowledge Store
- **File Assets**: Reference clinical documents (`coding_guidelines.pdf`, `lab_ranges.pdf`, `normal-lab-values.pdf`) are chunked and cataloged in `data/vector_store.json`.
- **BM25-Lite Matching (`knowledgeStore.js`)**: An in-memory scoring algorithm tokenizes incoming user queries, strips stop words, computes word frequency and exact phrase weighting, and extracts the top 3 most relevant clinical chunks.
- **Grounded Chat**: In `/api/chat/ask-arogya` and `/api/symptoms/analyze-text`, these retrieved guidelines are injected as clinical boundaries, preventing the LLM from hallucinating unsafe dosages.

---

## 7. Asynchronous Background Engines & Telephony Schedulers

A critical requirement of an automated medication companion is running autonomous cron daemons that operate independently of active browser sessions.

```mermaid
flowchart TD
    subgraph MinuteCron ["Every-Minute Dose Alert Daemon (* * * * *)"]
        Tick1[Current Clock Time HH:mm] --> QueryReminders[Query Reminder where alertTime == HH:mm and status == 'active']
        QueryReminders --> Found{Reminders Found?}
        Found -- Yes --> LoopReminders[Loop Each Due Reminder]
        LoopReminders --> EmitWS[Emit Socket.io 'push-notification']
        LoopReminders --> CheckSMS{isSmsActive == true?}
        CheckSMS -- Yes --> FetchPhone[Resolve User / Dependent Phone Number]
        FetchPhone --> TwilioCall[Dispatch Twilio Carrier SMS]
        CheckSMS -- No --> SkipSMS[Skip SMS]
    end

    subgraph HourlyCron ["Hourly Prescription Sweeper Daemon (0 * * * *)"]
        Tick2[Current Hour 0-23] --> FetchRx[Scan Active Prescriptions]
        FetchRx --> CheckExpiry{Date <= Expiration Date?}
        CheckExpiry -- Yes --> MapHours[Convert Frequency 1-0-1 to Target Hours]
        MapHours --> HourMatch{Current Hour Matches Target?}
        HourMatch -- Yes --> EmitHourlyWS[Emit 'medication-reminder' WebSocket Event]
    end

    subgraph AdherenceCronEngine ["Adherence & Reset Daemons"]
        Tick3[Every 10 Minutes */10 * * * *] --> CheckOverdue[Find Pending Doses where time < currentTime]
        CheckOverdue --> MarkMissed[Update Status to 'Missed']
        MarkMissed --> AlertCaregiver[Send Missed Dose SMS to Caregiver]

        Tick4[Midnight 00:00 Daily 0 0 * * *] --> ResetAll[Reset All Prescription Medication Statuses to 'Pending']
    end
```

### 7.1 Minute-by-Minute Dose Alert Cron (`services/reminderScheduler.js`)
- Runs every minute: `cron.schedule('* * * * *')`.
- Obtains current time formatted as `HH:mm` (e.g., `"08:00"`).
- Queries `Reminder.find({ alertTime: currentClock, status: 'active' })`.
- For every matching document:
  1. Emits a WebSocket payload to all connected clients:
     ```json
     {
       "medicationName": "Glimepiride 1mg",
       "dosage": "Before lunch",
       "alertTime": "13:00",
       "message": "🔔 Time to take your Glimepiride 1mg (Before lunch)."
     }
     ```
  2. Resolves the verified phone number from the linked `User` profile or `Reminder` document.
  3. If `isSmsActive` is `true`, dispatches a Twilio SMS:
     ```text
     [Aarogya AI] 💊 Medication Alert
     Time: 13:00
     Medicine: Glimepiride 1mg — Before lunch
     Stay healthy! Reply STOP to unsubscribe.
     ```

### 7.2 10-Minute Adherence Audit Daemon (`services/adherenceScheduler.js`)
- Scans user and dependent prescriptions every 10 minutes.
- If a medication scheduled time has passed and its status remains `'Pending'`, the system automatically updates the status to `'Missed'`.
- Dispatches a missed-dose warning SMS to the user or designated caregiver, closing the compliance loop.

### 7.3 Midnight Status Reset Trigger (`resetStatusMidnight`)
- Executes at `00:00` every night (`cron.schedule('0 0 * * *')`).
- Automatically resets all daily prescription medication compliance statuses back to `'Pending'` and updates `lastCheckedDate` to the new day, preparing the user's checklist for the upcoming morning.

---

## 8. End-to-End System Workflows & Sequence Diagrams

### 8.1 Prescription Ingestion & Schedule Generation Flow

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient / Caregiver
    participant FE as React Frontend (Vite)
    participant BE as Express Backend
    participant Gemini as Google Gemini 1.5 Flash
    participant DB as MongoDB Atlas
    participant WS as Socket.io Server

    Patient->>FE: Selects photo of prescription
    FE->>BE: POST /api/ocr (multipart/form-data + JWT Bearer)
    Note over BE: Verify JWT via protect middleware
    BE->>Gemini: Sends image base64 + structured JSON extraction prompt
    Gemini-->>BE: Returns extracted medications array
    BE->>DB: Saves new Prescription document
    BE->>DB: Checks active allergies in Health Passport
    alt Allergy Conflict Detected
        BE->>DB: Creates Notification (allergy_alert)
        BE->>WS: Broadcasts 'new_notification'
        WS-->>FE: Displays animated red warning banner
    end
    BE-->>FE: Responds with saved prescription details
    FE->>Patient: Displays PrescriptionResultCard with medicines
    Patient->>FE: Clicks "Schedule This Prescription"
    FE->>BE: POST /api/reminders/bulk-schedule
    BE->>DB: Clears old pending slots & inserts new discrete Reminder slots
    BE->>DB: Creates History audit log ('prescription_scanned')
    BE-->>FE: Confirms scheduling success
    FE->>Patient: Redirects to Home with updated daily checklist
```

### 8.2 Real-Time Reminder & Adherence Confirmation Flow

```mermaid
sequenceDiagram
    autonumber
    participant Cron as node-cron Minute Daemon
    participant DB as MongoDB Atlas
    participant WS as Socket.io Server
    participant Twilio as Twilio Carrier Gateway
    actor Patient as Patient
    participant FE as React Frontend

    Cron->>DB: Queries Reminder where alertTime == currentMinute and status == 'active'
    DB-->>Cron: Returns due dose records
    par Real-Time Delivery
        Cron->>WS: Emits 'push-notification' payload
        WS-->>FE: Triggers audio chime & toast alert
    and SMS Carrier Delivery
        Cron->>Twilio: sendSMS(to, medicationAlertBody)
        Twilio-->>Patient: Dispatches SMS text message to cell phone
    end
    Patient->>FE: Taps checkmark icon next to medication
    FE->>FE: Optimistically marks dose as 'taken'
    FE->>BE: POST /api/reminders/check { reminderId }
    BE->>DB: Updates Reminder status to 'taken'
    BE->>DB: Creates History entry ('medication_taken')
    BE-->>FE: Confirms status update
    FE->>Patient: Adherence score ring animates upwards
```

---

## 9. Security, Privacy & Zero-Trust Access Control

Healthcare applications handle sensitive Protected Health Information (PHI). Aarogya AI implements a layered security model:

```
┌─────────────────────────────────────────────────────────────┐
│                 AAROGYA AI SECURITY MATRIX                  │
├──────────────────────┬──────────────────────────────────────┤
│ Authentication       │ Stateless HMAC-SHA256 Signed JWTs    │
│ Password Security    │ Salted bcrypt rounds (10 iterations) │
│ Database Isolation   │ Scoped user queries (req.user.id)    │
│ Caregiver Scoping    │ Cryptographic dependent array match  │
│ Transport Security   │ TLS 1.3 / HTTPS encryption in flight │
│ Secret Sanitization  │ .gitignore + strict env isolation    │
│ Input Validation     │ E.164 phone regex & strict schemas   │
└──────────────────────┴──────────────────────────────────────┘
```

1. **Stateless JWT Authorization**:
   - Access tokens are cryptographically signed using a server-side secret (`JWT_SECRET`) and expire after 7 days.
   - Handled uniformly via `backend/middleware/auth.js`:
     ```javascript
     const decoded = jwt.verify(token, process.env.JWT_SECRET);
     req.user = await User.findById(decoded.id).select('-password');
     ```
2. **Horizontal Privilege Escalation Prevention (IDOR)**:
   - Users cannot access, modify, or delete records belonging to other users by spoofing query parameters. Every controller scopes queries directly against `req.user.id`.
3. **Caregiver Dependent Access Verification**:
   - To view or modify a dependent's records, the backend strictly verifies that the requested `dependentId` exists within the authenticated user's `dependents` subdocument array:
     ```javascript
     const isDependentOwner = user.dependents.some(
       dep => dep._id.toString() === requestedId.toString()
     );
     if (!isOwner && !isDependentOwner) {
       return res.status(403).json({ error: 'Access denied: not your profile.' });
     }
     ```
4. **Credential Isolation**:
   - The `User` model defines `password: { type: String, select: false }`. Even if a user document is queried, the hashed password string is excluded by default.
5. **Phone Number Sanitization**:
   - Phone inputs are validated against the international **E.164** standard (`/^\+?[1-9]\d{1,14}$/`) preventing carrier injection and invalid Twilio dispatches.

---

## 10. Step-by-Step Guide: How to Build This Project From Scratch

This blueprint outlines the exact steps to recreate Aarogya AI from an empty directory:

### Step 1: Initialize Workspace & Repositories
```bash
# Create root project directory
mkdir Aarogya_AI && cd Aarogya_AI

# Initialize package.json at root
npm init -y
```

### Step 2: Build the Backend Service
```bash
# Create backend directory
mkdir backend && cd backend
npm init -y

# Install core production dependencies
npm install express cors dotenv mongoose jsonwebtoken bcryptjs multer socket.io node-cron twilio axios @google/generative-ai groq-sdk openai pdf-parse
```

Create `backend/server.js`:
- Configure Express with CORS, JSON body parsers (10MB limit).
- Connect to MongoDB Atlas via Mongoose.
- Initialize HTTP Server and Socket.io.
- Mount routers (`auth`, `ocr`, `reminders`, `symptoms`, `bloodReport`, `interactions`, `chat`, `user`, etc.).
- Start `reminderScheduler` and adherence cron workers.

Create `backend/models/`:
- `User.js`: User schema with embedded `dependents`, `healthPassport`, `metrics`, and pre-save bcrypt hook.
- `Prescription.js`: Prescription schema with medications array and raw OCR result.
- `Reminder.js`: Reminder schema with `hourTarget`, `alertTime`, and alert channel flags.
- `Notification.js` & `History.js`: System alert and audit logging schemas.

Create `backend/routes/`:
- `ocr.js`: Implement Multer disk storage and Google Gemini 1.5 Flash vision integration.
- `reminders.js`: Implement `/bulk-schedule`, `/activate`, `/check`, and `/today`.
- `symptoms.js`: Implement `/voice-analyze` with Groq Whisper and Llama 3.3.
- `geminiVoice.js`: Implement context-aware vernacular dialogue with Kannada and Hindi script rules.

### Step 3: Build the Frontend Client
```bash
# From workspace root, create Vite React app
npm create vite@latest frontend -- --template react
cd frontend

# Install UI and utility dependencies
npm install @tabler/icons-react lucide-react framer-motion axios socket.io-client i18next react-i18next i18next-browser-languagedetector jspdf

# Install Tailwind CSS
npm install -D tailwindcss @tailwindcss/vite postcss autoprefixer
```

Configure Frontend:
- Update `vite.config.js` to include `@tailwindcss/vite` and `@vitejs/plugin-react`.
- Create `src/api.js` with Axios Bearer token request interceptor and 401 response interceptor.
- Create `src/context/AppContext.jsx` for active profile state management.
- Create `src/i18n.js` with English, Kannada, and Hindi resource bundles.
- Build components: `Home.jsx`, `PrescriptionResultCard.jsx`, `ScanUploadZone.jsx`, `BloodReportAnalyzer.jsx`, `MedsView.jsx`, `ActivityHistoryView.jsx`, `ProfileView.jsx`, and `VoiceAssistantScreen.jsx`.
- Build `App.jsx` with bottom navigation, auth gating, offline detection, and modal orchestration.

---

## 11. Deployment, Environment Configurations & Operations

### 11.1 Master Environment Variables Template

#### Backend `.env` (`backend/.env` or root `.env`)
```env
# Server Network Configuration
PORT=5002
NODE_ENV=production

# Database Configuration
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/arogya_ai?retryWrites=true&w=majority

# Security Keys
JWT_SECRET=your_super_secret_jwt_signing_key_min_32_chars

# AI & LLM Engine API Keys
GEMINI_API_KEY=AIzaSyYourGoogleGeminiApiKeyHere
GROQ_API_KEY=gsk_yourGroqCloudApiKeyHere
OPENAI_API_KEY=sk-yourOptionalOpenAiKeyHere

# Twilio Carrier Telephony Configuration
TWILIO_ACCOUNT_SID=ACyourTwilioAccountSidHere
TWILIO_AUTH_TOKEN=yourTwilioAuthTokenHere
TWILIO_PHONE_NUMBER=+12015550123
```

#### Frontend `.env` (`frontend/.env`)
```env
VITE_API_BASE_URL=https://your-backend-service.onrender.com/api
```

### 11.2 Production Hosting Topology
- **Frontend Hosting (Vercel)**:
  - Framework Preset: `Vite`.
  - Build Command: `npm run build`.
  - Output Directory: `dist`.
  - Global single-page rewrite in `vercel.json`:
    ```json
    {
      "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
    }
    ```
- **Backend Hosting (Render / Railway / AWS EC2)**:
  - Runtime: `Node.js`.
  - Build Command: `npm install`.
  - Start Command: `npm start` (`node server.js`).
  - WebSockets enabled out-of-the-box.
- **Database Hosting (MongoDB Atlas)**:
  - M0 Free Tier or M10 Dedicated Cluster.
  - Network Access: Allow inbound access from Render outbound IP addresses (`0.0.0.0/0` with strong password authentication).

---

## 12. Summary Checklist: System Capabilities

| Feature Domain | Capability Status | Implementation Mechanism |
|---|:---:|---|
| **Prescription Digitization** | ✅ Operational | Gemini 1.5 Flash Vision OCR parsing handwriting into structured JSON. |
| **Allergy Conflict Interceptor** | ✅ Operational | Real-time cross-checking against digital Health Passport + Socket.io alerts. |
| **Dose Auto-Scheduling** | ✅ Operational | Frequency code parser (`1-0-1`, `b.i.d`) mapping to 24-hour discrete reminder slots. |
| **Carrier Telephony Alerts** | ✅ Operational | node-cron minute daemon dispatching Twilio SMS texts to verified phone numbers. |
| **Adherence Compliance Loop** | ✅ Operational | 10-minute non-compliance auditor alerting caregivers of missed medications. |
| **Vernacular Voice Agent** | ✅ Operational | Context-aware Gemini 2.5 Flash strictly generating Kannada, Hindi, and English text. |
| **Blood Diagnostic Triage** | ✅ Operational | Gemini 2.5 Flash biomarker bounds evaluation with status visualizers. |
| **Drug Interaction Screening** | ✅ Operational | Groq Llama 3.3-70b clinical pharmacology conflict analysis. |
| **Multi-Tenant Caregiving** | ✅ Operational | Isolated dependent profiles under single caregiver account with zero-trust checks. |
| **Audit Trails & Records** | ✅ Operational | Persistent MongoDB history logs for every scan, schedule, and checkmark event. |
| **Internationalization** | ✅ Operational | Seamless on-the-fly switching between English, Kannada (ಕನ್ನಡ), and Hindi (हिंदी). |

---

*This document serves as the authoritative, single-source technical reference for the Aarogya AI platform.*
