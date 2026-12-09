/** Format a Date using the device's local calendar day (YYYY-MM-DD). */
export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Shift by local calendar days and return a local date key. */
export function shiftLocalDate(date: Date, days: number): string {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + days);
  return getLocalDateKey(shifted);
}
