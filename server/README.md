<div align="center">

# 🏥 MediCare — Hospital Management System API

**A secure, production-ready RESTful backend for managing hospital operations — patients, doctors, departments, appointments, medical records and prescriptions.**

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-4.x-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)
![Swagger](https://img.shields.io/badge/Docs-Swagger%20%2F%20OpenAPI-85EA2D?logo=swagger&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-blue)

[Overview](#-overview) •
[Features](#-key-features) •
[Architecture](#-architecture) •
[API Reference](#-api-reference) •
[Getting Started](#-getting-started) •
[Security](#-security)

</div>

---

## 📖 Overview

**MediCare** is a backend API that digitizes the core workflows of a hospital. It provides secure authentication, strict role-based access control, and a clean, modular codebase that is easy to extend and maintain.

Three user roles — **Admin**, **Doctor** and **Patient** — each get a tailored set of capabilities and a dedicated dashboard, while resource-ownership checks guarantee that users can only access the data they are entitled to see.

### Why this project stands out

- **Security-first design** — HTTP-only cookies, short-lived access tokens, refresh-token rotation, hashed passwords, rate limiting and hardened HTTP headers.
- **Fine-grained authorization** — RBAC combined with resource-ownership validation, so a patient can never read another patient's records.
- **Clean layered architecture** — routes, middleware, controllers, services, models and validators are separated by responsibility.
- **Self-documenting** — every endpoint is described in interactive Swagger / OpenAPI documentation.
- **Reliable error handling** — centralized error middleware and consistent 404 handling.

---

## ✨ Key Features

| Area | Capabilities |
|---|---|
| 🔐 **Authentication** | Registration, login, logout, token refresh, current-user lookup |
| 🛡️ **Authorization** | Role-Based Access Control (Admin / Doctor / Patient) and ownership validation |
| 🧑‍⚕️ **Doctors** | Public directory, self-service profile management, admin-managed onboarding |
| 🧑 **Patients** | Self-service profile view and update |
| 🏢 **Departments** | Full CRUD managed by administrators |
| 📅 **Appointments** | Booking, status workflow, cancellation, role-specific views |
| 📋 **Medical Records** | Doctors create records; patients and admins read them |
| 💊 **Prescriptions** | Doctors issue prescriptions; patients and admins read them |
| 📊 **Dashboards** | Role-specific analytics for Admin, Doctor and Patient |
| 📚 **Documentation** | Interactive Swagger UI at `/api-docs` |

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| **Runtime** | Node.js |
| **Framework** | Express.js |
| **Database** | MongoDB with Mongoose ODM |
| **Authentication** | JSON Web Tokens (access + refresh), HTTP-only cookies |
| **Password Hashing** | bcryptjs |
| **Security** | Helmet, CORS, Express Rate Limit |
| **API Docs** | Swagger / OpenAPI |

---

## 🏗️ Architecture

Every request passes through a clear pipeline before reaching the database:

```mermaid
flowchart TD
    A[Client] --> B[Routes]
    B --> C[Authentication Middleware]
    C --> D[Authorization Middleware]
    D --> E[Controllers]
    E --> F[Mongoose Models]
    F --> G[(MongoDB)]
```

### Project Structure

```text
server/
├── config/          # Database connection & Swagger configuration
│   ├── db.js
│   └── swagger.js
├── controllers/     # Request handlers / business logic
├── middleware/      # Authentication, authorization, error handling
├── models/          # Mongoose schemas
├── routes/          # Route definitions per module
├── services/        # Reusable business services
├── utils/           # Helper functions
├── validators/      # Request validation rules
├── .env             # Environment variables (never committed)
├── .gitignore
├── server.js        # Application entry point
├── package.json
└── README.md
```

---

## 🔐 Authentication & Authorization

### Token Strategy

| Token | Purpose | Storage |
|---|---|---|
| **Access Token** | Authorizes API requests (short-lived) | HTTP-only cookie |
| **Refresh Token** | Issues new access tokens (long-lived) | HTTP-only cookie |

Because tokens live in **HTTP-only cookies**, they are inaccessible to client-side JavaScript, which significantly reduces the risk of token theft through XSS attacks.

### Roles

| Role | Description |
|---|---|
| 👑 **Admin** | Full system management: doctors, departments, and system-wide records |
| 🧑‍⚕️ **Doctor** | Manages own profile, appointments, medical records and prescriptions |
| 🧑 **Patient** | Manages own profile, books appointments, views own records and prescriptions |

---

## 📡 API Reference

> **Base URL:** `http://localhost:5000/api`
> **Interactive docs:** [`http://localhost:5000/api-docs`](http://localhost:5000/api-docs)

### 🔑 Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/auth/register` | Register a new account | Public |
| `POST` | `/auth/login` | Log in and receive auth cookies | Public |
| `POST` | `/auth/logout` | Log out and clear cookies | Authenticated |
| `POST` | `/auth/refresh` | Issue a new access token | Refresh cookie |
| `GET` | `/auth/me` | Get the current user | Authenticated |
| `GET` | `/auth/admin-test` | Verify admin-only access | Admin |

### 🧑 Patients

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/patients/me` | Get own patient profile | Patient |
| `PUT` | `/patients/me` | Update own patient profile | Patient |

### 🧑‍⚕️ Doctors

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/doctors` | List all doctors | Authenticated |
| `GET` | `/doctors/:id` | Get a doctor by ID | Authenticated |
| `GET` | `/doctors/me` | Get own doctor profile | Doctor |
| `PUT` | `/doctors/me` | Update own doctor profile | Doctor |
| `POST` | `/doctors` | Create a doctor | Admin |
| `DELETE` | `/doctors/:id` | Delete a doctor | Admin |

### 🏢 Departments

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/departments` | List all departments | Authenticated |
| `GET` | `/departments/:id` | Get a department by ID | Authenticated |
| `POST` | `/departments` | Create a department | Admin |
| `PUT` | `/departments/:id` | Update a department | Admin |
| `DELETE` | `/departments/:id` | Delete a department | Admin |

### 📅 Appointments

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/appointments` | Book an appointment | Patient |
| `GET` | `/appointments/my` | List own appointments | Patient |
| `GET` | `/appointments/doctor` | List appointments assigned to the doctor | Doctor |
| `GET` | `/appointments` | List all appointments | Admin |
| `PATCH` | `/appointments/:id/status` | Update appointment status | Doctor / Admin |
| `PATCH` | `/appointments/:id/cancel` | Cancel an appointment | Owner / Admin |

### 📋 Medical Records

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/medical-records` | Create a medical record | Doctor |
| `GET` | `/medical-records/my` | List own medical records | Patient |
| `GET` | `/medical-records/doctor` | List records created by the doctor | Doctor |
| `GET` | `/medical-records` | List all medical records | Admin |

### 💊 Prescriptions

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/prescriptions` | Issue a prescription | Doctor |
| `GET` | `/prescriptions/my` | List own prescriptions | Patient |
| `GET` | `/prescriptions/doctor` | List prescriptions issued by the doctor | Doctor |
| `GET` | `/prescriptions` | List all prescriptions | Admin |

### 📊 Dashboards

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/dashboard/admin` | System-wide statistics | Admin |
| `GET` | `/dashboard/doctor` | Doctor workload and activity overview | Doctor |
| `GET` | `/dashboard/patient` | Patient activity overview | Patient |

### ❤️ Health Check

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/health` | Verify the API is running | Public |

---

## ⚙️ Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- [MongoDB](https://www.mongodb.com/) (local instance or MongoDB Atlas)
- npm

### 1. Clone the repository

```bash
cd medicare-api/server
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the `server/` directory:

```env
PORT=5000

MONGO_URI=mongodb://localhost:27017/medicare

JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret

CLIENT_URL=http://localhost:5173

NODE_ENV=development
```

| Variable | Description |
|---|---|
| `PORT` | Port the server listens on |
| `MONGO_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Secret used to sign access tokens |
| `JWT_REFRESH_SECRET` | Secret used to sign refresh tokens |
| `CLIENT_URL` | Allowed frontend origin for CORS |
| `NODE_ENV` | `development` or `production` |

> ⚠️ **Never commit your `.env` file to version control.** Use long, random, unique values for both JWT secrets in production.

### 4. Start the server

```bash
npm run dev
```

The API is now available at **http://localhost:5000**.

### 5. Verify the installation

```bash
curl http://localhost:5000/api/health
```

Then open the interactive documentation at **http://localhost:5000/api-docs**.

---

## 🛡️ Security

| Protection | Implementation |
|---|---|
| **Token theft (XSS)** | Auth tokens stored in HTTP-only cookies |
| **Session security** | Short-lived access tokens with refresh-token flow |
| **Credential safety** | Passwords hashed with bcryptjs — never stored in plain text |
| **Unauthorized access** | Role-Based Access Control on protected routes |
| **Data isolation** | Resource-ownership validation on user-specific data |
| **Header attacks** | Helmet security headers |
| **Cross-origin abuse** | Strict CORS configuration |
| **Brute force / DoS** | Express Rate Limit |
| **Payload abuse** | Request body size limits |
| **Bad input** | Mongoose schema validation and request validators |
| **Information leakage** | Centralized error handling and 404 handling |
| **Secrets exposure** | Configuration through environment variables |

---

## 🗺️ Roadmap

- [ ] Automated test suite (Jest + Supertest)
- [ ] Docker and Docker Compose support
- [ ] CI/CD pipeline with GitHub Actions
- [ ] Email notifications for appointment updates
- [ ] Pagination, filtering and search on list endpoints
- [ ] Audit logging for sensitive medical data access

---

## ✅ Project Status

The backend API is **feature-complete**, covering:

- ✔ Authentication and authorization
- ✔ Patient, doctor and department management
- ✔ Appointment management
- ✔ Medical records and prescriptions
- ✔ Role-based dashboards
- ✔ Swagger API documentation
- ✔ Security middleware and centralized error handling

---

## 👨‍💻 Author

**Umair**
BSCS Student | Full Stack Web Developer

**Skills:** Node.js · Express.js · React · MongoDB · JavaScript · C++ · SQL

[![GitHub](https://img.shields.io/badge/GitHub-Profile-181717?logo=github&logoColor=white)](https://github.com/your-username)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?logo=linkedin&logoColor=white)](https://linkedin.com/in/your-profile)

---

<div align="center">

⭐ If you find this project useful, consider giving it a star!

</div>