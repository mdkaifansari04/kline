"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { loginAction, registerAction, type AuthFormState } from "@/app/(auth)/actions";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    mode === "login" ? loginAction : registerAction,
    {},
  );
  const fe = state.fieldErrors ?? {};
  const qs = next && next !== "/" ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <>
      <h1 className="text-2xl heading-tight">{mode === "login" ? "Sign in" : "Create account"}</h1>
      <p className="mt-1 text-sm text-muted">
        {mode === "login" ? "Sign in to check out and see your orders." : "An account keeps your orders in one place."}
      </p>

      <form action={action} className="mt-8 space-y-4" noValidate>
        <input type="hidden" name="next" value={next} />
        {state.error ? (
          <p role="alert" className="rounded-md border border-danger-line bg-danger-tint px-3 py-2 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        {mode === "register" ? (
          <Field label="Name" htmlFor="name" error={fe.name}>
            <Input id="name" name="name" autoComplete="name" defaultValue={state.values?.name} aria-invalid={Boolean(fe.name)} required />
          </Field>
        ) : null}
        <Field label="Email" htmlFor="email" error={fe.email}>
          <Input id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} aria-invalid={Boolean(fe.email)} required />
        </Field>
        <Field label="Password" htmlFor="password" error={fe.password} hint={mode === "register" ? "At least 8 characters" : undefined}>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            aria-invalid={Boolean(fe.password)}
            required
          />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Please wait" : mode === "login" ? "Sign in" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-muted">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href={`/register${qs}`} className="text-text underline underline-offset-4 hover:text-accent">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href={`/login${qs}`} className="text-text underline underline-offset-4 hover:text-accent">
              Sign in
            </Link>
          </>
        )}
      </p>
      {mode === "login" ? (
        <p className="mt-6 border-t border-border pt-6 text-xs text-muted">
          Demo customer: demo@keyline.test / demo12345
        </p>
      ) : null}
    </>
  );
}
