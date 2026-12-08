// Membuat instance Router Express untuk mengelola route proyek
const r = require('express').Router();
// Memuat controller yang menangani operasi proyek
const c = require('../controllers/projectController');
// Memuat middleware yang memeriksa login dan peran pengguna
const { requireLogin, requireRole } = require('../middleware/auth');
// Memuat middleware untuk memvalidasi data request
const validate = require('../middleware/validate');
// Memuat fungsi wrap untuk menangani error pada fungsi async
const { wrap } = require('../middleware/errorHandler');
// Memuat schema validasi untuk data proyek
const { project } = require('../schemas/projectSchema');

// Menangani GET /projects untuk menampilkan daftar proyek
r.get('/projects', requireLogin, wrap(c.index));
// Menangani POST /projects untuk membuat proyek oleh Project Manager
r.post('/projects', requireLogin, requireRole('pm'), validate(project), wrap(c.create));
// Menangani GET /projects/:id untuk menampilkan detail proyek
r.get('/projects/:id', requireLogin, wrap(c.show));
// Menangani POST /projects/:id/delete untuk menghapus proyek oleh Project Manager
r.post('/projects/:id/delete', requireLogin, requireRole('pm'), wrap(c.remove));
// Mengekspor router proyek agar dapat digunakan aplikasi
module.exports = r;
