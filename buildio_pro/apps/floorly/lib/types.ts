export type Position = { x: number; y: number };
export type OfficeZone = "floor" | "lounge" | "huddle";
export type AvatarColor = "mint" | "violet" | "peach" | "sky";
export type Colleague = Position & {
  id: string;
  name: string;
  color: AvatarColor;
  zone: OfficeZone;
  isSelf?: boolean;
};
export type OfficeMessage = {
  id: string;
  name: string;
  text: string;
  createdAt: number;
};
export type OfficeSummary = { id: string; name: string; inviteCode: string };
export type Identity = { name: string; color: AvatarColor };
