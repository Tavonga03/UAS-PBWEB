const r = require('express').Router();
const c = require('../controllers/projectController');
const { requireLogin, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { wrap } = require('../middleware/errorHandler');
const { project } = require('../schemas/projectSchema');

r.get('/projects', requireLogin, wrap(c.index));
r.post('/projects', requireLogin, requireRole('pm'), validate(project), wrap(c.create));
r.get('/projects/:id', requireLogin, wrap(c.show));
r.post('/projects/:id/delete', requireLogin, requireRole('pm'), wrap(c.remove));
module.exports = r;
