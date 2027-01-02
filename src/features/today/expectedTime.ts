const SECONDS_PER_EXERCISE = 30;

export function expectedTime(exercises: number) {
  const minutes = Math.ceil((exercises * SECONDS_PER_EXERCISE) / 60);
  // After "близько" the word is in the genitive. At most 10 exercises give at most 5 minutes.
  return `близько ${String(minutes)} ${minutes === 1 ? 'хвилини' : 'хвилин'}`;
}
