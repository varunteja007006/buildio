import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@workspace/ui/components/code-block";

/** Fenced code block built from the shared UI CodeBlock parts. */
export function MarkdownCodeBlock({
  code,
  language,
}: {
  code: string;
  language: string | null;
}) {
  return (
    <CodeBlock className="my-6">
      <CodeBlockHeader>
        <CodeBlockTitle>{language ?? "plaintext"}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={code} aria-label="Copy code" />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent>{code}</CodeBlockContent>
    </CodeBlock>
  );
}
