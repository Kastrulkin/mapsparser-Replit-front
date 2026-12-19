import type { PriceQuality } from './PriceListQuality';

export function nextPriceItem(quality?: PriceQuality) {
  return quality?.decisions?.find(item => item.kind === 'price' && item.choice === null)
    ?? quality?.decisions?.find(item => item.choice === null)
    ?? quality?.durations.find(item => item.choice === null);
}

// Today and Chat use the same order. An existing commitment always takes priority.
export function listingNextStep(input: {
  blocked?: boolean; working?: boolean; quality?: PriceQuality; mapOffer?: boolean;
  replies?: number; changes?: number; hints?: boolean;
}) {
  if (input.blocked) return 'attention';
  if (input.working) return 'tracking';
  if (input.hints !== false && nextPriceItem(input.quality)) return 'price';
  if (input.mapOffer || input.changes) return 'services';
  if (input.replies) return 'replies';
  return 'summary';
}
