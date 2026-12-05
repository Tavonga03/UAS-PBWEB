const { httpError } = require('./errorHandler');

// Versi JSON dari middleware di auth.js dan validate.js. Mereka menjawab dengan kode status + JSON
// (401, 403, 400), bukan redirect ke halaman, sesuai yang dibutuhkan Postman dan klien API lain.

// Autentikasi: belum ada sesi login -> 401 Unauthorized.
exports.requireLoginApi = (req, res, next) =>
  req.session.user ? next() : next(httpError(401, 'Anda belum login. Silakan login terlebih dahulu.'));

// RBAC untuk API: requireRoleApi('pm') hanya meloloskan Project Manager, selain itu 403 Forbidden.
exports.requireRoleApi = (role) => (req, res, next) =>
  req.session.user && req.session.user.role === role
    ? next()
    : next(httpError(403, 'Anda tidak memiliki akses ke endpoint ini.'));

// Validasi Joi SEBELUM controller dijalankan. Body tidak valid -> 400 beserta daftar error,
// sehingga database tidak pernah tersentuh oleh data yang salah.
// abortEarly:false = tampilkan semua error sekaligus.
// stripUnknown:true = buang field yang tidak dikenal (mis. penyerang menyisipkan "role":"pm" ke body task).
exports.validateApi = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    return res.status(400).json({ success: false, message: 'Validasi gagal.', errors: error.details.map((d) => d.message) });
  }
  req.body = value; // pakai data yang sudah dibersihkan (trim, konversi tipe)
  next();
};