import { z } from "zod";
import {
  AuthSessionResponseSchema,
  LoginInputSchema,
  RegisterInputSchema,
  UserSchema,
} from "@/lib/schemas/auth";
import {
  CreateProjectInputSchema,
  ProjectResponseSchema,
  ProjectSchema,
  ProjectsResponseSchema,
  UpdateProjectInputSchema,
} from "@/lib/schemas/project";
import {
  CreateTaskInputSchema,
  HealthzResponseSchema,
  MoveTaskInputSchema,
  MoveTaskResponseSchema,
  TaskPrioritySchema,
  TaskResponseSchema,
  TaskSchema,
  TaskStatusSchema,
  TasksResponseSchema,
  UpdateTaskInputSchema,
} from "@/lib/schemas/task";

export type User = z.infer<typeof UserSchema>;
export type RegisterInput = z.infer<typeof RegisterInputSchema>;
export type LoginInput = z.infer<typeof LoginInputSchema>;
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

export type Project = z.infer<typeof ProjectSchema>;
export type CreateProjectInput = z.infer<typeof CreateProjectInputSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectInputSchema>;
export type ProjectResponse = z.infer<typeof ProjectResponseSchema>;
export type ProjectsResponse = z.infer<typeof ProjectsResponseSchema>;

export type TaskStatus = z.infer<typeof TaskStatusSchema>;
export type TaskPriority = z.infer<typeof TaskPrioritySchema>;
export type Task = z.infer<typeof TaskSchema>;
export type CreateTaskInput = z.input<typeof CreateTaskInputSchema>;
export type UpdateTaskInput = z.infer<typeof UpdateTaskInputSchema>;
export type MoveTaskInput = z.infer<typeof MoveTaskInputSchema>;
export type TaskResponse = z.infer<typeof TaskResponseSchema>;
export type TasksResponse = z.infer<typeof TasksResponseSchema>;
export type MoveTaskResponse = z.infer<typeof MoveTaskResponseSchema>;
export type HealthzResponse = z.infer<typeof HealthzResponseSchema>;

export interface PlainApiClient {
  register(input: RegisterInput): Promise<AuthSessionResponse>;
  login(input: LoginInput): Promise<AuthSessionResponse>;
  refresh(): Promise<AuthSessionResponse>;
  logout(): Promise<void>;

  listProjects(): Promise<ProjectsResponse>;
  createProject(input: CreateProjectInput): Promise<ProjectResponse>;
  updateProject(projectId: string, input: UpdateProjectInput): Promise<ProjectResponse>;
  deleteProject(projectId: string): Promise<void>;

  listTasks(projectId: string): Promise<TasksResponse>;
  createTask(projectId: string, input: CreateTaskInput): Promise<TaskResponse>;
  updateTask(taskId: string, input: UpdateTaskInput): Promise<TaskResponse>;
  moveTask(taskId: string, input: MoveTaskInput): Promise<MoveTaskResponse>;
  deleteTask(taskId: string): Promise<void>;

  healthz(): Promise<HealthzResponse>;
}
