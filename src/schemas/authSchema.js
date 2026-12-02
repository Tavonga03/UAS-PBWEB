const Joi = require('joi');

exports.register = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().email().max(150).required(),
  password: Joi.string().min(6).max(72).required(),
  role: Joi.string().valid('pm', 'member').required(),
});
exports.login = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().required(),
});
