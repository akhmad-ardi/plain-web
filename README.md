# Plain Web

Antarmuka frontend SPA untuk **Plain** (Kanban task manager) yang dibangun dengan **Vite**, **React 19 + React Compiler**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, **TanStack Query**, **dnd-kit**, dan **Zod v4** menggunakan **Bun**.

> **Kontrak & Validasi Klien:** Seluruh tipe domain, validasi *runtime* Zod v4, dan kontrak 14 endpoint (`/api/v1`) didefinisikan di [`src/lib/schemas/`](src/lib/schemas/) serta [`src/lib/contracts.ts`](src/lib/contracts.ts), dengan adapter HTTP nyata di [`src/lib/api/http-client.ts`](src/lib/api/http-client.ts).

---

## Tech Stack

- **Runtime & Build:** Bun, Vite `8`, TypeScript (strict), React `19` + React Compiler (`babel-plugin-react-compiler`)
- **UI & Styling:** Tailwind CSS `v4` (CSS variables Light/Dark), shadcn/ui (`@base-ui/react`), Lucide Icons, `@dnd-kit` (Pointer + Keyboard sensors)
- **State, Routing & Validasi:** TanStack Query `v5`, React Router `v8`, Zod `v4` (*runtime boundary* untuk request, response, dan error)
- **Pengujian & Linter:** Vitest, Testing Library (`jsdom`), Oxlint

---

## Struktur Direktori

```text
web/
├── .env.example              # Template variabel environment frontend
├── vite.config.ts            # Konfigurasi Vite + dev proxy (/api -> backend)
├── vitest.config.ts          # Konfigurasi unit & component test Vitest
└── src/
    ├── app/
    │   ├── layouts/          # AuthLayout & MainLayout (protected route guards)
    │   ├── providers/        # AppProviders, AuthProvider, ThemeProvider, QueryClient
    │   └── routes/           # AppRoutes, RootRedirect, SessionBootstrapFallback
    ├── components/
    │   └── ui/               # Primitif shadcn/ui berbasis token CSS variables
    ├── features/
    │   ├── auth/             # Halaman /login & /register + validasi form Zod
    │   ├── board/            # KanbanBoard, kolom, kartu tugas, dnd-kit & optimistic move
    │   └── projects/         # Navigasi sidebar proyek, tambah/ubah/hapus proyek
    ├── hooks/                # Custom hooks (useIsMobile)
    ├── lib/
    │   ├── api/              # HttpPlainApiClient (14 endpoint + single-flight 401 refresh)
    │   ├── mock/             # MockPlainApiClient untuk pengujian terisolasi
    │   └── schemas/          # Schema Zod v4 (auth, project, task, api-error, theme)
    └── test/                 # Setup Vitest & smoke test
    # Setiap modul di atas memiliki subfolder test/ untuk unit & component test
```

---

## Konfigurasi Environment & Dev Proxy

Salin template environment bila ingin menyesuaikan target API:

```bash
cp .env.example .env
```

| Variabel | Wajib | Default | Keterangan |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Tidak | `/api/v1` | Base URL API. Default memakai *same-origin* Vite dev proxy agar cookie `httpOnly` (`SameSite=Lax`) bekerja konsisten di lokal |
| `VITE_API_PROXY_TARGET` | Tidak | `http://localhost:8080` | Target backend Go lokal untuk proxy `/api/*` saat menjalankan `bun run dev` |

---

## Menjalankan Secara Lokal

Pastikan backend API Plain sudah berjalan di `http://localhost:8080` (dapat disesuaikan lewat `VITE_API_PROXY_TARGET`), lalu jalankan:

```bash
# Instal dependensi
bun install

# Jalankan dev server (http://localhost:5173)
bun run dev
```

### Keamanan Sesi

- **Access Token JWT (15 menit)** disimpan hanya di memori `HttpPlainApiClient` (tidak pernah ditulis ke `localStorage`, `sessionStorage`, atau cookie JS).
- **Refresh Token (7 hari)** dikelola melalui cookie `httpOnly` `plain_refresh_token` (`credentials: "include"`).
- Reload halaman memulihkan sesi otomatis lewat `POST /api/v1/auth/refresh`, dan kegagalan `401` paralel pada endpoint terproteksi dideduplikasi lewat *single-flight refresh queue*.

---

## Pengujian & Quality Gate

```bash
# TypeScript check
bun run typecheck

# Linter (Oxlint)
bun run lint

# Unit & component test (Vitest)
bun run test

# Mode watch saat pengembangan
bun run test:watch

# Build produksi & preview lokal
bun run build
bun run preview
```
