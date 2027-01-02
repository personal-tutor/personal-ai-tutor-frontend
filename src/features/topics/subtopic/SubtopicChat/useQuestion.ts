import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useClient, useMutation } from 'urql';
import { timedFetch } from '@/shared/api/client';
import { MESSAGES_CONTEXT, MODEL_TIMEOUT_MS } from './chatContext';
import { AskQuestionMutation, SubtopicMessagesQuery } from './chatOperations';

export const MAX_QUESTION = 2000;

/**
 * The question being written and sent. It lives above the sheet, so closing the chat loses
 * neither the text nor the running request.
 */
export function useQuestion(subtopicId: string, onFailure: () => void) {
  const { register, handleSubmit, reset, setFocus } = useForm({ defaultValues: { text: '' } });
  const [, ask] = useMutation(AskQuestionMutation);
  const client = useClient();
  const [pending, setPending] = useState<string>();
  const [hasFailed, setFailed] = useState(false);

  async function send({ text }: { text: string }) {
    const question = text.trim();
    if (question === '') {
      return;
    }
    setFailed(false);
    setPending(question);
    const { error } = await ask(
      { subtopicId, text: question },
      { fetch: timedFetch(MODEL_TIMEOUT_MS) },
    );
    if (error) {
      setFailed(true);
      onFailure();
      // Only the response may be lost: then the saved answer is shown, not asked for again.
      await client
        .query(
          SubtopicMessagesQuery,
          { id: subtopicId, after: null },
          { ...MESSAGES_CONTEXT, requestPolicy: 'network-only' },
        )
        .toPromise();
    } else {
      reset();
    }
    setPending(undefined);
  }

  return {
    field: register('text'),
    submit: handleSubmit(send),
    focus: () => {
      setFocus('text');
    },
    pending,
    hasFailed,
  };
}

export type Question = ReturnType<typeof useQuestion>;
