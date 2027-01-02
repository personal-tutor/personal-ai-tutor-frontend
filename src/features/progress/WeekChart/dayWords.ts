// `date` is a calendar day (YYYY-MM-DD), read and written in UTC so that it does not move.
const longDay = new Intl.DateTimeFormat('uk', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
const shortDay = new Intl.DateTimeFormat('uk', { weekday: 'short', timeZone: 'UTC' });
const plural = new Intl.PluralRules('uk');

export const toLongDay = (date: string) => longDay.format(new Date(date));

export const toShortDay = (date: string) => shortDay.format(new Date(date));

export function exercisesWord(count: number): string {
  const form = plural.select(count);
  if (form === 'one') {
    return 'вправа';
  }
  return form === 'few' ? 'вправи' : 'вправ';
}

export function repetitionsWord(count: number): string {
  const form = plural.select(count);
  return form === 'one' || form === 'few' ? 'повторення' : 'повторень';
}
