# Salary API (Node.js + TypeScript + Prisma)

Features:
- JWT (httpOnly cookie) authentication
- Employee management
- Attendance marking (half day if < 8 hours)
- Salary calculation with tax slabs, PF, deductions
- Payroll distribution and history

## Setup

1. Install dependencies
   ```bash
   npm install
   ```

2. Create a PostgreSQL database and set `DATABASE_URL` in `.env` (see .env.example)

3. Initialize Prisma
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. (Optional) Seed an admin user:
   ```ts
   // Use Prisma Studio or create via script: create a user with role ADMIN
   ```

5. Run in dev:
   ```bash
   npm run dev
   ```

## Endpoints

A. Authentication
- POST /auth/login { email, password }
- POST /auth/logout

B. Employees
- POST /employees (HR/ADMIN) create employee
- GET /employees/:id (self or HR/ADMIN)

C. Attendance
- POST /attendance/mark { employeeId, date, hoursWorked }

D. Salary calculation
- POST /salary/calculate { employeeId, month } (HR/ADMIN)
- GET /salary/:employeeId?month=YYYY-MM

E. Payroll
- POST /payroll/distribute { month } (HR/ADMIN)
- GET /payroll/history?month=YYYY-MM

## Notes
- Default user password for created employees is `password123` (change in production).
- Tax slabs are example; adjust per requirements in src/services/salaryService.ts