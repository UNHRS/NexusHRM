# Nexus HRM

Nexus HRM is a full-stack human resources management app with real authentication, PostgreSQL persistence, role-based permissions, employee and department CRUD, attendance tracking, leave workflows, deterministic payroll, Selenium QA tests, and Postman/Newman API tests.

## Stack

- Backend: Node.js, Express, Prisma, PostgreSQL
- Frontend: React, TypeScript, Vite, Tailwind CSS, TanStack Query, [React Bits](https://reactbits.dev)
- Auth: JWT in an httpOnly cookie, bcrypt password hashing
- QA: node:test (API), Vitest (client), pytest + Selenium (browser), Postman/Newman

## Project layout

```text
client/src/
  app/          router, route guards, app root
  components/   ui/ (shared controls), layout/ (shell), react-bits/ (vendored animated components)
  features/     one folder per area: its pages, forms and api.ts hooks
  lib/          API client, dates, formatting, permissions, types
server/src/
  routes/       HTTP only: validate input, check the role, call a service
  services/     business rules and transactions
  middleware/   authentication, roles, errors
  utils/        dates, validation, audit, document storage
```

To add a page, create it in `client/src/features/`, register it in `client/src/app/router.tsx`, and list it in `client/src/components/layout/navigation.ts`.

## First-Time Setup

Assumes Node.js, npm, Docker, and Docker Compose are installed.

```bash
./scripts/setup.sh
```

Manual setup (the app uses Docker Postgres on port `55432` so it does not collide with a local PostgreSQL service):

```bash
docker compose up -d postgres adminer
cd server
cp .env.example .env
npm install
npx prisma migrate deploy
npm run seed

cd ../client
npm install
```

### Updating an existing checkout

```bash
cd server && npm install && npx prisma migrate deploy
cd ../client && npm install
```

## Run the App

```bash
./scripts/run-dev.sh
```

Then open:

- Frontend: http://localhost:5173
- API health: http://localhost:5000/health
- Adminer: http://localhost:8080

If `55432` is unavailable, choose another host port and keep `DATABASE_URL` in `server/.env` aligned:

```bash
POSTGRES_PORT=55433 docker compose up -d postgres adminer
DATABASE_URL=postgresql://postgres:postgres@localhost:55433/nexus_hrm
```

## Seeded Users

All seeded users use password `password123`.

| Role | Username |
| --- | --- |
| ADMIN | `admin` |
| MANAGER | `manager.recruitment` |
| MANAGER | `manager.docs` |
| EMPLOYEE | `employee.aasha` |
| EMPLOYEE | `employee.bibek` |
| EMPLOYEE | `employee.mina` |
| EMPLOYEE | `employee.prakash` |
| EMPLOYEE | `employee.sabina` |
| EMPLOYEE | `employee.niraj` |

## Main Workflows

- Admins can manage employees and departments, view company-wide attendance, and approve/reject any pending leave.
- Managers can view direct-report attendance and approve/reject leave for direct reports.
- Employees can update limited profile fields, check in/out, submit leave, and view their own attendance and leave history.
- Rejecting leave requires a reason, which the employee sees with the decision.
- Check-ins after `LATE_AFTER` (10:15 by default) are marked late. Every late day after the third in a month is deducted from pay.
- Admins can generate monthly payroll from attendance and approved leave, review Decimal-backed payslips, and finalize runs to lock recalculation.
- Employees can view finalized payslips at `/employee/payslips`.

## API

Base URL: `http://localhost:5000/api`

Key route groups:

- `/auth`: login, logout, current user
- `/employees`: role-aware employee read and admin CRUD
- `/departments`: department CRUD
- `/attendance`: check-in/out, own/team/all attendance
- `/leave`: apply, own history, pending approvals, approve/reject
- `/payroll`: generate/finalize runs, admin history, and finalized employee payslips
- `/holidays`: public holiday calendar and admin CRUD
- `/documents`: employee document upload, download, expiry, and deletion
- `/announcements`: role-scoped active announcements
- `/recruitment`: job openings and candidates
- `/reports`: overview and monthly trends
- `/audit-logs`: paginated admin audit history

Use the Postman collection in `postman/` for executable API documentation.

```bash
./scripts/run-postman.sh
```

The Newman HTML report is written to `postman/report.html`.

## Phase 2 screens

- Admin holidays: `/admin/holidays`
- Admin announcements: `/admin/announcements`
- Admin audit log: `/admin/audit-log`
- Shared employee documents: `/documents`
- Report trends: `/reports/trends`

Uploaded documents are stored locally under `server/uploads/documents/` and are intentionally ignored by Git.

## Tests

The API tests reset their database, so they only run against one whose name ends in `_test`:

```bash
docker compose exec postgres createdb -U postgres nexus_hrm_test
cd server
export DATABASE_URL=postgresql://postgres:postgres@localhost:55432/nexus_hrm_test
npx prisma migrate deploy && npm test
```

Client type check and unit tests:

```bash
cd client && npm run typecheck && npm test
```

## Browser QA Suite

The app and seeded DB must already be running.

```bash
cd qa
pip install -r requirements.txt
pytest --html=report.html --self-contained-html
```

Or from the repo root:

```bash
./scripts/run-tests.sh
```

## Useful Scripts

```bash
./scripts/setup.sh       # first-time setup
./scripts/run-dev.sh     # run Postgres, API, and frontend
./scripts/seed-reset.sh  # reset and reseed database
./scripts/run-tests.sh   # run Selenium QA suite
./scripts/run-postman.sh # run Newman API suite
./scripts/backup-db.sh   # write timestamped SQL backup to backups/
```

## Environment

Server settings live in `server/.env`.

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:55432/nexus_hrm
JWT_SECRET=change_this_secret
PORT=5000
```

`JWT_SECRET` must be at least 16 characters, and the placeholder is refused when `NODE_ENV=production`. `server/.env.example` lists the optional settings: allowed origins, time zone, late threshold and upload folder.

The client calls `/api` on its own origin. In development Vite forwards that to `http://localhost:5000`; set `API_PROXY_TARGET` to use another address. In production, serve `client/dist` and proxy `/api` to the server.

Use `localhost:55432` in `DATABASE_URL` for the default Docker setup.

## Payroll workflow

1. Sign in as `admin`.
2. Open **Payroll**, choose a month and year, and select **Generate payroll**.
3. Review the attendance, unpaid leave, late deduction, gross, deductions, and net columns.
4. Select **Finalize payroll** to lock the run. Finalized runs cannot be recalculated.
5. Sign in as an employee and open **Payslips** to view finalized results.

Future months cannot be generated, and an employee with a finalized payslip cannot be deleted. Payroll requires a salary structure for every employee. The seed creates salary structures for all demo users. Newly created employees must receive a salary structure before they can be included in a payroll run.
