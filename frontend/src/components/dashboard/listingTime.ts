// Only timestamps are instants. The plan's YYYY-MM-DD values are already local dates.
export function listingInstant(value: string) {
  return new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : value + 'Z');
}

function validZone(zone?: string) {
  if (zone) {
    try {
      return new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone;
    } catch {
      // A browser with older timezone data may not recognise a valid IANA zone.
    }
  }
  return 'UTC';
}

export function isBranchToday(at: string, zone?: string) {
  const day = new Intl.DateTimeFormat('en', { timeZone: validZone(zone) });
  const instant = listingInstant(at);
  return Number.isFinite(instant.getTime()) && day.format(instant) === day.format(new Date());
}

export function listingTime(at: string, ru: boolean, zone?: string, short = false) {
  const instant = listingInstant(at);
  if (!Number.isFinite(instant.getTime())) return ru ? 'время неизвестно' : 'time unavailable';
  const timeZone = validZone(zone);
  const formatted = instant.toLocaleString(ru ? 'ru-RU' : 'en', {
    timeZone, day: short ? undefined : 'numeric', month: short ? undefined : 'long',
    hour: '2-digit', minute: '2-digit',
  });
  return timeZone === 'UTC' ? formatted + ' UTC' : formatted;
}
