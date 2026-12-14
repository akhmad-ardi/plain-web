import type { Project, Task, User } from "@/lib/contracts";
import { POSITION_STEP } from "@/lib/position";

export const DEFAULT_MOCK_USER_ID = "11111111-1111-4111-8111-111111111111";
export const DEFAULT_MOCK_EMAIL = "ardi@plain.app";
export const DEFAULT_MOCK_PASSWORD = "plain1234";

export const SEED_USER: User = {
  id: DEFAULT_MOCK_USER_ID,
  email: DEFAULT_MOCK_EMAIL,
  created_at: "2026-12-01T08:00:00Z",
};

const PROJECT_BETA_ID = "22222222-2222-4222-8222-222222222201";
const PROJECT_CLIENT_ID = "22222222-2222-4222-8222-222222222202";
const PROJECT_INTERNAL_ID = "22222222-2222-4222-8222-222222222203";
const PROJECT_Q1_ID = "22222222-2222-4222-8222-222222222204";

export interface MockBoardSnapshot {
  projects: Project[];
  tasks: Task[];
}

export function createSeedBoardSnapshot(): MockBoardSnapshot {
  const projects: Project[] = [
    {
      id: PROJECT_BETA_ID,
      owner_id: DEFAULT_MOCK_USER_ID,
      name: "Peluncuran Beta",
      task_count: 11,
      created_at: "2026-12-02T09:15:00Z",
    },
    {
      id: PROJECT_CLIENT_ID,
      owner_id: DEFAULT_MOCK_USER_ID,
      name: "Website Klien A",
      task_count: 7,
      created_at: "2026-12-03T10:00:00Z",
    },
    {
      id: PROJECT_INTERNAL_ID,
      owner_id: DEFAULT_MOCK_USER_ID,
      name: "Aplikasi Internal",
      task_count: 5,
      created_at: "2026-12-04T11:30:00Z",
    },
    {
      id: PROJECT_Q1_ID,
      owner_id: DEFAULT_MOCK_USER_ID,
      name: "Rencana Q1",
      task_count: 0,
      created_at: "2026-12-05T14:00:00Z",
    },
  ];

  const tasks: Task[] = [
    // Peluncuran Beta — 11 tugas (3 todo, 2 doing, 6 done)
    {
      id: "33333333-3333-4333-8333-333333330101",
      project_id: PROJECT_BETA_ID,
      title: "Tambahkan sensor keyboard untuk memindahkan kartu tanpa mouse",
      status: "todo",
      priority: "high",
      position: POSITION_STEP,
      created_at: "2026-12-02T09:20:00Z",
      updated_at: "2026-12-02T09:20:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330102",
      project_id: PROJECT_BETA_ID,
      title:
        "Audit seluruh pesan galat validasi form dan kegagalan optimistic update agar memakai Bahasa Indonesia yang spesifik, singkat, Sentence case, serta bebas tanda seru di setiap kondisi antarmuka",
      status: "todo",
      priority: "medium",
      position: POSITION_STEP * 2,
      created_at: "2026-12-02T09:25:00Z",
      updated_at: "2026-12-02T09:25:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330103",
      project_id: PROJECT_BETA_ID,
      title: "Siapkan skenario uji end-to-end alur registrasi hingga pindah kartu",
      status: "todo",
      priority: "low",
      position: POSITION_STEP * 3,
      created_at: "2026-12-02T09:30:00Z",
      updated_at: "2026-12-02T09:30:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330104",
      project_id: PROJECT_BETA_ID,
      title: "Susun struktur folder frontend React dan konfigurasi Tailwind",
      status: "doing",
      priority: "medium",
      position: POSITION_STEP,
      created_at: "2026-12-02T10:00:00Z",
      updated_at: "2026-12-02T11:00:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330105",
      project_id: PROJECT_BETA_ID,
      title: "Implementasi optimistic update dan rollback saat drag gagal",
      status: "doing",
      priority: "high",
      position: POSITION_STEP * 2,
      created_at: "2026-12-02T10:15:00Z",
      updated_at: "2026-12-02T11:15:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330106",
      project_id: PROJECT_BETA_ID,
      title: "Kunci kontrak REST API untuk 14 endpoint utama",
      status: "done",
      priority: "high",
      position: POSITION_STEP,
      created_at: "2026-12-02T08:00:00Z",
      updated_at: "2026-12-02T08:30:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330107",
      project_id: PROJECT_BETA_ID,
      title: "Finalisasi 10 token warna Light dan Dark pada DESIGN.md",
      status: "done",
      priority: "medium",
      position: POSITION_STEP * 2,
      created_at: "2026-12-02T08:05:00Z",
      updated_at: "2026-12-02T08:35:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330108",
      project_id: PROJECT_BETA_ID,
      title: "Pasang font Figtree lokal dan matikan animasi saat reduced motion",
      status: "done",
      priority: "low",
      position: POSITION_STEP * 3,
      created_at: "2026-12-02T08:10:00Z",
      updated_at: "2026-12-02T08:40:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330109",
      project_id: PROJECT_BETA_ID,
      title: "Verifikasi kontras teks minimal WCAG AA pada tema gelap",
      status: "done",
      priority: "medium",
      position: POSITION_STEP * 4,
      created_at: "2026-12-02T08:15:00Z",
      updated_at: "2026-12-02T08:45:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330110",
      project_id: PROJECT_BETA_ID,
      title: "Siapkan data awal proyek dan tugas realistis Bahasa Indonesia",
      status: "done",
      priority: "low",
      position: POSITION_STEP * 5,
      created_at: "2026-12-02T08:20:00Z",
      updated_at: "2026-12-02T08:50:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330111",
      project_id: PROJECT_BETA_ID,
      title: "Aktifkan mode ketat TypeScript dan aturan anti any di linter",
      status: "done",
      priority: "high",
      position: POSITION_STEP * 6,
      created_at: "2026-12-02T08:25:00Z",
      updated_at: "2026-12-02T08:55:00Z",
    },

    // Website Klien A — 7 tugas (3 todo, 2 doing, 2 done)
    {
      id: "33333333-3333-4333-8333-333333330201",
      project_id: PROJECT_CLIENT_ID,
      title: "Rapikan salinan halaman beranda sesuai panduan nada merek klien",
      status: "todo",
      priority: "medium",
      position: POSITION_STEP,
      created_at: "2026-12-03T10:10:00Z",
      updated_at: "2026-12-03T10:10:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330202",
      project_id: PROJECT_CLIENT_ID,
      title: "Kompres aset gambar studi kasus ke format WebP",
      status: "todo",
      priority: "low",
      position: POSITION_STEP * 2,
      created_at: "2026-12-03T10:15:00Z",
      updated_at: "2026-12-03T10:15:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330203",
      project_id: PROJECT_CLIENT_ID,
      title: "Siapkan domain staging untuk tinjauan mingguan klien",
      status: "todo",
      priority: "high",
      position: POSITION_STEP * 3,
      created_at: "2026-12-03T10:20:00Z",
      updated_at: "2026-12-03T10:20:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330204",
      project_id: PROJECT_CLIENT_ID,
      title: "Bangun formulir kontak dengan validasi input di sisi klien",
      status: "doing",
      priority: "high",
      position: POSITION_STEP,
      created_at: "2026-12-03T10:25:00Z",
      updated_at: "2026-12-03T10:25:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330205",
      project_id: PROJECT_CLIENT_ID,
      title: "Sesuaikan tata letak navigasi untuk layar ponsel 390px",
      status: "doing",
      priority: "medium",
      position: POSITION_STEP * 2,
      created_at: "2026-12-03T10:30:00Z",
      updated_at: "2026-12-03T10:30:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330206",
      project_id: PROJECT_CLIENT_ID,
      title: "Setujui wireframe halaman layanan dan harga bersama klien",
      status: "done",
      priority: "high",
      position: POSITION_STEP,
      created_at: "2026-12-03T09:00:00Z",
      updated_at: "2026-12-03T09:30:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330207",
      project_id: PROJECT_CLIENT_ID,
      title: "Kumpulkan materi logo dan palet warna resmi dari tim klien",
      status: "done",
      priority: "low",
      position: POSITION_STEP * 2,
      created_at: "2026-12-03T09:10:00Z",
      updated_at: "2026-12-03T09:40:00Z",
    },

    // Aplikasi Internal — 5 tugas (2 todo, 2 doing, 1 done)
    {
      id: "33333333-3333-4333-8333-333333330301",
      project_id: PROJECT_INTERNAL_ID,
      title: "Tambahkan ekspor CSV ringkasan inventaris bulanan",
      status: "todo",
      priority: "low",
      position: POSITION_STEP,
      created_at: "2026-12-04T11:35:00Z",
      updated_at: "2026-12-04T11:35:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330302",
      project_id: PROJECT_INTERNAL_ID,
      title: "Batasi akses halaman pengaturan hanya untuk admin operasional",
      status: "todo",
      priority: "high",
      position: POSITION_STEP * 2,
      created_at: "2026-12-04T11:40:00Z",
      updated_at: "2026-12-04T11:40:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330303",
      project_id: PROJECT_INTERNAL_ID,
      title: "Perbaiki pencarian nama barang agar tidak sensitif huruf besar",
      status: "doing",
      priority: "medium",
      position: POSITION_STEP,
      created_at: "2026-12-04T11:45:00Z",
      updated_at: "2026-12-04T11:45:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330304",
      project_id: PROJECT_INTERNAL_ID,
      title: "Uji alur pencatatan barang keluar di perangkat tablet gudang",
      status: "doing",
      priority: "high",
      position: POSITION_STEP * 2,
      created_at: "2026-12-04T11:50:00Z",
      updated_at: "2026-12-04T11:50:00Z",
    },
    {
      id: "33333333-3333-4333-8333-333333330305",
      project_id: PROJECT_INTERNAL_ID,
      title: "Migrasikan daftar vendor lama dari spreadsheet ke tabel baru",
      status: "done",
      priority: "medium",
      position: POSITION_STEP,
      created_at: "2026-12-04T10:00:00Z",
      updated_at: "2026-12-04T11:00:00Z",
    },
  ];

  return { projects, tasks };
}
