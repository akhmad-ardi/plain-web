import type { z } from "zod";
import type {
  AuthSessionResponse,
  CreateProjectInput,
  CreateTaskInput,
  HealthzResponse,
  LoginInput,
  MoveTaskInput,
  MoveTaskResponse,
  PlainApiClient,
  ProjectResponse,
  ProjectsResponse,
  RegisterInput,
  TaskResponse,
  TasksResponse,
  UpdateProjectInput,
  UpdateTaskInput,
} from "@/lib/contracts";
import {
  ApiErrorPayloadSchema,
  PlainApiError,
  type ApiErrorCode,
} from "@/lib/schemas/api-error";
import {
  AuthSessionResponseSchema,
  LoginInputSchema,
  RegisterInputSchema,
} from "@/lib/schemas/auth";
import {
  CreateProjectInputSchema,
  ProjectResponseSchema,
  ProjectsResponseSchema,
  UpdateProjectInputSchema,
} from "@/lib/schemas/project";
import {
  CreateTaskInputSchema,
  HealthzResponseSchema,
  MoveTaskInputSchema,
  MoveTaskResponseSchema,
  TaskResponseSchema,
  TasksResponseSchema,
  UpdateTaskInputSchema,
} from "@/lib/schemas/task";

const DEFAULT_API_BASE_URL = "/api/v1";

export interface HttpPlainApiClientOptions {
  baseUrl?: string;
  fetchFn?: typeof fetch;
  onSessionExpired?: () => void;
}

interface RequestOptions {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  auth: boolean;
  body?: unknown;
}

interface JsonRequestOptions<TSchema extends z.ZodType> extends RequestOptions {
  schema: TSchema;
}

function resolveDefaultBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  const base = configured && configured.length > 0 ? configured : DEFAULT_API_BASE_URL;
  return base.replace(/\/+$/, "") || DEFAULT_API_BASE_URL;
}

function normalizeBaseUrl(baseUrl?: string): string {
  const candidate = baseUrl?.trim();
  if (!candidate) {
    return resolveDefaultBaseUrl();
  }
  return candidate.replace(/\/+$/, "") || DEFAULT_API_BASE_URL;
}

function parseInput<TSchema extends z.ZodType>(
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

function parseResponse<TSchema extends z.ZodType>(
  schema: TSchema,
  raw: unknown,
): z.infer<TSchema> {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new PlainApiError(
      500,
      "internal_error",
      "Respons server tidak valid. Coba lagi.",
    );
  }
  return result.data;
}

function fallbackErrorForStatus(status: number): {
  code: ApiErrorCode;
  message: string;
} {
  switch (status) {
    case 400:
      return { code: "validation_failed", message: "Permintaan tidak valid" };
    case 401:
      return {
        code: "unauthorized",
        message: "Sesi tidak valid. Silakan masuk kembali.",
      };
    case 404:
      return { code: "not_found", message: "Data tidak ditemukan" };
    case 409:
      return { code: "conflict", message: "Data sudah ada" };
    case 429:
      return {
        code: "rate_limited",
        message: "Terlalu banyak percobaan. Coba lagi dalam satu menit.",
      };
    default:
      return {
        code: "internal_error",
        message: "Terjadi kendala pada server. Coba lagi.",
      };
  }
}

async function mapErrorResponse(response: Response): Promise<PlainApiError> {
  try {
    const rawText = await response.text();
    if (rawText.trim().length > 0) {
      const parsedJson: unknown = JSON.parse(rawText);
      const parsedError = ApiErrorPayloadSchema.safeParse(parsedJson);
      if (parsedError.success) {
        return new PlainApiError(
          response.status,
          parsedError.data.error.code,
          parsedError.data.error.message,
        );
      }
    }
  } catch {
    // Gunakan pemetaan fallback jika body bukan JSON valid
  }

  const fallback = fallbackErrorForStatus(response.status);
  return new PlainApiError(response.status, fallback.code, fallback.message);
}

export class HttpPlainApiClient implements PlainApiClient {
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;
  private readonly sessionExpiredListeners: Set<() => void>;
  private accessToken: string | null;
  private refreshPromise: Promise<AuthSessionResponse> | null;
  private interceptorRefreshPromise: Promise<void> | null;

  constructor(options: HttpPlainApiClientOptions = {}) {
    this.baseUrl = normalizeBaseUrl(options.baseUrl);
    this.fetchFn =
      options.fetchFn ?? ((input, init) => globalThis.fetch(input, init));
    this.sessionExpiredListeners = new Set();
    if (options.onSessionExpired) {
      this.sessionExpiredListeners.add(options.onSessionExpired);
    }
    this.accessToken = null;
    this.refreshPromise = null;
    this.interceptorRefreshPromise = null;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  clearAccessToken(): void {
    this.accessToken = null;
  }

  onSessionExpired(listener: () => void): () => void {
    this.sessionExpiredListeners.add(listener);
    return () => {
      this.sessionExpiredListeners.delete(listener);
    };
  }

  private notifySessionExpired(): void {
    for (const listener of [...this.sessionExpiredListeners]) {
      listener();
    }
  }

  private buildUrl(path: string): string {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `${this.baseUrl}${normalizedPath}`;
  }

  private refreshForRetry(originalError: PlainApiError): Promise<void> {
    if (this.interceptorRefreshPromise !== null) {
      return this.interceptorRefreshPromise;
    }

    const pending = (async () => {
      try {
        await this.refresh();
      } catch (refreshError) {
        this.accessToken = null;
        this.notifySessionExpired();
        if (refreshError instanceof PlainApiError && refreshError.status === 401) {
          throw refreshError;
        }
        throw originalError;
      }
    })().finally(() => {
      if (this.interceptorRefreshPromise === pending) {
        this.interceptorRefreshPromise = null;
      }
    });

    this.interceptorRefreshPromise = pending;
    return pending;
  }

  private async executeFetch(
    options: RequestOptions,
    allowRetry = true,
  ): Promise<Response> {
    const tokenUsed = options.auth ? this.accessToken : null;
    const headers = new Headers();
    headers.set("Accept", "application/json");

    const hasBody = options.body !== undefined;
    if (hasBody) {
      headers.set("Content-Type", "application/json");
    }

    if (options.auth && tokenUsed !== null) {
      headers.set("Authorization", `Bearer ${tokenUsed}`);
    }

    let response: Response;
    try {
      response = await this.fetchFn(this.buildUrl(options.path), {
        method: options.method,
        headers,
        body: hasBody ? JSON.stringify(options.body) : undefined,
        credentials: "include",
      });
    } catch {
      throw new PlainApiError(
        0,
        "internal_error",
        "Tidak dapat terhubung ke server. Periksa koneksi Anda dan coba lagi.",
      );
    }

    if (!response.ok) {
      const mappedError = await mapErrorResponse(response);

      if (options.auth && mappedError.status === 401) {
        if (allowRetry) {
          if (this.accessToken !== null && this.accessToken !== tokenUsed) {
            return this.executeFetch(options, false);
          }
          await this.refreshForRetry(mappedError);
          return this.executeFetch(options, false);
        }

        this.accessToken = null;
        this.notifySessionExpired();
      }

      throw mappedError;
    }

    return response;
  }

  private async requestJson<TSchema extends z.ZodType>(
    options: JsonRequestOptions<TSchema>,
  ): Promise<z.infer<TSchema>> {
    const response = await this.executeFetch(options);

    let rawJson: unknown;
    try {
      rawJson = await response.json();
    } catch {
      throw new PlainApiError(
        500,
        "internal_error",
        "Respons server tidak valid. Coba lagi.",
      );
    }

    return parseResponse(options.schema, rawJson);
  }

  private async requestNoContent(options: RequestOptions): Promise<void> {
    await this.executeFetch(options);
  }

  async register(input: RegisterInput): Promise<AuthSessionResponse> {
    const payload = parseInput(RegisterInputSchema, input);
    const session = await this.requestJson({
      method: "POST",
      path: "/auth/register",
      auth: false,
      body: payload,
      schema: AuthSessionResponseSchema,
    });
    this.accessToken = session.access_token;
    return session;
  }

  async login(input: LoginInput): Promise<AuthSessionResponse> {
    const payload = parseInput(LoginInputSchema, input);
    const session = await this.requestJson({
      method: "POST",
      path: "/auth/login",
      auth: false,
      body: payload,
      schema: AuthSessionResponseSchema,
    });
    this.accessToken = session.access_token;
    return session;
  }

  private async executeRefresh(): Promise<AuthSessionResponse> {
    try {
      const session = await this.requestJson({
        method: "POST",
        path: "/auth/refresh",
        auth: false,
        schema: AuthSessionResponseSchema,
      });
      this.accessToken = session.access_token;
      return session;
    } catch (error) {
      if (error instanceof PlainApiError && error.status === 401) {
        this.accessToken = null;
      }
      throw error;
    }
  }

  async refresh(): Promise<AuthSessionResponse> {
    if (this.refreshPromise !== null) {
      return this.refreshPromise;
    }

    const pending = this.executeRefresh().finally(() => {
      if (this.refreshPromise === pending) {
        this.refreshPromise = null;
      }
    });

    this.refreshPromise = pending;
    return pending;
  }

  async logout(): Promise<void> {
    try {
      await this.requestNoContent({
        method: "POST",
        path: "/auth/logout",
        auth: false,
      });
    } finally {
      this.accessToken = null;
    }
  }

  async listProjects(): Promise<ProjectsResponse> {
    return this.requestJson({
      method: "GET",
      path: "/projects",
      auth: true,
      schema: ProjectsResponseSchema,
    });
  }

  async createProject(input: CreateProjectInput): Promise<ProjectResponse> {
    const payload = parseInput(CreateProjectInputSchema, input);
    return this.requestJson({
      method: "POST",
      path: "/projects",
      auth: true,
      body: payload,
      schema: ProjectResponseSchema,
    });
  }

  async updateProject(
    projectId: string,
    input: UpdateProjectInput,
  ): Promise<ProjectResponse> {
    const payload = parseInput(UpdateProjectInputSchema, input);
    return this.requestJson({
      method: "PATCH",
      path: `/projects/${encodeURIComponent(projectId)}`,
      auth: true,
      body: payload,
      schema: ProjectResponseSchema,
    });
  }

  async deleteProject(projectId: string): Promise<void> {
    await this.requestNoContent({
      method: "DELETE",
      path: `/projects/${encodeURIComponent(projectId)}`,
      auth: true,
    });
  }

  async listTasks(projectId: string): Promise<TasksResponse> {
    return this.requestJson({
      method: "GET",
      path: `/projects/${encodeURIComponent(projectId)}/tasks`,
      auth: true,
      schema: TasksResponseSchema,
    });
  }

  async createTask(
    projectId: string,
    input: CreateTaskInput,
  ): Promise<TaskResponse> {
    const payload = parseInput(CreateTaskInputSchema, input);
    return this.requestJson({
      method: "POST",
      path: `/projects/${encodeURIComponent(projectId)}/tasks`,
      auth: true,
      body: payload,
      schema: TaskResponseSchema,
    });
  }

  async updateTask(
    taskId: string,
    input: UpdateTaskInput,
  ): Promise<TaskResponse> {
    const payload = parseInput(UpdateTaskInputSchema, input);
    return this.requestJson({
      method: "PATCH",
      path: `/tasks/${encodeURIComponent(taskId)}`,
      auth: true,
      body: payload,
      schema: TaskResponseSchema,
    });
  }

  async moveTask(
    taskId: string,
    input: MoveTaskInput,
  ): Promise<MoveTaskResponse> {
    const payload = parseInput(MoveTaskInputSchema, input);
    if (payload.after_id === taskId || payload.before_id === taskId) {
      throw new PlainApiError(
        400,
        "validation_failed",
        "Posisi tujuan tidak valid",
      );
    }
    return this.requestJson({
      method: "POST",
      path: `/tasks/${encodeURIComponent(taskId)}/move`,
      auth: true,
      body: payload,
      schema: MoveTaskResponseSchema,
    });
  }

  async deleteTask(taskId: string): Promise<void> {
    await this.requestNoContent({
      method: "DELETE",
      path: `/tasks/${encodeURIComponent(taskId)}`,
      auth: true,
    });
  }

  async healthz(): Promise<HealthzResponse> {
    return this.requestJson({
      method: "GET",
      path: "/healthz",
      auth: false,
      schema: HealthzResponseSchema,
    });
  }
}
