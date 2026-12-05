require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
// Membaca data form HTML (application/x-www-form-urlencoded) menjadi req.body.
app.use(express.urlencoded({ extended: false }));
// Membaca body berformat JSON menjadi req.body (dipakai REST API / Postman: Body -> raw -> JSON).
app.use(express.json());
// express-session: setelah login, data user disimpan di server (req.session); browser hanya menyimpan cookie berisi session-id.
// httpOnly = JavaScript di halaman tidak bisa membaca cookie (mencegah pencurian cookie lewat XSS).
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 2 * 60 * 60 * 1000 },
}));
// Membuat 'user' dan pesan 'flash' sekali-tampil tersedia di semua view EJS.
// Flash = pesan yang disimpan di sesi, ditampilkan sekali setelah redirect, lalu dihapus.
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
});

app.get('/', (req, res) => res.redirect(req.session.user ? '/projects' : '/login'));
// REST API (JSON) di bawah /api. Halaman web EJS di bawahnya tetap berjalan seperti semula.
app.use('/api', require('./src/routes/apiRoutes'));
app.use(require('./src/routes/authRoutes'));
app.use(require('./src/routes/projectRoutes'));
app.use(require('./src/routes/taskRoutes'));
// notFound dan errorHandler harus paling akhir, setelah semua route di atas.
app.use(notFound);
app.use(errorHandler);

app.listen(process.env.PORT || 3000, () => console.log('Running on http://localhost:' + (process.env.PORT || 3000)));