# Week 6 — HTTP error dan kondisi jaringan

## Implementasi

- Supabase REST/Auth request memakai timeout 15 detik melalui `fetch` yang diberikan ke Supabase SDK.
- Error timeout, jaringan, HTTP 4xx, HTTP 5xx, dan 429 dibedakan oleh `getApiErrorMessage`.
- Status offline ditampilkan pada banner global. Saat perangkat kembali online, request baca profil, Discover, swap, notifikasi, dan pesan chat dimuat ulang.
- Layar utama mempertahankan status loading, data sukses, error, dan empty state; Discover, Swaps, Profile, notifikasi, serta chat menyediakan aksi muat ulang.
- Request perubahan data tidak diulang otomatis. Timeout bisa terjadi setelah server menerima perubahan; periksa status terbaru sebelum mencoba ulang agar tidak membuat duplikasi.

## Perilaku yang diharapkan

| Kondisi | Feedback aplikasi |
|---|---|
| HTTP 2xx dengan data | Data terbaru ditampilkan. |
| HTTP 2xx tanpa baris | Empty state ditampilkan, bukan error. |
| HTTP 4xx | Pesan bahwa request ditolak; periksa data atau akses akun. |
| HTTP 429 | Pesan batas permintaan; tunggu sebentar. |
| HTTP 5xx | Pesan gangguan server dengan status HTTP. |
| Offline/network error | Banner offline dan pesan bahwa data akan dimuat ulang saat koneksi pulih. |
| Timeout setelah 15 detik | Pesan server lambat; periksa status mutasi sebelum mencoba lagi. |
| Kembali online | Banner koneksi pulih; request baca dimuat ulang sekali. |

## Checklist pengujian

Jalankan `npm run typecheck`, `npm run lint`, lalu `npx expo start -c` dan uji di Expo Go dengan akun serta proyek Supabase development.

1. **Successful request:** online, login, buka Discover/Profile/Swaps; data tampil.
2. **Empty state:** gunakan akun development tanpa data yang sesuai; empty state tampil tanpa pesan error.
3. **HTTP 4xx:** di proyek development, picu request yang ditolak RLS/validasi; tampilkan feedback akses/data, bukan pesan offline.
4. **HTTP 5xx:** gunakan backend/proxy uji yang mengembalikan 5xx; UI menampilkan status server error dan tombol muat ulang.
5. **Network error/offline:** aktifkan airplane mode, buka layar data, lalu pastikan banner dan feedback offline terlihat.
6. **Retry online:** matikan airplane mode; pastikan banner koneksi pulih muncul dan data baca dimuat ulang.
7. **Timeout:** di environment development saja, gunakan proxy jaringan yang menahan response lebih dari 15 detik; pastikan timeout terlihat. Jangan menunda atau mengganggu backend produksi.
8. **Retry manual:** pulihkan koneksi lalu gunakan tombol muat ulang pada layar gagal dan chat; data harus tampil tanpa menutup aplikasi.
9. **Mutasi:** putus jaringan saat mengirim swap/pesan; pastikan aplikasi tidak menyatakan sukses palsu dan tidak mengulang mutasi otomatis.
10. Ulangi kasus jaringan pada Expo Go di Android/iOS bila tersedia. Expo Network SDK 58 mendukung Expo Go dan web.

Pemeriksaan typecheck/lint tidak menggantikan pengujian status HTTP, timeout, dan transisi koneksi pada perangkat. Catat perangkat, environment, dan hasil tiap kasus sebelum menandai sprint siap.
