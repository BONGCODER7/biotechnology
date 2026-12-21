import { getUser } from '@netlify/identity';
import * as catalogue from '../../server/notes-catalog.mjs';
function accessFor(user) {
  if (!user) return 401;
  return Array.isArray(user.roles) && user.roles.includes("notes") ? 200 : 403;
}
const headers = {'Cache-Control':'private, no-store, max-age=0','Netlify-CDN-Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const reply = (body, status) => Response.json(body, { status, headers });

function validDriveLink(raw) {
  if (typeof raw !== 'string') return '';
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && url.hostname === 'drive.google.com' &&
      !url.username && !url.password && !url.port &&
      /^\/(?:drive\/folders|file\/d)\/[A-Za-z0-9_-]+\/?$/.test(url.pathname) ? url.href : '';
  } catch { return ''; }
}
export default async function handler(request) {
  if (request.method !== 'GET') return reply({error:'Method not allowed'},405);
  let user;
  try { user = await getUser(); }
  catch { return reply({error:'Notes sign-in unavailable'},503); }
  const status = accessFor(user);
  if (status !== 200) return reply({error:status === 401 ? 'Sign in required' : 'Notes access required'},status);
  return reply(catalogue, 200);
}
