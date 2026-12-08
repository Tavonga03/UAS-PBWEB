// Membuat instance Router Express untuk mengelola route tugas
const r = require('express').Router();
// Memuat controller yang menangani operasi tugas
const c = require('../controllers/taskController');
// Memuat middleware untuk memeriksa login dan peran pengguna
const { requireLogin, requireRole } = require('../middleware/auth');
// Memuat middleware untuk memvalidasi data request
const validate = require('../middleware/validate');
// Memuat fungsi wrap untuk meneruskan error fungsi async
const { wrap } = require('../middleware/errorHandler');
// Memuat schema validasi tugas, status, dan komentar
const s = require('../schemas/taskSchema');

// Menangani POST untuk membuat tugas baru oleh Project Manager
r.post('/projects/:id/tasks', requireLogin, requireRole('pm'), validate(s.task), wrap(c.create));
// Menangani GET untuk menampilkan detail tugas
r.get('/tasks/:id', requireLogin, wrap(c.show));
// Menangani POST untuk memperbarui status tugas setelah divalidasi
r.post('/tasks/:id/status', requireLogin, validate(s.status), wrap(c.updateStatus));
// Menangani POST untuk menambahkan komentar pada tugas
r.post('/tasks/:id/comments', requireLogin, validate(s.comment), wrap(c.addComment));
// Menangani POST untuk menghapus tugas oleh Project Manager
r.post('/tasks/:id/delete', requireLogin, requireRole('pm'), wrap(c.remove));
// Mengekspor router tugas agar dapat digunakan aplikasi
module.exports = r;
