import { cronJobs } from "convex/server";

import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "delete expired chat messages",
  { hours: 24 },
  internal.chatRetention.deleteExpiredMessages,
  {},
);

export default crons;
