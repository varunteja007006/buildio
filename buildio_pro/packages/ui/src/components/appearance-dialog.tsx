"use client";

import { Settings2 } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import { ThemePreference } from "@workspace/ui/components/theme-toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";

export function AppearanceDialog({ children }: { children: ReactNode }) {
  return (
    <Dialog>
      <Tooltip>
        <TooltipTrigger
          render={
            <DialogTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Appearance settings"
                >
                  <Settings2 aria-hidden="true" />
                </Button>
              }
            />
          }
        />
        <TooltipContent>Appearance settings</TooltipContent>
      </Tooltip>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-sm"
        showCloseButton={false}
      >
        <DialogHeader className="border-b px-5 py-4 text-left">
          <DialogTitle>Appearance</DialogTitle>
        </DialogHeader>
        <div className="min-h-0 space-y-5 overflow-y-auto px-5 py-4">
          <ThemePreference />
          {children}
        </div>
        <DialogFooter className="border-t px-5 py-3" showCloseButton />
      </DialogContent>
    </Dialog>
  );
}
