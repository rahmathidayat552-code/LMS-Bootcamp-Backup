# Panduan Migrasi Firebase ke Supabase

Dokumen ini menjelaskan cara migrasi project LMS Bootcamp dari Firebase ke Supabase sambil mempertahankan semua logic dan alur yang ada.

## Daftar Isi
1. [Overview Skema](#overview-skema)
2. [Setup Supabase](#setup-supabase)
3. [Migrasi Data](#migrasi-data)
4. [Update Code](#update-code)
5. [Perbandingan Firebase vs Supabase](#perbandingan-firebase-vs-supabase)

---

## Overview Skema

Project ini adalah **Learning Management System (LMS)** dengan struktur data berikut:

### Entitas Utama

#### 1. **USERS** (User Profiles)
- Menyimpan data user (Admin, Guru, Siswa)
- Fields: `id`, `email`, `username` (NISN/NIP), `nama_lengkap`, `role`, `kelas_id`, `created_at`, `updated_at`
- **Hubungan**: Siswa memiliki `kelas_id` yang menunjuk ke tabel `kelas`

#### 2. **KELAS** (Classes)
- Menyimpan data kelas
- Fields: `id`, `nama_kelas`, `tingkat`, `created_at`, `updated_at`
- Contoh: Kelas X-A (tingkat 10), Kelas XI-B (tingkat 11)

#### 3. **MODULS** (Learning Modules)
- Menyimpan modul pembelajaran yang dibuat guru
- Fields: `id`, `guru_id`, `mata_pelajaran`, `judul_modul`, `deskripsi`, `tipe_target`, `is_published`
- **Tipe Target**: 
  - `KELAS`: Modul ditargetkan ke seluruh kelas (menggunakan `modul_target_kelas`)
  - `SISWA`: Modul ditargetkan ke siswa spesifik (menggunakan `modul_target_siswa`)

#### 4. **MODUL_ITEMS** (Module Content)
- Item/konten dalam modul
- Fields: `id`, `modul_id`, `tipe_item`, `judul_item`, `konten`, `urutan`
- **Tipe Item**: `MATERI`, `PDF`, `YOUTUBE`, `KUIS`, `TUGAS`

#### 5. **KUIS_SOAL** (Quiz Questions)
- Pertanyaan dalam sebuah kuis
- Fields: `pertanyaan`, `opsi_a-d`, `kunci_jawaban`, `bobot_nilai`

#### 6. **PROGRES_SISWA** (Student Progress)
- Track progress siswa pada setiap modul item
- Fields: `siswa_id`, `modul_item_id`, `status_selesai`, `nilai`, `jawaban` (JSONB)

#### 7. **MODUL_TARGET_KELAS & MODUL_TARGET_SISWA**
- Menghubungkan modul ke kelas atau siswa (junction tables)

### Diagram Relasi

```
USERS (Admin, Guru, Siswa)
├── Siswa → KELAS (one-to-many)
├── Guru → MODULS (one-to-many)
│   ├── MODULS → MODUL_ITEMS (one-to-many)
│   │   ├── MODUL_ITEMS → KUIS_SOAL (one-to-many)
│   │   └── MODUL_ITEMS → PROGRES_SISWA (one-to-many)
│   ├── MODULS → MODUL_TARGET_KELAS (junction)
│   └── MODULS → MODUL_TARGET_SISWA (junction)
└── PROGRES_SISWA → Siswa (many-to-one)
```

---

## Setup Supabase

### Step 1: Buat Project Supabase

1. Buka [supabase.com](https://supabase.com) dan login/signup
2. Click "New Project"
3. Isi nama project, database password, region
4. Tunggu project terbentuk (±2-3 menit)

### Step 2: Jalankan Migration Script

1. Buka Supabase Dashboard → SQL Editor
2. Click "New Query"
3. Copy-paste isi file `scripts/supabase-migration.sql`
4. Click "Run" untuk membuat semua tables

### Step 3: Jalankan RLS Policies

1. Click "New Query" lagi
2. Copy-paste isi file `scripts/supabase-rls-policies.sql`
3. Click "Run" untuk mengaktifkan Row Level Security

### Step 4: Dapatkan Credentials

1. Buka Settings → API → Copy `Project URL` dan `anon public` key
2. Simpan di file `.env.local`:
   ```
   VITE_SUPABASE_URL=your_project_url
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```

---

## Migrasi Data

### Opsi 1: Migrasi Manual via Script

Siapkan data yang akan dimigrasikan dari Firebase:

```bash
# Export dari Firebase Firestore
# Dokumentasi: https://firebase.google.com/docs/firestore/export-import

firebase firestore:export ./firebase-export
```

Kemudian import ke Supabase menggunakan script node:

```bash
npm install
node scripts/migrate-firebase-to-supabase.js
```

### Opsi 2: Migrasi Manual via UI

1. Buka Supabase Dashboard → Data (Editor)
2. Di tabel `users`, click "Insert" → "Insert from CSV"
3. Upload CSV dari Firebase export
4. Lakukan untuk semua tables

### Data Seeding (Optional)

Jika ingin setup data dummy untuk testing:

```sql
-- Insert default admin user
INSERT INTO public.kelas (nama_kelas, tingkat) VALUES
    ('X-A', 10),
    ('X-B', 10),
    ('XI-A', 11),
    ('XII-A', 12);

-- Migrate users, moduls, modul_items, dll dengan data Firebase Anda
```

---

## Update Code

### Step 1: Install Supabase Package

```bash
npm install @supabase/supabase-js
```

### Step 2: Create Supabase Client

Buat file `src/lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Supabase credentials tidak ditemukan di .env.local')
}

export const supabase = createClient(supabaseUrl, supabaseKey)

// Type definitions untuk database
export type User = {
  id: string
  uid: string
  email: string
  nama_lengkap: string
  role: 'ADMIN' | 'GURU' | 'SISWA'
  kelas_id?: string
  username?: string
}

export type Kelas = {
  id: string
  nama_kelas: string
  tingkat: number
}

export type Modul = {
  id: string
  guru_id: string
  mata_pelajaran: string
  judul_modul: string
  deskripsi?: string
  tipe_target: 'KELAS' | 'SISWA'
  is_published: boolean
}

// ... type definitions lainnya
```

### Step 3: Update AuthContext

Update `src/contexts/AuthContext.tsx` untuk menggunakan Supabase Auth:

```typescript
import { supabase } from '../lib/supabase'
import { 
  User as SupabaseUser,
  Session
} from '@supabase/supabase-js'

// Ganti Firebase auth dengan Supabase Auth
// onAuthStateChanged → supabase.auth.onAuthStateChange()
// signInWithEmail → supabase.auth.signInWithPassword()
// signOut → supabase.auth.signOut()
```

**Note**: Dokumentasi lengkap ada di file `src/contexts/AuthContext.tsx.supabase` (akan dibuat di step berikutnya)

### Step 4: Update Database Queries

Ganti Firestore queries dengan Supabase queries:

#### Contoh: Fetch User Profile

**Firebase:**
```typescript
const userDocRef = doc(db, 'users', userId)
const userDoc = await getDoc(userDocRef)
```

**Supabase:**
```typescript
const { data, error } = await supabase
  .from('users')
  .select('*')
  .eq('uid', userId)
  .single()
```

#### Contoh: Create Module

**Firebase:**
```typescript
await setDoc(doc(db, 'moduls', modulId), modulData)
```

**Supabase:**
```typescript
const { data, error } = await supabase
  .from('moduls')
  .insert([modulData])
  .select()
```

#### Contoh: Update Progress

**Firebase:**
```typescript
await updateDoc(doc(db, 'progres_siswa', progresId), {
  status_selesai: true,
  nilai: 85.5
})
```

**Supabase:**
```typescript
const { data, error } = await supabase
  .from('progres_siswa')
  .update({
    status_selesai: true,
    nilai: 85.5
  })
  .eq('id', progresId)
```

---

## Perbandingan Firebase vs Supabase

| Aspek | Firebase | Supabase |
|-------|----------|----------|
| **Database** | Firestore (NoSQL) | PostgreSQL (SQL) |
| **Auth** | Firebase Auth | Supabase Auth (berbasis Auth0) |
| **Storage** | Cloud Storage | S3-compatible Storage |
| **Realtime** | Firestore Listeners | PostgreSQL Subscriptions |
| **Security** | Firestore Rules | Row Level Security (RLS) |
| **Cost** | Pay-per-use | Generous free tier |
| **Schema** | Document-based | Table-based |

### Keuntungan Supabase

✅ **PostgreSQL** - Lebih powerful untuk relational data  
✅ **SQL** - Queries yang lebih kompleks dan efficient  
✅ **RLS** - Fine-grained security policies  
✅ **Views & Triggers** - Automasi logic di database  
✅ **Free Tier** - Lebih generous daripada Firebase  
✅ **Open Source** - Self-hosted option tersedia  

### Hal yang Perlu Diperhatikan

⚠️ **Learning Curve** - SQL queries lebih kompleks daripada Firestore  
⚠️ **Migrasi** - Perlu konversi data dari NoSQL ke SQL  
⚠️ **Real-time** - Setup berbeda dari Firebase Listeners  

---

## Checklist Migrasi

- [ ] Buat project Supabase
- [ ] Jalankan migration SQL script
- [ ] Jalankan RLS policies script
- [ ] Dapatkan project URL dan API key
- [ ] Setup environment variables di `.env.local`
- [ ] Install `@supabase/supabase-js`
- [ ] Create Supabase client (`src/lib/supabase.ts`)
- [ ] Update AuthContext untuk Supabase Auth
- [ ] Update semua Firestore queries ke Supabase queries
- [ ] Test authentication (login, register, logout)
- [ ] Test CRUD operations (create, read, update, delete)
- [ ] Test role-based access control
- [ ] Test student progress tracking
- [ ] Deploy ke production

---

## Troubleshooting

### Error: "Supabase credentials tidak ditemukan"
- Pastikan `.env.local` ada di root folder
- Periksa format: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`

### Error: "RLS policy violation"
- User belum ter-authenticate dengan benar
- Pastikan user role ada di database
- Cek RLS policy untuk tabel yang diakses

### Error: "Foreign key constraint violation"
- Data yang direferensikan belum ada
- Insert data induk sebelum data anak
- Pastikan ID yang digunakan valid

### Query terlalu lambat
- Pastikan indexes sudah dibuat (lihat migration script)
- Gunakan `select()` dengan specific columns, bukan `*`
- Optimize dengan EXPLAIN ANALYZE di Supabase SQL Editor

---

## Resources

- [Supabase Documentation](https://supabase.com/docs)
- [PostgeSQL Tutorial](https://www.postgresql.org/docs/current/tutorial.html)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Realtime](https://supabase.com/docs/guides/realtime)

---

## Bantuan

Jika ada pertanyaan atau issue, silakan:
1. Cek dokumentasi Supabase
2. Buka issue di GitHub repository
3. Tanyakan di forum Supabase Community
