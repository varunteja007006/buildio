"use client";

import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { MessageCircle, Send } from "lucide-react";
import { useEffect, useRef, useState, type SyntheticEvent } from "react";

import type { OfficeMessage } from "../../lib/types";
import { SectionCard } from "../atoms/section-card";

export function ChatPanel({
  messages,
  onSend,
  disabled = false,
}: {
  messages: OfficeMessage[];
  onSend: (text: string) => Promise<void>;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const log = bottomRef.current?.parentElement;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages]);

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message || pending || disabled) return;
    setPending(true);
    setError(null);
    try {
      await onSend(message);
      setText("");
    } catch {
      setError("Your message didn’t send. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <SectionCard
      title="Office chat"
      eyebrow="Say hello"
      action={<MessageCircle size={17} className="text-muted-foreground" />}
    >
      <div className="floorly-chat-log" aria-live="polite">
        {messages.length ? (
          messages.map((message) => (
            <article className="floorly-chat-message" key={message.id}>
              <div>
                <strong>{message.name}</strong>
                <time dateTime={new Date(message.createdAt).toISOString()}>
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </time>
              </div>
              <p>{message.text}</p>
            </article>
          ))
        ) : (
          <p className="floorly-chat-empty">
            A quiet moment. Start the conversation.
          </p>
        )}
        <div ref={bottomRef} />
      </div>
      {error && (
        <p className="floorly-inline-error" role="alert">
          {error}
        </p>
      )}
      <form className="floorly-chat-form" onSubmit={submit}>
        <Input
          aria-label="Write a message"
          maxLength={500}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Write a message…"
          disabled={disabled || pending}
        />
        <Button
          size="icon"
          aria-label="Send message"
          disabled={disabled || pending || !text.trim()}
        >
          <Send />
        </Button>
      </form>
    </SectionCard>
  );
}
