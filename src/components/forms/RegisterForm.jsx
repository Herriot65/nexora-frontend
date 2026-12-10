import { translate as t } from "@/i18n/language";
import { useLanguage } from "@/i18n/useLanguage";
import GoogleSignIn from "../auth/GoogleSignIn";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema } from "../../schemas/registerSchema";
import { registerUser } from "../../api/auth.api";
import { useNavigate, Link } from "react-router-dom";
import LandingLink from "@/components/landing/LandingLink";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PasswordInput } from "./PasswordInput";
import { FormErrorBanner } from "./FormErrorBanner";
import { FieldError } from "./FieldError";

export default function RegisterForm() {
  useLanguage();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data) => {
    setServerError("");

    if (data.password !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match");
      return;
    }

    setConfirmPasswordError("");

    try {
      await registerUser(data);
      // Registration creates an account; login establishes the browser session.
      navigate("/login");
    } catch (error) {
      console.error(error);
      const responseData = error.response?.data;
      if (error.response?.status === 400 && responseData && typeof responseData === "object") {
        const fieldErrors = Object.entries(responseData).filter(([field]) =>
          ["email", "first_name", "last_name", "password"].includes(field)
        );
        for (const [field, messages] of fieldErrors) {
          setError(field, {
            type: "server",
            message: Array.isArray(messages) ? messages.join(" ") : String(messages),
          });
        }
        const detail = responseData.detail;
        setServerError(
          typeof detail === "string"
            ? detail
            : fieldErrors.length
              ? "Please review the highlighted fields."
              : "The server rejected the signup details. Please review them and try again."
        );
      } else if (!error.response) {
        setServerError("Could not reach the signup service. Please try again in a moment.");
      } else {
        setServerError("Unable to create your account right now. Please try again later.");
      }
    }
  };

  return (
    <Card className="w-full max-w-md border-border/60 bg-card/80 shadow-xl shadow-black/20 backdrop-blur-sm">
      <CardHeader className="space-y-1 text-center">
        <div className="flex justify-center mb-2">
          <img src="/nexora.png" alt="Nexora" className="h-16 w-16 rounded-xl" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">{t("Create account")}</CardTitle>
        <CardDescription>{t("Start tracking your trading performance today")}</CardDescription>
      </CardHeader>

      <CardContent>
        <GoogleSignIn />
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="first_name">{t("First name")}</Label>
              <Input
                id="first_name"
                type="text"
                placeholder="John"
                autoComplete="given-name"
                aria-invalid={!!errors.first_name}
                {...register("first_name")}
              />
              <FieldError message={errors.first_name?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="last_name">{t("Last name")}</Label>
              <Input
                id="last_name"
                type="text"
                placeholder="Doe"
                autoComplete="family-name"
                aria-invalid={!!errors.last_name}
                {...register("last_name")}
              />
              <FieldError message={errors.last_name?.message} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t("Password")}</Label>
            <PasswordInput
              id="password"
              placeholder="••••••••"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              {...register("password")}
            />
            <FieldError message={errors.password?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm_password">{t("Confirm password")}</Label>
            <PasswordInput
              id="confirm_password"
              placeholder="••••••••"
              autoComplete="new-password"
              aria-invalid={!!confirmPasswordError}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (confirmPasswordError) {
                  setConfirmPasswordError("");
                }
              }}
            />
            <FieldError message={confirmPasswordError} />
          </div>

          <Button className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? t("Creating account...") : t("Create account")}
          </Button>

          <p className="text-center text-sm text-muted-foreground">{t("Already have an account?")}{" "}
            <Link
              to="/login"
              className="font-medium text-primary transition-colors hover:text-primary/80 hover:underline"
            >{t("Sign in")}</Link>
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
