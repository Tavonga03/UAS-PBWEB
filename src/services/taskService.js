const db = require('../config/db');
const projects = require('./projectService');
const { httpError } = require('../middleware/errorHandler');

exports.STATUSES = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

// LEFT JOIN so tasks with no assignee (assigned_to NULL) still appear.
// ORDER BY 'deadline IS NULL' puts tasks without a deadline last.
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

// Same idea as projectService.getAuthorized but for one task: PM must own the parent project,
// a member must have access to the project. Prevents opening someone else's task by guessing /tasks/<id> (IDOR).
exports.getAuthorized = async (user, id) => {
  const t = await exports.find(id);
  if (!t) throw httpError(404, 'Task not found');
  const ok = user.role === 'pm' ? t.pm_id === user.id : await projects.canView(user, { id: t.project_id });
  if (!ok) throw httpError(403, 'You do not have access to this task.');
  return t;
};
