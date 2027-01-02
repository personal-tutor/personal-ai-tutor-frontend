// The limits of `CreateTopicInput` in the schema. The server checks them again.
export const MAX_NAME_LENGTH = 200;
export const MAX_LINKS = 10;
const MAX_TEXT_LENGTH = 20_000;

export interface NewTopicForm {
  name: string;
  links: string[];
  text: string;
}

function isWebAddress(value: string) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** Gives the input of `createTopic`, or why each field is refused. Empty links are left out. */
export function validateNewTopic(form: NewTopicForm) {
  const name = form.name.trim();
  const links = form.links.map((link) => link.trim());
  const errors = {
    name:
      name === ''
        ? 'Напишіть назву теми'
        : name.length > MAX_NAME_LENGTH
          ? `Назва має бути не довшою за ${String(MAX_NAME_LENGTH)} символів`
          : undefined,
    links: links.map((link) =>
      link === '' || isWebAddress(link)
        ? undefined
        : 'Посилання має починатися з http:// або https://',
    ),
    text:
      form.text.length > MAX_TEXT_LENGTH
        ? `Текст має бути не довшим за ${String(MAX_TEXT_LENGTH)} символів`
        : undefined,
  };
  const isValid = !errors.name && !errors.text && errors.links.every((error) => !error);
  return {
    errors,
    input: isValid
      ? {
          name,
          links: links.filter((link) => link !== ''),
          text: form.text.trim() === '' ? null : form.text,
        }
      : null,
  };
}
