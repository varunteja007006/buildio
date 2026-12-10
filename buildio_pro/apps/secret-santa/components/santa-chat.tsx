"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { SANTA_CHAT_MESSAGE_LIMIT } from "@workspace/games-convex-backend/convex/lib/santaChatReaction";
import {
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
} from "@workspace/ui/components/animate-ui/components/base/tabs";
import { Button } from "@workspace/ui/components/button";
import { Popover, PopoverContent } from "@workspace/ui/components/popover";
import { Textarea } from "@workspace/ui/components/textarea";
import { useMutation, useQuery } from "convex/react";
import { CheckIcon, XIcon } from "lucide-react";
import { type SubmitEvent, useId, useRef, useState } from "react";

import { UnreadBadge } from "@/components/atoms/unread-badge";
import { SantaChatTrigger } from "@/components/molecules/santa-chat-trigger";

import {
  type ChatProps,
  type ChatView,
  ChatHistory,
  chatError,
} from "./santa-chat-history";

const chatTabs = [
  { value: "mySanta", label: "Message my Santa" },
  { value: "myMatch", label: "My match" },
] as const;

export function SantaChat({
  recipientName,
  ...props
}: ChatProps & { recipientName: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<ChatView>("mySanta");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const composing = useRef(false);
  const shortcutHintId = useId();
  const sendMessage = useMutation(api.santaChat.sendMessage);
  const unread = useQuery(api.santaChat.getUnread, props);
  const santaUnread = unread?.mySanta.count ?? 0;
  const matchUnread = unread?.myMatch.count ?? 0;

  async function send(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      await sendMessage({ ...props, message: draft });
      setDraft("");
    } catch (error) {
      setError(chatError(error, "Could not send your message. Try again."));
    } finally {
      setSending(false);
    }
  }

  return (
    <Popover
      modal={false}
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        if (
          !nextOpen &&
          (eventDetails.reason === "outside-press" ||
            eventDetails.reason === "focus-out")
        ) {
          eventDetails.cancel();
          return;
        }
        if (nextOpen) {
          setView(matchUnread && !santaUnread ? "myMatch" : "mySanta");
        }
        composing.current = false;
        setOpen(nextOpen);
      }}
    >
      <SantaChatTrigger unread={santaUnread + matchUnread} />
      <PopoverContent
        align="end"
        side="top"
        sideOffset={12}
        positionMethod="fixed"
        collisionPadding={12}
        aria-labelledby="santa-chat-title"
        className="flex h-[min(34rem,calc(100dvh-6rem))] max-h-[calc(100dvh-6rem)] w-[min(28rem,calc(100vw-2rem))] flex-col gap-0 overflow-hidden rounded-2xl p-0 shadow-xl motion-reduce:animate-none"
      >
        <header className="flex shrink-0 items-start justify-between border-b bg-accent/40 p-4">
          <div>
            <h2
              id="santa-chat-title"
              className="font-[family-name:var(--santa-display)] text-xl"
            >
              Inbox
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Your private Santa chat
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close Inbox"
            onClick={() => setOpen(false)}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </header>
        {open && (
          <Tabs
            value={view}
            onValueChange={(nextView) => {
              if (nextView === "mySanta" || nextView === "myMatch") {
                composing.current = false;
                setView(nextView);
              }
            }}
            className="flex min-h-0 flex-1 flex-col gap-0"
          >
            <TabsList
              className="mx-4 my-3 grid h-auto w-auto shrink-0 grid-cols-2 items-stretch gap-1 p-1.5 [&_[data-slot=motion-highlight]]:border-primary/20 [&_[data-slot=motion-highlight]]:bg-primary/10 dark:[&_[data-slot=motion-highlight]]:bg-primary/20"
              aria-label="Conversations"
            >
              {chatTabs.map(({ value, label }) => (
                <TabsTab
                  key={value}
                  value={value}
                  className="group/chat-tab h-full min-h-10 whitespace-normal duration-150 aria-selected:font-semibold aria-selected:text-primary"
                >
                  <CheckIcon
                    aria-hidden="true"
                    className="invisible group-aria-selected/chat-tab:visible"
                  />
                  <span className="min-w-0 wrap-anywhere">{label}</span>
                  <UnreadBadge
                    count={unread?.[value].count ?? 0}
                    className="min-w-5 px-1 py-0 tabular-nums"
                  />
                </TabsTab>
              ))}
            </TabsList>
            {/* Keep both scroll viewports laid out to retain their positions. */}
            <div className="relative min-h-0 flex-1">
              {chatTabs.map(({ value }) => {
                const active = view === value;
                const outgoing = value === "mySanta";
                const threadUnread = unread?.[value];

                return (
                  <TabsPanel
                    key={value}
                    value={value}
                    keepMounted
                    hidden={false}
                    aria-hidden={!active}
                    initial={false}
                    animate={undefined}
                    exit={undefined}
                    layout={false}
                    className="absolute inset-0 flex min-h-0 flex-col bg-popover transition-[opacity,visibility] duration-150 ease-out aria-hidden:pointer-events-none aria-hidden:invisible aria-hidden:opacity-0 motion-reduce:transition-none"
                  >
                    <p className="px-4 pb-3 text-sm wrap-anywhere">
                      {outgoing ? "Messaging " : "Messages from "}
                      <strong>
                        {outgoing ? "your Secret Santa" : recipientName}
                      </strong>
                      {!outgoing && (
                        <span className="mt-1 block text-muted-foreground">
                          You can reply with emoji reactions.
                        </span>
                      )}
                    </p>
                    <ChatHistory
                      {...props}
                      view={value}
                      active={active}
                      unreadThrough={
                        active && threadUnread?.count
                          ? threadUnread.latest
                          : undefined
                      }
                    />
                    {outgoing && (
                      <form
                        className="shrink-0 space-y-2 border-t p-4"
                        onSubmit={send}
                      >
                        <Textarea
                          aria-label="Message to your Secret Santa"
                          aria-describedby={shortcutHintId}
                          enterKeyHint="send"
                          placeholder="Write a message…"
                          value={draft}
                          maxLength={SANTA_CHAT_MESSAGE_LIMIT}
                          readOnly={sending}
                          onChange={(event) => setDraft(event.target.value)}
                          onCompositionStart={() => {
                            composing.current = true;
                          }}
                          onCompositionEnd={() => {
                            composing.current = false;
                          }}
                          onKeyDown={(event) => {
                            if (
                              event.key !== "Enter" ||
                              event.shiftKey ||
                              composing.current ||
                              event.nativeEvent.isComposing
                            )
                              return;
                            event.preventDefault();
                            if (!event.repeat)
                              event.currentTarget.form?.requestSubmit();
                          }}
                          className="max-h-[25dvh] resize-none"
                        />
                        {error && (
                          <p role="alert" className="text-sm text-destructive">
                            {error}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p
                            id={shortcutHintId}
                            className="text-xs text-muted-foreground"
                          >
                            Enter to send · Shift+Enter for a new line
                          </p>
                          <Button
                            disabled={sending || !draft.trim()}
                            type="submit"
                          >
                            {sending ? "Sending…" : "Send"}
                          </Button>
                        </div>
                      </form>
                    )}
                  </TabsPanel>
                );
              })}
            </div>
          </Tabs>
        )}
      </PopoverContent>
    </Popover>
  );
}
