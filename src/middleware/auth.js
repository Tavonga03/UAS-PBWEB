const { httpError } = require('./errorHandler');

// Authentication check: no session user -> redirect to the login page.
exports.requireLogin = (req, res, next) => (req.session.user ? next() : res.redirect('/login'));
exports.guestOnly = (req, res, next) => (req.session.user ? res.redirect('/projects') : next());
// RBAC (Role Based Access Control), enforced on the SERVER, not just by hiding buttons.
// requireRole('pm') returns a middleware; a member typing a PM-only URL gets a 403.
exports.requireRole = (role) => (req, res, next) =>
  req.session.user && req.session.user.role === role
    ? next()
    : next(httpError(403, 'You are not allowed to access this page.'));
