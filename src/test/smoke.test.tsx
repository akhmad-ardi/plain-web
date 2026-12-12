import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MainPage } from "@/pages/main";

describe("Workspace setup smoke test", () => {
  it("merender komponen React dengan alias path @/", () => {
    render(<MainPage />);
    expect(screen.getByRole("heading", { name: "Main Page" })).toBeInTheDocument();
  });
});
