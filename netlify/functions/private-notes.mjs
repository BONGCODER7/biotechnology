import { createHash } from 'node:crypto';
import { admin, getUser } from '@netlify/identity';
import * as catalogue from '../../server/notes-catalog.mjs';

// The site owner already approved their own Identity account. Store its
// fingerprint rather than the account ID in this public repository.
const ownerApproval = '4b42c179b9cf7ea88647ee5f255eb0998960c491d78a4785a8cc8634a1d4bda8';
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

function checkExplicitApproval(accountId, list) {
  const id = typeof accountId === 'string' && uuid.test(accountId) ? accountId.toLowerCase() : null;
  const matchesInitial = id !== null && createHash('sha256').update(id).digest('hex') === ownerApproval;
  // A configured list replaces the initial grant; "none" gives no explicit grants.
  const allowed = list === undefined ? matchesInitial : id !== null &&
    list.split(/[\s,]+/).some(entry => uuid.test(entry) && entry.toLowerCase() === id);
  return { id, matchesInitial, allowed };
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
  const params = new URL(request.url).searchParams;
  const diagnostic = params.get('status') === '1';
  const report = (body, status) => reply(diagnostic ? { check: 'notes-access-v2', policy: 'account-grants-v4', ...body } : body, status);
  try {
    const sessionUser = await getUser();
    if (!sessionUser?.id) return report({ error: 'Sign in required' }, 401);

    // Only look up the identity associated with the verified session.
    // Check the current role rather than relying on what the session cached.
    const currentUser = await admin.getUser(sessionUser.id);
    const sameAccount = currentUser?.id === sessionUser.id;
    const hasNotesRole = sameAccount && Array.isArray(currentUser.roles) && currentUser.roles.includes('notes');
    const list = process.env.NOTES_APPROVED_ACCOUNT_IDS;
    const grant = checkExplicitApproval(sameAccount ? currentUser.id : undefined, list);
    const allowed = sameAccount && (hasNotesRole || grant.allowed);
    if (diagnostic) {
      // The caller may inspect only their own signed-in account status.
      return report({
        signedInAs: sessionUser.email ?? null,
        // Only an explicitly requested self-check may return the caller's
        // verified Identity ID. Never return a different account's ID.
        ...(params.get('account') === '1' && sameAccount && grant.id ? { accountId: grant.id } : {}),
        result: !sameAccount ? 'account-record-mismatch' : allowed ? 'approved' :
          !Array.isArray(currentUser.appMetadata?.roles) && currentUser.appMetadata?.roles !== undefined
            ? 'unexpected-role-format' : 'notes-role-not-seen',
        // A short reason distinguishes a mismatched Identity ID from a
        // deployment configuration override without returning role lists.
        supportCode: allowed ? 'OK' : !sameAccount ? 'G1' : grant.id === null ? 'G2' :
          list !== undefined ? grant.matchesInitial ? 'G3' : 'G4' :
          grant.matchesInitial ? 'G5' : 'G6',
        sessionHasNotesRole: Array.isArray(sessionUser.roles) && sessionUser.roles.includes('notes'),
      }, allowed ? 200 : 403);
    }
    if (!allowed) return reply({ error: 'Notes access required' }, 403);
    return reply(catalogue, 200);
  } catch {
    return report({ error: 'Notes sign-in unavailable' }, 503);
  }
}
