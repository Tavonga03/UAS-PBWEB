// Memuat variabel lingkungan dari berkas .env
require('dotenv').config();
// Memuat library mysql2 untuk koneksi dan operasi database
const mysql = require('mysql2/promise');
// Memuat library bcrypt untuk mengenkripsi password demo
const bcrypt = require('bcrypt');

// Menjalankan proses migrasi dalam fungsi async
(async () => {
  // Mengambil nama database atau memakai mini_trello sebagai default
  const name = process.env.DB_NAME || 'mini_trello';
  // Membuat koneksi awal ke server MySQL
  const c = await mysql.createConnection({
    // Mengambil host database dari environment atau memakai localhost
    host: process.env.DB_HOST || 'localhost',
    // Mengambil username database dari environment atau memakai root
    user: process.env.DB_USER || 'root',
    // Mengambil password database dari environment atau memakai string kosong
    password: process.env.DB_PASSWORD || '',
  });
  // Membuat database jika database tersebut belum tersedia
  await c.query(`CREATE DATABASE IF NOT EXISTS \`${name}\``);
  // Memilih database yang akan digunakan untuk migrasi
  await c.query(`USE \`${name}\``);
  // Menghapus tabel anak terlebih dahulu agar tidak melanggar foreign key
  // Urutannya dimulai dari comments, tasks, projects, lalu users
  for (const t of ['comments', 'tasks', 'projects', 'users']) await c.query(`DROP TABLE IF EXISTS ${t}`);

  // Membuat tabel users untuk menyimpan akun pengguna
  await c.query(`CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('pm','member') NOT NULL DEFAULT 'member',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
  // Membuat tabel projects untuk menyimpan data proyek
  await c.query(`CREATE TABLE projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    created_by INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
  )`);
  // Membuat tabel tasks untuk menyimpan tugas dalam proyek
  await c.query(`CREATE TABLE tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    deadline DATE NULL,
    status ENUM('todo','in_progress','done') NOT NULL DEFAULT 'todo',
    assigned_to INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
  )`);
  // Membuat tabel comments untuk menyimpan komentar pada tugas
  await c.query(`CREATE TABLE comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    task_id INT NOT NULL,
    user_id INT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`);

  // Menyiapkan data demo dengan password yang sama untuk semua akun
  const hash = await bcrypt.hash('password123', 10);
  // Menyimpan template query insert untuk tabel users
  const ins = 'INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)';
  // Menambahkan akun Project Manager demo
  await c.execute(ins, ['Demo PM', 'pm@example.com', hash, 'pm']);
  // Menambahkan akun Member One demo
  await c.execute(ins, ['Member One', 'member1@example.com', hash, 'member']);
  // Menambahkan akun Member Two demo
  await c.execute(ins, ['Member Two', 'member2@example.com', hash, 'member']);
  // Menambahkan proyek Website Redesign milik pengguna pertama
  await c.execute('INSERT INTO projects(name,description,created_by) VALUES(?,?,?)', ['Website Redesign', 'Revamp the company site', 1]);
  // Menyimpan template query insert untuk tabel tasks
  const t = 'INSERT INTO tasks(project_id,title,description,deadline,status,assigned_to) VALUES(?,?,?,?,?,?)';
  // Menambahkan tugas Design mockups yang sedang dikerjakan
  await c.execute(t, [1, 'Design mockups', 'Home and about pages', '2026-12-15', 'in_progress', 2]);
  // Menambahkan tugas Set up database yang belum dikerjakan
  await c.execute(t, [1, 'Set up database', 'Run the migration', '2026-12-10', 'todo', 3]);
  // Menambahkan tugas Write copy yang sudah selesai
  await c.execute(t, [1, 'Write copy', null, null, 'done', 2]);
  // Menambahkan komentar demo pada tugas pertama
  await c.execute('INSERT INTO comments(task_id,user_id,body) VALUES(?,?,?)', [1, 2, 'First draft is ready for review.']);

  // Menampilkan informasi bahwa migrasi selesai beserta akun demo
  console.log('Migration done. Demo logins: pm@example.com / member1@example.com / member2@example.com (password123)');
  // Menutup koneksi database setelah semua proses selesai
  await c.end();
// Menangani error dan menghentikan proses jika migrasi gagal
})().catch((e) => { console.error(e); process.exit(1); });
