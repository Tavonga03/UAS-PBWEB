// Server-side validation with Joi. Runs BEFORE the controller, so invalid data never reaches a database query.
// abortEarly:false = report all errors at once; stripUnknown:true = drop unexpected fields (e.g. someone injecting role=pm
// into a task form). On success req.body is replaced by the cleaned (trimmed/converted) value.
module.exports = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    req.session.flash = { type: 'danger', messages: error.details.map((d) => d.message) };
    return res.redirect(req.get('referer') || '/');
  }
  req.body = value;
  next();
};
