"use client";

import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { api } from "@workspace/floorly-convex-backend/convex/_generated/api";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { useState, type SyntheticEvent } from "react";

import { GoogleSignIn } from "@/components/molecules/google-sign-in";

export function AccountPanel() {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const login = useSignInWithUsernamePassword(api.auth);
  const register = useSignUpWithUsernamePassword(api.auth);
  const pending = login.pending || register.pending;

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const credentials = {
      username: String(form.get("username")).trim(),
      password: String(form.get("password")),
    };
    const result = await (creating
      ? register.signUp(credentials)
      : login.signIn(credentials));
    if (result.status !== "complete")
      setError(
        result.status === "error" && result.userError.error === "OTHER_ERROR"
          ? "We couldn't connect. Please try again."
          : creating
            ? "Couldn't create this account. Try a different username and a longer password."
            : "Check your username and password, then try again.",
      );
  }

  return (
    <section className="rounded-3xl border border-emerald-900/10 bg-white p-6 shadow-sm">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
        Your space awaits
      </p>
      <h2 className="mb-5 text-2xl font-semibold">
        {creating ? "Make yourself at home" : "Welcome back"}
      </h2>
      <GoogleSignIn />
      <details className="mt-5">
        <summary className="cursor-pointer text-center text-sm text-stone-500">
          Use a username instead
        </summary>
        <form onSubmit={submit} className="mt-4 grid gap-4">
          <label className="grid gap-2 text-sm">
            Username
            <Input
              name="username"
              required
              minLength={3}
              maxLength={40}
              autoComplete="username"
              pattern="[a-zA-Z0-9_-]+"
              title="Letters, numbers, underscores and hyphens"
            />
          </label>
          <label className="grid gap-2 text-sm">
            Password
            <Input
              name="password"
              type="password"
              required
              minLength={creating ? 12 : 1}
              maxLength={128}
              autoComplete={creating ? "new-password" : "current-password"}
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? "One moment…" : creating ? "Create account" : "Sign in"}
          </Button>
        </form>
        <Button
          className="mt-3 w-full"
          variant="ghost"
          disabled={pending}
          onClick={() => {
            setCreating(!creating);
            setError(null);
          }}
        >
          {creating
            ? "Already have an account? Sign in"
            : "New here? Create an account"}
        </Button>
        {creating && (
          <p className="mt-3 text-xs text-stone-500">
            Save your password. Account recovery is not available in this first
            version.
          </p>
        )}
      </details>
    </section>
  );
}
