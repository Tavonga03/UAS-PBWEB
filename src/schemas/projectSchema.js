const Joi = require('joi');

// Skema untuk membuat / mengubah project: nama wajib, deskripsi opsional.
exports.project = Joi.object({
  name: Joi.string().trim().min(3).max(150).required(),
  description: Joi.string().trim().max(1000).allow('', null),
});