import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrandLogo } from "@/components/brand-logo";

describe("Workspace setup smoke test", () => {
  it("merender komponen React dengan alias path @/", () => {
    render(<BrandLogo />);
    expect(screen.getByText("Plain")).toBeInTheDocument();
  });
});
