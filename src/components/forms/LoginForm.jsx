import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import GoogleSignIn from "../auth/GoogleSignIn";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, Link } from "react-router-dom";
import LandingLink from "@/components/landing/LandingLink";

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
        {sessionExpired && <p role="status" className="mb-4 rounded-lg border border-border bg-secondary/50 p-3 text-sm text-muted-foreground">{t("Your session has expired. Please sign in again to continue.")}</p>}
        <label className="mb-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} />
          {t("Remember me on this device")}
        </label>
        <p className="mb-4 text-xs text-muted-foreground">{t("Use only on a personal device. Sign in again after 7 days away or 30 days total.")}</p>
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
            <div className="flex items-center justify-between">
              <Label htmlFor="password">{t("Password")}</Label>
              <Link
                to="/forgot-password"
                className="text-xs text-muted-foreground transition-colors hover:text-primary"
              >{t("Forgot password?")}</Link>
            </div>
            <PasswordInput
              id="password"
              placeholder="••••••••"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <FieldError message={errors.password?.message} />
          </div>

          <Button className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? t("Logging in...") : t("Sign in")}
          </Button>

          <p className="text-center text-sm text-muted-foreground">{t("Don't have an account?")}{" "}
            <Link
              to="/register"
              className="font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
            >{t("Create account")}</Link>
          </p>

          <div className="pt-1">
            <LandingLink
              className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>{t("Back to home")}</LandingLink>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
