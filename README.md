# TaskFlow

A full-stack task management app where each user signs in and manages a private task list. It is built with React, Express and SQLite.

![React](https://img.shields.io/badge/React-19-20232a?logo=react)
![Vite](https://img.shields.io/badge/Vite-7-646cff?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express)
![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-003b57?logo=sqlite&logoColor=white)

**Live demo:** [taskflow-1n5h.onrender.com](https://taskflow-1n5h.onrender.com)
**Repository:** [github.com/zsachin123321-lab/TaskFlow](https://github.com/zsachin123321-lab/TaskFlow)

> The demo runs on Render's free plan. The first visit after inactivity can be slow, and accounts and tasks can be erased on restart or redeploy. Please use test data only.

TaskFlow was developed as a full-stack internship assignment for FordMatrix Solutions.

## Features

- Create, view, edit and delete tasks, with delete confirmation
- To Do, In Progress and Completed statuses, editable from the list
- Title search, status filter, sorting and pagination (5 per page)
- Task counts, completion progress and overdue labels
- User accounts with private task lists
- Server-side validation, clear feedback messages and a responsive layout

## Screenshots

Create a folder named `screenshots` in the project root and save your screenshots using these exact filenames:

| Screenshot | Filename | What to capture |
| --- | --- | --- |
| Dashboard | `dashboard.png` | Main task list with task cards/table and status information |
| Login | `login.png` | Login screen |
| Register | `register.png` | Account registration screen |
| Create task | `create-task.png` | Form for adding a new task |
| Edit task | `edit-task.png` | Edit form with an existing task's details |


Once the images are added, these links will display them on GitHub:

| Dashboard | Login |
| --- | --- |
| ![TaskFlow dashboard](screenshots/dashboard.png) | ![TaskFlow login](screenshots/login.png) |

| Create task | Edit task |
| --- | --- |
| ![Create task form](screenshots/create-task.png) | ![Edit task form](screenshots/edit-task.png) |

| Register | Mobile view |
| --- | --- |
| ![Register screen](screenshots/register.png) | ![Mobile view](screenshots/mobile-view.png) |

## Technology stack

- **Frontend:** React 19, Vite 7, plain CSS
- **Backend:** Node.js, Express 5
- **Database:** SQLite (better-sqlite3)
- **Authentication:** cookie sessions, scrypt password hashing
- **Testing:** `node:test`
- **Hosting:** Render

## Architecture

In development, Vite (port 5173) forwards `/api` requests to Express (port 4000). In production, Express serves both the built React app and the API.

```text
backend/src/     Express app, authentication, database, validation
backend/test/    API tests
frontend/src/    React components, API calls, styles
render.yaml      Render Blueprint
```

## Getting started

You need [Node.js](https://nodejs.org/) 22.12 or newer and Git. Commands are for Windows PowerShell; on Linux or macOS use `npm` and `cp`.

**Backend** (first terminal):

```powershell
git clone https://github.com/zsachin123321-lab/TaskFlow.git
cd TaskFlow/backend
npm.cmd install
Copy-Item .env.example .env
npm.cmd start
```

**Frontend** (second terminal, from the `TaskFlow` folder):

```powershell
cd frontend
npm.cmd install
Copy-Item .env.example .env
npm.cmd run dev
```

Open `http://localhost:5173` and create an account.

## Environment variables

| File or place | Name | Default | Purpose |
| --- | --- | --- | --- |
| `backend/.env` | `PORT` | `4000` | Server port |
| `backend/.env` | `DB_FILE` | `tasks.db` | SQLite file path |
| `frontend/.env` | `API_URL` | `http://localhost:4000` | Development proxy target |
| Host or shell | `NODE_ENV` | not set | `production` serves the built frontend and requires secure cookies |

## Production build

From the project root:

```powershell
npm.cmd --prefix backend install
npm.cmd --prefix backend run build
$env:NODE_ENV = "production"
npm.cmd --prefix backend start
```

Open `http://localhost:4000`. Production cookies require HTTPS, although some browsers allow `localhost`. Afterwards, stop the server and run `Remove-Item Env:NODE_ENV`.

## Database

Tables are created automatically on first start:

- `users`: username and salted password hash
- `sessions`: hashed session token and expiry time
- `tasks`: title, description, status, due date, timestamps and owner

## REST API

| Method | Endpoint | Purpose | Success | Errors |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | Create account | 201 | 400, 409, 500 |
| POST | `/api/auth/login` | Log in | 200 | 400, 401, 500 |
| POST | `/api/auth/logout` | Log out | 204 | 500 |
| GET | `/api/auth/me` | Current user | 200 | 401, 500 |
| GET | `/api/tasks` | List tasks | 200 | 400, 401, 500 |
| GET | `/api/tasks/:id` | Get a task | 200 | 400, 401, 404, 500 |
| POST | `/api/tasks` | Create a task | 201 | 400, 401, 500 |
| PUT | `/api/tasks/:id` | Replace a task | 200 | 400, 401, 404, 500 |
| DELETE | `/api/tasks/:id` | Delete a task | 204 | 400, 401, 404, 500 |

All `/api/tasks` routes require login.

- **Register and login body:** `username` (3 to 30 letters, numbers or `_`) and `password` (8 to 128 characters).
- **Task body:** `title` (required, 3 to 120 characters), `description`, `status` (`to_do`, `in_progress`, `completed`) and `due_date` (`YYYY-MM-DD`). `PUT` resets omitted optional fields.
- **List query:** `search`, `status`, `sort` (`newest`, `oldest`, `due`, `title`), `page` and `limit` (1 to 100). Without `page` or `limit`, all matches are returned. `X-Total-Count` gives the total.

## Security

Passwords are salted and hashed. Session cookies are `HttpOnly`, `SameSite=Strict`, `Secure` in production and valid for 7 days. Only a hash of each session token is stored.

## Testing

```powershell
npm.cmd --prefix backend install
npm.cmd --prefix backend test
```

Five backend API tests cover validation, task create/update/filter/delete, sorting and pagination, login protection and user isolation. There are no frontend tests.

## Deployment

The demo runs as one Node.js web service on Render's free plan.

- **Build:** `npm --prefix backend install && npm --prefix backend run build`
- **Start:** `npm --prefix backend start`
- **Variables:** `NODE_ENV=production`, `NODE_VERSION=22.16.0`, `DB_FILE=./tasks.db`

## Assumptions and trade-offs

- SQLite keeps setup simple, but data is not durable without a persistent disk.
- Task counts are calculated in the browser, which would be slow for very large lists.
- Accounts are personal; there are no teams or shared tasks.

## Known limitations

- No password reset, login rate limiting or Docker setup
- Expired sessions are not removed automatically
- Case-insensitive search works only for English letters
- A failed delete shows its error behind the confirmation dialog

## Future improvements

Persistent database storage, rate limiting, frontend tests and continuous integration.
