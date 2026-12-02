const db = require('../config/db');

exports.list = async (taskId) =>
  (await db.execute('SELECT c.*, u.name FROM comments c JOIN users u ON u.id = c.user_id WHERE c.task_id = ? ORDER BY c.id', [taskId]))[0];
exports.add = async (taskId, userId, body) =>
  db.execute('INSERT INTO comments (task_id, user_id, body) VALUES (?, ?, ?)', [taskId, userId, body]);
