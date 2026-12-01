# SkillSwap 🔄

Tukar Keahlian Mahasiswa

SkillSwap adalah aplikasi mobile peer-to-peer skill exchange berbasis **Expo (React Native)** dan **Supabase**. Aplikasi ini memungkinkan mahasiswa saling bertukar keahlian tanpa biaya (misal: bertukar skill pemrograman dengan fotografi, bahasa asing dengan desain grafis).

---

## 🛠️ Tech Stack

- **Framework:** [Expo SDK 58](https://docs.expo.dev/) (React Native 0.88, React 19)
- **Routing:** [Expo Router v58](https://docs.expo.dev/router/introduction/) (File-based navigation)
- **Backend & Auth:** [Supabase](https://supabase.com/) (`@supabase/supabase-js`)
- **Secure Storage:** `expo-secure-store` dengan fallback AES encryption
- **Icons & Graphics:** `react-native-svg`
- **Language:** TypeScript 6 (Strict Type Checking)
- **State Management:** Modular React Contexts (`AuthContext`, `SwapContext`, `UIContext`)

---

## 📂 Struktur Proyek

```
src/
├── app/                  # Route-only: file navigasi Expo Router
│   ├── _layout.tsx       # Root layout & providers
│   ├── index.tsx         # Splash / route switcher
│   ├── auth.tsx          # Halaman auth
│   ├── login.tsx         # Halaman login
│   ├── register.tsx      # Halaman register
│   └── (tabs)/           # Tab bottom navigation
│       ├── _layout.tsx   # Konfigurasi tab bar
│       ├── index.tsx     # Route Home -> HomeScreen
│       ├── discover.tsx  # Route Discover -> DiscoverScreen
│       ├── swaps.tsx     # Route Swaps -> SwapsScreen
│       └── profile.tsx   # Route Profile -> ProfileScreen
│
├── screens/              # Implementasi layar UI sesungguhnya
│   ├── HomeScreen.tsx
│   ├── DiscoverScreen.tsx
│   ├── SwapsScreen.tsx
│   └── ProfileScreen.tsx
│
├── components/           # Komponen UI modular
│   ├── ui/               # Atomik & reusable (PageHeader, ScreenLayout, IconButton, EmptyState)
│   ├── swap/             # Komponen domain swap (StudentCard, ProfileSheet, SwapCard)
│   ├── profile/          # Komponen sub-fitur profil (ProfileHeroCard, SkillPicker, EditorActions)
│   ├── notifications/    # Komponen panel notifikasi
│   └── ...
│
├── context/              # Modular React Contexts (Auth, Swap, UI)
├── hooks/                # Custom hooks (useProfile, useSwapActions, useNotifications)
├── services/             # Integrasi Supabase, auth, profil, dan swap service
├── constants/            # Design tokens (theme), types, dan katalog data
│   └── mock/             # Data mock terisolasi
└── utils/                # Helper validasi dan format tanggal
```

---

## 🚀 Memulai Pengembangan

### 1. Prasyarat
- [Node.js](https://nodejs.org/) (versi LTS terbaru)
- Aplikasi [Expo Go](https://expo.dev/go) di perangkat mobile, atau emulator Android/iOS

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Konfigurasi Environment Variables
Salin file `.env.example` menjadi `.env` dan masukkan konfigurasi Supabase Anda:
```bash
cp .env.example .env
```

Isi variabel berikut di `.env`:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Menjalankan Aplikasi
```bash
# Jalankan Expo dev server
npm start

# Atau jalankan langsung untuk platform tertentu:
npm run android   # Android
npm run ios       # iOS
npm run web       # Web
```

### 5. Linting & Typecheck
```bash
# Typecheck TypeScript
npm run typecheck

# Linting ESLint
npm run lint
```

---

## Week 1

### Ringkasan

- Membangun aplikasi mobile SkillSwap dengan Expo, React Native, TypeScript, dan Expo Router.
- Menambahkan layar autentikasi, Home, Discover, Swaps, dan Profile dengan komponen yang dapat digunakan kembali.
- Menyesuaikan layout agar tetap terbaca pada layar kecil dan membatasi lebar tampilan pada layar besar.
- Memperbaiki keterbacaan teks, kontras warna, label aksesibilitas, dan target sentuh minimum 44 px pada kontrol utama.

### Validasi

Pemeriksaan berikut berhasil dijalankan:

```bash
npm run lint
npm run typecheck
npx expo export --platform web
npx expo export --platform android
```

Preview web pada lebar 320 px dan 768 px tidak menunjukkan horizontal overflow. Pengujian langsung di Expo Go atau perangkat fisik masih perlu dilakukan.

### Push ke branch Week 1

Nama branch:

```text
waode-sinta-nur-dzakiyyah
```

Pesan commit yang disarankan:

```text
Week1: UI mobile, responsif, dan aksesibilitas
```

Jalankan dari root repository. Jika branch belum ada, buat dengan `git switch -c`; jika sudah ada, gunakan `git switch`:

```bash
git switch -c waode-sinta-nur-dzakiyyah
git status --short
git add .
git diff --cached --stat
git diff --cached
git commit -m "Week1: UI mobile, responsif, dan aksesibilitas"
```

Periksa hasil `git diff --cached` sebelum commit dan pastikan tidak ada file rahasia. File `.env` diabaikan oleh Git; jangan paksa menambahkannya.

Remote belum dikonfigurasi pada repository ini. Jika repository GitHub belum terdaftar sebagai `origin`, tambahkan URL repository Anda:

```bash
git remote add origin https://github.com/<username>/<repository>.git
```

Lalu push branch dan atur upstream:

```bash
git push -u origin waode-sinta-nur-dzakiyyah
```
