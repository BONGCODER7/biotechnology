# Website-only Notes sign-in

The public homepage remains open. The Notes catalogue is served by a Netlify Function only after sign-in and a server-side `notes` role check. Existing direct Google Drive links and permissions are unchanged; neither Drive nor previously published Git history is protected by website sign-in.

Release checklist:

1. In the Netlify project for rpcaucbsh.netlify.app: enable Identity, then choose **Identity → Registration → Registration preferences → Invite only**. Do not enable public signup or auto-grant any role.
2. The site owner invites people via Netlify Identity and assigns the `notes` role only to approved accounts. Restrict who has Netlify team privileges. To remove website access, remove the role or delete the Identity account. Allow for any existing session’s token to refresh.
3. The production build must publish only `dist`. The catalogue lives in `server/notes-catalog.mjs`, outside that publish folder. No API keys or account passwords are needed in Git.
4. Test each case: logged out returns 401; a signed-in account without `notes` returns 403; an approved account can sign in and browse the catalogue; the previous /notes-data.js path returns 404; sign-out hides Notes; public navigation and gallery still load. Verify that invitation emails point to the correct live deployment.

## Student access requests

1. In Netlify, enable **Forms → Enable form detection**, then run a fresh production deploy. Confirm that `notes-access-request` appears under Active forms. The website hides the request fields if Netlify hasn't registered the form.
2. Select **Forms → Submission notifications → Add notification** and enable email notification for `notes-access-request` to an active Netlify team member responsible for review.
3. Review each submission in **Forms → notes-access-request**. Compare the student's name, roll number, and email before approving. To approve, invite that email under **Identity → Users** and assign the `notes` role. A form submission never creates an account or grants access.
4. Submit a labeled test request from the live Notes page to verify dashboard receipt and alerts. Check the spam view for missing test requests. Delete test submissions and any student details you no longer need.
