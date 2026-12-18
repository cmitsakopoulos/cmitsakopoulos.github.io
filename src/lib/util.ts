const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtMonth(ym?: string): string {
  if (!ym) return 'present';
  const [y, m] = ym.split('-').map(Number);
  return m ? `${MONTHS[m - 1]} ${y}` : String(y);
}

export function period(e: { start: string; end?: string; display?: string }): string {
  return e.display ?? `${fmtMonth(e.start)} – ${fmtMonth(e.end)}`;
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const base = (p: string) => p; // single place to add a base path if ever needed
