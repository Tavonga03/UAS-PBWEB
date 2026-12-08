// Membuat instance Router dari Express untuk mengelola route autentikasi
const r = require('express').Router();
// Memuat controller yang menangani proses login dan register
const c = require('../controllers/authController');
// Memuat middleware untuk membatasi akses tamu dan pengguna login
const { guestOnly, requireLogin } = require('../middleware/auth');
// Memuat middleware untuk memvalidasi data yang dikirim pengguna
const validate = require('../middleware/validate');
// Memuat fungsi wrap untuk meneruskan error async ke error handler
const { wrap } = require('../middleware/errorHandler');
// Memuat schema validasi login dan register
const s = require('../schemas/authSchema');

// Menangani permintaan GET untuk menampilkan halaman login
r.get('/login', guestOnly, c.showLogin);
// Menangani permintaan POST login setelah data divalidasi
r.post('/login', guestOnly, validate(s.login), wrap(c.login));
// Menangani permintaan GET untuk menampilkan halaman register
r.get('/register', guestOnly, c.showRegister);
// Menangani permintaan POST register setelah data divalidasi
r.post('/register', guestOnly, validate(s.register), wrap(c.register));
// Menangani permintaan POST logout bagi pengguna yang sudah login
r.post('/logout', requireLogin, c.logout);
// Mengekspor router autentikasi agar digunakan oleh aplikasi
module.exports = r;
