# Mini Trello (Proyek Akhir, Soal 2)

Node.js + Express + MySQL (mysql2/promise pool) + EJS/Bootstrap, with bcrypt, express-session and Joi.

## Run
1. `npm install`
2. Copy `.env.example` to `.env` and set your MySQL credentials
3. `npm run migrate` (drops and recreates all tables, then seeds demo data)
4. `npm start`, then open http://localhost:3000

Demo logins (password `password123`): `pm@example.com`, `member1@example.com`, `member2@example.com`

## Structure
```
app.js              entry point: session, flash, routes, error handlers
migrate.js          drop + create tables, seed
src/config          db.js (connection pool)
src/routes          URL -> middleware -> controller
src/middleware      auth.js (login + RBAC), validate.js (Joi), errorHandler.js
src/schemas         Joi schemas
src/controllers     request/response logic
src/services        all SQL (parameterized queries)
views               EJS templates
```

## "Who works where" feature
- Member login: dashboard lists every project (Work A, B, C...) they are assigned to, with their tasks and status.
- PM login: team overview table shows which member works on which project and how many tasks are done.
- Membership is derived from task assignment (no extra table), so assigning a task is what puts someone on a project.

## Demo checklist (Bab III)
- Register and log in as PM and as Member (screenshots of both)
- Submit a form with empty fields: forms use `novalidate`, so Joi rejects it on the server
- Member opens a PM-only action: 403 (RBAC)
- Delete a project: its tasks and comments disappear (ON DELETE CASCADE); delete a member: their tasks become unassigned (SET NULL)


npm install dotenv
npm install
npm run migrate
npm start