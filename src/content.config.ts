import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

/** Every fact on the site must say where it came from: a repo path or "gate-1" (confirmed by Christos). */
const source = z.string().min(3);

const lens = z.enum(['research', 'engineering', 'both']).default('both');

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    tier: z.enum(['flagship', 'featured', 'standard', 'origin']),
    order: z.number().default(50),
    repo: z.string().optional(), // GitHub repo name; joins with github.generated.json
    period: z.coerce.string(),
    context: z.string(), // e.g. "M1 internship · Hellenic Pasteur Institute"
    categories: z.array(z.string()),
    skills: z.array(z.string()),
    highlights: z.array(z.object({ text: z.string(), lens })).default([]),
    collaborators: z.array(z.string()).default([]),
    image: z.object({ src: z.string(), alt: z.string() }).optional(),
    status: z.string().optional(),
    customPage: z.boolean().default(false),
    source,
  }),
});

const coursework = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/coursework' }),
  schema: z.object({
    title: z.string(),
    module: z.string(),
    programme: z.enum(['M1', 'M2']),
    year: z.coerce.string(),
    team: z.array(z.string()),
    grade: z.string().optional(),
    // Whether the grade is for this project or for the whole module it belongs to.
    gradeOf: z.enum(['project', 'module']).optional(),
    // Distinguishes full assessed projects from engineering labs/logs and course syntheses.
    entryType: z.enum(['project', 'lab', 'notes']).default('project'),
    // One concise line highlighting a key quantitative result or technical outcome.
    outcome: z.string().optional(),
    methods: z.array(z.string()),
    skills: z.array(z.string()),
    repo: z.string().optional(),
    visibility: z.enum(['public', 'private']).default('public'),
    report: z.string().optional(),
    // A figure taken from the project's own repository.
    figure: z.object({ src: z.string(), alt: z.string() }).optional(),
    // Optional expandable deep-dive shown inside the card on /university/.
    breakdown: z.object({
      design: z.string(),
      figure: z.object({ src: z.string(), alt: z.string() }).optional(),
      metrics: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
      table: z.object({
        caption: z.string().optional(),
        headers: z.array(z.string()),
        rows: z.array(z.array(z.string())),
      }).optional(),
      snippet: z.object({
        label: z.string(),
        lang: z.string().default('python'),
        code: z.string(),
      }).optional(),
      takeaway: z.string().optional(),
    }).optional(),
    source,
  }),
});

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    project: z.string(), // project slug
    order: z.number().default(50),
    source,
  }),
});

const timeline = defineCollection({
  loader: file('./src/content/timeline.json'),
  schema: z.object({
    id: z.string(),
    kind: z.enum(['education', 'research', 'project', 'outreach']),
    grade: z.string().optional(),
    title: z.string(),
    org: z.string(),
    place: z.string().optional(),
    start: z.string(), // YYYY-MM
    end: z.string().optional(), // YYYY-MM or undefined = present
    display: z.string().optional(), // shown instead of start–end when exact months are unconfirmed
    summary: z.string(),
    bullets: z.array(z.object({ text: z.string(), lens })).default([]),
    skills: z.array(z.string()).default([]),
    links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
    confirm: z.boolean().default(false), // true = inferred, awaiting Christos's confirmation
    source,
  }),
});

// Release notes, written by scripts/sync-github.mjs from each GitHub release (repos in overrides.releases).
const releases = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/releases' }),
  schema: z.object({
    repo: z.string(),
    tag: z.string(),
    name: z.string(),
    date: z.string(),
    prerelease: z.boolean().default(false),
    source,
  }),
});

// Docs mirrored from a repo by scripts/sync-github.mjs: only the files its site file lists under `docs`.
const mirrorDocs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/mirror-docs' }),
  schema: z.object({
    title: z.string(),
    summary: z.string().default(''),
    order: z.number().default(50),
    path: z.string(),
    ref: z.string(),
    source,
  }),
});

export const collections = { projects, coursework, notes, timeline, releases, mirrorDocs };
