# IAT Platform — Design Spec
**Sana:** 2026-04-09  
**Loyiha:** Informatika va Axborot Texnologiyalari Ta'lim Platformasi

---

## 1. Loyiha maqsadi

Informatika fani uchun to'liq veb-platforma. Talabalar materiallarni o'qiydi, fayllarni yuklab oladi, videolarni tomosha qiladi va testlarni yechadi. Admin barcha kontentni boshqaradi.

---

## 2. Tech Stack

| Qatlam | Texnologiya |
|---|---|
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Auth | JWT (httpOnly cookie, 7 kun) |
| File storage | Multer → `/public/uploads/materials/` |
| Frontend | EJS templating + Vanilla JS |
| Styling | Tailwind CSS |
| Xavfsizlik | helmet, express-rate-limit, express-validator |
| Qo'shimcha | morgan, compression, connect-flash, method-override |

**Til:** Faqat O'zbek tili  
**Deploy:** Local ishlab, keyin server

---

## 3. Foydalanuvchi rollari

### Talaba (Student)
- Ro'yxatdan o'tish: ism, familiya, email, parol
- Login: email + parol
- Mavzularni ko'rish va o'rganish
- PDF/DOCX fayllarni brauzerda ochish va yuklab olish
- YouTube videolarni sayt ichida tomosha qilish
- Testlarni yechish (bir necha marta), natijani ko'rish
- Profil: progress statistikasi, test natijalari tarixi

### Admin
- Login: email + parol (`.env` dan, ro'yxatdan o'tish yo'q)
- Mavzular CRUD — mavzu qo'shish keng forma (qarang §8.3)
- Materiallar yuklash/o'chirish (ma'ruza, fan dasturi, amaliy, laboratoriya)
- Video qo'shish/o'chirish (YouTube link)
- Test yaratish/tahrirlash/o'chirish (inline forma)
- Foydalanuvchilar ro'yxati va natijalari

---

## 4. Authentication

**Yondashuv:** httpOnly Cookie-based JWT

```
POST /api/auth/login
  → bcrypt.compare(password, hash)
  → JWT sign({ userId, role }, secret, { expiresIn: '7d' })
  → res.cookie('token', jwt, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' })
  → redirect: student → /topics, admin → /admin

Middleware (auth.js):
  → req.cookies.token mavjudligini tekshiradi
  → jwt.verify() → req.user = { id, role }
  → Token yo'q yoki muddati o'tgan → /login redirect

Logout:
  → res.clearCookie('token') → / redirect
```

**Brute force himoya:** Login endpointda `express-rate-limit` — 15 daqiqada max 10 urinish.

**Admin seeder:** `server.js` ishga tushganda DB da admin yo'q bo'lsa, `.env` kredensiallaridan admin yaratiladi.

---

## 5. Loyiha tuzilmasi

```
/
├── server.js                  # Entry point
├── .env                       # Muhit o'zgaruvchilari
├── package.json
├── config/
│   └── db.js                  # MongoDB ulanish
├── models/
│   ├── User.js
│   ├── Topic.js
│   ├── Material.js
│   ├── Video.js
│   └── Test.js
├── middleware/
│   ├── auth.js                # JWT verify (student + admin)
│   ├── adminAuth.js           # Faqat admin rolini tekshiradi
│   └── upload.js              # Multer config
├── routes/
│   ├── auth.js
│   ├── topics.js
│   ├── materials.js
│   ├── videos.js
│   ├── tests.js
│   └── admin.js
├── controllers/
│   ├── authController.js
│   ├── topicController.js
│   ├── materialController.js
│   ├── videoController.js
│   ├── testController.js
│   └── adminController.js
├── views/
│   ├── layouts/
│   │   ├── main.ejs           # Student layout (indigo navbar)
│   │   └── admin.ejs          # Admin layout (slate sidebar)
│   ├── partials/
│   │   ├── navbar.ejs
│   │   ├── footer.ejs
│   │   └── flash.ejs          # Flash xabarlari
│   └── pages/
│       ├── index.ejs
│       ├── login.ejs
│       ├── register.ejs
│       ├── topics/
│       │   ├── index.ejs
│       │   ├── show.ejs
│       │   └── test.ejs
│       ├── profile.ejs
│       ├── admin/
│       │   ├── dashboard.ejs
│       │   ├── topics.ejs
│       │   ├── topic-detail.ejs
│       │   ├── test-create.ejs
│       │   └── users.ejs
│       └── errors/
│           ├── 404.ejs
│           └── 500.ejs
└── public/
    ├── css/
    │   └── style.css          # Tailwind output
    ├── js/
    │   ├── test.js            # Test timer + savol navigatsiya
    │   ├── admin-test.js      # Dinamik savol qo'shish
    │   └── flash.js           # Toast notifications
    └── uploads/
        └── materials/         # Yuklangan fayllar
```

---

## 6. Ma'lumotlar bazasi modellari

### User
```js
{
  firstName: String (required),
  lastName: String (required),
  email: String (required, unique),
  passwordHash: String (required),
  role: String (enum: ['student', 'admin'], default: 'student'),
  lastLogin: Date,
  testResults: [{
    testId: ObjectId (ref: 'Test'),
    score: Number,
    totalQuestions: Number,
    percentage: Number,
    timeTaken: Number,    // sekundda
    completedAt: Date
  }],
  completedTopics: [ObjectId (ref: 'Topic')],
  createdAt: Date
}
```

### Topic
```js
{
  title: String (required),
  description: String,
  order: Number (default: 0),
  subject: String,
  isPublished: Boolean (default: true),
  createdAt: Date
}
```

### Material
```js
{
  topicId: ObjectId (ref: 'Topic', required),
  type: String (enum: ['lecture', 'lab', 'syllabus', 'other']),
  title: String (required),
  description: String,
  fileUrl: String (required),
  fileName: String,
  fileType: String (enum: ['pdf', 'docx', 'doc']),
  fileSize: Number,         // baytda
  downloadCount: Number (default: 0),
  createdAt: Date
}
```

### Video
```js
{
  topicId: ObjectId (ref: 'Topic', required),
  title: String (required),
  description: String,
  youtubeUrl: String (required),
  youtubeId: String (required),   // URL dan avtomatik ajratiladi
  duration: String,               // "12:34" — admin kiritadi
  createdAt: Date
}
```

### Test
```js
{
  topicId: ObjectId (ref: 'Topic', required),
  title: String (required),
  questions: [{
    questionText: String (required),
    options: [{
      text: String,
      isCorrect: Boolean (default: false)
    }],
    points: Number (default: 1)
  }],
  timeLimit: Number (default: 0),   // daqiqada, 0 = cheksiz
  passingScore: Number (default: 60), // % da
  createdAt: Date
}
```

---

## 7. API Endpoints

### Auth
| Method | URL | Auth | Tavsif |
|---|---|---|---|
| POST | /api/auth/register | — | Ro'yxatdan o'tish |
| POST | /api/auth/login | — | Kirish (cookie set) |
| POST | /api/auth/logout | user | Chiqish (cookie clear) |
| GET | /api/auth/me | user | Joriy foydalanuvchi |

### Topics
| Method | URL | Auth | Tavsif |
|---|---|---|---|
| GET | /api/topics | — | Barcha mavzular |
| GET | /api/topics/:id | — | Bitta mavzu |
| POST | /api/topics | admin | Mavzu yaratish |
| PUT | /api/topics/:id | admin | Mavzu tahrirlash |
| DELETE | /api/topics/:id | admin | Mavzu o'chirish |

### Materials
| Method | URL | Auth | Tavsif |
|---|---|---|---|
| GET | /api/topics/:id/materials | user | Mavzu materiallari |
| POST | /api/topics/:id/materials | admin | Fayl yuklash (multipart) |
| DELETE | /api/materials/:id | admin | Material o'chirish |
| GET | /api/materials/:id/download | user | Fayl yuklab olish |

### Videos
| Method | URL | Auth | Tavsif |
|---|---|---|---|
| GET | /api/topics/:id/videos | user | Mavzu videolari |
| POST | /api/topics/:id/videos | admin | Video qo'shish |
| DELETE | /api/videos/:id | admin | Video o'chirish |

### Tests
| Method | URL | Auth | Tavsif |
|---|---|---|---|
| GET | /api/topics/:id/tests | user | Mavzu testlari |
| GET | /api/tests/:id | user | Test (isCorrect ko'rinmaydi) |
| POST | /api/topics/:id/tests | admin | Test yaratish |
| PUT | /api/tests/:id | admin | Test tahrirlash |
| DELETE | /api/tests/:id | admin | Test o'chirish |
| POST | /api/tests/:id/submit | user | Javoblarni yuborish |
| GET | /api/tests/:id/results | user | O'z natijasi |

### Admin
| Method | URL | Auth | Tavsif |
|---|---|---|---|
| GET | /api/admin/stats | admin | Umumiy statistika |
| GET | /api/admin/users | admin | Foydalanuvchilar ro'yxati |
| GET | /api/admin/users/:id/results | admin | Foydalanuvchi natijalari |

---

## 8. Frontend sahifalar

### Public
- `/` — Hero + mavzular grid (published mavzular)
- `/login` — Login forma
- `/register` — Ro'yxatdan o'tish forma

### Student (auth required)
- `/topics` — Mavzular kartochkalar, har bir kartochkada progress % ko'rsatiladi
- `/topics/:id` — Tabs: Materiallar | Videolar | Testlar. Sahifa ochilganda avtomatik "ko'rilgan" belgilanadi (AJAX)
- `/topics/:id/test/:testId` — Test sahifasi: 1 ta savol, progress bar, countdown timer, modal
- `/profile` — Progress oynasi (qarang §8.4), test natijalari tarixi jadvali

### Admin (admin auth required)
- `/admin` — Dashboard: stats kartochkalar + so'nggi foydalanuvchilar
- `/admin/topics` — Mavzular jadvali CRUD + "Mavzu qo'shish" modal (qarang §8.3)
- `/admin/topics/:id` — Keng tahrirlash sahifasi: tabs bo'yicha materiallar, videolar, testlar
- `/admin/users` — Foydalanuvchilar jadvali, natijalar modal

---

## 8.3 Mavzu qo'shish / tahrirlash keng formasi

`/admin/topics` sahifasidagi **"+ Mavzu qo'shish"** tugmasi bosilganda ko'p bo'limli modal yoki alohida sahifa (`/admin/topics/new`) ochiladi. Ichida quyidagi tablar mavjud:

### Tab 1 — Asosiy ma'lumotlar
| Maydon | Turi | Izoh |
|---|---|---|
| Mavzu nomi | text (required) | |
| Tavsif | textarea | |
| Tartib raqami | number | Saralash uchun |
| Fan nomi | text | |
| Nashr holati | checkbox | default: nashr qilingan |

### Tab 2 — Materiallar
Har bir material qo'shish uchun **"+ Material qo'shish"** tugmasi, u quyidagi kichik formani ochadi:

| Maydon | Turi | Izoh |
|---|---|---|
| Material turi | select | `ma'ruza` / `fan dasturi` / `amaliy mashg'ulot` / `laboratoriya mashg'uloti` |
| Sarlavha | text (required) | |
| Tavsif | textarea | ixtiyoriy |
| Fayl | file input | PDF, DOC, DOCX; max 50MB |

Qo'shilgan materiallar ro'yxat ko'rinishida pastda ko'rsatiladi (o'chirish tugmasi bilan).

### Tab 3 — YouTube Videolar
Har bir video uchun **"+ Video qo'shish"** tugmasi:

| Maydon | Turi | Izoh |
|---|---|---|
| Sarlavha | text (required) | |
| YouTube URL | url (required) | Saqlashda `youtubeId` avtomatik ajratiladi |
| Davomiyligi | text | Masalan: "14:32" |
| Tavsif | textarea | ixtiyoriy |

Qo'shilgan videolar thumbnail (YouTube preview) bilan ro'yxatda ko'rinadi.

### Tab 4 — Test
Bitta mavzuga bitta test. Test mavjud bo'lmasa **"Test yaratish"** tugmasi, mavjud bo'lsa **"Testni tahrirlash"** tugmasi ko'rsatiladi.

**Test asosiy sozlamalari:**
| Maydon | Turi | Izoh |
|---|---|---|
| Test sarlavhasi | text (required) | |
| Vaqt chegarasi | number | daqiqada; 0 = cheksiz |
| O'tish bali | number | % da; default: 60 |

**Savollar (dinamik, JS orqali):**
- **"+ Savol qo'shish"** tugmasi — yangi savol bloki qo'shiladi
- Har bir savol bloki:
  - `questionText` — textarea
  - `points` — number (default: 1)
  - 4 ta variant maydoni (`option[0..3].text`)
  - Har bir variant yonida radio/checkbox — to'g'ri javobni belgilash
  - Savol blokini o'chirish tugmasi (×)
- Savollarni tepaga/pastga siljitish (drag yoki ↑↓ tugmalar)

**Saqlash:** forma submit bo'lganda birinchi mavzu saqlanadi, so'ng materiallar yuklanadi, video va test parallel POST so'rovlar bilan yuboriladi.

---

## 8.4 Talaba progress oynasi (`/profile`)

Talabaning `/profile` sahifasida quyidagi bo'limlar:

### Umumiy progress paneli
```
┌─────────────────────────────────────────────────────┐
│  Salom, [Ism Familiya]!                             │
│  ─────────────────────────────────────────────────  │
│  8 / 12 mavzu o'rganilgan          [██████░░░░] 67% │
│  5 / 8  test topshirilgan          [██████░░░░] 63% │
│  O'rtacha test natijasi:  74%                       │
└─────────────────────────────────────────────────────┘
```

### Mavzular progress jadval
Har bir mavzu uchun qator:
| Mavzu nomi | Ko'rgan/Ko'rmagan | Test natijasi (eng yaxshi) | Holat |
|---|---|---|---|
| Mavzu 1 | ✅ Ko'rilgan | 85% | Muvaffaqiyatli |
| Mavzu 2 | ✅ Ko'rilgan | 42% | O'tilmadi |
| Mavzu 3 | ⬜ Ko'rilmagan | — | — |

- "Ko'rilgan" belgisi: `completedTopics` arrayda mavzuId bor bo'lsa
- Test natijasi: `testResults` dan eng yuqori `percentage`

### Test natijalari tarixi
Barcha urinishlar xronologik jadval:
| Sana | Mavzu | Test | Ball | Natija |
|---|---|---|---|---|
| 2026-04-08 | Mavzu 1 | 1-test | 85% | ✅ O'tdi |
| 2026-04-07 | Mavzu 2 | 2-test | 42% | ❌ O'tmadi |

- Eng yaxshi natija **qalin** bilan belgilanadi
- Filter: mavzu bo'yicha yoki sana bo'yicha

---

## 9. Xususiyatlar

### PDF Viewer
- `<iframe src="/uploads/materials/file.pdf">` bilan brauzerda ochiladi
- Alohida tab ochish imkoniyati ham beriladi

### YouTube Embed
```js
function extractYoutubeId(url) {
  // /watch?v=ID yoki youtu.be/ID
  const match = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}
// <iframe src="https://www.youtube.com/embed/{ID}" ...>
```

### Test tizimi
- Bir vaqtda 1 ta savol ko'rsatiladi
- Yuqorida: savol N/JAMI + progress bar + timer (agar timeLimit > 0)
- "Yakunlash" → "Ishonchingiz komilmi?" modal → submit
- Natija: har savol uchun to'g'ri/noto'g'ri + umumiy ball
- Talaba bir testni bir necha marta topshira oladi
- Profilida: faqat eng yaxshi natija ko'rsatiladi

### Progress tracking
- Mavzu sahifasini ochganda AJAX orqali `completedTopics` ga qo'shiladi
- Profil: "8/12 mavzu o'rganilgan" progress bar
- Test natijalari: barcha urinishlar tarixi (eng yaxshisi belgilangan)

---

## 10. Xavfsizlik

- `helmet` — security headers (XSS, clickjacking, MIME sniffing)
- `express-rate-limit` — login: 15 daqiqada max 10 urinish
- `express-validator` — server-side validation barcha endpointlarda
- bcrypt (saltRounds: 12) — parol hashlash
- httpOnly + sameSite cookie — XSS dan himoya
- Fayl turi tekshiruvi: faqat `pdf`, `doc`, `docx` ruxsat
- Fayl hajmi: max 50MB
- Fayl nomi sanitizatsiya — xavfsiz nom generatsiya (uuid + extension)
- Admin route'lar alohida `adminAuth` middleware bilan

---

## 11. .env fayli

```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/iat_platform
JWT_SECRET=your_super_secret_key_here
ADMIN_EMAIL=admin@iat.uz
ADMIN_PASSWORD=Admin@123456
NODE_ENV=development
```

---

## 12. Ishni boshlash tartibi

1. `package.json`, `.env`, MongoDB ulanish (`config/db.js`)
2. Barcha Mongoose modellari
3. Middleware (auth, adminAuth, upload)
4. Auth tizimi (register, login, logout) + Admin seeder
5. Topics API + views
6. Materials API (fayl upload, download, PDF viewer)
7. Videos API + YouTube embed
8. Tests API (yaratish, submit, natija)
9. Admin panel (barcha sahifalar)
10. Student sahifalar (topics, profile, test)
11. Public sahifalar (bosh sahifa, login, register)
12. Xato sahifalari (404, 500)
13. Test va debug
