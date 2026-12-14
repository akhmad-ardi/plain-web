import { z } from "zod";

export const ApiErrorCodeSchema = z.enum([
  "validation_failed",
  "unauthorized",
  "not_found",
  "conflict",
  "rate_limited",
  "internal_error",
]);

export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

export const ApiErrorDetailSchema = z.object({
  code: ApiErrorCodeSchema,
  message: z.string().min(1),
});

export const ApiErrorPayloadSchema = z.object({
  error: ApiErrorDetailSchema,
});

export type ApiErrorPayload = z.infer<typeof ApiErrorPayloadSchema>;

export class PlainApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly payload: ApiErrorPayload;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.name = "PlainApiError";
    this.status = status;
    this.code = code;
    this.payload = {
      error: {
        code,
        message,
      },
    };
  }
}
