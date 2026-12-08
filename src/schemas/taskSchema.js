// Memuat library Joi untuk membuat aturan validasi tugas
const Joi = require('joi');

// Membuat schema untuk validasi data tugas pada form web dan REST API
exports.task = Joi.object({
  // title wajib diisi, dibersihkan, dan memiliki panjang 3-200 karakter
  title: Joi.string().trim().min(3).max(200).required(),
  // description bersifat opsional, dibersihkan, dan maksimal 2000 karakter
  description: Joi.string().trim().max(2000).allow('', null),
  // deadline wajib menggunakan format YYYY-MM-DD jika diisi
  deadline: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((value, helpers) => {
    // Mengonversi deadline menjadi objek tanggal kalender dalam format UTC
    const d = new Date(value + 'T00:00:00Z');
    // Menolak nilai yang tidak valid atau tidak sesuai tanggal sebenarnya
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) return helpers.error('any.invalid');
    // Mengembalikan nilai deadline jika valid
    return value;
  // Mengizinkan deadline kosong atau null
  }).allow('', null).messages({
    // Menampilkan pesan jika format deadline tidak sesuai pola
    'string.pattern.base': '"deadline" harus berformat YYYY-MM-DD',
    // Menampilkan pesan jika deadline bukan tanggal kalender yang valid
    'any.invalid': '"deadline" harus berupa tanggal kalender yang valid',
  }),
  // assigned_to harus berupa angka bulat positif atau boleh kosong
  assigned_to: Joi.number().integer().positive().allow('', null),
});
// Membuat schema untuk memvalidasi perubahan status tugas
exports.status = Joi.object({ status: Joi.string().valid('todo', 'in_progress', 'done').required() });
// Membuat schema untuk memvalidasi isi komentar tugas
exports.comment = Joi.object({ body: Joi.string().trim().min(1).max(1000).required() });