const r = require('express').Router();
const c = require('../controllers/apiController');
const { requireLoginApi, requireRoleApi, validateApi } = require('../middleware/apiAuth');
const { wrap } = require('../middleware/errorHandler');
const auth = require('../schemas/authSchema');
const { project } = require('../schemas/projectSchema');
const s = require('../schemas/taskSchema');

const login = requireLoginApi; // endpoint untuk PM dan Member (cukup sudah login)
const pm = [requireLoginApi, requireRoleApi('pm')]; // endpoint khusus Project Manager

// Urutan middleware di setiap route: login/role (401/403) -> validasi Joi (400) -> controller.

// Autentikasi
r.post('/auth/register', validateApi(auth.register), wrap(c.register));
r.post('/auth/login', validateApi(auth.login), wrap(c.login));
r.post('/auth/logout', login, c.logout);
r.get('/auth/me', login, c.me);

// Users (PM butuh daftar anggota untuk menetapkan penanggung jawab task)
r.get('/users/members', pm, wrap(c.listMembers));

// Projects
r.get('/projects', login, wrap(c.listProjects));
r.post('/projects', pm, validateApi(project), wrap(c.createProject));
r.get('/projects/:id', login, wrap(c.getProject));
r.put('/projects/:id', pm, validateApi(project), wrap(c.updateProject));
r.delete('/projects/:id', pm, wrap(c.deleteProject));

// Tasks
r.get('/projects/:id/tasks', login, wrap(c.listTasks));
r.post('/projects/:id/tasks', pm, validateApi(s.task), wrap(c.createTask));
r.get('/tasks/:id', login, wrap(c.getTask));
r.put('/tasks/:id', pm, validateApi(s.task), wrap(c.updateTask));
r.patch('/tasks/:id/status', login, validateApi(s.status), wrap(c.updateStatus));
r.delete('/tasks/:id', pm, wrap(c.deleteTask));

// Comments
r.get('/tasks/:id/comments', login, wrap(c.listComments));
r.post('/tasks/:id/comments', login, validateApi(s.comment), wrap(c.addComment));
r.patch('/comments/:id', login, validateApi(s.comment), wrap(c.editComment));
r.delete('/comments/:id', login, wrap(c.deleteComment));

module.exports = r;