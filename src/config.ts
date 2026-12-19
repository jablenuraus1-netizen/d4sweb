export const FORM_ENDPOINT = (import.meta.env.VITE_FORM_ENDPOINT ?? '').trim();
export const FORM_BACKUP_ENDPOINT = (import.meta.env.VITE_FORM_BACKUP_ENDPOINT ?? '').trim();
export const HAS_FORM_ENDPOINT = Boolean(FORM_ENDPOINT || FORM_BACKUP_ENDPOINT);

export const SITE = {
  brand: 'D4S Platform',
  fullName: 'Design For Solution',
  city: 'Mirpur DOHS, Dhaka',
  timezone: 'Asia/Dhaka',
  email: 'hello@d4splatform.com',
  hours: 'Sun–Thu, 10:00 AM–7:00 PM BST',
  consultationDuration: '30 min Free Consultation',
  storageKey: 'd4s_booking_requests_v1',
} as const;

export function getDhakaTodayISO(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: SITE.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export function formatDhakaDateTime(date: Date): {
  weekday: string;
  dateLabel: string;
  timeLabel: string;
} {
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: SITE.timezone,
    weekday: 'long',
  }).format(date);

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    timeZone: SITE.timezone,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);

  const timeLabel = new Intl.DateTimeFormat('en-GB', {
    timeZone: SITE.timezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
    .format(date)
    .toUpperCase();

  return { weekday, dateLabel, timeLabel };
}

export function formatDhakaFullTimestamp(date: Date): string {
  const { weekday, dateLabel, timeLabel } = formatDhakaDateTime(date);
  return `${weekday}, ${dateLabel} · ${timeLabel} BST`;
}
