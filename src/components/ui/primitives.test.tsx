import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/toast";
import { createToastManager } from "@/components/ui/toast-manager";

describe("Plain UI primitives", () => {
  it("merender Button varian primary, ghost, icon, dan disabled state", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <div>
        <Button onClick={onClick}>Masuk</Button>
        <Button variant="ghost">Batal</Button>
        <Button variant="icon" size="icon" aria-label="Pindah ke kolom berikutnya" disabled>
          →
        </Button>
      </div>,
    );

    const primaryBtn = screen.getByRole("button", { name: "Masuk" });
    expect(primaryBtn).toHaveClass("bg-accent", "text-accent-ink", "rounded-ctl");
    await user.click(primaryBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const ghostBtn = screen.getByRole("button", { name: "Batal" });
    expect(ghostBtn).toHaveClass("border-line", "text-muted");

    const iconBtn = screen.getByRole("button", { name: "Pindah ke kolom berikutnya" });
    expect(iconBtn).toBeDisabled();
    expect(iconBtn).toHaveClass("size-10", "md:size-7", "rounded-btn-sm", "disabled:opacity-25");
  });

  it("merender Input dan Label dengan token Plain serta state aria-invalid", () => {
    render(
      <div>
        <Label htmlFor="email-input">Email</Label>
        <Input id="email-input" aria-invalid="true" placeholder="nama@contoh.id" />
      </div>,
    );

    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveClass("border-line", "bg-surface", "rounded-ctl", "aria-invalid:border-pri-high");
  });

  it("merender Card dengan surface, border line, radius card, dan shadow-card", () => {
    render(
      <Card data-testid="plain-card">
        <CardContent>Isi kartu</CardContent>
      </Card>,
    );

    const card = screen.getByTestId("plain-card");
    expect(card).toHaveClass("bg-surface", "border-line", "rounded-card", "shadow-card");
  });

  it("merender Progress dengan track line dan indicator accent", () => {
    const { container } = render(<Progress value={55} aria-label="Progres proyek" />);
    const progress = screen.getByRole("progressbar", { name: "Progres proyek" });
    expect(progress).toHaveAttribute("aria-valuenow", "55");

    const track = container.querySelector('[data-slot="progress-track"]');
    const indicator = container.querySelector('[data-slot="progress-indicator"]');
    expect(track).toHaveClass("bg-line", "h-1", "w-40", "rounded-full");
    expect(indicator).toHaveClass("bg-accent", "duration-300");
  });

  it("merender Alert destructive, Separator, dan Skeleton memakai token Plain", () => {
    const { container } = render(
      <div>
        <Alert variant="destructive">
          <AlertDescription>Tugas gagal dipindah. Coba lagi.</AlertDescription>
        </Alert>
        <Separator />
        <Skeleton data-testid="skeleton-box" className="h-4 w-24" />
      </div>,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveClass("border-pri-high", "bg-surface", "text-pri-high");
    expect(screen.getByText("Tugas gagal dipindah. Coba lagi.")).toBeInTheDocument();

    const separator = container.querySelector('[data-slot="separator"]');
    expect(separator).toHaveClass("bg-line");

    const skeleton = screen.getByTestId("skeleton-box");
    expect(skeleton).toHaveClass("bg-line", "rounded-ctl");
  });

  it("merender Field, Textarea, Switch, dan Toaster memakai token murni Plain", async () => {
    const user = userEvent.setup();
    const manager = createToastManager();

    render(
      <Toaster toastManager={manager}>
        <Field data-invalid="true">
          <FieldLabel htmlFor="task-title">Judul tugas</FieldLabel>
          <Textarea id="task-title" aria-invalid="true" />
          <FieldError>Judul tugas wajib diisi</FieldError>
        </Field>
        <Switch aria-label="Mode gelap" />
      </Toaster>,
    );

    const textarea = screen.getByLabelText("Judul tugas");
    expect(textarea).toHaveClass("rounded-card", "border-line", "bg-surface", "aria-invalid:border-pri-high");
    expect(screen.getByText("Judul tugas wajib diisi")).toHaveClass("text-pri-high");

    const switchEl = screen.getByRole("switch", { name: "Mode gelap" });
    expect(switchEl).toHaveClass("data-checked:bg-accent", "data-unchecked:bg-line");
    await user.click(switchEl);
    expect(switchEl).toHaveAttribute("aria-checked", "true");

    manager.add({ title: "Tugas ditambahkan", type: "success" });
    expect(await screen.findByText("Tugas ditambahkan")).toBeInTheDocument();
  });
});
