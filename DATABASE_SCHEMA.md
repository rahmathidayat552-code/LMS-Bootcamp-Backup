# 📊 Database Schema Documentation

## Skema SQL Lengkap untuk Supabase

Dokumentasi ini menjelaskan struktur lengkap dari semua tables, relationships, dan queries yang optimized untuk project LMS.

---

## 1. USERS Table

**Tujuan:** Menyimpan profil pengguna (Admin, Guru, Siswa)

```sql
CREATE TABLE public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    uid TEXT UNIQUE NOT NULL,                  -- Firebase UID untuk initial migration
    email TEXT UNIQUE NOT NULL,                -- Email unik
    username TEXT,                             -- NISN (untuk Siswa) atau NIP (untuk Guru)
    nama_lengkap TEXT NOT NULL,                -- Nama lengkap
    role TEXT NOT NULL CHECK (role IN ('ADMIN', 'GURU', 'SISWA')),
    kelas_id UUID,                             -- Foreign key ke kelas (hanya untuk SISWA)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

**Relationships:**
- `kelas_id` → KELAS table (one-to-many untuk Siswa)
- User dengan role='GURU' → MODULS (one-to-many)

**Indexes:**
```sql
CREATE INDEX idx_users_uid ON public.users(uid);
CREATE INDEX idx_users_email ON public.users(email);
CREATE INDEX idx_users_role ON public.users(role);
```

**Sample Data:**
```sql
INSERT INTO public.users (uid, email, username, nama_lengkap, role) VALUES
  ('uid-admin-1', 'admin@school.id', '000001', 'Ahmad Wijaya', 'ADMIN'),
  ('uid-guru-1', 'guru1@school.id', 'NIP001', 'Ibu Sri Wijaya', 'GURU'),
  ('uid-siswa-1', 'siswa1@school.id', '2024001', 'Budi Santoso', 'SISWA');
```

---

## 2. KELAS Table

**Tujuan:** Menyimpan data kelas/tingkat

```sql
CREATE TABLE public.kelas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nama_kelas TEXT NOT NULL,                  -- Contoh: "X-A", "XI-B", "XII-IPA"
    tingkat INTEGER NOT NULL,                  -- 10, 11, 12 (untuk SMA)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

**Relationships:**
- Siswa dalam USERS table mereferensi `id` ini melalui `kelas_id`
- Modul dapat di-assign ke kelas melalui MODUL_TARGET_KELAS

**Indexes:**
```sql
CREATE INDEX idx_kelas_tingkat ON public.kelas(tingkat);
```

**Sample Data:**
```sql
INSERT INTO public.kelas (nama_kelas, tingkat) VALUES
  ('X-A', 10),
  ('X-B', 10),
  ('XI-IPA', 11),
  ('XI-IPS', 11),
  ('XII-A', 12);
```

---

## 3. MODULS Table

**Tujuan:** Menyimpan modul pembelajaran yang dibuat guru

```sql
CREATE TABLE public.moduls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    guru_id UUID NOT NULL,                     -- Foreign key ke users (GURU)
    mata_pelajaran TEXT NOT NULL,              -- Contoh: "Matematika", "Bahasa Indonesia"
    judul_modul TEXT NOT NULL,                 -- Judul spesifik modul
    deskripsi TEXT,                            -- Deskripsi lengkap
    tipe_target TEXT NOT NULL CHECK (tipe_target IN ('KELAS', 'SISWA')),
                                               -- 'KELAS': untuk seluruh kelas
                                               -- 'SISWA': untuk siswa tertentu
    ikon TEXT,                                 -- URL atau base64 icon
    is_published BOOLEAN DEFAULT FALSE,        -- Status publikasi
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_moduls_guru FOREIGN KEY (guru_id) REFERENCES public.users(id) ON DELETE CASCADE
);
```

**Relationships:**
- `guru_id` → USERS (Guru)
- Memiliki banyak MODUL_ITEMS
- Memiliki banyak MODUL_TARGET_KELAS atau MODUL_TARGET_SISWA tergantung `tipe_target`
- Terkait dengan PROGRES_SISWA melalui MODUL_ITEMS

**Indexes:**
```sql
CREATE INDEX idx_moduls_guru_id ON public.moduls(guru_id);
CREATE INDEX idx_moduls_is_published ON public.moduls(is_published);
CREATE INDEX idx_moduls_mata_pelajaran ON public.moduls(mata_pelajaran);
```

**Sample Data:**
```sql
INSERT INTO public.moduls (guru_id, mata_pelajaran, judul_modul, tipe_target, is_published) VALUES
  ('uuid-guru-1', 'Matematika', 'Aljabar Linear', 'KELAS', true),
  ('uuid-guru-1', 'Matematika', 'Trigonometri Lanjut', 'SISWA', false);
```

---

## 4. MODUL_TARGET_KELAS Table

**Tujuan:** Junction table menghubungkan modul ke kelas-kelas target

```sql
CREATE TABLE public.modul_target_kelas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    modul_id UUID NOT NULL,
    kelas_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_modul_target_kelas_modul FOREIGN KEY (modul_id) REFERENCES public.moduls(id) ON DELETE CASCADE,
    CONSTRAINT fk_modul_target_kelas_kelas FOREIGN KEY (kelas_id) REFERENCES public.kelas(id) ON DELETE CASCADE,
    UNIQUE(modul_id, kelas_id)                 -- Prevent duplicate assignments
);
```

**Relationships:**
- `modul_id` → MODULS (many-to-one)
- `kelas_id` → KELAS (many-to-one)

**Usage:**
```sql
-- Assign modul to class
INSERT INTO modul_target_kelas (modul_id, kelas_id) VALUES
  ('uuid-modul-1', 'uuid-kelas-xa');

-- Get all classes for a module
SELECT k.* FROM kelas k
JOIN modul_target_kelas mtk ON k.id = mtk.kelas_id
WHERE mtk.modul_id = 'uuid-modul-1';
```

---

## 5. MODUL_TARGET_SISWA Table

**Tujuan:** Junction table menghubungkan modul ke siswa-siswa tertentu

```sql
CREATE TABLE public.modul_target_siswa (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    modul_id UUID NOT NULL,
    siswa_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_modul_target_siswa_modul FOREIGN KEY (modul_id) REFERENCES public.moduls(id) ON DELETE CASCADE,
    CONSTRAINT fk_modul_target_siswa_siswa FOREIGN KEY (siswa_id) REFERENCES public.users(id) ON DELETE CASCADE,
    UNIQUE(modul_id, siswa_id)
);
```

**Relationships:**
- `modul_id` → MODULS (many-to-one)
- `siswa_id` → USERS (many-to-one, only SISWA role)

**Usage:**
```sql
-- Assign modul to specific students
INSERT INTO modul_target_siswa (modul_id, siswa_id) VALUES
  ('uuid-modul-1', 'uuid-siswa-1'),
  ('uuid-modul-1', 'uuid-siswa-2');
```

---

## 6. MODUL_ITEMS Table

**Tujuan:** Menyimpan item/konten dalam setiap modul

```sql
CREATE TABLE public.modul_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    modul_id UUID NOT NULL,
    tipe_item TEXT NOT NULL CHECK (tipe_item IN ('MATERI', 'PDF', 'YOUTUBE', 'KUIS', 'TUGAS')),
    judul_item TEXT NOT NULL,                  -- Judul item
    deskripsi TEXT,                            -- Deskripsi
    konten TEXT,                               -- HTML content atau URL
    urutan INTEGER NOT NULL,                   -- Urutan dalam modul
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_modul_items_modul FOREIGN KEY (modul_id) REFERENCES public.moduls(id) ON DELETE CASCADE
);
```

**Tipe Item:**
- `MATERI`: Konten pembelajaran (HTML)
- `PDF`: File PDF
- `YOUTUBE`: Video dari YouTube
- `KUIS`: Quiz/test (linked to KUIS_SOAL)
- `TUGAS`: Assignment/task

**Relationships:**
- `modul_id` → MODULS (many-to-one)
- Jika `tipe_item='KUIS'` → KUIS_SOAL (one-to-many)
- → PROGRES_SISWA (one-to-many, untuk tracking progress)

**Indexes:**
```sql
CREATE INDEX idx_modul_items_modul_id ON public.modul_items(modul_id);
CREATE INDEX idx_modul_items_tipe ON public.modul_items(tipe_item);
```

**Sample Data:**
```sql
INSERT INTO public.modul_items (modul_id, tipe_item, judul_item, urutan, konten) VALUES
  ('uuid-modul-1', 'MATERI', 'Pengenalan Aljabar', 1, '<h2>Aljabar Linear...</h2>'),
  ('uuid-modul-1', 'YOUTUBE', 'Video Penjelasan', 2, 'https://youtube.com/watch?v=xyz'),
  ('uuid-modul-1', 'KUIS', 'Quiz 1', 3, NULL),
  ('uuid-modul-1', 'TUGAS', 'Tugas 1', 4, 'Selesaikan soal berikut...');
```

---

## 7. KUIS_SOAL Table

**Tujuan:** Menyimpan soal-soal dalam setiap kuis

```sql
CREATE TABLE public.kuis_soal (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    modul_item_id UUID NOT NULL,               -- Foreign key ke MODUL_ITEMS dengan tipe='KUIS'
    pertanyaan TEXT NOT NULL,                  -- Pertanyaan
    opsi_a TEXT NOT NULL,                      -- Opsi A
    opsi_b TEXT NOT NULL,                      -- Opsi B
    opsi_c TEXT NOT NULL,                      -- Opsi C
    opsi_d TEXT NOT NULL,                      -- Opsi D
    kunci_jawaban TEXT NOT NULL CHECK (kunci_jawaban IN ('A', 'B', 'C', 'D')),
    bobot_nilai NUMERIC(5, 2) NOT NULL,        -- Nilai/bobot soal (25 = 25%)
    urutan INTEGER NOT NULL,                   -- Urutan soal
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_kuis_soal_modul_item FOREIGN KEY (modul_item_id) REFERENCES public.modul_items(id) ON DELETE CASCADE
);
```

**Relationships:**
- `modul_item_id` → MODUL_ITEMS (many-to-one, hanya untuk tipe='KUIS')
- Terkait dengan PROGRES_SISWA (jawaban disimpan di field `jawaban` JSONB)

**Indexes:**
```sql
CREATE INDEX idx_kuis_soal_modul_item ON public.kuis_soal(modul_item_id);
```

**Sample Data:**
```sql
INSERT INTO public.kuis_soal (modul_item_id, pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, kunci_jawaban, bobot_nilai, urutan) VALUES
  ('uuid-item-kuis-1', 'Berapa hasil 2 + 2?', '3', '4', '5', '6', 'B', 25, 1),
  ('uuid-item-kuis-1', 'Berapa hasil 5 × 3?', '15', '20', '25', '10', 'A', 25, 2);
```

---

## 8. PROGRES_SISWA Table

**Tujuan:** Tracking progress siswa untuk setiap modul item

```sql
CREATE TABLE public.progres_siswa (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    siswa_id UUID NOT NULL,                    -- Foreign key ke USERS (SISWA)
    modul_id UUID NOT NULL,                    -- Foreign key ke MODULS
    modul_item_id UUID NOT NULL,               -- Foreign key ke MODUL_ITEMS
    status_selesai BOOLEAN DEFAULT FALSE,      -- Sudah selesai atau belum
    nilai NUMERIC(5, 2),                       -- Nilai (untuk KUIS atau TUGAS)
    file_submission TEXT,                      -- URL file yang di-submit
    link_tugas TEXT,                           -- Link untuk submit tugas
    jawaban JSONB,                             -- Jawaban (format: {"question_id": "answer", ...})
    selesai_pada TIMESTAMP WITH TIME ZONE,     -- Waktu selesai
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_progres_siswa_siswa FOREIGN KEY (siswa_id) REFERENCES public.users(id) ON DELETE CASCADE,
    CONSTRAINT fk_progres_siswa_modul FOREIGN KEY (modul_id) REFERENCES public.moduls(id) ON DELETE CASCADE,
    CONSTRAINT fk_progres_siswa_modul_item FOREIGN KEY (modul_item_id) REFERENCES public.modul_items(id) ON DELETE CASCADE,
    UNIQUE(siswa_id, modul_item_id)            -- Satu record per siswa per item
);
```

**Relationships:**
- `siswa_id` → USERS (many-to-one, only SISWA)
- `modul_id` → MODULS (many-to-one)
- `modul_item_id` → MODUL_ITEMS (many-to-one)

**Field `jawaban` (JSONB):**
```json
{
  "uuid-soal-1": "A",
  "uuid-soal-2": "B",
  "uuid-soal-3": "C"
}
```

**Indexes:**
```sql
CREATE INDEX idx_progres_siswa_siswa ON public.progres_siswa(siswa_id);
CREATE INDEX idx_progres_siswa_modul ON public.progres_siswa(modul_id);
CREATE INDEX idx_progres_siswa_status ON public.progres_siswa(status_selesai);
CREATE INDEX idx_progres_siswa_created ON public.progres_siswa(created_at);
```

**Sample Data:**
```sql
INSERT INTO public.progres_siswa (siswa_id, modul_id, modul_item_id, status_selesai, nilai, jawaban) VALUES
  ('uuid-siswa-1', 'uuid-modul-1', 'uuid-item-1', true, NULL, NULL),
  ('uuid-siswa-1', 'uuid-modul-1', 'uuid-item-kuis', true, 80, '{"uuid-soal-1": "B", "uuid-soal-2": "A"}');
```

---

## Views (untuk queries yang sering digunakan)

### View 1: siswa_per_kelas
```sql
CREATE VIEW siswa_per_kelas AS
SELECT u.id, u.email, u.nama_lengkap, u.username, k.id as kelas_id, k.nama_kelas
FROM public.users u
JOIN public.kelas k ON u.kelas_id = k.id
WHERE u.role = 'SISWA';
```

**Usage:**
```sql
SELECT * FROM siswa_per_kelas WHERE kelas_id = 'uuid-kelas-xa';
```

### View 2: modul_progres_summary
```sql
CREATE VIEW modul_progres_summary AS
SELECT 
    ps.siswa_id,
    ps.modul_id,
    COUNT(*) as total_items,
    COUNT(CASE WHEN ps.status_selesai = TRUE THEN 1 END) as completed_items,
    ROUND(COUNT(CASE WHEN ps.status_selesai = TRUE THEN 1 END)::numeric / COUNT(*) * 100, 2) as percentage_complete,
    AVG(ps.nilai) as rata_rata_nilai
FROM public.progres_siswa ps
GROUP BY ps.siswa_id, ps.modul_id;
```

**Usage:**
```sql
-- Get progress summary for a student
SELECT * FROM modul_progres_summary WHERE siswa_id = 'uuid-siswa-1';
```

### View 3: modul_per_kelas
```sql
CREATE VIEW modul_per_kelas AS
SELECT DISTINCT m.id, m.guru_id, m.judul_modul, m.mata_pelajaran, m.is_published, k.id as kelas_id
FROM public.moduls m
JOIN public.modul_target_kelas mtk ON m.id = mtk.modul_id
JOIN public.kelas k ON mtk.kelas_id = k.id;
```

### View 4: modul_untuk_siswa
```sql
CREATE VIEW modul_untuk_siswa AS
SELECT DISTINCT m.id, m.guru_id, m.judul_modul, m.mata_pelajaran, m.deskripsi, m.ikon, m.is_published, u.id as siswa_id
FROM public.moduls m
LEFT JOIN public.modul_target_kelas mtk ON m.id = mtk.modul_id
LEFT JOIN public.modul_target_siswa mts ON m.id = mts.modul_id
JOIN public.users u ON (
    (m.tipe_target = 'KELAS' AND u.kelas_id = mtk.kelas_id) OR
    (m.tipe_target = 'SISWA' AND u.id = mts.siswa_id)
)
WHERE u.role = 'SISWA' AND m.is_published = TRUE;
```

---

## Common Queries

### 1. Get modules for a student
```sql
SELECT * FROM modul_untuk_siswa WHERE siswa_id = 'uuid-siswa-1';
```

### 2. Get all students in a class
```sql
SELECT * FROM siswa_per_kelas WHERE kelas_id = 'uuid-kelas-xa';
```

### 3. Get progress for a student on a module
```sql
SELECT * FROM progres_siswa
WHERE siswa_id = 'uuid-siswa-1' AND modul_id = 'uuid-modul-1'
ORDER BY created_at;
```

### 4. Get quiz score for a student
```sql
SELECT AVG(nilai) as average_score, COUNT(*) as total_quizzes
FROM progres_siswa
WHERE siswa_id = 'uuid-siswa-1' AND nilai IS NOT NULL;
```

### 5. Get modules created by a guru
```sql
SELECT * FROM moduls
WHERE guru_id = 'uuid-guru-1' AND is_published = true
ORDER BY created_at DESC;
```

### 6. Get completion rate for a module
```sql
SELECT 
    modul_id,
    COUNT(DISTINCT siswa_id) as total_students,
    COUNT(DISTINCT CASE WHEN status_selesai = true THEN siswa_id END) as completed_students,
    ROUND(COUNT(DISTINCT CASE WHEN status_selesai = true THEN siswa_id END)::numeric 
          / COUNT(DISTINCT siswa_id) * 100, 2) as completion_percentage
FROM progres_siswa
GROUP BY modul_id;
```

---

## Performance Tips

1. **Use indexes wisely:**
   - Always query dengan filter di indexed columns
   - Hindari SELECT * pada tables besar

2. **JSONB queries:**
   - `jawaban->>'uuid-soal-1'` untuk akses key tertentu
   - `jawaban ? 'uuid-soal-1'` untuk check key exists

3. **Aggregation:**
   - Gunakan views untuk queries yang kompleks
   - Consider caching untuk frequently accessed aggregates

4. **Pagination:**
   - Selalu gunakan LIMIT dan OFFSET untuk large datasets
   - Order by consistent column (id atau created_at)

---

## Data Types Reference

| Type | Usage | Example |
|------|-------|---------|
| UUID | Primary keys, foreign keys | `id UUID DEFAULT uuid_generate_v4()` |
| TEXT | Text fields | `email TEXT`, `nama_lengkap TEXT` |
| BOOLEAN | Yes/No fields | `status_selesai BOOLEAN DEFAULT FALSE` |
| INTEGER | Whole numbers | `tingkat INTEGER` |
| NUMERIC(5,2) | Decimal numbers | `nilai NUMERIC(5,2)` (untuk nilai 0-100.00) |
| JSONB | Complex data | `jawaban JSONB` |
| TIMESTAMP WITH TIME ZONE | Dates & times | `created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP` |

---

**Version:** 1.0  
**Last Updated:** 2024  
**Database:** PostgreSQL (Supabase)
