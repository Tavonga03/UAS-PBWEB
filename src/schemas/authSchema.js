// Memuat library Joi untuk membuat aturan validasi data
const Joi = require('joi');

// Membuat schema untuk memvalidasi data registrasi akun
exports.register = Joi.object({
  // name harus berupa string, dibersihkan, panjang 2-100 karakter, dan wajib diisi
  name: Joi.string().trim().min(2).max(100).required(),
  // email harus berupa string email yang valid, maksimal 150 karakter, dan wajib diisi
  email: Joi.string().trim().email().max(150).required(),
  // password harus memiliki panjang 6-72 karakter dan wajib diisi
  password: Joi.string().min(6).max(72).required(),
  // role hanya boleh bernilai pm atau member dan wajib diisi
  role: Joi.string().valid('pm', 'member').required(),
});
// Membuat schema untuk memvalidasi data login
exports.login = Joi.object({
  // email harus berupa alamat email yang valid dan wajib diisi
  email: Joi.string().trim().email().required(),
  // password wajib diisi saat proses login
  password: Joi.string().required(),
});
