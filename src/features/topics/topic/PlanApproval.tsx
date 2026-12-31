import { Plus } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useMutation } from 'urql';
import type { SourceKind } from '@/gql/graphql';
import button from '@/shared/ui/Button.module.css';
import { TOPIC_CONTEXT } from '../common/topicCache';
import { ApprovePlanMutation, UpdatePlanMutation } from '../common/topicOperations';
import { AddSubtopicDialog } from './AddSubtopicDialog';
import {
  addSubtopic,
  draftOf,
  dropIntoSection,
  dropSubtopic,
  moveSubtopic,
  planInput,
  removeSubtopic,
  type DraftSection,
} from './planDraft';
import { PlanSection } from './PlanSection';
import styles from './PlanApproval.module.css';

interface PlanTopic {
  id: string;
  planVersion: number;
  sources: { id: string; kind: SourceKind; url?: string | null; approved: boolean }[];
  sections: Parameters<typeof draftOf>[0];
}

function sourceName({ kind, url }: PlanTopic['sources'][number]) {
  if (!url) {
    return 'Вставлений текст';
  }
  return kind === 'OFFICIAL_DOC' ? `${new URL(url).hostname}, офіційна документація` : url;
}

const newDraft = (topic: PlanTopic) => ({
  version: topic.planVersion,
  sections: draftOf(topic.sections),
  approvedSourceIds: topic.sources.filter((source) => source.approved).map((source) => source.id),
});

/** The proposed sources and plan of a new topic, which the user changes and approves. */
export function PlanApproval({ topic }: { topic: PlanTopic }) {
  const [draft, setDraft] = useState(() => newDraft(topic));
  // The server has another plan, for example from a second tab: the changes start over.
  if (draft.version !== topic.planVersion) {
    setDraft(newDraft(topic));
  }
  const [isAdding, setAdding] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [isFailed, setFailed] = useState(false);
  const [updating, updatePlan] = useMutation(UpdatePlanMutation);
  const [approving, approvePlan] = useMutation(ApprovePlanMutation);
  const busy = updating.fetching || approving.fetching;
  const planRef = useRef<HTMLDivElement>(null);
  const dragged = useRef<string | null>(null);
  const newCount = useRef(0);
  const emptyNoteId = useId();

  const { sections, approvedSourceIds } = draft;
  const isEmpty = sections.every((section) => section.subtopics.length === 0);

  function change(next: DraftSection[]) {
    setDraft({ ...draft, sections: next });
  }

  function focus(target: string) {
    planRef.current?.querySelector<HTMLElement>(`[data-focus="${target}"]`)?.focus();
  }

  function move(key: string, step: -1 | 1) {
    const next = moveSubtopic(sections, key, step);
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
    if (key) {
      change(
        targetKey
          ? dropSubtopic(sections, key, targetKey)
          : dropIntoSection(sections, key, sectionId),
      );
    }
  }

  async function approve() {
    if (busy || isEmpty) {
      return;
    }
    setFailed(false);
    const input = { planVersion: draft.version, approvedSourceIds, sections: planInput(sections) };
    const saved = await updatePlan({ id: topic.id, input }, TOPIC_CONTEXT);
    if (!saved.data) {
      setFailed(true);
      return;
    }
    const { planVersion } = saved.data.updatePlan;
    const approved = await approvePlan({ id: topic.id, planVersion }, TOPIC_CONTEXT);
    if (approved.error) {
      setFailed(true);
    }
  }

  return (
    <div className={styles.approval}>
      <div className={styles.columns}>
        <fieldset className={styles.sources}>
          <legend className={styles.heading}>Джерела</legend>
          {topic.sources.map((source) => (
            <label key={source.id} className={styles.source}>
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
        </div>
      </div>
      <p role="status" className={styles.hidden}>
        {busy ? 'Затверджую план…' : announcement}
      </p>
      {isEmpty && (
        <p id={emptyNoteId} className={styles.note}>
          Додайте хоча б одну підтему
        </p>
      )}
      {isFailed && !busy && (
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
