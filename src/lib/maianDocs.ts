import { getCollection } from 'astro:content';

/** Mai An docs mirrored from the repo, in the order its site file lists them. */
export async function maianDocs() {
  const all = await getCollection('mirrorDocs', (e) => e.id.startsWith('mai-an/'));
  return all.sort((a, b) => a.data.order - b.data.order).map((e) => ({ ...e, slug: e.id.replace(/^mai-an\//, '') }));
}
