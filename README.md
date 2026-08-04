# 🩺 Aarogya AI (Dr. Aarogya) — Smart Medical Assistant

Aarogya AI is a state-of-the-art web application designed to act as a personal medical assistant and smart caregiving portal. It leverages advanced Large Language Models (LLMs) and Speech-to-Text/Vision AI to transcribe symptoms, parse handwritten doctor prescriptions, identify drug allergies, schedule medications, and manage family dependent profiles in a secure, isolated manner.

---

## 🚀 Key Features (What is Built)

### 🎙️ 1. Voice-Activated Symptom checker
* Patients can describe their symptoms verbally (e.g. in English, Hindi, Kannada, etc.).
* **Audio Transcription**: Powered by Groq's **Whisper-large-v3** model.
* **Clinical Diagnosis**: Transcripts are analyzed by a virtual Senior Medical Consultant (**Llama 3.3-70b-versatile**) to extract diagnosis, symptoms, suggested OTC medicines, and lifestyle advice in structured JSON format.
* **Auto-Logging**: Valid encounters are automatically logged into the patient's medical history.

### 📷 2. AI OCR Prescription Scanner
* Users upload images of handwritten doctor prescriptions.
* **Handwriting Decryption**: Processes images through Groq Vision (**Llama 4 Scout**) to extract doctor details, diagnosis, and medications (name, frequency, dosage, instruction).
* **Drug Allergy Cross-Checking**: The backend matches newly scanned medications against the patient's active allergies (stored in their Health Passport) and issues critical socket-based real-time warnings.

### 📅 3. Smart Medicine Cabinet & Scheduler
* Extracted prescriptions are automatically translated into scheduled dosing times (e.g. morning, afternoon, night).
* Users track daily doses on an interactive, dynamic checklist with automated progress metrics.
* **Active Medicine Cabinet**: Displays remaining supply, progress percentages, and active count.

### 👥 4. Caregiver Dashboard (Dependent Profiles)
* Primary users can add and manage family dependents (e.g., Father, Mother, Children).
* Dashboard contexts can be toggled in real time to display isolated prescription history, medicine cabinets, and checklists for selected dependents, allowing caregivers to manage health schedules remotely.

### 💬 5. "Ask Aarogya" AI Assistant
* A chat workspace for health-related queries, powered by deep medical understanding guidelines to guide users safely.

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React, Vite | Core view layer and fast build runner. |
| | Framer Motion | Smooth, premium transitions and micro-animations. |
| | TailwindCSS / Vanilla CSS | Styling and harmonious color palette. |
| | Axios | Centralized API communication with Bearer authorization. |
| **Backend** | Node.js, Express | REST API server framework. |
| | MongoDB, Mongoose | NoSQL database tracking users, dependents, history, reminders, and notifications. |
| | Socket.io | Real-time notification updates (e.g., critical allergy warning pops). |
| **AI Layer** | Groq Cloud API | Speech transcription (Whisper-v3) & LLM reasoning (Llama 3.3/Llama 4). |

---

## ⚙️ Architecture & Workflow

Here is how information flows securely through Aarogya AI:

```mermaid
sequenceDiagram
    autonumber
    actor User as Caregiver / Patient
    participant FE as Frontend (React/Vite)
    participant BE as Backend (Express Server)
    participant DB as MongoDB Database
    participant AI as Groq Cloud API

    User->>FE: Scans/Uploads Prescription
    FE->>BE: POST /api/ocr (includes Bearer Token + dependentId if active)
    Note over BE: Middleware (protect) verifies JWT<br/>and populates req.user
    BE->>AI: Decodes image via Llama-4-Scout (Vision)
    AI-->>BE: Returns structured prescription details JSON
    BE->>DB: Saves Prescription (linked to req.user.id)
    BE->>DB: Checks active allergies list of target profile
    alt Allergy Match Found
        BE->>DB: Saves Notification Alert (allergy_alert)
        BE->>FE: Emit Socket.io 'new_notification'
        Note over FE: Displays Alert Banner in UI
    end
    BE-->>FE: Returns saved prescription data
    FE->>BE: POST /api/reminders/bulk-schedule
    BE->>DB: Deletes pending reminders & inserts fresh schedule slots
    BE-->>FE: Returns success response
    Note over FE: Dashboard UI updates dynamically
```

---

## 🔒 Security & User Isolation
1. **Route Security**: Every data-carrying backend endpoint is wrapped with a custom `protect` JWT middleware.
2. **Access Scoping**: When executing DB queries (fetch, write, delete), queries are strictly scoped to the authenticated user ID (`req.user.id`).
3. **Impersonation Prevention**: Users cannot access or update documents belonging to others by forging IDs.
4. **Caregiver Authentication**: To view/update dependent data, the backend strictly verifies that the requested `dependentId` is listed under the authenticated user's `dependents` subdocument array before returning any records.
5. **Token Headers**: Native `fetch` requests in the modals fetch `aarogya_token` from `localStorage` and pass it in the headers explicitly to support secure authentication.

---

## 📦 Local Setup Instructions

### 1. Backend Configuration
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure your `.env` file inside the backend directory:
   ```env
   PORT=5002
   MONGO_URI=mongodb+srv://your-cluster-url
   JWT_SECRET=your-jwt-signing-secret
   GROQ_API_KEY=gsk_your_groq_api_key
   ```
4. Start the server:
   ```bash
   npm start
   ```

### 2. Frontend Configuration
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Access the web app at `http://localhost:5173`.
