import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createNotesHandler } from '../netlify/functions/private-notes.mjs';
import { fingerprint } from '../server/notes-approvals.mjs';

const origin = 'https://rpcaucbsh.netlify.app';
const owner = '11111111-1111-4111-8111-111111111111';
const student = '22222222-2222-4222-8222-222222222222';
const replacement = '33333333-3333-4333-8333-333333333333';
const email = 'student@example.test';

test('only the owner can grant, revoke or reset; access is bound to the live account', async () => {
  const identities = new Map([
    [owner, { id: owner, email: 'owner@example.test' }],
    [student, { id: student, email }],
    [replacement, { id: replacement, email }],
  ]);
  const records = new Map();
  let session, version = 0;
  const store = {
    getWithMetadata: async key => structuredClone(records.get(key) ?? null),
    setJSON: async (key, data, opts) => {
      const prior = records.get(key);
      if ((opts.onlyIfNew && prior) || (opts.onlyIfMatch && prior?.etag !== opts.onlyIfMatch)) return { modified: false };
      records.set(key, { data: structuredClone(data), etag: String(++version) });
      return { modified: true };
    },
  };
  const handler = createNotesHandler({
    getUser: async () => identities.get(session),
    admin: { getUser: async id => identities.get(id) },
    getStore: options => { assert.equal(options.consistency, 'strong'); return store; },
    ownerFingerprint: fingerprint(owner),
    catalogue: { semesters: ['private catalogue'] },
  });
  const get = (query = '') => handler(new Request(origin + '/notes' + query));
  const post = (body, source = origin) => handler(new Request(origin + '/notes', {
    method: 'POST', headers: { Origin: source, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }));
  assert.equal((await get()).status, 401);
  assert.equal((await post({ action: 'link' })).status, 401);
  session = owner;
  assert.equal((await get()).headers.get('X-Notes-Owner'), '1');
  assert.equal((await post({ action: 'approve', email })).status, 404);
  assert.equal((await post({ action: 'approve', email }, 'https://other.example')).status, 403);
  session = student;
  assert.equal((await get()).status, 403);
  assert.equal((await post({ action: 'approve', email })).status, 403);
  assert.equal((await post({ action: 'revoke', email })).status, 403);
  assert.equal((await post({ action: 'link', email: 'spoof@example.test', accountId: owner })).status, 200);
  assert.equal((await get()).status, 403);
  session = owner;
  assert.equal((await post({ action: 'approve', email: 'spoof@example.test' })).status, 404);
  assert.equal((await post({ action: 'approve', email: ' Student@Example.Test ' })).status, 200);
  assert.equal((await post({ action: 'reset', email })).status, 409);
  session = student;
  const allowed = await get();
  assert.equal(allowed.status, 200);
  assert.deepEqual(await allowed.json(), { semesters: ['private catalogue'] });
  assert.equal(allowed.headers.get('X-Notes-Owner'), null);
  session = replacement;
  assert.equal((await get()).status, 403);
  assert.equal((await post({ action: 'link' })).status, 409);
  session = owner;
  assert.equal((await post({ action: 'revoke', email })).status, 200);
  session = student;
  assert.equal((await get()).status, 403);
  session = owner;
  assert.equal((await post({ action: 'reset', email })).status, 200);
  session = replacement;
  assert.equal((await post({ action: 'link' })).status, 200);
  assert.equal((await get()).status, 403);
  session = owner;
  assert.equal((await post({ action: 'approve', email })).status, 200);
  session = replacement;
  assert.equal((await get()).status, 200);
  session = student;
  assert.equal((await get()).status, 403);
});
