const formats = {
  time: { hour: "2-digit", minute: "2-digit" },
  weekday: { weekday: "long" },
  day: { day: "numeric", month: "short" },
  date: { day: "numeric", month: "short", year: "numeric" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

const says = Object.fromEntries(
  Object.entries(formats).map(([name, how]) => [name, new Intl.DateTimeFormat("en-GB", how)]),
) as Record<keyof typeof formats, Intl.DateTimeFormat>;

/** Nothing if the moment is lost: never a made-up one. */
function formatDate(ms: number | null, how: keyof typeof formats): string {
  return ms !== null && ms > 0 && Number.isFinite(new Date(ms).getTime())
    ? says[how].format(ms)
    : "";
}

/** When a text was edited or arrived, in as few words as it takes: the time today, then the day. */
export function lately(ms: number | null, now = Date.now()): string {
  if (ms === null) return "";
  const [then, today] = [new Date(ms), new Date(now)];
  const midnight = (date: Date) => new Date(date).setHours(0, 0, 0, 0);
  // Rounded, because a day on which the clock changes isn't 24 hours long.
  const days = Math.round((midnight(today) - midnight(then)) / 86_400_000);
  if (days === 0) return formatDate(ms, "time");
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return formatDate(ms, "weekday");
  return formatDate(ms, then.getFullYear() === today.getFullYear() ? "day" : "date");
}

/** When a version arrived, with the time on every day: two prints in one have to be told apart. */
export function arrivedAt(ms: number | null, now = Date.now()): string {
  const [day, time] = [lately(ms, now), formatDate(ms, "time")];
  if (!time) return "Date unknown";
  return day === time ? time : `${day}, ${time}`;
}
