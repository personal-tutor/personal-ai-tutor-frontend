import { createContext, useContext, useId, type ComponentProps } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { MermaidDiagram } from './MermaidDiagram/MermaidDiagram';
import styles from './Summary.module.css';

// react-markdown gives each component the node of the text too, which is not an attribute.
function attributes<Props extends { node?: unknown }>(props: Props): Omit<Props, 'node'> {
  const rest = { ...props };
  delete rest.node;
  return rest;
}

const InLink = createContext(false);

// A picture would be loaded from an address that the AI wrote, which can tell its owner what the
// page holds. So it is only a link, which the user decides to open.
function Picture({ src, alt }: ComponentProps<'img'>) {
  // A link cannot hold another one: a linked picture is the text of that link.
  const isInLink = useContext(InLink);
  const address = typeof src === 'string' ? src : '';
  const text = alt === undefined || alt === '' ? address : alt;
  return address && !isInLink ? (
    <a href={address} target="_blank" rel="noreferrer">
      {text}
    </a>
  ) : (
    text
  );
}

// The page has its own title, so the headings of the text start under it.
const components: Components = {
  h1: 'h3',
  h2: 'h3',
  h3: 'h4',
  h4: 'h5',
  h5: 'h6',
  a: (props) => {
    const { href = '', children, ...rest } = attributes(props);
    // react-markdown empties an unsafe address. Such a link would open the app again.
    if (href === '') {
      return children;
    }
    // A link inside the text, for example to a footnote, stays in the tab.
    const tab = href.startsWith('#') ? {} : { target: '_blank', rel: 'noreferrer' };
    return (
      <a {...rest} {...tab} href={href}>
        <InLink value>{children}</InLink>
      </a>
    );
  },
  img: Picture,
  pre: ({ node, children }) => {
    const code = node?.children[0];
    if (code?.type === 'element') {
      const { className } = code.properties;
      const text = code.children[0];
      if (
        Array.isArray(className) &&
        className.includes('language-mermaid') &&
        text?.type === 'text'
      ) {
        return <MermaidDiagram source={text.value.trimEnd()} />;
      }
    }
    return (
      // A wide block scrolls inside itself, which a keyboard can do only when it has the focus.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      <pre tabIndex={0}>{children}</pre>
    );
  },
  table: (props) => (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrolls like a code block
    <div className={styles.scroll} role="region" aria-label="Таблиця" tabIndex={0}>
      <table {...attributes(props)} />
    </div>
  ),
};

// The words of the footnotes are English by default. The heading is shown, so it needs no class.
const FOOTNOTES = {
  footnoteLabel: 'Примітки',
  footnoteLabelProperties: {},
  footnoteBackLabel: (index: number) => `Назад до тексту ${String(index + 1)}`,
};

interface SummaryProps {
  markdown: string;
  /** For a text that is not read as a page. */
  className?: string | undefined;
}

/** Text of the AI. react-markdown shows its raw HTML as text and removes unsafe addresses. */
export default function Summary({ markdown, className }: SummaryProps) {
  // A page with a chat shows several texts, whose footnotes need different IDs.
  const id = useId();
  return (
    <div className={[styles.summary, className].filter(Boolean).join(' ')}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        remarkRehypeOptions={{ ...FOOTNOTES, clobberPrefix: `${id}-` }}
        components={components}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
