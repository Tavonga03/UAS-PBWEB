// Memuat variabel lingkungan dari berkas .env
require('dotenv').config();
// Memuat library mysql2 dengan dukungan Promise
const mysql = require('mysql2/promise');

// Menyiapkan dan mengekspor pool koneksi database untuk digunakan aplikasi
module.exports = mysql.createPool({
  // Mengatur host database, default-nya localhost
  host: process.env.DB_HOST || 'localhost',
  // Mengatur username database, default-nya root
  user: process.env.DB_USER || 'root',
  // Mengatur password database, default-nya kosong
  password: process.env.DB_PASSWORD || '',
  // Mengatur nama database, default-nya mini_trello
  database: process.env.DB_NAME || 'mini_trello',
  // Membuat antrean saat seluruh koneksi dalam pool sedang digunakan
  waitForConnections: true,
  // Membatasi jumlah koneksi aktif maksimal sebanyak 10
  connectionLimit: 10,
  // Mengembalikan nilai tanggal sebagai string agar tidak berubah format
  dateStrings: true,
});
