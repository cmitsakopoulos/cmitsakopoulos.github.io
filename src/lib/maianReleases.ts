import { getCollection } from 'astro:content';

/** The place of a release on the release notes page: v5.2.2 → v5-2-2. */
export const anchor = (tag: string) => tag.replace(/^v\.?/, 'v').replace(/\./g, '-');

/** Every Mai An release, newest first, as mirrored from GitHub. Each note's own headings ("Added", "Fixed", …) repeat
 *  from release to release, so their ids get the release in front: #v5-2-2-added. */
export async function maianReleases() {
  const all = await getCollection('releases', (e) => e.data.repo === 'Mai-An-Lab');
  return all.sort((a, b) => b.data.date.localeCompare(a.data.date)).map((e) => ({
    ...e.data, id: e.id, body: e.body ?? '', anchor: anchor(e.data.tag), version: e.data.tag.replace(/^v\.?/, ''),
    html: (e.rendered?.html ?? '').replace(/(<h[2-6] id=")/g, `$1${anchor(e.data.tag)}-`),
  }));
}
