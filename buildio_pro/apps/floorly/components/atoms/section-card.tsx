import type { HTMLAttributes, ReactNode } from "react";

type SectionCardProps = HTMLAttributes<HTMLElement> & {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  action?: ReactNode;
};

export function SectionCard({
  title,
  eyebrow,
  children,
  action,
  className = "",
  ...props
}: SectionCardProps) {
  return (
    <section className={`floorly-card ${className}`} {...props}>
      <header className="floorly-card-heading">
        <div>
          {eyebrow && <p className="floorly-eyebrow">{eyebrow}</p>}
          <h2>{title}</h2>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
