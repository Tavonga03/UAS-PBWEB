const db = require('../config/db');
const projects = require('./projectService');
const { httpError } = require('../middleware/errorHandler');

// Tiga kolom papan kanban: key = nilai di database, label = teks yang tampil.
exports.STATUSES = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

// LEFT JOIN supaya task tanpa penanggung jawab (assigned_to NULL) tetap tampil.
// ORDER BY 'deadline IS NULL' menaruh task tanpa deadline di urutan paling akhir.
exports.listByProject = async (pid) =>
  (await db.execute(
    'SELECT t.*, u.name AS assignee FROM tasks t LEFT JOIN users u ON u.id = t.assigned_to WHERE t.project_id = ? ORDER BY t.deadline IS NULL, t.deadline',
    [pid]))[0];

exports.find = async (id) =>
  (await db.execute(
    'SELECT t.*, u.name AS assignee, p.name AS project_name, p.created_by AS pm_id FROM tasks t JOIN projects p ON p.id = t.project_id LEFT JOIN users u ON u.id = t.assigned_to WHERE t.id = ?',
    [id]))[0][0];

exports.create = async (pid, { title, description, deadline, assigned_to }) =>
  db.execute('INSERT INTO tasks (project_id, title, description, deadline, assigned_to) VALUES (?, ?, ?, ?, ?)',
    [pid, title, description || null, deadline || null, assigned_to || null]);

exports.setStatus = async (id, status) => db.execute('UPDATE tasks SET status = ? WHERE id = ?', [status, id]);
exports.remove = async (id) => db.execute('DELETE FROM tasks WHERE id = ?', [id]);

// REST API: mengubah seluruh data task (PUT /api/tasks/:id). Status diubah terpisah lewat setStatus().
exports.update = async (id, { title, description, deadline, assigned_to }) =>
  db.execute('UPDATE tasks SET title = ?, description = ?, deadline = ?, assigned_to = ? WHERE id = ?',
    [title, description || null, deadline || null, assigned_to || null, id]);

// Idenya sama dengan projectService.getAuthorized tetapi untuk satu task: PM harus pemilik project induknya,
// Member harus punya akses ke project itu. Mencegah membuka task orang lain dengan menebak /tasks/<id> (IDOR).
exports.getAuthorized = async (user, id) => {
  const t = await exports.find(id);
  if (!t) throw httpError(404, 'Task not found');
  const ok = user.role === 'pm' ? t.pm_id === user.id : await projects.canView(user, { id: t.project_id });
  if (!ok) throw httpError(403, 'You do not have access to this task.');
  return t;
};