export type Lens = 'research' | 'engineering' | 'both';

export interface CardData {
  kind: 'project' | 'coursework';
  slug: string;
  href: string;
  title: string;
  tagline: string;
  tier?: string;
  context: string;
  period: string;
  skills: string[];
  image?: { src: string; alt: string };
  status?: string;
  activity?: string; // active | maintained | completed
  languages?: { name: string; share: number }[];
  grade?: string;
}

export interface TimelineData {
  id: string;
  kind: 'education' | 'research' | 'project' | 'outreach';
  grade?: string;
  title: string;
  org: string;
  place?: string;
  when: string;
  summary: string;
  bullets: { text: string; lens: Lens }[];
  skills: string[];
  links: { label: string; href: string }[];
}

export interface PillarData { id: string; title: string; skills: { name: string; tools?: string; projects: number; coursework: number; roles: number }[] }

/** Cross-island bus: a selected skill (or null) is broadcast to every island on the page. */
export const SKILL_EVENT = 'cv:skill';
export function emitSkill(skill: string | null) {
  window.dispatchEvent(new CustomEvent(SKILL_EVENT, { detail: skill }));
}
