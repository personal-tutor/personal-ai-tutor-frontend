import { MessageCircle, X } from 'lucide-react';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { useQuery } from 'urql';
import { useIsDesktop } from '@/shared/react/useIsDesktop';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import menu from '@/shared/ui/Menu.module.css';
import { ShellSlot } from '@/shared/ui/ShellSlot/ShellSlot';
import { ChatContent } from './ChatContent';
import { UsageQuery } from './chatOperations';
import { useAnswerActions } from './useAnswerActions';
import { useQuestion } from './useQuestion';
import styles from './SubtopicChat.module.css';

const TITLE = 'Запитати';
const CLOSE = 'Закрити чат';
const USAGE_CONTEXT = { requestPolicy: 'cache-and-network' as const };

/** The button in the top bar, and the chat: a bottom sheet, or a column on a wide screen. */
export function SubtopicChat({ subtopicId }: { subtopicId: string }) {
  const [isOpen, setOpen] = useState(false);
  const isDesktop = useIsDesktop();
  const titleId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  // Without an answer, for example with no network, the chat works and the server decides.
  const [{ data: usage }, readUsage] = useQuery({
    query: UsageQuery,
    pause: !isOpen,
    context: USAGE_CONTEXT,
  });
  // A refusal may come from the monthly limit, which the chat then says.
  const readUsageAgain = () => {
    readUsage({ requestPolicy: 'network-only' });
  };
  const question = useQuestion(subtopicId, readUsageAgain);
  const actions = useAnswerActions(readUsageAgain);

  // The sheet is a modal dialog, which moves the focus by itself.
  const focusField = useEffectEvent(question.focus);
  useEffect(() => {
    if (isOpen && isDesktop) {
      focusField();
    }
  }, [isOpen, isDesktop]);

  const content = (
    <ChatContent
      subtopicId={subtopicId}
      question={question}
      actions={actions}
      isLimitReached={usage?.usage.isLimitReached ?? false}
      sendsWithEnter={isDesktop}
    />
  );

  return (
    <>
      <ShellSlot name="topBar">
        <button
          ref={trigger}
          className={menu.trigger}
          type="button"
          aria-label={TITLE}
          aria-expanded={isOpen}
          onClick={() => {
            setOpen(!isOpen);
          }}
        >
          <MessageCircle aria-hidden="true" />
        </button>
      </ShellSlot>
      {isOpen &&
        (isDesktop ? (
          <ShellSlot name="sideColumn">
            <aside className={styles.column} aria-labelledby={titleId}>
              <div className={styles.header}>
                <h2 id={titleId} className={styles.heading}>
                  {TITLE}
                </h2>
                <button
                  className={menu.trigger}
                  type="button"
                  aria-label={CLOSE}
                  onClick={() => {
                    setOpen(false);
                    trigger.current?.focus();
                  }}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
              {content}
            </aside>
          </ShellSlot>
        ) : (
          <Dialog
            title={TITLE}
            variant="panel"
            closeLabel={CLOSE}
            onClose={() => {
              setOpen(false);
            }}
          >
            {content}
          </Dialog>
        ))}
    </>
  );
}
