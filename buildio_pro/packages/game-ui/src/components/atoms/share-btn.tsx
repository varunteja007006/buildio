"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip";
import { shareLink } from "@workspace/ui/lib/share";
import { Share2 } from "lucide-react";
import { toast } from "sonner";

type ShareBtnProps = React.ComponentProps<typeof Button> & {
  tooltipText?: string;
};

export function ShareBtn({
  children,
  tooltipText = "Click to share",
  ...props
}: Readonly<ShareBtnProps>) {
  const handleShare = async () => {
    try {
      const result = await shareLink(window.location.href, document.title);
      if (result === "copied") toast.success("Share link copied");
    } catch (error) {
      toast.error("Could not share or copy the link");
      console.error("Failed to share: ", error);
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            onClick={handleShare}
            aria-label="Share link"
            className="cursor-pointer"
            {...props}
          >
            <Share2 />
            {children}
          </Button>
        }
      />
      <TooltipContent>{tooltipText}</TooltipContent>
    </Tooltip>
  );
}
