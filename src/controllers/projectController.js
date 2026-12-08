// Memuat service untuk mengakses data proyek
const projects = require('../services/projectService');
// Memuat service untuk mengakses data tugas
const tasks = require('../services/taskService');
// Memuat service untuk mengakses data pengguna
const users = require('../services/userService');

// Mengelompokkan baris tugas berdasarkan project_id menjadi satu array proyek
const groupByProject = (rows) => Object.values(rows.reduce((acc, r) => {
  // Membuat objek proyek jika belum ada, lalu menambahkan baris tugas ke dalamnya
  (acc[r.project_id] = acc[r.project_id] || { id: r.project_id, name: r.project_name, tasks: [] }).tasks.push(r);
  // Mengembalikan accumulator untuk proses reduce berikutnya
  return acc;
// Mengubah accumulator menjadi array objek proyek
}, {}));

// Menangani permintaan GET /projects untuk menampilkan dashboard
exports.index = async (req, res) => {
  // Mengambil data pengguna yang sedang login dari session
  const u = req.session.user;
  // Menyiapkan struktur data default untuk halaman dashboard
  const data = { title: 'Projects', projects: [], work: [], members: [], overview: [] };
  // Jika pengguna adalah Team Member, tampilkan tugas berdasarkan proyek
  if (u.role === 'member') {
    // Mengelompokkan seluruh tugas anggota ke dalam daftar proyek
    data.work = groupByProject(await projects.workloadForUser(u.id));
  } else {
    // Jika pengguna adalah Project Manager, ambil proyek miliknya
    data.projects = await projects.listFor(u);
    // Ambil daftar seluruh anggota untuk ditampilkan pada dashboard
    data.members = await users.listMembers();
    // Ambil ringkasan kerja anggota pada proyek milik Project Manager
    data.overview = await projects.teamOverview(u.id);
  }
  // Merender halaman dashboard dengan data yang sudah disiapkan
  res.render('projects/index', data);
};

// Menangani permintaan untuk membuat proyek baru
exports.create = async (req, res) => {
  // Menyimpan nama, deskripsi, dan pembuat proyek ke database
  const id = await projects.create(req.body.name, req.body.description, req.session.user.id);
  // Mengarahkan pengguna ke halaman detail proyek yang baru dibuat
  res.redirect('/projects/' + id);
};

// Menangani permintaan GET /projects/:id untuk menampilkan kanban board
exports.show = async (req, res) => {
  // Mengambil data pengguna yang sedang login
  const u = req.session.user;
  // Memeriksa akses pengguna sebelum menampilkan proyek
  const project = await projects.getAuthorized(u, req.params.id);
  // Merender halaman proyek beserta tugas, anggota, dan status kolom
  res.render('projects/show', {
    // Menggunakan nama proyek sebagai judul halaman
    title: project.name, project,
    // Mengambil seluruh tugas yang ada pada proyek
    tasks: await tasks.listByProject(project.id),
    // Menyediakan daftar anggota hanya untuk Project Manager
    members: u.role === 'pm' ? await users.listMembers() : [],
    // Mengambil daftar status yang digunakan pada kanban board
    columns: tasks.STATUSES,
  });
};

// Menangani permintaan POST untuk menghapus proyek milik Project Manager
exports.remove = async (req, res) => {
  // Memastikan proyek ada dan hanya pemilik proyek yang dapat menghapusnya
  const p = await projects.getAuthorized(req.session.user, req.params.id, true);
  // Menghapus proyek beserta data terkait dari database
  await projects.remove(p.id);
  // Menyimpan pesan sukses ke session
  req.session.flash = { type: 'success', messages: ['Project deleted.'] };
  // Mengarahkan pengguna kembali ke halaman daftar proyek
  res.redirect('/projects');
};
