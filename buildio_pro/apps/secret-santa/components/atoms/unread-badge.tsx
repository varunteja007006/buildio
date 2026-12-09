import { Badge } from "@workspace/ui/components/badge";

export function UnreadBadge({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  if (!count) return null;
  return (
    <>
      <Badge aria-hidden="true" className={className}>
        {count > 99 ? "99+" : count}
      </Badge>
      <span className="sr-only">{count} unread</span>
    </>
  );
}
