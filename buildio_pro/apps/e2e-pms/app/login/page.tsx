import { redirect } from "next/navigation";

import { LoginForm } from "@/components/molecules/login-form";
import { AppHeader } from "@/components/organisms/app-header";
import { demoCredentials } from "@/lib/demo-credentials";
import { getSession } from "@/lib/session";

export default async function LoginPage() {
  if (await getSession()) redirect("/dashboard");

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <AppHeader />
      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <section className="pms-enter w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Open the E2E PMS demo workspace.
          </p>
          <LoginForm defaultValues={demoCredentials} />
        </section>
      </main>
    </div>
  );
}
