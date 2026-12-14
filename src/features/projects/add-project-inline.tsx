import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { useCreateProjectMutation } from "@/features/projects/use-projects";
import type { Project } from "@/lib/contracts";
import { PlainApiError } from "@/lib/schemas/api-error";
import { CreateProjectInputSchema } from "@/lib/schemas/project";

export interface AddProjectInlineProps {
  onCreated: (project: Project) => void;
}

export function AddProjectInline({ onCreated }: AddProjectInlineProps) {
  const createMutation = useCreateProjectMutation();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetForm = () => {
    setIsEditing(false);
    setName("");
    setErrorMessage(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = CreateProjectInputSchema.safeParse({ name });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Nama proyek wajib diisi");
      return;
    }

    setErrorMessage(null);
    try {
      const response = await createMutation.mutateAsync(parsed.data);
      resetForm();
      onCreated(response.project);
    } catch (err) {
      if (err instanceof PlainApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Gagal membuat proyek. Coba lagi.");
      }
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      resetForm();
    }
  };

  if (!isEditing) {
    return (
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className="shrink-0 cursor-pointer rounded-ctl border border-dashed border-line px-2.5 py-2 text-left text-[14px] leading-[1.4] whitespace-nowrap text-muted transition-colors hover:border-muted hover:text-ink md:w-full"
      >
        + Proyek baru
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex shrink-0 flex-col gap-1 md:w-full">
      <Input
        autoFocus
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          if (errorMessage) {
            setErrorMessage(null);
          }
        }}
        onKeyDown={handleKeyDown}
        placeholder="Nama proyek, lalu Enter"
        aria-label="Nama proyek baru"
        aria-invalid={Boolean(errorMessage)}
        aria-describedby={errorMessage ? "new-project-error" : undefined}
        disabled={createMutation.isPending}
        className="h-9 min-w-[180px] border-accent px-2.5 py-1.5 text-[14px] md:min-w-0"
      />
      {errorMessage ? (
        <p id="new-project-error" className="text-[12px] leading-[1.4] text-pri-high">
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}
