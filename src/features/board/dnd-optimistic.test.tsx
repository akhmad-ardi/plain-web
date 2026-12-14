import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "@/app/providers/app-providers";
import { AppRoutes } from "@/app/routes/app-routes";
import {
  applyOptimisticMove,
  getColumnDroppableId,
  resolveDropTarget,
} from "@/features/board/dnd-utils";
import type { Task } from "@/lib/contracts";
import { MockPlainApiClient } from "@/lib/mock/mock-client";
import { PlainApiError } from "@/lib/schemas/api-error";

const sampleTasks: Task[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    project_id: "22222222-2222-4222-8222-222222222201",
    title: "Kartu A",
    status: "todo",
    priority: "low",
    position: 1024,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    project_id: "22222222-2222-4222-8222-222222222201",
    title: "Kartu B",
    status: "todo",
    priority: "medium",
    position: 2048,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    project_id: "22222222-2222-4222-8222-222222222201",
    title: "Kartu C",
    status: "doing",
    priority: "high",
    position: 1024,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

describe("dnd-utils (resolveDropTarget & applyOptimisticMove)", () => {
  it("menghitung target drop ke kolom kosong (done)", () => {
    const moveInput = resolveDropTarget(
      sampleTasks[0]!.id,
      getColumnDroppableId("done"),
      sampleTasks,
    );
    expect(moveInput).toEqual({
      status: "done",
      after_id: null,
      before_id: null,
    });

    const updated = applyOptimisticMove(sampleTasks, sampleTasks[0]!.id, moveInput!);
    const moved = updated.find((item) => item.id === sampleTasks[0]!.id);
    expect(moved?.status).toBe("done");
    expect(moved?.position).toBe(1024);
  });

  it("menghitung target drop di antara kartu saat pindah lintas kolom dan reorder", () => {
    const moveCross = resolveDropTarget(
      sampleTasks[2]!.id,
      sampleTasks[1]!.id,
      sampleTasks,
    );
    expect(moveCross).toEqual({
      status: "todo",
      after_id: sampleTasks[0]!.id,
      before_id: sampleTasks[1]!.id,
    });

    const updated = applyOptimisticMove(sampleTasks, sampleTasks[2]!.id, moveCross!);
    const moved = updated.find((item) => item.id === sampleTasks[2]!.id);
    expect(moved?.status).toBe("todo");
    expect(moved?.position).toBe(1536);

    const noOp = resolveDropTarget(sampleTasks[0]!.id, sampleTasks[0]!.id, sampleTasks);
    expect(noOp).toBeNull();
  });
});

describe("Optimistic Update & Rollback pada KanbanBoard", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("mengembalikan posisi kartu dan menampilkan ErrorBanner saat moveTask gagal, lalu pulih pada percobaan berikutnya", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });

    render(
      <AppProviders client={client}>
        <MemoryRouter initialEntries={["/"]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    const movingTitle = "Implementasi optimistic update dan rollback saat drag gagal";
    await screen.findByText(movingTitle);
    expect(screen.getByText("6 dari 11 tugas selesai")).toBeInTheDocument();

    // Paksa pemindahan berikutnya gagal di mock client
    client.setFailNextMove(true);

    await user.click(
      screen.getByRole("button", { name: `Pindah "${movingTitle}" ke kolom berikutnya` }),
    );

    // Pesan galat spesifik muncul dan kartu tetap/kembali ke Sedang berjalan (rollback)
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Tugas gagal dipindah. Coba lagi.");

    const doingCol = screen.getByRole("region", { name: "Sedang berjalan" });
    const doneCol = screen.getByRole("region", { name: "Selesai" });
    expect(within(doingCol).getByText(movingTitle)).toBeInTheDocument();
    expect(within(doneCol).queryByText(movingTitle)).not.toBeInTheDocument();
    expect(screen.getByText("6 dari 11 tugas selesai")).toBeInTheDocument();

    // Tutup banner galat lalu coba pindah lagi hingga sukses
    await user.click(screen.getByRole("button", { name: "Tutup pesan galat" }));
    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: `Pindah "${movingTitle}" ke kolom berikutnya` }),
    );

    expect(await screen.findByText("7 dari 11 tugas selesai")).toBeInTheDocument();
    expect(within(doneCol).getByText(movingTitle)).toBeInTheDocument();
  });

  it("menerapkan pembaruan optimis sebelum request selesai dan melakukan rollback saat promise ditolak", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });

    let rejectMove!: (reason?: unknown) => void;
    const pendingMove = new Promise<never>((_resolve, reject) => {
      rejectMove = reject;
    });
    vi.spyOn(client, "moveTask").mockReturnValueOnce(pendingMove);

    render(
      <AppProviders client={client}>
        <MemoryRouter initialEntries={["/"]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    const movingTitle = "Implementasi optimistic update dan rollback saat drag gagal";
    await screen.findByText(movingTitle);

    const doingCol = screen.getByRole("region", { name: "Sedang berjalan" });
    const doneCol = screen.getByRole("region", { name: "Selesai" });
    expect(within(doingCol).getByText(movingTitle)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: `Pindah "${movingTitle}" ke kolom berikutnya` }),
    );

    // Fase optimistic (sebelum request gagal)
    expect(await within(doneCol).findByText(movingTitle)).toBeInTheDocument();
    expect(within(doingCol).queryByText(movingTitle)).not.toBeInTheDocument();
    expect(screen.getByText("7 dari 11 tugas selesai")).toBeInTheDocument();

    // Simulasikan gagal dari server/mock
    rejectMove(new PlainApiError(500, "internal_error", "Tugas gagal dipindah. Coba lagi."));

    // Fase rollback + banner galat
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Tugas gagal dipindah. Coba lagi.");
    expect(within(doingCol).getByText(movingTitle)).toBeInTheDocument();
    expect(within(doneCol).queryByText(movingTitle)).not.toBeInTheDocument();
    expect(screen.getByText("6 dari 11 tugas selesai")).toBeInTheDocument();
  });
});
