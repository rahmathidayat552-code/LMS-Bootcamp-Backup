/**
 * Migration Script: Firebase Firestore to Supabase PostgreSQL
 * 
 * Usage: node scripts/migrate-firebase-to-supabase.js
 * 
 * Requirements:
 * - Firebase Admin SDK credentials JSON file
 * - Supabase project URL and API key
 * - .env file with:
 *   - FIREBASE_CREDENTIALS_PATH=path/to/firebase-credentials.json
 *   - VITE_SUPABASE_URL=your_supabase_url
 *   - VITE_SUPABASE_ANON_KEY=your_supabase_key
 */

import * as admin from 'firebase-admin';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

// ============================================================
// Configuration
// ============================================================

const firebaseCredentialsPath = process.env.FIREBASE_CREDENTIALS_PATH;
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!firebaseCredentialsPath || !supabaseUrl || !supabaseKey) {
  console.error('Missing required environment variables');
  console.error('Required: FIREBASE_CREDENTIALS_PATH, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

if (!fs.existsSync(firebaseCredentialsPath)) {
  console.error(`Firebase credentials file not found: ${firebaseCredentialsPath}`);
  process.exit(1);
}

// ============================================================
// Initialize Clients
// ============================================================

const serviceAccount = JSON.parse(fs.readFileSync(firebaseCredentialsPath, 'utf8'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: 'https://your-project.firebaseio.com' // Update if needed
});

const firebaseDb = admin.firestore();
const supabase = createClient(supabaseUrl, supabaseKey);

// ============================================================
// Migration Functions
// ============================================================

async function migrateUsers() {
  console.log('Migrating users...');
  try {
    const usersSnapshot = await firebaseDb.collection('users').get();
    const users = [];

    usersSnapshot.forEach((doc) => {
      const data = doc.data();
      users.push({
        uid: doc.id, // Firebase UID
        email: data.email || '',
        username: data.username || null,
        nama_lengkap: data.nama_lengkap || '',
        role: data.role || 'SISWA',
        kelas_id: data.kelas_id || null,
        created_at: data.created_at?.toDate?.()?.toISOString() || new Date().toISOString()
      });
    });

    if (users.length > 0) {
      const { error } = await supabase.from('users').insert(users);
      if (error) throw error;
      console.log(`✓ Migrated ${users.length} users`);
    } else {
      console.log('No users to migrate');
    }
  } catch (error) {
    console.error('Error migrating users:', error.message);
    throw error;
  }
}

async function migrateKelas() {
  console.log('Migrating kelas...');
  try {
    const kelasSnapshot = await firebaseDb.collection('kelas').get();
    const kelas = [];

    kelasSnapshot.forEach((doc) => {
      const data = doc.data();
      kelas.push({
        id: doc.id,
        nama_kelas: data.nama_kelas || '',
        tingkat: data.tingkat || 10,
        created_at: data.created_at?.toDate?.()?.toISOString() || new Date().toISOString()
      });
    });

    if (kelas.length > 0) {
      // We need to preserve IDs, so we'll use raw SQL instead
      const { error } = await supabase.from('kelas').insert(kelas);
      if (error) throw error;
      console.log(`✓ Migrated ${kelas.length} kelas`);
    } else {
      console.log('No kelas to migrate');
    }
  } catch (error) {
    console.error('Error migrating kelas:', error.message);
    throw error;
  }
}

async function migrateModuls() {
  console.log('Migrating moduls...');
  try {
    const modulSnapshot = await firebaseDb.collection('moduls').get();
    const moduls = [];

    for (const doc of modulSnapshot.docs) {
      const data = doc.data();
      
      // Get guru_id from email lookup
      const guruEmail = data.guru_id; // Assuming guru_id is email in Firebase
      const guruResult = await supabase
        .from('users')
        .select('id')
        .eq('email', guruEmail)
        .single();

      const guruId = guruResult.data?.id;

      moduls.push({
        id: doc.id,
        guru_id: guruId,
        mata_pelajaran: data.mata_pelajaran || '',
        judul_modul: data.judul_modul || '',
        deskripsi: data.deskripsi || null,
        tipe_target: data.tipe_target || 'KELAS',
        ikon: data.ikon || null,
        is_published: data.is_published || false,
        created_at: data.created_at?.toDate?.()?.toISOString() || new Date().toISOString()
      });
    }

    if (moduls.length > 0) {
      const { error } = await supabase.from('moduls').insert(moduls);
      if (error) throw error;
      console.log(`✓ Migrated ${moduls.length} moduls`);
    } else {
      console.log('No moduls to migrate');
    }
  } catch (error) {
    console.error('Error migrating moduls:', error.message);
    throw error;
  }
}

async function migrateModulItems() {
  console.log('Migrating modul items...');
  try {
    const itemsSnapshot = await firebaseDb.collection('modul_items').get();
    const items = [];

    itemsSnapshot.forEach((doc) => {
      const data = doc.data();
      items.push({
        id: doc.id,
        modul_id: data.modul_id || '',
        tipe_item: data.tipe_item || 'MATERI',
        judul_item: data.judul_item || '',
        deskripsi: data.deskripsi || null,
        konten: data.konten || null,
        urutan: data.urutan || 0,
        created_at: data.created_at?.toDate?.()?.toISOString() || new Date().toISOString()
      });
    });

    if (items.length > 0) {
      const { error } = await supabase.from('modul_items').insert(items);
      if (error) throw error;
      console.log(`✓ Migrated ${items.length} modul items`);
    } else {
      console.log('No modul items to migrate');
    }
  } catch (error) {
    console.error('Error migrating modul items:', error.message);
    throw error;
  }
}

async function migrateKuisSoal() {
  console.log('Migrating kuis soal...');
  try {
    const soalSnapshot = await firebaseDb.collection('kuis_soal').get();
    const soal = [];

    soalSnapshot.forEach((doc) => {
      const data = doc.data();
      soal.push({
        id: doc.id,
        modul_item_id: data.modul_item_id || '',
        pertanyaan: data.pertanyaan || '',
        opsi_a: data.opsi_a || '',
        opsi_b: data.opsi_b || '',
        opsi_c: data.opsi_c || '',
        opsi_d: data.opsi_d || '',
        kunci_jawaban: data.kunci_jawaban || 'A',
        bobot_nilai: data.bobot_nilai || 25,
        urutan: data.urutan || 0,
        created_at: data.created_at?.toDate?.()?.toISOString() || new Date().toISOString()
      });
    });

    if (soal.length > 0) {
      const { error } = await supabase.from('kuis_soal').insert(soal);
      if (error) throw error;
      console.log(`✓ Migrated ${soal.length} kuis soal`);
    } else {
      console.log('No kuis soal to migrate');
    }
  } catch (error) {
    console.error('Error migrating kuis soal:', error.message);
    throw error;
  }
}

async function migrateProgresSiswa() {
  console.log('Migrating progres siswa...');
  try {
    const progresSnapshot = await firebaseDb.collection('progres_siswa').get();
    const progres = [];

    progresSnapshot.forEach((doc) => {
      const data = doc.data();
      progres.push({
        id: doc.id,
        siswa_id: data.siswa_id || '',
        modul_id: data.modul_id || '',
        modul_item_id: data.modul_item_id || '',
        status_selesai: data.status_selesai || false,
        nilai: data.nilai || null,
        file_submission: data.file_submission || null,
        link_tugas: data.link_tugas || null,
        jawaban: data.jawaban || {},
        selesai_pada: data.selesai_pada?.toDate?.()?.toISOString() || null,
        created_at: data.created_at?.toDate?.()?.toISOString() || new Date().toISOString()
      });
    });

    if (progres.length > 0) {
      const { error } = await supabase.from('progres_siswa').insert(progres);
      if (error) throw error;
      console.log(`✓ Migrated ${progres.length} progres siswa records`);
    } else {
      console.log('No progres siswa to migrate');
    }
  } catch (error) {
    console.error('Error migrating progres siswa:', error.message);
    throw error;
  }
}

async function migrateModulTargets() {
  console.log('Migrating modul targets...');
  try {
    // Fetch moduls and rebuild target assignments
    const modulSnapshot = await firebaseDb.collection('moduls').get();

    const targetKelas = [];
    const targetSiswa = [];

    for (const doc of modulSnapshot.docs) {
      const data = doc.data();
      const modulId = doc.id;

      if (data.tipe_target === 'KELAS' && data.target_kelas_ids) {
        data.target_kelas_ids.forEach((kelasId) => {
          targetKelas.push({
            modul_id: modulId,
            kelas_id: kelasId,
            created_at: new Date().toISOString()
          });
        });
      }

      if (data.tipe_target === 'SISWA' && data.target_siswa_ids) {
        data.target_siswa_ids.forEach((siswaId) => {
          targetSiswa.push({
            modul_id: modulId,
            siswa_id: siswaId,
            created_at: new Date().toISOString()
          });
        });
      }
    }

    if (targetKelas.length > 0) {
      const { error } = await supabase.from('modul_target_kelas').insert(targetKelas);
      if (error) throw error;
      console.log(`✓ Migrated ${targetKelas.length} modul target kelas`);
    }

    if (targetSiswa.length > 0) {
      const { error } = await supabase.from('modul_target_siswa').insert(targetSiswa);
      if (error) throw error;
      console.log(`✓ Migrated ${targetSiswa.length} modul target siswa`);
    }

    if (targetKelas.length === 0 && targetSiswa.length === 0) {
      console.log('No modul targets to migrate');
    }
  } catch (error) {
    console.error('Error migrating modul targets:', error.message);
    throw error;
  }
}

// ============================================================
// Main Migration Function
// ============================================================

async function runMigration() {
  console.log('\n🚀 Starting Firebase to Supabase Migration\n');
  console.log(`Firebase Database: ${firebaseDb.databaseId}`);
  console.log(`Supabase Project: ${supabaseUrl}\n`);

  try {
    // Order matters - migrate parents before children
    await migrateKelas();
    await migrateUsers();
    await migrateModuls();
    await migrateModulItems();
    await migrateKuisSoal();
    await migrateProgresSiswa();
    await migrateModulTargets();

    console.log('\n✅ Migration completed successfully!\n');

    // Verify migration
    console.log('Verifying migrated data...');
    const counts = await Promise.all([
      supabase.from('users').select('id', { count: 'exact', head: true }),
      supabase.from('kelas').select('id', { count: 'exact', head: true }),
      supabase.from('moduls').select('id', { count: 'exact', head: true }),
      supabase.from('modul_items').select('id', { count: 'exact', head: true }),
      supabase.from('kuis_soal').select('id', { count: 'exact', head: true }),
      supabase.from('progres_siswa').select('id', { count: 'exact', head: true })
    ]);

    console.log('\nMigration Summary:');
    console.log(`  Users: ${counts[0].count || 0}`);
    console.log(`  Kelas: ${counts[1].count || 0}`);
    console.log(`  Moduls: ${counts[2].count || 0}`);
    console.log(`  Modul Items: ${counts[3].count || 0}`);
    console.log(`  Kuis Soal: ${counts[4].count || 0}`);
    console.log(`  Progres Siswa: ${counts[5].count || 0}\n`);
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error('\nPlease check:');
    console.error('1. Firebase credentials are correct');
    console.error('2. Supabase project URL and API key are correct');
    console.error('3. Supabase tables have been created (run migration-sql.sql first)');
    console.error('4. All required environment variables are set\n');
    process.exit(1);
  } finally {
    // Close Firebase connection
    await admin.app().delete();
    process.exit(0);
  }
}

// Run migration
runMigration();
