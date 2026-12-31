import { cn } from "@workspace/ui/lib/utils";
import Link from "next/link";
import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { MarkdownCodeBlock } from "@/components/markdown/markdown-code-block";

type CodeElementProps = {
  className?: string;
  children?: ReactNode;
};

const components: Components = {
  // Block code: take the fenced content from the `code` child and render the
  // shared CodeBlock parts instead of a plain <pre>.
  pre({ children }) {
    const child = Children.toArray(children)[0];
    if (!isValidElement<CodeElementProps>(child)) return <>{children}</>;
    const text = String(child.props.children ?? "").replace(/\n$/, "");
    const language =
      /language-([\w-]+)/.exec(child.props.className ?? "")?.[1] ?? null;
    return <MarkdownCodeBlock code={text} language={language} />;
  },
  code({ children, className }) {
    return (
      <code
        className={cn(
          "rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.875em]",
          className,
        )}
      >
        {children}
      </code>
    );
  },
  a({ href, children }) {
    if (!href) return <span>{children}</span>;
    if (href.startsWith("/")) {
      return (
        <Link
          href={href}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {children}
        </Link>
      );
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-primary underline-offset-4 hover:underline"
      >
        {children}
      </a>
    );
  },
  h2({ children }) {
    return (
      <h2 className="mt-10 scroll-mt-20 border-b pb-2 text-2xl font-semibold tracking-tight first:mt-0">
        {children}
      </h2>
    );
  },
  h3({ children }) {
    return (
      <h3 className="mt-8 scroll-mt-20 text-xl font-semibold tracking-tight">
        {children}
      </h3>
    );
  },
  h4({ children }) {
    return <h4 className="mt-6 text-lg font-semibold">{children}</h4>;
  },
  p({ children }) {
    return <p className="my-4 leading-7 text-foreground/90">{children}</p>;
  },
  ul({ children }) {
    return (
      <ul className="my-4 list-disc space-y-1.5 ps-6 marker:text-muted-foreground">
        {children}
      </ul>
    );
  },
  ol({ children }) {
    return (
      <ol className="my-4 list-decimal space-y-1.5 ps-6 marker:text-muted-foreground">
        {children}
      </ol>
    );
  },
  li({ children }) {
    return <li className="leading-7">{children}</li>;
  },
  blockquote({ children }) {
    return (
      <blockquote className="my-6 rounded-e-xl border-s-4 border-primary/50 bg-primary/5 px-4 py-1 text-muted-foreground [&>p]:my-2">
        {children}
      </blockquote>
    );
  },
  table({ children }) {
    return (
      <div className="my-6 overflow-x-auto rounded-xl border">
        <table className="w-full border-collapse text-sm [&_td]:border-b [&_td]:px-3 [&_td]:py-2 [&_th]:border-b [&_th]:bg-muted/50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-start [&_th]:font-semibold">
          {children}
        </table>
      </div>
    );
  },
  hr() {
    return <hr className="my-8 border-border" />;
  },
  img({ src, alt }) {
    if (typeof src !== "string") return null;
    // eslint-disable-next-line @next/next/no-img-element -- static export, no next/image optimization
    return <img src={src} alt={alt ?? ""} className="my-6 max-w-full rounded-xl" />;
  },
};

export function MarkdownRenderer({ markdown }: { markdown: string }) {
  return (
    <div className="min-w-0 text-base">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
