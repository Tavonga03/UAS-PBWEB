const Joi = require('joi');

exports.task = Joi.object({
  title: Joi.string().trim().min(3).max(200).required(),
  description: Joi.string().trim().max(2000).allow(''),
  deadline: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).custom((value, helpers) => {
  // Reject dates that match the format but don't exist (2026-13-45, 2027-02-29)
  const d = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) return helpers.error('any.invalid');
  return value;
}).allow('').messages({
  'string.pattern.base': '"deadline" must be in the format YYYY-MM-DD',
  'any.invalid': '"deadline" must be a real calendar date',
}),
  assigned_to: Joi.number().integer().positive().allow('', null),
});
exports.status = Joi.object({ status: Joi.string().valid('todo', 'in_progress', 'done').required() });
exports.comment = Joi.object({ body: Joi.string().trim().min(1).max(1000).required() });
