import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/app/providers/app-providers";
import { AppRoutes } from "@/app/routes/app-routes";
import { MockPlainApiClient } from "@/lib/mock/mock-client";
import { DEFAULT_MOCK_EMAIL } from "@/lib/mock/seed";

function renderAuthRoute(initialPath: "/login" | "/register", client: MockPlainApiClient) {
  return render(
    <AppProviders client={client}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Halaman Auth V2 (/login & /register)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("menampilkan validasi Zod spesifik saat form login disubmit kosong", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });
    renderAuthRoute("/login", client);

    await user.click(screen.getByRole("button", { name: "Masuk" }));

    expect(screen.getByText("Email wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Kata sandi wajib diisi")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Kata sandi")).toHaveAttribute("aria-invalid", "true");
  });

  it("menampilkan pesan validasi format email pada /login", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });
    renderAuthRoute("/login", client);

    await user.type(screen.getByLabelText("Email"), "format-salah");
    await user.type(screen.getByLabelText("Kata sandi"), "plain1234");
    await user.click(screen.getByRole("button", { name: "Masuk" }));

    expect(screen.getByText("Format email tidak valid")).toBeInTheDocument();
    const emailInput = screen.getByLabelText("Email");
    expect(emailInput).toHaveAttribute("aria-invalid", "true");
    expect(emailInput).toHaveAttribute("aria-describedby", "login-email-error");
  });

  it("menampilkan galat spesifik saat kredensial login salah", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });
    renderAuthRoute("/login", client);

    await user.type(screen.getByLabelText("Email"), DEFAULT_MOCK_EMAIL);
    await user.type(screen.getByLabelText("Kata sandi"), "katasandi-salah");
    await user.click(screen.getByRole("button", { name: "Masuk" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email atau kata sandi salah");
  });

  it("mengisi akun demo lalu masuk ke proyek pertama saat submit login berhasil", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });
    renderAuthRoute("/login", client);

    await user.click(screen.getByRole("button", { name: "Isi akun demo" }));
    await user.click(screen.getByRole("button", { name: "Masuk" }));

    expect(
      await screen.findByRole("heading", { name: "Peluncuran Beta" }),
    ).toBeInTheDocument();
  });

  it("memvalidasi format email dan panjang kata sandi pada /register", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });
    renderAuthRoute("/register", client);

    await user.type(screen.getByLabelText("Email"), "bukan-email");
    await user.type(screen.getByLabelText("Kata sandi"), "123");
    await user.click(screen.getByRole("button", { name: "Daftar" }));

    expect(screen.getByText("Format email tidak valid")).toBeInTheDocument();
    expect(screen.getByText("Kata sandi minimal 8 karakter")).toBeInTheDocument();
  });

  it("menampilkan galat Email sudah terdaftar di bawah input email pada /register", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });
    renderAuthRoute("/register", client);

    await user.type(screen.getByLabelText("Email"), DEFAULT_MOCK_EMAIL);
    await user.type(screen.getByLabelText("Kata sandi"), "katasandi-aman-123");
    await user.click(screen.getByRole("button", { name: "Daftar" }));

    expect(await screen.findByText("Email sudah terdaftar")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("mendaftarkan akun baru di memori (tanpa token di localStorage) dan berpindah antar halaman", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });
    renderAuthRoute("/login", client);

    await user.click(screen.getByRole("link", { name: "Daftar" }));
    expect(screen.getByRole("heading", { name: "Buat akun Plain" })).toBeInTheDocument();

    await user.type(screen.getByLabelText("Email"), "anggota-baru@plain.app");
    await user.type(screen.getByLabelText("Kata sandi"), "katasandi-aman-123");
    await user.click(screen.getByRole("button", { name: "Daftar" }));

    expect(await screen.findByText("Belum ada proyek.")).toBeInTheDocument();
    expect(client.getAccessToken()).toMatch(/^mock-jwt-/);
    expect(JSON.stringify(localStorage)).not.toContain("mock-jwt-");

    await user.click(screen.getByRole("button", { name: "Keluar" }));
    expect(await screen.findByRole("heading", { name: "Masuk ke Plain" })).toBeInTheDocument();
    expect(client.getAccessToken()).toBeNull();
  });

  it("menampilkan validasi wajib diisi saat form /register disubmit kosong", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });
    renderAuthRoute("/register", client);

    await user.click(screen.getByRole("button", { name: "Daftar" }));

    expect(screen.getByText("Email wajib diisi")).toBeInTheDocument();
    expect(screen.getByText("Kata sandi minimal 8 karakter")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Kata sandi")).toHaveAttribute("aria-invalid", "true");
  });
});
