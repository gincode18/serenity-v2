"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Leaf } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "login" | "register";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isLogin = mode === "login";
  const title = isLogin ? "Sign in" : "Create account";
  const description = isLogin
    ? "Welcome back to Serenity."
    : "Your email must be on the allowlist to register.";
  const submitLabel = isLogin ? "Sign in" : "Create account";
  const altHref = isLogin ? "/register" : "/login";
  const altLabel = isLogin ? "Need an account? Register" : "Already registered? Sign in";

  async function handleSubmit(formData: FormData) {
    setError(null);
    const payload = {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    };
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Something went wrong.");
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card className="w-full max-w-sm border-emerald-100 shadow-sm dark:border-emerald-900/40">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
            <Leaf className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <CardTitle className="font-heading text-xl text-emerald-800 dark:text-emerald-300">
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={(fd) => startTransition(() => void handleSubmit(fd))}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email" className="text-emerald-700 dark:text-emerald-400">
                Email
              </Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password" className="text-emerald-700 dark:text-emerald-400">
                Password
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                required
                minLength={8}
              />
            </div>
            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : null}
            <Button
              type="submit"
              disabled={pending}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {pending ? "Working…" : submitLabel}
            </Button>
            <Link
              href={altHref}
              className="text-center text-sm text-muted-foreground hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              {altLabel}
            </Link>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
