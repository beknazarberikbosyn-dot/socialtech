// Calendar days in the student's own time zone (toISOString would shift them by 5 hours).
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const noon = (day: string) => new Date(`${day.slice(0, 10)}T12:00:00`);
export function addDays(day: string, n: number): string {
  const d = noon(day);
  d.setDate(d.getDate() + n);
  return isoDay(d);
}
export const dayDiff = (from: string, to: string) => Math.round((noon(to).getTime() - noon(from).getTime()) / 86_400_000);
export const isSunday = (day: string) => noon(day).getDay() === 0;
