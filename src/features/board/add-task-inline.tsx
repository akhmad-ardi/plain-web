import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Field, FieldError } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { CreateTaskInput, TaskStatus } from "@/lib/contracts";
import { PlainApiError } from "@/lib/schemas/api-error";
import { CreateTaskInputSchema } from "@/lib/schemas/task";

export interface AddTaskInlineProps {
  status: TaskStatus;
  columnTitle: string;
  onCreate: (input: CreateTaskInput) => Promise<void>;
}

export function AddTaskInline({ status, columnTitle, onCreate }: AddTaskInlineProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const errorId = `add-task-error-${status}`;

  const resetForm = () => {
    setIsEditing(false);
    setTitle("");
    setErrorMessage(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = CreateTaskInputSchema.safeParse({ title, status });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Judul tugas wajib diisi");
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await onCreate({ title: parsed.data.title, status: parsed.data.status });
      resetForm();
    } catch (err) {
      if (err instanceof PlainApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Gagal menambahkan tugas. Coba lagi.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      resetForm();
      return;
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  if (!isEditing) {
    return (
      <button
        type="button"
        onClick={() => setIsEditing(true)}
        className="w-full cursor-pointer rounded-card border border-dashed border-line px-3.5 py-2.5 text-left text-[15px] leading-[1.5] text-muted transition-colors hover:border-muted hover:text-ink"
      >
        + Tambah tugas
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field data-invalid={Boolean(errorMessage)}>
        <Textarea
          autoFocus
          rows={2}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (errorMessage) {
              setErrorMessage(null);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder="Judul tugas, lalu Enter"
          aria-label={`Judul tugas baru di kolom ${columnTitle}`}
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={errorMessage ? errorId : undefined}
          disabled={isSubmitting}
          className="min-h-14 resize-none border-accent"
        />
        <FieldError id={errorId}>{errorMessage}</FieldError>
      </Field>
    </form>
  );
}
