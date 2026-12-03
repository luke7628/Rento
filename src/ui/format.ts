const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(utc(iso))
    .replace(',', '');
}

export function formatDateLong(iso: string): string {
  return new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(utc(iso));
}

export function firstName(name: string | undefined): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}

export function parseMoney(text: string): number {
  const n = Number(text.replace(/[^0-9]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

export function floorLabel(floor: number): string {
  if (floor === 0) return 'Ground';
  if (floor === 1) return 'Upstairs';
  return `Level ${floor}`;
}
