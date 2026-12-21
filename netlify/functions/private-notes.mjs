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
  const diagnostic = new URL(request.url).searchParams.get('status') === '1';
  const report = (body, status) => reply(diagnostic ? { check: 'notes-access-v2', ...body } : body, status);
  try {
    const sessionUser = await getUser();
    if (!sessionUser?.id) return report({ error: 'Sign in required' }, 401);

    // Only look up the identity associated with the verified session.
    // Check the current role rather than relying on what the session cached.
    const currentUser = await admin.getUser(sessionUser.id);
    const sameAccount = currentUser?.id === sessionUser.id;
    const allowed = sameAccount && Array.isArray(currentUser.roles) && currentUser.roles.includes('notes');
    if (diagnostic) {
      // The caller may inspect only their own signed-in account status.
      return report({
        signedInAs: sessionUser.email ?? null,
        result: !sameAccount ? 'account-record-mismatch' : allowed ? 'approved' :
          !Array.isArray(currentUser.appMetadata?.roles) && currentUser.appMetadata?.roles !== undefined
            ? 'unexpected-role-format' : 'notes-role-not-seen',
        sessionHasNotesRole: Array.isArray(sessionUser.roles) && sessionUser.roles.includes('notes'),
      }, allowed ? 200 : 403);
    }
    if (!allowed) return reply({ error: 'Notes access required' }, 403);
    return reply(catalogue, 200);
  } catch {
    return report({ error: 'Notes sign-in unavailable' }, 503);
  }
}
