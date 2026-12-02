const r = require('express').Router();
const c = require('../controllers/authController');
const { guestOnly, requireLogin } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { wrap } = require('../middleware/errorHandler');
const s = require('../schemas/authSchema');

r.get('/login', guestOnly, c.showLogin);
r.post('/login', guestOnly, validate(s.login), wrap(c.login));
r.get('/register', guestOnly, c.showRegister);
r.post('/register', guestOnly, validate(s.register), wrap(c.register));
r.post('/logout', requireLogin, c.logout);
module.exports = r;
