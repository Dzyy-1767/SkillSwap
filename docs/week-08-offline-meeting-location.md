# Titik Temu Swap Offline

Fitur ini menambahkan pin peta ke alur penerimaan swap offline. Nama tempat tetap diisi manual, lalu peserta dapat memilih koordinat pin untuk membantu mitra menemukan titik temu.

## Privasi dan dukungan platform

- Izin lokasi hanya diminta setelah pengguna menekan **Gunakan lokasi saya**.
- Posisi perangkat hanya dipakai untuk memusatkan peta; aplikasi tidak melacak lokasi di latar belakang.
- Hanya pin yang dipilih dan dikonfirmasi yang disimpan pada swap dan dapat dibaca oleh peserta swap sesuai kebijakan RLS yang sudah ada.
- Peta tersedia di Android dan iOS. Di web, lokasi tetap dapat dimasukkan sebagai teks tanpa pin.
- Pilih tempat umum yang aman. Nama tempat diketik manual; fitur ini tidak melakukan pencarian alamat atau geocoding.

## Setup Supabase

Pastikan schema Sprint 2 dan Sprint 3 serta kebijakan RLS swap sudah diterapkan. Setelah itu, jalankan seluruh isi `supabase/week-08-swap-meeting-location.sql` melalui **Supabase Dashboard → SQL Editor**. Migrasi menambah koordinat opsional dan memberi izin kolom tersebut kepada pengguna terautentikasi; kebijakan RLS peserta swap tetap membatasi akses baris.

Data lama tetap valid karena kolom koordinat nullable. Untuk pengguna perangkat, restart Expo setelah pemasangan dependensi; jika membangun binary Android untuk distribusi, siapkan Google Maps API key dan konfigurasi sesuai panduan Expo SDK 58 untuk `react-native-maps`.

## Checklist pengujian

1. Terima permintaan swap pada Android/iOS, pilih **Offline**, isi nama lokasi, lalu buka peta.
2. Pilih titik dengan mengetuk peta atau menyeret pin. Pastikan koordinat perangkat tidak diminta sebelum menekan **Gunakan lokasi saya**.
3. Uji izin lokasi ditolak: pengguna tetap dapat memilih titik dengan menggeser peta.
4. Konfirmasi swap, lalu pastikan nama dan pin tampil pada swap aktif dan tautan **Lihat titik temu** membuka peta.
5. Uji dua akun: pin hanya tampak kepada peserta swap, tidak muncul pada profil atau Discover.
6. Di web, pastikan input teks lokasi offline tetap berfungsi tanpa pemilih peta.

Peta fisik dan penyimpanan Supabase harus diuji pada perangkat/proyek development; ekspor bundler saja tidak menguji izin perangkat atau kebijakan live.
