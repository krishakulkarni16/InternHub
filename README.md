# InternHub – Internship Management System

A full-stack web application for managing internships across students, faculty, and admin roles.

## Tech Stack
- **Frontend:** HTML5, CSS3, JavaScript, Bootstrap 5
- **Backend:** Node.js, Express.js
- **Database:** MySQL
- **Auth:** JWT (JSON Web Tokens)
- **File Upload:** Multer

---

## Project Structure
```
internship-system/
├── config/
│   ├── db.js              # MySQL connection pool
│   └── schema.sql         # Database schema & seed
├── controllers/
│   ├── authController.js
│   ├── internshipController.js
│   ├── applicationController.js
│   └── adminController.js
├── middleware/
│   └── auth.js            # JWT authentication & role guard
├── routes/
│   ├── auth.js
│   ├── internships.js
│   ├── applications.js
│   └── admin.js
├── public/
│   ├── index.html         # Login / Register page
│   └── dashboard.html     # Main dashboard (all roles)
├── uploads/               # Offer letters stored here
├── server.js
├── .env.example
└── package.json
```

---

## Setup Instructions

### 1. Prerequisites
- Node.js v16+
- MySQL 8.0+

### 2. Clone / Download the Project
```bash
cd internship-system
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Setup Database
Open MySQL Workbench or CLI:
```sql
source config/schema.sql
```
This creates the `internship_db` database with all tables and a default admin account.

### 5. Configure Environment
```bash
cp .env.example .env
```
Edit `.env` with your MySQL credentials:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=internship_db
JWT_SECRET=change_this_to_something_secret
PORT=3000
```

### 6. Start the Server
```bash
node server.js
```
Visit: **http://localhost:3000**

---

## Default Credentials
| Role  | Email           | Password |
|-------|----------------|----------|
| Admin | admin@ims.com  | password |

Register new student/faculty accounts from the homepage.

---

## API Endpoints

### Auth
| Method | Endpoint                   | Description         |
|--------|---------------------------|---------------------|
| POST   | /api/auth/register        | Register user       |
| POST   | /api/auth/login           | Login               |
| PUT    | /api/auth/change-password | Change password     |

### Internships
| Method | Endpoint                  | Role              |
|--------|--------------------------|-------------------|
| GET    | /api/internships         | All (authenticated)|
| GET    | /api/internships/my      | Faculty           |
| GET    | /api/internships/:id     | All               |
| POST   | /api/internships         | Faculty / Admin   |
| PUT    | /api/internships/:id     | Faculty / Admin   |
| DELETE | /api/internships/:id     | Faculty / Admin   |

### Applications
| Method | Endpoint                      | Role            |
|--------|------------------------------|-----------------|
| POST   | /api/applications            | Student         |
| GET    | /api/applications/my         | Student         |
| GET    | /api/applications            | Faculty / Admin |
| PUT    | /api/applications/:id/status | Faculty / Admin |

### Admin
| Method | Endpoint              | Role          |
|--------|-----------------------|---------------|
| GET    | /api/admin/dashboard  | Admin/Faculty |
| GET    | /api/admin/students   | Admin/Faculty |
| GET    | /api/admin/faculty    | Admin         |
| DELETE | /api/admin/users/:id  | Admin         |
| GET    | /api/admin/reports    | Admin/Faculty |

---

## Features by Role

### 👨‍🎓 Student
- Browse & search internships with filters
- Apply with optional offer letter upload
- Track application status in real-time
- View complete application history

### 👩‍🏫 Faculty
- Post, edit, delete internships
- Review and update application statuses
- Generate filtered reports
- Monitor student progress

### 🔐 Admin
- Full system access
- Manage all students and faculty
- Delete user accounts
- Generate comprehensive reports
- Export reports to CSV

---

## File Upload
- Offer letters stored in `/uploads/` directory
- Supported formats: PDF, JPG, PNG
- Max file size: 5MB
- Accessible at: `/uploads/filename`
