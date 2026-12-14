import { z } from "zod";

export const UserSchema = z.object({
  id: z.uuid("ID pengguna tidak valid"),
  email: z.email("Format email tidak valid"),
  created_at: z.string().min(1),
});

export const EmailInputSchema = z
  .string({ error: "Email wajib diisi" })
  .trim()
  .toLowerCase()
  .min(1, "Email wajib diisi")
  .max(254, "Email maksimal 254 karakter")
  .pipe(z.email("Format email tidak valid"));

export const RegisterInputSchema = z.object({
  email: EmailInputSchema,
  password: z
    .string({ error: "Kata sandi wajib diisi" })
    .min(8, "Kata sandi minimal 8 karakter")
    .max(72, "Kata sandi maksimal 72 karakter"),
});

export const LoginInputSchema = z.object({
  email: EmailInputSchema,
  password: z
    .string({ error: "Kata sandi wajib diisi" })
    .min(1, "Kata sandi wajib diisi"),
});

export const AuthSessionResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  user: UserSchema,
});
