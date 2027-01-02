import type { SourceKind } from '@/gql/graphql';
import { webAddress } from '@/shared/web/webAddress';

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
