# Mini Trello

Team task and project management app with a digital kanban board.
Final project (Proyek Akhir), **Soal 2: Sistem Manajemen Tugas & Proyek Tim**, for Pemrograman Web & Manajemen Basis Data.

## Tech stack

- Node.js + Express.js
- MySQL via `mysql2/promise` (connection pool)
- EJS templates + Bootstrap 5
- `bcrypt` (password hashing), `express-session` (login sessions), `Joi` (server-side validation)

## Features

| Role | What they can do |
|---|---|
| **Project Manager (PM)** | Create and delete projects, add and delete tasks, set a deadline, assign a task to a team member, see which member works on which project |
| **Team Member** | See every project and task assigned to them, move their own tasks between To Do, In Progress and Done, comment on tasks |

All pages and endpoints are protected on the server by role (RBAC). A member who opens a PM-only URL gets a 403 page.

## Requirements

- Node.js 18 or newer
- MySQL server running locally (or reachable from your machine)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create your `.env` file from the example and fill in your own MySQL credentials:
   ```bash
   # Windows (PowerShell / cmd)
   copy .env.example .env
   # macOS / Linux
   cp .env.example .env
   ```
   | Variable | Meaning |
   |---|---|
   | `DB_HOST` | MySQL host, usually `localhost` |
   | `DB_USER` | MySQL user, usually `root` |
   | `DB_PASSWORD` | MySQL password (can be empty on a local setup) |
   | `DB_NAME` | Database name, default `mini_trello` |
   | `SESSION_SECRET` | Any long random string used to sign the session cookie |
   | `PORT` | Web server port, default `3000` |
3. Create the database, tables and demo data:
   ```bash
   npm run migrate
   ```
   > Warning: `migrate.js` **drops and recreates** all tables every time it runs. Do not run it on a database you want to keep.
4. Start the app:
   ```bash
   npm start
   ```
   Then open <http://localhost:3000>.

For development with auto-restart: `npm run dev`.

## Demo accounts

Created by `npm run migrate`. The password for all of them is `password123`.

| Role | Email |
|---|---|
| Project Manager | `pm@example.com` |
| Team Member | `member1@example.com` |
| Team Member | `member2@example.com` |

You can also create new accounts on the Register page.

## Project structure

```
app.js              entry point: session, flash messages, routes, error handlers
migrate.js          drops and creates tables, then seeds demo data
src/config/         db.js (connection pool)
src/routes/         URL -> middleware -> controller
src/middleware/     auth.js (login + RBAC), validate.js (Joi), errorHandler.js
src/schemas/        Joi schemas for each form
src/controllers/    request / response logic
src/services/       all SQL (parameterized queries)
views/              EJS templates (auth, projects, tasks, partials)
```

## Database

Four tables: `users`, `projects`, `tasks`, `comments`.

| Relationship | Foreign key | On delete |
|---|---|---|
| project created by a user | `projects.created_by` -> `users.id` | CASCADE |
| task belongs to a project | `tasks.project_id` -> `projects.id` | CASCADE |
| task assigned to a user | `tasks.assigned_to` -> `users.id` | SET NULL (task becomes unassigned) |
| comment belongs to a task | `comments.task_id` -> `tasks.id` | CASCADE |
| comment written by a user | `comments.user_id` -> `users.id` | CASCADE |

A member belongs to a project through task assignment (there is no separate membership table). Assigning a task to someone is what adds them to that project.

## Security

- Passwords are hashed with bcrypt (salted, cost factor 10). Plain passwords are never stored.
- Login state lives in `express-session`. Only `id`, `name` and `role` are kept in the session.
- Every request body is validated with Joi **before** it reaches a controller or a query. Unknown fields are stripped, so a user cannot inject extra fields such as `role`.
- All SQL uses parameterized queries (`?` placeholders).
- Access to a project or task is checked on the server, so guessing `/projects/<id>` or `/tasks/<id>` does not expose other people's data.
- Errors are handled in one central error handler. Users see a generic message for server errors, never a stack trace.

## Demo checklist (for the report, Bab III)

1. Register and log in as a PM and as a Member, and take a screenshot of each dashboard.
2. Submit a form with empty fields. The forms use `novalidate`, so Joi rejects the request on the server and shows the error messages.
3. As a Member, open a PM-only action (for example `POST /projects/1/delete`). The server returns 403.
4. Delete a project: its tasks and comments disappear (`ON DELETE CASCADE`). Delete a member: their tasks stay but become unassigned (`ON DELETE SET NULL`).
5. Run `npm run migrate` again to show that the script rebuilds all tables.


| Name | NIM | Role |
|---|---|---|
| TAVONGA JOHN JUNIOR GWENHURE  | 255314082 | 
| GILBERT GAFFIN PRAMUDYA  | 255314086|