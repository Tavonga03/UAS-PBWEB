const db = require('../config/db');
const { httpError } = require('../middleware/errorHandler');

// Isi dashboard bergantung pada role.
// PM: project yang ia buat. Member: hanya project yang punya minimal satu task untuknya (JOIN + GROUP BY).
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

// TAMPILAN MEMBER ("saya bekerja di mana?"): semua task milik user ini beserta project-nya.
exports.workloadForUser = async (userId) =>
  (await db.execute(
    'SELECT t.id, t.title, t.status, t.deadline, p.id AS project_id, p.name AS project_name FROM tasks t JOIN projects p ON p.id = t.project_id WHERE t.assigned_to = ? ORDER BY p.name, t.deadline IS NULL, t.deadline',
    [userId]))[0];

// TAMPILAN PM ("siapa bekerja di mana?"): untuk project milik PM, berapa task tiap anggota dan berapa yang selesai.
// GROUP BY user + project menghasilkan satu baris per pasangan (anggota, project); SUM(status='done') menghitung task selesai.
exports.teamOverview = async (pmId) =>
  (await db.execute(
    "SELECT u.id AS user_id, p.id AS project_id, p.name AS project_name, COUNT(t.id) AS total, SUM(t.status = 'done') AS done FROM tasks t JOIN users u ON u.id = t.assigned_to JOIN projects p ON p.id = t.project_id WHERE p.created_by = ? GROUP BY u.id, p.id, p.name ORDER BY p.name",
    [pmId]))[0];

exports.create = async (name, description, userId) =>
  (await db.execute('INSERT INTO projects (name, description, created_by) VALUES (?, ?, ?)', [name, description || null, userId]))[0].insertId;

exports.find = async (id) => (await db.execute('SELECT * FROM projects WHERE id = ?', [id]))[0][0];
exports.remove = async (id) => db.execute('DELETE FROM projects WHERE id = ?', [id]);

// REST API: mengubah nama/deskripsi project (PUT /api/projects/:id).
exports.update = async (id, name, description) =>
  db.execute('UPDATE projects SET name = ?, description = ? WHERE id = ?', [name, description || null, id]);

// Aturan akses untuk otorisasi: PM hanya boleh membuka project miliknya;
// Member hanya project yang punya task untuknya (SELECT 1 ... LIMIT 1 = cek keberadaan yang ringan).
exports.canView = async (user, project) => {
  if (user.role === 'pm') return project.created_by === user.id;
  const [rows] = await db.execute('SELECT 1 FROM tasks WHERE project_id = ? AND assigned_to = ? LIMIT 1', [project.id, user.id]);
  return rows.length > 0;
};

// Penjaga tunggal untuk halaman/endpoint project. 404 jika id tidak ada, 403 jika ada tetapi bukan milik/akses user.
// ownerOnly=true dipakai untuk aksi PM yang berbahaya (hapus project, ubah project, tambah task).
exports.getAuthorized = async (user, id, ownerOnly = false) => {
  const p = await exports.find(id);
  if (!p) throw httpError(404, 'Project not found');
  const ok = user.role === 'pm' ? p.created_by === user.id : !ownerOnly && (await exports.canView(user, p));
  if (!ok) throw httpError(403, 'You do not have access to this project.');
  return p;
};

