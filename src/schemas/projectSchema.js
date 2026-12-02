const Joi = require('joi');

exports.project = Joi.object({
  name: Joi.string().trim().min(3).max(150).required(),
  description: Joi.string().trim().max(1000).allow(''),
});
