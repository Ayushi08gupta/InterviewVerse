# InterviewVerse AI ⚡

> **AI-Powered Virtual Interview Platform for Students**  
> Practice realistic HR, Technical & Managerial interviews. Get instant AI feedback, detailed PDF reports, and land your dream job.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green.svg)](https://www.mongodb.com/atlas)

---

## 🚀 Features

| Feature | Description |
|---|---|
| 🤖 AI Interview Engine | Adaptive questions powered by Hugging Face + custom rule-based AI |
| 📄 Resume Parser | Upload PDF → Auto-extract skills, education, projects, certifications |
| 🎯 3 Interview Types | HR, Technical, and Managerial interviews |
| 📊 Adaptive Difficulty | AI adjusts question depth based on your answer quality |
| 📋 PDF Reports | Professional downloadable reports with scores and insights |
| 📈 Progress Dashboard | Visual charts tracking improvement over time |
| 🔐 JWT Auth | Secure login, registration, forgot/reset password |
| 👑 Admin Panel | User management, platform analytics, activity monitoring |

---

## 🛠️ Tech Stack

**Frontend**
- React 18 + Vite
- Tailwind CSS (dark mode, glassmorphism)
- Framer Motion (animations)
- React Router v6
- Recharts (performance charts)
- React Hook Form

**Backend**
- Node.js + Express.js
- MongoDB Atlas + Mongoose
- JWT Authentication + BCrypt
- Multer (file uploads)
- pdf-parse (resume parsing)
- pdf-lib (report generation)
- Hugging Face Inference API
- Helmet + CORS + Rate Limiting

---

## 📁 Project Structure

```
InterviewVerse/
├── server/                     # Express.js Backend
│   ├── config/
│   │   └── db.js               # MongoDB connection
│   ├── controllers/
│   │   ├── auth.controller.js  # Register, Login, Forgot/Reset Password
│   │   ├── interview.controller.js  # Interview CRUD + AI logic
│   │   ├── resume.controller.js     # PDF upload + parsing
│   │   ├── report.controller.js     # Reports + PDF generation
│   │   ├── admin.controller.js      # Admin analytics
│   │   └── user.controller.js       # Profile management
│   ├── middlewares/
│   │   ├── auth.middleware.js   # JWT protect + authorize
│   │   ├── errorHandler.js     # Global error handler
│   │   └── upload.middleware.js # Multer file upload
│   ├── models/
│   │   ├── User.js             # User schema
│   │   ├── Resume.js           # Resume + parsed data
│   │   ├── Interview.js        # Interview + questions + scores
│   │   ├── Report.js           # Performance report
│   │   └── Analytics.js        # Platform analytics
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── resume.routes.js
│   │   ├── interview.routes.js
│   │   ├── report.routes.js
│   │   ├── admin.routes.js
│   │   └── analytics.routes.js
│   ├── services/
│   │   ├── ai.service.js       # AI question generation + evaluation
│   │   └── pdf.service.js      # PDF report generation
│   ├── utils/
│   │   ├── jwt.utils.js        # Token generation
│   │   ├── email.utils.js      # Nodemailer email sending
│   │   └── resumeParser.utils.js  # PDF text extraction + parsing
│   ├── index.js                # Server entry point
│   └── .env                    # Environment variables
│
├── client/                     # React + Vite Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Input.jsx
│   │   │   │   ├── Card.jsx
│   │   │   │   ├── Badge.jsx
│   │   │   │   ├── Modal.jsx
│   │   │   │   ├── ScoreRing.jsx
│   │   │   │   └── Toast.jsx
│   │   │   └── layout/
│   │   │       └── Layout.jsx  # Sidebar + Header layout
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Auth state management
│   │   ├── hooks/
│   │   │   └── useAuth.js
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── ForgotPasswordPage.jsx
│   │   │   ├── ResetPasswordPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── ResumePage.jsx
│   │   │   ├── NewInterviewPage.jsx
│   │   │   ├── InterviewRoomPage.jsx
│   │   │   ├── ReportsPage.jsx
│   │   │   ├── ReportDetailPage.jsx
│   │   │   ├── AdminDashboardPage.jsx
│   │   │   └── ProfilePage.jsx
│   │   ├── services/
│   │   │   └── api.js          # Axios API client
│   │   ├── App.jsx             # Routes
│   │   └── main.jsx
│   └── tailwind.config.js
└── README.md
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier works)
- Hugging Face account (free API key)

### 1. Clone and Setup

```bash
git clone <your-repo-url>
cd InterviewVerse
```

### 2. Configure Backend

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/interviewverse
JWT_SECRET=your_very_secure_random_secret_key
JWT_REFRESH_SECRET=another_very_secure_random_key
CLIENT_URL=http://localhost:5173
HUGGINGFACE_API_KEY=hf_your_key_here
NODE_ENV=development

# Optional: Email (for forgot password)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_app_password
```

### 3. Install Dependencies

```bash
# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### 4. Create Admin User (optional)

After starting the server, register a user via the UI then update their role in MongoDB Atlas:
```javascript
// In MongoDB Atlas > Browse Collections > Users
// Find your user and set: role: "admin"
```

### 5. Run the Application

**Terminal 1 (Backend):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd client
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## 🌐 API Documentation

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/forgot-password` | Send reset email |
| POST | `/api/auth/reset-password/:token` | Reset password |

### Resume
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resumes/upload` | Upload & parse PDF resume |
| GET | `/api/resumes/my` | Get active resume |
| GET | `/api/resumes/all` | Get all resumes |
| DELETE | `/api/resumes/:id` | Delete resume |

### Interviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/interviews` | Create interview |
| GET | `/api/interviews` | List interviews |
| GET | `/api/interviews/:id` | Get interview |
| PATCH | `/api/interviews/:id/start` | Start interview |
| POST | `/api/interviews/:id/answer` | Submit answer |
| PATCH | `/api/interviews/:id/complete` | Complete interview |
| PATCH | `/api/interviews/:id/abandon` | Abandon interview |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports` | List all reports |
| GET | `/api/reports/dashboard` | Dashboard stats |
| GET | `/api/reports/:id` | Get report |
| GET | `/api/reports/:id/download` | Download PDF |

### Admin (admin role required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Platform stats |
| GET | `/api/admin/users` | List all users |
| PATCH | `/api/admin/users/:id/toggle` | Toggle user status |

---

## 🔒 Security Features

- JWT tokens (7-day expiry)
- BCrypt password hashing (12 rounds)
- Rate limiting (100 req/15min global, 10 req/15min auth)
- Helmet.js HTTP headers
- CORS configuration
- MongoDB injection sanitization
- Input validation with express-validator

---

## 🚀 Deployment Guide

### Frontend → Vercel

1. Push `client/` to GitHub
2. Import repo to [vercel.com](https://vercel.com)
3. Set build command: `npm run build`
4. Set output dir: `dist`
5. Add env variable: `VITE_API_URL=https://your-backend.onrender.com`

Update `client/src/services/api.js` baseURL:
```javascript
baseURL: import.meta.env.VITE_API_URL || '/api'
```

### Backend → Render

1. Push `server/` to GitHub
2. Create new Web Service on [render.com](https://render.com)
3. Build command: `npm install`
4. Start command: `npm start`
5. Add all environment variables from `.env`
6. Set `NODE_ENV=production`
7. Set `CLIENT_URL=https://your-app.vercel.app`

### Database → MongoDB Atlas

1. Create free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create database user
3. Whitelist IP: `0.0.0.0/0` (for Render)
4. Copy connection string to `MONGO_URI`

---

## 🎯 Interview Room Flow

```
Create Interview
      ↓
Load AI-Generated Questions (8 questions)
      ↓
Start Interview (timer begins)
      ↓
AI asks Question → Candidate types Answer
      ↓
AI evaluates Answer in real-time
      • Score: 0–100
      • Feedback
      • Strength identified
      • Improvement area
      ↓
If answer is weak → Insert Follow-up Question
If answer is strong → Next question at higher difficulty
      ↓
After all questions → Complete Interview
      ↓
Generate Performance Report
      • 6-dimensional scores
      • Strengths & Weaknesses
      • Recommendations
      • PDF download
```

---

## 📊 Scoring System

| Dimension | How it's calculated |
|-----------|-------------------|
| Technical | Keyword density + problem-solving indicators |
| Communication | Word count + structure + examples |
| Confidence | Specificity + declarative language |
| Clarity | Sentence structure + logical flow |
| Problem Solving | STAR method indicators |
| Leadership | Action verbs + ownership language |
| **Overall** | Weighted average of all 6 |

---

## 🔧 Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 5000) |
| `MONGO_URI` | **Yes** | MongoDB Atlas connection string |
| `JWT_SECRET` | **Yes** | JWT signing secret (min 32 chars) |
| `JWT_REFRESH_SECRET` | Yes | Refresh token secret |
| `JWT_EXPIRE` | No | Token expiry (default: 7d) |
| `CLIENT_URL` | **Yes** | Frontend URL for CORS |
| `HUGGINGFACE_API_KEY` | No | HF key (app works without it) |
| `EMAIL_HOST` | No | SMTP host for emails |
| `EMAIL_PORT` | No | SMTP port |
| `EMAIL_USER` | No | Email sender address |
| `EMAIL_PASS` | No | Email app password |
| `NODE_ENV` | No | development or production |
| `MAX_FILE_SIZE` | No | Max upload size in bytes (default: 5MB) |

---

## 🧑‍💻 Development

### Adding New Interview Types

1. Add to `Interview` model enum in `server/models/Interview.js`
2. Add questions to `server/services/ai.service.js`
3. Add UI card in `client/src/pages/NewInterviewPage.jsx`

### Customizing AI Questions

Edit `server/services/ai.service.js`:
- `HR_QUESTIONS` — behavioral question bank
- `MANAGERIAL_QUESTIONS` — leadership question bank
- `generateTechnicalQuestions()` — tech question bank by skill/level

---

## 📄 License

MIT License — Free for personal, academic, and commercial use.

---