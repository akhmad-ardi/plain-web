import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpPlainApiClient } from "@/lib/api/http-client";
import type { Project, Task, User } from "@/lib/contracts";
import { PlainApiError } from "@/lib/schemas/api-error";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const PROJECT_ID = "22222222-2222-4222-8222-222222222201";
const TASK_ID_1 = "33333333-3333-4333-8333-333333333301";
const TASK_ID_2 = "33333333-3333-4333-8333-333333333302";

const SAMPLE_USER: User = {
  id: USER_ID,
  email: "ardi@plain.app",
  created_at: "2026-12-01T08:00:00Z",
};

const SAMPLE_PROJECT: Project = {
  id: PROJECT_ID,
  owner_id: USER_ID,
  name: "Peluncuran Beta",
  task_count: 1,
  created_at: "2026-12-02T09:15:00Z",
};

const SAMPLE_TASK: Task = {
  id: TASK_ID_1,
  project_id: PROJECT_ID,
  title: "Finalisasi token warna",
  status: "todo",
  priority: "high",
  position: 1024,
  created_at: "2026-12-03T09:00:00Z",
  updated_at: "2026-12-03T09:00:00Z",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function noContentResponse(): Response {
  return new Response(null, { status: 204 });
}

function readHeaders(init?: RequestInit): Headers {
  return new Headers(init?.headers);
}

function readJsonBody(init?: RequestInit): unknown {
  expect(typeof init?.body).toBe("string");
  return JSON.parse(String(init?.body));
}

function createDeferred<T>(): {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function expectPlainError(
  promise: Promise<unknown>,
  expectedStatus: number,
  expectedCode: string,
  expectedMessage?: string,
): Promise<PlainApiError> {
  try {
    await promise;
    throw new Error("Ekspektasi fungsi gagal tetapi malah berhasil");
  } catch (err) {
    expect(err).toBeInstanceOf(PlainApiError);
    if (!(err instanceof PlainApiError)) {
      throw err;
    }
    expect(err.status).toBe(expectedStatus);
    expect(err.code).toBe(expectedCode);
    if (expectedMessage !== undefined) {
      expect(err.message).toBe(expectedMessage);
    }
    return err;
  }
}

describe("HttpPlainApiClient", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("mengimplementasikan seluruh 14 method dengan path, method, header, credentials, dan Zod boundary", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(
          { access_token: "jwt-register", expires_in: 900, user: SAMPLE_USER },
          201,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse({ access_token: "jwt-login", expires_in: 900, user: SAMPLE_USER }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ access_token: "jwt-refresh", expires_in: 900, user: SAMPLE_USER }),
      )
      .mockResolvedValueOnce(jsonResponse({ projects: [SAMPLE_PROJECT] }))
      .mockResolvedValueOnce(jsonResponse({ project: SAMPLE_PROJECT }, 201))
      .mockResolvedValueOnce(
        jsonResponse({ project: { ...SAMPLE_PROJECT, name: "Proyek Baru" } }),
      )
      .mockResolvedValueOnce(noContentResponse())
      .mockResolvedValueOnce(jsonResponse({ tasks: [SAMPLE_TASK] }))
      .mockResolvedValueOnce(jsonResponse({ task: SAMPLE_TASK }, 201))
      .mockResolvedValueOnce(
        jsonResponse({ task: { ...SAMPLE_TASK, priority: "low" } }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          task: { ...SAMPLE_TASK, status: "doing", position: 2048 },
          rebalanced: false,
        }),
      )
      .mockResolvedValueOnce(noContentResponse())
      .mockResolvedValueOnce(jsonResponse({ status: "ok", database: "ok" }))
      .mockResolvedValueOnce(noContentResponse());

    const client = new HttpPlainApiClient({
      baseUrl: "/api/v1/",
      fetchFn: fetchMock,
    });

    // 1. register
    const regRes = await client.register({
      email: "  ARDI@PLAIN.APP ",
      password: "katasandi-aman-123",
    });
    expect(regRes.access_token).toBe("jwt-register");
    expect(client.getAccessToken()).toBe("jwt-register");

    // 2. login
    const loginRes = await client.login({
      email: "ardi@plain.app",
      password: "katasandi-aman-123",
    });
    expect(loginRes.access_token).toBe("jwt-login");
    expect(client.getAccessToken()).toBe("jwt-login");

    // 3. refresh
    const refreshRes = await client.refresh();
    expect(refreshRes.access_token).toBe("jwt-refresh");
    expect(client.getAccessToken()).toBe("jwt-refresh");

    // Pastikan tidak ada token di web storage
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    // 4-7. projects CRUD
    const listedProjects = await client.listProjects();
    expect(listedProjects.projects).toHaveLength(1);
    const createdProject = await client.createProject({ name: "  Peluncuran Beta  " });
    expect(createdProject.project.id).toBe(PROJECT_ID);
    const updatedProject = await client.updateProject(PROJECT_ID, {
      name: "Proyek Baru",
    });
    expect(updatedProject.project.name).toBe("Proyek Baru");
    await client.deleteProject(PROJECT_ID);

    // 8-12. tasks CRUD & move
    const listedTasks = await client.listTasks(PROJECT_ID);
    expect(listedTasks.tasks).toHaveLength(1);
    const createdTask = await client.createTask(PROJECT_ID, {
      title: "Finalisasi token warna",
    });
    expect(createdTask.task.status).toBe("todo");
    const updatedTask = await client.updateTask(TASK_ID_1, { priority: "low" });
    expect(updatedTask.task.priority).toBe("low");
    const movedTask = await client.moveTask(TASK_ID_1, {
      status: "doing",
      after_id: TASK_ID_2,
      before_id: null,
    });
    expect(movedTask.rebalanced).toBe(false);
    await client.deleteTask(TASK_ID_1);

    // 13. healthz
    const health = await client.healthz();
    expect(health).toEqual({ status: "ok", database: "ok" });

    // 14. logout (204 No Content & clears access token)
    await client.logout();
    expect(client.getAccessToken()).toBeNull();

    expect(fetchMock).toHaveBeenCalledTimes(14);

    // Verifikasi detail URL, method, credentials, headers, dan body
    const expectedRequests: Array<{
      url: string;
      method: string;
      hasAuth: boolean;
      hasBody: boolean;
    }> = [
      { url: "/api/v1/auth/register", method: "POST", hasAuth: false, hasBody: true },
      { url: "/api/v1/auth/login", method: "POST", hasAuth: false, hasBody: true },
      { url: "/api/v1/auth/refresh", method: "POST", hasAuth: false, hasBody: false },
      { url: "/api/v1/projects", method: "GET", hasAuth: true, hasBody: false },
      { url: "/api/v1/projects", method: "POST", hasAuth: true, hasBody: true },
      {
        url: `/api/v1/projects/${PROJECT_ID}`,
        method: "PATCH",
        hasAuth: true,
        hasBody: true,
      },
      {
        url: `/api/v1/projects/${PROJECT_ID}`,
        method: "DELETE",
        hasAuth: true,
        hasBody: false,
      },
      {
        url: `/api/v1/projects/${PROJECT_ID}/tasks`,
        method: "GET",
        hasAuth: true,
        hasBody: false,
      },
      {
        url: `/api/v1/projects/${PROJECT_ID}/tasks`,
        method: "POST",
        hasAuth: true,
        hasBody: true,
      },
      { url: `/api/v1/tasks/${TASK_ID_1}`, method: "PATCH", hasAuth: true, hasBody: true },
      {
        url: `/api/v1/tasks/${TASK_ID_1}/move`,
        method: "POST",
        hasAuth: true,
        hasBody: true,
      },
      { url: `/api/v1/tasks/${TASK_ID_1}`, method: "DELETE", hasAuth: true, hasBody: false },
      { url: "/api/v1/healthz", method: "GET", hasAuth: false, hasBody: false },
      { url: "/api/v1/auth/logout", method: "POST", hasAuth: false, hasBody: false },
    ];

    expectedRequests.forEach((expected, index) => {
      const [url, init] = fetchMock.mock.calls[index]!;
      expect(url).toBe(expected.url);
      expect(init?.method).toBe(expected.method);
      expect(init?.credentials).toBe("include");

      const headers = readHeaders(init);
      if (expected.hasAuth) {
        expect(headers.get("Authorization")).toBe("Bearer jwt-refresh");
      } else {
        expect(headers.get("Authorization")).toBeNull();
      }

      if (expected.hasBody) {
        expect(headers.get("Content-Type")).toBe("application/json");
      } else {
        expect(headers.get("Content-Type")).toBeNull();
      }
    });

    // Pastikan email di-trim & lowercase dan default status/priority ditambahkan sebelum kirim
    expect(readJsonBody(fetchMock.mock.calls[0]![1])).toEqual({
      email: "ardi@plain.app",
      password: "katasandi-aman-123",
    });
    expect(readJsonBody(fetchMock.mock.calls[8]![1])).toEqual({
      title: "Finalisasi token warna",
      status: "todo",
      priority: "medium",
    });
    expect(readJsonBody(fetchMock.mock.calls[10]![1])).toEqual({
      status: "doing",
      after_id: TASK_ID_2,
      before_id: null,
    });
  });

  it("menolak input tidak valid di sisi klien via Zod tanpa mengirim request", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const client = new HttpPlainApiClient({ fetchFn: fetchMock });

    await expectPlainError(
      client.createProject({ name: "   " }),
      400,
      "validation_failed",
      "Nama proyek wajib diisi",
    );
    await expectPlainError(
      client.updateTask(TASK_ID_1, {}),
      400,
      "validation_failed",
      "Minimal satu bidang harus diubah",
    );
    await expectPlainError(
      client.moveTask(TASK_ID_1, {
        status: "doing",
        after_id: TASK_ID_1,
        before_id: null,
      }),
      400,
      "validation_failed",
      "Posisi tujuan tidak valid",
    );

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("memetakan 6 kode error baku, 503 healthz, non-JSON, respons invalid, dan network error ke PlainApiError", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const client = new HttpPlainApiClient({ fetchFn: fetchMock });

    const errorCases: Array<{
      status: number;
      code: string;
      message: string;
      action: () => Promise<unknown>;
    }> = [
      {
        status: 400,
        code: "validation_failed",
        message: "Judul tugas wajib diisi",
        action: () => client.createTask(PROJECT_ID, { title: "Valid" }),
      },
      {
        status: 401,
        code: "unauthorized",
        message: "Email atau kata sandi salah",
        action: () =>
          client.login({ email: "ardi@plain.app", password: "salah" }),
      },
      {
        status: 404,
        code: "not_found",
        message: "Proyek tidak ditemukan",
        action: () => client.listTasks(PROJECT_ID),
      },
      {
        status: 409,
        code: "conflict",
        message: "Email sudah terdaftar",
        action: () =>
          client.register({
            email: "ardi@plain.app",
            password: "katasandi-aman-123",
          }),
      },
      {
        status: 429,
        code: "rate_limited",
        message: "Terlalu banyak percobaan masuk. Coba lagi dalam satu menit.",
        action: () =>
          client.login({ email: "ardi@plain.app", password: "katasandi-aman-123" }),
      },
      {
        status: 500,
        code: "internal_error",
        message: "Terjadi kendala pada server. Coba lagi.",
        action: () => client.listProjects(),
      },
      {
        status: 503,
        code: "internal_error",
        message: "Koneksi database tidak tersedia",
        action: () => client.healthz(),
      },
    ];

    for (const item of errorCases) {
      fetchMock.mockResolvedValueOnce(
        jsonResponse({ error: { code: item.code, message: item.message } }, item.status),
      );
      await expectPlainError(item.action(), item.status, item.code, item.message);
    }

    // Respons 502 non-JSON
    fetchMock.mockResolvedValueOnce(
      new Response("<html>Bad Gateway</html>", { status: 502 }),
    );
    await expectPlainError(
      client.healthz(),
      502,
      "internal_error",
      "Terjadi kendala pada server. Coba lagi.",
    );

    // Respons 200 dengan payload tidak sesuai schema Zod
    fetchMock.mockResolvedValueOnce(jsonResponse({ status: "degraded" }, 200));
    await expectPlainError(
      client.healthz(),
      500,
      "internal_error",
      "Respons server tidak valid. Coba lagi.",
    );

    // Kegagalan jaringan
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expectPlainError(
      client.healthz(),
      0,
      "internal_error",
      "Tidak dapat terhubung ke server. Periksa koneksi Anda dan coba lagi.",
    );
  });

  it("melakukan single-flight refresh saat beberapa request paralel mendapat 401 lalu mengulang sukses 1x", async () => {
    const refreshDeferred = createDeferred<Response>();
    let refreshCalls = 0;

    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      const authHeader = readHeaders(init).get("Authorization");

      if (url === "/api/v1/auth/refresh") {
        refreshCalls += 1;
        return refreshDeferred.promise;
      }

      if (authHeader === "Bearer token-lama") {
        return jsonResponse(
          { error: { code: "unauthorized", message: "Sesi tidak valid. Silakan masuk kembali." } },
          401,
        );
      }

      if (authHeader === "Bearer token-baru") {
        if (url === "/api/v1/projects") {
          return jsonResponse({ projects: [SAMPLE_PROJECT] });
        }
        if (url === `/api/v1/projects/${PROJECT_ID}/tasks`) {
          return jsonResponse({ tasks: [SAMPLE_TASK] });
        }
        if (url === `/api/v1/projects/${PROJECT_ID}`) {
          return jsonResponse({
            project: { ...SAMPLE_PROJECT, name: "Diperbarui" },
          });
        }
      }

      return jsonResponse({ error: { code: "internal_error", message: "Tak terduga" } }, 500);
    });

    const client = new HttpPlainApiClient({ fetchFn: fetchMock });
    client.setAccessToken("token-lama");

    const p1 = client.listProjects();
    const p2 = client.listTasks(PROJECT_ID);
    const p3 = client.updateProject(PROJECT_ID, { name: "Diperbarui" });

    // Tunggu 3 request awal selesai menerima 401 dan masuk ke single-flight refresh
    await vi.waitFor(() => {
      expect(refreshCalls).toBe(1);
    });

    refreshDeferred.resolve(
      jsonResponse({
        access_token: "token-baru",
        expires_in: 900,
        user: SAMPLE_USER,
      }),
    );

    const [projectsRes, tasksRes, updatedRes] = await Promise.all([p1, p2, p3]);
    expect(projectsRes.projects).toHaveLength(1);
    expect(tasksRes.tasks).toHaveLength(1);
    expect(updatedRes.project.name).toBe("Diperbarui");
    expect(refreshCalls).toBe(1);
    expect(client.getAccessToken()).toBe("token-baru");
    expect(fetchMock).toHaveBeenCalledTimes(7);
  });

  it("membersihkan token memori dan memanggil onSessionExpired 1x saat refresh 401 gagal", async () => {
    const onSessionExpired = vi.fn();
    let refreshCalls = 0;

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url === "/api/v1/auth/refresh") {
        refreshCalls += 1;
        return jsonResponse(
          { error: { code: "unauthorized", message: "Sesi telah berakhir. Silakan masuk kembali." } },
          401,
        );
      }
      return jsonResponse(
        { error: { code: "unauthorized", message: "Sesi tidak valid. Silakan masuk kembali." } },
        401,
      );
    });

    const client = new HttpPlainApiClient({
      fetchFn: fetchMock,
      onSessionExpired,
    });
    client.setAccessToken("token-kedaluwarsa");

    const results = await Promise.allSettled([
      client.listProjects(),
      client.listTasks(PROJECT_ID),
    ]);

    expect(results[0]?.status).toBe("rejected");
    expect(results[1]?.status).toBe("rejected");
    if (results[0]?.status === "rejected") {
      expect(results[0].reason).toBeInstanceOf(PlainApiError);
      if (results[0].reason instanceof PlainApiError) {
        expect(results[0].reason.status).toBe(401);
      }
    }

    expect(refreshCalls).toBe(1);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(client.getAccessToken()).toBeNull();
  });
});
