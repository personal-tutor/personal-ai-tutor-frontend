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

  const firstPage = { id: subtopicId, after: null };

  /** The messages of the first page, newest first. Empty until the chat is loaded. */
  function shownMessages() {
    const shown = client.readQuery(SubtopicMessagesQuery, firstPage, {
      ...MESSAGES_CONTEXT,
      requestPolicy: 'cache-only',
    });
    return shown?.data?.subtopic.messages.edges;
  }

  /**
   * Only the response may be lost: then the question and its answer are saved. Asks the server,
   * so that the saved answer is shown and not paid for again.
   */
  async function isSaved(question: string, before: ReturnType<typeof shownMessages>) {
    const { data } = await client
      .query(SubtopicMessagesQuery, firstPage, {
        ...MESSAGES_CONTEXT,
        requestPolicy: 'network-only',
      })
      .toPromise();
    const [answer, asked] = data?.subtopic.messages.edges ?? [];
    // Without the messages from before, an earlier answer to the same words would look new.
    return (
      before !== undefined &&
      answer?.node.role === 'ASSISTANT' &&
      asked?.node.content === question &&
      !before.some(({ node }) => node.id === answer.node.id)
    );
  }

  async function send({ text }: { text: string }) {
    const question = text.trim();
    if (question === '') {
      return;
    }
    setFailed(false);
    setPending(question);
    const before = shownMessages();
    const { error } = await ask(
      { subtopicId, text: question },
      { fetch: timedFetch(MODEL_TIMEOUT_MS) },
    );
    if (!error || (await isSaved(question, before))) {
      reset();
    } else {
      setFailed(true);
      onFailure();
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
