import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import GoogleSignIn from "../auth/GoogleSignIn";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, Link } from "react-router-dom";

import { useAuth } from "../../auth/useAuth";
import { loginSchema } from "../../schemas/loginSchema";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PasswordInput } from "./PasswordInput";
import { FormErrorBanner } from "./FormErrorBanner";
import { FieldError } from "./FieldError";

export default function LoginForm({ sessionExpired = false }) {
  useLanguage();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [rememberMe, setRememberMe] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    setServerError("");

    try {
      await login({ ...data, remember_me: rememberMe });
      navigate("/dashboard");
    } catch (error) {
      console.error(error);
      setServerError([400, 401].includes(error.response?.status)
        ? "Invalid email or password. Please try again."
        : "Unable to sign in right now. Check your connection and try again.");
    }
  };

  return (
    <Card className="w-full max-w-md border-border/60 bg-card/80 shadow-xl shadow-black/20 backdrop-blur-sm">
      <CardHeader className="space-y-1 text-center">
        <div className="flex justify-center mb-2">
          <img src="/nexora.png" alt="Nexora" className="h-12 w-12 rounded-xl" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">{t("Welcome back")}</CardTitle>
        <CardDescription>{t("Sign in to your Nexora account")}</CardDescription>
      </CardHeader>

      <CardContent>
        {sessionExpired && <p role="status" className="mb-5 rounded-lg border border-hairline bg-surface-raised px-3 py-2.5 text-[13px] text-ink-secondary">{t("Your session has expired. Please sign in again to continue.")}</p>}
        <GoogleSignIn rememberMe={rememberMe} />
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormErrorBanner message={serverError} />

          <div className="space-y-2">
            <Label htmlFor="email">{t("Email")}</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              aria-invalid={!!errors.email}
              {...register("email")}
            />
            <FieldError message={errors.email?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t("Password")}</Label>
            <PasswordInput
              id="password"
              placeholder={t("Enter your password")}
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <FieldError message={errors.password?.message} />
          </div>

          {/* Right before signing in, next to the password help, where the choice is made. */}
          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-secondary" title={t("Use only on a personal device. Sign in again after 7 days away or 30 days total.")}>
              <input type="checkbox" className="size-4 cursor-pointer rounded accent-primary" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} />
              {t("Keep me signed in")}
            </label>
            <Link to="/forgot-password" className="text-[13px] text-ink-muted transition-colors hover:text-primary">{t("Forgot password?")}</Link>
          </div>

          <Button className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? t("Logging in...") : t("Sign in")}
          </Button>

          <p className="pt-1 text-center text-sm text-muted-foreground">{t("New to Nexora?")}{" "}
            <Link
              to="/register"
              className="font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
            >{t("Create account")}</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
