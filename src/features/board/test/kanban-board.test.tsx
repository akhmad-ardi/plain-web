import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/app/providers/app-providers";
import { AppRoutes } from "@/app/routes/app-routes";
import { MockPlainApiClient } from "@/lib/mock/mock-client";

function renderBoard(client: MockPlainApiClient, initialEntry = "/") {
  return render(
    <AppProviders client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("KanbanBoard, Column, TaskCard & AddTaskInline", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("merender 3 kolom tetap beserta counter dan empty state pada Rencana Q1", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoard(client);

    const todoCol = await screen.findByRole("region", { name: "Akan dikerjakan" });
    const doingCol = screen.getByRole("region", { name: "Sedang berjalan" });
    const doneCol = screen.getByRole("region", { name: "Selesai" });

    expect(within(todoCol).getByText("3")).toBeInTheDocument();
    expect(within(doingCol).getByText("2")).toBeInTheDocument();
    expect(within(doneCol).getByText("6")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /Rencana Q1/i }));
    expect(await screen.findAllByText("Belum ada tugas.")).toHaveLength(3);
  });

  it("menerapkan strikethrough pada status done dan menonaktifkan panah di kolom ujung", async () => {
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoard(client);

    const todoTitle = "Tambahkan sensor keyboard untuk memindahkan kartu tanpa mouse";
    await screen.findByText(todoTitle);

    expect(screen.getByText(todoTitle)).not.toHaveClass("line-through");
    expect(
      screen.getByRole("button", { name: `Pindah "${todoTitle}" ke kolom sebelumnya` }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: `Pindah "${todoTitle}" ke kolom berikutnya` }),
    ).not.toBeDisabled();

    const doneTitle = "Kunci kontrak REST API untuk 14 endpoint utama";
    expect(screen.getByText(doneTitle)).toHaveClass("line-through", "text-muted");
    expect(
      screen.getByRole("button", { name: `Pindah "${doneTitle}" ke kolom berikutnya` }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: `Pindah "${doneTitle}" ke kolom sebelumnya` }),
    ).not.toBeDisabled();
  });

  it("memutar prioritas tugas saat PriorityBadge diklik sambil tetap menampilkan teks", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoard(client);

    const cardTitle = await screen.findByText(
      "Susun struktur folder frontend React dan konfigurasi Tailwind",
    );
    const card = cardTitle.closest("article");
    expect(card).not.toBeNull();

    const scoped = within(card!);
    await user.click(
      scoped.getByRole("button", {
        name: "Prioritas Sedang. Klik untuk ubah ke Tinggi",
      }),
    );

    expect(
      await scoped.findByRole("button", {
        name: "Prioritas Tinggi. Klik untuk ubah ke Rendah",
      }),
    ).toHaveTextContent("Tinggi");

    await user.click(
      scoped.getByRole("button", {
        name: "Prioritas Tinggi. Klik untuk ubah ke Rendah",
      }),
    );
    expect(
      await scoped.findByRole("button", {
        name: "Prioritas Rendah. Klik untuk ubah ke Sedang",
      }),
    ).toHaveTextContent("Rendah");

    await user.click(
      scoped.getByRole("button", {
        name: "Prioritas Rendah. Klik untuk ubah ke Sedang",
      }),
    );
    expect(
      await scoped.findByRole("button", {
        name: "Prioritas Sedang. Klik untuk ubah ke Tinggi",
      }),
    ).toHaveTextContent("Sedang");
  });

  it("mengaktifkan kedua tombol panah di kolom tengah dan melepas strikethrough saat pindah mundur dari Selesai", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoard(client);

    const doingTitle = "Implementasi optimistic update dan rollback saat drag gagal";
    await screen.findByText(doingTitle);
    expect(
      screen.getByRole("button", { name: `Pindah "${doingTitle}" ke kolom sebelumnya` }),
    ).not.toBeDisabled();
    expect(
      screen.getByRole("button", { name: `Pindah "${doingTitle}" ke kolom berikutnya` }),
    ).not.toBeDisabled();

    const doneTitle = "Kunci kontrak REST API untuk 14 endpoint utama";
    expect(screen.getByText(doneTitle)).toHaveClass("line-through", "text-muted");

    await user.click(
      screen.getByRole("button", { name: `Pindah "${doneTitle}" ke kolom sebelumnya` }),
    );

    expect(await screen.findByText("5 dari 11 tugas selesai")).toBeInTheDocument();
    const doingCol = screen.getByRole("region", { name: "Sedang berjalan" });
    expect(within(doingCol).getByText(doneTitle)).not.toHaveClass("line-through");
  });

  it("memindahkan kartu lewat tombol panah dan memperbarui progres proyek", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoard(client);

    const movingTitle = "Implementasi optimistic update dan rollback saat drag gagal";
    await screen.findByText(movingTitle);
    expect(screen.getByText("6 dari 11 tugas selesai")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: `Pindah "${movingTitle}" ke kolom berikutnya` }),
    );

    expect(await screen.findByText("7 dari 11 tugas selesai")).toBeInTheDocument();
    const doneCol = screen.getByRole("region", { name: "Selesai" });
    expect(within(doneCol).getByText(movingTitle)).toHaveClass("line-through");
  });

  it("menghapus tugas dan memperbarui progres serta counter sidebar", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoard(client);

    const deleteTitle = "Siapkan skenario uji end-to-end alur registrasi hingga pindah kartu";
    await screen.findByText(deleteTitle);

    await user.click(screen.getByRole("button", { name: `Hapus tugas "${deleteTitle}"` }));

    await waitFor(() => {
      expect(screen.queryByText(deleteTitle)).not.toBeInTheDocument();
    });
    expect(screen.getByText("6 dari 10 tugas selesai")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Peluncuran Beta\s*10/i })).toBeInTheDocument();
  });

  it("menambah tugas secara inline tanpa modal dengan validasi Zod (1-200), Escape, dan Enter", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoard(client);

    const todoCol = await screen.findByRole("region", { name: "Akan dikerjakan" });
    await user.click(within(todoCol).getByRole("button", { name: "+ Tambah tugas" }));

    const input = within(todoCol).getByLabelText("Judul tugas baru di kolom Akan dikerjakan");
    await user.keyboard("{Enter}");
    expect(within(todoCol).getByText("Judul tugas wajib diisi")).toBeInTheDocument();

    await user.type(input, "z".repeat(201));
    await user.keyboard("{Enter}");
    expect(within(todoCol).getByText("Judul tugas maksimal 200 karakter")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      within(todoCol).queryByLabelText("Judul tugas baru di kolom Akan dikerjakan"),
    ).not.toBeInTheDocument();

    await user.click(within(todoCol).getByRole("button", { name: "+ Tambah tugas" }));
    await user.type(
      within(todoCol).getByLabelText("Judul tugas baru di kolom Akan dikerjakan"),
      "Uji interaksi keyboard lengkap{Enter}",
    );

    expect(await within(todoCol).findByText("Uji interaksi keyboard lengkap")).toBeInTheDocument();
    expect(screen.getByText("6 dari 12 tugas selesai")).toBeInTheDocument();
  });

  it("memvalidasi judul spasi-saja, menerima tepat 200 karakter, dan menambah tugas langsung ke kolom Selesai", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoard(client);

    const todoCol = await screen.findByRole("region", { name: "Akan dikerjakan" });
    await user.click(within(todoCol).getByRole("button", { name: "+ Tambah tugas" }));

    const todoInput = within(todoCol).getByLabelText("Judul tugas baru di kolom Akan dikerjakan");
    await user.type(todoInput, "   {Enter}");
    expect(within(todoCol).getByText("Judul tugas wajib diisi")).toBeInTheDocument();
    expect(todoInput).toHaveAttribute("aria-invalid", "true");
    expect(todoInput).toHaveAttribute("aria-describedby", "add-task-error-todo");

    const maxTitle = "a".repeat(200);
    await user.clear(todoInput);
    await user.type(todoInput, `${maxTitle}{Enter}`);
    expect(await within(todoCol).findByText(maxTitle)).toBeInTheDocument();

    const doneCol = screen.getByRole("region", { name: "Selesai" });
    await user.click(within(doneCol).getByRole("button", { name: "+ Tambah tugas" }));
    await user.type(
      within(doneCol).getByLabelText("Judul tugas baru di kolom Selesai"),
      "Tugas selesai langsung{Enter}",
    );

    const doneTask = await within(doneCol).findByText("Tugas selesai langsung");
    expect(doneTask).toHaveClass("line-through", "text-muted");
    expect(screen.getByText("7 dari 13 tugas selesai")).toBeInTheDocument();
  });
});
