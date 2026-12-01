# Design Spec: Skill Swap Rating & Completion Feature

## 1. Overview
Fitur pemberian rating setelah melakukan skill swap memungkinkan pengguna untuk:
1. Menyelesaikan sesi skill swap yang berstatus `Accepted`.
2. Memberikan evaluasi dan rating (1-5 Bintang) beserta umpan balik teks dan tag kesan positif.
3. Melihat riwayat swap yang telah selesai di tab `Completed`, lengkap dengan ulasan bintang yang diberikan.
4. Memberikan atau mengedit rating di kemudian hari jika belum sempat dirating saat swap diselesaikan.

## 2. Data Types
```typescript
export type SwapRequest = {
  id: number;
  studentId: number;
  direction: 'incoming' | 'outgoing';
  give: string;
  get: string;
  status: 'Pending' | 'Accepted' | 'Declined' | 'Completed';
  date: string;
  meetingMode?: 'Offline' | 'Online';
  meetingDetail?: string;
  rating?: number; // 1 - 5
  review?: string;
  feedbackTags?: string[];
  completedAt?: string;
};
```

## 3. UI/UX Flow
1. **My Swaps Tabs**: `Active` | `Completed` | `Requests`.
2. **Action Button**:
   - Swap `Accepted` memiliki tombol "Selesaikan Swap" yang memicu `RatingModal`.
3. **Rating Modal**:
   - Partner info (Avatar, Nama, skill yang di-swap)
   - Interactive Star Selector (1 - 5 Bintang)
   - Quick Feedback Tags (misal: "Sangat Membantu", "Ramah", "Tepat Waktu", "Penjelasan Jelas")
   - Text review input
   - Tombol "Kirim Rating & Selesai" & "Selesaikan Dulu (Rating Nanti)"
4. **Completed Card View**:
   - Menampilkan badge "Completed"
   - Jika memiliki rating: menampilkan nilai bintang (⭐ 5.0), ulasan, dan tag feedback.
   - Jika belum: menampilkan tombol "Beri Rating".
