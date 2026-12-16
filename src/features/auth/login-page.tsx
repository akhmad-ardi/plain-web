import { useState, type SubmitEvent } from "react";
import { Link } from "react-router";
import { useAuth } from "@/app/providers/auth-context";
import { BrandLogo } from "@/components/brand-logo";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  mapAuthIssuesToFieldErrors,
  type AuthFieldErrors,
} from "@/features/auth/auth-form-utils";
import { MockPlainApiClient } from "@/lib/mock/mock-client";
import { DEFAULT_MOCK_EMAIL, DEFAULT_MOCK_PASSWORD } from "@/lib/mock/seed";
import { PlainApiError } from "@/lib/schemas/api-error";
import { LoginInputSchema } from "@/lib/schemas/auth";

export function LoginPage() {
  const { client, login } = useAuth();
  const isMockMode = client instanceof MockPlainApiClient;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFillDemo = () => {
    setEmail(DEFAULT_MOCK_EMAIL);
    setPassword(DEFAULT_MOCK_PASSWORD);
    setFieldErrors({});
    setFormError(null);
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = LoginInputSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(mapAuthIssuesToFieldErrors(parsed.error.issues));
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await login(parsed.data);
    } catch (err) {
      if (err instanceof PlainApiError) {
        setFormError(err.message);
      } else {
        setFormError("Gagal masuk ke akun. Coba lagi.");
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
          Masuk ke Plain
        </h1>
        <p className="text-[15px] leading-normal text-muted">
          Kelola proyek dan tugas tim Anda di satu tempat.
        </p>
      </header>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {formError ? (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        <Field data-invalid={Boolean(fieldErrors.email)}>
          <FieldLabel htmlFor="login-email">Email</FieldLabel>
          <Input
            id="login-email"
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
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
          />
          <FieldError id="login-email-error">{fieldErrors.email}</FieldError>
        </Field>

        <Field data-invalid={Boolean(fieldErrors.password)}>
          <FieldLabel htmlFor="login-password">Kata sandi</FieldLabel>
          <Input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Minimal 8 karakter"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
          />
          <FieldError id="login-password-error">{fieldErrors.password}</FieldError>
        </Field>

        <Button type="submit" variant="primary" disabled={isSubmitting} className="mt-1 w-full">
          {isSubmitting ? "Memproses..." : "Masuk"}
        </Button>
      </form>

      {isMockMode ? (
        <div className="flex items-center justify-between gap-2 rounded-ctl border border-line bg-bg px-3 py-2 text-[13px] text-muted">
          <span className="truncate">
            Akun demo: {DEFAULT_MOCK_EMAIL} / {DEFAULT_MOCK_PASSWORD}
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={handleFillDemo} className="h-7 px-2.5 text-[13px]">
            Isi akun demo
          </Button>
        </div>
      ) : null}

      <p className="flex items-center justify-center gap-1 text-[13px] leading-[1.4] text-muted">
        <span>Belum punya akun?</span>
        <Link to="/register" className="font-medium text-accent hover:underline">
          Daftar
        </Link>
      </p>
    </Card>
  );
}
