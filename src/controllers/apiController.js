const users = require('../services/userService');
const projects = require('../services/projectService');
const tasks = require('../services/taskService');
const comments = require('../services/commentService');
const { httpError } = require('../middleware/errorHandler');

// Semua jawaban sukses punya bentuk yang sama: { success: true, message, data }.
const ok = (res, message, data, status = 200) => res.status(status).json({ success: true, message, data });
// Siapa yang boleh mengubah status task: PM (pemilik project) atau anggota yang ditugaskan pada task itu.
const canChange = (u, t) => u.role === 'pm' || t.assigned_to === u.id;
// Penanggung jawab task harus benar-benar anggota tim (role member), bukan PM atau id asal.
const assertMember = async (id) => {
    if (id && !(await users.listMembers()).some((m) => m.id === Number(id))) {
        throw httpError(400, 'Penanggung jawab harus berupa anggota tim (role member).');
    }
};

/* ---------- Autentikasi ---------- */
// POST /api/auth/register. Joi sudah memvalidasi input; di sini cek email unik, lalu hash + simpan.
exports.register = async (req, res) => {
    if (await users.findByEmail(req.body.email)) throw httpError(409, 'Email sudah terdaftar.');
    const id = await users.create(req.body); // password di-hash dengan bcrypt di userService
    const { name, email, role } = req.body;
    ok(res, 'Registrasi berhasil. Silakan login.', { id, name, email, role }, 201); // hash tidak pernah dikirim balik
};

// POST /api/auth/login. Jika cocok, hanya id, name, role yang disimpan di sesi (tidak pernah hash password).
exports.login = async (req, res) => {
    const u = await users.authenticate(req.body.email, req.body.password);
    if (!u) throw httpError(401, 'Email atau password salah.'); // pesan sama untuk email salah / password salah
    req.session.user = { id: u.id, name: u.name, role: u.role };
    ok(res, 'Login berhasil.', req.session.user);
};

exports.logout = (req, res) => req.session.destroy(() => ok(res, 'Logout berhasil.', null));
exports.me = (req, res) => ok(res, 'Pengguna yang sedang login.', req.session.user);
exports.listMembers = async (req, res) => ok(res, 'Daftar anggota tim.', await users.listMembers());

/* ---------- Projects ---------- */
// GET /api/projects: PM melihat project miliknya, Member melihat project yang punya task untuknya.
exports.listProjects = async (req, res) => ok(res, 'Daftar proyek.', await projects.listFor(req.session.user));

exports.createProject = async (req, res) => {
    const id = await projects.create(req.body.name, req.body.description, req.session.user.id);
    ok(res, 'Proyek berhasil dibuat.', await projects.find(id), 201);
};

// getAuthorized() melempar 404 / 403 sebelum data apa pun dikirim.
exports.getProject = async (req, res) => {
    const p = await projects.getAuthorized(req.session.user, req.params.id);
    ok(res, 'Detail proyek.', { ...p, tasks: await tasks.listByProject(p.id) });
};

// PUT = mengganti field project yang boleh diedit (name wajib, description opsional). Hanya PM pemilik.
exports.updateProject = async (req, res) => {
    const p = await projects.getAuthorized(req.session.user, req.params.id, true);
    await projects.update(p.id, req.body.name, req.body.description);
    ok(res, 'Proyek berhasil diperbarui.', await projects.find(p.id));
};

exports.deleteProject = async (req, res) => {
    const p = await projects.getAuthorized(req.session.user, req.params.id, true);
    await projects.remove(p.id); // ON DELETE CASCADE otomatis menghapus task dan komentarnya
    ok(res, 'Proyek beserta task dan komentarnya berhasil dihapus.', null);
};

/* ---------- Tasks ---------- */
exports.listTasks = async (req, res) => {
    const p = await projects.getAuthorized(req.session.user, req.params.id);
    ok(res, 'Daftar task pada proyek.', await tasks.listByProject(p.id));
};

// POST /api/projects/:id/tasks (hanya PM pemilik project).
exports.createTask = async (req, res) => {
    const p = await projects.getAuthorized(req.session.user, req.params.id, true);
    await assertMember(req.body.assigned_to);
    const [result] = await tasks.create(p.id, req.body);
    ok(res, 'Task berhasil dibuat.', await tasks.find(result.insertId), 201);
};

exports.getTask = async (req, res) => {
    const t = await tasks.getAuthorized(req.session.user, req.params.id);
    ok(res, 'Detail task.', t);
};

// PUT = mengganti title / description / deadline / penanggung jawab task (hanya PM pemilik).
exports.updateTask = async (req, res) => {
    const t = await tasks.getAuthorized(req.session.user, req.params.id);
    await assertMember(req.body.assigned_to);
    await tasks.update(t.id, req.body);
    ok(res, 'Task berhasil diperbarui.', await tasks.find(t.id));
};

// PATCH = hanya mengubah satu field, yaitu status (todo / in_progress / done).
// Joi membatasi nilainya; server tetap mengecek canChange() agar member tidak bisa mengubah task orang lain.
exports.updateStatus = async (req, res) => {
    const u = req.session.user;
    const t = await tasks.getAuthorized(u, req.params.id);
    if (!canChange(u, t)) throw httpError(403, 'Hanya penanggung jawab task yang boleh mengubah status.');
    await tasks.setStatus(t.id, req.body.status);
    ok(res, 'Status task berhasil diubah.', await tasks.find(t.id));
};

exports.deleteTask = async (req, res) => {
    const t = await tasks.getAuthorized(req.session.user, req.params.id);
    await tasks.remove(t.id);
    ok(res, 'Task berhasil dihapus.', null);
};

/* ---------- Comments ---------- */
exports.listComments = async (req, res) => {
    const t = await tasks.getAuthorized(req.session.user, req.params.id);
    ok(res, 'Daftar komentar.', await comments.list(t.id));
};

exports.addComment = async (req, res) => {
    const u = req.session.user;
    const t = await tasks.getAuthorized(u, req.params.id);
    const [result] = await comments.add(t.id, u.id, req.body.body);
    ok(res, 'Komentar berhasil ditambahkan.', await comments.find(result.insertId), 201);
};

// Hanya penulis komentar yang boleh mengubah isinya.
exports.editComment = async (req, res) => {
    const c = await comments.find(req.params.id);
    if (!c) throw httpError(404, 'Komentar tidak ditemukan.');
    if (c.user_id !== req.session.user.id) throw httpError(403, 'Anda hanya boleh mengubah komentar milik sendiri.');
    await comments.updateBody(c.id, req.body.body);
    ok(res, 'Komentar berhasil diperbarui.', await comments.find(c.id));
};

// Penulis komentar, atau PM pemilik project, boleh menghapus komentar.
exports.deleteComment = async (req, res) => {
    const u = req.session.user;
    const c = await comments.find(req.params.id);
    if (!c) throw httpError(404, 'Komentar tidak ditemukan.');
    const allowed = c.user_id === u.id || (u.role === 'pm' && c.pm_id === u.id);
    if (!allowed) throw httpError(403, 'Anda tidak boleh menghapus komentar ini.');
    await comments.remove(c.id);
    ok(res, 'Komentar berhasil dihapus.', null);
};