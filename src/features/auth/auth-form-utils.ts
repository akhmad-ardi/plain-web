import { z } from "zod";

export interface AuthFieldErrors {
  email?: string;
  password?: string;
}

export function mapAuthIssuesToFieldErrors(
  issues: readonly z.core.$ZodIssue[],
): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (key === "email" && !errors.email) {
      errors.email = issue.message;
    } else if (key === "password" && !errors.password) {
      errors.password = issue.message;
    }
  }
  return errors;
}
