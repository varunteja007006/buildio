"use client";

import { GoogleSignIn } from "@/components/molecules/google-sign-in";

export function AccountPanel() {
  return (
    <section className="rounded-3xl border bg-card p-6 text-card-foreground shadow-sm">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
        Your space awaits
      </p>
      <h2 className="mb-5 font-serif text-2xl font-semibold">
        Welcome to Floorly
      </h2>
      <GoogleSignIn />
    </section>
  );
}
