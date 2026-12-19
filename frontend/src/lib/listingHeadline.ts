/** Keep the author's headline separate from the original plan topic. */
export function listingHeadline(text: string | undefined, topic: string) {
  const first = text?.trim().split('\n', 1)[0].trim();
  if (!first) return topic;
  const symbols = Array.from(first);
  return symbols.length > 110 ? symbols.slice(0, 109).join('').trimEnd() + '…' : first;
}
