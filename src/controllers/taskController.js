const tasks = require('../services/taskService');
const projects = require('../services/projectService');
const users = require('../services/userService');
const comments = require('../services/commentService');
const { httpError } = require('../middleware/errorHandler');

// Who may change a task's status: the PM (owner) or the member the task is assigned to.
const canChange = (u, t) => u.role === 'pm' || t.assigned_to === u.id;

// POST /projects/:id/tasks (PM only). Extra check: the chosen assignee must really be a member.
exports.create = async (req, res) => {
  const p = await projects.getAuthorized(req.session.user, req.params.id, true);
  const aid = req.body.assigned_to;
  if (aid && !(await users.listMembers()).some((m) => m.id === Number(aid))) {
    req.session.flash = { type: 'danger', messages: ['Assignee must be a team member.'] };
    return res.redirect('/projects/' + p.id);
  }
  await tasks.create(p.id, req.body);
  req.session.flash = { type: 'success', messages: ['Task created.'] };
  res.redirect('/projects/' + p.id);
};

exports.show = async (req, res) => {
  const u = req.session.user;
  const task = await tasks.getAuthorized(u, req.params.id);
  res.render('tasks/show', {
    title: task.title, task, comments: await comments.list(task.id),
    canStatus: canChange(u, task), statuses: tasks.STATUSES,
  });
};

// POST /tasks/:id/status. Joi limits the value to todo / in_progress / done;
// the server still checks canChange() so a member cannot move someone else's task.
exports.updateStatus = async (req, res) => {
  const u = req.session.user;
  const task = await tasks.getAuthorized(u, req.params.id);
  if (!canChange(u, task)) throw httpError(403, 'Only the assignee can change this task.');
  await tasks.setStatus(task.id, req.body.status);
  res.redirect('/tasks/' + task.id);
};

exports.addComment = async (req, res) => {
  const u = req.session.user;
  const task = await tasks.getAuthorized(u, req.params.id);
  await comments.add(task.id, u.id, req.body.body);
  res.redirect('/tasks/' + task.id);
};

exports.remove = async (req, res) => {
  const task = await tasks.getAuthorized(req.session.user, req.params.id);
  await tasks.remove(task.id);
  res.redirect('/projects/' + task.project_id);
};
