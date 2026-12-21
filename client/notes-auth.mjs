import { acceptInvite, handleAuthCallback, login, logout } from '@netlify/identity';
const el = id => document.getElementById(id);
const signIn = el('notes-login'), invite = el('notes-invite'), signOut = el('notes-logout');
const status = el('notes-auth-status'), library = el('notes-library');
const link = el('notes-link-account'), managePanel = el('notes-manage-panel');
const manage = el('notes-manage'), manageStatus = el('notes-manage-status');
let inviteToken, pending = false;

async function changeAccess(action, email) {
  const response = await fetch('/.netlify/functions/private-notes', {
    method: 'POST', cache: 'no-store', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, email }),
  });
  const details = await response.json();
  if (!response.ok) throw Error(details.error || 'The change could not be saved.');
  return details;
}

link.addEventListener('click', async () => {
  link.disabled = true;
  try {
    const result = await changeAccess('link');
    if (result.state === 'approved') await checkAccess();
    else status.textContent = 'Account linked. The site owner still needs to approve your access.';
  } catch (error) { status.textContent = error.message || 'Could not link your account.'; }
  finally { link.disabled = false; }
});

manage.addEventListener('submit', async event => {
  event.preventDefault();
  const action = event.submitter?.value;
  if (!['approve', 'revoke', 'reset'].includes(action)) return;
  const email = el('notes-student-email').value.trim();
  const buttons = [...manage.querySelectorAll('button')];
  if (buttons.some(button => button.disabled)) return;
  buttons.forEach(button => { button.disabled = true; });
  manageStatus.textContent = 'Saving…';
  try {
    await changeAccess(action, email);
    manageStatus.textContent = action === 'approve' ?
      'Access approved. The student can open Notes now.' : action === 'revoke' ?
      'Access revoked for this linked account.' : 'Link reset. The student can link their new account for review.';
  } catch (error) { manageStatus.textContent = error.message || 'Could not save the change.'; }
  finally { buttons.forEach(button => { button.disabled = false; }); }
});

async function checkAccess() {
  const response = await fetch('/.netlify/functions/private-notes', {cache:'no-store', credentials:'same-origin'});
  link.hidden = managePanel.hidden = true;
  if (response.status === 401) {
    invite.hidden = true;
    signIn.hidden = false;
    status.textContent = 'Use the email address that received your invitation.';
    return;
  }
  if (response.status === 403) {
    signIn.hidden = invite.hidden = true;
    signOut.hidden = link.hidden = false;
    status.textContent = 'This account has not been granted Notes access.';
    try {
      const check = await fetch('/.netlify/functions/private-notes?status=1', {
        cache: 'no-store', credentials: 'same-origin',
      });
      const details = await check.json();
      if (details.check !== 'notes-access-v2') return;
      if (check.ok && details.result === 'approved') {
        status.textContent = 'Your Notes access is approved. Refresh the page to load the library.';
        return;
      }
      const messages = {
        'notes-role-not-seen': 'Netlify did not return the Notes role for this account. (N1)',
        'unexpected-role-format': 'Netlify returned the Notes permission in an unexpected format. (N2)',
        'account-record-mismatch': 'Netlify could not match your sign-in to an account record. (N3)',
      };
      const reason = Object.hasOwn(messages, details.result) ? messages[details.result] :
        check.status === 401 ? 'Your session ended. Sign in again. (N4)' : 'The permission check could not finish. (N5)';
      const account = typeof details.signedInAs === 'string' ? `Signed in as ${details.signedInAs}. ` : '';
      status.textContent = account + reason;
    } catch { /* Leave the original denial visible if the status check is down. */ }
    return;
  }
  if (!response.ok) throw Error('Notes unavailable');
  window.renderPrivateNotes(await response.json());
  signIn.hidden = invite.hidden = true;
  signOut.hidden = library.hidden = false;
  managePanel.hidden = response.headers.get('X-Notes-Owner') !== '1';
  status.textContent = 'Signed in to Notes.';
}

function submit(form, action, failure) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (pending) return;
    pending = true;
    const button = form.querySelector('button');
    button.disabled = true;
    try { await action(); }
    catch { status.textContent = failure; }
    finally {
      form.querySelector('input[type=password]').value = '';
      button.disabled = false;
      pending = false;
    }
  });
}
async function afterAuth() {
  signIn.hidden = invite.hidden = true;
  signOut.hidden = false;
  try { await checkAccess(); }
  catch { status.textContent = 'Signed in, but Notes could not load. Refresh to try again.'; }
}
submit(signIn, async () => {
  await login(el('notes-email').value.trim(), el('notes-password').value);
  await afterAuth();
}, 'Could not sign in. Check your invitation email and password.');
submit(invite, async () => {
  if (!inviteToken) throw Error('Missing invite');
  await acceptInvite(inviteToken, el('notes-new-password').value);
  inviteToken = undefined;
  await afterAuth();
}, 'Could not accept this invitation. Ask the site owner to reissue it.');
signOut.addEventListener('click', async () => {
  signOut.disabled = true;
  library.hidden = managePanel.hidden = link.hidden = true;
  try { await logout(); location.reload(); }
  catch { status.textContent = 'Could not sign out. Try again before leaving a shared device.'; signOut.disabled = false; }
});
async function start() {
  try {
    if (/(?:^#|&)invite_token=/.test(location.hash)) {
      const result = await handleAuthCallback();
      if (result?.type !== 'invite' || !result.token) throw Error('Invalid invite');
      inviteToken = result.token;
      history.replaceState(history.state, '', '#notes');
      invite.hidden = false;
      status.textContent = 'Choose a password to accept your invitation.';
    } else await checkAccess();
  } catch { status.textContent = 'Notes sign-in is unavailable. Please try again later.'; }
}
start();
