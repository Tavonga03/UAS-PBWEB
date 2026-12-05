const db = require('../config/db');

exports.list = async (taskId) =>
  (await db.execute('SELECT c.*, u.name FROM comments c JOIN users u ON u.id = c.user_id WHERE c.task_id = ? ORDER BY c.id', [taskId]))[0];
exports.add = async (taskId, userId, body) =>
  db.execute('INSERT INTO comments (task_id, user_id, body) VALUES (?, ?, ?)', [taskId, userId, body]);

// Fungsi tambahan untuk REST API. find() juga mengembalikan pemilik project (pm_id)
// supaya controller bisa memeriksa siapa yang boleh menghapus komentar.
exports.find = async (id) =>
  (await db.execute(
    'SELECT c.*, u.name, t.project_id, p.created_by AS pm_id FROM comments c JOIN users u ON u.id = c.user_id JOIN tasks t ON t.id = c.task_id JOIN projects p ON p.id = t.project_id WHERE c.id = ?',
    [id]))[0][0];
exports.updateBody = async (id, body) => db.execute('UPDATE comments SET body = ? WHERE id = ?', [body, id]);
exports.remove = async (id) => db.execute('DELETE FROM comments WHERE id = ?', [id]);