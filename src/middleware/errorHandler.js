// Express 4 tidak menangkap error dari fungsi async. wrap() meneruskan promise yang gagal ke next(err)
// sehingga errorHandler di bawah yang menanganinya (tidak perlu try/catch di setiap controller).
exports.wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
// Membuat Error yang membawa kode status HTTP (403, 404, ...) yang dibaca oleh errorHandler.
exports.httpError = (status, message) => Object.assign(new Error(message), { status });
// Request yang alamatnya diawali /api dianggap request REST API (jawabannya JSON, bukan halaman HTML).
const isApi = (req) => req.originalUrl.startsWith('/api');
exports.notFound = (req, res, next) =>
  next(exports.httpError(404, isApi(req) ? 'Endpoint tidak ditemukan.' : 'Page not found'));
// Penanganan error terpusat: 4 parameter = error middleware Express.
// Error server (500) dicatat di log, tetapi pengguna hanya melihat pesan umum (stack trace tidak bocor).
// Request ke /api/* dijawab JSON (untuk Postman / klien API); selain itu dijawab halaman error HTML.
exports.errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  if (isApi(req)) {
    const message = status === 500 ? 'Terjadi kesalahan pada server.'
      : err.type === 'entity.parse.failed' ? 'Format JSON pada body tidak valid.' // JSON rusak, ditolak oleh express.json()
        : err.message;
    return res.status(status).json({ success: false, message });
  }
  res.status(status).render('error', {
    title: 'Error', status,
    message: status === 500 ? 'Something went wrong on the server.' : err.message,
  });
};