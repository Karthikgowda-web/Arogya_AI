# Aarogya AI — Architecture & API Endpoints Reference

## 1. Tech Stack
- **Frontend**: React 19, Vite 8, Tailwind CSS v4, Framer Motion, Lucide React, Tabler Icons, i18next (`en`, `hi`, `kn`), Axios, jsPDF, Socket.IO Client.
- **Backend**: Node.js, Express 5, Mongoose 9 (MongoDB Atlas), JWT (`jsonwebtoken`), `bcryptjs`, `multer`, `node-cron`, Socket.IO, Groq SDK (`groq-sdk`), Google GenAI (`@google/genai`), Twilio (`twilio`), `pdf-parse`.

## 2. Folder Structure
- `backend/`
  - `config/db.js` — MongoDB connection
  - `controllers/authController.js` — Auth & password recovery handlers
  - `middleware/auth.js` — `protect` JWT middleware
  - `middleware/translation.js` — Language header middleware
  - `models/` — `User`, `Prescription`, `Reminder`, `Medication`, `History`, `Notification`, `Patient`, `Encounter`
  - `routes/` — Modular Express routers mounted in `backend/server.js`
  - `services/` — `knowledgeStore.js` (RAG/PDF chunks), `reminderScheduler.js`, `adherenceScheduler.js`, `mockAbdmService.js`, `notificationService.js`
- `frontend/src/`
  - `api.js` — Axios instance with `Bearer` token request interceptor & 401 handler
  - `config.js` — `API_BASE_URL` & `SOCKET_URL`
  - `context/AppContext.jsx` — Profile context, theme, 24h clock setting, global `refreshTick` cache invalidation, and toast queue
  - `i18n.js` — `en`, `hi`, `kn` translations
  - `styles/tokens.css` — Centralized design tokens
  - `components/shared/` — Reusable UI primitives
  - `components/` & `screens/` — Feature views

## 3. Router, State Management & API Client
- **Router**: Tab/path-synchronized routing in `frontend/src/App.jsx` supporting `/home`, `/chat`, `/scan`, `/blood-report`, `/reminders`, `/interactions`, `/abha`, `/profile`, `/history`, and `/gallery`.
- **State Management**: React `useState` + `AppContext` (`activeProfileContext`, `themeMode`, `use24Hour`, `refreshTick` / `triggerRefresh()`, `toasts`).
- **API Client**: `frontend/src/api.js` (Axios instance) + `frontend/src/hooks/useApiQuery.js` (`{ loading, data, error, refetch }`).

---

## 4. Complete Backend API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register user (`public`)
- `POST /api/auth/login` — Login user & issue JWT (`public`)
- `POST /api/auth/forgot-password` — Request 6-digit recovery OTP (`public`)
- `POST /api/auth/reset-password` — Verify OTP & reset password (`public`)
- `POST /api/auth/change-password` — Change password (`protect`)

### User & Dependents (`/api/user`)
- `GET /api/user/profile` — Fetch authenticated user's profile (`protect`)
- `PATCH /api/user/profile/update` — Partially update profile, vitals, allergies, preferences (`protect`)
- `GET /api/user/profile/export` — Export health data PDF (`protect`)
- `GET /api/user/stats` — Scoped aggregate counts: `totalScans`, `labReports`, `dayStreak`, `medicationsTaken` (`protect`)
- `POST /api/user/dependents` — Add a dependent family profile (`protect`)

### Reminders & Schedule (`/api/reminders`)
- `GET /api/reminders/today` — Fetch today's dose schedule (supports `?dependentId=` & `?lang=`) (`protect`)
- `POST /api/reminders/activate` — Create or update an active reminder slot (`protect`)
- `POST /api/reminders/bulk-schedule` — Schedule slots from scanned prescription (`protect`)
- `POST /api/reminders/check` — Mark reminder as taken & log to History (`protect`)
- `PATCH /api/reminders/:reminderId/reschedule` — Reschedule dose time (`scope: 'today' | 'ongoing'`) (`protect`)
- `PATCH /api/reminders/:reminderId/status` — Update reminder status (`protect`)
- `DELETE /api/reminders/item/:reminderId` — Delete a reminder slot (`protect`)

### Prescriptions (`/api/prescriptions`)
- `GET /api/prescriptions/active` — Fetch active medications & inventory (`?dependentId=`) (`protect`)

### OCR & Blood Report Analysis (`/api/ocr`, `/api/blood-report`)
- `POST /api/ocr` — Upload prescription/strip image (`multipart/form-data`, `image`) for OCR & extraction (`protect`)
- `POST /api/blood-report/analyze` — Upload blood report PDF/image (`multipart/form-data`, `report`) for biomarker analysis

### AI Chat & Voice (`/api/chat`, `/api/voice`, `/api`)
- `POST /api/chat/ask-arogya` — RAG clinical Q&A with Groq + Gemini fallback & PDF knowledge store
- `POST /api/voice/chat` — Voice assistant conversational Q&A
- `POST /api/voice/vapi-webhook` — Vapi voice webhook
- `POST /api/transcribe` — Audio transcription & symptom analysis (`protect`)
- `POST /api/analyze-text` — Text symptom analysis (`protect`)
- `POST /api/reset` — Reset conversation session buffer (`protect`)

### Drug Interactions & Symptoms (`/api/interactions`, `/api/symptoms`)
- `POST /api/interactions/check` — Screen medication list for drug-drug interactions
- `POST /api/symptoms/voice-analyze` — Audio symptom analysis
- `POST /api/symptoms/analyze-text` — Text symptom analysis

### Activity & History (`/api/activity`, `/api`)
- `GET /api/activity/log` — Fetch user's activity history (`protect`)
- `POST /api/activity/log` — Insert activity log entry (`protect`)
- `DELETE /api/activity/purge-empty` — Purge empty scan logs (`protect`)
- `GET /api/history` — Fetch prescription history (`?dependentId=`) (`protect`)

### Notifications (`/api/notifications`)
- `GET /api/notifications` — Fetch notifications (`?profileId=`) (`protect`)
- `PUT /api/notifications/:id/read` — Mark notification as read (`protect`)

### ABHA Digital Locker (`/api/abha`)
- `POST /api/abha/generate-otp` — Generate ABHA linking OTP
- `POST /api/abha/verify-otp` — Verify OTP & link ABHA profile
- `GET /api/abha/profile` — Fetch ABHA profile status
- `POST /api/abha/export-fhir` — Export FHIR health bundle

### Localization (`/api/translate`, `/api/translate-all`, `/api/app-localization`)
- `POST /api/translate` — Translate text
- `POST /api/translate-all` — Batch translate
- `POST /api/app-localization/translate` — App UI string localization
