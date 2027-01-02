import { Plus } from 'lucide-react';
import { useRef, useState, type SubmitEvent } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router';
import { useMutation } from 'urql';
import { paths } from '@/shared/routing/paths';
import button from '@/shared/ui/Button.module.css';
import { TextArea, TextField } from '@/shared/ui/TextField/TextField';
import { BackToTopics } from '../common/BackToTopics/BackToTopics';
import { TOPIC_CONTEXT } from '../common/topicCache';
import { CreateTopicMutation } from '../common/topicOperations';
import { useIsShown } from '@/shared/react/useIsShown';
import { MAX_LINKS, validateNewTopic } from './validateNewTopic';
import styles from './NewTopicPage.module.css';

type Errors = ReturnType<typeof validateNewTopic>['errors'];

export function NewTopicPage() {
  const [name, setName] = useState('');
  const [links, setLinks] = useState(['']);
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<Errors | null>(null);
  // Not the error of the mutation, which stays until the next request.
  const [failure, setFailure] = useState<string>();
  const [{ fetching }, createTopic] = useMutation(CreateTopicMutation);
  const navigate = useNavigate();
  const isShown = useIsShown();
  const lastLink = useRef<HTMLInputElement>(null);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fetching) {
      return;
    }
    const form = event.currentTarget;
    const { errors: found, input } = validateNewTopic({ name, links, text });
    flushSync(() => {
      setErrors(found);
      setFailure(undefined);
    });
    if (!input) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    const { data, error } = await createTopic({ input }, TOPIC_CONTEXT);
    if (error) {
      setFailure(
        error.networkError
          ? 'Не вдалося створити тему. Перевірте з’єднання і спробуйте ще раз.'
          : 'Не вдалося створити тему. Спробуйте ще раз.',
      );
    }
    if (data && isShown.current) {
      // Back must not open the sent form again.
      await navigate(paths.topic(data.createTopic.id), { replace: true });
    }
  }

  function addLink() {
    flushSync(() => {
      setLinks([...links, '']);
    });
    lastLink.current?.focus();
  }

  return (
    <div className={styles.page}>
      <BackToTopics />
      <form className={styles.form} noValidate onSubmit={(event) => void submit(event)}>
        <TextField
          label="Назва"
          required
          value={name}
          error={errors?.name}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((old) => old && { ...old, name: undefined });
          }}
        />
        <h2 className={styles.heading}>Матеріали (необов’язково)</h2>
        {links.map((link, index) => (
          <TextField
            // Rows are only added at the end, so the place of a row is its identity.
            key={index}
            ref={index === links.length - 1 ? lastLink : null}
            label={`Посилання ${String(index + 1)}`}
            type="url"
            inputMode="url"
            placeholder="https://"
            value={link}
            error={errors?.links[index]}
            onChange={(event) => {
              setLinks(links.map((old, at) => (at === index ? event.target.value : old)));
              setErrors(
                (old) =>
                  old && {
                    ...old,
                    links: old.links.map((error, at) => (at === index ? undefined : error)),
                  },
              );
            }}
          />
        ))}
        {links.length < MAX_LINKS && (
          <button className={button.secondary} type="button" onClick={addLink}>
            <Plus aria-hidden="true" />
            Додати ще посилання
          </button>
        )}
        <TextArea
          label="Вставити текст"
          rows={5}
          placeholder="Конспект, нотатки…"
          value={text}
          error={errors?.text}
          onChange={(event) => {
            setText(event.target.value);
            setErrors((old) => old && { ...old, text: undefined });
          }}
        />
        <p className={styles.note}>Офіційну документацію застосунок знайде сам.</p>
        {failure && (
          <p role="alert" className={styles.failure}>
            {failure}
          </p>
        )}
        {fetching && (
          <p role="status" className={styles.note}>
            Створюю тему…
          </p>
        )}
        {/* Not `disabled`, which would drop the focus of a keyboard user. */}
        <button className={button.primary} type="submit" aria-disabled={fetching}>
          Знайти джерела
        </button>
      </form>
    </div>
  );
}
