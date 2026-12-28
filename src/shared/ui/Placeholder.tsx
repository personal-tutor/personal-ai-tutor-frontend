import styles from './Placeholder.module.css';

export function Placeholder({ text }: { text: string }) {
  return <p className={styles.text}>{text}</p>;
}
