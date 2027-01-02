import { useState } from 'react';
import { useMutation } from 'urql';
import { timedFetch } from '@/shared/api/client';
import { MODEL_TIMEOUT_MS } from './chatContext';
import { CreateExerciseFromAnswerMutation, SaveAnswerToSummaryMutation } from './chatOperations';

export type AnswerAction = 'summary' | 'exercise';
export type ActionState = 'running' | 'done' | 'failed';

// The quiz of a subtopic with no exercises yet holds no `Exercise`, so the mutation names it.
const EXERCISE_TYPES = ['Exercise'];

/**
 * What was done with each answer. The API does not tell it, so it is known only until the page
 * is left.
 */
export function useAnswerActions(onFailure: () => void) {
  const [states, setStates] = useState<Record<string, ActionState | undefined>>({});
  const [, saveToSummary] = useMutation(SaveAnswerToSummaryMutation);
  const [, createExercise] = useMutation(CreateExerciseFromAnswerMutation);

  const stateOf = (messageId: string, action: AnswerAction) => states[`${action}:${messageId}`];

  async function run(messageId: string, action: AnswerAction) {
    const key = `${action}:${messageId}`;
    // A second press must not save or make the same thing twice.
    if (states[key] === 'running' || states[key] === 'done') {
      return;
    }
    setStates((all) => ({ ...all, [key]: 'running' }));
    const fetch = timedFetch(MODEL_TIMEOUT_MS);
    const { error } =
      action === 'summary'
        ? await saveToSummary({ messageId }, { fetch })
        : await createExercise({ messageId }, { fetch, additionalTypenames: EXERCISE_TYPES });
    setStates((all) => ({ ...all, [key]: error ? 'failed' : 'done' }));
    if (error) {
      onFailure();
    }
  }

  return { stateOf, run };
}

export type AnswerActions = ReturnType<typeof useAnswerActions>;
