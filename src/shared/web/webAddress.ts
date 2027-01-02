/** The address comes from the AI or its search, so only a valid web address becomes a link. */
export function webAddress(url: string | null | undefined) {
  try {
    const address = new URL(url ?? '');
    return ['http:', 'https:'].includes(address.protocol) ? address : null;
  } catch {
    return null;
  }
}
