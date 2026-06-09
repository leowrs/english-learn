/**
 * Streak milestones that trigger special rewards.
 */
const STREAK_MILESTONES: readonly number[] = [7, 30, 100, 365];

/**
 * Parse an ISO date string (YYYY-MM-DD) into a Date object at midnight UTC.
 * Returns null if the input is null or invalid.
 */
function parseDate(dateStr: string | null): Date | null {
  if (dateStr === null) {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})(T.+)?$/.exec(dateStr);
  if (!match) {
    return null;
  }

  const [, yearText, monthText, dayText, timeText] = match;
  const source = timeText ? dateStr : `${yearText}-${monthText}-${dayText}T00:00:00Z`;
  const parsedDate = new Date(source);
  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (
    parsedDate.getUTCFullYear() !== year
    || parsedDate.getUTCMonth() + 1 !== month
    || parsedDate.getUTCDate() !== day
  ) {
    return null;
  }

  return new Date(`${yearText}-${monthText}-${dayText}T00:00:00Z`);
}

/**
 * Calculate the difference in calendar days between two UTC dates.
 */
function daysBetween(a: Date, b: Date): number {
  const msPerDay = 86400000;
  const utcA = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate());
  const utcB = Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate());
  return Math.round((utcB - utcA) / msPerDay);
}

function normalizeStreakDays(streakDays: number): number {
  return Number.isFinite(streakDays) && streakDays > 0 ? Math.floor(streakDays) : 0;
}

/**
 * Check streak status based on last check-in date and today's date.
 *
 * Rules:
 * - If lastCheckInDate is null or older than yesterday: streak resets to 1, it is a new day.
 * - If lastCheckInDate is yesterday: streak continues (incremented by caller), it is a new day.
 * - If lastCheckInDate is today: already checked in, not a new day.
 *
 * @param lastCheckInDate - ISO date string of last check-in, or null
 * @param today - ISO date string for today (YYYY-MM-DD)
 * @returns Streak calculation result
 */
export function checkStreak(
  lastCheckInDate: string | null,
  today: string,
): {
  readonly streakDays: number;
  readonly isNewDay: boolean;
  readonly streakBroken: boolean;
} {
  const todayDate = parseDate(today);
  if (todayDate === null) {
    return { streakDays: 0, isNewDay: false, streakBroken: false };
  }

  const lastDate = parseDate(lastCheckInDate);

  // No previous check-in
  if (lastDate === null) {
    return { streakDays: 1, isNewDay: true, streakBroken: false };
  }

  const diff = daysBetween(lastDate, todayDate);

  // Same day
  if (diff === 0) {
    return { streakDays: 0, isNewDay: false, streakBroken: false };
  }

  // Yesterday - streak continues
  if (diff === 1) {
    return { streakDays: 1, isNewDay: true, streakBroken: false };
  }

  // More than 1 day gap - streak broken, resets to 1
  if (diff > 1) {
    return { streakDays: 1, isNewDay: true, streakBroken: true };
  }

  // Negative diff (last check-in is in the future) - treat as same day
  return { streakDays: 0, isNewDay: false, streakBroken: false };
}

/**
 * Check whether a given streak count hits a milestone.
 *
 * @param streakDays - Current streak count
 * @returns The milestone number if exactly hit, or null
 */
export function getStreakMilestone(streakDays: number): number | null {
  const normalizedStreakDays = normalizeStreakDays(streakDays);
  if (normalizedStreakDays === streakDays && STREAK_MILESTONES.includes(normalizedStreakDays)) {
    return normalizedStreakDays;
  }
  return null;
}

/**
 * Calculate bonus XP based on current streak length.
 *
 * - 0-1 days: 0 XP
 * - 2-6 days: 10 XP
 * - 7-29 days: 25 XP
 * - 30-99 days: 50 XP
 * - 100+ days: 100 XP
 *
 * @param streakDays - Current streak length in days
 * @returns Bonus XP amount
 */
export function getStreakBonusXp(streakDays: number): number {
  const normalizedStreakDays = normalizeStreakDays(streakDays);
  if (normalizedStreakDays >= 100) {
    return 100;
  }
  if (normalizedStreakDays >= 30) {
    return 50;
  }
  if (normalizedStreakDays >= 7) {
    return 25;
  }
  if (normalizedStreakDays >= 2) {
    return 10;
  }
  return 0;
}
