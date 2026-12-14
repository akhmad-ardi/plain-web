import { useState, type SubmitEvent } from "react";
import { Link } from "react-router";
import { useAuth } from "@/app/providers/auth-context";
import { BrandLogo } from "@/components/brand-logo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  mapAuthIssuesToFieldErrors,
  type AuthFieldErrors,
} from "@/features/auth/auth-form-utils";
import { PlainApiError } from "@/lib/schemas/api-error";
import { RegisterInputSchema } from "@/lib/schemas/auth";

export function RegisterPage() {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = RegisterInputSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(mapAuthIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await register(parsed.data);
    } catch (err) {
      if (err instanceof PlainApiError) {
        if (err.code === "conflict") {
          setFieldErrors({ email: err.message });
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError("Gagal membuat akun. Coba lagi.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-100 gap-5 p-6 md:p-8">
      <BrandLogo />

      <header className="flex flex-col gap-1">
        <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-ink">
          Buat akun Plain
        </h1>
        <p className="text-[15px] leading-normal text-muted">
          Mulai atur proyek dan tugas tim Anda dalam hitungan menit.
        </p>
      </header>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-col gap-1">
          <Label htmlFor="register-email">Email</Label>
          <Input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nama@perusahaan.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
          />
          {fieldErrors.email ? (
            <p id="register-email-error" className="text-[13px] leading-[1.4] text-pri-high">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <Label htmlFor="register-password">Kata sandi</Label>
          <Input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "register-password-error" : undefined}
          />
          {fieldErrors.password ? (
            <p id="register-password-error" className="text-[13px] leading-[1.4] text-pri-high">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <Button type="submit" variant="primary" disabled={isSubmitting} className="mt-1 w-full">
          {isSubmitting ? "Memproses..." : "Daftar"}
        </Button>
      </form>

      <p className="flex items-center justify-center gap-1 text-[13px] leading-[1.4] text-muted">
        <span>Sudah punya akun?</span>
        <Link to="/login" className="font-medium text-accent hover:underline">
          Masuk
        </Link>
      </p>
    </Card>
  );
}
