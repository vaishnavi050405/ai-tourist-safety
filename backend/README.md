# TouristSafety — Backend API

Node.js + Express REST API backed by **MySQL** (`TouristSafety_db`) via **Sequelize ORM**.

---

## Quick Start

### 1. Configure environment
Edit `.env` with your MySQL credentials:
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=TouristSafety_db
GOOGLE_MAPS_API_KEY=your_google_places_api_key
```

`GOOGLE_MAPS_API_KEY` should have the Google Places API enabled. The Nearby Places endpoint uses Google Places when configured and falls back to OpenStreetMap when the key is missing or Google is unavailable.

New accounts must verify their email with a 6-digit code before they can sign in. Verification and password-reset codes expire after 15 minutes. Configure SMTP in `.env` with `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`; SMTP is used for registration, verification, welcome, and password-reset emails. For Gmail SMTP, use an App Password (requires 2-Step Verification), never your regular Gmail password. Successfully changing a password signs out all active sessions.

### 2. Create the database in MySQL
```sql
CREATE DATABASE TouristSafety_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Install dependencies
```bash
npm install
```

### 4. Sync schema (creates tables and applies model changes)
```bash
npm run db:sync
```
Run this again after updating the backend when model fields change; support-session status and email-verification fields are added by this command.
Login sessions are stored in `user_sessions`; run this sync after updating to enable session tracking. Existing tokens issued before session tracking require signing in again.

### 5. Seed sample data
```bash
npm run db:seed
```
Seeds 8 safety zones + admin user (`admin@touristsafety.com` / `Admin@12345`)

### 6. Start dev server
```bash
npm run dev
```
Server runs on **http://localhost:5001**

If MySQL is still starting, the backend now retries transient connection errors every 5 seconds and starts serving once the database is available. Authentication and configuration errors remain fatal and are printed to the backend terminal. On Windows, `start.bat` starts the same development server without killing any process already using port 5001.

---

## API Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register new user |
| POST | `/api/auth/verify-email` | ❌ | Verify registration code and create login session |
| POST | `/api/auth/resend-verification` | ❌ | Send a replacement registration code |
| POST | `/api/auth/login` | ❌ | Login → JWT |
| POST | `/api/auth/logout` | ✅ | Revoke the current login session |
| GET | `/api/user/profile` | ✅ | Get own profile |
| GET | `/api/admin/users/:userId/sessions` | ✅ Admin | View active login sessions for a user |
| DELETE | `/api/admin/users/:userId/sessions/:sessionId` | ✅ Admin | Revoke one login session |
| DELETE | `/api/admin/users/:userId/sessions` | ✅ Admin | Revoke all active login sessions for a user |
| PUT | `/api/user/profile` | ✅ | Update profile |
| POST | `/api/safety/score` | ✅ | Get safety score for location |
| POST | `/api/safety/risk` | ✅ | Get full risk analysis |
| GET | `/api/safety/hazards` | ❌ | Get all hazard zones |
| POST | `/api/emergency/sos` | ✅ | Trigger SOS alert |
| GET | `/api/emergency/nearby` | ✅ | Get nearby emergency services |
| GET | `/api/emergency/history` | ✅ | User's SOS history |
| POST | `/api/travel/plan` | ✅ | Create trip plan |
| GET | `/api/travel/trips` | ✅ | List my trips |
| GET | `/api/travel/trips/:id` | ✅ | Get trip by ID |
| PUT | `/api/travel/trips/:id` | ✅ | Update trip |
| DELETE | `/api/travel/trips/:id` | ✅ | Delete trip |
| GET | `/api/community/reports` | ❌ | List reports (paginated) |
| POST | `/api/community/reports` | ✅ | Submit incident report |
| POST | `/api/community/reports/:id/upvote` | ✅ | Upvote report |
| POST | `/api/ai/chat` | ✅ | Chat with AI assistant |
| PATCH | `/api/admin/support/conversations/:userId/session` | ✅ Admin | Open or close a tourist support session |
| GET | `/api/health` | ❌ | Health check |

---

## Project Structure

```
backend/
├── config/
│   └── db.js               # Sequelize connection to TouristSafety_db
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── safetyController.js
│   ├── emergencyController.js
│   ├── travelController.js
│   ├── communityController.js
│   └── aiController.js
├── middleware/
│   ├── auth.js             # JWT protect + adminOnly guards
│   ├── errorHandler.js     # Global error handler
│   └── validate.js         # express-validator helper
├── models/
│   ├── index.js            # All Sequelize associations
│   ├── User.js
│   ├── SafetyZone.js
│   ├── Emergency.js
│   ├── Trip.js
│   ├── Report.js
│   └── Chat.js
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── safetyRoutes.js
│   ├── emergencyRoutes.js
│   ├── travelRoutes.js
│   ├── communityRoutes.js
│   └── aiRoutes.js
├── scripts/
│   ├── syncDB.js           # npm run db:sync
│   └── seed.js             # npm run db:seed
├── .env
├── .gitignore
├── package.json
└── server.js               # Entry point
```

## Database: TouristSafety_db

| Table | Description |
|-------|-------------|
| `users` | Tourist accounts with JWT auth |
| `safety_zones` | Geo-tagged risk zones |
| `emergencies` | SOS event logs |
| `trips` | Travel plans with AI safety scores |
| `reports` | Community incident reports |
| `chats` | AI assistant conversation history |
