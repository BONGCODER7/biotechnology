# Website-only Notes sign-in

The public homepage remains open. The Notes catalogue is served by a Netlify Function only after sign-in and a server-side `notes` role check. Existing direct Google Drive links and permissions are unchanged; neither Drive nor previously published Git history is protected by website sign-in.

Release checklist:

1. In the Netlify project for rpcaucbsh.netlify.app: enable Identity, then choose **Identity → Registration → Registration preferences → Invite only**. Do not enable public signup or auto-grant any role.
2. The site owner invites people via Netlify Identity and assigns the `notes` role only to approved accounts. Restrict who has Netlify team privileges. To remove website access, remove the role or delete the Identity account. Allow for any existing session’s token to refresh.
3. The production build must publish only `dist`. The catalogue lives in `server/notes-catalog.mjs`, outside that publish folder. No API keys or account passwords are needed in Git.
4. Test each case: logged out returns 401; a signed-in account without `notes` returns 403; an approved account can sign in and browse the catalogue; the previous /notes-data.js path returns 404; sign-out hides Notes; public navigation and gallery still load. Verify that invitation emails point to the correct live deployment.
