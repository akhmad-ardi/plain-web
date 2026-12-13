import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { AppProviders } from "@/app/providers/app-providers";
import { useTheme } from "@/app/providers/theme-context";
import { AppRoutes } from "@/app/routes/app-routes";
import { MockPlainApiClient } from "@/lib/mock/mock-client";

function ThemeToggleProbe() {
  const { resolvedTheme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      Tema: {resolvedTheme}
    </button>
  );
}

describe("App routing & providers", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  it("mengarahkan pengguna yang belum masuk ke /login dari / dan /projects/:id", async () => {
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });

    render(
      <AppProviders client={client}>
        <MemoryRouter initialEntries={["/"]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole("heading", { name: "Masuk ke Plain" })).toBeInTheDocument();
  });

  it("melindungi rute /projects/:projectId saat belum masuk", async () => {
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });

    render(
      <AppProviders client={client}>
        <MemoryRouter initialEntries={["/projects/22222222-2222-4222-8222-222222222201"]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole("heading", { name: "Masuk ke Plain" })).toBeInTheDocument();
  });

  it("mengarahkan / ke proyek aktif pertama saat pengguna sudah masuk", async () => {
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: true,
    });
    const { projects } = await client.listProjects();
    const firstId = projects[0]!.id;

    render(
      <AppProviders client={client}>
        <MemoryRouter initialEntries={["/"]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole("heading", { name: `Proyek ${firstId}` })).toBeInTheDocument();
  });

  it("mengarahkan pengguna yang sudah masuk dari /login dan /register ke proyek aktif pertama", async () => {
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: true,
    });
    const { projects } = await client.listProjects();
    const firstId = projects[0]!.id;

    render(
      <AppProviders client={client}>
        <MemoryRouter initialEntries={["/register"]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole("heading", { name: `Proyek ${firstId}` })).toBeInTheDocument();
  });

  it("mengarahkan rute tidak dikenal ke /", async () => {
    const client = new MockPlainApiClient({
      storage: localStorage,
      autoSignInDefaultUser: false,
    });

    render(
      <AppProviders client={client}>
        <MemoryRouter initialEntries={["/halaman-tidak-dikenal"]}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole("heading", { name: "Masuk ke Plain" })).toBeInTheDocument();
  });

  it("memperbarui data-theme pada documentElement melalui ThemeProvider", async () => {
    const user = userEvent.setup();
    const client = new MockPlainApiClient({ storage: localStorage });

    render(
      <AppProviders client={client} initialTheme="light">
        <ThemeToggleProbe />
      </AppProviders>,
    );

    const button = screen.getByRole("button", { name: "Tema: light" });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    await user.click(button);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Tema: dark" })).toBeInTheDocument();
    });
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
