# Sales Records Management System (SRMS)

A full-stack web application for **DAP Enterprises Ltd** — a building tools and construction materials company in Kigali, Rwanda. SRMS automates sales recording, inventory management, user administration, reporting, and analytics.

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React (Vite), React Router, Axios, Tailwind CSS, Recharts, React Hook Form, React Toastify, jsPDF, html2canvas |
| Backend | Node.js, Express.js, MySQL, Express Session, bcryptjs, express-validator |
| Database | MySQL (auto-created) |

## Prerequisites

- **Node.js** v18 or higher
- **MySQL** v8.0 or higher (server must be running)
- **npm** v9 or higher

## Installation

### 1. Clone / Extract the Project

```bash
cd ZARADUHAYEMUNEZERO_EGIDE_NATIONAL_PRACTICAL_EXAM_2026
```

### 2. Install Dependencies

```bash
npm install
```

This installs root, backend, and frontend dependencies automatically.

### 3. Environment Setup

Copy the example environment file (already provided as `backend/.env`):

```bash
# backend/.env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=SRMS
SESSION_SECRET=srms_dap_enterprises_secret_key_2026
FRONTEND_URL=http://localhost:5173
```

Update `DB_PASSWORD` to match your MySQL root password.

### 4. Database Setup

**No manual setup required.** When the backend starts, it automatically:

1. Creates the `SRMS` database (if it doesn't exist)
2. Creates all tables with primary keys, foreign keys, and indexes
3. Creates the default admin account
4. Seeds sample data (if the database is empty)

### 5. Run the Application

```bash
npm run dev
```

This starts both servers concurrently:

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000 |

## Default Login Credentials

| Field | Value |
|-------|-------|
| Username | `chaban` |
| Password | `mama@20066` |
| Role | admin |

## Project Structure

```
├── backend/
│   ├── config/          # Database configuration
│   ├── controllers/     # Request handlers
│   ├── database/        # Auto-init & seeding
│   ├── middleware/      # Auth & validation
│   ├── routes/          # API routes
│   └── server.js        # Entry point
├── frontend/
│   └── src/
│       ├── components/  # Reusable UI components
│       ├── context/     # Auth & theme providers
│       ├── layouts/     # Dashboard layout
│       ├── pages/       # Application pages
│       ├── services/    # API client
│       └── utils/       # Formatters & PDF export
└── package.json         # Root scripts
```

## Features

- Session-based authentication with protected routes
- Dashboard with statistics cards and Recharts analytics
- Full CRUD for Users, Items, and Sales
- Automatic stock management on sales create/update/delete
- Sales Details view with search and filters
- Reporting center (Daily, Weekly, Monthly, Yearly, Custom)
- PDF export and print functionality
- Global search across all modules
- Dark mode support
- Responsive design (desktop, tablet, mobile)
- Low stock alerts

## API Documentation

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login with username/password |
| POST | `/api/auth/logout` | Destroy session |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/change-password` | Change password |
| PUT | `/api/auth/profile` | Update profile |

### Users

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List users (search, pagination) |
| POST | `/api/users` | Create user |
| PUT | `/api/users/:id` | Update user |
| DELETE | `/api/users/:id` | Delete user |

### Items

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/items` | List items (search, pagination) |
| GET | `/api/items/all` | All items (for dropdowns) |
| POST | `/api/items` | Create item |
| PUT | `/api/items/:id` | Update item |
| DELETE | `/api/items/:id` | Delete item |

### Sales

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sales` | List sales (search, filter, pagination) |
| GET | `/api/sales/:id` | Get sale with details |
| POST | `/api/sales` | Create sale |
| PUT | `/api/sales/:id` | Update sale |
| DELETE | `/api/sales/:id` | Delete sale (restores stock) |

### Sales Details

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sales-details` | List all sales details |
| GET | `/api/sales-details/:id` | Get single detail |

### Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Daily report |
| GET | `/api/reports/weekly` | Weekly report |
| GET | `/api/reports/monthly` | Monthly report |
| GET | `/api/reports/yearly` | Yearly report |
| GET | `/api/reports/custom?from=&to=` | Custom date range |

### Dashboard & Search

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | Dashboard statistics & charts |
| GET | `/api/search?q=` | Global search |

## Business Rules

1. Quantity sold cannot exceed available stock
2. Deleting sales restores stock automatically
3. Editing sales recalculates stock correctly
4. Every sale is linked to the logged-in user
5. Duplicate usernames are not allowed
6. Negative quantities and prices are rejected

## Troubleshooting

**MySQL connection failed**
- Ensure MySQL service is running
- Verify credentials in `backend/.env`
- Check that port 3306 is accessible

**Port already in use**
- Change `PORT` in `backend/.env` or Vite port in `frontend/vite.config.js`

**Session/login issues**
- Ensure `withCredentials: true` is set (already configured)
- Clear browser cookies and retry

## License

Developed for DAP Enterprises Ltd — National Practical Exam 2026.
