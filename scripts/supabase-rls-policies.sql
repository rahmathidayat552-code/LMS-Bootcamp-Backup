-- Row Level Security Policies for Supabase
-- These policies ensure users can only access data they're authorized to see

-- NOTE: Before applying these policies, you need to set up Supabase Auth
-- and link the users table to auth.users with a foreign key

-- For now, we'll use a simple approach with role-based access
-- After migration, update users table to include auth_user_id linking to auth.users(id)

-- ============================================================
-- USERS TABLE POLICIES
-- ============================================================

-- Users can view their own profile
CREATE POLICY "Users can view their own profile"
ON public.users FOR SELECT
USING (
    auth.uid()::text = uid
);

-- Admins can view all users
CREATE POLICY "Admins can view all users"
ON public.users FOR SELECT
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'ADMIN'
);

-- Gurus can view their students (students in their classes where they teach)
CREATE POLICY "Gurus can view their students"
ON public.users FOR SELECT
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'GURU'
    AND role = 'SISWA'
    AND kelas_id IN (
        SELECT DISTINCT kelas_id FROM public.users WHERE uid = auth.uid()::text
    )
);

-- ============================================================
-- KELAS TABLE POLICIES
-- ============================================================

-- Everyone can view all classes
CREATE POLICY "Anyone can view classes"
ON public.kelas FOR SELECT
USING (true);

-- Only admins can create, update, delete classes
CREATE POLICY "Only admins can modify classes"
ON public.kelas FOR INSERT
WITH CHECK (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'ADMIN'
);

CREATE POLICY "Only admins can update classes"
ON public.kelas FOR UPDATE
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'ADMIN'
);

CREATE POLICY "Only admins can delete classes"
ON public.kelas FOR DELETE
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'ADMIN'
);

-- ============================================================
-- MODULS TABLE POLICIES
-- ============================================================

-- Gurus can view their own modules
CREATE POLICY "Gurus can view their own modules"
ON public.moduls FOR SELECT
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'GURU'
    AND guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
);

-- Students can view published modules assigned to them
CREATE POLICY "Students can view assigned modules"
ON public.moduls FOR SELECT
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'SISWA'
    AND is_published = TRUE
    AND (
        -- Modules targeted to their class
        id IN (
            SELECT modul_id FROM public.modul_target_kelas mtk
            WHERE mtk.kelas_id = (SELECT kelas_id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
        )
        OR
        -- Modules targeted to them specifically
        id IN (
            SELECT modul_id FROM public.modul_target_siswa mts
            WHERE mts.siswa_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
        )
    )
);

-- Admins can view all modules
CREATE POLICY "Admins can view all modules"
ON public.moduls FOR SELECT
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'ADMIN'
);

-- Gurus can create modules
CREATE POLICY "Gurus can create modules"
ON public.moduls FOR INSERT
WITH CHECK (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'GURU'
    AND guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
);

-- Gurus can update their own modules
CREATE POLICY "Gurus can update their own modules"
ON public.moduls FOR UPDATE
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'GURU'
    AND guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
);

-- Gurus can delete their own modules
CREATE POLICY "Gurus can delete their own modules"
ON public.moduls FOR DELETE
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'GURU'
    AND guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
);

-- ============================================================
-- MODUL_ITEMS TABLE POLICIES
-- ============================================================

-- Gurus can view items in their modules
CREATE POLICY "Gurus can view items in their modules"
ON public.modul_items FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_items.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Students can view items in modules assigned to them
CREATE POLICY "Students can view assigned modul items"
ON public.modul_items FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_items.modul_id
        AND m.is_published = TRUE
        AND (
            m.id IN (
                SELECT modul_id FROM public.modul_target_kelas mtk
                WHERE mtk.kelas_id = (SELECT kelas_id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
            )
            OR
            m.id IN (
                SELECT modul_id FROM public.modul_target_siswa mts
                WHERE mts.siswa_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
            )
        )
    )
);

-- Admins can view all items
CREATE POLICY "Admins can view all modul items"
ON public.modul_items FOR SELECT
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'ADMIN'
);

-- Gurus can create items in their modules
CREATE POLICY "Gurus can create modul items"
ON public.modul_items FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_items.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Gurus can update items in their modules
CREATE POLICY "Gurus can update modul items"
ON public.modul_items FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_items.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Gurus can delete items in their modules
CREATE POLICY "Gurus can delete modul items"
ON public.modul_items FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_items.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- ============================================================
-- KUIS_SOAL TABLE POLICIES
-- ============================================================

-- Gurus can view questions in their module items
CREATE POLICY "Gurus can view quiz questions"
ON public.kuis_soal FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.modul_items mi
        JOIN public.moduls m ON m.id = mi.modul_id
        WHERE mi.id = kuis_soal.modul_item_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Students can view questions in their assigned modules
CREATE POLICY "Students can view quiz questions"
ON public.kuis_soal FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.modul_items mi
        JOIN public.moduls m ON m.id = mi.modul_id
        WHERE mi.id = kuis_soal.modul_item_id
        AND m.is_published = TRUE
        AND (
            m.id IN (
                SELECT modul_id FROM public.modul_target_kelas mtk
                WHERE mtk.kelas_id = (SELECT kelas_id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
            )
            OR
            m.id IN (
                SELECT modul_id FROM public.modul_target_siswa mts
                WHERE mts.siswa_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
            )
        )
    )
);

-- Gurus can create questions
CREATE POLICY "Gurus can create quiz questions"
ON public.kuis_soal FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.modul_items mi
        JOIN public.moduls m ON m.id = mi.modul_id
        WHERE mi.id = kuis_soal.modul_item_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Gurus can update questions
CREATE POLICY "Gurus can update quiz questions"
ON public.kuis_soal FOR UPDATE
USING (
    EXISTS (
        SELECT 1 FROM public.modul_items mi
        JOIN public.moduls m ON m.id = mi.modul_id
        WHERE mi.id = kuis_soal.modul_item_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Gurus can delete questions
CREATE POLICY "Gurus can delete quiz questions"
ON public.kuis_soal FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM public.modul_items mi
        JOIN public.moduls m ON m.id = mi.modul_id
        WHERE mi.id = kuis_soal.modul_item_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- ============================================================
-- PROGRES_SISWA TABLE POLICIES
-- ============================================================

-- Students can view their own progress
CREATE POLICY "Students can view their own progress"
ON public.progres_siswa FOR SELECT
USING (
    siswa_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
);

-- Gurus can view progress of students in their modules
CREATE POLICY "Gurus can view student progress"
ON public.progres_siswa FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = progres_siswa.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Admins can view all progress
CREATE POLICY "Admins can view all progress"
ON public.progres_siswa FOR SELECT
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'ADMIN'
);

-- Students can create their own progress
CREATE POLICY "Students can create progress"
ON public.progres_siswa FOR INSERT
WITH CHECK (
    siswa_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
);

-- Students can update their own progress
CREATE POLICY "Students can update progress"
ON public.progres_siswa FOR UPDATE
USING (
    siswa_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
);

-- ============================================================
-- MODUL_TARGET_KELAS TABLE POLICIES
-- ============================================================

-- Gurus can view class assignments for their modules
CREATE POLICY "Gurus can view class assignments"
ON public.modul_target_kelas FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_target_kelas.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Admins can view all assignments
CREATE POLICY "Admins can view all assignments"
ON public.modul_target_kelas FOR SELECT
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'ADMIN'
);

-- Gurus can create class assignments
CREATE POLICY "Gurus can create class assignments"
ON public.modul_target_kelas FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_target_kelas.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Gurus can delete class assignments
CREATE POLICY "Gurus can delete class assignments"
ON public.modul_target_kelas FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_target_kelas.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- ============================================================
-- MODUL_TARGET_SISWA TABLE POLICIES
-- ============================================================

-- Gurus can view student assignments for their modules
CREATE POLICY "Gurus can view student assignments"
ON public.modul_target_siswa FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_target_siswa.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Admins can view all assignments
CREATE POLICY "Admins can view all student assignments"
ON public.modul_target_siswa FOR SELECT
USING (
    (SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1) = 'ADMIN'
);

-- Gurus can create student assignments
CREATE POLICY "Gurus can create student assignments"
ON public.modul_target_siswa FOR INSERT
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_target_siswa.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);

-- Gurus can delete student assignments
CREATE POLICY "Gurus can delete student assignments"
ON public.modul_target_siswa FOR DELETE
USING (
    EXISTS (
        SELECT 1 FROM public.moduls m
        WHERE m.id = modul_target_siswa.modul_id
        AND m.guru_id = (SELECT id FROM public.users WHERE uid = auth.uid()::text LIMIT 1)
    )
);
