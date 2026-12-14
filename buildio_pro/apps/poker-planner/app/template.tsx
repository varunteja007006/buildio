import type { ReactNode } from "react";

export default function Template({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
      {children}
    </div>
  );
}
