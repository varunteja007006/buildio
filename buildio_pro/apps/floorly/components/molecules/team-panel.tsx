import { Users } from "lucide-react";

import type { Colleague } from "../../lib/types";
import { SectionCard } from "../atoms/section-card";

const zoneNames = {
  floor: "At their desk",
  lounge: "In the lounge",
  huddle: "In a huddle",
};
const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

export function TeamPanel({
  colleagues,
  selfId,
}: {
  colleagues: Colleague[];
  selfId: string;
}) {
  return (
    <SectionCard
      title="Around the office"
      eyebrow="Your people"
      action={
        <span className="floorly-count">
          <Users size={14} /> {colleagues.length}
        </span>
      }
    >
      <ul className="floorly-team-list">
        {colleagues.length ? (
          colleagues.map((person) => (
            <li key={person.id} className="floorly-teammate">
              <span className={`floorly-avatar avatar-${person.color}`}>
                {initials(person.name)}
              </span>
              <span className="floorly-teammate-info">
                <strong>
                  {person.name}
                  {person.id === selfId ? " (you)" : ""}
                </strong>
                <small>{zoneNames[person.zone]}</small>
              </span>
              <span className="floorly-presence" aria-label="Online" />
            </li>
          ))
        ) : (
          <li className="floorly-empty">
            Your team will appear here when they arrive.
          </li>
        )}
      </ul>
    </SectionCard>
  );
}
