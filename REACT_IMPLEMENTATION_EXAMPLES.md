# 🚀 React Implementation Examples untuk Supabase

Contoh-contoh implementasi komponen React dengan Supabase queries.

---

## 1. Login Component dengan Supabase Auth

```typescript
// src/pages/Login.tsx
import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (authError) throw authError

      // Redirect ke dashboard setelah login berhasil
      window.location.href = '/'
    } catch (err: any) {
      setError(err.message || 'Login gagal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleLogin} className="max-w-md mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Login</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="mb-4">
        <label className="block text-gray-700 font-bold mb-2">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded"
          required
        />
      </div>

      <div className="mb-6">
        <label className="block text-gray-700 font-bold mb-2">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded"
          required
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded"
      >
        {loading ? 'Memproses...' : 'Login'}
      </button>
    </form>
  )
}
```

---

## 2. Module List untuk Guru

```typescript
// src/pages/guru/ModuleList.tsx
import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { modulFunctions, type Modul } from '@/lib/supabase'

export default function ModuleList() {
  const { profile } = useAuth()
  const [moduls, setModuls] = useState<Modul[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchModuls = async () => {
      try {
        if (!profile?.id) return

        const { data, error: queryError } = await modulFunctions.getModulsByGuru(profile.id)

        if (queryError) throw queryError
        setModuls(data || [])
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchModuls()
  }, [profile])

  if (loading) return <div>Memuat...</div>
  if (error) return <div className="text-red-500">Error: {error}</div>

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Modul Saya</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {moduls.map((modul) => (
          <div key={modul.id} className="border rounded-lg p-4 hover:shadow-lg transition">
            <h3 className="text-lg font-bold mb-2">{modul.judul_modul}</h3>
            <p className="text-gray-600 text-sm mb-3">{modul.mata_pelajaran}</p>
            <p className="text-gray-700 mb-4">{modul.deskripsi}</p>
            
            <div className="flex justify-between items-center">
              <span className={`px-3 py-1 rounded text-sm ${
                modul.is_published
                  ? 'bg-green-100 text-green-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {modul.is_published ? 'Dipublikasikan' : 'Draft'}
              </span>
              
              <a href={`/guru/modul/${modul.id}`} className="text-blue-500 hover:underline">
                Edit
              </a>
            </div>
          </div>
        ))}
      </div>

      {moduls.length === 0 && (
        <div className="text-center text-gray-500 mt-8">
          Belum ada modul. <a href="/guru/modul/create" className="text-blue-500">Buat yang baru</a>
        </div>
      )}
    </div>
  )
}
```

---

## 3. Module List untuk Siswa

```typescript
// src/pages/siswa/ModuleList.tsx
import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { modulFunctions, type Modul } from '@/lib/supabase'

export default function StudentModuleList() {
  const { profile } = useAuth()
  const [moduls, setModuls] = useState<Modul[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchModuls = async () => {
      try {
        if (!profile?.id) return

        const { data } = await modulFunctions.getModulesForSiswa(profile.id, profile.kelas_id)
        setModuls(data || [])
      } finally {
        setLoading(false)
      }
    }

    fetchModuls()
  }, [profile])

  if (loading) return <div>Memuat modul...</div>

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Modul Pembelajaran</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {moduls.map((modul) => (
          <a
            key={modul.id}
            href={`/siswa/modul/${modul.id}`}
            className="block border rounded-lg p-6 hover:shadow-xl transition transform hover:-translate-y-1"
          >
            {modul.ikon && (
              <img
                src={modul.ikon}
                alt={modul.judul_modul}
                className="w-full h-32 object-cover rounded mb-4"
              />
            )}
            <h3 className="text-xl font-bold mb-2">{modul.judul_modul}</h3>
            <p className="text-gray-600 mb-3">{modul.mata_pelajaran}</p>
            <p className="text-gray-700 text-sm">{modul.deskripsi}</p>
          </a>
        ))}
      </div>
    </div>
  )
}
```

---

## 4. Create/Edit Module dengan Form

```typescript
// src/pages/guru/ModuleForm.tsx
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { 
  modulFunctions, 
  modulItemFunctions,
  targetFunctions,
  kelasFunctions,
  type Modul,
  type Kelas 
} from '@/lib/supabase'

export default function ModuleForm() {
  const { id } = useParams()
  const { profile } = useAuth()
  const [kelas, setKelas] = useState<Kelas[]>([])
  const [formData, setFormData] = useState({
    judul_modul: '',
    mata_pelajaran: '',
    deskripsi: '',
    tipe_target: 'KELAS' as const,
    selected_targets: [] as string[]
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch kelas options
  useEffect(() => {
    const fetchKelas = async () => {
      const { data } = await kelasFunctions.getAllKelas()
      setKelas(data || [])
    }
    fetchKelas()
  }, [])

  // Load existing module if editing
  useEffect(() => {
    if (!id) return

    const loadModule = async () => {
      const { data } = await modulFunctions.getModulById(id)
      if (data) {
        setFormData({
          judul_modul: data.judul_modul,
          mata_pelajaran: data.mata_pelajaran,
          deskripsi: data.deskripsi || '',
          tipe_target: data.tipe_target,
          selected_targets: []
        })

        // Load target kelas/siswa
        if (data.tipe_target === 'KELAS') {
          const { data: targets } = await targetFunctions.getTargetKelasForModul(id)
          setFormData(prev => ({
            ...prev,
            selected_targets: targets?.map(t => t.kelas_id) || []
          }))
        }
      }
    }

    loadModule()
  }, [id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      if (!profile?.id) throw new Error('User tidak terautentikasi')

      let modulId = id

      if (id) {
        // Update existing module
        await modulFunctions.updateModul(id, {
          judul_modul: formData.judul_modul,
          mata_pelajaran: formData.mata_pelajaran,
          deskripsi: formData.deskripsi,
          tipe_target: formData.tipe_target
        })
      } else {
        // Create new module
        const { data: newModul, error: createError } = await modulFunctions.createModul({
          guru_id: profile.id,
          judul_modul: formData.judul_modul,
          mata_pelajaran: formData.mata_pelajaran,
          deskripsi: formData.deskripsi,
          tipe_target: formData.tipe_target,
          is_published: false
        })

        if (createError) throw createError
        modulId = newModul?.id

        if (!modulId) throw new Error('Gagal membuat modul')
      }

      // Update targets
      if (formData.tipe_target === 'KELAS' && modulId) {
        for (const kelasId of formData.selected_targets) {
          await targetFunctions.assignModulToKelas(modulId, kelasId)
        }
      }

      // Redirect to module detail
      window.location.href = `/guru/modul/${modulId}`
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">
        {id ? 'Edit Modul' : 'Buat Modul Baru'}
      </h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block font-bold mb-2">Judul Modul</label>
          <input
            type="text"
            value={formData.judul_modul}
            onChange={(e) => setFormData(prev => ({ ...prev, judul_modul: e.target.value }))}
            className="w-full px-4 py-2 border rounded"
            required
          />
        </div>

        <div>
          <label className="block font-bold mb-2">Mata Pelajaran</label>
          <input
            type="text"
            value={formData.mata_pelajaran}
            onChange={(e) => setFormData(prev => ({ ...prev, mata_pelajaran: e.target.value }))}
            className="w-full px-4 py-2 border rounded"
            required
          />
        </div>

        <div>
          <label className="block font-bold mb-2">Deskripsi</label>
          <textarea
            value={formData.deskripsi}
            onChange={(e) => setFormData(prev => ({ ...prev, deskripsi: e.target.value }))}
            className="w-full px-4 py-2 border rounded"
            rows={4}
          />
        </div>

        <div>
          <label className="block font-bold mb-2">Target</label>
          <select
            value={formData.tipe_target}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              tipe_target: e.target.value as 'KELAS' | 'SISWA',
              selected_targets: []
            }))}
            className="w-full px-4 py-2 border rounded"
          >
            <option value="KELAS">Seluruh Kelas</option>
            <option value="SISWA">Siswa Tertentu</option>
          </select>
        </div>

        {formData.tipe_target === 'KELAS' && (
          <div>
            <label className="block font-bold mb-2">Pilih Kelas</label>
            <div className="space-y-2">
              {kelas.map(k => (
                <label key={k.id} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.selected_targets.includes(k.id)}
                    onChange={(e) => {
                      setFormData(prev => ({
                        ...prev,
                        selected_targets: e.target.checked
                          ? [...prev.selected_targets, k.id]
                          : prev.selected_targets.filter(id => id !== k.id)
                      }))
                    }}
                    className="mr-2"
                  />
                  <span>{k.nama_kelas} (Tingkat {k.tingkat})</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-6 w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded"
      >
        {loading ? 'Menyimpan...' : id ? 'Update Modul' : 'Buat Modul'}
      </button>
    </form>
  )
}
```

---

## 5. Student Progress Tracking

```typescript
// src/pages/siswa/ModuleDetail.tsx
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { 
  modulFunctions,
  modulItemFunctions,
  kuisFunctions,
  progressFunctions,
  type ModulItem,
  type Modul
} from '@/lib/supabase'

export default function ModuleDetail() {
  const { id } = useParams<{ id: string }>()
  const { profile } = useAuth()
  const [modul, setModul] = useState<Modul | null>(null)
  const [items, setItems] = useState<ModulItem[]>([])
  const [progress, setProgress] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        if (!id || !profile?.id) return

        // Load module
        const { data: modulData } = await modulFunctions.getModulById(id)
        if (modulData) setModul(modulData)

        // Load module items
        const { data: itemsData } = await modulItemFunctions.getModulItems(id)
        setItems(itemsData || [])

        // Load progress
        const progressMap: Record<string, boolean> = {}
        for (const item of itemsData || []) {
          const { data: progData } = await progressFunctions.getProgresItem(
            profile.id,
            item.id
          )
          if (progData) {
            progressMap[item.id] = progData.status_selesai
          }
        }
        setProgress(progressMap)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [id, profile])

  const handleCompleteItem = async (itemId: string) => {
    if (!profile?.id || !id) return

    try {
      const { data: progData } = await progressFunctions.createOrGetProgres(
        profile.id,
        id,
        itemId
      )

      if (progData) {
        await progressFunctions.updateProgres(progData.id, {
          status_selesai: true,
          selesai_pada: new Date().toISOString()
        })

        setProgress(prev => ({ ...prev, [itemId]: true }))
      }
    } catch (err) {
      console.error('Error marking item complete:', err)
    }
  }

  if (loading) return <div>Memuat...</div>

  const completedItems = Object.values(progress).filter(Boolean).length
  const completionPercentage = items.length > 0 
    ? Math.round((completedItems / items.length) * 100) 
    : 0

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-2">{modul?.judul_modul}</h1>
      <p className="text-gray-600 mb-6">{modul?.mata_pelajaran}</p>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between mb-2">
          <span>Progress</span>
          <span className="font-bold">{completionPercentage}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4">
          <div
            className="bg-green-500 h-4 rounded-full transition-all"
            style={{ width: `${completionPercentage}%` }}
          ></div>
        </div>
      </div>

      {/* Module Items */}
      <div className="space-y-4">
        {items.map((item, index) => (
          <div
            key={item.id}
            className="border rounded-lg p-4 hover:shadow-md transition"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <span className="text-gray-500 font-bold">{index + 1}</span>
                  <div>
                    <h3 className="font-bold text-lg">{item.judul_item}</h3>
                    <p className="text-sm text-gray-600">{item.tipe_item}</p>
                  </div>
                </div>
                {item.deskripsi && (
                  <p className="text-gray-700 mt-2">{item.deskripsi}</p>
                )}
              </div>

              <div className="ml-4">
                {progress[item.id] ? (
                  <span className="text-green-600 font-bold">✓ Selesai</span>
                ) : (
                  <button
                    onClick={() => handleCompleteItem(item.id)}
                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                  >
                    Tandai Selesai
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

---

## 6. Admin Dashboard - User Management

```typescript
// src/pages/admin/Users.tsx
import { useEffect, useState } from 'react'
import { userFunctions, kelasFunctions, type User, type Kelas } from '@/lib/supabase'

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([])
  const [kelas, setKelas] = useState<Kelas[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersResult, kelasResult] = await Promise.all([
          userFunctions.getAllUsers(),
          kelasFunctions.getAllKelas()
        ])

        setUsers(usersResult.data || [])
        setKelas(kelasResult.data || [])
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const deleteUser = async (id: string) => {
    if (!confirm('Yakin ingin menghapus user ini?')) return

    const { error } = await userFunctions.deleteUser(id)
    if (!error) {
      setUsers(users.filter(u => u.id !== id))
    }
  }

  if (loading) return <div>Memuat...</div>

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">User Management</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          {showForm ? 'Batalkan' : 'Tambah User'}
        </button>
      </div>

      {/* User Table */}
      <table className="w-full border-collapse border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border p-2 text-left">Nama</th>
            <th className="border p-2 text-left">Email</th>
            <th className="border p-2 text-left">Role</th>
            <th className="border p-2 text-left">Kelas</th>
            <th className="border p-2">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {users.map(user => {
            const userKelas = kelas.find(k => k.id === user.kelas_id)
            return (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="border p-2">{user.nama_lengkap}</td>
                <td className="border p-2">{user.email}</td>
                <td className="border p-2">
                  <span className={`px-2 py-1 rounded text-sm ${
                    user.role === 'ADMIN' ? 'bg-red-100' :
                    user.role === 'GURU' ? 'bg-blue-100' :
                    'bg-green-100'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="border p-2">{userKelas?.nama_kelas || '-'}</td>
                <td className="border p-2 text-center">
                  <button
                    onClick={() => deleteUser(user.id)}
                    className="text-red-500 hover:text-red-700 font-bold"
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {users.length === 0 && (
        <div className="text-center text-gray-500 mt-8">
          Tidak ada user
        </div>
      )}
    </div>
  )
}
```

---

## Tips Menggunakan Supabase di React

1. **Gunakan hooks untuk data fetching:**
   ```typescript
   useEffect(() => {
     fetchData()
   }, [dependencies])
   ```

2. **Handle loading dan error states:**
   ```typescript
   const [loading, setLoading] = useState(true)
   const [error, setError] = useState<string | null>(null)
   ```

3. **Optimize queries dengan specific columns:**
   ```typescript
   // ✅ Good
   const { data } = await supabase
     .from('users')
     .select('id, email, nama_lengkap')

   // ❌ Avoid
   const { data } = await supabase
     .from('users')
     .select('*')
   ```

4. **Use real-time subscriptions untuk live updates:**
   ```typescript
   const subscription = supabase
     .from('progres_siswa')
     .on('*', (payload) => {
       console.log('Change:', payload)
     })
     .subscribe()
   ```

5. **Always unsubscribe when component unmounts:**
   ```typescript
   useEffect(() => {
     const subscription = supabase.from('table').on('*', handler).subscribe()
     return () => subscription.unsubscribe()
   }, [])
   ```

---

**Version:** 1.0  
**Framework:** React 19  
**Database:** Supabase
