// Mengekspor middleware factory untuk menjalankan validasi sesuai schema
module.exports = (schema) => (req, res, next) => {
  // Memvalidasi isi request dan mengambil error serta nilai yang sudah dibersihkan
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  // Jika data tidak valid, lanjutkan ke blok penanganan error
  if (error) {
    // Menyimpan seluruh pesan validasi ke session sebagai pesan flash
    req.session.flash = { type: 'danger', messages: error.details.map((d) => d.message) };
    // Mengarahkan pengguna kembali ke halaman sebelumnya atau halaman utama
    return res.redirect(req.get('referer') || '/');
  }
  // Mengganti req.body dengan data yang sudah diproses, dibersihkan, dan dikonversi
  req.body = value;
  // Melanjutkan eksekusi ke middleware atau controller berikutnya
  next();
};
