# SkillBridge – Peer-to-Peer Skills Exchange Platform

SkillBridge is a full-stack **MERN** web application (React.js, Node.js, Express.js, MongoDB) built in full compliance with **SkillBridge Software Requirements Specification (SRS) v1.0**.

It connects learners worldwide to **teach what they know**, **learn what they love**, discover **reciprocal skill matches**, coordinate through **private exchange messaging**, collaborate on **shared projects**, submit **verified reviews**, and maintain community trust through **RBAC-protected moderation**.

---

## Architecture & Tech Stack

- **Frontend (`/frontend`)**: React 18, React Router v6, Vite, Recharts, Lucide Icons, custom responsive CSS design system with WCAG-conscious focus states and icon+text status badges.
- **Backend (`/backend`)**: Node.js, Express.js, Mongoose (MongoDB), Zod input validation, JWT + HTTP-only cookie authentication with `tokenVersion` revocation, bcrypt password hashing, Helmet, CORS, Multer upload validation, and Express Rate Limit.
- **Database**: MongoDB (Atlas or self-hosted via `MONGODB_URI`). For zero-configuration academic/local evaluation, the backend automatically starts a local embedded MongoDB instance via `mongodb-memory-server` when `MONGODB_URI` is left blank.

---

## Quick Start

### 1. Requirements
- Node.js `>= 18`
- npm `>= 9`
- *(Optional)* MongoDB Atlas URI or local `mongod` service

### 2. Install dependencies
```bash
npm run install:all
```

### 3. Configure environment variables
Copy the example files (no secrets are committed to source control):
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
In `backend/.env`:
- Leave `MONGODB_URI=` empty to use the automatic embedded local MongoDB (persisted in `backend/.data/mongo`), **or** paste your MongoDB connection string.
- Set a strong random `JWT_SECRET` before production deployment.

### 4. Start both servers
```bash
npm run dev
```
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api/v1
- **Health check**: http://localhost:5000/api/v1/health

The development server automatically seeds realistic international demo accounts, categories, skills, reciprocal matches, exchanges, messages, projects, reviews, and a sample moderation report when the database is empty.

---

## Demo Accounts (Development Seed)

| Role | Email | Password |
|------|-------|----------|
| **Member** | `ayesha@skillbridge.demo` | `SkillBridge123!` |
| **Member** | `mateo@skillbridge.demo` | `SkillBridge123!` |
| **Member** | `hana@skillbridge.demo` | `SkillBridge123!` |
| **Member** | `lucas@skillbridge.demo` | `SkillBridge123!` |
| **Admin** | `admin@skillbridge.demo` | `AdminBridge123!` |

To reset and re-seed demo data manually:
```bash
npm run seed -- --force
```

---

## Automated Testing & Production Build

Run the backend integration test suite (covers FR-01 through FR-14, RBAC, ownership checks, privacy rules, duplicate prevention, and regex-safe search):
```bash
npm test
```

Build the frontend for production:
```bash
npm run build
```

Start in production mode (serves built `frontend/dist` and API from Express):
```bash
NODE_ENV=production JWT_SECRET="your-strong-secret" MONGODB_URI="mongodb+srv://..." npm start
```

---

## SRS v1.0 Requirements Traceability

| Requirement | Module / Implementation |
|-------------|-------------------------|
| **FR-01 Account Registration** | Zod validation, field errors, bcrypt hashing, email uniqueness, verification token (`authController.js`, `AuthPages.jsx`) |
| **FR-02 Auth & Sessions** | Generic invalid login message, JWT + HTTP-only cookie, `tokenVersion` logout revocation, rate limiting, password reset flow |
| **FR-03 Profile & Privacy** | Editable profile, validated JPEG/PNG/WebP avatar uploads (≤2 MB), granular public visibility toggles (email hidden by default) |
| **FR-04 Skills & Learning Goals** | Teach offers & learn goals CRUD, ownership check, active/inactive toggle (`skillController.js`, `MySkillsPage.jsx`) |
| **FR-05 & FR-06 Marketplace & Search** | Paginated directory, keyword search (regex-escaped), category/level/country/sort filters, empty states (`DiscoverPage.jsx`) |
| **FR-07 Skill Matching** | Deterministic, testable scoring comparing learn goals vs. active teach offers with reciprocal bonus & explanation reasons (`matchingService.js`) |
| **FR-08 Exchange Lifecycle** | Request, duplicate prevention, accept/decline/cancel/complete/dispute, notifications & full audit status history (`exchangeController.js`, `RequestsPage.jsx`) |
| **FR-09 Messaging** | Auto-created thread on accepted exchange, strict participant 403 check, unread indicators, message reporting (`conversationController.js`, `MessagesPage.jsx`) |
| **FR-10 Project Collaboration** | Create project, milestones, progress bar, member invitations & accept/decline, activity log (`projectController.js`, `ProjectDetailPage.jsx`) |
| **FR-11 Reviews & Ratings** | Completed exchanges only, participant-only check, 1–5 star rating, duplicate prevention (`reviewController.js`) |
| **FR-12 Notifications** | In-app notifications for exchanges/messages/projects/moderation; private message bodies never exposed (`notificationService.js`) |
| **FR-13 Admin & Moderation** | RBAC `admin` guard (403 otherwise), user suspension with reason, category CRUD, report queue, Recharts analytics, audit logs (`adminController.js`, `AdminPage.jsx`) |
| **FR-14 Reporting & Account Controls** | Confidential reporting of profiles/skills/messages/projects/reviews, confirmed self-service deactivation & data anonymization |

See [API Documentation](docs/API.md) for the complete REST API contract.
