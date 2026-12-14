import type { ReactNode } from "react";

import { UserRegistration } from "./user-registration";

export function RoomSignInCard({
  className,
  illustration,
  title,
  guestNote,
  google,
  joinOnRegister,
}: Readonly<{
  className?: string;
  illustration: ReactNode;
  title: string;
  guestNote: string;
  google: ReactNode;
  joinOnRegister?: boolean;
}>) {
  return (
    <section className={className}>
      <div className="mb-7 text-center">
        {illustration}
        <h1 className="text-xs font-extrabold tracking-[0.18em] text-primary uppercase">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          A name is all you need to get started.
        </p>
      </div>
      <h2 className="mb-3 text-sm font-extrabold">Continue as guest</h2>
      <UserRegistration
        className="w-full"
        showGoogle={false}
        joinOnRegister={joinOnRegister}
      />
      <p className="mt-2 text-xs text-muted-foreground">{guestNote}</p>
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        <span>or</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="grid">{google}</div>
    </section>
  );
}
