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
  // The failed question, and the messages from before it was first sent.
  const [lastFailed, setLastFailed] = useState<{
    question: string;
    before: ReturnType<typeof shownMessages>;
  }>();

  const firstPage = { id: subtopicId, after: null };

  /** The messages of the first page, newest first. Empty until the chat is loaded. */
  function shownMessages() {
    const shown = client.readQuery(SubtopicMessagesQuery, firstPage, {
      ...MESSAGES_CONTEXT,
      requestPolicy: 'cache-only',
    });
    return shown?.data?.subtopic.messages.edges;
  }

  async function loadMessages() {
    const { data } = await client
      .query(SubtopicMessagesQuery, firstPage, {
        ...MESSAGES_CONTEXT,
        requestPolicy: 'network-only',
      })
      .toPromise();
    return data?.subtopic.messages.edges;
  }

  /**
   * Only the response may be lost: then the question and its answer are saved. Asks the server,
   * so that the saved answer is shown and not paid for again.
   */
  async function isSaved(question: string, before: ReturnType<typeof shownMessages>) {
    const [answer, asked] = (await loadMessages()) ?? [];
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
    const retried = lastFailed?.question === question ? lastFailed : undefined;
    // Without a network after the failure, the server could not be asked then whether it saved
    // the question. So it is asked before the question is paid for again.
    // When the chat was never read, the same question with an answer at its end counts as saved:
    // that is more likely than an old one, and a second send of it would cost money.
    let isAnswered = retried !== undefined && (await isSaved(question, retried.before ?? []));
    if (!isAnswered) {
      // A chat that is not loaded is read first: a new answer is told apart by what was there.
      const before = retried?.before ?? shownMessages() ?? (await loadMessages());
      const { error } = await ask(
        { subtopicId, text: question },
        { fetch: timedFetch(MODEL_TIMEOUT_MS) },
      );
      if (error) {
        isAnswered = await isSaved(question, before);
      } else {
        // The question stays on the screen until the messages hold it.
        await loadMessages();
        isAnswered = true;
      }
      setLastFailed({ question, before });
    }
    if (isAnswered) {
      setLastFailed(undefined);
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
