import { z } from "zod";
import type {
  AuthSessionResponse,
  CreateProjectInput,
  CreateTaskInput,
  HealthzResponse,
  LoginInput,
  MoveTaskInput,
  MoveTaskResponse,
  PlainApiClient,
  Project,
  ProjectResponse,
  ProjectsResponse,
  RegisterInput,
  Task,
  TaskResponse,
  TasksResponse,
  UpdateProjectInput,
  UpdateTaskInput,
  User,
} from "@/lib/contracts";
import {
  DEFAULT_MOCK_PASSWORD,
  SEED_USER,
  createSeedBoardSnapshot,
  type MockBoardSnapshot,
} from "@/lib/mock/seed";
import {
  calculateMovePosition,
  getNextAppendPosition,
  rebalanceColumnTasks,
} from "@/lib/position";
import { PlainApiError } from "@/lib/schemas/api-error";
import { LoginInputSchema, RegisterInputSchema } from "@/lib/schemas/auth";
import {
  CreateProjectInputSchema,
  ProjectSchema,
  UpdateProjectInputSchema,
} from "@/lib/schemas/project";
import {
  CreateTaskInputSchema,
  MoveTaskInputSchema,
  TaskSchema,
  UpdateTaskInputSchema,
} from "@/lib/schemas/task";

export const MOCK_BOARD_STORAGE_KEY = "plain_mock_board_v1";

const ACCESS_TOKEN_TTL_SECONDS = 900;

const MockBoardSnapshotSchema = z.object({
  projects: z.array(ProjectSchema),
  tasks: z.array(TaskSchema),
});

const UuidSchema = z.uuid("ID tidak valid");

interface MockAccount {
  user: User;
  password: string;
}

interface InMemoryAuthSession {
  accessToken: string;
  user: User;
}

export interface MockClientOptions {
  storage?: Storage | null;
  autoSignInDefaultUser?: boolean;
}

function createUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  function hex(): string {
    return Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
  }
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-8${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function parseOrThrow<TSchema extends z.ZodType>(
  schema: TSchema,
  raw: unknown,
): z.infer<TSchema> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    const message = result.error.issues[0]?.message ?? "Data tidak valid";
    throw new PlainApiError(400, "validation_failed", message);
  }
  return result.data;
}

function readPersistedBoard(storage: Storage | null): MockBoardSnapshot {
  if (!storage) {
    return createSeedBoardSnapshot();
  }

  try {
    const raw = storage.getItem(MOCK_BOARD_STORAGE_KEY);
    if (!raw) {
      return createSeedBoardSnapshot();
    }
    const parsedJson: unknown = JSON.parse(raw);
    const validated = MockBoardSnapshotSchema.safeParse(parsedJson);
    return validated.success ? validated.data : createSeedBoardSnapshot();
  } catch {
    return createSeedBoardSnapshot();
  }
}

export class MockPlainApiClient implements PlainApiClient {
  private readonly storage: Storage | null;
  private accounts: Map<string, MockAccount>;
  private session: InMemoryAuthSession | null;
  private refreshActive: boolean;
  private board: MockBoardSnapshot;
  private failNextMove: boolean;

  constructor(options: MockClientOptions = {}) {
    const resolvedStorage =
      options.storage !== undefined
        ? options.storage
        : typeof localStorage !== "undefined"
          ? localStorage
          : null;

    this.storage = resolvedStorage;
    this.accounts = new Map([[SEED_USER.email, { user: SEED_USER, password: DEFAULT_MOCK_PASSWORD }]]);
    this.board = readPersistedBoard(this.storage);
    this.failNextMove = false;

    if (options.autoSignInDefaultUser ?? true) {
      this.session = {
        accessToken: `mock-jwt-${createUuid()}`,
        user: SEED_USER,
      };
      this.refreshActive = true;
    } else {
      this.session = null;
      this.refreshActive = false;
    }
  }

  setFailNextMove(shouldFail: boolean): void {
    this.failNextMove = shouldFail;
  }

  getCurrentUser(): User | null {
    return this.session?.user ?? null;
  }

  getAccessToken(): string | null {
    return this.session?.accessToken ?? null;
  }

  reset(autoSignInDefaultUser = true): void {
    if (this.storage) {
      try {
        this.storage.removeItem(MOCK_BOARD_STORAGE_KEY);
      } catch {
        // Abaikan error storage pada environment terbatas
      }
    }
    this.accounts = new Map([[SEED_USER.email, { user: SEED_USER, password: DEFAULT_MOCK_PASSWORD }]]);
    this.board = createSeedBoardSnapshot();
    this.failNextMove = false;
    this.session = autoSignInDefaultUser
      ? { accessToken: `mock-jwt-${createUuid()}`, user: SEED_USER }
      : null;
    this.refreshActive = autoSignInDefaultUser;
  }

  private persistBoard(): void {
    if (!this.storage) {
      return;
    }
    try {
      this.storage.setItem(MOCK_BOARD_STORAGE_KEY, JSON.stringify(this.board));
    } catch {
      // Abaikan quota/storage errors
    }
  }

  private requireAuthUser(): User {
    if (!this.session) {
      throw new PlainApiError(401, "unauthorized", "Sesi tidak valid. Silakan masuk kembali.");
    }
    return this.session.user;
  }

  private countProjectTasks(projectId: string): number {
    let count = 0;
    for (const task of this.board.tasks) {
      if (task.project_id === projectId) {
        count += 1;
      }
    }
    return count;
  }

  private requireOwnedProject(projectId: string, ownerId: string): Project {
    const idResult = UuidSchema.safeParse(projectId);
    if (!idResult.success) {
      throw new PlainApiError(404, "not_found", "Proyek tidak ditemukan");
    }
    const project = this.board.projects.find(
      (item) => item.id === idResult.data && item.owner_id === ownerId,
    );
    if (!project) {
      throw new PlainApiError(404, "not_found", "Proyek tidak ditemukan");
    }
    return project;
  }

  private requireOwnedTask(taskId: string, ownerId: string): Task {
    const idResult = UuidSchema.safeParse(taskId);
    if (!idResult.success) {
      throw new PlainApiError(404, "not_found", "Tugas tidak ditemukan");
    }
    const task = this.board.tasks.find((item) => item.id === idResult.data);
    if (!task) {
      throw new PlainApiError(404, "not_found", "Tugas tidak ditemukan");
    }
    const ownsProject = this.board.projects.some(
      (project) => project.id === task.project_id && project.owner_id === ownerId,
    );
    if (!ownsProject) {
      throw new PlainApiError(404, "not_found", "Tugas tidak ditemukan");
    }
    return task;
  }

  async register(input: RegisterInput): Promise<AuthSessionResponse> {
    const valid = parseOrThrow(RegisterInputSchema, input);
    if (this.accounts.has(valid.email)) {
      throw new PlainApiError(409, "conflict", "Email sudah terdaftar");
    }

    const newUser: User = {
      id: createUuid(),
      email: valid.email,
      created_at: nowIso(),
    };
    this.accounts.set(valid.email, { user: newUser, password: valid.password });

    const accessToken = `mock-jwt-${createUuid()}`;
    this.session = { accessToken, user: newUser };
    this.refreshActive = true;

    return {
      access_token: accessToken,
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      user: newUser,
    };
  }

  async login(input: LoginInput): Promise<AuthSessionResponse> {
    const valid = parseOrThrow(LoginInputSchema, input);
    const account = this.accounts.get(valid.email);
    if (!account || account.password !== valid.password) {
      throw new PlainApiError(401, "unauthorized", "Email atau kata sandi salah");
    }

    const accessToken = `mock-jwt-${createUuid()}`;
    this.session = { accessToken, user: account.user };
    this.refreshActive = true;

    return {
      access_token: accessToken,
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      user: account.user,
    };
  }

  async refresh(): Promise<AuthSessionResponse> {
    if (!this.refreshActive || !this.session) {
      throw new PlainApiError(401, "unauthorized", "Sesi telah berakhir. Silakan masuk kembali.");
    }

    const nextToken = `mock-jwt-${createUuid()}`;
    this.session = {
      accessToken: nextToken,
      user: this.session.user,
    };

    return {
      access_token: nextToken,
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      user: this.session.user,
    };
  }

  async logout(): Promise<void> {
    this.session = null;
    this.refreshActive = false;
  }

  async listProjects(): Promise<ProjectsResponse> {
    const user = this.requireAuthUser();
    const projects = this.board.projects
      .filter((project) => project.owner_id === user.id)
      .map((project) => ({
        ...project,
        task_count: this.countProjectTasks(project.id),
      }))
      .sort((a, b) => a.created_at.localeCompare(b.created_at));

    return { projects };
  }

  async createProject(input: CreateProjectInput): Promise<ProjectResponse> {
    const user = this.requireAuthUser();
    const valid = parseOrThrow(CreateProjectInputSchema, input);

    const project: Project = {
      id: createUuid(),
      owner_id: user.id,
      name: valid.name,
      task_count: 0,
      created_at: nowIso(),
    };

    this.board = {
      ...this.board,
      projects: [...this.board.projects, project],
    };
    this.persistBoard();

    return { project };
  }

  async updateProject(projectId: string, input: UpdateProjectInput): Promise<ProjectResponse> {
    const user = this.requireAuthUser();
    const valid = parseOrThrow(UpdateProjectInputSchema, input);
    const existing = this.requireOwnedProject(projectId, user.id);

    const updated: Project = {
      ...existing,
      name: valid.name,
      task_count: this.countProjectTasks(existing.id),
    };

    this.board = {
      ...this.board,
      projects: this.board.projects.map((item) => (item.id === existing.id ? updated : item)),
    };
    this.persistBoard();

    return { project: updated };
  }

  async deleteProject(projectId: string): Promise<void> {
    const user = this.requireAuthUser();
    const existing = this.requireOwnedProject(projectId, user.id);

    this.board = {
      projects: this.board.projects.filter((item) => item.id !== existing.id),
      tasks: this.board.tasks.filter((task) => task.project_id !== existing.id),
    };
    this.persistBoard();
  }

  async listTasks(projectId: string): Promise<TasksResponse> {
    const user = this.requireAuthUser();
    const project = this.requireOwnedProject(projectId, user.id);

    const tasks = this.board.tasks
      .filter((task) => task.project_id === project.id)
      .sort((a, b) => {
        if (a.status !== b.status) {
          return a.status.localeCompare(b.status);
        }
        return a.position - b.position;
      });

    return { tasks };
  }

  async createTask(projectId: string, input: CreateTaskInput): Promise<TaskResponse> {
    const user = this.requireAuthUser();
    const project = this.requireOwnedProject(projectId, user.id);
    const valid = parseOrThrow(CreateTaskInputSchema, input);

    const columnPositions = this.board.tasks
      .filter((task) => task.project_id === project.id && task.status === valid.status)
      .map((task) => task.position);

    const timestamp = nowIso();
    const newTask: Task = {
      id: createUuid(),
      project_id: project.id,
      title: valid.title,
      status: valid.status,
      priority: valid.priority,
      position: getNextAppendPosition(columnPositions),
      created_at: timestamp,
      updated_at: timestamp,
    };

    this.board = {
      ...this.board,
      tasks: [...this.board.tasks, newTask],
      projects: this.board.projects.map((item) =>
        item.id === project.id
          ? { ...item, task_count: this.countProjectTasks(project.id) + 1 }
          : item,
      ),
    };
    this.persistBoard();

    return { task: newTask };
  }

  async updateTask(taskId: string, input: UpdateTaskInput): Promise<TaskResponse> {
    const user = this.requireAuthUser();
    const existing = this.requireOwnedTask(taskId, user.id);
    const valid = parseOrThrow(UpdateTaskInputSchema, input);

    const updated: Task = {
      ...existing,
      title: valid.title ?? existing.title,
      priority: valid.priority ?? existing.priority,
      updated_at: nowIso(),
    };

    this.board = {
      ...this.board,
      tasks: this.board.tasks.map((task) => (task.id === existing.id ? updated : task)),
    };
    this.persistBoard();

    return { task: updated };
  }

  async moveTask(taskId: string, input: MoveTaskInput): Promise<MoveTaskResponse> {
    const user = this.requireAuthUser();
    const existing = this.requireOwnedTask(taskId, user.id);
    const valid = parseOrThrow(MoveTaskInputSchema, input);

    if (this.failNextMove) {
      this.failNextMove = false;
      throw new PlainApiError(500, "internal_error", "Tugas gagal dipindah. Coba lagi.");
    }

    if (valid.after_id === existing.id || valid.before_id === existing.id) {
      throw new PlainApiError(400, "validation_failed", "Posisi tujuan tidak valid");
    }

    const columnPeers = this.board.tasks
      .filter(
        (task) =>
          task.project_id === existing.project_id &&
          task.status === valid.status &&
          task.id !== existing.id,
      )
      .sort((a, b) => a.position - b.position);

    const afterTask = valid.after_id
      ? columnPeers.find((task) => task.id === valid.after_id)
      : null;
    const beforeTask = valid.before_id
      ? columnPeers.find((task) => task.id === valid.before_id)
      : null;

    if ((valid.after_id !== null && !afterTask) || (valid.before_id !== null && !beforeTask)) {
      throw new PlainApiError(400, "validation_failed", "Posisi tujuan tidak valid");
    }

    const { position, needsRebalance } = calculateMovePosition(
      afterTask ? afterTask.position : null,
      beforeTask ? beforeTask.position : null,
    );

    const movedTask: Task = {
      ...existing,
      status: valid.status,
      position,
      updated_at: nowIso(),
    };

    if (!needsRebalance) {
      this.board = {
        ...this.board,
        tasks: this.board.tasks.map((task) => (task.id === existing.id ? movedTask : task)),
      };
      this.persistBoard();
      return { task: movedTask, rebalanced: false };
    }

    const orderedWithMoved = [...columnPeers, movedTask].sort((a, b) => a.position - b.position);
    const rebalancedColumn = rebalanceColumnTasks(orderedWithMoved);
    const rebalancedMap = new Map(rebalancedColumn.map((task) => [task.id, task]));
    const updatedMovedTask = rebalancedMap.get(existing.id) ?? movedTask;

    this.board = {
      ...this.board,
      tasks: this.board.tasks.map((task) => rebalancedMap.get(task.id) ?? task),
    };
    this.persistBoard();

    return { task: updatedMovedTask, rebalanced: true };
  }

  async deleteTask(taskId: string): Promise<void> {
    const user = this.requireAuthUser();
    const existing = this.requireOwnedTask(taskId, user.id);

    this.board = {
      ...this.board,
      tasks: this.board.tasks.filter((task) => task.id !== existing.id),
      projects: this.board.projects.map((item) =>
        item.id === existing.project_id
          ? { ...item, task_count: Math.max(0, this.countProjectTasks(existing.project_id) - 1) }
          : item,
      ),
    };
    this.persistBoard();
  }

  async healthz(): Promise<HealthzResponse> {
    return { status: "ok", database: "ok" };
  }
}
