const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = "admin123"; // Ganti password admin sesuai keinginanmu
const DATA_FILE = path.join(__dirname, "data.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Pastikan folder uploads tersedia
const uploadDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Konfigurasi penyimpanan gambar upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + file.originalname.replace(/\s+/g, "-");
    cb(null, uniqueName);
  }
});
const upload = multer({ storage });

// Inisialisasi file database JSON jika belum ada
const defaultData = {
  profile: {
    name: "Nama Lengkap Kamu",
    bio: "Halo! Saya seorang pelajar dan pengembang web yang antusias membangun aplikasi bermanfaat.",
    skills: ["HTML", "CSS", "JavaScript", "Node.js"],
    photo: ""
  },
  projects: [],
  certificates: [],
  comments: []
};

function readData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 2));
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Cek Password Admin
function checkAuth(req, res, next) {
  const pass = req.headers["x-admin-password"];
  if (pass !== ADMIN_PASSWORD) {
    return res.status(401).json({ message: "Password admin salah!" });
  }
  next();
}

// 1. Ambil semua data portofolio (Untuk Pengunjung & Admin)
app.get("/api/portfolio", (req, res) => {
  res.json(readData());
});

// 2. Update Profil & Keahlian (Admin)
app.post("/api/profile", checkAuth, upload.single("photo"), (req, res) => {
  const data = readData();
  const { name, bio, skills } = req.body;

  data.profile.name = name || data.profile.name;
  data.profile.bio = bio || data.profile.bio;
  data.profile.skills = skills
    ? skills.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  if (req.file) {
    data.profile.photo = "/uploads/" + req.file.filename;
  }

  writeData(data);
  res.json({ message: "Profil berhasil diperbarui!", profile: data.profile });
});

// 3. Tambah Proyek Baru (Admin)
app.post("/api/projects", checkAuth, upload.single("image"), (req, res) => {
  const data = readData();
  const newProject = {
    id: Date.now(),
    title: req.body.title,
    description: req.body.description,
    image: req.file ? "/uploads/" + req.file.filename : ""
  };
  data.projects.unshift(newProject);
  writeData(data);
  res.json({ message: "Proyek ditambahkan!", project: newProject });
});

// 4. Hapus Proyek (Admin)
app.delete("/api/projects/:id", checkAuth, (req, res) => {
  const data = readData();
  data.projects = data.projects.filter((p) => p.id !== Number(req.params.id));
  writeData(data);
  res.json({ message: "Proyek dihapus" });
});

// 5. Tambah Sertifikat Baru (Admin)
app.post("/api/certificates", checkAuth, upload.single("image"), (req, res) => {
  const data = readData();
  const newCert = {
    id: Date.now(),
    title: req.body.title,
    issuer: req.body.issuer,
    image: req.file ? "/uploads/" + req.file.filename : ""
  };
  data.certificates.unshift(newCert);
  writeData(data);
  res.json({ message: "Sertifikat ditambahkan!", certificate: newCert });
});

// 6. Hapus Sertifikat (Admin)
app.delete("/api/certificates/:id", checkAuth, (req, res) => {
  const data = readData();
  data.certificates = data.certificates.filter((c) => c.id !== Number(req.params.id));
  writeData(data);
  res.json({ message: "Sertifikat dihapus" });
});

// 7. Kirim Komentar (Pengunjung)
app.post("/api/comments", (req, res) => {
  const { name, message } = req.body;
  if (!name || !message) {
    return res.status(400).json({ message: "Nama dan komentar wajib diisi!" });
  }
  const data = readData();
  const newComment = {
    id: Date.now(),
    name: name.trim(),
    message: message.trim(),
    date: new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    })
  };
  data.comments.unshift(newComment);
  writeData(data);
  res.json({ message: "Komentar terkirim!", comment: newComment });
});

// 8. Hapus Komentar (Admin)
app.delete("/api/comments/:id", checkAuth, (req, res) => {
  const data = readData();
  data.comments = data.comments.filter((c) => c.id !== Number(req.params.id));
  writeData(data);
  res.json({ message: "Komentar dihapus" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server portofolio berjalan di port ${PORT}`);
});

