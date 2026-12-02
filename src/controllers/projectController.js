const projects = require('../services/projectService');
const tasks = require('../services/taskService');
const users = require('../services/userService');

// Turns flat SQL rows into [{id, name, tasks: [...]}, ...] so the view can show one card per project.
const groupByProject = (rows) => Object.values(rows.reduce((acc, r) => {
  (acc[r.project_id] = acc[r.project_id] || { id: r.project_id, name: r.project_name, tasks: [] }).tasks.push(r);
  return acc;
}, {}));

// GET /projects = dashboard. Same URL, different content per role:
// - Member: "where am I working?" = their tasks grouped by project (Work A, B, C ...)
// - PM: their projects + a team overview showing which member works on which project
exports.index = async (req, res) => {
  const u = req.session.user;
  const data = { title: 'Projects', projects: [], work: [], members: [], overview: [] };
  if (u.role === 'member') {
    data.work = groupByProject(await projects.workloadForUser(u.id));
  } else {
    data.projects = await projects.listFor(u);
    data.members = await users.listMembers();
    data.overview = await projects.teamOverview(u.id);
  }
  res.render('projects/index', data);
};

exports.create = async (req, res) => {
  const id = await projects.create(req.body.name, req.body.description, req.session.user.id);
  res.redirect('/projects/' + id);
};

// GET /projects/:id = the kanban board. getAuthorized() throws 403/404 before anything is rendered.
exports.show = async (req, res) => {
  const u = req.session.user;
  const project = await projects.getAuthorized(u, req.params.id);
  res.render('projects/show', {
    title: project.name, project,
    tasks: await tasks.listByProject(project.id),
    members: u.role === 'pm' ? await users.listMembers() : [],
    columns: tasks.STATUSES,
  });
};

// POST /projects/:id/delete (PM + owner). The database's ON DELETE CASCADE removes tasks and comments automatically.
exports.remove = async (req, res) => {
  const p = await projects.getAuthorized(req.session.user, req.params.id, true);
  await projects.remove(p.id);
  req.session.flash = { type: 'success', messages: ['Project deleted.'] };
  res.redirect('/projects');
};
