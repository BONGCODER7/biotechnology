import { createHash } from 'node:crypto';
import { admin, getUser } from '@netlify/identity';
import { getStore } from '@netlify/blobs';
import { changeApproval, listForReview, normalizeEmail, readApproval, validId } from '../../server/notes-approvals.mjs';
import * as catalogue from '../../server/notes-catalog.mjs';

// The site owner already approved their own Identity account. Store its
// fingerprint rather than the account ID in this public repository.
const ownerApproval = '4b42c179b9cf7ea88647ee5f255eb0998960c491d78a4785a8cc8634a1d4bda8';
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

function checkExplicitApproval(accountId, list, ownerFingerprint) {
  const id = typeof accountId === 'string' && uuid.test(accountId) ? accountId.toLowerCase() : null;
  const matchesInitial = id !== null && createHash('sha256').update(id).digest('hex') === ownerFingerprint;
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

const origin = 'https://rpcaucbsh.netlify.app';
export function createNotesHandler({ admin, getUser, getStore, catalogue, ownerFingerprint = ownerApproval }) {
  const getApprovals = () => getStore({ name: 'notes-approvals-v1', consistency: 'strong' });

  async function updateApproval(request, currentUser, owner, email) {
    const raw = await request.text();
    if (raw.length > 1024) return reply({ error: 'Request too large' }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return reply({ error: 'Invalid request' }, 400); }
    if (body?.action === 'link') {
      // Ignore any ID or email asserted in the browser; use the verified account.
      const result = await listForReview(getApprovals(), email, currentUser.id.toLowerCase());
      return result.ok ? reply({ state: result.state }, 200) :
        reply({ error: result.status === 409 ? 'This email is already linked. Contact the site owner.' : 'Could not link this account.' }, result.status);
    }
    if (!owner) return reply({ error: 'Owner access required' }, 403);
    const student = normalizeEmail(body?.email);
    if (!student || !['approve', 'revoke', 'reset'].includes(body?.action)) return reply({ error: 'Enter a valid student email.' }, 400);
    const store = getApprovals();
    const record = await readApproval(store, student);
    if (!validId(record?.data?.accountId)) return reply({ error: 'No linked account. Have the student accept their invite, sign in, and select Link my account.' }, 404);
    if (body.action === 'reset' && record.data.state !== 'revoked') {
      return reply({ error: 'Revoke the existing approval before resetting the account link.' }, 409);
    }
    if (body.action === 'approve') {
      const target = await admin.getUser(record.data.accountId);
      if (target?.id?.toLowerCase() !== record.data.accountId || normalizeEmail(target.email) !== student) {
        return reply({ error: 'The linked account no longer matches this email.' }, 409);
      }
    }
    const state = { approve: 'approved', revoke: 'revoked', reset: 'unlinked' }[body.action];
    if (record.data.state === state) return reply({ state }, 200);
    const saved = await changeApproval(store, student, record, state);
    return saved ? reply({ state }, 200) : reply({ error: 'The approval changed. Please try again.' }, 409);
  }

  return async function handler(request) {
    if (!['GET', 'POST'].includes(request.method)) return reply({ error: 'Method not allowed' }, 405);
    if (request.method === 'POST' && (new URL(request.url).origin !== origin ||
        request.headers.get('origin') !== origin ||
        request.headers.get('content-type')?.split(';', 1)[0].trim() !== 'application/json')) {
      return reply({ error: 'Invalid request origin or content type' }, 403);
    }
    const params = new URL(request.url).searchParams;
    const diagnostic = params.get('status') === '1';
    const report = (body, status) => reply(diagnostic ? { check: 'notes-access-v2', policy: 'account-grants-v5', ...body } : body, status);
    try {
      const sessionUser = await getUser();
      if (!sessionUser?.id) return report({ error: 'Sign in required' }, 401);

      // Only look up the identity associated with the verified session.
      // Check the current role rather than relying on what the session cached.
      const currentUser = await admin.getUser(sessionUser.id);
      const sameAccount = currentUser?.id === sessionUser.id;
      const hasNotesRole = sameAccount && Array.isArray(currentUser.roles) && currentUser.roles.includes('notes');
      const list = process.env.NOTES_APPROVED_ACCOUNT_IDS;
      const grant = checkExplicitApproval(sameAccount ? currentUser.id : undefined, list, ownerFingerprint);
      const owner = sameAccount && grant.matchesInitial;
      const email = sameAccount ? normalizeEmail(currentUser.email) : null;
      const verifiedEmail = email === normalizeEmail(sessionUser.email) ? email : null;
      if (request.method === 'POST') {
        if (!sameAccount || !grant.id || !verifiedEmail) return reply({ error: 'Account could not be verified' }, 403);
        return await updateApproval(request, currentUser, owner, verifiedEmail);
      }

      // Preserve the owner's access independently of the student approval store.
      const approval = !owner && verifiedEmail ? (await readApproval(getApprovals(), verifiedEmail))?.data : null;
      const linkedState = grant.id && approval?.accountId === grant.id ? approval.state : null;
      const allowed = sameAccount && (linkedState === 'approved' ||
        (linkedState !== 'revoked' && (hasNotesRole || grant.allowed)));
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
      return Response.json(catalogue, { status: 200, headers: owner ? { ...headers, 'X-Notes-Owner': '1' } : headers });
    } catch {
      return report({ error: 'Notes sign-in unavailable' }, 503);
    }
  };
}

export default createNotesHandler({ admin, getUser, getStore, catalogue });
