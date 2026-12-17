export function formatGold(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function formatDuration(sec?: number | null): string {
  if (!sec || sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function attrInfo(attr: string): { label: string; color: string; short: string } {
  switch (attr) {
    case 'DOTA_ATTRIBUTE_STRENGTH':
      return { label: 'Strength', color: 'var(--attr-str)', short: 'STR' };
    case 'DOTA_ATTRIBUTE_AGILITY':
      return { label: 'Agility', color: 'var(--attr-agi)', short: 'AGI' };
    case 'DOTA_ATTRIBUTE_INTELLECT':
      return { label: 'Intelligence', color: 'var(--attr-int)', short: 'INT' };
    default:
      return { label: 'Universal', color: 'var(--attr-all)', short: 'ALL' };
  }
}

export function wrColorClass(wr?: number | null): string {
  if (wr == null) return 'text-secondary';
  if (wr >= 40) return 'wr-high';
  if (wr >= 32) return 'wr-mid';
  return 'wr-low';
}

export function formatAbilityVal(v: string | number | number[] | null | undefined): string {
  if (v == null || v === '' || v === '0') return '—';
  if (Array.isArray(v)) return v.join(' / ');
  return String(v);
}

export function stripHtml(html?: string | null): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();
}
