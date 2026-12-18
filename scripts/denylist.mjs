// Loads the redaction denylist WITHOUT it ever living in the repository.
// CI: the GitHub secret REDACTION_DENYLIST (one regex per line).
// Local: ../_private_inputs/redaction.md, the fenced block under "Denylist".
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

export function loadDenylist({ required = false } = {}) {
  let raw = process.env.REDACTION_DENYLIST ?? '';
  if (!raw.trim()) {
    const local = resolve(here, '../../_private_inputs/redaction.md');
    if (existsSync(local)) {
      const md = readFileSync(local, 'utf8');
      const m = md.match(/Denylist[^\n]*\n```\n([\s\S]*?)```/);
      raw = m ? m[1] : '';
    }
  }
  const patterns = raw.split('\n').map((s) => s.trim()).filter(Boolean).map((s) => new RegExp(s, 'i'));
  if (required && patterns.length === 0) {
    throw new Error('Redaction denylist not found (set REDACTION_DENYLIST or provide ../_private_inputs/redaction.md). Refusing to continue.');
  }
  return patterns;
}

export function findHits(text, patterns) {
  return patterns.filter((re) => re.test(text)).map((re) => re.source);
}
