import { admin, getUser } from '@netlify/identity';
import * as catalogue from '../../server/notes-catalog.mjs';

const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Netlify-CDN-Cache-Control': 'no-store',
  'Vary': 'Cookie',
  'X-Content-Type-Options': 'nosniff',
};
const reply = (body, status) => Response.json(body, { status, headers });

export default async function handler(request) {
  if (request.method !== 'GET') return reply({ error: 'Method not allowed' }, 405);
  try {
    const sessionUser = await getUser();
    if (!sessionUser?.id) return reply({ error: 'Sign in required' }, 401);

    // Only look up the identity associated with the verified session.
    // Check the current role rather than relying on what the session cached.
    const currentUser = await admin.getUser(sessionUser.id);
    if (currentUser?.id !== sessionUser.id ||
        !Array.isArray(currentUser.roles) ||
        !currentUser.roles.includes('notes')) {
      return reply({ error: 'Notes access required' }, 403);
    }
    return reply(catalogue, 200);
  } catch {
    return reply({ error: 'Notes sign-in unavailable' }, 503);
  }
}
