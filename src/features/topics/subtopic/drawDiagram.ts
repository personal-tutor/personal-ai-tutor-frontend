/** The variables of the theme of Mermaid and the colour of the app that each one takes. */
const THEME_COLORS = {
  background: '--color-surface',
  primaryColor: '--color-primary-soft',
  primaryTextColor: '--color-text',
  primaryBorderColor: '--color-primary',
  secondaryColor: '--color-bg',
  tertiaryColor: '--color-bg',
  lineColor: '--color-text-muted',
  textColor: '--color-text',
};

// Mermaid needs real colour values. The value of a variable is the text `light-dark(…)`,
// so the browser resolves it on an element first.
function themeVariables() {
  const probe = document.body.appendChild(document.createElement('span'));
  const colors = Object.fromEntries(
    Object.entries(THEME_COLORS).map(([name, variable]) => {
      probe.style.color = `var(${variable})`;
      return [name, getComputedStyle(probe).color];
    }),
  );
  probe.remove();
  // The picture is shown as an image, which cannot use the fonts of the app. Mermaid has to
  // measure the words with the font that the image will have.
  return { ...colors, fontFamily: 'system-ui, sans-serif' };
}

export interface Diagram {
  /** The SVG as the address of an image. */
  url: string;
  /** The width of the drawing itself, as a CSS length. */
  width: string | undefined;
}

/** Mermaid is large, so it is loaded with the first diagram. */
export async function drawDiagram(id: string, source: string): Promise<Diagram> {
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({
    startOnLoad: false,
    // Strict, and also no address outside the app: a diagram is text of the AI, and a picture
    // in it would be loaded at once. A diagram cannot change this level itself.
    securityLevel: 'stricter',
    suppressErrorRendering: true,
    theme: 'base',
    themeVariables: themeVariables(),
  });
  const { svg } = await mermaid.render(id, source);
  const width = /viewBox="\S+ \S+ (\S+)/.exec(svg)?.[1];
  // Encoded here, so that a text which cannot be encoded fails like one which cannot be drawn.
  return {
    url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    width: width && `${width}px`,
  };
}
