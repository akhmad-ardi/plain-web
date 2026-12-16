import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "@/app/providers/app-providers";
import { shouldRetryQuery } from "@/app/providers/query-client";
import { AppRoutes } from "@/app/routes/app-routes";
import { HttpPlainApiClient } from "@/lib/api/http-client";
import type { Project, User } from "@/lib/contracts";
import { PlainApiError } from "@/lib/schemas/api-error";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const PROJECT_ID = "22222222-2222-4222-8222-222222222201";

const SAMPLE_USER: User = {
  id: USER_ID,
  email: "ardi@plain.app",
  created_at: "2026-12-01T08:00:00Z",
};

const SAMPLE_PROJECT: Project = {
  id: PROJECT_ID,
  owner_id: USER_ID,
  name: "Peluncuran Beta",
  task_count: 0,
  created_at: "2026-12-02T09:15:00Z",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function createDeferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
} {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe("AuthProvider, Session Bootstrap & Query Retry Policy", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("menampilkan fallback tenang saat bootstrapping lalu memulihkan sesi ketika refresh() berhasil", async () => {
    const refreshDeferred = createDeferred<Response>();

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url === "/api/v1/auth/refresh") {
        return refreshDeferred.promise;
      }
      if (url === "/api/v1/projects") {
        return jsonResponse({ projects: [SAMPLE_PROJECT] });
      }
      if (url === `/api/v1/projects/${PROJECT_ID}/tasks`) {
        return jsonResponse({ tasks: [] });
      }
      return jsonResponse({ error: { code: "not_found", message: "Tidak ada" } }, 404);
    });

    const client = new HttpPlainApiClient({ fetchFn: fetchMock });

    render(
      <AppProviders client={client}>
        <MemoryRouter initialEntries={[`/projects/${PROJECT_ID}`]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    // Selama bootstrap berlangsung, tampilkan indikator muat tenang tanpa flash redirect ke /login
    expect(screen.getByRole("status", { name: "Memeriksa sesi" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Masuk ke Plain" })).not.toBeInTheDocument();

    refreshDeferred.resolve(
      jsonResponse({
        access_token: "jwt-bootstrap",
        expires_in: 900,
        user: SAMPLE_USER,
      }),
    );

    expect(
      await screen.findByRole("heading", { name: "Peluncuran Beta" }),
    ).toBeInTheDocument();
    expect(client.getAccessToken()).toBe("jwt-bootstrap");
  });

  it("mengarahkan bersih ke /login tanpa alert error dan menyembunyikan akun demo saat bootstrap refresh() gagal 401", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse(
        { error: { code: "unauthorized", message: "Sesi telah berakhir. Silakan masuk kembali." } },
        401,
      ),
    );

    const client = new HttpPlainApiClient({ fetchFn: fetchMock });

    render(
      <AppProviders client={client}>
        <MemoryRouter initialEntries={[`/projects/${PROJECT_ID}`]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole("heading", { name: "Masuk ke Plain" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Isi akun demo" })).not.toBeInTheDocument();
  });

  it("membersihkan cache dan mengarahkan ke /login saat sesi berakhir di tengah penggunaan aktif", async () => {
    let allowProjects = true;

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url === "/api/v1/auth/refresh") {
        return jsonResponse(
          { error: { code: "unauthorized", message: "Sesi telah berakhir. Silakan masuk kembali." } },
          401,
        );
      }
      if (url === "/api/v1/projects") {
        if (allowProjects) {
          allowProjects = false;
          return jsonResponse({ projects: [SAMPLE_PROJECT] });
        }
        return jsonResponse(
          { error: { code: "unauthorized", message: "Sesi tidak valid. Silakan masuk kembali." } },
          401,
        );
      }
      if (url === `/api/v1/projects/${PROJECT_ID}/tasks`) {
        return jsonResponse(
          { error: { code: "unauthorized", message: "Sesi tidak valid. Silakan masuk kembali." } },
          401,
        );
      }
      return jsonResponse({ error: { code: "internal_error", message: "Error" } }, 500);
    });

    const client = new HttpPlainApiClient({ fetchFn: fetchMock });
    client.setAccessToken("jwt-aktif");

    render(
      <AppProviders client={client} initialUser={SAMPLE_USER}>
        <MemoryRouter initialEntries={[`/projects/${PROJECT_ID}`]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    // Saat tasksQuery menerima 401 lalu refresh() gagal 401, onSessionExpired memicu redirect ke /login
    expect(await screen.findByRole("heading", { name: "Masuk ke Plain" })).toBeInTheDocument();
    expect(client.getAccessToken()).toBeNull();
  });

  it("tetap membersihkan sesi lokal dan mengarahkan ke /login saat logout() gagal jaringan", async () => {
    const user = userEvent.setup();

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url === "/api/v1/projects") {
        return jsonResponse({ projects: [SAMPLE_PROJECT] });
      }
      if (url === `/api/v1/projects/${PROJECT_ID}/tasks`) {
        return jsonResponse({ tasks: [] });
      }
      if (url === "/api/v1/auth/logout") {
        throw new TypeError("Network failure");
      }
      return jsonResponse({ error: { code: "internal_error", message: "Error" } }, 500);
    });

    const client = new HttpPlainApiClient({ fetchFn: fetchMock });
    client.setAccessToken("jwt-aktif");

    render(
      <AppProviders client={client} initialUser={SAMPLE_USER}>
        <MemoryRouter initialEntries={[`/projects/${PROJECT_ID}`]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(
      await screen.findByRole("heading", { name: "Peluncuran Beta" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Keluar" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Masuk ke Plain" })).toBeInTheDocument();
    });
    expect(client.getAccessToken()).toBeNull();
  });

  it("menolak retry untuk PlainApiError 4xx dan membatasi retry maks 2x untuk 5xx/network error", () => {
    for (const status of [400, 401, 404, 409, 429]) {
      expect(
        shouldRetryQuery(0, new PlainApiError(status, "validation_failed", "Error")),
      ).toBe(false);
    }

    const serverError = new PlainApiError(500, "internal_error", "Server error");
    expect(shouldRetryQuery(0, serverError)).toBe(true);
    expect(shouldRetryQuery(1, serverError)).toBe(true);
    expect(shouldRetryQuery(2, serverError)).toBe(false);

    const networkError = new PlainApiError(0, "internal_error", "Koneksi terputus");
    expect(shouldRetryQuery(0, networkError)).toBe(true);
    expect(shouldRetryQuery(1, networkError)).toBe(true);
    expect(shouldRetryQuery(2, networkError)).toBe(false);
  });
});
