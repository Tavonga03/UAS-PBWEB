const Joi = require('joi');

exports.task = Joi.object({
  title: Joi.string().trim().min(3).max(200).required(),
  description: Joi.string().trim().max(2000).allow(''),
  deadline: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).allow('').messages({ 'string.pattern.base': '"deadline" must be a valid date' }),
  assigned_to: Joi.number().integer().positive().allow('', null),
});
exports.status = Joi.object({ status: Joi.string().valid('todo', 'in_progress', 'done').required() });
exports.comment = Joi.object({ body: Joi.string().trim().min(1).max(1000).required() });
