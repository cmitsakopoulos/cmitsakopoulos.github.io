import { getCollection, type CollectionEntry } from 'astro:content';
import gh from '../data/github.generated.json';
import { pillars, tools } from '../data/skills';
import { period } from './util';
import type { CardData, PillarData, TimelineData } from './types';

type Repo = (typeof gh.repos)[keyof typeof gh.repos];
export const repoInfo = (name?: string): Repo | undefined =>
  name ? (gh.repos as Record<string, Repo>)[name] : undefined;
export const ghSyncedAt = gh.syncedAt;

const TIER = { flagship: 0, featured: 1, standard: 2, origin: 3 } as const;

export async function getProjects() {
  const all = await getCollection('projects');
  return all.sort((a, b) => TIER[a.data.tier] - TIER[b.data.tier] || a.data.order - b.data.order);
}

export async function getCoursework() {
  const all = await getCollection('coursework');
  return all.sort((a, b) => a.data.programme.localeCompare(b.data.programme) || a.data.title.localeCompare(b.data.title));
}

/** Format a French /20 score or mention as "Mention (≈ UK equivalent)", leaving 20/20 and UK grades untouched. */
export function formatGrade(raw?: string): string | undefined {
  if (!raw) return undefined;
  const s = raw.trim();
  const num = s.match(/^(\d+(?:\.\d+)?)\s*\/\s*20\b/);
  if (num) {
    const score = parseFloat(num[1]);
    if (score >= 20) return '20/20';
    if (score >= 16) return 'Très Bien (≈ Distinction)';
    if (score >= 14) return 'Bien (≈ Merit)';
    if (score >= 12) return 'Assez Bien';
    return s;
  }
  if (/^mention\s+tr[eè]s\s+bien$/i.test(s)) return 'Très Bien (≈ Distinction)';
  if (/^mention\s+bien$/i.test(s)) return 'Mention Bien (≈ Merit)';
  return s;
}

/** Hover tooltip showing the exact official /20 mark when a grade is converted to a mention. */
export function gradeTitle(raw?: string): string | undefined {
  if (!raw) return undefined;
  return /\d+(?:\.\d+)?\s*\/\s*20\b/.test(raw) && !/^20\/20$/.test(raw.trim())
    ? `Official mark: ${raw.trim()} (French /20 scale)`
    : undefined;
}

export async function getTimeline(): Promise<TimelineData[]> {
  const all = await getCollection('timeline');
  return all
    .map((e) => e.data)
    .sort((a, b) => b.start.localeCompare(a.start))
    .map((d) => ({
      id: d.id, kind: d.kind, grade: formatGrade(d.grade), title: d.title, org: d.org, place: d.place, when: period(d),
      summary: d.summary, bullets: d.bullets, skills: d.skills, links: d.links,
    }));
}

export async function getNotes(project: string) {
  const all = await getCollection('notes');
  return all.filter((n) => n.data.project === project).sort((a, b) => a.data.order - b.data.order);
}

export const projectHref = (p: CollectionEntry<'projects'>) => `/projects/${p.id}/`;

export function projectCard(p: CollectionEntry<'projects'>): CardData {
  const r = repoInfo(p.data.repo);
  return {
    kind: 'project', slug: p.id, href: projectHref(p), title: p.data.title, tagline: p.data.tagline,
    tier: p.data.tier, context: p.data.context, period: p.data.period, skills: p.data.skills,
    image: p.data.image, status: p.data.status, activity: r?.activityStatus, languages: r?.languages,
  };
}

/** A coursework grade with what it grades: 'Project 20/20' or 'Module · Très Bien (≈ Distinction)'. */
export const gradeLabel = (c: CollectionEntry<'coursework'>) => {
  if (!c.data.grade) return undefined;
  const formatted = formatGrade(c.data.grade);
  return c.data.gradeOf === 'module' ? `Module · ${formatted}` : `Project ${formatted}`;
};

export function courseworkCard(c: CollectionEntry<'coursework'>): CardData {
  return {
    kind: 'coursework', slug: c.id, href: `/university/#${c.id}`, title: c.data.title,
    tagline: c.data.methods.slice(0, 3).join(' · '), context: `${c.data.programme} · ${c.data.module}`,
    period: c.data.year, skills: c.data.skills, grade: gradeLabel(c),
  };
}

export async function getPillars(): Promise<PillarData[]> {
  const [projects, coursework, timeline] = await Promise.all([getProjects(), getCoursework(), getCollection('timeline')]);
  const count = (s: string) => ({
    projects: projects.filter((p) => p.data.skills.includes(s)).length,
    coursework: coursework.filter((c) => c.data.skills.includes(s)).length,
    roles: timeline.filter((t) => t.data.skills.includes(s)).length,
  });
  return pillars.map((p) => ({ id: p.id, title: p.title, skills: p.skills.map((s) => ({ name: s, tools: tools[s], ...count(s) })) }));
}
