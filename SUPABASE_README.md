# 📚 LMS Bootcamp - Migrasi Firebase ke Supabase

Dokumentasi lengkap untuk migrasi project LMS Bootcamp dari Firebase Firestore ke Supabase PostgreSQL sambil mempertahankan semua logic dan alur yang ada.

---

## 📖 Daftar File Dokumentasi

### 🔧 Setup & Migration
1. **SUPABASE_MIGRATION_GUIDE.md** - Step-by-step setup dan migration guide
2. **SUPABASE_SUMMARY.md** - Ringkasan file-file yang dibuat
3. **DATABASE_SCHEMA.md** - Dokumentasi skema SQL lengkap
4. **REACT_IMPLEMENTATION_EXAMPLES.md** - Contoh implementasi di React

### 📁 File Script & Code
- `scripts/supabase-migration.sql` - SQL script untuk membuat semua tables
- `scripts/supabase-rls-policies.sql` - RLS policies untuk keamanan
- `scripts/migrate-firebase-to-supabase.js` - Script migrasi data dari Firebase
- `src/lib/supabase.ts` - Supabase client library dengan helper functions
- `src/contexts/AuthContext.supabase.tsx` - Updated AuthContext untuk Supabase Auth
- `.env.example` - Template environment variables

---

## ⚡ Quick Start

### Step 1: Setup Supabase Project (5 menit)

```bash
# 1. Buka https://supabase.com
# 2. Create new project
# 3. Tunggu project siap
# 4. Copy credentials ke .env.local

VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Step 2: Buat Database Schema (2 menit)

```bash
# 1. Buka Supabase Dashboard → SQL Editor
# 2. Copy-paste isi file: scripts/supabase-migration.sql
# 3. Click "Run"
# 4. Copy-paste isi file: scripts/supabase-rls-policies.sql
# 5. Click "Run"
```

### Step 3: Migrasi Data (5-15 menit, tergantung jumlah data)

```bash
# Optional - jika Anda punya data di Firebase

# 1. Install dependencies
npm install firebase-admin @supabase/supabase-js dotenv

# 2. Setup Firebase credentials di .env
FIREBASE_CREDENTIALS_PATH=./firebase-credentials.json

# 3. Run migration script
node scripts/migrate-firebase-to-supabase.js
```

### Step 4: Update Code (30-60 menit)

```bash
# 1. Install Supabase client
npm install @supabase/supabase-js

# 2. Update AuthContext.tsx
#    Copy isi dari src/contexts/AuthContext.supabase.tsx

# 3. Update React components
#    Ganti Firestore queries dengan Supabase queries
#    Lihat contoh di: REACT_IMPLEMENTATION_EXAMPLES.md
```

---

## 🏗️ Struktur Database

```
Users (Admin, Guru, Siswa)
├── Profile dengan role-based access
├── Siswa memiliki kelas_id
└── Guru memiliki banyak modul

Kelas
├── Nama kelas & tingkat
└── Digunakan untuk group siswa

Moduls
├── Dibuat oleh Guru
├── Dapat di-target ke Kelas atau Siswa
├── Memiliki banyak ModulItems
└── Memiliki status publikasi

ModulItems (Materi, PDF, YouTube, Kuis, Tugas)
├── Urutan dalam modul
├── Jika tipe KUIS → linked to KuisSoal
└── Tracking progress melalui ProgresSiswa

KuisSoal
├── Pertanyaan dengan 4 opsi A-D
├── Kunci jawaban & bobot nilai
└── Disimpan dalam ModulItem tipe KUIS

ProgresSiswa
├── Track progress siswa per item
├── Status selesai & nilai
├── Jawaban dalam JSONB format
└── Link submission file/tugas
```

---

## 🔐 Security Architecture

### Authentication
- ✅ Supabase Auth (built-in security)
- ✅ Support OAuth & Email/Password
- ✅ Secure session management
- ✅ HTTP-only cookies

### Row Level Security (RLS)
- ✅ Users hanya akses data mereka
- ✅ Gurus akses data siswanya
- ✅ Admins akses semua data
- ✅ Fine-grained policies per tabel

### Data Integrity
- ✅ Foreign key constraints
- ✅ UNIQUE constraints
- ✅ NOT NULL validations
- ✅ Check constraints untuk roles & types

---

## 📊 Key Features

### Untuk Admin
- ✅ Manage users (create, edit, delete)
- ✅ Manage kelas (create, edit, delete)
- ✅ View semua modul & progress siswa
- ✅ Access control & permissions

### Untuk Guru
- ✅ Create & publish modul
- ✅ Add modul items (materi, pdf, video, kuis, tugas)
- ✅ Create quiz questions dengan bobot nilai
- ✅ Assign modul ke kelas atau siswa tertentu
- ✅ View student progress & scores
- ✅ Edit & delete modul sendiri

### Untuk Siswa
- ✅ View modul yang di-assign
- ✅ Complete modul items (mark as done)
- ✅ Submit quiz answers & lihat score
- ✅ Submit tugas dengan file/link
- ✅ Track own progress

---

## 🚀 Helper Functions (Library)

File `src/lib/supabase.ts` menyediakan helper functions untuk semua operasi:

### User Functions
```typescript
userFunctions.getProfile(uid)
userFunctions.getAllUsers()
userFunctions.getAllStudents()
userFunctions.getStudentsByClass(kelasId)
userFunctions.createProfile(user)
userFunctions.updateProfile(userId, updates)
userFunctions.deleteUser(userId)
```

### Kelas Functions
```typescript
kelasFunctions.getAllKelas()
kelasFunctions.getKelasById(id)
kelasFunctions.createKelas(kelas)
kelasFunctions.updateKelas(id, updates)
kelasFunctions.deleteKelas(id)
```

### Modul Functions
```typescript
modulFunctions.getModulsByGuru(guruId)
modulFunctions.getModulById(id)
modulFunctions.getModulesForSiswa(siswaId, kelasId)
modulFunctions.createModul(modul)
modulFunctions.updateModul(id, updates)
modulFunctions.publishModul(id)
modulFunctions.deleteModul(id)
```

### Progress Functions
```typescript
progressFunctions.getProgresBySiswaModul(siswaId, modulId)
progressFunctions.getProgresItem(siswaId, modulItemId)
progressFunctions.createOrGetProgres(siswaId, modulId, modulItemId)
progressFunctions.updateProgres(id, updates)
progressFunctions.markItemCompleted(id, nilai)
progressFunctions.getProgressSummary(siswaId)
```

### Dan lebih banyak lagi...
Lihat `src/lib/supabase.ts` untuk full documentation.

---

## 🔍 Common Queries

### Get modules untuk siswa
```typescript
const { data, error } = await modulFunctions.getModulesForSiswa(
  siswaId,
  kelasId
)
```

### Get progress siswa pada modul
```typescript
const { data, error } = await progressFunctions.getProgresBySiswaModul(
  siswaId,
  modulId
)
```

### Update nilai quiz siswa
```typescript
await progressFunctions.updateProgres(progresId, {
  nilai: 85,
  status_selesai: true,
  selesai_pada: new Date().toISOString()
})
```

### Get all classes
```typescript
const { data, error } = await kelasFunctions.getAllKelas()
```

### Assign modul to kelas
```typescript
await targetFunctions.assignModulToKelas(modulId, kelasId)
```

---

## 🐛 Troubleshooting

### "Supabase credentials not found"
**Solusi:** Pastikan `.env.local` ada dengan format yang benar
```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

### "RLS policy violation"
**Solusi:** 
- Pastikan user ter-authenticate
- Cek user role di database
- Verify RLS policy untuk table

### "Foreign key constraint violation"
**Solusi:**
- Insert parent records first (users, kelas, moduls)
- Kemudian insert child records
- Pastikan ID references valid

### Query terlalu lambat
**Solusi:**
- Use specific columns in SELECT (jangan gunakan *)
- Pastikan indexes ada (lihat migration.sql)
- Gunakan LIMIT untuk pagination

---

## 📚 Reference Documentation

### Official Docs
- [Supabase Docs](https://supabase.com/docs)
- [PostgreSQL Docs](https://www.postgresql.org/docs)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

### Project Documentation
- `SUPABASE_MIGRATION_GUIDE.md` - Setup & migration
- `DATABASE_SCHEMA.md` - SQL schema details
- `REACT_IMPLEMENTATION_EXAMPLES.md` - React examples

---

## 📋 Migration Checklist

```
Setup Phase
  [ ] Buat Supabase project
  [ ] Copy credentials ke .env.local
  [ ] Run migration SQL scripts
  
Data Migration
  [ ] Export data dari Firebase (optional)
  [ ] Run migration script
  [ ] Verify data di Supabase dashboard
  
Code Updates
  [ ] Install @supabase/supabase-js
  [ ] Update AuthContext.tsx
  [ ] Update Login/Register pages
  [ ] Update component queries
  [ ] Test authentication
  [ ] Test CRUD operations
  
Testing
  [ ] Test login/register flow
  [ ] Test role-based access
  [ ] Test student progress tracking
  [ ] Test module assignment
  [ ] Test quiz functionality
  [ ] Test file uploads
  
Deployment
  [ ] Update environment variables
  [ ] Test on staging
  [ ] Deploy to production
  [ ] Monitor performance
```

---

## 🎓 Learning Path

1. **Pahami Supabase basics** (30 menit)
   - Read: `SUPABASE_MIGRATION_GUIDE.md`
   - Explore: Supabase Dashboard

2. **Understand database schema** (1 jam)
   - Read: `DATABASE_SCHEMA.md`
   - Explore: Supabase SQL Editor

3. **Learn helper functions** (30 menit)
   - Read: `src/lib/supabase.ts`
   - Browse: Function documentation

4. **See React examples** (1 jam)
   - Read: `REACT_IMPLEMENTATION_EXAMPLES.md`
   - Try: Copy-paste contoh ke project

5. **Implement di project Anda** (2-4 jam)
   - Update AuthContext
   - Update components
   - Test thoroughly

---

## 💡 Best Practices

### 1. Security
- ✅ Always use RLS policies
- ✅ Validate input pada client & server
- ✅ Use parameterized queries (built-in di Supabase client)
- ✅ Never expose API keys di client code

### 2. Performance
- ✅ Use indexes untuk frequent queries
- ✅ Select specific columns, not *
- ✅ Use pagination untuk large datasets
- ✅ Cache frequent queries

### 3. Code Quality
- ✅ Use TypeScript untuk type safety
- ✅ Extract queries ke library (done di supabase.ts)
- ✅ Error handling di semua queries
- ✅ Loading states untuk UX

### 4. Maintainability
- ✅ Consistent naming conventions
- ✅ Documentasi lengkap
- ✅ Tests untuk critical functions
- ✅ Version control untuk schema changes

---

## 🤝 Support

Jika ada pertanyaan atau issue:

1. Check Supabase documentation
2. Check troubleshooting section
3. Review example code
4. Check browser console untuk errors
5. Open issue dengan error details

---

## 📝 Version Info

- **Project:** LMS Bootcamp
- **Framework:** React 19 + Vite
- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth
- **Last Updated:** 2024

---

## 📄 License

Project ini adalah milik internal untuk pembelajaran bootcamp.

---

**Happy Learning! 🚀**

Untuk pertanyaan teknis, silakan refer ke dokumentasi yang tersedia atau hubungi mentor bootcamp.
