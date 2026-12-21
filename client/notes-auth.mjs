import { acceptInvite, handleAuthCallback, login, logout } from '@netlify/identity';
const el = id => document.getElementById(id);
const signIn = el('notes-login'), invite = el('notes-invite'), signOut = el('notes-logout');
const status = el('notes-auth-status'), library = el('notes-library');
let inviteToken, pending = false;

async function checkAccess() {
  const response = await fetch('/.netlify/functions/private-notes', {cache:'no-store', credentials:'same-origin'});
  if (response.status === 401) {
    invite.hidden = true;
    signIn.hidden = false;
    status.textContent = 'Use the email address that received your invitation.';
    return;
  }
  if (response.status === 403) {
    signIn.hidden = invite.hidden = true;
    signOut.hidden = false;
    status.textContent = 'This account has not been granted Notes access.';
    return;
  }
  if (!response.ok) throw Error('Notes unavailable');
  window.renderPrivateNotes(await response.json());
  signIn.hidden = invite.hidden = true;
  signOut.hidden = library.hidden = false;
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
  library.hidden = true;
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
