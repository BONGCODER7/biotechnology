import { createHash } from 'node:crypto';

export const fingerprint = (value) => createHash('sha256').update(value).digest('hex');
export const normalizeEmail = (value) => typeof value === 'string' && value.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? value.trim().toLowerCase() : null;
export const validId = (value) => typeof value === 'string' &&
  /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value);

const key = (email) => 'account-' + fingerprint(email);
export const readApproval = (store, email) => store.getWithMetadata(key(email), { type: 'json' });

export async function listForReview(store, email, accountId) {
  if (!email || !validId(accountId)) return { ok: false, status: 400 };
  const prior = await readApproval(store, email);
  if (prior?.data?.state === 'unlinked' && prior.etag) {
    const write = await store.setJSON(key(email), { accountId, state: 'pending' }, { onlyIfMatch: prior.etag });
    return write.modified ? { ok: true, state: 'pending' } : { ok: false, status: 409 };
  }
  if (prior) {
    if (prior.data?.accountId !== accountId) return { ok: false, status: 409 };
    return { ok: true, state: prior.data.state };
  }
  const write = await store.setJSON(key(email), { accountId, state: 'pending' }, { onlyIfNew: true });
  return write.modified ? { ok: true, state: 'pending' } : { ok: false, status: 409 };
}

export async function changeApproval(store, email, record, state) {
  if (!record?.etag || !validId(record.data?.accountId)) return false;
  const write = await store.setJSON(key(email), { accountId: state === 'unlinked' ? null : record.data.accountId, state },
    { onlyIfMatch: record.etag });
  return write.modified;
}
