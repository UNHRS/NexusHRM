# Nexus HRM

An HR management app for employees, attendance, leave, payroll, recruitment and documents, with separate views for admins, managers and employees.

![Admin dashboard with headcount, attendance today, and leave requests waiting for a decision](docs/screenshots/dashboard.png)

## Quick start

You need Docker, and Node.js 22 or later.

```bash
git clone https://github.com/UNHRS/NexusHRM.git
cd NexusHRM
./scripts/setup.sh     # database, dependencies and demo data
./scripts/run-dev.sh   # starts everything
```

Open http://localhost:5173 and sign in with the password `password123`:

| Role | Username |
| --- | --- |
| Admin | `admin` |
| Manager | `manager.recruitment` |
| Employee | `employee.aasha` |

`setup.sh` loads demo data, which **replaces anything already in the database**. To update an existing checkout and keep your data, run `npm install` in `server` and `client`, then `npx prisma migrate deploy` in `server`.

## Screenshots

| | |
| --- | --- |
| **Employees**<br>![Employee directory with search and filters](docs/screenshots/employees.png) | **Payroll**<br>![Payroll steps: generate, review, finalize](docs/screenshots/payroll.png) |
| **Recruitment**<br>![Candidates on a board with a column for each hiring stage](docs/screenshots/recruitment.png) | **Reports**<br>![Charts of pay, attendance and leave by month](docs/screenshots/reports.png) |
| **Employee view**<br>![An employee's day: check-in, monthly attendance, leave and latest payslip](docs/screenshots/employee.png) | **On a phone**<br><img src="docs/screenshots/mobile.png" alt="The employee view on a phone" width="220"> |

## Architecture

```mermaid
flowchart LR
    Browser["React client<br/>TypeScript, TanStack Query"]
    subgraph API["Express API"]
        direction TB
        Middleware["Middleware<br/>login, roles, errors"] --> Routes["Routes<br/>validate input"] --> Services["Services<br/>business rules"]
    end
    DB[("PostgreSQL")]
    Files[("Uploaded files<br/>local disk")]

    Browser -->|"/api, JWT in an httpOnly cookie"| Middleware
    API -->|Prisma| DB
    API --> Files
```

In development, Vite serves the client and forwards `/api` to the server.

| Part | Built with |
| --- | --- |
| Client | React, TypeScript, Vite, Tailwind CSS, TanStack Query, [React Bits](https://reactbits.dev) |
| API | Node.js, Express, Prisma, zod |
| Database | PostgreSQL |
| Tests | node:test, Vitest, Selenium, Postman |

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
./scripts/seed-reset.sh  # erase the database and reload demo data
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
