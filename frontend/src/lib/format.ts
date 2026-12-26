/** "Sat, 2 Jan 2027, 19:00" or, with an end, "Sat, 2 Jan 2027, 19:00 – 21:00", in the viewer's time zone. */
export function formatDateRange(start: string, end?: string): string {
  const format = new Intl.DateTimeFormat("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
  return end ? format.formatRange(new Date(start), new Date(end)) : format.format(new Date(start));
}
