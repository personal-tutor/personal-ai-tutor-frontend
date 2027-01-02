/** How one exercise of the session was answered. */
export interface ExerciseResult {
  subtopic: { id: string; title: string };
  isCorrect: boolean;
}
