const Joi = require('joi');

// Skema untuk membuat / mengubah task (form web dan REST API).
// allow('', null) = field opsional boleh kosong; klien JSON sering mengirim null.
exports.task = Joi.object({
  title: Joi.string().trim().min(3).max(200).required(),
  description: Joi.string().trim().max(2000).allow('', null),
  deadline: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((value, helpers) => {
    // Tolak tanggal yang formatnya benar tetapi tidak ada di kalender (2026-13-45, 2027-02-29).
    const d = new Date(value + 'T00:00:00Z');
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) return helpers.error('any.invalid');
    return value;
  }).allow('', null).messages({
    'string.pattern.base': '"deadline" harus berformat YYYY-MM-DD',
    'any.invalid': '"deadline" harus berupa tanggal kalender yang valid',
  }),
  assigned_to: Joi.number().integer().positive().allow('', null),
});
// Status hanya boleh salah satu dari tiga nilai ini.
exports.status = Joi.object({ status: Joi.string().valid('todo', 'in_progress', 'done').required() });
// Komentar tidak boleh kosong dan maksimal 1000 karakter.
exports.comment = Joi.object({ body: Joi.string().trim().min(1).max(1000).required() });