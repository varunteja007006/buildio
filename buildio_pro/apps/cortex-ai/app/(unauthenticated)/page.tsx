import { AppLegalLinks } from "@workspace/ui/components/app-legal-links";
import Link from "next/link";

export default function Home() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 py-20">
      <p className="mb-4 text-sm font-medium text-muted-foreground">
        Cortex · Buildio
      </p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
        Work with your documents.
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        Chat with your documents using retrieval-augmented generation, build AI
        agents, and extract structured information in a shared workspace.
      </p>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Sign in with Google or an email account to open your workspace. AI
        features send the prompts and relevant document content to the
        configured model providers. Review outputs before relying on them.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Link
          className="rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground"
          href="/sign-in"
        >
          Open Cortex
        </Link>
        <Link
          className="rounded-md border px-5 py-3 font-medium"
          href="/sign-up"
        >
          Create an account
        </Link>
      </div>
      <div className="mt-8 self-start">
        <AppLegalLinks />
      </div>
    </section>
  );
}
