const db = require('../config/db');
const { httpError } = require('../middleware/errorHandler');

// What appears on the dashboard depends on the role.
// PM: projects they created. Member: only projects where at least one task is assigned to them (JOIN + GROUP BY).
exports.listFor = async (user) => {
  if (user.role === 'pm') {
    return (await db.execute(
      'SELECT p.*, (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS task_count FROM projects p WHERE p.created_by = ? ORDER BY p.id DESC',
      [user.id]))[0];
  }
  return (await db.execute(
    'SELECT p.*, COUNT(t.id) AS task_count FROM projects p JOIN tasks t ON t.project_id = p.id WHERE t.assigned_to = ? GROUP BY p.id ORDER BY p.id DESC',
    [user.id]))[0];
};

// MEMBER VIEW ("where am I working?"): every task assigned to this user, with its project.
exports.workloadForUser = async (userId) =>
  (await db.execute(
    'SELECT t.id, t.title, t.status, t.deadline, p.id AS project_id, p.name AS project_name FROM tasks t JOIN projects p ON p.id = t.project_id WHERE t.assigned_to = ? ORDER BY p.name, t.deadline IS NULL, t.deadline',
    [userId]))[0];

// PM VIEW ("who is working where?"): for the PM's projects, how many tasks each member has and how many are done.
// GROUP BY user + project gives one row per (member, project) pair; SUM(status='done') counts finished tasks.
exports.teamOverview = async (pmId) =>
  (await db.execute(
    "SELECT u.id AS user_id, p.id AS project_id, p.name AS project_name, COUNT(t.id) AS total, SUM(t.status = 'done') AS done FROM tasks t JOIN users u ON u.id = t.assigned_to JOIN projects p ON p.id = t.project_id WHERE p.created_by = ? GROUP BY u.id, p.id, p.name ORDER BY p.name",
    [pmId]))[0];

exports.create = async (name, description, userId) =>
  (await db.execute('INSERT INTO projects (name, description, created_by) VALUES (?, ?, ?)', [name, description || null, userId]))[0].insertId;

exports.find = async (id) => (await db.execute('SELECT * FROM projects WHERE id = ?', [id]))[0][0];
exports.remove = async (id) => db.execute('DELETE FROM projects WHERE id = ?', [id]);

// Access rule used for authorization: a PM can open only projects they own;
// a member only projects where a task is assigned to them (SELECT 1 ... LIMIT 1 = cheap existence check).
exports.canView = async (user, project) => {
  if (user.role === 'pm') return project.created_by === user.id;
  const [rows] = await db.execute('SELECT 1 FROM tasks WHERE project_id = ? AND assigned_to = ? LIMIT 1', [project.id, user.id]);
  return rows.length > 0;
};

// The single gatekeeper for project pages. 404 if the id does not exist, 403 if it exists but is not yours.
// ownerOnly=true is for destructive/PM actions (delete project, add task).
exports.getAuthorized = async (user, id, ownerOnly = false) => {
  const p = await exports.find(id);
  if (!p) throw httpError(404, 'Project not found');
  const ok = user.role === 'pm' ? p.created_by === user.id : !ownerOnly && (await exports.canView(user, p));
  if (!ok) throw httpError(403, 'You do not have access to this project.');
  return p;
};
