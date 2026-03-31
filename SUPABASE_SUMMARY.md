# 📋 Ringkasan Migrasi Supabase

## File-File yang Telah Dibuat

### 1. **scripts/supabase-migration.sql** ✅
Skema SQL lengkap untuk membuat semua table di Supabase

**Isi:**
- 8 main tables (users, kelas, moduls, modul_items, kuis_soal, progres_siswa, modul_target_kelas, modul_target_siswa)
- Foreign key constraints dan indexes untuk performa optimal
- Views untuk queries yang sering digunakan
- Triggers untuk auto-update timestamp

**Cara menggunakan:**
1. Buka Supabase Dashboard → SQL Editor
2. Click "New Query"
3. Copy-paste isi file ini
4. Click "Run"

---

### 2. **scripts/supabase-rls-policies.sql** ✅
Row Level Security policies untuk keamanan multi-user

**Isi:**
- RLS policies untuk setiap table
- Role-based access control (Admin, Guru, Siswa)
- Policies untuk membaca, membuat, mengubah, dan menghapus data

**Cara menggunakan:**
1. Buka Supabase Dashboard → SQL Editor
2. Click "New Query"
3. Copy-paste isi file ini
4. Click "Run"

**Note:** Policies ini menggunakan `auth.uid()` dari Supabase Auth. Setelah migration, perbarui AuthContext untuk link ke Supabase Auth.

---

### 3. **scripts/migrate-firebase-to-supabase.js** ✅
Script Node.js untuk migrasi data dari Firebase ke Supabase

**Fitur:**
- Migrasi semua collections dari Firestore
- Auto-lookup relationships (guru_id, siswa_id, dll)
- Konversi Firestore timestamps ke PostgreSQL timestamps
- Verify data setelah migrasi

**Cara menggunakan:**
```bash
# Install dependencies
npm install firebase-admin @supabase/supabase-js dotenv

# Setup .env file dengan credentials
FIREBASE_CREDENTIALS_PATH=./firebase-credentials.json
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_key

# Run script
node scripts/migrate-firebase-to-supabase.js
```

---

### 4. **src/lib/supabase.ts** ✅
Client library dengan helper functions untuk semua operasi database

**Isi:**
- Supabase client initialization
- Type definitions (User, Kelas, Modul, dll)
- Helper functions untuk:
  - User management
  - Kelas management
  - Modul creation & update
  - Student progress tracking
  - Module assignments
- Utility functions seperti quiz scoring

**Cara menggunakan:**
```typescript
import { supabase, modulFunctions, progressFunctions } from '@/lib/supabase'

// Get modules for guru
const { data, error } = await modulFunctions.getModulsByGuru(guruId)

// Update student progress
await progressFunctions.updateProgres(progresId, {
  status_selesai: true,
  nilai: 85
})
```

---

### 5. **src/contexts/AuthContext.supabase.tsx** ✅
Updated AuthContext untuk Supabase Auth

**Perubahan dari Firebase:**
- Ganti Firebase Auth dengan Supabase Auth
- Support untuk OAuth (Google sign-in)
- Integration dengan database user profiles
- Helper hooks: `useAuth()`, `useAuthRole()`

**Cara menggunakan:**
1. Backup original `src/contexts/AuthContext.tsx`
2. Copy isi `AuthContext.supabase.tsx` ke `AuthContext.tsx`
3. Update component imports jika diperlukan

---

### 6. **SUPABASE_MIGRATION_GUIDE.md** ✅
Dokumentasi lengkap dengan step-by-step instructions

**Isi:**
- Overview skema database
- Setup Supabase step-by-step
- Data migration options
- Code update examples
- Troubleshooting guide
- Perbandingan Firebase vs Supabase

---

### 7. **.env.example** ✅
Template environment variables

**Variabel yang diperlukan:**
- VITE_SUPABASE_URL
- VITE_SUPABASE_ANON_KEY
- FIREBASE_CREDENTIALS_PATH (untuk migration saja)

---

## 🚀 Langkah-Langkah Migrasi (Quick Start)

### Step 1: Setup Supabase Project
```
1. Buka supabase.com dan buat project baru
2. Tunggu project siap (±2-3 menit)
3. Copy Project URL dan API Key ke .env.local
```

### Step 2: Buat Database Schema
```
1. Buka Supabase Dashboard → SQL Editor
2. Jalankan supabase-migration.sql
3. Jalankan supabase-rls-policies.sql
```

### Step 3: Migrasi Data dari Firebase (Optional)
```
npm install
node scripts/migrate-firebase-to-supabase.js
```

### Step 4: Update Code
```
1. Install: npm install @supabase/supabase-js
2. Copy AuthContext.supabase.tsx ke AuthContext.tsx
3. Update queries menggunakan fungsi dari src/lib/supabase.ts
4. Test authentication dan operasi database
```

---

## 📊 Database Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    USERS (uid, email, nama_lengkap)     │
└──────────────────────┬──────────────────────────────────┘
                       │ kelas_id (for SISWA)
                       ▼
┌─────────────────────────────────────────────────────────┐
│                KELAS (id, nama_kelas, tingkat)          │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│              MODULS (id, guru_id, judul_modul)          │
└──────────────────┬──────────────────────────────────────┘
          ┌────────┴────────┬──────────────┐
          ▼                 ▼              ▼
    ┌──────────────┐ ┌────────────────┐ ┌──────────────────┐
    │ MODUL_ITEMS  │ │ MODUL_TARGET   │ │ MODUL_TARGET     │
    │ (tipe, item) │ │ _KELAS         │ │ _SISWA           │
    └──────┬───────┘ └────────────────┘ └──────────────────┘
           │
           ├─→ KUIS_SOAL (if tipe='KUIS')
           │
           └─→ PROGRES_SISWA (tracking per item)
```

---

## 🔐 Security Features

### Row Level Security (RLS)
- Users hanya bisa akses data mereka sendiri
- Gurus bisa lihat progress siswa di modul mereka
- Admins bisa akses semua data
- Siswa hanya bisa lihat modul yang assigned ke mereka

### Authentication
- Supabase Auth (berbasis Auth0)
- Support email/password & OAuth (Google)
- Secure session management
- HTTP-only cookies

### Data Integrity
- Foreign key constraints
- UNIQUE constraints untuk prevent duplicates
- Data validation di database level

---

## 📈 Performa Optimizations

### Indexes
- idx_users_uid, idx_users_email untuk fast lookups
- idx_moduls_guru_id, idx_moduls_is_published untuk filtering
- idx_progres_siswa_siswa, idx_progres_siswa_modul untuk queries
- Total 15+ indexes untuk optimal performance

### Views
- siswa_per_kelas (students in each class)
- modul_progres_summary (student progress summary)
- modul_per_kelas (modules for each class)
- modul_untuk_siswa (available modules for students)

### Triggers
- Auto-update timestamp pada setiap update
- Consistent `updated_at` field di semua tables

---

## 🐛 Troubleshooting

### Error: "Supabase credentials tidak ditemukan"
```
Solusi: Pastikan .env.local ada di root folder dengan format yang benar
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

### Error: "RLS policy violation"
```
Solusi: 
1. Pastikan user ter-authenticate
2. Cek user.role ada di database
3. Cek RLS policy untuk table yang diakses
```

### Error: "Foreign key constraint violation"
```
Solusi:
1. Insert data induk terlebih dahulu (users, kelas, moduls)
2. Kemudian baru insert data anak (modul_items, progres_siswa)
3. Pastikan ID yang direferensikan valid
```

### Query terlalu lambat
```
Solusi:
1. Gunakan SELECT dengan specific columns, bukan SELECT *
2. Pastikan indexes sudah dibuat (lihat migration.sql)
3. Gunakan LIMIT untuk pagination
4. Check query plan dengan EXPLAIN ANALYZE di Supabase SQL Editor
```

---

## 📚 Resources

- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Docs](https://www.postgresql.org/docs)
- [Supabase Auth Docs](https://supabase.com/docs/guides/auth)
- [Supabase RLS Guide](https://supabase.com/docs/guides/database/postgres/row-level-security)

---

## ✅ Checklist

- [ ] Buat Supabase project
- [ ] Copy credentials ke .env.local
- [ ] Run supabase-migration.sql
- [ ] Run supabase-rls-policies.sql
- [ ] Migrasi data dari Firebase (optional)
- [ ] Install @supabase/supabase-js
- [ ] Update AuthContext.tsx
- [ ] Update page components dengan Supabase queries
- [ ] Test login/register
- [ ] Test CRUD operations
- [ ] Test role-based access
- [ ] Deploy ke production

---

## 📝 Notes

- File `AuthContext.supabase.tsx` adalah contoh implementation
- Perlu disesuaikan dengan login page dan register page yang ada
- Firestore rules sudah dikonversi ke RLS policies
- Data structure dijaga sedekat mungkin dengan original Firebase
- Siap untuk production dengan proper security measures

---

**Dibuat untuk:** LMS Bootcamp  
**Database:** Supabase (PostgreSQL)  
**Auth:** Supabase Auth  
**Date:** 2024
