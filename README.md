# TeleHealth Platform — Full Source

A complete, real-time full-stack telehealth application with three interconnected role-based
logins (Admin, Doctor, Patient), AI-driven symptom triage & mental wellness chat, real WebRTC
peer-to-peer video consultations, digital prescriptions, health tracking, and more.

**Built by Erla Venkatesh**

---

## Tech Stack

- **Backend**: FastAPI + Motor (MongoDB async) + PyJWT + bcrypt + WebSockets
- **Frontend**: React 19 + React Router 7 + Tailwind + shadcn/ui + Phosphor Icons + Recharts + Sonner
- **AI**: Emergent LLM key -> Gemini 3 Flash (`emergentintegrations`)
- **Real-time**: Native WebRTC peer-to-peer with FastAPI WebSocket signaling

---

## Quick Start

### 1. Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
# emergentintegrations is on a custom index:
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
```

Create `backend/.env` (already included, edit as needed):

```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="telehealth_db"
CORS_ORIGINS="*"
EMERGENT_LLM_KEY=your_key_here
JWT_SECRET=change_this_in_prod
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24
```

Run:

```bash
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### 2. Frontend

```bash
cd frontend
yarn install
```

Edit `frontend/.env`:

```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

Run:

```bash
yarn start   # -> http://localhost:3000
```

---

## Default Credentials (auto-seeded on backend startup)

| Role    | Email                       | Password    |
|---------|-----------------------------|-------------|
| Admin   | admin@telehealth.com        | Admin@123   |
| Doctor  | doctor@telehealth.com       | Doctor@123  |
| Patient | patient@telehealth.com      | Patient@123 |

---

## Feature Map

- **Landing** `/` — bento hero, marquee ribbon, 14 feature cards, About, CTA, Erla footer
- **Auth** `/login`, `/signup` — JWT, patient auto-approved, doctors need admin approval
- **Patient** `/patient/*` — book appointments, log vitals with trend chart, AI symptom
  checker, mental-wellness "Sage" chat, risk calculator, pharmacy, prescriptions, reminders
- **Doctor** `/doctor/*` — schedule, patient history, digital prescriptions, join calls
- **Admin** `/admin/*` — user management with approvals, appointments overview, feedback
- **Video** `/video/:roomId` — WebRTC mic/cam toggle, hangup, real peer-to-peer streaming
- **Notifications** — bell icon polls every 15s; auto-created when appointments booked or
  prescriptions issued

---

## Directory Structure

```
telehealth-source/
├── backend/
│   ├── server.py           # ALL endpoints (auth, appt, rx, health, AI, WS, admin)
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── package.json
│   ├── tailwind.config.js
│   ├── craco.config.js
│   ├── public/index.html
│   └── src/
│       ├── App.js
│       ├── index.js
│       ├── index.css       # brand tokens, fonts, motion
│       ├── App.css
│       ├── lib/api.js
│       ├── context/AuthContext.jsx
│       ├── components/
│       │   ├── Topbar.jsx
│       │   ├── Footer.jsx
│       │   ├── ProtectedRoute.jsx
│       │   └── ui/         # shadcn primitives
│       └── pages/
│           ├── Landing.jsx
│           ├── Login.jsx
│           ├── Signup.jsx
│           ├── DashboardLayout.jsx
│           ├── VideoRoom.jsx
│           ├── admin/AdminPages.jsx
│           ├── doctor/DoctorPages.jsx
│           └── patient/PatientPages.jsx
├── design_guidelines.json
├── memory/test_credentials.md
└── README.md
```

---

## Environment Notes

- MongoDB must be running locally on port 27017 (or set `MONGO_URL` to your cluster).
- The default `EMERGENT_LLM_KEY` in this repo is a demo key with a shared budget; replace
  with your own for production. AI endpoints affected: `/api/ai/chat`.
- WebRTC uses public STUN (`stun.l.google.com:19302`) only — for production, add a TURN
  server for NAT traversal in restricted networks.

---

## Key API Endpoints (`/api` prefix)

- `POST /auth/signup`, `POST /auth/login`, `GET /auth/me`
- `GET /doctors`, `GET /patients`
- `POST/GET /appointments`, `PATCH /appointments/{id}`, `GET /admin/appointments`
- `POST/GET /prescriptions`
- `POST/GET /health-records`
- `POST /ai/chat` (modes: symptom | mental | risk), `GET /ai/history/{session_id}`
- `POST /risk/calculate`
- `POST/GET/DELETE /reminders`
- `GET /pharmacy?q=`
- `POST/GET /feedback` (list admin-only)
- `GET /notifications`, `POST /notifications/read/{id}`
- `GET /admin/stats`, `GET /admin/users`, `POST /admin/approve/{id}`, `DELETE /admin/users/{id}`
- `WS /api/ws/rtc/{room_id}` — WebRTC signaling relay

---

Built with care. Extend the roadmap: Stripe billing, prescription PDFs, doctor availability
calendar, wearable ingestion, blockchain audit log.
