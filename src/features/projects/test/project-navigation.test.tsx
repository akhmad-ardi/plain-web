import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/app/providers/app-providers";
import { AppRoutes } from "@/app/routes/app-routes";
import { MockPlainApiClient } from "@/lib/mock/mock-client";

function renderApp(client: MockPlainApiClient, initialEntry = "/") {
  return render(
    <AppProviders client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("ProjectNavigation & responsif sidebar proyek", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("menampilkan daftar 4 proyek dengan counter tugas dan aria-current pada proyek aktif", async () => {
    const client = new MockPlainApiClient({ storage: localStorage });
    renderApp(client);

    const activeLink = await screen.findByRole("link", { name: /Peluncuran Beta\s*11/i });
    expect(activeLink).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: /Website Klien A\s*7/i })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: /Aplikasi Internal\s*5/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Rencana Q1\s*0/i })).toBeInTheDocument();
  });

  it("berpindah proyek saat item navigasi diklik", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderApp(client);

    const targetLink = await screen.findByRole("link", { name: /Website Klien A/i });
    await user.click(targetLink);

    expect(await screen.findByRole("heading", { name: "Website Klien A" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Website Klien A/i })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("menambah proyek secara inline dengan validasi Zod (1-80), Escape, dan Enter", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderApp(client);

    const addBtn = await screen.findByRole("button", { name: "+ Proyek baru" });
    await user.click(addBtn);

    const input = screen.getByLabelText("Nama proyek baru");
    await user.keyboard("{Enter}");
    expect(screen.getByText("Nama proyek wajib diisi")).toBeInTheDocument();

    await user.type(input, "x".repeat(81));
    await user.keyboard("{Enter}");
    expect(screen.getByText("Nama proyek maksimal 80 karakter")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByLabelText("Nama proyek baru")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "+ Proyek baru" }));
    await user.type(screen.getByLabelText("Nama proyek baru"), "Kampanye Q2{Enter}");

    expect(await screen.findByRole("heading", { name: "Kampanye Q2" })).toBeInTheDocument();
    expect(await screen.findByText("Proyek dibuat")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Kampanye Q2\s*0/i })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("mengubah nama proyek melalui DropdownMenu dan Dialog dengan validasi Zod", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderApp(client);

    const menuTrigger = await screen.findByRole("button", { name: "Aksi proyek Rencana Q1" });
    await user.click(menuTrigger);

    await user.click(await screen.findByRole("menuitem", { name: "Ubah nama" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    const nameInput = screen.getByLabelText("Nama proyek");
    await user.clear(nameInput);
    await user.click(screen.getByRole("button", { name: "Simpan" }));
    expect(screen.getByText("Nama proyek wajib diisi")).toBeInTheDocument();

    await user.type(nameInput, "Rencana Q1 Final");
    await user.click(screen.getByRole("button", { name: "Simpan" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: "Ubah nama proyek" })).not.toBeInTheDocument();
    });
    expect(await screen.findByText("Nama proyek diperbarui")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /Rencana Q1 Final\s*0/i })).toBeInTheDocument();
  });

  it("menghapus proyek melalui DropdownMenu dan AlertDialog konfirmasi", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderApp(client);

    await screen.findByRole("heading", { name: "Peluncuran Beta" });
    await user.click(screen.getByRole("button", { name: "Aksi proyek Peluncuran Beta" }));
    await user.click(await screen.findByRole("menuitem", { name: "Hapus proyek" }));

    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hapus proyek" }));

    await waitFor(() => {
      expect(screen.queryByRole("link", { name: /Peluncuran Beta/i })).not.toBeInTheDocument();
    });
    expect(await screen.findByRole("heading", { name: "Website Klien A" })).toBeInTheDocument();
    expect(await screen.findByText("Proyek dihapus")).toBeInTheDocument();
  });

  it("keluar dari sesi dan mengarahkan ke /login saat tombol Keluar diklik", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderApp(client);

    const logoutBtn = await screen.findByRole("button", { name: "Keluar" });
    await user.click(logoutBtn);

    expect(await screen.findByRole("heading", { name: "Masuk ke Plain" })).toBeInTheDocument();
    expect(client.getAccessToken()).toBeNull();
  });

  it("mengubah tema melalui Switch di footer sidebar", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });
    renderApp(client);

    const themeSwitch = await screen.findByRole("switch", { name: "Aktifkan tema gelap" });
    expect(themeSwitch).toHaveAttribute("aria-checked", "false");

    await user.click(themeSwitch);
    expect(screen.getByRole("switch", { name: "Aktifkan tema terang" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });
});
