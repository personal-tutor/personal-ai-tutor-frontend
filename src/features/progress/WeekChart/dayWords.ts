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

/** `one` differs by case: "повторено 1 вправу", but "1 вправа". */
export function exercisesWord(count: number, one: 'вправа' | 'вправу'): string {
  const form = plural.select(count);
  if (form === 'one') {
    return one;
  }
  return form === 'few' ? 'вправи' : 'вправ';
}
