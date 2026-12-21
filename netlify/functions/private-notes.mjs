import { createHash } from 'node:crypto';
import { admin, getUser } from '@netlify/identity';
import * as catalogue from '../../server/notes-catalog.mjs';

// The site owner already approved their own Identity account. Store its
// fingerprint rather than the account ID in this public repository.
const ownerApproval = '7697dfbba64d4997b1c3f80573a86267edf5b0db9f7064326cd892dadc524b09';
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

function explicitlyApproved(accountId) {
  if (typeof accountId !== 'string' || !uuid.test(accountId)) return false;
  const id = accountId.toLowerCase();
  const list = process.env.NOTES_APPROVED_ACCOUNT_IDS;
  if (list !== undefined) {
    // A configured list replaces the initial grant; "none" gives no explicit grants.
    return list.split(/[\s,]+/).some(entry => uuid.test(entry) && entry.toLowerCase() === id);
  }
  return createHash('sha256').update(id).digest('hex') === ownerApproval;
}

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
  const report = (body, status) => reply(diagnostic ? { check: 'notes-access-v2', policy: 'account-grants-v1', ...body } : body, status);
  try {
    const sessionUser = await getUser();
    if (!sessionUser?.id) return report({ error: 'Sign in required' }, 401);

    // Only look up the identity associated with the verified session.
    // Check the current role rather than relying on what the session cached.
    const currentUser = await admin.getUser(sessionUser.id);
    const sameAccount = currentUser?.id === sessionUser.id;
    const hasNotesRole = sameAccount && Array.isArray(currentUser.roles) && currentUser.roles.includes('notes');
    const allowed = sameAccount && (hasNotesRole || explicitlyApproved(currentUser.id));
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
