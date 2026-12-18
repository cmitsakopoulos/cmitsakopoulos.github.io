// Build-time GitHub sync: refreshes live repository facts (activity, languages, releases), the release
// notes of repos listed in overrides.releases, and the mirror files of repos listed in overrides.mirror.
// Copy never comes from GitHub descriptions. Mirrored copy comes only from a file the owner keeps in the
// repo for this purpose (e.g. Mai-An-Lab/docs/site.json). On any failure, keeps the last committed data.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
import sharp from 'sharp';
import { loadDenylist, findHits } from './denylist.mjs';

const USER = 'cmitsakopoulos';
const root = (p) => new URL(`../${p}`, import.meta.url);
const OUT = root('src/data/github.generated.json');
const overrides = JSON.parse(readFileSync(root('src/data/overrides.json'), 'utf8'));
const previous = (() => { try { return JSON.parse(readFileSync(OUT, 'utf8')).repos ?? {}; } catch { return {}; } })();
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-sync' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const DAY = 86_400_000;
const statusOf = (r, now) => {
  if (r.archived) return 'archived';
  const age = (now - Date.parse(r.pushed_at)) / DAY;
  return age <= 30 ? 'active' : age <= 180 ? 'maintained' : 'completed';
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function request(url, accept) {
  const res = await fetch(url, { headers: accept ? { ...headers, Accept: accept } : headers, signal: AbortSignal.timeout(20_000) });
  if (!res.ok && res.status !== 202) throw Object.assign(new Error(`${res.status} ${url}`), { status: res.status });
  return res;
}
const get = async (url) => (await request(url)).json();

/** 52 weekly commit totals, oldest first. GitHub answers 202 while it computes; retry, else keep the old series. */
async function weeklyCommits(full, fallback) {
  for (let i = 0; i < 4; i++) {
    const res = await request(`https://api.github.com/repos/${full}/stats/commit_activity`);
    if (res.status === 200) { const d = await res.json(); if (Array.isArray(d) && d.length) return d.map((w) => w.total); }
    await sleep(1500 * (i + 1));
  }
  return fallback ?? null;
}

/** Fetch a file's raw bytes at a ref. */
async function rawFile(full, path, ref) {
  const res = await request(`https://api.github.com/repos/${full}/contents/${encodeURI(path)}?ref=${encodeURIComponent(ref)}`, 'application/vnd.github.raw');
  return Buffer.from(await res.arrayBuffer());
}

// ---- release notes: one Markdown file per release, rendered by the `releases` content collection ----
function writeReleaseNotes(repo, rels, deny) {
  const dir = root(`src/content/releases/${repo}/`);
  mkdirSync(dir, { recursive: true });
  const keep = new Set();
  for (const x of rels) {
    const file = `${x.tag_name.replace(/[^\w.-]/g, '_')}.md`;
    let body = (x.body ?? '').replace(/\r\n/g, '\n').trim();
    // Headings sit under the page's own h2 per release: shift so the top level in a note is h3.
    const levels = [...body.matchAll(/^(#{1,6}) /gm)].map((h) => h[1].length);
    const shift = levels.length ? Math.max(0, 3 - Math.min(...levels)) : 0;
    if (shift) body = body.replace(/^(#{1,6}) /gm, (_, h) => '#'.repeat(Math.min(6, h.length + shift)) + ' ');
    if (findHits(body + x.name, deny).length) { console.warn(`[sync] skipped release notes ${repo}@${x.tag_name} (denylist)`); continue; }
    const fm = { repo, tag: x.tag_name, name: x.name || x.tag_name, date: x.published_at, prerelease: !!x.prerelease, source: x.html_url };
    writeFileSync(new URL(file, dir), `---\n${Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${body}\n`);
    keep.add(file);
  }
  for (const f of readdirSync(dir)) if (f.endsWith('.md') && !keep.has(f)) rmSync(new URL(f, dir));
}

// ---- mirror: the repo's own site file plus its screenshots ----
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
function validateMirror(m) {
  const errs = [];
  if (m?.version !== 1) errs.push('version must be 1');
  if (!isStr(m?.tagline)) errs.push('tagline');
  if (!Array.isArray(m?.screenshots) || !m.screenshots.every((s) => isStr(s.path) && isStr(s.alt) && /\.(png|jpe?g|webp)$/i.test(s.path))) errs.push('screenshots');
  if (m?.screenshots?.filter((s) => s.role === 'hero').length !== 1) errs.push('exactly one hero screenshot');
  if (!Array.isArray(m?.features) || !m.features.every((f) => isStr(f.title) && isStr(f.body))) errs.push('features');
  if (!Array.isArray(m?.stats) || !m.stats.every((s) => isStr(s.value) && isStr(s.label))) errs.push('stats');
  const nodes = m?.architecture?.nodes, edges = m?.architecture?.edges;
  if (!Array.isArray(nodes) || !nodes.every((n) => isStr(n.id) && isStr(n.title) && [n.x, n.y, n.w, n.h].every(Number.isFinite))) errs.push('architecture.nodes');
  const ids = new Set((nodes ?? []).map((n) => n.id));
  if (!Array.isArray(edges) || !edges.every((e) => ids.has(e.from) && ids.has(e.to))) errs.push('architecture.edges');
  // Optional sections: checked only when present.
  const items = (a, ok) => Array.isArray(a) && a.length > 0 && a.every(ok);
  if (m.sources && !(isStr(m.sources.title) && items(m.sources.items, (i) => isStr(i.name) && isStr(i.body)))) errs.push('sources');
  if (m.catalogue && !(isStr(m.catalogue.title) && isStr(m.catalogue.body) && items(m.catalogue.steps, (x) => isStr(x.title) && isStr(x.body)))) errs.push('catalogue');
  if (m.network && !(isStr(m.network.title) && items(m.network.paths, (x) => isStr(x.id) && isStr(x.name) && isStr(x.body)) && items(m.network.devices, (x) => isStr(x.id) && isStr(x.name)))) errs.push('network');
  if (m.network?.scenarios && !items(m.network.scenarios, (x) => isStr(x.id) && isStr(x.name) && items(x.steps, isStr))) errs.push('network.scenarios');
  if (m.network?.music && !(isStr(m.network.music.body) && items(m.network.music.modes, (x) => isStr(x.id) && isStr(x.name)))) errs.push('network.music');
  if (m.autoplay && !(isStr(m.autoplay.title) && isStr(m.autoplay.body) && items(m.autoplay.rules, (x) => isStr(x.id) && isStr(x.name) && isStr(x.body)))) errs.push('autoplay');
  if (m.network?.story && !(Array.isArray(m.network.story) && m.network.story.every((id) => id === 'alone' || m.network.scenarios?.some((x) => x.id === id)))) errs.push('network.story');
  if (m.reel && !items(m.reel.beats, (x) => isStr(x.line))) errs.push('reel');
  if (!m.features?.every((f) => f.demo === undefined || ['household', 'autoplay'].includes(f.demo))) errs.push('features.demo');
  if (m.docs && !items(m.docs, (x) => isStr(x.path) && /\.md$/i.test(x.path) && /^[a-z0-9-]+$/.test(x.slug ?? '') && isStr(x.title))) errs.push('docs');
  return errs;
}

// ---- mirrored docs: only the Markdown files listed in the site file's `docs`, nothing else ----
const posix = (base, rel) => {
  const parts = base.split('/').slice(0, -1);
  for (const seg of rel.split('/')) { if (seg === '..') { if (!parts.length) return null; parts.pop(); } else if (seg && seg !== '.') parts.push(seg); }
  return parts.join('/');
};
async function syncDocs(full, docs, ref, slug, shots, deny) {
  const dir = root(`src/content/mirror-docs/${slug}/`);
  const imgDir = root(`public/mirror/${slug}/docs/`);
  mkdirSync(dir, { recursive: true }); mkdirSync(imgDir, { recursive: true });
  const bySrcPath = new Map(shots.map((s) => [s.path, s.src]));
  const byDocPath = new Map(docs.map((d) => [d.path, d.slug]));
  const gh = `https://github.com/${full}`;
  const keep = new Set(), keepImg = new Set();
  for (const [i, d] of docs.entries()) {
    let md = (await rawFile(full, d.path, ref)).toString('utf8').replace(/\r\n/g, '\n');
    md = md.replace(/^# .*\n+/, ''); // the page supplies the title
    md = md.replace(/^> \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/gm, (_, k) => `> **${k[0] + k.slice(1).toLowerCase()}.**`);
    const out = [];
    for (const part of md.split(/(^```[\s\S]*?^```)/m)) { // leave code blocks alone
      if (part.startsWith('```')) { out.push(part); continue; }
      out.push(await rewriteLinks(part));
    }
    async function rewriteLinks(text) {
      const jobs = [];
      text.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)\)/g, (all, bang, label, url) => { jobs.push({ all, bang, label, url }); return all; });
      for (const j of jobs) {
        if (/^(https?:|mailto:|#)/.test(j.url)) continue;
        const [path, hash = ''] = j.url.split('#');
        const target = posix(d.path, path);
        let to;
        if (target === null) to = `${gh}/${path.replace(/^(\.\.\/)+/, '')}`; // e.g. ../../tree/flet
        else if (j.bang) {
          if (bySrcPath.has(target)) to = bySrcPath.get(target);
          else if (/\.(png|jpe?g|webp)$/i.test(target)) {
            const name = target.replace(/[^\w.-]/g, '-').replace(/\.\w+$/, '.jpg');
            if (!existsSync(new URL(name, imgDir))) {
              await sharp(await rawFile(full, target, ref)).resize({ width: 2000, withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 82, mozjpeg: true }).toFile(new URL(name, imgDir).pathname);
            }
            keepImg.add(name); to = `/mirror/${slug}/docs/${name}`;
          } else to = `${gh}/raw/${ref}/${target}`;
        } else if (byDocPath.has(target)) to = `/projects/${slug}/docs/${byDocPath.get(target)}/${hash ? '#' + hash : ''}`;
        else to = `${gh}/${/\.\w+$|(^|\/)[A-Z][A-Z_]+$/.test(target) ? 'blob' : 'tree'}/${ref}/${target}${hash ? '#' + hash : ''}`;
        text = text.split(j.all).join(`${j.bang}[${j.label}](${to})`);
      }
      return text;
    }
    const body = out.join('');
    if (findHits(body + d.title + (d.summary ?? ''), deny).length) throw new Error(`denylist hit in ${d.path}`);
    const fm = { title: d.title, summary: d.summary ?? '', order: i, path: d.path, ref, source: `${gh}/blob/${ref}/${d.path}` };
    writeFileSync(new URL(`${d.slug}.md`, dir), `---\n${Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${body.trim()}\n`);
    keep.add(`${d.slug}.md`);
  }
  for (const f of readdirSync(dir)) if (!keep.has(f)) rmSync(new URL(f, dir));
  for (const f of readdirSync(imgDir)) if (!keepImg.has(f)) rmSync(new URL(f, imgDir));
}

async function syncMirror(full, cfg, ref, deny) {
  const outJson = root(`src/data/mirror/${cfg.slug}.json`);
  const prev = existsSync(outJson) ? JSON.parse(readFileSync(outJson, 'utf8')) : null;
  let used = ref, buf;
  try { buf = await rawFile(full, cfg.file, ref); }
  catch (e) {
    if (e.status !== 404) throw e;
    used = cfg.branch; buf = await rawFile(full, cfg.file, used); // not in the latest release yet
  }
  const m = JSON.parse(buf.toString('utf8'));
  const errs = validateMirror(m);
  if (errs.length) throw new Error(`invalid ${cfg.file}: ${errs.join(', ')}`);
  const hits = findHits(JSON.stringify(m), deny);
  if (hits.length) throw new Error(`denylist hit in ${cfg.file}`);

  const imgDir = root(`public/mirror/${cfg.slug}/`);
  mkdirSync(imgDir, { recursive: true });
  const shots = [];
  const keep = new Set();
  for (const s of m.screenshots) {
    const name = s.role === 'hero' ? 'hero.jpg' : `${s.path.split('/').pop().replace(/\.\w+$/, '').replace(/[^\w-]/g, '-')}.jpg`;
    const meta = await (await request(`https://api.github.com/repos/${full}/contents/${encodeURI(s.path)}?ref=${encodeURIComponent(used)}`)).json();
    const old = prev?.screenshots?.find((p) => p.src === `/mirror/${cfg.slug}/${name}`);
    if (!(old && old.sha === meta.sha && existsSync(new URL(name, imgDir)))) {
      const img = sharp(await rawFile(full, s.path, used)).resize({ width: 2000, withoutEnlargement: true }).flatten({ background: '#ffffff' });
      await img.jpeg({ quality: 82, mozjpeg: true }).toFile(new URL(name, imgDir).pathname);
    }
    const { width, height } = await sharp(new URL(name, imgDir).pathname).metadata();
    shots.push({ path: s.path, src: `/mirror/${cfg.slug}/${name}`, alt: s.alt, caption: s.caption ?? null, role: s.role ?? 'gallery', width, height, sha: meta.sha });
    keep.add(name);
  }
  for (const f of readdirSync(imgDir)) if (!keep.has(f) && f !== 'docs') rmSync(new URL(f, imgDir));
  await syncDocs(full, m.docs ?? [], used, cfg.slug, shots, deny);

  mkdirSync(root('src/data/mirror/'), { recursive: true });
  const { $comment, ...rest } = m;
  writeFileSync(outJson, JSON.stringify({ ...rest, screenshots: shots, source: { repo: full, file: cfg.file, ref: used } }, null, 2) + '\n');
  console.log(`[sync] mirrored ${full}/${cfg.file}@${used}`);
}

async function main() {
  const deny = loadDenylist({ required: !!process.env.CI });
  const now = Date.now();
  const repos = await get(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner`);
  const tagged = (r) => (r.topics ?? []).some((t) => t.startsWith('portfolio-'));
  const chosen = repos.filter((r) => !r.fork && !r.private && (tagged(r) || overrides.include.includes(r.name)));

  const out = {};
  for (const r of chosen) {
    const langs = await get(r.languages_url);
    const total = Object.values(langs).reduce((a, b) => a + b, 0) || 1;
    const entry = {
      name: r.name,
      url: r.html_url,
      homepage: r.homepage || null,
      pushedAt: r.pushed_at,
      createdAt: r.created_at,
      stars: r.stargazers_count,
      licence: r.license?.spdx_id ?? null,
      activityStatus: statusOf(r, now),
      languages: Object.entries(langs).sort((a, b) => b[1] - a[1]).slice(0, 4)
        .map(([name, bytes]) => ({ name, share: Math.round((bytes / total) * 1000) / 10 })),
      weekly: await weeklyCommits(r.full_name, previous[r.name]?.weekly).catch(() => previous[r.name]?.weekly ?? null),
      latestRelease: null,
      releases: [],
    };
    let pub = [];
    try {
      const rel = await get(`https://api.github.com/repos/${r.full_name}/releases?per_page=100`);
      pub = rel.filter((x) => !x.draft);
      if (pub[0]) entry.latestRelease = { tag: pub[0].tag_name, date: pub[0].published_at };
      if (overrides.releases.includes(r.name)) {
        entry.releases = pub.map((x) => ({ tag: x.tag_name, name: x.name || x.tag_name, date: x.published_at, prerelease: x.prerelease }));
        writeReleaseNotes(r.name, pub, deny);
      }
    } catch (e) { console.warn(`[sync] releases of ${r.name}: ${e.message}`); }

    const mirror = overrides.mirror?.[r.name];
    if (mirror) {
      // MIRROR_REF (local previews only) reads the site file from a branch before it is merged.
      const ref = (!process.env.CI && process.env.MIRROR_REF) || entry.latestRelease?.tag || r.default_branch;
      try { await syncMirror(r.full_name, { ...mirror, branch: r.default_branch }, ref, deny); }
      catch (e) { console.warn(`[sync] mirror of ${r.name} kept as before (${e.message})`); if (process.env.CI && /denylist/i.test(e.message)) throw e; }
    }

    // Safety: no synced string may contain a denylisted term.
    for (const [k, v] of Object.entries(entry)) {
      const hits = findHits(JSON.stringify(v), deny);
      if (hits.length) { console.warn(`[sync] dropped ${r.name}.${k} (denylist)`); entry[k] = null; }
    }
    out[r.name] = entry;
  }
  writeFileSync(OUT, JSON.stringify({ syncedAt: new Date(now).toISOString(), repos: out }, null, 2) + '\n');
  console.log(`[sync] ${Object.keys(out).length} repositories synced`);
}

main().catch((e) => {
  console.warn(`[sync] GitHub unavailable (${e.message}); keeping the last committed data.`);
  if (process.env.CI && /denylist/i.test(e.message)) process.exit(1);
});
