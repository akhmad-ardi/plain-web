import { z } from "zod";

export const TaskStatusSchema = z.enum(["todo", "doing", "done"], {
  error: "Status tugas tidak valid",
});

export const TaskPrioritySchema = z.enum(["low", "medium", "high"], {
  error: "Prioritas tugas tidak valid",
});

export const TaskTitleSchema = z
  .string({ error: "Judul tugas wajib diisi" })
  .trim()
  .min(1, "Judul tugas wajib diisi")
  .max(200, "Judul tugas maksimal 200 karakter");

export const TaskSchema = z.object({
  id: z.uuid("ID tugas tidak valid"),
  project_id: z.uuid("ID proyek tidak valid"),
  title: TaskTitleSchema,
  status: TaskStatusSchema,
  priority: TaskPrioritySchema,
  position: z.number().finite(),
  created_at: z.string().min(1),
  updated_at: z.string().min(1),
});

export const CreateTaskInputSchema = z.object({
  title: TaskTitleSchema,
  status: TaskStatusSchema.optional().default("todo"),
  priority: TaskPrioritySchema.optional().default("medium"),
});

export const UpdateTaskInputSchema = z
  .object({
    title: TaskTitleSchema.optional(),
    priority: TaskPrioritySchema.optional(),
  })
  .refine(
    (data) => data.title !== undefined || data.priority !== undefined,
    { message: "Minimal satu bidang harus diubah" },
  );

export const MoveTaskInputSchema = z
  .object({
    status: TaskStatusSchema,
    after_id: z.uuid("Posisi tujuan tidak valid").nullable(),
    before_id: z.uuid("Posisi tujuan tidak valid").nullable(),
  })
  .refine(
    (data) => !(data.after_id !== null && data.after_id === data.before_id),
    { message: "Posisi tujuan tidak valid" },
  );

export const TaskResponseSchema = z.object({
  task: TaskSchema,
});

export const TasksResponseSchema = z.object({
  tasks: z.array(TaskSchema),
});

export const MoveTaskResponseSchema = z.object({
  task: TaskSchema,
  rebalanced: z.boolean(),
});

export const HealthzResponseSchema = z.object({
  status: z.literal("ok"),
  database: z.literal("ok"),
});
