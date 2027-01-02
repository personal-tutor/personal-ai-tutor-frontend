import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useMutation } from 'urql';
import { paths } from '@/shared/routing/paths';
import { ErrorMessage } from '@/shared/ui/ErrorMessage/ErrorMessage';
import button from '@/shared/ui/Button.module.css';
import { TextArea, TextField } from '@/shared/ui/Field/Field';
import { BackToTopics } from '../common/BackToTopics';
import { TOPIC_CONTEXT } from '../common/topicCache';
import { CreateTopicMutation } from '../common/topicOperations';
import { useIsShown } from '@/shared/react/useIsShown';
import {
  checkLink,
  checkName,
  checkText,
  MAX_LINKS,
  topicInput,
  type NewTopicForm,
} from './newTopicRules';
import styles from './NewTopicPage.module.css';

export function NewTopicPage() {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<NewTopicForm>({ defaultValues: { name: '', links: [{ url: '' }], text: '' } });
  const links = useFieldArray({ control, name: 'links' });
  // Not the error of the mutation, which stays until the next request.
  const [failure, setFailure] = useState<string>();
  const [{ fetching }, createTopic] = useMutation(CreateTopicMutation);
  const navigate = useNavigate();
  const isShown = useIsShown();

  function clearFailure() {
    setFailure(undefined);
  }

  async function create(form: NewTopicForm) {
    clearFailure();
    const { data, error } = await createTopic({ input: topicInput(form) }, TOPIC_CONTEXT);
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

  return (
    <div className={styles.page}>
      <BackToTopics />
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!fetching) {
            void handleSubmit(create, clearFailure)(event);
          }
        }}
      >
        <TextField
          label="Назва"
          required
          error={errors.name?.message}
          {...register('name', { validate: checkName })}
        />
        <h2 className={styles.heading}>Матеріали (необов’язково)</h2>
        {links.fields.map((field, index) => (
          <TextField
            key={field.id}
            label={`Посилання ${String(index + 1)}`}
            type="url"
            inputMode="url"
            placeholder="https://"
            error={errors.links?.[index]?.url?.message}
            {...register(`links.${String(index)}.url` as `links.${number}.url`, {
              validate: checkLink,
            })}
          />
        ))}
        {links.fields.length < MAX_LINKS && (
          <button
            className={button.secondary}
            type="button"
            onClick={() => {
              links.append({ url: '' });
            }}
          >
            <Plus aria-hidden="true" />
            Додати ще посилання
          </button>
        )}
        <TextArea
          label="Вставити текст"
          rows={5}
          placeholder="Конспект, нотатки…"
          error={errors.text?.message}
          {...register('text', { validate: checkText })}
        />
        <p className={styles.note}>Офіційну документацію застосунок знайде сам.</p>
        {failure && <ErrorMessage>{failure}</ErrorMessage>}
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
