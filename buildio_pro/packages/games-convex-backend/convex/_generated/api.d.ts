/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as billArchive from "../billArchive.js";
import type * as billEdits from "../billEdits.js";
import type * as billHelpers from "../billHelpers.js";
import type * as billHistory from "../billHistory.js";
import type * as billOverview from "../billOverview.js";
import type * as billPayments from "../billPayments.js";
import type * as billRecents from "../billRecents.js";
import type * as billRetention from "../billRetention.js";
import type * as billSummary from "../billSummary.js";
import type * as billTrash from "../billTrash.js";
import type * as bills from "../bills.js";
import type * as chat from "../chat.js";
import type * as cleanup from "../cleanup.js";
import type * as crons from "../crons.js";
import type * as housie from "../housie.js";
import type * as housieRetention from "../housieRetention.js";
import type * as learningHub from "../learningHub.js";
import type * as lib_billCurrency from "../lib/billCurrency.js";
import type * as lib_billMath from "../lib/billMath.js";
import type * as lib_billRetention from "../lib/billRetention.js";
import type * as lib_billSummaryMath from "../lib/billSummaryMath.js";
import type * as lib_billSummaryShape from "../lib/billSummaryShape.js";
import type * as lib_housieDraw from "../lib/housieDraw.js";
import type * as lib_roomApp from "../lib/roomApp.js";
import type * as lib_santaChatReaction from "../lib/santaChatReaction.js";
import type * as lib_santaDrawSchedule from "../lib/santaDrawSchedule.js";
import type * as lib_santaLimits from "../lib/santaLimits.js";
import type * as lib_santaMergeData from "../lib/santaMergeData.js";
import type * as lib_santaMergeRooms from "../lib/santaMergeRooms.js";
import type * as lib_santaRetention from "../lib/santaRetention.js";
import type * as lib_scribbleMatch from "../lib/scribbleMatch.js";
import type * as lib_scribbleRoom from "../lib/scribbleRoom.js";
import type * as linkPreview from "../linkPreview.js";
import type * as presence from "../presence.js";
import type * as roomDelete from "../roomDelete.js";
import type * as rooms from "../rooms.js";
import type * as santaAccountMerge from "../santaAccountMerge.js";
import type * as santaChat from "../santaChat.js";
import type * as santaRetention from "../santaRetention.js";
import type * as santaRooms from "../santaRooms.js";
import type * as santaUsers from "../santaUsers.js";
import type * as santaWishlists from "../santaWishlists.js";
import type * as scribble from "../scribble.js";
import type * as scribbleMatch from "../scribbleMatch.js";
import type * as scribbleRooms from "../scribbleRooms.js";
import type * as secretSanta from "../secretSanta.js";
import type * as stories from "../stories.js";
import type * as storyPoints from "../storyPoints.js";
import type * as user from "../user.js";
import type * as utils from "../utils.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  billArchive: typeof billArchive;
  billEdits: typeof billEdits;
  billHelpers: typeof billHelpers;
  billHistory: typeof billHistory;
  billOverview: typeof billOverview;
  billPayments: typeof billPayments;
  billRecents: typeof billRecents;
  billRetention: typeof billRetention;
  billSummary: typeof billSummary;
  billTrash: typeof billTrash;
  bills: typeof bills;
  chat: typeof chat;
  cleanup: typeof cleanup;
  crons: typeof crons;
  housie: typeof housie;
  housieRetention: typeof housieRetention;
  learningHub: typeof learningHub;
  "lib/billCurrency": typeof lib_billCurrency;
  "lib/billMath": typeof lib_billMath;
  "lib/billRetention": typeof lib_billRetention;
  "lib/billSummaryMath": typeof lib_billSummaryMath;
  "lib/billSummaryShape": typeof lib_billSummaryShape;
  "lib/housieDraw": typeof lib_housieDraw;
  "lib/roomApp": typeof lib_roomApp;
  "lib/santaChatReaction": typeof lib_santaChatReaction;
  "lib/santaDrawSchedule": typeof lib_santaDrawSchedule;
  "lib/santaLimits": typeof lib_santaLimits;
  "lib/santaMergeData": typeof lib_santaMergeData;
  "lib/santaMergeRooms": typeof lib_santaMergeRooms;
  "lib/santaRetention": typeof lib_santaRetention;
  "lib/scribbleMatch": typeof lib_scribbleMatch;
  "lib/scribbleRoom": typeof lib_scribbleRoom;
  linkPreview: typeof linkPreview;
  presence: typeof presence;
  roomDelete: typeof roomDelete;
  rooms: typeof rooms;
  santaAccountMerge: typeof santaAccountMerge;
  santaChat: typeof santaChat;
  santaRetention: typeof santaRetention;
  santaRooms: typeof santaRooms;
  santaUsers: typeof santaUsers;
  santaWishlists: typeof santaWishlists;
  scribble: typeof scribble;
  scribbleMatch: typeof scribbleMatch;
  scribbleRooms: typeof scribbleRooms;
  secretSanta: typeof secretSanta;
  stories: typeof stories;
  storyPoints: typeof storyPoints;
  user: typeof user;
  utils: typeof utils;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authGoogle: import("@convex-dev/auth/components/google/_generated/component.js").ComponentApi<"authGoogle">;
  presence: import("@convex-dev/presence/_generated/component.js").ComponentApi<"presence">;
};
