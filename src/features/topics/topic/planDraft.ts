// The changes of a plan before it is saved. All functions return new lists, or the given one
// when the change cannot be done.

/** The limit of `PlanSectionInput` in the schema. */
export const MAX_SUBTOPICS = 30;

export interface DraftSubtopic {
  /** Stays the same while the draft lives, also for a subtopic the server does not have. */
  key: string;
  id?: string;
  title: string;
}

export interface DraftSection {
  id: string;
  title: string;
  subtopics: DraftSubtopic[];
}

interface ServerSection {
  id: string;
  title: string;
  subtopics: { id: string; title: string }[];
}

export function draftOf(sections: ServerSection[]): DraftSection[] {
  return sections.map((section) => ({
    id: section.id,
    title: section.title,
    subtopics: section.subtopics.map(({ id, title }) => ({ key: id, id, title })),
  }));
}

/** `sections` of `UpdatePlanInput`. The server refuses a section without subtopics. */
export function planInput(sections: DraftSection[]) {
  return sections
    .filter((section) => section.subtopics.length > 0)
    .map((section) => ({
      id: section.id,
      title: section.title,
      subtopics: section.subtopics.map(({ id, title }) => (id ? { id, title } : { title })),
    }));
}

function findPlace(sections: DraftSection[], key: string) {
  for (const [section, { subtopics }] of sections.entries()) {
    const index = subtopics.findIndex((subtopic) => subtopic.key === key);
    const subtopic = subtopics[index];
    if (subtopic) {
      return { section, index, subtopic };
    }
  }
  return undefined;
}

export function removeSubtopic(sections: DraftSection[], key: string): DraftSection[] {
  return sections.map((section) => ({
    ...section,
    subtopics: section.subtopics.filter((subtopic) => subtopic.key !== key),
  }));
}

export function isFull(section: DraftSection | undefined) {
  return (section?.subtopics.length ?? 0) >= MAX_SUBTOPICS;
}

function insert(sections: DraftSection[], at: number, index: number, subtopic: DraftSubtopic) {
  return sections.map((section, number) =>
    number === at
      ? { ...section, subtopics: section.subtopics.toSpliced(index, 0, subtopic) }
      : section,
  );
}

export function addSubtopic(sections: DraftSection[], sectionId: string, subtopic: DraftSubtopic) {
  const at = sections.findIndex((section) => section.id === sectionId);
  return insert(sections, at, sections[at]?.subtopics.length ?? 0, subtopic);
}

/** One place up or down. Over the border of a section it goes to the next one. */
export function moveSubtopic(sections: DraftSection[], key: string, step: -1 | 1) {
  const place = findPlace(sections, key);
  if (!place) {
    return sections;
  }
  const { section, index, subtopic } = place;
  const without = removeSubtopic(sections, key);
  const newIndex = index + step;
  if (newIndex >= 0 && newIndex <= (without[section]?.subtopics.length ?? 0)) {
    return insert(without, section, newIndex, subtopic);
  }
  const neighbor = without[section + step];
  if (!neighbor || isFull(neighbor)) {
    return sections;
  }
  return insert(without, section + step, step === 1 ? 0 : neighbor.subtopics.length, subtopic);
}

/** The dragged subtopic takes the place of the one it is dropped on. */
export function dropSubtopic(sections: DraftSection[], key: string, targetKey: string) {
  const place = findPlace(sections, key);
  const target = findPlace(sections, targetKey);
  if (!place || !target || key === targetKey) {
    return sections;
  }
  const without = removeSubtopic(sections, key);
  return isFull(without[target.section])
    ? sections
    : insert(without, target.section, target.index, place.subtopic);
}

/** For a section without subtopics, which has none to drop on. */
export function dropIntoSection(sections: DraftSection[], key: string, sectionId: string) {
  const place = findPlace(sections, key);
  const isRefused = isFull(sections.find((section) => section.id === sectionId));
  return place && !isRefused
    ? addSubtopic(removeSubtopic(sections, key), sectionId, place.subtopic)
    : sections;
}
