import { useId, type ComponentPropsWithRef } from 'react';
import styles from './Field.module.css';

interface FieldProps {
  label: string;
  /** Why the value is refused. */
  error?: string | undefined;
}

function useFieldProps(error: string | undefined) {
  const id = useId();
  const errorId = `${id}-error`;
  return {
    errorId,
    control: {
      id,
      className: styles.control,
      'aria-invalid': Boolean(error),
      'aria-describedby': error ? errorId : undefined,
    },
  };
}

function FieldError({ id, error }: { id: string; error: string | undefined }) {
  return error ? (
    <p id={id} className={styles.error}>
      {error}
    </p>
  ) : null;
}

export function TextField({ label, error, ...input }: FieldProps & ComponentPropsWithRef<'input'>) {
  const { control, errorId } = useFieldProps(error);
  return (
    <div className={styles.field}>
      <label htmlFor={control.id}>{label}</label>
      <input {...input} {...control} />
      <FieldError id={errorId} error={error} />
    </div>
  );
}

export function TextArea({
  label,
  error,
  ...textarea
}: FieldProps & ComponentPropsWithRef<'textarea'>) {
  const { control, errorId } = useFieldProps(error);
  return (
    <div className={styles.field}>
      <label htmlFor={control.id}>{label}</label>
      <textarea {...textarea} {...control} />
      <FieldError id={errorId} error={error} />
    </div>
  );
}

export function SelectField({
  label,
  error,
  ...select
}: FieldProps & ComponentPropsWithRef<'select'>) {
  const { control, errorId } = useFieldProps(error);
  return (
    <div className={styles.field}>
      <label htmlFor={control.id}>{label}</label>
      <select {...select} {...control} />
      <FieldError id={errorId} error={error} />
    </div>
  );
}
