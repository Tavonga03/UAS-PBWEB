# Mini Trello

Aplikasi manajemen tugas dan proyek tim dengan papan kanban digital.
Proyek Akhir **Soal 2: Sistem Manajemen Tugas & Proyek Tim (Mini Trello)**, mata kuliah Pemrograman Web & Manajemen Basis Data.

Aplikasi ini punya **dua antarmuka** yang memakai logika, aturan akses, dan database yang sama:

- **Aplikasi web** (halaman EJS + Bootstrap) di `http://localhost:3000`
- **REST API (JSON)** di `http://localhost:3000/api`, siap diuji dengan Postman

## Daftar isi

1. [Fitur](#1-fitur)
2. [Teknologi](#2-teknologi)
3. [Alur proyek](#3-alur-proyek)
4. [ERD dan struktur database](#4-erd-dan-struktur-database)
5. [Struktur folder dan fungsi tiap file](#5-struktur-folder-dan-fungsi-tiap-file)
6. [Cara menjalankan](#6-cara-menjalankan)
7. [Akun demo](#7-akun-demo)
8. [Route aplikasi web](#8-route-aplikasi-web)
9. [REST API](#9-rest-api)
10. [Pengujian dengan Postman](#10-pengujian-dengan-postman)
11. [Keamanan dan pemenuhan syarat tugas](#11-keamanan-dan-pemenuhan-syarat-tugas)
12. [Daftar periksa demo](#12-daftar-periksa-demo)
13. [Pemecahan masalah](#13-pemecahan-masalah)
14. [Pengembang](#14-pengembang)

---

## 1. Fitur

| Role | Yang bisa dilakukan |
|---|---|
| **Project Manager (PM)** | Membuat dan menghapus project, membuat dan menghapus task (mengubah project dan task tersedia lewat API), menentukan deadline, dan menetapkan penanggung jawab. Melihat ringkasan tim: anggota mana mengerjakan project apa dan berapa task yang sudah selesai |
| **Anggota Tim (Member)** | Melihat task yang ditugaskan kepadanya, dikelompokkan per project. Mengubah status task miliknya (To Do, In Progress, Done). Menulis komentar pada task. Di API juga mengubah dan menghapus komentar sendiri |

Aturan akses dijaga **di sisi server** (RBAC), bukan hanya dengan menyembunyikan tombol. Member yang membuka aksi khusus PM mendapat **403 Forbidden**, dan pengguna yang belum login dialihkan ke halaman login (web) atau mendapat **401** (API).

## 2. Teknologi

| Teknologi | Fungsi |
|---|---|
| Node.js 18+ dan Express.js 4 | Server web dan routing |
| MySQL + `mysql2/promise` | Database relasional, memakai connection pool |
| EJS + Bootstrap 5 | Tampilan halaman web |
| `bcrypt` | Hash password (salt acak, cost factor 10) |
| `express-session` | Sesi login (cookie `httpOnly`, berlaku 2 jam) |
| `Joi` | Validasi input di sisi server |
| `dotenv` | Membaca pengaturan dari file `.env` |

---

## 3. Alur proyek

### 3.1 Alur penggunaan aplikasi

```mermaid
flowchart TD
    A([Mulai]) --> B{"Sudah punya akun?"}
    B -- Belum --> C["Register: pilih role PM atau Member"]
    C --> D["Login"]
    B -- Sudah --> D
    D --> E{"Role pengguna?"}
    E -- PM --> F["Dashboard PM: daftar project dan ringkasan tim"]
    E -- Member --> G["Dashboard Member: task per project"]
    F --> H["Buat project"]
    H --> I["Buka papan kanban project"]
    I --> J["Buat task: judul, deadline, penanggung jawab"]
    J --> K["Task muncul di kolom To Do"]
    G --> L["Buka task yang ditugaskan"]
    K --> L
    L --> M["Ubah status: To Do, In Progress, Done"]
    L --> N["Tulis komentar"]
    M --> O([Selesai])
    N --> O
```

### 3.2 Alur sebuah request (arsitektur berlapis)

Setiap request, baik dari browser maupun Postman, melewati lapisan yang sama. Tiap lapisan punya satu tugas.

```mermaid
flowchart LR
    Client["Browser atau Postman"] --> Route["Route<br/>src/routes"]
    Route --> MW["Middleware<br/>login, role, Joi"]
    MW -->|lolos| Ctrl["Controller<br/>src/controllers"]
    MW -->|gagal| Err["errorHandler<br/>400, 401, 403, 404"]
    Ctrl --> Svc["Service<br/>src/services"]
    Svc --> DB[("MySQL")]
    DB --> Svc
    Svc --> Ctrl
    Ctrl --> Resp["Respons<br/>halaman EJS atau JSON"]
    Err --> Resp
```

| Lapisan | Tugas | Contoh |
|---|---|---|
| Route | Memetakan URL + method ke middleware dan controller | `r.post('/projects', pm, validateApi(project), wrap(c.createProject))` |
| Middleware | Memeriksa login, role, dan validasi Joi sebelum controller jalan | `requireLoginApi`, `requireRoleApi('pm')`, `validateApi(schema)` |
| Controller | Mengatur alur satu request dan menyusun respons | `apiController.createTask` |
| Service | Satu-satunya tempat yang berbicara dengan database (SQL) | `taskService.create` |
| Error handler | Mengubah semua error menjadi halaman error atau JSON | `errorHandler.js` |

### 3.3 Alur lengkap: PM membuat task, Member mengubah statusnya

```mermaid
sequenceDiagram
    actor PM
    actor Member
    participant S as Server Express
    participant DB as MySQL

    PM->>S: POST /api/auth/login
    S->>DB: cari user berdasarkan email
    S->>S: bcrypt.compare password dengan hash
    S-->>PM: 200 dan cookie sesi

    PM->>S: POST /api/projects/2/tasks dengan assigned_to Member
    S->>S: requireLoginApi, requireRoleApi pm, validasi Joi
    S->>S: getAuthorized: PM harus pemilik project
    S->>DB: INSERT INTO tasks
    S-->>PM: 201 task berhasil dibuat

    Member->>S: PATCH /api/tasks/4/status
    S->>S: requireLoginApi, validasi Joi
    S->>S: getAuthorized lalu canChange: harus penanggung jawab
    S->>DB: UPDATE tasks SET status
    S-->>Member: 200 status berubah
```

### 3.4 Status task

```mermaid
stateDiagram-v2
    [*] --> todo : task dibuat
    todo --> in_progress : mulai dikerjakan
    in_progress --> done : selesai
    in_progress --> todo : dikembalikan
    done --> in_progress : dibuka lagi
```

Urutan normalnya **todo, in_progress, done**. Penanggung jawab task (dan PM pemilik project) boleh mengubah status, dan nilai di luar tiga status ini ditolak Joi dengan 400.

### 3.5 Hak akses per role

| Aksi | PM (pemilik) | Member | Tanpa login |
|---|---|---|---|
| Register dan login | Ya | Ya | Ya |
| Melihat daftar project | Project miliknya | Project yang punya task untuknya | Ditolak |
| Membuka project atau task | Miliknya | Hanya yang berkaitan dengannya | Ditolak |
| Membuat, mengubah, menghapus project | Ya | 403 | Ditolak |
| Membuat, mengubah, menghapus task | Ya | 403 | Ditolak |
| Mengubah status task | Ya | Hanya task miliknya | Ditolak |
| Menulis komentar | Ya | Ya | Ditolak |
| Mengubah komentar | Hanya miliknya | Hanya miliknya | Ditolak |
| Menghapus komentar | Miliknya atau di project-nya | Hanya miliknya | Ditolak |

---

## 4. ERD dan struktur database

### 4.1 Diagram ERD

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : "membuat"
    PROJECTS ||--o{ TASKS : "memiliki"
    USERS |o--o{ TASKS : "ditugaskan"
    TASKS ||--o{ COMMENTS : "memiliki"
    USERS ||--o{ COMMENTS : "menulis"

    USERS {
        int id PK
        varchar name
        varchar email UK
        varchar password "hash bcrypt"
        enum role "pm atau member"
        timestamp created_at
    }
    PROJECTS {
        int id PK
        varchar name
        text description
        int created_by FK
        timestamp created_at
    }
    TASKS {
        int id PK
        int project_id FK
        varchar title
        text description
        date deadline
        enum status "todo, in_progress, done"
        int assigned_to FK "boleh kosong"
        timestamp created_at
    }
    COMMENTS {
        int id PK
        int task_id FK
        int user_id FK
        text body
        timestamp created_at
    }
```

Cara membaca: satu user bisa membuat banyak project, satu project punya banyak task, satu user bisa ditugaskan ke banyak task (penugasan boleh kosong), satu task punya banyak komentar, dan satu user bisa menulis banyak komentar.

### 4.2 Foreign key dan aturan hapus

| Relasi | Foreign key | Saat induk dihapus | Alasan |
|---|---|---|---|
| user membuat project | `projects.created_by` -> `users.id` | `CASCADE` | Project ikut terhapus bila pembuatnya dihapus |
| project memiliki task | `tasks.project_id` -> `projects.id` | `CASCADE` | Tidak ada task yatim tanpa project |
| user ditugaskan ke task | `tasks.assigned_to` -> `users.id` | `SET NULL` | Task tetap ada dan menjadi "Unassigned" |
| task memiliki komentar | `comments.task_id` -> `tasks.id` | `CASCADE` | Komentar ikut terhapus bersama task |
| user menulis komentar | `comments.user_id` -> `users.id` | `CASCADE` | Komentar ikut terhapus bersama penulisnya |

Keanggotaan seorang member di sebuah project ditentukan dari **penugasan task** (tidak ada tabel keanggotaan terpisah). Menugaskan task kepada seseorang sama dengan memasukkannya ke project itu.

### 4.3 Kamus data

**`users`**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT, auto increment | Primary key |
| `name` | VARCHAR(100) | Nama lengkap |
| `email` | VARCHAR(150), unik | Dipakai untuk login |
| `password` | VARCHAR(255) | Hash bcrypt, bukan password asli |
| `role` | ENUM('pm','member') | Menentukan hak akses, default `member` |
| `created_at` | TIMESTAMP | Waktu akun dibuat |

**`projects`**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT, auto increment | Primary key |
| `name` | VARCHAR(150) | Nama project |
| `description` | TEXT, boleh kosong | Deskripsi |
| `created_by` | INT | FK ke `users.id` (PM pemilik) |
| `created_at` | TIMESTAMP | Waktu dibuat |

**`tasks`**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT, auto increment | Primary key |
| `project_id` | INT | FK ke `projects.id` |
| `title` | VARCHAR(200) | Judul task |
| `description` | TEXT, boleh kosong | Detail task |
| `deadline` | DATE, boleh kosong | Tenggat, format `YYYY-MM-DD` |
| `status` | ENUM('todo','in_progress','done') | Default `todo` |
| `assigned_to` | INT, boleh kosong | FK ke `users.id` (penanggung jawab) |
| `created_at` | TIMESTAMP | Waktu dibuat |

**`comments`**

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | INT, auto increment | Primary key |
| `task_id` | INT | FK ke `tasks.id` |
| `user_id` | INT | FK ke `users.id` (penulis) |
| `body` | TEXT | Isi komentar |
| `created_at` | TIMESTAMP | Waktu ditulis |

---

## 5. Struktur folder dan fungsi tiap file

```
mini-trello/
├── app.js
├── migrate.js
├── package.json
├── package-lock.json
├── .env                     (rahasia, tidak ikut Git)
├── .env.example
├── .gitignore
├── README.md
├── postman/
│   └── Mini-Trello-API.postman_collection.json
├── src/
│   ├── config/
│   │   └── db.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── projectRoutes.js
│   │   ├── taskRoutes.js
│   │   └── apiRoutes.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── apiAuth.js
│   │   ├── validate.js
│   │   └── errorHandler.js
│   ├── schemas/
│   │   ├── authSchema.js
│   │   ├── projectSchema.js
│   │   └── taskSchema.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── projectController.js
│   │   ├── taskController.js
│   │   └── apiController.js
│   └── services/
│       ├── userService.js
│       ├── projectService.js
│       ├── taskService.js
│       └── commentService.js
└── views/
    ├── auth/        login.ejs, register.ejs
    ├── projects/    index.ejs, show.ejs
    ├── tasks/       show.ejs
    ├── partials/    header.ejs, footer.ejs
    └── error.ejs
```

### 5.1 File di folder utama

| File | Fungsi |
|---|---|
| `app.js` | Titik masuk aplikasi. Menyiapkan Express, pembaca body (form dan JSON), sesi login, pesan flash, mendaftarkan semua route (`/api` untuk REST API, sisanya untuk web), lalu memasang `notFound` dan `errorHandler` di urutan paling akhir |
| `migrate.js` | Skrip pembuat database. Menghapus lalu membuat ulang keempat tabel (urutan hapus: comments, tasks, projects, users) dan mengisi data demo. Aman dijalankan berulang |
| `package.json` | Daftar dependensi dan skrip `npm run migrate`, `npm start`, `npm run dev` |
| `package-lock.json` | Mengunci versi persis semua paket agar instalasi sama di semua komputer |
| `.env` | Pengaturan rahasia lokal (kredensial MySQL, `SESSION_SECRET`). **Tidak boleh** masuk Git |
| `.env.example` | Contoh `.env` tanpa data rahasia, sebagai panduan untuk orang yang meng-clone repo |
| `.gitignore` | Memberi tahu Git untuk mengabaikan `node_modules/`, `.env`, dan `desktop.ini` |
| `README.md` | Dokumentasi ini |
| `postman/Mini-Trello-API.postman_collection.json` | Collection Postman siap import: 34 request dengan skrip test otomatis |

### 5.2 `src/config`

| File | Fungsi |
|---|---|
| `db.js` | Membuat connection pool MySQL dari nilai `.env`. Opsi `dateStrings: true` membuat kolom DATE keluar sebagai teks `YYYY-MM-DD` agar tidak bergeser zona waktu |

### 5.3 `src/routes` (pemetaan URL)

| File | Fungsi |
|---|---|
| `authRoutes.js` | Route web untuk login, register, logout |
| `projectRoutes.js` | Route web untuk dashboard, papan kanban, buat dan hapus project |
| `taskRoutes.js` | Route web untuk buat task, detail task, ubah status, komentar, hapus task |
| `apiRoutes.js` | **Semua endpoint REST API** di bawah `/api`. Tiap baris menyusun: login atau role, validasi Joi, lalu controller |

### 5.4 `src/middleware` (penjaga sebelum controller)

| File | Fungsi |
|---|---|
| `auth.js` | Untuk halaman web: `requireLogin` (belum login dialihkan ke `/login`), `guestOnly` (sudah login tidak perlu membuka login lagi), `requireRole('pm')` (RBAC, member mendapat 403) |
| `apiAuth.js` | Versi JSON untuk API: `requireLoginApi` (401), `requireRoleApi` (403), `validateApi` (400 beserta daftar error Joi) |
| `validate.js` | Validasi Joi untuk form web. Jika gagal, pesan error disimpan sebagai flash lalu pengguna dikembalikan ke halaman sebelumnya |
| `errorHandler.js` | `wrap` meneruskan error dari fungsi async, `httpError` membuat error dengan kode status, `notFound` untuk URL yang tidak ada, `errorHandler` menjawab JSON untuk `/api/*` dan halaman error untuk web. Error server tidak membocorkan stack trace |

### 5.5 `src/schemas` (aturan validasi Joi)

| File | Fungsi |
|---|---|
| `authSchema.js` | `register` (nama 2-100 karakter, email valid, password 6-72 karakter, role `pm` atau `member`) dan `login` |
| `projectSchema.js` | `project`: nama 3-150 karakter wajib, deskripsi opsional |
| `taskSchema.js` | `task` (judul 3-200 karakter, deadline harus tanggal kalender yang nyata, penanggung jawab angka), `status` (hanya `todo`, `in_progress`, `done`), `comment` (1-1000 karakter) |

### 5.6 `src/controllers` (alur satu request)

| File | Fungsi |
|---|---|
| `authController.js` | Web: tampilkan form login dan register, proses register (cek email unik lalu simpan), proses login (hanya `id`, `name`, `role` yang masuk sesi), logout |
| `projectController.js` | Web: `index` (dashboard, isinya berbeda per role), `show` (papan kanban), `create`, `remove` |
| `taskController.js` | Web: `create` (cek penanggung jawab harus member), `show` (detail dan komentar), `updateStatus`, `addComment`, `remove` |
| `apiController.js` | **Seluruh logika REST API**: register, login, logout, me, daftar anggota, CRUD project, CRUD task, ubah status, dan komentar. Semua jawaban berbentuk `{ success, message, data }` |

### 5.7 `src/services` (satu-satunya tempat SQL)

| File | Fungsi |
|---|---|
| `userService.js` | `findByEmail`, `create` (hash password dengan bcrypt), `authenticate` (bcrypt.compare, jawaban sama untuk email salah atau password salah), `listMembers` |
| `projectService.js` | `listFor` (project sesuai role), `workloadForUser` dan `teamOverview` (ringkasan dashboard), `create`, `find`, `update`, `remove`, `canView`, dan **`getAuthorized`** sebagai penjaga akses project (404 jika tidak ada, 403 jika bukan haknya) |
| `taskService.js` | `STATUSES` (tiga kolom kanban), `listByProject`, `find`, `create`, `update`, `setStatus`, `remove`, dan **`getAuthorized`** sebagai penjaga akses task (mencegah membuka task orang lain dengan menebak id) |
| `commentService.js` | `list`, `add`, `find` (sekaligus mengembalikan pemilik project untuk otorisasi), `updateBody`, `remove` |

### 5.8 `views` (tampilan EJS)

| File | Fungsi |
|---|---|
| `partials/header.ejs` | Pembuka HTML, Bootstrap, navbar (nama, role, tombol logout), dan pesan flash |
| `partials/footer.ejs` | Penutup HTML |
| `auth/login.ejs`, `auth/register.ejs` | Form login dan register |
| `projects/index.ejs` | Dashboard. PM melihat daftar project dan ringkasan tim. Member melihat task miliknya per project |
| `projects/show.ejs` | Papan kanban tiga kolom. PM juga mendapat form tambah task dan tombol hapus project |
| `tasks/show.ejs` | Detail task, form ubah status (hanya untuk yang berhak), dan diskusi komentar |
| `error.ejs` | Halaman error (403, 404, 500) |

---

## 6. Cara menjalankan

**Prasyarat:** Node.js 18 atau lebih baru, MySQL Server yang sedang berjalan, dan (opsional) Postman.

1. Pasang dependensi:
   ```bash
   npm install
   ```
2. Salin contoh pengaturan menjadi `.env`, lalu isi dengan kredensial MySQL milikmu:
   ```bash
   # Windows
   copy .env.example .env
   # macOS / Linux
   cp .env.example .env
   ```
   | Variabel | Arti |
   |---|---|
   | `DB_HOST` | Alamat MySQL, biasanya `localhost` |
   | `DB_USER` | User MySQL, biasanya `root` |
   | `DB_PASSWORD` | Password MySQL (boleh kosong di komputer lokal) |
   | `DB_NAME` | Nama database, default `mini_trello` |
   | `SESSION_SECRET` | Teks acak yang panjang untuk menandatangani cookie sesi |
   | `PORT` | Port server, default `3000` |
3. Buat database, tabel, dan data demo:
   ```bash
   npm run migrate
   ```
   > Perhatian: `migrate.js` **menghapus dan membuat ulang** semua tabel setiap kali dijalankan. Jangan jalankan pada database yang datanya ingin dipertahankan.
4. Jalankan server:
   ```bash
   npm start
   ```
   Buka <http://localhost:3000>. Untuk mode pengembangan dengan auto-restart, gunakan `npm run dev`.

## 7. Akun demo

Dibuat oleh `npm run migrate`. Password semua akun: `password123`.

| Role | Email | id |
|---|---|---|
| Project Manager | `pm@example.com` | 1 |
| Anggota Tim | `member1@example.com` | 2 |
| Anggota Tim | `member2@example.com` | 3 |

Data demo juga mencakup satu project ("Website Redesign"), tiga task, dan satu komentar. Akun baru bisa dibuat lewat halaman Register atau `POST /api/auth/register`.

---

## 8. Route aplikasi web

| Method | URL | Akses | Fungsi |
|---|---|---|---|
| GET | `/login` | Tamu | Form login |
| POST | `/login` | Tamu | Proses login |
| GET | `/register` | Tamu | Form register |
| POST | `/register` | Tamu | Proses register |
| POST | `/logout` | Login | Logout |
| GET | `/projects` | Login | Dashboard (isi berbeda per role) |
| POST | `/projects` | PM | Buat project |
| GET | `/projects/:id` | Login | Papan kanban |
| POST | `/projects/:id/delete` | PM pemilik | Hapus project |
| POST | `/projects/:id/tasks` | PM pemilik | Buat task |
| GET | `/tasks/:id` | Login | Detail task dan komentar |
| POST | `/tasks/:id/status` | PM atau penanggung jawab | Ubah status |
| POST | `/tasks/:id/comments` | Login | Tambah komentar |
| POST | `/tasks/:id/delete` | PM pemilik | Hapus task |

Form HTML hanya mendukung GET dan POST, sehingga hapus dan ubah status memakai POST. Karena itulah REST API di bawah ini disediakan dengan method yang lengkap.

---

## 9. REST API

Alamat dasar: `http://localhost:3000/api`

Kolom **Akses**: *Publik* = tanpa login, *Login* = PM dan Member, *PM* = hanya Project Manager.

### 9.1 Daftar endpoint

| Method | URL | Akses | Fungsi | Sukses |
|---|---|---|---|---|
| POST | `/auth/register` | Publik | Daftar akun baru | 201 |
| POST | `/auth/login` | Publik | Login, membuat sesi | 200 |
| POST | `/auth/logout` | Login | Logout | 200 |
| GET | `/auth/me` | Login | Data user yang sedang login | 200 |
| GET | `/users/members` | PM | Daftar anggota tim | 200 |
| GET | `/projects` | Login | Daftar project sesuai role | 200 |
| POST | `/projects` | PM | Buat project | 201 |
| GET | `/projects/:id` | Login | Detail project beserta task | 200 |
| PUT | `/projects/:id` | PM pemilik | Ubah project | 200 |
| DELETE | `/projects/:id` | PM pemilik | Hapus project (task dan komentar ikut terhapus) | 200 |
| GET | `/projects/:id/tasks` | Login | Daftar task pada project | 200 |
| POST | `/projects/:id/tasks` | PM pemilik | Buat task | 201 |
| GET | `/tasks/:id` | Login | Detail task | 200 |
| PUT | `/tasks/:id` | PM pemilik | Ubah judul, deskripsi, deadline, penanggung jawab | 200 |
| PATCH | `/tasks/:id/status` | PM atau penanggung jawab | Ubah status | 200 |
| DELETE | `/tasks/:id` | PM pemilik | Hapus task | 200 |
| GET | `/tasks/:id/comments` | Login | Daftar komentar task | 200 |
| POST | `/tasks/:id/comments` | Login | Tambah komentar | 201 |
| PATCH | `/comments/:id` | Penulis komentar | Ubah isi komentar | 200 |
| DELETE | `/comments/:id` | Penulis atau PM pemilik | Hapus komentar | 200 |

**PUT atau PATCH?** `PUT` mengganti seluruh field yang boleh diedit (mis. judul, deskripsi, deadline, dan penanggung jawab task sekaligus). `PATCH` hanya mengubah satu bagian (status task, atau isi komentar).

### 9.2 Format respons

Semua respons berbentuk JSON.

Berhasil:
```json
{ "success": true, "message": "Proyek berhasil dibuat.", "data": { "id": 2, "name": "Aplikasi Kasir" } }
```
Gagal:
```json
{ "success": false, "message": "Anda tidak memiliki akses ke endpoint ini." }
```
Gagal validasi (ada daftar `errors`):
```json
{ "success": false, "message": "Validasi gagal.", "errors": ["\"name\" is not allowed to be empty"] }
```

### 9.3 Kode status

| Kode | Arti | Contoh penyebab |
|---|---|---|
| 200 | Berhasil | Data diambil, diubah, atau dihapus |
| 201 | Berhasil dibuat | Project, task, komentar, atau akun baru |
| 400 | Permintaan tidak valid | Gagal validasi Joi, JSON rusak, penanggung jawab bukan member |
| 401 | Belum login | Tidak ada sesi atau sesi sudah berakhir |
| 403 | Dilarang | Member memanggil endpoint khusus PM, atau membuka data orang lain |
| 404 | Tidak ditemukan | Id project, task, atau komentar tidak ada |
| 409 | Konflik | Email sudah terdaftar |
| 500 | Kesalahan server | Pesan umum saja, detail hanya di log server |

---

## 10. Pengujian dengan Postman

### 10.1 Persiapan

1. Jalankan `npm run migrate` lalu `npm start`.
2. Di Postman klik **Import**, lalu pilih `postman/Mini-Trello-API.postman_collection.json`.
3. Pada collection, variabel `baseUrl` sudah berisi `http://localhost:3000`. Ubah bila port-mu berbeda.

### 10.2 Cara kerja autentikasi di Postman

- API memakai **cookie sesi**. Setelah request `Login` berhasil, Postman menyimpan cookie dan otomatis mengirimkannya di request berikutnya. Tidak perlu menyalin token.
- Login ulang dengan akun lain mengganti sesi. Karena itulah di collection, folder PM dijalankan lebih dulu, lalu login sebagai Member.
- Untuk request yang punya body: **Body, pilih raw, pilih JSON**. Header `Content-Type: application/json` sudah terisi di collection.
- ID yang baru dibuat (`projectId`, `taskId`, `commentId`, `memberId`) disimpan otomatis oleh skrip test ke variabel collection, sehingga request berikutnya langsung memakainya.

### 10.3 Isi collection (34 request)

| Folder | Isi | Jumlah |
|---|---|---|
| 1. Autentikasi | Register (POST), register gagal, login PM (POST), cek user (GET) | 4 |
| 2. Project Manager | Daftar anggota (GET), buat project (POST), uji Joi, daftar dan detail project (GET), ubah project (PUT), buat task (POST), uji tanggal tidak valid, daftar dan detail task (GET), ubah task (PUT) | 11 |
| 3. Anggota Tim | Login Member (POST), project saya (GET), ubah status ke In Progress dan Done (PATCH), uji status tidak valid, tambah komentar (POST), komentar kosong, daftar komentar (GET), ubah komentar (PATCH) | 9 |
| 4. Uji RBAC | Member mencoba POST project, PUT task, DELETE project. Semuanya harus **403** | 3 |
| 5. Hapus data | Login PM, hapus komentar, task, dan project (DELETE), cek 404, logout, cek 401 | 7 |

Setiap request punya skrip test yang memeriksa kode status dan bentuk JSON. Cara termudah: klik collection, pilih **Run**, lalu **Run Mini Trello API**. Seluruh 34 request akan hijau (68 pengecekan).

### 10.4 Contoh request dan respons

Semua contoh di bawah diambil dari server yang berjalan dengan data demo bawaan `npm run migrate`.

**1. Login PM**

`POST {{baseUrl}}/api/auth/login`
```json
{ "email": "pm@example.com", "password": "password123" }
```
Respons `200 OK`:
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": { "id": 1, "name": "Demo PM", "role": "pm" }
}
```

**2. Buat project (PM)**

`POST {{baseUrl}}/api/projects`
```json
{ "name": "Aplikasi Kasir", "description": "Proyek kelompok semester 3" }
```
Respons `201 Created`:
```json
{
  "success": true,
  "message": "Proyek berhasil dibuat.",
  "data": {
    "id": 2,
    "name": "Aplikasi Kasir",
    "description": "Proyek kelompok semester 3",
    "created_by": 1,
    "created_at": "2026-12-06 16:29:02"
  }
}
```

**3. Buat task dengan deadline dan penanggung jawab (PM)**

`POST {{baseUrl}}/api/projects/2/tasks`
```json
{
  "title": "Rancang halaman login",
  "description": "Buat mockup dan form",
  "deadline": "2026-12-31",
  "assigned_to": 2
}
```
Respons `201 Created`:
```json
{
  "success": true,
  "message": "Task berhasil dibuat.",
  "data": {
    "id": 4,
    "project_id": 2,
    "title": "Rancang halaman login",
    "description": "Buat mockup dan form",
    "deadline": "2026-12-31",
    "status": "todo",
    "assigned_to": 2,
    "created_at": "2026-12-06 16:29:02",
    "assignee": "Member One",
    "project_name": "Aplikasi Kasir",
    "pm_id": 1
  }
}
```

**4. Ubah task secara penuh (PUT, PM)**

`PUT {{baseUrl}}/api/tasks/4`
```json
{
  "title": "Rancang halaman login (revisi)",
  "description": "Tambahkan validasi",
  "deadline": "2027-01-15",
  "assigned_to": 2
}
```
Respons `200 OK` berisi task yang sudah diperbarui, dengan format seperti contoh 3.

**5. Login sebagai Member, lalu ubah status task (PATCH)**

`POST {{baseUrl}}/api/auth/login`
```json
{ "email": "member1@example.com", "password": "password123" }
```
`PATCH {{baseUrl}}/api/tasks/4/status`
```json
{ "status": "in_progress" }
```
Respons `200 OK`:
```json
{
  "success": true,
  "message": "Status task berhasil diubah.",
  "data": { "id": 4, "title": "Rancang halaman login", "status": "in_progress", "assignee": "Member One" }
}
```
(Respons aslinya memuat semua kolom task, di sini dipersingkat.)

**6. Tambah komentar (Member)**

`POST {{baseUrl}}/api/tasks/4/comments`
```json
{ "body": "Mockup sudah selesai." }
```
Respons `201 Created`:
```json
{
  "success": true,
  "message": "Komentar berhasil ditambahkan.",
  "data": { "id": 2, "task_id": 4, "user_id": 2, "body": "Mockup sudah selesai.", "name": "Member One" }
}
```

**7. Ubah komentar (PATCH) dan hapus (DELETE)**

`PATCH {{baseUrl}}/api/comments/2`
```json
{ "body": "Mockup selesai (sudah direvisi)." }
```
`DELETE {{baseUrl}}/api/comments/2` (tanpa body). Respons `200 OK`:
```json
{ "success": true, "message": "Komentar berhasil dihapus.", "data": null }
```

**8. Hapus project (DELETE, PM)**

`DELETE {{baseUrl}}/api/projects/2`. Respons `200 OK`:
```json
{
  "success": true,
  "message": "Proyek beserta task dan komentarnya berhasil dihapus.",
  "data": null
}
```
Setelah itu `GET {{baseUrl}}/api/projects/2` menjawab `404`, karena task dan komentar di dalamnya ikut terhapus (`ON DELETE CASCADE`).

### 10.5 Contoh respons error (untuk bukti keamanan)

**400, gagal validasi Joi**: `POST /api/projects` dengan body `{ "name": "" }`
```json
{ "success": false, "message": "Validasi gagal.", "errors": ["\"name\" is not allowed to be empty"] }
```

**400, tanggal tidak ada di kalender**: `POST /api/projects/2/tasks` dengan `"deadline": "2026-13-45"`
```json
{ "success": false, "message": "Validasi gagal.", "errors": ["\"deadline\" harus berupa tanggal kalender yang valid"] }
```

**401, belum login**: `GET /api/projects` tanpa login atau setelah logout
```json
{ "success": false, "message": "Anda belum login. Silakan login terlebih dahulu." }
```

**403, Member mencoba aksi PM (RBAC)**: `POST /api/projects` saat login sebagai Member
```json
{ "success": false, "message": "Anda tidak memiliki akses ke endpoint ini." }
```

**404, id tidak ada**: `GET /api/projects/999`
```json
{ "success": false, "message": "Project not found" }
```

**409, email sudah terdaftar**: `POST /api/auth/register` dengan email yang sama dua kali
```json
{ "success": false, "message": "Email sudah terdaftar." }
```

**400, JSON rusak**: body `{bad json`
```json
{ "success": false, "message": "Format JSON pada body tidak valid." }
```

### 10.6 Urutan demo yang disarankan

1. `Login PM`, lalu `Buat project`, lalu `Buat task`. Tunjukkan di database atau di web bahwa datanya muncul.
2. `PUT` ubah project dan task, untuk menunjukkan perbedaan `PUT` (ganti banyak field).
3. `Login Member`, lalu `PATCH` status ke In Progress dan Done. Tunjukkan perbedaannya dengan `PUT` (hanya satu field).
4. Dengan sesi Member, panggil `POST /api/projects`. Hasilnya harus **403**.
5. Tambah dan ubah komentar.
6. Login PM lagi, `DELETE` project, dan tunjukkan task serta komentarnya ikut hilang.
7. `Logout`, lalu `GET /api/projects`. Hasilnya **401**.

---

## 11. Keamanan dan pemenuhan syarat tugas

### 11.1 Syarat wajib

| Syarat | Bagaimana dipenuhi | Lokasi kode |
|---|---|---|
| Hash password dengan bcrypt | Password di-hash (salt acak, cost 10) sebelum disimpan, login memakai `bcrypt.compare` | `src/services/userService.js` |
| RBAC di server | `requireRole('pm')` dan `requireRoleApi('pm')` memagari route PM, dan `getAuthorized` memeriksa kepemilikan data | `src/middleware/auth.js`, `src/middleware/apiAuth.js`, `src/services/*` |
| Foreign key dengan CASCADE atau SET NULL | Lima foreign key, `SET NULL` pada `tasks.assigned_to`, sisanya `CASCADE` | `migrate.js` |
| Validasi Joi sebelum database | Middleware validasi berjalan sebelum controller pada setiap route yang menerima input | `src/middleware/validate.js`, `src/middleware/apiAuth.js`, `src/schemas/*` |

### 11.2 Perlindungan lain

- **SQL injection:** semua query memakai parameterized query (placeholder `?`).
- **Mass assignment:** `stripUnknown: true` membuang field tak dikenal, jadi pengguna tidak bisa menyisipkan `role` lewat form atau body task.
- **IDOR:** `getAuthorized` pada project dan task mencegah pengguna membuka data orang lain hanya dengan menebak `/projects/<id>` atau `/tasks/<id>`.
- **Sesi:** hanya `id`, `name`, dan `role` yang disimpan di sesi, tidak pernah hash password. Cookie `httpOnly` sehingga tidak bisa dibaca JavaScript.
- **Pesan login seragam:** email salah dan password salah menjawab sama, sehingga penyerang tidak bisa menebak email yang terdaftar.
- **Error terpusat:** error server hanya menampilkan pesan umum, stack trace tidak bocor.
- **Rahasia:** `.env` ada di `.gitignore` dan tidak masuk repository.

### 11.3 Pemisahan layer

Routing, middleware, controller, service (SQL), dan view dipisah ke folder masing-masing (lihat bagian 5), sehingga tiap file punya satu tanggung jawab.

---

## 12. Daftar periksa demo

1. Register dan login sebagai PM dan sebagai Member, ambil screenshot kedua dashboard.
2. Kirim form kosong. Form memakai `novalidate`, sehingga Joi menolak di server dan menampilkan pesan error.
3. Sebagai Member, buka aksi khusus PM (misalnya `POST /api/projects`). Server menjawab 403.
4. Hapus project: task dan komentarnya ikut hilang (`ON DELETE CASCADE`). Hapus member: task miliknya tetap ada tetapi menjadi unassigned (`ON DELETE SET NULL`).
5. Jalankan `npm run migrate` lagi untuk menunjukkan tabel dibangun ulang.
6. Jalankan collection Postman lewat Runner: seluruh 34 request harus lulus.

## 13. Pemecahan masalah

| Gejala | Penyebab dan solusi |
|---|---|
| `ECONNREFUSED 127.0.0.1:3306` | MySQL belum berjalan. Nyalakan MySQL (XAMPP, Laragon, atau service Windows) lalu coba lagi |
| `Access denied for user` | `DB_USER` atau `DB_PASSWORD` di `.env` tidak sesuai dengan MySQL-mu |
| `Cannot find module './src/routes/apiRoutes'` | File API belum lengkap. Pastikan `apiRoutes.js`, `apiController.js`, dan `apiAuth.js` ada |
| `EADDRINUSE: port 3000` | Server sudah berjalan di jendela lain. Tutup, atau ubah `PORT` di `.env` |
| Postman 401 di semua request | Belum login. Jalankan request `Login` lebih dulu |
| Postman 404 pada `/api/...` | Server belum di-restart setelah update kode. Hentikan dengan Ctrl+C lalu `npm start` |
| Postman 400 "Format JSON tidak valid" | Body bukan JSON yang benar. Pilih **Body, raw, JSON** dan periksa tanda kutip |
| Data berantakan setelah banyak uji coba | Jalankan `npm run migrate` untuk mengembalikan ke data demo |

## 14. Pengembang

<!-- Tempel di sini bagian identitas pengembang yang sudah ada di README GitHub: nama, NIM, dan peran kedua anggota. -->

| Nama | NIM | Peran |
|---|---|---|
| (Anggota 1) | (NIM) | (bagian yang dikerjakan) |
| (Anggota 2) | (NIM) | (bagian yang dikerjakan) |
