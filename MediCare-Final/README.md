<div align="center">

<img src="screenshots/logo.png" alt="MediCare Health System" width="260" />

# MediCare Health System

### Better Healthcare, Better Life

A full-stack **MERN** healthcare platform with separate **Admin, Doctor, and Patient dashboards**, secure authentication, online appointments, medical records, and downloadable PDF prescriptions.

![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)
![Google OAuth](https://img.shields.io/badge/Google-OAuth%202.0-4285F4?logo=google&logoColor=white)

</div>

---

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><b>Dark Mode</b></td>
    <td align="center"><b>Light Mode</b></td>
  </tr>
  <tr>
    <td><img src="screenshots/home-dark.png" alt="MediCare home page, dark mode" /></td>
    <td><img src="screenshots/home-light.png" alt="MediCare home page, light mode" /></td>
  </tr>
</table>

---

## 📖 About the Project

MediCare digitizes the daily workflow of a clinic or hospital. Patients register, verify their account, book appointments, and see their full medical history. Doctors review patient records and issue prescriptions. Administrators oversee the whole platform. Each role gets its own dashboard and only the permissions it needs.

---

## ✨ Features

### 🔐 Security & Authentication
- JWT authentication with protected routes (frontend and backend)
- Google Sign-In (OAuth 2.0)
- OTP system for verification
- Account verification before access is granted
- Password hashing and role-based access control

### 👥 Three Role-Based Dashboards
- **Admin:** manage users and doctors, monitor the platform
- **Doctor:** view patients, manage medical records, write prescriptions
- **Patient:** book appointments, view history and prescriptions

### 🩺 Clinical Tools
- Medical records and complete patient history
- Complete prescription system (medicines, dosage, duration, instructions)
- Prescription download as a professional PDF

### 📅 Appointments & Website
- Online appointment booking
- Public Home, About, Services, and Doctors pages
- Dark / light theme toggle
- 24/7 emergency banner and Patient Portal access

### 👤 Profiles
- Dedicated profiles for doctors and patients
- Editable details with validation

---

## 🧑‍⚕️ Roles & Permissions

| Capability | Admin | Doctor | Patient |
|---|:---:|:---:|:---:|
| Register / Login (JWT or Google) | ✅ | ✅ | ✅ |
| Verify account with OTP | ✅ | ✅ | ✅ |
| Manage own profile | ✅ | ✅ | ✅ |
| Book appointments | ❌ | ❌ | ✅ |
| Manage appointments | ✅ | ✅ | ✅ |
| Manage users and approve doctors | ✅ | ❌ | ❌ |
| Create medical records | ❌ | ✅ | ❌ |
| Write prescriptions | ❌ | ✅ | ❌ |
| View own medical history | ❌ | ❌ | ✅ |
| Download prescription PDF | ❌ | ✅ | ✅ |

---

## 🔑 Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as React Client
    participant S as Express API
    participant DB as MongoDB

    U->>C: Register (email or Google)
    C->>S: POST /api/auth/register
    S->>DB: Create unverified user
    S-->>U: Send OTP
    U->>C: Enter OTP
    C->>S: POST /api/auth/verify-otp
    S->>DB: Mark account verified
    S-->>C: JWT token
    C->>S: Requests with Bearer token
    S->>S: Check JWT and role
    S-->>C: Role-based data
```

---

## 🏗 Architecture

```mermaid
flowchart TD
    subgraph Client [React + Vite]
        AUTH[Login / Register / OTP]
        AD[Admin Dashboard]
        DR[Doctor Dashboard]
        PT[Patient Dashboard]
    end

    AUTH --> API
    AD --> API
    DR --> API
    PT --> API

    subgraph Server [Node.js + Express]
        API[REST API]
        JWT[JWT Middleware]
        ROLE[Role Middleware]
        CTRL[Controllers]
        PDF[PDF Service]
        OTP[OTP / Email Service]
    end

    API --> JWT --> ROLE --> CTRL
    CTRL --> PDF
    CTRL --> OTP
    CTRL --> DB[(MongoDB)]
    AUTH -.-> GOOGLE[Google OAuth]
```

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript (ES6+), React Router |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, Google OAuth 2.0, OTP |
| Security | Password hashing, role-based middleware |
| Documents | PDF generation |
| Email | Nodemailer (OTP delivery) |

---

## 📂 Project Structure

```text
medicare-health-system/
├── client/                  # React frontend
│   └── src/
│       ├── components/
│       ├── pages/           # auth, admin, doctor, patient
│       ├── context/
│       ├── routes/
│       └── services/
├── server/                  # Node + Express backend
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/            # OTP, email, PDF
│   └── server.js
├── screenshots/             # README images
└── README.md
```

---

## 🚀 Getting Started

**Requirements:** Node.js 18+, MongoDB (local or Atlas), Google OAuth credentials, an email account for OTPs.

```bash
# 1. Clone
git clone https://github.com/YOUR_GITHUB_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME

# 2. Backend
cd server
npm install
npm run dev          # runs on http://localhost:5000

# 3. Frontend (new terminal)
cd client
npm install
npm run dev          # runs on http://localhost:5173
```

### Environment Variables

**`server/.env`**

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/medicare
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@example.com
EMAIL_PASS=your_app_password
OTP_EXPIRE_MINUTES=10
CLIENT_URL=http://localhost:5173
```

**`client/.env`**

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```

> ⚠️ Never upload your `.env` files to GitHub.

---

## 📡 API Overview

> Update these paths to match your real routes.

| Area | Method | Endpoint | Description |
|---|---|---|---|
| Auth | POST | `/api/auth/register` | Register a user |
| Auth | POST | `/api/auth/login` | Login |
| Auth | POST | `/api/auth/google` | Google login |
| Auth | POST | `/api/auth/verify-otp` | Verify OTP |
| Profile | GET / PUT | `/api/profile` | View or update profile |
| Appointments | POST | `/api/appointments` | Book an appointment |
| Appointments | GET | `/api/appointments` | List appointments |
| Admin | GET | `/api/admin/users` | List all users |
| Admin | PATCH | `/api/admin/doctors/:id/approve` | Approve a doctor |
| Doctor | GET | `/api/doctor/patients` | List patients |
| Doctor | POST | `/api/records` | Create a medical record |
| Doctor | POST | `/api/prescriptions` | Create a prescription |
| Patient | GET | `/api/patient/records` | View own history |
| Patient | GET | `/api/prescriptions/:id/pdf` | Download prescription PDF |

---

## 🔒 Security

- Hashed passwords, never stored in plain text
- JWT-protected routes
- Role middleware on every sensitive endpoint
- OTP with expiry for account verification
- Patients can only access their own medical data
- CORS limited to the trusted frontend
- Secrets kept in environment variables

---

## 🗺 Roadmap

- [ ] Email and SMS reminders
- [ ] Lab reports and file uploads
- [ ] Doctor availability calendar
- [ ] Online consultation (chat / video)
- [ ] Admin analytics
- [ ] Automated tests
- [ ] Deployment (Vercel / Render)

---

## 👤 Author

**YOUR NAME**
GitHub: [@YOUR_GITHUB_USERNAME](https://github.com/YOUR_GITHUB_USERNAME)

---

<div align="center">

*MediCare: secure, practical healthcare workflows built with the MERN stack.*

</div>
