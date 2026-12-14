import { cn } from "@workspace/ui/lib/utils";
import { Check, MailOpen } from "lucide-react";

type ArtProps = Readonly<{ className?: string }>;

export function InvitationArt({ className }: ArtProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative isolate grid aspect-[5/4] place-items-center",
        className,
      )}
    >
      <div className="absolute inset-x-1 inset-y-[13%] -z-10 rounded-[50%] bg-[#f3e6cf]" />
      <div className="grid h-[58%] w-[55%] rotate-[-9deg] place-items-center rounded-xl border border-[#ab763f] bg-[#edc082] text-[#583626] shadow-md">
        <MailOpen className="size-[52%]" strokeWidth={1.4} />
      </div>
      <div className="absolute right-[14%] bottom-[14%] grid aspect-square w-[24%] rotate-[10deg] place-items-center rounded-lg border border-[#687854] bg-[#d7e1c3] text-[#314329] shadow-sm">
        <Check className="size-[57%]" strokeWidth={2.2} />
      </div>
    </div>
  );
}
