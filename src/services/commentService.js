// Memuat konfigurasi pool database untuk menjalankan query komentar
const db = require('../config/db');

// Mengambil seluruh komentar berdasarkan id tugas yang diberikan
exports.list = async (taskId) =>
  // Menjalankan JOIN dengan users dan mengurutkan komentar berdasarkan id
  (await db.execute('SELECT c.*, u.name FROM comments c JOIN users u ON u.id = c.user_id WHERE c.task_id = ? ORDER BY c.id', [taskId]))[0];
// Menambahkan komentar baru beserta id tugas dan penulisnya
exports.add = async (taskId, userId, body) =>
  // Menyimpan task_id, user_id, dan isi komentar ke tabel comments
  db.execute('INSERT INTO comments (task_id, user_id, body) VALUES (?, ?, ?)', [taskId, userId, body]);

// Mengambil satu komentar beserta proyek, pemilik proyek, dan penulisnya
exports.find = async (id) =>
  // Menjalankan JOIN dari comments ke users, tasks, dan projects
  (await db.execute(
    'SELECT c.*, u.name, t.project_id, p.created_by AS pm_id FROM comments c JOIN users u ON u.id = c.user_id JOIN tasks t ON t.id = c.task_id JOIN projects p ON p.id = t.project_id WHERE c.id = ?',
    [id]))[0][0];
// Memperbarui isi komentar berdasarkan id komentar
exports.updateBody = async (id, body) => db.execute('UPDATE comments SET body = ? WHERE id = ?', [body, id]);
// Menghapus komentar berdasarkan id komentar
exports.remove = async (id) => db.execute('DELETE FROM comments WHERE id = ?', [id]);