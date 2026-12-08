// Memuat service untuk mengelola data tugas
const tasks = require('../services/taskService');
// Memuat service untuk memeriksa data dan otorisasi proyek
const projects = require('../services/projectService');
// Memuat service untuk mengambil daftar pengguna
const users = require('../services/userService');
// Memuat service untuk mengelola komentar tugas
const comments = require('../services/commentService');
// Memuat fungsi pembuat error HTTP dari middleware
const { httpError } = require('../middleware/errorHandler');

// Menentukan pengguna yang boleh mengubah status tugas
const canChange = (u, t) => u.role === 'pm' || t.assigned_to === u.id;

// Menangani permintaan POST untuk membuat tugas baru pada proyek
exports.create = async (req, res) => {
  // Memastikan pengguna adalah pemilik proyek sebelum membuat tugas
  const p = await projects.getAuthorized(req.session.user, req.params.id, true);
  // Menyimpan id anggota yang dipilih sebagai penanggung jawab
  const aid = req.body.assigned_to;
  // Memeriksa bahwa penanggung jawab adalah Team Member yang terdaftar
  if (aid && !(await users.listMembers()).some((m) => m.id === Number(aid))) {
    // Menyimpan pesan error jika penanggung jawab tidak valid
    req.session.flash = { type: 'danger', messages: ['Assignee must be a team member.'] };
    // Kembali ke halaman detail proyek
    return res.redirect('/projects/' + p.id);
  }
  // Membuat tugas baru melalui taskService
  await tasks.create(p.id, req.body);
  // Menyimpan pesan sukses ke session
  req.session.flash = { type: 'success', messages: ['Task created.'] };
  // Mengarahkan pengguna kembali ke halaman proyek
  res.redirect('/projects/' + p.id);
};

// Menangani permintaan untuk menampilkan detail tugas
exports.show = async (req, res) => {
  // Mengambil data pengguna yang sedang login
  const u = req.session.user;
  // Memeriksa akses pengguna terhadap tugas yang diminta
  const task = await tasks.getAuthorized(u, req.params.id);
  // Merender halaman detail tugas beserta komentar dan status
  res.render('tasks/show', {
    // Menggunakan judul tugas sebagai judul halaman
    title: task.title, task,
    // Mengambil semua komentar pada tugas
    comments: await comments.list(task.id),
    // Menentukan apakah pengguna boleh mengubah status tugas
    canStatus: canChange(u, task),
    // Mengirim daftar status yang tersedia
    statuses: tasks.STATUSES,
  });
};

// Menangani permintaan POST untuk memperbarui status tugas
exports.updateStatus = async (req, res) => {
  // Mengambil data pengguna yang sedang login
  const u = req.session.user;
  // Memeriksa apakah pengguna memiliki akses terhadap tugas
  const task = await tasks.getAuthorized(u, req.params.id);
  // Menolak perubahan jika pengguna bukan PM maupun penanggung jawab tugas
  if (!canChange(u, task)) throw httpError(403, 'Only the assignee can change this task.');
  // Memperbarui status tugas pada database
  await tasks.setStatus(task.id, req.body.status);
  // Mengarahkan pengguna kembali ke halaman detail tugas
  res.redirect('/tasks/' + task.id);
};

// Menangani permintaan untuk menambahkan komentar pada tugas
exports.addComment = async (req, res) => {
  // Mengambil data pengguna yang sedang login
  const u = req.session.user;
  // Memastikan pengguna memiliki akses terhadap tugas
  const task = await tasks.getAuthorized(u, req.params.id);
  // Menyimpan komentar beserta id penulis ke database
  await comments.add(task.id, u.id, req.body.body);
  // Mengarahkan pengguna kembali ke halaman detail tugas
  res.redirect('/tasks/' + task.id);
};

// Menangani permintaan untuk menghapus tugas
exports.remove = async (req, res) => {
  // Memeriksa akses pengguna terhadap tugas yang akan dihapus
  const task = await tasks.getAuthorized(req.session.user, req.params.id);
  // Menghapus tugas beserta komentar terkait dari database
  await tasks.remove(task.id);
  // Mengarahkan pengguna kembali ke halaman proyek induk
  res.redirect('/projects/' + task.project_id);
};
