# Rencana Sprint 02: Integrasi Supabase dan alur pertukaran skill

## Dasar perencanaan

Checklist Sprint 1 yang dibagikan menandai autentikasi, penyimpanan sesi, logout, pemeriksaan keamanan, aksesibilitas, dan pengujian perangkat sebagai selesai. Dari kode saat ini:

- Auth Supabase dan penyimpanan sesi terenkripsi sudah diimplementasikan; endpoint Auth pada URL `.env` merespons HTTP 200.
- Layar profil kini memakai `useProfile` dan `profileService` untuk membaca serta menyimpan profil dan skill ke Supabase.
- Discover kini mengambil profil discoverable beserta skill dari Supabase, bukan dari data contoh.
- Permintaan swap, perubahan status, dan rating kini memakai query Supabase; context memuat ulang daftar dari backend setelah aksi.
- `supabase/schema.sql` dan `supabase/policies.sql` tersedia. Status penerapannya pada proyek Supabase belum terverifikasi; pemeriksaan dengan key publik tanpa sesi login tidak cukup untuk membuktikan tabel dan RLS aktif.
- Lint, TypeScript typecheck, dan ekspor web berhasil setelah integrasi. Lint masih menampilkan dua warning lama yang tidak terkait di `src/App.tsx`.
- Pengujian end-to-end dengan akun terautentikasi belum dilakukan; implementasi kode saja belum membuktikan schema/RLS proyek live sudah benar.

## Tujuan Sprint

Pengguna terautentikasi dapat menemukan profil yang boleh dilihat dan menyelesaikan siklus swap dari permintaan hingga selesai dengan data yang tersimpan di Supabase. Data privat hanya dapat diakses oleh pemilik atau peserta yang berwenang.

## Backlog dan urutan pengerjaan

### P0 — Menyiapkan backend pengujian

- Siapkan proyek Supabase development, `.env`, dua akun uji, dan profil/skill contoh. Jangan memasukkan kredensial atau `service_role` ke source control.
- Tinjau lalu terapkan schema dan RLS dari `supabase/schema.sql` serta `supabase/policies.sql`.
- Verifikasi trigger pembuatan profil, hak akses, dan skenario lintas pengguna sebelum menghubungkan UI.

**Selesai jika:** dua akun dapat digunakan untuk menguji alur; user tanpa sesi atau user ketiga tidak dapat membaca data privat.

### P0 — Menghubungkan Discover ke data nyata

- **Implementasi kode selesai:** `discoveryService` mengambil profil yang discoverable dan skills terkait; layar mempertahankan pencarian/filter serta menampilkan status loading/error/hasil kosong dan fallback gambar.
- **Verifikasi live tersisa:** pastikan data akun lain muncul dan profil non-discoverable tidak muncul setelah schema/RLS diterapkan dan dua akun uji tersedia.

**Selesai jika:** perubahan profil/skill pada akun uji terlihat di Discover dan profil non-discoverable tidak muncul.

### P0 — Menyimpan siklus swap di Supabase

- **Implementasi kode selesai:** service memuat permintaan masuk/keluar, membuat permintaan, menangani terima/tolak/batal/selesai, dan menyimpan rating. UI menunggu hasil Supabase dan menampilkan kegagalan/partial failure.
- **Verifikasi live tersisa:** uji siklus dua akun, detail pertemuan, konsistensi setelah reload, dan penolakan akses akun ketiga.

**Selesai jika:** kedua akun melihat status yang sama setelah memuat ulang aplikasi, dan peserta yang tidak terkait tidak dapat membaca atau mengubah swap maupun detail pertemuan.

### P0 — Menghubungkan profil pengguna

- **Implementasi kode selesai:** `useProfile` memuat profil berdasarkan sesi aktif; layar profil menyimpan data profil dan skill ke Supabase, serta menyediakan coba lagi saat gagal.
- **Verifikasi live tersisa:** uji baca/tulis profil dan skill menggunakan akun terautentikasi setelah schema/RLS diterapkan.

**Selesai jika:** perubahan profil tetap ada setelah keluar/masuk kembali dan pengguna tidak dapat mengubah profil pengguna lain.

### P1 — Penguatan dan penyelesaian

- Uji penyimpanan profil/skill termasuk kondisi gagal saat menyimpan dan pemulihan setelah partial failure.
- Uji rating hanya untuk swap yang sudah selesai dan sesuai kebijakan RLS; query dan UI sudah terhubung, tetapi alur live belum diverifikasi.
- Periksa state loading/error, aksesibilitas kontrol, dan konsistensi tampilan Android/iOS.

**Batas Sprint 2:** chat real-time, notifikasi, kalender, penghapusan akun, dan tampilan rating publik belum termasuk dalam sprint ini. Implementasi chat, notifikasi in-app, kalender, dan ringkasan rating tersedia pada [panduan Sprint 3](./sprint-03-chat-calendar-notifications-ratings.md); penerapan backend dan pengujian live tetap diperlukan.

## Kriteria penerimaan Sprint

1. Schema dan RLS diterapkan pada proyek development, dan tidak ada secret selain anon key yang memang publik di aplikasi atau repository.
2. Akun A dapat menemukan akun B yang discoverable dan mengirim permintaan; akun B dapat melihat lalu menerima atau menolak.
3. Penerimaan swap menyimpan mode serta detail pertemuan yang valid; permintaan pending dapat dibatalkan dan swap yang diterima dapat diselesaikan.
4. Status tetap konsisten setelah aplikasi dimuat ulang atau pengguna masuk kembali.
5. Akun ketiga tidak dapat membaca/mengubah permintaan, detail pertemuan, atau profil privat; email autentikasi tidak ditampilkan di Discover.
6. Kegagalan jaringan/backend tidak menghasilkan pesan sukses palsu; layar tetap menyediakan feedback dan pemulihan yang sesuai.
7. Regresi autentikasi, logout, dan penghapusan sesi dari Sprint 1 tetap lolos.
8. `npm run lint`, `npm run typecheck`, dan ekspor Expo untuk platform yang ditargetkan berhasil; pengujian langsung dicatat berdasarkan hasil perangkat nyata.

## Risiko dan dependensi

- Penerapan database dan uji lintas akun membutuhkan akses ke proyek Supabase development.
- Kesalahan RLS dapat membocorkan profil atau detail pertemuan; lakukan pengujian dengan dua peserta dan satu akun yang tidak terkait.
- Perubahan ID dari number ke UUID dapat berdampak pada pencarian mahasiswa dan daftar swap; migrasikan tipe di satu alur penuh.
- Pengujian end-to-end live belum dapat dinyatakan selesai tanpa konfigurasi `.env` dan hasil observasi pada proyek Supabase.

## Setup Supabase

1. Create a Supabase project and open **Project Settings → API**.
2. Copy the project URL and public client key into a local `.env` file at the repository root. Use `.env.example` as the template. The key may be a Supabase publishable key (`sb_publishable_...`) or a legacy anon key.
3. Never put a `service_role` key in the app, a `EXPO_PUBLIC_` variable, or source control. The anon key is public by design; database access must be restricted by RLS.
4. In the Supabase SQL Editor, review and run `supabase/schema.sql`, then review and run `supabase/policies.sql`. These files have not been run against a project by this app workflow.
5. In **Authentication → Providers → Email**, choose whether email confirmation is required. With confirmation enabled, users must confirm before signing in. Registration always returns to login.
6. Restart Expo after changing `.env` with `npx expo start --clear`.

Password recovery currently sends Supabase's standard recovery email. Configure the email template and an app deep-link/redirect allowlist before relying on a password-reset link inside the app; the redirect flow is not yet implemented.

## Data dan otorisasi saat ini

Email dan kredensial tetap dikelola Supabase Auth. Aplikasi memakai sesi pengguna untuk membaca/menyimpan profil dan skill miliknya, menampilkan profil discoverable tanpa email Auth, serta mengakses swap/rating peserta melalui layanan Supabase. Kode menangani loading dan error, tetapi perlindungan data tetap bergantung pada schema dan RLS yang diterapkan. Verifikasi tabel, policy, trigger, dan akses lintas pengguna di Supabase SQL Editor dengan akun terautentikasi; checklist manual di bawah belum diisi dan bukan klaim hasil uji.

## Manual security acceptance checklist

Run on a development build or Expo Go with the SQL applied and `.env` configured. Fill **Actual result** and **Pass/Fail** with observed results; do not write tokens, passwords, or private profile data into logs or screenshots.

| # | Scenario | Expected result | Actual result | Pass/Fail |
|---|---|---|---|---|
| a | Register with valid email/password | Account is created; app stays signed out and returns to login; confirmation guidance matches Supabase setting |  |  |
| b | Register with malformed email | Inline validation; no auth request |  |  |
| c | Register with weak/common password | Inline validation; no auth request |  |  |
| d | Register with mismatched confirmation | Inline validation; no auth request |  |  |
| e | Login with valid credentials | Authenticated tabs open |  |  |
| f | Login with invalid email/password | Same generic “Email atau kata sandi salah.” message |  |  |
| g | Repeat login until rate limited | Friendly retry message; no raw backend details |  |  |
| h | Request password reset | Neutral confirmation message; no account-existence disclosure |  |  |
| i | Force-close and reopen after login | Session is restored and tabs open |  |  |
| j | Inspect storage | AsyncStorage contains only encrypted session; encryption key is in SecureStore |  |  |
| k | Log out, then inspect storage | Returns to login; encrypted session and key are removed |  |  |
| l | Reopen after logout | Login screen appears; private profile is not shown |  |  |
| m | Attempt unauthenticated profile query | Denied by RLS |  |  |
| n | Attempt reading/updating another user's profile or skills | RLS denies private reads/writes; discoverable profile reads only expose profile fields, never auth email |  |  |
| o | Change email/password in app client payload | RLS and Supabase Auth remain the source of truth; app cannot elevate privileges |  |  |
| p | Check repository and app config for secrets | No real URL/key credentials beyond the intentionally public anon key; no service-role key |  |  |

## Known boundaries

- Auth is connected to the configured Supabase project; live registration/login with test accounts has not been performed in this audit.
- Profile, Discover, swap, and rating flows are connected in client code, but no authenticated end-to-end test has verified them against the live project.
- The database schema and RLS deployment state, email confirmation behavior, and authenticated cross-user access have not been verified; successful static export does not verify backend behavior.
- The recovery email request is wired, but reset deep-link handling is pending.
- Encryption protects the persisted session at rest on normal devices; a compromised/rooted device remains outside the app's security boundary.
