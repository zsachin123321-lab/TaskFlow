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
No manual setup. The SQLite file and `tasks` table are created on first start.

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
- Single user, no authentication.
- PUT replaces the whole task; omitted optional fields are reset.
- Search is case-insensitive for English letters only (SQLite LIKE).
- No pagination, sorting controls or deployment.
- Tests cover the backend only. The Vite proxy is for development.

## Verification status
Automated tests and production build must be run after dependency installation.

## Screenshots
**Not included:** Capture real dashboard and create/edit screenshots after running locally. Do not represent mockups as application screenshots.
