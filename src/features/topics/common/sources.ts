import type { SourceKind } from '@/gql/graphql';

/** The address comes from a search of the AI, so only a valid web address becomes a link. */
export function webAddress(url: string | null | undefined) {
  try {
    const address = new URL(url ?? '');
    return ['http:', 'https:'].includes(address.protocol) ? address : null;
  } catch {
    return null;
  }
}

export function sourceName({ kind, url }: { kind: SourceKind; url?: string | null }) {
  if (!url) {
    return 'Вставлений текст';
  }
  const address = webAddress(url);
  if (kind !== 'OFFICIAL_DOC' || !address) {
    return url;
  }
  return `${address.hostname}${address.pathname.replace(/\/$/, '')}, офіційна документація`;
}
