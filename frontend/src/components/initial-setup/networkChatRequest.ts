export type NetworkSetupRequest = { action: 'preview' | 'discover'; text?: string };

export function networkChatRequest(message: string): NetworkSetupRequest | null {
  if (/(найди|найти|поищи|поискать|проверь|проверить|подбери).{0,65}(точк|филиал)/i.test(message) && !/https?:\/\//i.test(message)) {
    return { action: 'discover' };
  }
  if (/^конкурент(?:\s|:|$)/i.test(message)) return null;
  const links = message.match(/https?:\/\/[^\s<>]+/gi);
  if (links && links.every(url => /https?:\/\/(?:[\w-]+\.)?(?:yandex\.[\w.]+|ya\.ru|2gis\.[a-z]+|google\.[\w.]+|maps\.app\.goo\.gl)(?:\/|$)/i.test(url))) {
    return { action: 'preview', text: links.join('\n') };
  }
  return null;
}

