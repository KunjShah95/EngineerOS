"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowRight } from "lucide-react";

import { AuthSplit } from "@/components/auth/AuthSplit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { nextPathFromLocation } from "@/lib/next-path";
import { AuthSwitchLink } from "@/components/auth/AuthSwitchLink";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SetupNotice } from "@/components/supabase/SetupNotice";
import { GitHubSignInButton, OAuthDivider, OAuthErrorNotice } from "@/components/auth/GitHubSignInButton";

const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  const onSubmit = async (values: LoginValues) => {
    setError(null);
    const supabase = createClient();
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (authError) {
      setError(authError.message);
      return;
    }

    queryClient.clear();
    router.push(nextPathFromLocation());
    router.refresh();
  };

  return (
    <AuthSplit
      footer={
        <>
          New to EngineerOS?{" "}
          <AuthSwitchLink to="/register" className="font-medium text-foreground underline decoration-border-default underline-offset-4 hover:decoration-accent">
            Create an account
          </AuthSwitchLink>
        </>
      }
    >
      <h1 className="font-serif-display text-4xl font-normal tracking-[-0.03em]">Welcome back</h1>
      <p className="mt-2 text-sm text-secondary">Log in to your workspace.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
        <OAuthErrorNotice />
        <GitHubSignInButton />
        <OAuthDivider />

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            className="h-10"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          {errors.email ? <p className="text-xs text-danger">{errors.email.message}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            className="h-10"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password ? <p className="text-xs text-danger">{errors.password.message}</p> : null}
        </div>

        {error ? (
          <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="h-10 w-full" disabled={isSubmitting}>
          {isSubmitting ? "Logging in…" : "Log in"}
          {!isSubmitting && <ArrowRight className="size-4" strokeWidth={1.5} />}
        </Button>
      </form>
    </AuthSplit>
  );
}
