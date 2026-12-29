import { searchItems } from '../../../lib/maianSearch';

export const GET = async () => new Response(JSON.stringify(await searchItems()), { headers: { 'Content-Type': 'application/json' } });
