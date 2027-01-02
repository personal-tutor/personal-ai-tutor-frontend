// The limits of `CreateTopicInput` in the schema. The server checks them again.
export const MAX_NAME_LENGTH = 200;
export const MAX_LINKS = 10;
const MAX_TEXT_LENGTH = 20_000;

export interface NewTopicForm {
  name: string;
  links: { url: string }[];
  text: string;
}

function isWebAddress(value: string) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function checkName(value: string) {
  const name = value.trim();
  if (name === '') {
    return 'Напишіть назву теми';
  }
  return (
    name.length <= MAX_NAME_LENGTH ||
    `Назва має бути не довшою за ${String(MAX_NAME_LENGTH)} символів`
  );
}

export function checkLink(value: string) {
  const link = value.trim();
  return link === '' || isWebAddress(link) || 'Посилання має починатися з http:// або https://';
}

export function checkText(value: string) {
  return (
    value.length <= MAX_TEXT_LENGTH ||
    `Текст має бути не довшим за ${String(MAX_TEXT_LENGTH)} символів`
  );
}

/** The input of `createTopic`. Empty links are left out. */
export function topicInput({ name, links, text }: NewTopicForm) {
  return {
    name: name.trim(),
    links: links.map(({ url }) => url.trim()).filter((url) => url !== ''),
    text: text.trim() === '' ? null : text,
  };
}
