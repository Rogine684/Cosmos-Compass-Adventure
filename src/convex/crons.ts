import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// 23:00 UTC is 07:00 in the Philippines — reminders land before the first
// pickups of the day.
crons.daily(
  "today tour reminders",
  { hourUTC: 23, minuteUTC: 0 },
  internal.pushDigest.dailyTourDigest,
);

// 06:00 UTC is 14:00 in the Philippines — early afternoon the day before, so
// guests can prepare while there is still daylight.
crons.daily(
  "tomorrow tour reminders",
  { hourUTC: 6, minuteUTC: 0 },
  internal.pushDigest.tomorrowTourDigest,
);

export default crons;
