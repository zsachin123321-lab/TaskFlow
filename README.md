# TaskFlow

A responsive task management app: React (Vite), Node.js (Express) and persistent SQLite. Includes task counts, inline status updates, search, filtering, and confirmed deletion.

## Prerequisites
Node.js 22.12 or newer (LTS) and npm.

## Run
Open two terminals in the repository root. On Windows PowerShell use `npm.cmd` if `npm` is blocked by execution policy.
Backend (terminal 1):

    cd backend
    npm install
    cp .env.example .env     # Windows: copy .env.example .env
    npm start

Frontend (terminal 2):

    cd frontend
    npm install
    cp .env.example .env     # Windows: copy .env.example .env
    npm run dev

Open http://localhost:5173

## Environment variables
| File | Name | Default | Purpose |
|---|---|---|---|
| backend/.env | PORT | 4000 | API port |
| backend/.env | DB_FILE | tasks.db | SQLite file |
| frontend/.env | API_URL | http://localhost:4000 | Dev proxy target |

## Database
No manual setup. SQLite tables for tasks, users and sessions are created on first start. Existing tasks without an owner are assigned to the first registered account.

## Tests
Tests require dependencies installed.

    cd backend
    npm test

## API
| Method | Path | Success | Errors |
|---|---|---|---|
| GET | /api/tasks?search=&status= | 200 | 400, 500 |
| GET | /api/tasks/:id | 200 | 404, 500 |
| POST | /api/tasks | 201 | 400, 500 |
| PUT | /api/tasks/:id | 200 | 400, 404, 500 |
| DELETE | /api/tasks/:id | 204 | 404, 500 |

Body: `title` (required, 3-120), `description`, `status` (to_do, in_progress, completed), `due_date` (YYYY-MM-DD).

## Assumptions, trade-offs, limits
- Username and password login; each user sees only their own tasks.
- PUT replaces the whole task; omitted optional fields are reset.
- Search is case-insensitive for English letters only (SQLite LIKE).
- No password reset, login rate limit or Docker setup. Deployment configuration is included; live deployment must be verified.
- Tests cover the backend only. The Vite proxy is for development. Production uses Express to serve the frontend and API on the same origin.

## Verification status
Automated tests and production build must be run after dependency installation.

## Screenshots
**Not included:** Capture real dashboard and create/edit screenshots after running locally. Do not represent mockups as application screenshots.

## Sorting and pagination
`GET /api/tasks?sort=newest|oldest|due|title&page=1&limit=5`. The total number of matches is in the `X-Total-Count` header. Without `page` or `limit`, all matches are returned.

## Authentication
Passwords are hashed with scrypt. Sessions last 7 days in an HttpOnly cookie. All task routes return 401 without a login.

| Method | Path |
|---|---|
| POST | /api/auth/register |
| POST | /api/auth/login |
| POST | /api/auth/logout |
| GET | /api/auth/me |

## Production deployment (single service)

Use a Node 22.12+ host with persistent writable storage. A Render Blueprint (`render.yaml`) is included with a Starter service and 1 GB persistent disk; check current pricing before applying it. Deploy from the repository root.

- Build command: `npm --prefix backend install && npm --prefix backend run build`
- Start command: `npm --prefix backend start`
- Set `NODE_ENV=production` and `DB_FILE=/data/tasks.db` if the disk is mounted at `/data`.
- Let the hosting platform provide `PORT`.
- Use exactly one running instance with SQLite; do not use ephemeral storage for real accounts/tasks.

Express serves the Vite build and `/api` on the same origin. Local development still uses two terminals.

### Local production-mode check (PowerShell, from repository root)

```powershell
npm.cmd --prefix backend run build
$env:NODE_ENV='production'
$env:PORT='4001'
$env:DB_FILE='test-production.db'
npm.cmd --prefix backend start
```

Open `http://localhost:4001`. In another terminal run `npm.cmd --prefix backend test`. Stop the server with Ctrl+C and remove the temporary database only after testing. Never set `NODE_ENV=production` on plain HTTP for real users: authentication cookies require HTTPS.

### Post-deployment checks

Register a test account, create/edit/delete a task, reload the page, verify persistence after restart, test logout and login again, and check sorting/pagination. Do not use real credentials for a public demo.
