-- LMS Bootcamp Migration from Firebase to Supabase
-- This script creates all necessary tables with proper relationships and constraints

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS Table (replaces Firebase auth + users collection)
CREATE TABLE public.users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    uid TEXT UNIQUE NOT NULL, -- Firebase UID for initial migration
    email TEXT UNIQUE NOT NULL,
    username TEXT, -- NISN for Siswa, NIP for Guru
    nama_lengkap TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('ADMIN', 'GURU', 'SISWA')),
    kelas_id UUID, -- Foreign key to kelas table (only for SISWA)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index on uid and email for faster lookups
CREATE INDEX idx_users_uid ON public.users(uid);
CREATE INDEX idx_users_email ON public.users(email);
CREATE INDEX idx_users_role ON public.users(role);

-- 2. KELAS Table (classes)
CREATE TABLE public.kelas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    nama_kelas TEXT NOT NULL,
    tingkat INTEGER NOT NULL, -- e.g., 10, 11, 12
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index on tingkat for filtering
CREATE INDEX idx_kelas_tingkat ON public.kelas(tingkat);

-- 3. Add foreign key constraint from users to kelas
ALTER TABLE public.users 
ADD CONSTRAINT fk_users_kelas 
FOREIGN KEY (kelas_id) REFERENCES public.kelas(id) ON DELETE SET NULL;

-- 4. MODULS Table (learning modules)
CREATE TABLE public.moduls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    guru_id UUID NOT NULL,
    mata_pelajaran TEXT NOT NULL,
    judul_modul TEXT NOT NULL,
    deskripsi TEXT,
    tipe_target TEXT NOT NULL CHECK (tipe_target IN ('KELAS', 'SISWA')),
    ikon TEXT, -- URL or base64 of the module icon
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_moduls_guru FOREIGN KEY (guru_id) REFERENCES public.users(id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX idx_moduls_guru_id ON public.moduls(guru_id);
CREATE INDEX idx_moduls_is_published ON public.moduls(is_published);
CREATE INDEX idx_moduls_mata_pelajaran ON public.moduls(mata_pelajaran);

-- 5. MODUL_TARGET_KELAS (Target classes for modules)
CREATE TABLE public.modul_target_kelas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    modul_id UUID NOT NULL,
    kelas_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_modul_target_kelas_modul FOREIGN KEY (modul_id) REFERENCES public.moduls(id) ON DELETE CASCADE,
    CONSTRAINT fk_modul_target_kelas_kelas FOREIGN KEY (kelas_id) REFERENCES public.kelas(id) ON DELETE CASCADE,
    UNIQUE(modul_id, kelas_id)
);

CREATE INDEX idx_modul_target_kelas_modul ON public.modul_target_kelas(modul_id);
CREATE INDEX idx_modul_target_kelas_kelas ON public.modul_target_kelas(kelas_id);

-- 6. MODUL_TARGET_SISWA (Target students for modules)
CREATE TABLE public.modul_target_siswa (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    modul_id UUID NOT NULL,
    siswa_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_modul_target_siswa_modul FOREIGN KEY (modul_id) REFERENCES public.moduls(id) ON DELETE CASCADE,
    CONSTRAINT fk_modul_target_siswa_siswa FOREIGN KEY (siswa_id) REFERENCES public.users(id) ON DELETE CASCADE,
    UNIQUE(modul_id, siswa_id)
);

CREATE INDEX idx_modul_target_siswa_modul ON public.modul_target_siswa(modul_id);
CREATE INDEX idx_modul_target_siswa_siswa ON public.modul_target_siswa(siswa_id);

-- 7. MODUL_ITEMS Table (Items within modules: Materi, PDF, Youtube, Kuis, Tugas)
CREATE TABLE public.modul_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    modul_id UUID NOT NULL,
    tipe_item TEXT NOT NULL CHECK (tipe_item IN ('MATERI', 'PDF', 'YOUTUBE', 'KUIS', 'TUGAS')),
    judul_item TEXT NOT NULL,
    deskripsi TEXT,
    konten TEXT, -- HTML content or URL
    urutan INTEGER NOT NULL, -- Order within the module
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_modul_items_modul FOREIGN KEY (modul_id) REFERENCES public.moduls(id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX idx_modul_items_modul_id ON public.modul_items(modul_id);
CREATE INDEX idx_modul_items_tipe ON public.modul_items(tipe_item);

-- 8. KUIS_SOAL Table (Questions within a Kuis item)
CREATE TABLE public.kuis_soal (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    modul_item_id UUID NOT NULL,
    pertanyaan TEXT NOT NULL,
    opsi_a TEXT NOT NULL,
    opsi_b TEXT NOT NULL,
    opsi_c TEXT NOT NULL,
    opsi_d TEXT NOT NULL,
    kunci_jawaban TEXT NOT NULL CHECK (kunci_jawaban IN ('A', 'B', 'C', 'D')),
    bobot_nilai NUMERIC(5, 2) NOT NULL, -- Weight for scoring
    urutan INTEGER NOT NULL, -- Order of questions
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_kuis_soal_modul_item FOREIGN KEY (modul_item_id) REFERENCES public.modul_items(id) ON DELETE CASCADE
);

-- Create indexes
CREATE INDEX idx_kuis_soal_modul_item ON public.kuis_soal(modul_item_id);

-- 9. PROGRES_SISWA Table (Student progress tracking)
CREATE TABLE public.progres_siswa (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    siswa_id UUID NOT NULL,
    modul_id UUID NOT NULL,
    modul_item_id UUID NOT NULL,
    status_selesai BOOLEAN DEFAULT FALSE,
    nilai NUMERIC(5, 2), -- Score for quizzes or assignments
    file_submission TEXT, -- URL to submitted file
    link_tugas TEXT, -- URL for assignment submission
    jawaban JSONB, -- JSON object storing answers {question_id: answer, ...}
    selesai_pada TIMESTAMP WITH TIME ZONE, -- When the item was completed
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_progres_siswa_siswa FOREIGN KEY (siswa_id) REFERENCES public.users(id) ON DELETE CASCADE,
    CONSTRAINT fk_progres_siswa_modul FOREIGN KEY (modul_id) REFERENCES public.moduls(id) ON DELETE CASCADE,
    CONSTRAINT fk_progres_siswa_modul_item FOREIGN KEY (modul_item_id) REFERENCES public.modul_items(id) ON DELETE CASCADE,
    UNIQUE(siswa_id, modul_item_id)
);

-- Create indexes for efficient queries
CREATE INDEX idx_progres_siswa_siswa ON public.progres_siswa(siswa_id);
CREATE INDEX idx_progres_siswa_modul ON public.progres_siswa(modul_id);
CREATE INDEX idx_progres_siswa_status ON public.progres_siswa(status_selesai);
CREATE INDEX idx_progres_siswa_created ON public.progres_siswa(created_at);

-- 10. Enable Row Level Security (RLS) for multi-user safety
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kelas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moduls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modul_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kuis_soal ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progres_siswa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modul_target_kelas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modul_target_siswa ENABLE ROW LEVEL SECURITY;

-- RLS Policies will be added in the next migration step
-- These ensure users can only access their own data and content assigned to them

-- 11. Create useful views for common queries

-- View: Get all students in a class
CREATE VIEW siswa_per_kelas AS
SELECT u.id, u.email, u.nama_lengkap, u.username, k.id as kelas_id, k.nama_kelas
FROM public.users u
JOIN public.kelas k ON u.kelas_id = k.id
WHERE u.role = 'SISWA';

-- View: Get module progress summary for each student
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

-- View: Get modules assigned to a specific class
CREATE VIEW modul_per_kelas AS
SELECT DISTINCT m.id, m.guru_id, m.judul_modul, m.mata_pelajaran, m.is_published, k.id as kelas_id
FROM public.moduls m
JOIN public.modul_target_kelas mtk ON m.id = mtk.modul_id
JOIN public.kelas k ON mtk.kelas_id = k.id;

-- View: Get all available modules for a student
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

-- Timestamp update triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to tables with updated_at columns
CREATE TRIGGER users_update_timestamp BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER kelas_update_timestamp BEFORE UPDATE ON public.kelas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER moduls_update_timestamp BEFORE UPDATE ON public.moduls
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER modul_items_update_timestamp BEFORE UPDATE ON public.modul_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER kuis_soal_update_timestamp BEFORE UPDATE ON public.kuis_soal
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER progres_siswa_update_timestamp BEFORE UPDATE ON public.progres_siswa
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
