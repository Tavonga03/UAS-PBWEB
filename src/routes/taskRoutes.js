const r = require('express').Router();
const c = require('../controllers/taskController');
const { requireLogin, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { wrap } = require('../middleware/errorHandler');
const s = require('../schemas/taskSchema');

r.post('/projects/:id/tasks', requireLogin, requireRole('pm'), validate(s.task), wrap(c.create));
r.get('/tasks/:id', requireLogin, wrap(c.show));
r.post('/tasks/:id/status', requireLogin, validate(s.status), wrap(c.updateStatus));
r.post('/tasks/:id/comments', requireLogin, validate(s.comment), wrap(c.addComment));
r.post('/tasks/:id/delete', requireLogin, requireRole('pm'), wrap(c.remove));
module.exports = r;
