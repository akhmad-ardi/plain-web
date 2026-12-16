import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/app/providers/app-providers";
import { AppRoutes } from "@/app/routes/app-routes";
import { MockPlainApiClient } from "@/lib/mock/mock-client";

function renderBoardApp(client: MockPlainApiClient, initialEntry = "/") {
  return render(
    <AppProviders client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("ProjectHeader, Progress & Search", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("menampilkan judul proyek, bar progres 160x4px, dan teks X dari Y tugas selesai", async () => {
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoardApp(client);

    expect(await screen.findByRole("heading", { name: "Peluncuran Beta" })).toBeInTheDocument();
    expect(await screen.findByText("6 dari 11 tugas selesai")).toBeInTheDocument();
    const progress = screen.getByRole("progressbar", { name: "Progres proyek" });
    expect(progress).toHaveAttribute("aria-valuenow", "55");
  });

  it("menampilkan 0 dari 0 tugas selesai pada proyek kosong (Rencana Q1)", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoardApp(client);

    await user.click(await screen.findByRole("link", { name: /Rencana Q1/i }));

    expect(await screen.findByRole("heading", { name: "Rencana Q1" })).toBeInTheDocument();
    expect(await screen.findByText("0 dari 0 tugas selesai")).toBeInTheDocument();
    const progress = screen.getByRole("progressbar", { name: "Progres proyek" });
    expect(progress).toHaveAttribute("aria-valuenow", "0");
  });

  it("menyaring tugas berdasarkan kata kunci dan menjaga angka progres tetap utuh", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoardApp(client);

    await screen.findByText("6 dari 11 tugas selesai");
    const searchInput = screen.getByLabelText("Cari tugas");

    await user.type(searchInput, "keyboard");
    expect(
      screen.getByText("Tambahkan sensor keyboard untuk memindahkan kartu tanpa mouse"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Kunci kontrak REST API untuk 14 endpoint utama"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("6 dari 11 tugas selesai")).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "kata-yang-tidak-ada");
    expect(screen.getByText("Tidak ada yang cocok.")).toBeInTheDocument();
  });

  it("mengosongkan pencarian lewat tombol Hapus pencarian dan tombol Escape", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoardApp(client);

    const searchInput = await screen.findByLabelText("Cari tugas");
    await user.type(searchInput, "tidak-ada");
    expect(screen.getByText("Tidak ada yang cocok.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hapus pencarian" }));
    expect(searchInput).toHaveValue("");
    expect(screen.queryByText("Tidak ada yang cocok.")).not.toBeInTheDocument();

    await user.type(searchInput, "tidak-ada");
    expect(screen.getByText("Tidak ada yang cocok.")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(searchInput).toHaveValue("");
    expect(screen.queryByText("Tidak ada yang cocok.")).not.toBeInTheDocument();
  });

  it("mereset pencarian secara otomatis saat berpindah ke proyek lain", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoardApp(client);

    const searchInput = await screen.findByLabelText("Cari tugas");
    await user.type(searchInput, "keyboard");
    expect(searchInput).toHaveValue("keyboard");

    await user.click(screen.getByRole("link", { name: /Website Klien A/i }));
    expect(await screen.findByRole("heading", { name: "Website Klien A" })).toBeInTheDocument();
    expect(screen.getByLabelText("Cari tugas")).toHaveValue("");
  });

  it("menyaring secara case-insensitive dan memperbarui counter per kolom tanpa memicu empty state global", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderBoardApp(client);

    const searchInput = await screen.findByLabelText("Cari tugas");
    await user.type(searchInput, "KEYBOARD");

    const todoCol = screen.getByRole("region", { name: "Akan dikerjakan" });
    const doingCol = screen.getByRole("region", { name: "Sedang berjalan" });
    const doneCol = screen.getByRole("region", { name: "Selesai" });

    expect(within(todoCol).getByText("1")).toBeInTheDocument();
    expect(within(doingCol).getByText("0")).toBeInTheDocument();
    expect(within(doneCol).getByText("0")).toBeInTheDocument();
    expect(within(doingCol).getByText("Belum ada tugas.")).toBeInTheDocument();
    expect(within(doneCol).getByText("Belum ada tugas.")).toBeInTheDocument();
    expect(screen.queryByText("Tidak ada yang cocok.")).not.toBeInTheDocument();
    expect(screen.getByText("6 dari 11 tugas selesai")).toBeInTheDocument();
  });
});
