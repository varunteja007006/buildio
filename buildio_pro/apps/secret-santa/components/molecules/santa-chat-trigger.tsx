import { Button } from "@workspace/ui/components/button";
import { PopoverTrigger } from "@workspace/ui/components/popover";
import { MailIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { UnreadBadge } from "@/components/atoms/unread-badge";

const subscribe = () => () => {};
const getClientContainer = () => document.body;
const getServerContainer = () => null;

export function SantaChatTrigger({ unread }: Readonly<{ unread: number }>) {
  const container = useSyncExternalStore(
    subscribe,
    getClientContainer,
    getServerContainer,
  );
  if (!container) return null;

  return createPortal(
    <PopoverTrigger
      render={
        <Button
          size="sm"
          className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 h-9 rounded-full shadow-lg"
        />
      }
    >
      <MailIcon aria-hidden="true" />
      Inbox
      <UnreadBadge
        count={unread}
        className="absolute -top-2 -right-2 min-w-5 border-2 border-primary bg-primary-foreground px-1 py-0 text-primary tabular-nums"
      />
    </PopoverTrigger>,
    container,
  );
}
