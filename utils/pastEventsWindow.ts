const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const PAST_WINDOW_DAYS = 30;

/**
 * True if the event has already started (and ended or not — we treat "past" as startsAt < now).
 */
export function isPastByStart(startsAt: Date, now: Date): boolean {
  return startsAt < now;
}

/**
 * Inclusive start of the rolling window: events with startsAt >= this and startsAt < now are shown.
 */
export function getPastWindowCutoff(now: Date, chunkCount: number): Date {
  return new Date(now.getTime() - chunkCount * PAST_WINDOW_DAYS * MS_PER_DAY);
}

export function isInPastRollingWindow(
  startsAt: Date,
  now: Date,
  chunkCount: number
): boolean {
  if (startsAt >= now) return false;
  return startsAt >= getPastWindowCutoff(now, chunkCount);
}

export function sortPastNewestFirst<T extends { startsAt: Date }>(events: T[]): T[] {
  return [...events].sort(
    (a, b) => b.startsAt.getTime() - a.startsAt.getTime()
  );
}

/**
 * True if any past event in the list is older than the current window (can load more).
 */
export function hasOlderPastOutsideWindow<T extends { startsAt: Date }>(
  pastSortedNewestFirst: T[],
  now: Date,
  chunkCount: number
): boolean {
  const cutoff = getPastWindowCutoff(now, chunkCount);
  return pastSortedNewestFirst.some((e) => e.startsAt < cutoff);
}
