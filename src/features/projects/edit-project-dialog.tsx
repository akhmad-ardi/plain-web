import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Project, UpdateProjectInput } from "@/lib/contracts";
import { PlainApiError } from "@/lib/schemas/api-error";
import { UpdateProjectInputSchema } from "@/lib/schemas/project";

export interface EditProjectDialogProps {
  project: Project | null;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (projectId: string, input: UpdateProjectInput) => Promise<void>;
}

interface EditProjectFormProps {
  project: Project;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (projectId: string, input: UpdateProjectInput) => Promise<void>;
}

function EditProjectForm({
  project,
  isSaving,
  onCancel,
  onSave,
}: EditProjectFormProps) {
  const [name, setName] = useState(project.name);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = UpdateProjectInputSchema.safeParse({ name });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Nama proyek wajib diisi");
      return;
    }

    setErrorMessage(null);
    try {
      await onSave(project.id, parsed.data);
    } catch (err) {
      if (err instanceof PlainApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Gagal mengubah nama proyek. Coba lagi.");
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="edit-project-name">Nama proyek</Label>
        <Input
          id="edit-project-name"
          autoFocus
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (errorMessage) {
              setErrorMessage(null);
            }
          }}
          placeholder="Nama proyek"
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={errorMessage ? "edit-project-name-error" : undefined}
          disabled={isSaving}
        />
        {errorMessage ? (
          <p id="edit-project-name-error" className="text-[13px] leading-[1.4] text-pri-high">
            {errorMessage}
          </p>
        ) : null}
      </div>

      <DialogFooter>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={isSaving}>
          Batal
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={isSaving}>
          {isSaving ? "Menyimpan..." : "Simpan"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditProjectDialog({
  project,
  isSaving,
  onCancel,
  onSave,
}: EditProjectDialogProps) {
  return (
    <Dialog
      open={project !== null}
      onOpenChange={(open) => {
        if (!open && !isSaving) {
          onCancel();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ubah nama proyek</DialogTitle>
          <DialogDescription>
            Perbarui nama proyek untuk membedakan pekerjaan di daftar sidebar.
          </DialogDescription>
        </DialogHeader>

        {project ? (
          <EditProjectForm
            key={project.id}
            project={project}
            isSaving={isSaving}
            onCancel={onCancel}
            onSave={onSave}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
