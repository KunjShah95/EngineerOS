"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowRight, MailCheck } from "lucide-react";

import { AuthSplit } from "@/components/auth/AuthSplit";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { nextPathFromLocation } from "@/lib/next-path";
import { AuthSwitchLink } from "@/components/auth/AuthSwitchLink";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SetupNotice } from "@/components/supabase/SetupNotice";
import { GitHubSignInButton, OAuthDivider } from "@/components/auth/GitHubSignInButton";

const registerSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type RegisterValues = z.infer<typeof registerSchema>;

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthSplit
      footer={
        <>
          Already have an account?{" "}
          <AuthSwitchLink to="/login" className="font-medium text-foreground underline decoration-border-default underline-offset-4 hover:decoration-accent">
            Log in
          </AuthSwitchLink>
        </>
      }
    >
      {children}
    </AuthSplit>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  if (confirmSent) {
    return (
      <AuthShell>
        <div className="text-center">
          <div className="mx-auto mb-5 flex size-11 items-center justify-center rounded-xl bg-accent-muted ring-1 ring-accent/20">
            <MailCheck className="size-5 text-accent" strokeWidth={1.5} />
          </div>
          <h1 className="font-serif-display text-[1.75rem] font-normal tracking-[-0.015em]">
            Check your email
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            We sent a confirmation link to{" "}
            <span className="font-medium text-foreground">{confirmSent}</span>.
            Click it to finish creating your account. You&apos;ll be signed in and taken straight back.
          </p>
          <div className="mt-6">
            <AuthSwitchLink to="/login" className="text-sm font-medium text-accent hover:text-accent-hover">
              Back to login
            </AuthSwitchLink>
          </div>
        </div>
      </AuthShell>
    );
  }

  const onSubmit = async (values: RegisterValues) => {
    setError(null);
    const supabase = createClient();
    const { data, error: authError } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      // The confirmation link signs them in and lands them where they were
      // headed (checkout, an invite), not on a "now log in" dead end.
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPathFromLocation())}` },
    });

    if (authError) {
      setError(authError.message);
      return;
    }

    if (data.session) {
      // Email confirmation disabled — session already exists, head to the app.
      // Honour `next` so an invited account lands back on /invite/<token>, which
      // is the only page that can finish the acceptance.
      queryClient.clear();
      router.push(nextPathFromLocation());
      router.refresh();
    } else {
      // Confirmation email required.
      setConfirmSent(values.email);
    }
  };

  return (
    <AuthShell>
      <h1 className="font-serif-display text-4xl font-normal tracking-[-0.03em]">Create your account</h1>
      <p className="mt-2 text-sm text-secondary">Free for one person. Your workspace is created for you.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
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
            placeholder="At least 8 characters"
            autoComplete="new-password"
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
          {isSubmitting ? "Creating account…" : "Create account"}
          {!isSubmitting && <ArrowRight className="size-4" strokeWidth={1.5} />}
        </Button>
      </form>
    </AuthShell>
  );
}
