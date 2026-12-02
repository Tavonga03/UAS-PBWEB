# Mini Trello – Sistem Manajemen Proyek dan Tugas

## Deskripsi

Mini Trello merupakan aplikasi berbasis web yang dikembangkan sebagai bagian dari tugas akhir mata kuliah Pemrograman Berbasis Web (PBWEB).

Aplikasi ini dirancang untuk membantu pengguna dalam mengelola proyek dan tugas secara terorganisir. Pengguna dapat melakukan registrasi, login, membuat proyek, serta mengelola tugas dalam setiap proyek melalui antarmuka web yang sederhana.

Aplikasi ini dibangun menggunakan Node.js dan Express.js sebagai teknologi backend, MySQL sebagai sistem pengelolaan database, serta EJS untuk menampilkan halaman web secara dinamis.

## Fitur Aplikasi

- **Autentikasi Pengguna:** Pengguna dapat melakukan registrasi dan login.
- **Manajemen Proyek:** Pengguna dapat membuat dan mengelola proyek.
- **Manajemen Tugas:** Pengguna dapat membuat, melihat, dan mengelola tugas dalam proyek.
- **Validasi Input:** Memastikan data yang dimasukkan pengguna sesuai dengan ketentuan menggunakan Joi.
- **Middleware Autentikasi:** Melindungi halaman dan fitur yang membutuhkan autentikasi.
- **Penanganan Error:** Mengelola kesalahan melalui middleware.
- **Integrasi Database:** Menyimpan data aplikasi menggunakan MySQL.
- **Komentar:** Mendukung pengelolaan komentar terkait tugas.

## Teknologi yang Digunakan

| Teknologi | Kegunaan |
|---|---|
| Node.js | Menjalankan JavaScript pada sisi server |
| Express.js | Framework untuk membangun backend |
| MySQL | Sistem manajemen database |
| MySQL2 | Menghubungkan aplikasi dengan MySQL |
| EJS | Menampilkan halaman web secara dinamis |
| Joi | Validasi data pengguna |
| bcrypt | Mengamankan password dengan hashing |
| express-session | Mengelola sesi pengguna |
| dotenv | Mengelola konfigurasi environment |

## Struktur Folder

```text
mini-trello/
│
├── app.js
├── migrate.js
├── package.json
├── package-lock.json
├── .env
├── .gitignore
├── README.md
│
├── src/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── projectController.js
│   │   └── taskController.js
│   │
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validate.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── projectRoutes.js
│   │   └── taskRoutes.js
│   │
│   ├── schemas/
│   │   ├── authSchema.js
│   │   ├── projectSchema.js
│   │   └── taskSchema.js
│   │
│   └── services/
│       ├── commentService.js
│       ├── projectService.js
│       ├── taskService.js
│       └── userService.js
│
└── views/
    ├── auth/
    │   ├── login.ejs
    │   └── register.ejs
    │
    ├── projects/
    │   ├── index.ejs
    │   └── show.ejs
    │
    ├── tasks/
    │   └── show.ejs
    │
    ├── partials/
    │   ├── header.ejs
    │   └── footer.ejs
    │
    └── error.ejs
```

## Persyaratan Sistem

Sebelum menjalankan aplikasi, pastikan perangkat sudah memiliki:

- Node.js
- npm
- MySQL Server

## Cara Instalasi dan Menjalankan Aplikasi

### 1. Clone Repository

```bash
git clone https://github.com/Tavonga03/UAS-PBWEB.git
```

### 2. Masuk ke Folder Project

```bash
cd UAS-PBWEB
```

### 3. Install Dependencies

```bash
npm install
```

Perintah ini digunakan untuk menginstal seluruh library dan package yang dibutuhkan aplikasi.

### 4. Konfigurasi Environment

Buat file `.env` pada folder utama project.

Contoh konfigurasi:

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password_mysql_kamu
DB_NAME=mini_trello
SESSION_SECRET=secret_key_kamu
```

Sesuaikan nama variabel dengan konfigurasi yang digunakan pada file `src/config/db.js` dan `app.js`.

### 5. Membuat Database

Pastikan MySQL Server sudah berjalan, kemudian buat database:

```sql
CREATE DATABASE mini_trello;
```

### 6. Menjalankan Database Migration

```bash
npm run migrate
```

Perintah ini digunakan untuk membuat tabel-tabel database yang diperlukan oleh aplikasi.

### 7. Menjalankan Aplikasi

```bash
npm start
```

Jika aplikasi berhasil dijalankan, buka browser dan akses:

http://localhost:3000

## Akun Demo

Aplikasi menyediakan beberapa akun demo setelah proses migration berhasil dijalankan.

| Peran | Email | Password |
|---|---|---|
| Project Manager | pm@example.com | password123 |
| Member 1 | member1@example.com | password123 |
| Member 2 | member2@example.com | password123 |

## Arsitektur Aplikasi

Aplikasi menggunakan struktur backend yang memisahkan beberapa bagian utama:

1. **Routes:** Menentukan alamat endpoint yang dapat diakses pengguna.
2. **Controllers:** Mengatur proses penerimaan request dan pengiriman response.
3. **Services:** Menangani logika aplikasi dan operasi database.
4. **Schemas:** Melakukan validasi terhadap data yang dikirimkan pengguna.
5. **Middleware:** Menangani autentikasi, validasi, dan error.
6. **Views:** Menampilkan halaman antarmuka menggunakan EJS.

## Identitas Pengembang

**Nama Anggota:** 
**TAVONGA JOHN JUNIOR GWENHURE**
**GILBET GAFFIN PRAMUDYA**

**Mata Kuliah:** Pemrograman Berbasis Web (PBWEB)

**Jenis Tugas:** Ujian Akhir Semester (UAS)

**Universitas:** Universitas Sanata Dharma

## Repository GitHub

https://github.com/Tavonga03/UAS-PBWEB

---

Aplikasi ini dikembangkan sebagai proyek Ujian Akhir Semester mata kuliah Pemrograman Berbasis Web dengan menggunakan Node.js, Express.js, MySQL, dan EJS.
