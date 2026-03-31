import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials in .env.local')
}

export const supabase = createClient(supabaseUrl, supabaseKey)

// ============================================================
// Type Definitions
// ============================================================

export type Role = 'ADMIN' | 'GURU' | 'SISWA'

export type User = {
  id: string
  uid: string
  email: string
  nama_lengkap: string
  role: Role
  kelas_id?: string
  username?: string
  created_at?: string
  updated_at?: string
}

export type Kelas = {
  id: string
  nama_kelas: string
  tingkat: number
  created_at?: string
  updated_at?: string
}

export type Modul = {
  id: string
  guru_id: string
  mata_pelajaran: string
  judul_modul: string
  deskripsi?: string
  tipe_target: 'KELAS' | 'SISWA'
  ikon?: string
  is_published: boolean
  created_at?: string
  updated_at?: string
}

export type ModulItem = {
  id: string
  modul_id: string
  tipe_item: 'MATERI' | 'PDF' | 'YOUTUBE' | 'KUIS' | 'TUGAS'
  judul_item: string
  deskripsi?: string
  konten?: string
  urutan: number
  created_at?: string
  updated_at?: string
}

export type KuisSoal = {
  id: string
  modul_item_id: string
  pertanyaan: string
  opsi_a: string
  opsi_b: string
  opsi_c: string
  opsi_d: string
  kunci_jawaban: 'A' | 'B' | 'C' | 'D'
  bobot_nilai: number
  urutan: number
  created_at?: string
  updated_at?: string
}

export type ProgresSiswa = {
  id: string
  siswa_id: string
  modul_id: string
  modul_item_id: string
  status_selesai: boolean
  nilai?: number
  file_submission?: string
  link_tugas?: string
  jawaban?: Record<string, string>
  selesai_pada?: string
  created_at?: string
  updated_at?: string
}

// ============================================================
// User Functions
// ============================================================

export const userFunctions = {
  // Get user profile by UID
  async getProfile(uid: string) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('uid', uid)
      .single()

    return { data, error }
  },

  // Get all users (admin only)
  async getAllUsers() {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false })

    return { data, error }
  },

  // Get all students
  async getAllStudents() {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('role', 'SISWA')
      .order('nama_lengkap')

    return { data, error }
  },

  // Get students in a class
  async getStudentsByClass(kelasId: string) {
    const { data, error } = await supabase
      .from('siswa_per_kelas')
      .select('*')
      .eq('kelas_id', kelasId)
      .order('nama_lengkap')

    return { data, error }
  },

  // Create user profile
  async createProfile(user: Omit<User, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('users')
      .insert([user])
      .select()

    return { data: data?.[0], error }
  },

  // Update user profile
  async updateProfile(userId: string, updates: Partial<User>) {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()

    return { data: data?.[0], error }
  },

  // Delete user
  async deleteUser(userId: string) {
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', userId)

    return { error }
  }
}

// ============================================================
// Kelas Functions
// ============================================================

export const kelasFunctions = {
  // Get all classes
  async getAllKelas() {
    const { data, error } = await supabase
      .from('kelas')
      .select('*')
      .order('tingkat, nama_kelas')

    return { data, error }
  },

  // Get class by ID
  async getKelasById(id: string) {
    const { data, error } = await supabase
      .from('kelas')
      .select('*')
      .eq('id', id)
      .single()

    return { data, error }
  },

  // Create class
  async createKelas(kelas: Omit<Kelas, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('kelas')
      .insert([kelas])
      .select()

    return { data: data?.[0], error }
  },

  // Update class
  async updateKelas(id: string, updates: Partial<Kelas>) {
    const { data, error } = await supabase
      .from('kelas')
      .update(updates)
      .eq('id', id)
      .select()

    return { data: data?.[0], error }
  },

  // Delete class
  async deleteKelas(id: string) {
    const { error } = await supabase
      .from('kelas')
      .delete()
      .eq('id', id)

    return { error }
  }
}

// ============================================================
// Modul Functions
// ============================================================

export const modulFunctions = {
  // Get all modules for a guru
  async getModulsByGuru(guruId: string) {
    const { data, error } = await supabase
      .from('moduls')
      .select('*')
      .eq('guru_id', guruId)
      .order('created_at', { ascending: false })

    return { data, error }
  },

  // Get module by ID
  async getModulById(id: string) {
    const { data, error } = await supabase
      .from('moduls')
      .select('*')
      .eq('id', id)
      .single()

    return { data, error }
  },

  // Get modules for a student
  async getModulesForSiswa(siswaId: string, kelasId?: string) {
    const { data, error } = await supabase
      .from('modul_untuk_siswa')
      .select('*')
      .eq('siswa_id', siswaId)
      .eq('is_published', true)
      .order('created_at', { ascending: false })

    return { data, error }
  },

  // Create module
  async createModul(modul: Omit<Modul, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('moduls')
      .insert([modul])
      .select()

    return { data: data?.[0], error }
  },

  // Update module
  async updateModul(id: string, updates: Partial<Modul>) {
    const { data, error } = await supabase
      .from('moduls')
      .update(updates)
      .eq('id', id)
      .select()

    return { data: data?.[0], error }
  },

  // Delete module
  async deleteModul(id: string) {
    const { error } = await supabase
      .from('moduls')
      .delete()
      .eq('id', id)

    return { error }
  },

  // Publish module
  async publishModul(id: string) {
    const { data, error } = await supabase
      .from('moduls')
      .update({ is_published: true })
      .eq('id', id)
      .select()

    return { data: data?.[0], error }
  }
}

// ============================================================
// Modul Item Functions
// ============================================================

export const modulItemFunctions = {
  // Get items in a module
  async getModulItems(modulId: string) {
    const { data, error } = await supabase
      .from('modul_items')
      .select('*')
      .eq('modul_id', modulId)
      .order('urutan')

    return { data, error }
  },

  // Get item by ID
  async getModulItemById(id: string) {
    const { data, error } = await supabase
      .from('modul_items')
      .select('*')
      .eq('id', id)
      .single()

    return { data, error }
  },

  // Create item
  async createModulItem(item: Omit<ModulItem, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('modul_items')
      .insert([item])
      .select()

    return { data: data?.[0], error }
  },

  // Update item
  async updateModulItem(id: string, updates: Partial<ModulItem>) {
    const { data, error } = await supabase
      .from('modul_items')
      .update(updates)
      .eq('id', id)
      .select()

    return { data: data?.[0], error }
  },

  // Delete item
  async deleteModulItem(id: string) {
    const { error } = await supabase
      .from('modul_items')
      .delete()
      .eq('id', id)

    return { error }
  }
}

// ============================================================
// Kuis Functions
// ============================================================

export const kuisFunctions = {
  // Get questions in a quiz
  async getKuisSoal(modulItemId: string) {
    const { data, error } = await supabase
      .from('kuis_soal')
      .select('*')
      .eq('modul_item_id', modulItemId)
      .order('urutan')

    return { data, error }
  },

  // Create question
  async createKuisSoal(soal: Omit<KuisSoal, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('kuis_soal')
      .insert([soal])
      .select()

    return { data: data?.[0], error }
  },

  // Update question
  async updateKuisSoal(id: string, updates: Partial<KuisSoal>) {
    const { data, error } = await supabase
      .from('kuis_soal')
      .update(updates)
      .eq('id', id)
      .select()

    return { data: data?.[0], error }
  },

  // Delete question
  async deleteKuisSoal(id: string) {
    const { error } = await supabase
      .from('kuis_soal')
      .delete()
      .eq('id', id)

    return { error }
  }
}

// ============================================================
// Progress Functions
// ============================================================

export const progressFunctions = {
  // Get student progress for a module
  async getProgresBySiswaModul(siswaId: string, modulId: string) {
    const { data, error } = await supabase
      .from('progres_siswa')
      .select('*')
      .eq('siswa_id', siswaId)
      .eq('modul_id', modulId)
      .order('created_at')

    return { data, error }
  },

  // Get student progress for a module item
  async getProgresItem(siswaId: string, modulItemId: string) {
    const { data, error } = await supabase
      .from('progres_siswa')
      .select('*')
      .eq('siswa_id', siswaId)
      .eq('modul_item_id', modulItemId)
      .single()

    return { data, error }
  },

  // Create or get progress record
  async createOrGetProgres(
    siswaId: string,
    modulId: string,
    modulItemId: string
  ) {
    const { data: existing } = await this.getProgresItem(siswaId, modulItemId)

    if (existing) {
      return { data: existing, isNew: false }
    }

    const { data, error } = await supabase
      .from('progres_siswa')
      .insert([
        {
          siswa_id: siswaId,
          modul_id: modulId,
          modul_item_id: modulItemId,
          status_selesai: false,
          jawaban: {}
        }
      ])
      .select()

    return { data: data?.[0], error, isNew: true }
  },

  // Update progress
  async updateProgres(id: string, updates: Partial<ProgresSiswa>) {
    const { data, error } = await supabase
      .from('progres_siswa')
      .update(updates)
      .eq('id', id)
      .select()

    return { data: data?.[0], error }
  },

  // Get progress summary for a student
  async getProgressSummary(siswaId: string) {
    const { data, error } = await supabase
      .from('modul_progres_summary')
      .select('*')
      .eq('siswa_id', siswaId)

    return { data, error }
  },

  // Mark item as completed
  async markItemCompleted(id: string, nilai?: number) {
    const { data, error } = await supabase
      .from('progres_siswa')
      .update({
        status_selesai: true,
        nilai: nilai || null,
        selesai_pada: new Date().toISOString()
      })
      .eq('id', id)
      .select()

    return { data: data?.[0], error }
  }
}

// ============================================================
// Target Functions (Assign modules to classes/students)
// ============================================================

export const targetFunctions = {
  // Assign module to class
  async assignModulToKelas(modulId: string, kelasId: string) {
    const { data, error } = await supabase
      .from('modul_target_kelas')
      .insert([{ modul_id: modulId, kelas_id: kelasId }])
      .select()

    return { data: data?.[0], error }
  },

  // Get classes assigned to a module
  async getTargetKelasForModul(modulId: string) {
    const { data, error } = await supabase
      .from('modul_target_kelas')
      .select('*, kelas(*)')
      .eq('modul_id', modulId)

    return { data, error }
  },

  // Remove module from class
  async removeModulFromKelas(modulId: string, kelasId: string) {
    const { error } = await supabase
      .from('modul_target_kelas')
      .delete()
      .eq('modul_id', modulId)
      .eq('kelas_id', kelasId)

    return { error }
  },

  // Assign module to student
  async assignModulToSiswa(modulId: string, siswaId: string) {
    const { data, error } = await supabase
      .from('modul_target_siswa')
      .insert([{ modul_id: modulId, siswa_id: siswaId }])
      .select()

    return { data: data?.[0], error }
  },

  // Get students assigned to a module
  async getTargetSiswaForModul(modulId: string) {
    const { data, error } = await supabase
      .from('modul_target_siswa')
      .select('*, siswa:siswa_id(*)')
      .eq('modul_id', modulId)

    return { data, error }
  },

  // Remove module from student
  async removeModulFromSiswa(modulId: string, siswaId: string) {
    const { error } = await supabase
      .from('modul_target_siswa')
      .delete()
      .eq('modul_id', modulId)
      .eq('siswa_id', siswaId)

    return { error }
  }
}

// ============================================================
// Helper Functions
// ============================================================

/**
 * Calculate quiz score from answers
 */
export function calculateQuizScore(
  answers: Record<string, string>,
  questions: KuisSoal[]
): { score: number; correctCount: number; totalCount: number } {
  let correctCount = 0
  let totalBobot = 0
  let earnedBobot = 0

  questions.forEach((q) => {
    totalBobot += q.bobot_nilai
    if (answers[q.id] === q.kunci_jawaban) {
      correctCount++
      earnedBobot += q.bobot_nilai
    }
  })

  return {
    score: totalBobot > 0 ? (earnedBobot / totalBobot) * 100 : 0,
    correctCount,
    totalCount: questions.length
  }
}

/**
 * Get modules for dashboard display
 */
export async function getModulesForDashboard(
  userId: string,
  role: Role,
  kelasId?: string
) {
  if (role === 'GURU') {
    return modulFunctions.getModulsByGuru(userId)
  } else if (role === 'SISWA' && kelasId) {
    return modulFunctions.getModulesForSiswa(userId, kelasId)
  } else {
    return { data: [], error: new Error('Invalid role or missing kelasId') }
  }
}
