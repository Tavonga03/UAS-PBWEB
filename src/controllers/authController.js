// Memuat service pengguna untuk mengakses dan memvalidasi data akun
const users = require('../services/userService');
// Membuat pesan flash untuk disimpan sementara di session
const flash = (req, type, ...messages) => (req.session.flash = { type, messages });

// Menampilkan halaman login beserta judulnya
exports.showLogin = (req, res) => res.render('auth/login', { title: 'Login' });
// Menampilkan halaman register beserta judulnya
exports.showRegister = (req, res) => res.render('auth/register', { title: 'Register' });

// Menangani permintaan POST untuk membuat akun baru
exports.register = async (req, res) => {
  // Memeriksa apakah email sudah digunakan oleh akun lain
  if (await users.findByEmail(req.body.email)) {
    // Menyimpan pesan error pada session
    flash(req, 'danger', 'That email is already registered.');
    // Mengarahkan pengguna kembali ke halaman register
    return res.redirect('/register');
  }
  // Membuat akun baru melalui userService
  await users.create(req.body);
  // Menyimpan pesan sukses setelah akun berhasil dibuat
  flash(req, 'success', 'Account created. Please log in.');
  // Mengarahkan pengguna ke halaman login
  res.redirect('/login');
};

// Menangani permintaan POST untuk masuk ke aplikasi
exports.login = async (req, res) => {
  // Memvalidasi email dan password melalui userService
  const u = await users.authenticate(req.body.email, req.body.password);
  // Jika akun tidak valid, tampilkan pesan dan kembali ke login
  if (!u) {
    // Menyimpan pesan error pada session
    flash(req, 'danger', 'Invalid email or password.');
    // Mengarahkan pengguna kembali ke halaman login
    return res.redirect('/login');
  }
  // Menyimpan id, nama, dan role pengguna di session tanpa password
  req.session.user = { id: u.id, name: u.name, role: u.role };
  // Mengarahkan pengguna ke halaman daftar proyek
  res.redirect('/projects');
};

// Menghapus session logout dan mengarahkan pengguna ke halaman login
exports.logout = (req, res) => req.session.destroy(() => res.redirect('/login'));
