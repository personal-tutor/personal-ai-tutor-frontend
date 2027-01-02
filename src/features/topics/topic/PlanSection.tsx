import { ArrowDown, ArrowUp, GripVertical, X } from 'lucide-react';
import type { DragEvent } from 'react';
import type { DraftSection } from './planDraft';
import styles from './PlanApproval.module.css';

interface PlanSectionProps {
  section: DraftSection;
  /** The first and the last section: there is nowhere to move further. */
  isFirst: boolean;
  isLast: boolean;
  onMove: (key: string, step: -1 | 1) => void;
  onRemove: (key: string) => void;
  onDragStart: (key: string) => void;
  onDragEnd: () => void;
  /** On a subtopic, or on the section itself when it has none. */
  onDrop: (targetKey: string | null) => void;
}

export function PlanSection(props: PlanSectionProps) {
  const { section, isFirst, isLast, onMove, onRemove, onDragStart, onDragEnd, onDrop } = props;
  const count = section.subtopics.length;
  // Without this the browser refuses the drop.
  const allowDrop = (event: DragEvent) => {
    event.preventDefault();
  };

  return (
    // Dragging is only a second way for a mouse: the buttons do the same with a keyboard.
    <section
      onDragOver={count === 0 ? allowDrop : undefined}
      onDrop={
        count === 0
          ? (event) => {
              event.preventDefault();
              onDrop(null);
            }
          : undefined
      }
    >
      <h3 className={styles.sectionTitle}>{section.title}</h3>
      <ul className={styles.list} aria-label={section.title}>
        {section.subtopics.map((subtopic, index) => {
          const { key, title } = subtopic;
          const atTop = isFirst && index === 0;
          const atBottom = isLast && index === count - 1;
          return (
            // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
            <li
              key={key}
              className={styles.row}
              onDragOver={allowDrop}
              onDrop={(event) => {
                event.preventDefault();
                onDrop(key);
              }}
            >
              {/* Shown on a wide screen only, see the CSS. */}
              <span
                className={styles.handle}
                aria-hidden="true"
                draggable="true"
                onDragStart={(event) => {
                  // Firefox starts a drag only with data.
                  event.dataTransfer.setData('text/plain', title);
                  const row = event.currentTarget.closest('li');
                  if (row) {
                    event.dataTransfer.setDragImage(row, 0, 0);
                  }
                  onDragStart(key);
                }}
                onDragEnd={onDragEnd}
              >
                <GripVertical />
              </span>
              <span className={styles.title}>{title}</span>
              {/* `aria-disabled`, so that the focus stays when a row reaches the end. */}
              <button
                className={styles.icon}
                type="button"
                data-focus={`up ${key}`}
                aria-label={`Вище: ${title}`}
                aria-disabled={atTop}
                onClick={() => {
                  if (!atTop) {
                    onMove(key, -1);
                  }
                }}
              >
                <ArrowUp aria-hidden="true" />
              </button>
              <button
                className={styles.icon}
                type="button"
                data-focus={`down ${key}`}
                aria-label={`Нижче: ${title}`}
                aria-disabled={atBottom}
                onClick={() => {
                  if (!atBottom) {
                    onMove(key, 1);
                  }
                }}
              >
                <ArrowDown aria-hidden="true" />
              </button>
              <button
                className={styles.icon}
                type="button"
                data-focus={`remove ${key}`}
                aria-label={`Прибрати: ${title}`}
                onClick={() => {
                  onRemove(key);
                }}
              >
                <X aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      {count === 0 && <p className={styles.note}>Порожній розділ не збережеться</p>}
    </section>
  );
}
