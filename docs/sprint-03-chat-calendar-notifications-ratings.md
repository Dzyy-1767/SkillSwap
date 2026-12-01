# Implementasi Sprint 3

Sprint 3 menambahkan chat real-time setelah swap diterima, notifikasi in-app, ringkasan rating publik, dan jadwal swap yang dapat ditambahkan ke kalender perangkat.

## Status

- Chat dan notifikasi menggunakan Supabase Realtime; isi pesan hanya dapat dibaca peserta swap.
- Notifikasi tersimpan di Supabase dan memiliki status sudah dibaca.
- Rating publik hanya menampilkan rata-rata dan jumlah rating, bukan teks ulasan.
- Jadwal disimpan pada swap. Pembuatan event kalender meminta izin dan konfirmasi melalui dialog sistem.
- Kode aplikasi sudah terhubung, tetapi fitur backend belum aktif sampai migrasi diterapkan pada proyek Supabase.
- Kalender perangkat membutuhkan development build; `expo-calendar` tidak tersedia di Expo Go.

## Menerapkan database

Jalankan melalui Supabase SQL Editor dengan akun/proyek development yang benar. Terapkan secara berurutan:

1. `supabase/schema.sql` dan `supabase/policies.sql` jika belum diterapkan dari Sprint 2.
2. `supabase/sprint-03-schema.sql`.
3. `supabase/sprint-03-policies.sql`.

Jangan melewati skema dan kebijakan Sprint 2: migrasi Sprint 3 menambahkan kolom ke tabel `swaps` dan bergantung pada tabel profil, swap, dan rating yang sudah ada.

## Menguji fitur

1. Gunakan dua akun uji untuk membuat swap, lalu terima permintaan dengan jadwal mendatang.
2. Pastikan peserta dapat mengirim dan menerima pesan hanya setelah swap diterima.
3. Pastikan pemilik dapat melihat dan menandai notifikasi sebagai sudah dibaca.
4. Pastikan profil hanya menampilkan ringkasan rata-rata dan jumlah rating.
5. Pada development build Android/iOS, pilih tambah kalender, berikan izin, lalu konfirmasi event pada dialog sistem.
6. Uji akun ketiga: akun tersebut tidak boleh membaca pesan atau notifikasi milik peserta lain.

Penerapan SQL, konfigurasi RLS, dan alur lintas akun tetap perlu diuji pada proyek Supabase yang digunakan aplikasi. Build web memvalidasi bundling, bukan integrasi database atau kalender native.
