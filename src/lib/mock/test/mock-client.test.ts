import { beforeEach, describe, expect, it } from "vitest";
import { MOCK_BOARD_STORAGE_KEY, MockPlainApiClient } from "@/lib/mock/mock-client";
import { DEFAULT_MOCK_EMAIL, DEFAULT_MOCK_PASSWORD } from "@/lib/mock/seed";
import { PlainApiError } from "@/lib/schemas/api-error";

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
    if (expectedMessage) {
      expect(err.message).toBe(expectedMessage);
    }
    return err;
  }
}

describe("MockPlainApiClient", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("menyediakan data seed Bahasa Indonesia sesuai spesifikasi UI", async () => {
    const client = new MockPlainApiClient({ storage: localStorage });
    const { projects } = await client.listProjects();

    expect(projects).toHaveLength(4);
    expect(projects.map((p) => p.name)).toEqual([
      "Peluncuran Beta",
      "Website Klien A",
      "Aplikasi Internal",
      "Rencana Q1",
    ]);

    const beta = projects.find((p) => p.name === "Peluncuran Beta");
    const q1 = projects.find((p) => p.name === "Rencana Q1");
    expect(beta?.task_count).toBe(11);
    expect(q1?.task_count).toBe(0);

    const { tasks } = await client.listTasks(beta!.id);
    expect(tasks).toHaveLength(11);
    expect(tasks.filter((t) => t.status === "done")).toHaveLength(6);
    expect(tasks.some((t) => t.title.length >= 150 && t.title.length <= 200)).toBe(true);

    const q1Tasks = await client.listTasks(q1!.id);
    expect(q1Tasks.tasks).toHaveLength(0);
  });

  it("mengelola sesi auth hanya di memori tanpa menyimpan token di localStorage", async () => {
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });

    await expectPlainError(client.listProjects(), 401, "unauthorized");

    const loginRes = await client.login({
      email: DEFAULT_MOCK_EMAIL,
      password: DEFAULT_MOCK_PASSWORD,
    });
    expect(loginRes.user.email).toBe(DEFAULT_MOCK_EMAIL);
    expect(loginRes.access_token).toMatch(/^mock-jwt-/);

    // Pastikan tidak ada token atau akun yang ditulis ke localStorage
    const allStorageText = JSON.stringify(localStorage);
    expect(allStorageText).not.toContain("mock-jwt-");
    expect(allStorageText).not.toContain(DEFAULT_MOCK_PASSWORD);

    const refreshed = await client.refresh();
    expect(refreshed.access_token).not.toBe(loginRes.access_token);

    await client.logout();
    expect(client.getAccessToken()).toBeNull();
    await expectPlainError(client.refresh(), 401, "unauthorized");
  });

  it("memvalidasi input register, login, proyek (1–80), dan tugas (1–200) memakai Zod", async () => {
    const client = new MockPlainApiClient({ storage: localStorage });

    await expectPlainError(
      client.register({ email: DEFAULT_MOCK_EMAIL, password: "katasandi-aman" }),
      409,
      "conflict",
      "Email sudah terdaftar",
    );

    await expectPlainError(
      client.register({ email: "bukan-email", password: "katasandi-aman" }),
      400,
      "validation_failed",
      "Format email tidak valid",
    );

    await expectPlainError(
      client.register({ email: "baru@plain.app", password: "pendek" }),
      400,
      "validation_failed",
      "Kata sandi minimal 8 karakter",
    );

    await expectPlainError(
      client.createProject({ name: "   " }),
      400,
      "validation_failed",
      "Nama proyek wajib diisi",
    );

    await expectPlainError(
      client.createProject({ name: "a".repeat(81) }),
      400,
      "validation_failed",
      "Nama proyek maksimal 80 karakter",
    );

    const { projects } = await client.listProjects();
    const projectId = projects[0]!.id;

    await expectPlainError(
      client.createTask(projectId, { title: "   " }),
      400,
      "validation_failed",
      "Judul tugas wajib diisi",
    );

    await expectPlainError(
      client.createTask(projectId, { title: "b".repeat(201) }),
      400,
      "validation_failed",
      "Judul tugas maksimal 200 karakter",
    );
  });

  it("mengisolasi kepemilikan resource dengan 404 Not Found", async () => {
    const client = new MockPlainApiClient({ storage: localStorage });
    const { projects } = await client.listProjects();
    const ownerProjectId = projects[0]!.id;

    await client.register({
      email: "pengguna-lain@plain.app",
      password: "katasandi-aman",
    });

    const otherProjects = await client.listProjects();
    expect(otherProjects.projects).toHaveLength(0);

    await expectPlainError(
      client.listTasks(ownerProjectId),
      404,
      "not_found",
      "Proyek tidak ditemukan",
    );
  });

  it("mendukung CRUD proyek & tugas, moveTask, rebalance, dan simulasi error rollback", async () => {
    const client = new MockPlainApiClient({ storage: localStorage });
    const { project } = await client.createProject({ name: "Proyek Uji" });
    expect(project.task_count).toBe(0);

    const t1 = (await client.createTask(project.id, { title: "Tugas Satu" })).task;
    const t2 = (await client.createTask(project.id, { title: "Tugas Dua" })).task;
    const t3 = (await client.createTask(project.id, { title: "Tugas Tiga" })).task;

    expect(t1.position).toBe(1024);
    expect(t2.position).toBe(2048);
    expect(t3.position).toBe(3072);

    // Pindahkan t3 ke antara t1 dan t2
    const moved = await client.moveTask(t3.id, {
      status: "todo",
      after_id: t1.id,
      before_id: t2.id,
    });
    expect(moved.task.position).toBe(1536);
    expect(moved.rebalanced).toBe(false);

    // Simulasikan kegagalan moveTask untuk verifikasi rollback UI
    client.setFailNextMove(true);
    await expectPlainError(
      client.moveTask(t3.id, {
        status: "done",
        after_id: null,
        before_id: null,
      }),
      500,
      "internal_error",
      "Tugas gagal dipindah. Coba lagi.",
    );

    const afterFailedMove = await client.listTasks(project.id);
    const unchangedT3 = afterFailedMove.tasks.find((item) => item.id === t3.id);
    expect(unchangedT3?.status).toBe("todo");
    expect(unchangedT3?.position).toBe(1536);

    // Hapus proyek menghapus semua tugasnya
    await client.deleteProject(project.id);
    await expectPlainError(client.listTasks(project.id), 404, "not_found");
  });

  it("melakukan fallback aman ke seed data jika data localStorage korup", async () => {
    localStorage.setItem(MOCK_BOARD_STORAGE_KEY, "{bukan-json-valid");
    const client = new MockPlainApiClient({ storage: localStorage });
    const { projects } = await client.listProjects();
    expect(projects).toHaveLength(4);

    localStorage.setItem(
      MOCK_BOARD_STORAGE_KEY,
      JSON.stringify({ projects: [{ invalid: true }], tasks: "salah" }),
    );
    const client2 = new MockPlainApiClient({ storage: localStorage });
    const res2 = await client2.listProjects();
    expect(res2.projects).toHaveLength(4);
  });

  it("mengembalikan status healthz ok", async () => {
    const client = new MockPlainApiClient({ storage: localStorage });
    expect(await client.healthz()).toEqual({ status: "ok", database: "ok" });
  });
});
