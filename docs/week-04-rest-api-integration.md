# Week 4 — REST API dan integrasi data

## Arsitektur client-server

Aplikasi Expo/React Native adalah client. Client memakai `@supabase/supabase-js` untuk mengirim request HTTPS ke Supabase Auth dan REST API (PostgREST). Supabase SDK menggunakan Fetch untuk transport HTTP, mengelola session/token, mengurai JSON response, dan mengembalikan error sebagai nilai `error`. Row Level Security (RLS) tetap menjadi batas otorisasi di server; anon/publishable key bukan pengganti kebijakan RLS.

Alur data:

```text
Screen → AppContext/hook → service → Supabase SDK → REST API → PostgreSQL + RLS
Screen ← model UI ← pemetaan DTO ← JSON response ← Supabase SDK
```

Jangan menambahkan `service_role` key atau mengirimkannya dari aplikasi mobile.

## Endpoint, metode, request, dan response

Endpoint di bawah adalah endpoint PostgREST yang dipanggil oleh SDK. Nama tabel dan bentuk query menjadi path/filter REST pada request HTTP.

| Fitur | Endpoint | Metode | Request utama | Penggunaan |
|---|---|---|---|---|
| Discover | `/rest/v1/profiles` | GET | Filter `is_discoverable=true`, kecualikan ID pengguna aktif, pilih kolom profil publik | `discoveryService.listDiscoverableStudents` |
| Skill profil Discover | `/rest/v1/profile_skills` | GET | Filter `user_id` berdasarkan profil hasil Discover | Data skill mahasiswa |
| Baca profil sendiri | `/rest/v1/profiles` dan `/rest/v1/profile_skills` | GET | Filter berdasarkan ID dari session Supabase | `profileService.getMyProfile` |
| Simpan profil | `/rest/v1/profiles` dan `/rest/v1/profile_skills` | PATCH, DELETE, POST | Perbarui kolom profil; ganti daftar skill | `profileService.saveMyProfile` |
| Daftar swap | `/rest/v1/swaps` | GET | Filter `requester_id` atau `recipient_id` pengguna | `swapService.listMySwaps` |
| Ajukan swap | `/rest/v1/swaps` | POST | JSON `recipient_id`, `skill_offered`, `skill_requested` | `swapService.createRequest` |
| Jawab/batalkan/selesaikan swap | `/rest/v1/swaps` | PATCH | Filter ID, status lama, dan peserta; kirim kolom status/jadwal | `swapService` |
| Rating | `/rest/v1/ratings` | GET, POST, PATCH | Baca rating sendiri atau kirim rating untuk swap selesai | `swapService.saveRating` |
| Ringkasan rating publik | `/rest/v1/rpc/get_public_rating_summaries` | POST | JSON `{ "profile_ids": ["<uuid>"] }` | `ratingService` |
| Pesan chat | `/rest/v1/swap_messages` | GET, POST | Baca berdasarkan swap atau kirim `{ "swap_id", "sender_id", "body" }` | `chatService`; akses realtime berlangganan terpisah |
| Notifikasi | `/rest/v1/notifications` | GET, PATCH | Baca notifikasi pengguna atau set `read_at` | `notificationService` |

SDK mengatur base URL, header autentikasi, encoding filter, parsing JSON, dan penanganan error HTTP. Request perubahan data harus tetap memeriksa `error`; jangan menampilkan status berhasil jika request gagal atau tidak mengubah row.

## JSON, DTO, dan data mapping

DTO adalah bentuk data database/API, bukan bentuk yang langsung dipakai komponen UI. Service mendefinisikan row seperti `ProfileRow`, `SkillRow`, dan `SwapRow`, lalu mengubahnya menjadi model aplikasi:

- `discoveryService`: `ProfileRow` + `SkillRow` + ringkasan rating → `Student`.
- `profileService`: profil dan daftar skill → `UserProfile`.
- `swapService`: `SwapRow` serta profil pasangan → `SwapRequest` dan `Student`.
- `ratingService`: response RPC → `{ average, count }`; isi ulasan tidak dikirim oleh RPC publik.

Contoh response row Discover (dipersingkat):

```json
{
  "id": "00000000-0000-0000-0000-000000000001",
  "full_name": "Ayu",
  "major": "Informatika",
  "academic_year": "2025",
  "avatar_url": null,
  "availability": "Akhir pekan",
  "bio": "Belajar desain"
}
```

Setelah pemetaan, UI menerima model `Student` dengan `name`, `major`, `year`, `teaches`, `learns`, dan `match`; UI tidak perlu mengetahui nama kolom database.

## UI dinamis dan status request

Layar Discover dan Swaps mengambil data dari service, bukan fixture contoh. `AppContext` menyimpan hasil untuk layar, sedangkan layar menampilkan loading, error dengan aksi coba lagi, data, atau empty state. Gunakan pola ini untuk endpoint baru dan jangan menaruh query Supabase langsung di komponen presentasi.

## Pengujian Week 4 di Expo Go

Prasyarat: `.env` berisi `EXPO_PUBLIC_SUPABASE_URL` dan publishable/anon key, migrasi schema serta RLS Sprint 2/3 sudah diterapkan, dan tersedia akun uji.

1. Jalankan `npm run typecheck` dan `npm run lint`.
2. Jalankan `npx expo start -c`, buka Expo Go, lalu scan QR dari perangkat yang dapat mengakses server development.
3. Login dan periksa Discover: data berasal dari profil discoverable; uji pencarian/filter, loading, empty, dan retry setelah jaringan terputus.
4. Dengan dua akun uji, kirim swap pada akun pertama; terima/tolak pada akun kedua; periksa status setelah aplikasi dimuat ulang.
5. Periksa profil tersimpan setelah logout/login, dan pastikan akun ketiga tidak dapat membaca data privat peserta.
6. Untuk Sprint 3, uji chat, notifikasi, dan ringkasan rating sesuai kebijakan RLS. Tambah event kalender native memerlukan development build; bagian kalender tidak didukung Expo Go.

Build atau uji UI lokal tidak membuktikan bahwa migrasi/RLS sudah diterapkan pada proyek Supabase live. Catat hasil uji perangkat dan environment yang dipakai sebelum menandai sprint siap.
