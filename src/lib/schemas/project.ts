import { z } from "zod";

export const ProjectNameSchema = z
  .string({ error: "Nama proyek wajib diisi" })
  .trim()
  .min(1, "Nama proyek wajib diisi")
  .max(80, "Nama proyek maksimal 80 karakter");

export const ProjectSchema = z.object({
  id: z.uuid("ID proyek tidak valid"),
  owner_id: z.uuid("ID pemilik tidak valid"),
  name: ProjectNameSchema,
  task_count: z.number().int().min(0),
  created_at: z.string().min(1),
});

export const CreateProjectInputSchema = z.object({
  name: ProjectNameSchema,
});

export const UpdateProjectInputSchema = z.object({
  name: ProjectNameSchema,
});

export const ProjectResponseSchema = z.object({
  project: ProjectSchema,
});

export const ProjectsResponseSchema = z.object({
  projects: z.array(ProjectSchema),
});
