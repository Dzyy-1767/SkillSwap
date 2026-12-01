# Week 7 — Foto profil dari kamera

Week 7 menambahkan pengambilan foto profil dari kamera perangkat, pratinjau/ambil ulang, dan penyimpanan privat di Supabase Storage. Accelerometer, gyroscope, dan magnetometer pada gambar tidak dimasukkan karena belum mendukung kebutuhan inti SkillSwap.

## Setup Supabase

Jalankan `supabase/profile-avatars-storage.sql` di SQL Editor pada proyek development setelah `supabase/schema.sql` dan `supabase/policies.sql` tersedia.

Migrasi ini:

- Membuat bucket privat `profile-avatars` dengan batas ukuran 5 MB dan tipe `image/jpeg`.
- Membolehkan pemilik membaca, mengunggah, memperbarui, dan menghapus objek pada folder ID miliknya.
- Membolehkan pengguna terautentikasi membuat signed URL hanya untuk avatar sendiri atau profil yang discoverable.
- Menyimpan path objek pada kolom `profiles.avatar_url`; kolom database baru tidak diperlukan.

Jangan menjadikan bucket publik. URL foto di aplikasi adalah signed URL sementara, sedangkan database menyimpan path objek supaya URL dapat diterbitkan ulang.

## Alur pengguna

1. Buka Profile dan ketuk avatar atau “Ambil atau ganti foto”.
2. Berikan izin kamera ketika diminta.
3. Ambil foto, periksa pratinjau, lalu pilih “Gunakan foto” atau “Ambil ulang”.
4. Aplikasi mengunggah JPEG baru ke folder milik pengguna, memperbarui path profil setelah upload berhasil, lalu menghapus avatar lama.
5. Foto baru muncul pada Profile, Discover, dan data mitra swap. Jika unggah gagal, foto sebelumnya tetap ditampilkan.

## Pengujian

1. Jalankan `npm run typecheck`, `npm run lint`, lalu `npx expo start -c`.
2. Uji di perangkat Android/iOS melalui Expo Go: izin diterima, ambil ulang, simpan, logout/login, dan foto tetap muncul.
3. Uji penolakan izin kamera dan kegagalan jaringan/unggah; aplikasi harus menampilkan feedback dan tidak menyatakan sukses.
4. Dengan akun kedua, pastikan avatar profil discoverable dapat ditampilkan. Akun tanpa izin tidak boleh mengunggah, mengganti, atau menghapus objek di folder pengguna pertama.
5. Jadikan profil tidak discoverable dan pastikan aplikasi tidak dapat membuat signed URL avatar untuk akun lain.
6. Pastikan ukuran foto di atas batas ditolak dan avatar lama tetap tersedia.

Izin kamera dikonfigurasi melalui plugin `expo-camera` untuk SDK 58. Paket ini tersedia di Expo Go. Uji akses kamera fisik di perangkat; ekspor web/typecheck tidak memverifikasi permission prompt, kamera, atau kebijakan Storage live.
