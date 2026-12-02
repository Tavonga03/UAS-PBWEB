const users = require('../services/userService');
const flash = (req, type, ...messages) => (req.session.flash = { type, messages });

exports.showLogin = (req, res) => res.render('auth/login', { title: 'Login' });
exports.showRegister = (req, res) => res.render('auth/register', { title: 'Register' });

// POST /register. Joi already validated the input; here we check the email is unique, then hash + insert.
exports.register = async (req, res) => {
  if (await users.findByEmail(req.body.email)) {
    flash(req, 'danger', 'That email is already registered.');
    return res.redirect('/register');
  }
  await users.create(req.body);
  flash(req, 'success', 'Account created. Please log in.');
  res.redirect('/login');
};

// POST /login. On success only id, name and role go into the session (never the password hash).
exports.login = async (req, res) => {
  const u = await users.authenticate(req.body.email, req.body.password);
  if (!u) {
    flash(req, 'danger', 'Invalid email or password.');
    return res.redirect('/login');
  }
  req.session.user = { id: u.id, name: u.name, role: u.role };
  res.redirect('/projects');
};

exports.logout = (req, res) => req.session.destroy(() => res.redirect('/login'));
