# Week 5 — Token authentication dan protected API

## Status implementasi

Alur autentikasi menggunakan Supabase Auth dan API Supabase yang sama dengan fitur aplikasi; tidak ada token buatan sendiri atau token tiruan.

| Checklist | Implementasi |
|---|---|
| Token-based authentication, login API, access token | `authService.login` memakai `signInWithPassword`; Supabase Auth mengembalikan user dan session/access token. |
| Bearer token dan Authorization header | Supabase SDK mengirim access token sebagai Bearer pada request API terautentikasi dan memperbaruinya sesuai session. Jangan membuat atau menyimpan header token sendiri. |
| JWT concept dan token validation | Access token adalah JWT yang divalidasi server Supabase; kebijakan RLS membatasi data menggunakan `auth.uid()`. Jangan mempercayai ID dari UI sebagai bukti identitas. |
| HTTPS | Gunakan URL hosted Supabase `https://...supabase.co`. Jangan mengirim token lewat HTTP non-TLS. |
| Secure token storage | Adapter mengenkripsi session sebelum menyimpan ciphertext di AsyncStorage; kunci enkripsi disimpan di SecureStore dengan akses perangkat `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. |
| Protected endpoint | Route privat dilindungi `Stack.Protected`; endpoint database dilindungi grant dan RLS di `supabase/policies.sql` serta `supabase/sprint-03-policies.sql`. Route guard adalah UX, RLS adalah batas keamanan server. |
| Secure API request | Request lewat `getSupabaseClient()` dan service; Supabase SDK mengelola session/header. Tidak ada service-role key di aplikasi. |
| Logout dan session cleared | `authService.logout` melakukan sign-out lokal dan menghapus ciphertext serta kunci lokal; perubahan auth state mengosongkan data privat dan mengarahkan pengguna ke login. |

## Alur autentikasi

```text
Email + password
  → Supabase Auth signInWithPassword
  → session berisi access token (JWT) + refresh token
  → session dienkripsi oleh secureStorageAdapter
  → Supabase SDK mengirim Authorization: Bearer <access token>
  → PostgREST memvalidasi token dan RLS mengecek auth.uid()
```

Komponen terkait:

- `src/services/authService.ts`: login, pemulihan session, perubahan auth state, dan logout.
- `src/services/supabase.ts`: client Supabase, penyimpanan session, auto-refresh token.
- `src/services/secureStorageAdapter.ts`: enkripsi session dan penyimpanan kunci.
- `src/app/_layout.tsx`: proteksi route berdasarkan status auth.
- `supabase/policies.sql`, `supabase/sprint-03-policies.sql`: otorisasi data di server.

## Uji manual di Expo Go

Pastikan `.env` berisi URL hosted `https://...supabase.co` dan publishable/anon key. Jangan menyalin access token atau password ke log, screenshot, commit, atau pesan.

### Request terautentikasi

1. Jalankan `npx expo start -c`, lalu buka aplikasi di Expo Go.
2. Login dengan akun uji.
3. Buka Profile atau Discover. Data profil harus dimuat dari Supabase, bukan dari data contoh.
4. Muat ulang aplikasi. Sesi harus dipulihkan dan route privat tetap dapat dibuka.
5. Di Supabase, periksa request API yang berhasil; jangan menyalin nilai header `Authorization` ke laporan.

### Request tanpa autentikasi

1. Logout dari aplikasi. Login screen harus tampil dan route tab privat tidak boleh dibuka.
2. Uji REST API menggunakan request terpisah tanpa access token pengguna (hanya kredensial public/anon yang memang tersedia di client). Coba membaca tabel privat seperti `swaps` atau `notifications`.
3. Hasil yang diharapkan: request ditolak oleh grant/RLS atau tidak mengembalikan baris privat. Tidak boleh ada data swap, pesan, atau notifikasi yang terbaca.
4. Login kembali sebagai akun lain dan ulangi uji lintas akun. Akun tersebut hanya dapat membaca data yang diizinkan kebijakan RLS.

Jangan memakai service-role key untuk menguji client, jangan mematikan RLS, dan jangan menyertakan token pengguna di command history atau laporan.

### Session dan logout

1. Login, tutup lalu buka kembali aplikasi; sesi tetap aktif selama session masih valid.
2. Logout; aplikasi kembali ke login dan data privat tidak muncul.
3. Buka kembali aplikasi; sesi lama tidak boleh dipulihkan.

Expo Go mendukung pengujian autentikasi serta penyimpanan SecureStore di proyek ini. Pengujian ini tetap perlu dijalankan pada perangkat dengan proyek Supabase dan migrasi RLS yang benar; pemeriksaan lint/typecheck tidak membuktikan konfigurasi live.
