import { cronJobs } from "convex/server";

import { internal } from "./_generated/api";

const crons = cronJobs();
const hourly = { hours: 1 };
const daily = { hours: 24 };

crons.interval(
  "prune inactive poker stories",
  hourly,
  internal.cleanup.deleteStaleStories,
  {},
);
crons.interval(
  "prune completed poker stories and votes",
  daily,
  internal.cleanup.clearStoriesAndPoints,
  {},
);
crons.interval(
  "prune old team reactions",
  hourly,
  internal.cleanup.deleteOldTeamReactions,
  {},
);
crons.interval("prune old chats", hourly, internal.cleanup.deleteOldChats, {});
crons.interval(
  "prune old scribble canvases",
  hourly,
  internal.cleanup.deleteOldScribbleLines,
  {},
);
crons.interval(
  "prune legacy scribble strokes",
  daily,
  internal.cleanup.deleteLegacyScribbleLines,
  {},
);
crons.interval(
  "prune finished scribble matches",
  daily,
  internal.cleanup.deleteOldScribbleMatches,
  {},
);
crons.interval(
  "prune inactive housie rooms",
  daily,
  internal.housieRetention.deleteInactiveRooms,
  {},
);
crons.interval(
  "prune old secret santa data",
  daily,
  internal.santaRetention.sweep,
  {},
);
crons.interval(
  "delete bill groups after six months",
  daily,
  internal.billRetention.deleteExpiredGroups,
  {},
);
crons.interval(
  "prune broken recent bill links",
  daily,
  internal.billRetention.deleteOrphanRecents,
  {},
);

export default crons;
