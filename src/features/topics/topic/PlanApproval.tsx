import { ExternalLink, Plus } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useMutation } from 'urql';
import type { TopicQuery } from '@/gql/graphql';
import button from '@/shared/ui/Button.module.css';
import { TOPIC_CONTEXT } from '../common/topicCache';
import { ApprovePlanMutation, UpdatePlanMutation } from '../common/topicOperations';
import { AddSubtopicDialog } from './AddSubtopicDialog';
import {
  addSubtopic,
  draftOf,
  dropIntoSection,
  dropSubtopic,
  MAX_SUBTOPICS,
  moveSubtopic,
  planInput,
  removeSubtopic,
  type DraftSection,
} from './planDraft';
import { PlanSection } from './PlanSection';
import styles from './PlanApproval.module.css';

type PlanTopic = TopicQuery['topic'];

/** The address comes from a search of the AI, so only a valid web address becomes a link. */
function webAddress(url: string | null | undefined) {
  try {
    const address = new URL(url ?? '');
    return ['http:', 'https:'].includes(address.protocol) ? address : null;
  } catch {
    return null;
  }
}

function sourceName({ kind, url }: PlanTopic['sources'][number]) {
  if (!url) {
    return 'Вставлений текст';
  }
  const address = webAddress(url);
  if (kind !== 'OFFICIAL_DOC' || !address) {
    return url;
  }
  return `${address.hostname}${address.pathname.replace(/\/$/, '')}, офіційна документація`;
}

const newDraft = (topic: PlanTopic) => ({
  /** The version of the server plan that the draft was made from. */
  serverVersion: topic.planVersion,
  /** The version to send: it is newer after a save whose answer did not reach the query. */
  version: topic.planVersion,
  sections: draftOf(topic.sections),
  approvedSourceIds: topic.sources.filter((source) => source.approved).map((source) => source.id),
});

/** The proposed sources and plan of a new topic, which the user changes and approves. */
export function PlanApproval({ topic }: { topic: PlanTopic }) {
  const [draft, setDraft] = useState(() => newDraft(topic));
  const [seenVersion, setSeenVersion] = useState(topic.planVersion);
  const [savedVersion, setSavedVersion] = useState<number>();
  // The server has another plan, for example from a second tab: the changes start over.
  if (draft.serverVersion !== topic.planVersion) {
    setDraft(newDraft(topic));
  }
  const [isAdding, setAdding] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [isFailed, setFailed] = useState(false);
  const [updating, updatePlan] = useMutation(UpdatePlanMutation);
  const [approving, approvePlan] = useMutation(ApprovePlanMutation);
  // After the approval the screen waits for the topic with its new status.
  const isApproved = Boolean(approving.data) && !approving.error;
  const busy = updating.fetching || approving.fetching || isApproved;
  const planRef = useRef<HTMLDivElement>(null);
  const dragged = useRef<string | null>(null);
  const newCount = useRef(0);
  const emptyNoteId = useId();

  const { sections, approvedSourceIds } = draft;
  const isEmpty = sections.every((section) => section.subtopics.length === 0);
  // A plan that this screen did not save itself.
  const isReplaced =
    !busy && draft.serverVersion !== seenVersion && draft.serverVersion !== savedVersion;

  function change(next: DraftSection[]) {
    setDraft({ ...draft, sections: next });
  }

  function focus(target: string) {
    planRef.current?.querySelector<HTMLElement>(`[data-focus="${target}"]`)?.focus();
  }

  function sayFull(section: DraftSection | undefined) {
    if (section) {
      setAnnouncement(`У розділі «${section.title}» вже ${String(MAX_SUBTOPICS)} підтем`);
    }
  }

  function move(key: string, step: -1 | 1) {
    const next = moveSubtopic(sections, key, step);
    if (next === sections) {
      // The buttons at the ends are off, so only a full section next to this one is left.
      const at = sections.findIndex((section) =>
        section.subtopics.some((subtopic) => subtopic.key === key),
      );
      sayFull(sections[at + step]);
      return;
    }
    flushSync(() => {
      change(next);
    });
    // The row is a new element in another section, and a moved one can lose the focus.
    focus(`${step === -1 ? 'up' : 'down'} ${key}`);
    for (const section of next) {
      const index = section.subtopics.findIndex((subtopic) => subtopic.key === key);
      const subtopic = section.subtopics[index];
      if (subtopic) {
        setAnnouncement(
          `${subtopic.title}: розділ ${section.title}, місце ${String(index + 1)} з ${String(section.subtopics.length)}`,
        );
      }
    }
  }

  function remove(key: string) {
    const keys = sections.flatMap((section) => section.subtopics.map((subtopic) => subtopic.key));
    const at = keys.indexOf(key);
    const neighbor = keys[at + 1] ?? keys[at - 1];
    flushSync(() => {
      change(removeSubtopic(sections, key));
    });
    focus(neighbor ? `remove ${neighbor}` : 'add');
  }

  function drop(sectionId: string, targetKey: string | null) {
    const key = dragged.current;
    dragged.current = null;
    if (!key || busy || key === targetKey) {
      return;
    }
    const next = targetKey
      ? dropSubtopic(sections, key, targetKey)
      : dropIntoSection(sections, key, sectionId);
    if (next === sections) {
      sayFull(sections.find((section) => section.id === sectionId));
    }
    change(next);
  }

  async function approve() {
    if (busy || isEmpty) {
      return;
    }
    setFailed(false);
    // The user has had the chance to see a replaced plan.
    setSeenVersion(draft.serverVersion);
    const input = { planVersion: draft.version, approvedSourceIds, sections: planInput(sections) };
    const saved = await updatePlan({ id: topic.id, input }, TOPIC_CONTEXT);
    if (!saved.data) {
      setFailed(true);
      return;
    }
    const { planVersion } = saved.data.updatePlan;
    setSavedVersion(planVersion);
    setDraft((old) => ({ ...old, version: planVersion }));
    const approved = await approvePlan({ id: topic.id, planVersion }, TOPIC_CONTEXT);
    if (approved.error) {
      setFailed(true);
    }
  }

  return (
    <div className={styles.approval}>
      {/* What is changed now would not be in the sent plan. */}
      <fieldset className={styles.columns} disabled={busy}>
        <fieldset className={styles.sources}>
          <legend className={styles.heading}>Джерела</legend>
          {topic.sources.length === 0 && <p className={styles.note}>Джерел немає</p>}
          {topic.sources.map((source) => (
            <div key={source.id} className={styles.sourceRow}>
              <label className={styles.source}>
                <input
                  type="checkbox"
                  checked={approvedSourceIds.includes(source.id)}
                  onChange={(event) => {
                    setDraft({
                      ...draft,
                      approvedSourceIds: event.target.checked
                        ? [...approvedSourceIds, source.id]
                        : approvedSourceIds.filter((id) => id !== source.id),
                    });
                  }}
                />
                <span>{sourceName(source)}</span>
              </label>
              {webAddress(source.url) && (
                <a
                  className={styles.open}
                  href={webAddress(source.url)?.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Відкрити: ${sourceName(source)}`}
                >
                  <ExternalLink aria-hidden="true" />
                </a>
              )}
            </div>
          ))}
        </fieldset>
        <div className={styles.plan} ref={planRef}>
          <h2 className={styles.heading}>План</h2>
          {sections.map((section, index) => (
            <PlanSection
              key={section.id}
              section={section}
              isFirst={index === 0}
              isLast={index === sections.length - 1}
              onMove={move}
              onRemove={remove}
              onDragStart={(key) => {
                dragged.current = key;
              }}
              onDragEnd={() => {
                dragged.current = null;
              }}
              onDrop={(targetKey) => {
                drop(section.id, targetKey);
              }}
            />
          ))}
          {sections.length > 0 && (
            <button
              className={button.secondary}
              type="button"
              data-focus="add"
              onClick={() => {
                setAdding(true);
              }}
            >
              <Plus aria-hidden="true" />
              Додати підтему
            </button>
          )}
        </div>
      </fieldset>
      <p role="status" className={styles.hidden}>
        {busy ? 'Затверджую план…' : announcement}
      </p>
      {isEmpty && (
        <p id={emptyNoteId} className={styles.note}>
          {sections.length > 0
            ? 'Додайте хоча б одну підтему'
            : 'У плані немає розділів. Видаліть тему в меню й створіть її знову.'}
        </p>
      )}
      {isReplaced && (
        <p role="alert" className={styles.failure}>
          План змінився в іншому місці. Показано нову версію: перевірте її й затвердіть.
        </p>
      )}
      {isFailed && !busy && !isReplaced && (
        <p role="alert" className={styles.failure}>
          Не вдалося затвердити план. Спробуйте ще раз.
        </p>
      )}
      <button
        className={[button.primary, styles.approve].join(' ')}
        type="button"
        aria-disabled={busy || isEmpty}
        aria-describedby={isEmpty ? emptyNoteId : undefined}
        onClick={() => void approve()}
      >
        Затвердити план
      </button>
      {isAdding && (
        <AddSubtopicDialog
          sections={sections}
          onAdd={(sectionId, title) => {
            newCount.current += 1;
            const subtopic = { key: `new-${String(newCount.current)}`, title };
            change(addSubtopic(sections, sectionId, subtopic));
            setAdding(false);
          }}
          onClose={() => {
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}
