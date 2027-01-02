import { useEffect, useId, useState, type CSSProperties } from 'react';
import { drawDiagram, type Diagram } from './drawDiagram';
import { useColorScheme } from './useColorScheme';
import styles from './MermaidDiagram.module.css';

type Drawing = Diagram | 'failed' | undefined;

export function MermaidDiagram({ source }: { source: string }) {
  // Mermaid uses the ID in CSS selectors, which some characters of `useId` would break.
  const id = `diagram-${useId().replace(/[^\w-]/g, '')}`;
  const scheme = useColorScheme();
  const [drawing, setDrawing] = useState<Drawing>();

  useEffect(() => {
    let isStale = false;
    drawDiagram(id, source).then(
      (diagram) => {
        if (!isStale) {
          setDrawing(diagram);
        }
      },
      // The page stays and shows the source, which says more than the reason of the parser.
      () => {
        if (!isStale) {
          setDrawing('failed');
        }
      },
    );
    return () => {
      isStale = true;
    };
    // The colours are read while the diagram is drawn, so it is drawn again with a new scheme.
  }, [id, source, scheme]);

  if (drawing === 'failed') {
    return (
      <div>
        <p className={styles.note}>Не вдалося показати діаграму. Ось її код:</p>
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- it may scroll */}
        <pre tabIndex={0}>
          <code>{source}</code>
        </pre>
      </div>
    );
  }
  if (!drawing) {
    return (
      <p role="status" className={styles.note}>
        Малюю діаграму…
      </p>
    );
  }
  return (
    <figure className={styles.figure}>
      <div
        className={styles.picture}
        role="region"
        aria-label="Діаграма"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- it may scroll
        tabIndex={0}
        style={{ '--diagram-width': drawing.width } as CSSProperties}
      >
        {/* The SVG is made from text of the AI. As an image it runs no script and loads nothing,
            so nothing of it has to be trusted. */}
        <img
          src={drawing.url}
          alt="Схема, її код нижче"
          onError={() => {
            setDrawing('failed');
          }}
        />
      </div>
      {/* The text description of the diagram. */}
      <details>
        <summary className={styles.toggle}>Код діаграми</summary>
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- it may scroll */}
        <pre tabIndex={0}>
          <code>{source}</code>
        </pre>
      </details>
    </figure>
  );
}
