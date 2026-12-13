import { Button } from "@workspace/ui/components/button";
import { DoorOpen, Link2, Radio } from "lucide-react";

import type { OfficeSummary } from "../../lib/types";

type OfficeHeaderProps = {
  office: OfficeSummary | null;
  preview: boolean;
  onLeave: () => void;
  onInvite: () => void;
};

export function OfficeHeader({
  office,
  preview,
  onLeave,
  onInvite,
}: OfficeHeaderProps) {
  return (
    <header className="floorly-header">
      <a className="floorly-brand" href="#top" aria-label="Floorly home">
        <span className="floorly-brand-mark">f.</span>
        <span>floorly</span>
      </a>
      <div className="floorly-office-meta">
        <span className="floorly-live">
          <Radio size={14} />{" "}
          {preview
            ? "Preview mode"
            : office
              ? "Office is open"
              : "Your shared office"}
        </span>
        {office && <span className="floorly-office-name">{office.name}</span>}
      </div>
      <div className="floorly-header-actions">
        {office && !preview && (
          <Button variant="outline" onClick={onInvite}>
            <Link2 /> Invite
          </Button>
        )}
        <Button variant="ghost" onClick={onLeave}>
          <DoorOpen /> {office ? "Leave" : "Sign out"}
        </Button>
      </div>
    </header>
  );
}
