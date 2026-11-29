``# College Management System — RBAC REST API

A backend-only REST API for a College Management System built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **JWT Authentication**, **bcrypt**, and **Role-Based Access Control (RBAC)** with resource ownership enforcement.

---

## Tech Stack
- **Runtime & Framework**: Node.js, Express.js
- **Database & ODM**: MongoDB, Mongoose
- **Authentication & Security**: JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `helmet`, `cors`
- **Validation & Logging**: `express-validator`, `morgan`, `dotenv`

---

## Project Structure
```text
src/
├── config/
│   ├── db.js                  # Mongoose connection setup
│   └── env.js                 # Environment variable validation & export
├── controllers/
│   ├── adminAttendanceController.js
│   ├── adminDepartmentController.js
│   ├── adminSubjectController.js
│   ├── adminUserController.js
│   ├── authController.js
│   ├── facultyController.js
│   └── studentController.js
├── middleware/
│   ├── auth.js                # JWT verification + active user check
│   ├── error.js               # 404 & centralized error handler
│   ├── role.js                # authorize(...roles) RBAC guard
│   └── validate.js            # express-validator & ObjectId checks
├── models/
│   ├── Attendance.js          # Unique compound index (subject, student, date)
│   ├── Department.js
│   ├── Role.js                # Seeded roles (admin, faculty, student)
│   ├── Subject.js
│   └── User.js                # Password select:false + bcrypt pre-save hook
├── routes/
│   ├── adminRoutes.js
│   ├── authRoutes.js
│   ├── facultyRoutes.js
│   └── studentRoutes.js
├── seeds/
│   ├── seed.js                # CLI seed script (npm run seed)
│   └── startupSeed.js         # Idempotent role & admin seeding helpers
├── utils/
│   ├── apiResponse.js
│   ├── AppError.js
│   ├── asyncHandler.js
│   ├── constants.js
│   ├── date.js
│   └── pagination.js
├── app.js                     # Express app configuration
└── server.js                  # Server bootstrap & graceful shutdown
```

---

## Setup & Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```

   | Variable | Description | Example / Default |
   | --- | --- | --- |
   | `PORT` | HTTP server port | `5000` |
   | `NODE_ENV` | Environment mode (`development`, `production`, `test`) | `development` |
   | `MONGODB_URI` | MongoDB connection URI | *(required)* |
   | `JWT_SECRET` | Secret key for signing JWTs | *(required)* |
   | `JWT_EXPIRES_IN` | JWT lifetime | `1d` |
   | `BCRYPT_SALT_ROUNDS` | Bcrypt hashing cost factor (>= 4) | `10` |
   | `ADMIN_NAME` | Default seeded admin name | *(required for seed)* |
   | `ADMIN_EMAIL` | Default seeded admin email | *(required for seed)* |
   | `ADMIN_PASSWORD` | Default seeded admin password | *(required for seed)* |

3. **Seed roles and default admin**
   ```bash
   npm run seed
   ```

4. **Start the server**
   ```bash
   npm start
   # or for development auto-reload:
   npm run dev
   ```

---

## Roles & Permission Matrix

Predefined roles (`admin`, `faculty`, `student`) are stored as constants and seeded into the `roles` collection at startup.

| Action | Admin | Faculty | Student |
| --- | :---: | :---: | :---: |
| Create / update / delete users | Yes | No | No |
| Modify user roles | Yes | No | No |
| Manage departments & subjects | Yes | No | No |
| View subjects | All | Assigned only | Enrolled only |
| View subject students | All (via subject) | Assigned subjects only | No |
| Mark / update attendance | No | Assigned subjects only | No |
| View attendance | All | Assigned subjects only | Own records only |

- **401 Unauthorized**: Missing, invalid, or expired JWT, or inactive user account.
- **403 Forbidden**: Authenticated user lacks the required role or attempts to access another user's/faculty's resource.

---

## API Documentation

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "...",
  "data": {},
  "meta": {
    "total": 10,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPrevPage": false
  }
}
```
List endpoints support `?page=1&limit=10` pagination query parameters.

### Health
- `GET /health` — Check API availability.

### Authentication (`/api/auth`)
- `POST /api/auth/login` — Authenticate with `{ email, password }` and receive `{ token, user }`. Public registration is disabled.
- `GET /api/auth/me` — Get current authenticated user profile *(Bearer token required)*.

### Admin (`/api/admin`, role: `admin`)
- **Users**
  - `POST /api/admin/users` — Create user (`name`, `email`, `password`, `role`, optional `department`, `rollNumber`, `year`, `semester`, `employeeId`, `isActive`).
  - `GET /api/admin/users` — List users (filters: `role`, `department`, `isActive`, `search`, `page`, `limit`).
  - `GET /api/admin/users/:id` — Get user by ID.
  - `PUT /api/admin/users/:id` — Update user fields (re-hashes `password` if provided).
  - `PATCH /api/admin/users/:id/role` — Change user role (`{ role }`).
  - `DELETE /api/admin/users/:id` — Delete user and remove subject references.
- **Departments**
  - `POST /api/admin/departments` — Create department (`name`, `code`, optional `description`).
  - `GET /api/admin/departments` — List departments (`search`, `page`, `limit`).
  - `GET /api/admin/departments/:id` — Get department by ID.
  - `PUT /api/admin/departments/:id` — Update department.
  - `DELETE /api/admin/departments/:id` — Delete department (blocked with `409` if referenced by users/subjects).
- **Subjects**
  - `POST /api/admin/subjects` — Create subject (`name`, `code`, `department`, `semester`, `credits`, optional `faculty`, `students`).
  - `GET /api/admin/subjects` — List subjects (`department`, `faculty`, `semester`, `search`, `page`, `limit`).
  - `GET /api/admin/subjects/:id` — Get subject by ID.
  - `PUT /api/admin/subjects/:id` — Update subject.
  - `DELETE /api/admin/subjects/:id` — Delete subject and its attendance records.
  - `PATCH /api/admin/subjects/:id/assign-faculty` — Assign or unassign faculty (`{ facultyId }`).
  - `POST /api/admin/subjects/:id/enroll` — Enroll students (`{ studentIds: [...] }` or `{ studentId }`).
  - `DELETE /api/admin/subjects/:id/enroll` — Unenroll students (`{ studentIds: [...] }`, `{ studentId }`, or `?studentId=`).
- **Attendance**
  - `GET /api/admin/attendance` — View all attendance records (`subjectId`, `studentId`, `date`, `status`, `page`, `limit`).

### Faculty (`/api/faculty`, role: `faculty`)
- `GET /api/faculty/subjects` — List subjects assigned to the authenticated faculty.
- `GET /api/faculty/subjects/:id/students` — List enrolled students for an assigned subject (`403` if not assigned).
- `POST /api/faculty/attendance` — Bulk mark attendance for an assigned subject & date:
  ```json
  {
    "subjectId": "<subjectId>",
    "date": "2026-11-28",
    "records": [
      { "studentId": "<studentId>", "status": "present" }
    ]
  }
  ```
- `PUT /api/faculty/attendance/:id` — Update an attendance entry (`{ status, date? }`) for an assigned subject (`403` if owned by another faculty).
- `GET /api/faculty/subjects/:id/attendance` — View attendance records for an assigned subject (`date`, `studentId`, `status`, `page`, `limit`).

### Student (`/api/student`, role: `student`)
- `GET /api/student/profile` — View own student profile.
- `GET /api/student/subjects` — List enrolled subjects.
- `GET /api/student/attendance` — View own attendance records (optional `?subjectId=`, `?status=`, `?date=`, `page`, `limit`).


## RBAC Implementation

**Authentication**
- On login (email + password), a JWT is issued. Passwords are hashed with bcrypt.
- The auth middleware verifies the token and attaches the user (id, role) to the request.

**Role-based authorization**
- The role middleware (`authorize('admin' | 'faculty' | 'student')`) checks the role from the token and returns 403 if it does not match.

**Permission matrix**

| Functionality | Admin | Faculty | Student |
|---|---|---|---|
| Create users | Yes | No | No |
| Create subjects | Yes | No | No |
| View subjects | Yes | Yes | Yes |
| Mark attendance | No | Yes | No |
| View attendance | Yes | Yes (own subjects) | Yes (own only) |
| Modify user roles | Yes | No | No |

**Ownership-based authorization**
- A faculty member can mark, update or view attendance only for subjects assigned to them. Other faculty's subjects return 403.
- A student can view only their own profile, subjects and attendance, and cannot modify attendance.

**401 vs 403**
- 401: not authenticated (missing or invalid token).
- 403: authenticated but not allowed (wrong role or not the owner).

## Limitations
- No refresh tokens or token revocation.
- No rate limiting.
- No automated tests; APIs were tested manually with Postman.
- Public registration is disabled; the first admin is created by the seed script.
