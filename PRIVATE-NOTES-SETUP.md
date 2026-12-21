# Website-only Notes sign-in

The public homepage remains open. The Notes catalogue is served by a Netlify Function only after sign-in and a server-side approval check (a linked-account approval or a legacy grant). Existing direct Google Drive links and permissions are unchanged; neither Drive nor previously published Git history is protected by website sign-in.

Release checklist:

1. In the Netlify project for rpcaucbsh.netlify.app: enable Identity, then choose **Identity → Registration → Registration preferences → Invite only**. Do not enable public signup or auto-grant any role.
2. The site owner invites people via Netlify Identity and approves the linked account on the website. Restrict who has Netlify team privileges. Legacy role and environment grants are still supported; do not use them for new approvals.
3. The production build must publish only `dist`. The catalogue lives in `server/notes-catalog.mjs`, outside that publish folder. No API keys or account passwords are needed in Git.
4. Test each case: logged out returns 401; a signed-in account without an approval returns 403; an approved account can sign in and browse the catalogue; the previous /notes-data.js path returns 404; sign-out hides Notes; public navigation and gallery still load. Verify that invitation emails point to the correct live deployment.

## Student access requests

1. In Netlify, enable **Forms → Enable form detection**, then run a fresh production deploy. Confirm that `notes-access-request` appears under Active forms. The website hides the request fields if Netlify hasn't registered the form.
2. Select **Forms → Submission notifications → Add notification** and enable email notification for `notes-access-request` to an active Netlify team member responsible for review.
3. Review each submission in **Forms → notes-access-request**. Compare the student's name, roll number, and email before approving. Invite that email under **Identity → Users**. A form submission and an invitation do not grant access.
   - The student accepts the email invite, signs in, and selects **Link my account for approval** on Notes.
   - The owner signs in, opens **Manage Notes access**, enters the same email, and selects **Approve access**. **Revoke access** reverses it. No role editing, account ID exchange, or new deploy is needed for new approvals.
4. Submit a labeled test request from the live Notes page to verify dashboard receipt and alerts. Check the spam view for missing test requests. Delete test submissions and any student details you no longer need.

## Legacy role and explicit grants

N1 means sign-in passed but the Notes approval has not been recognized. Prefer the owner panel above. If maintaining a legacy account, ask the approved person to open the [Notes account self-check](https://rpcaucbsh.netlify.app/.netlify/functions/private-notes?status=1&account=1) while signed in. Use the `accountId` shown with their signed-in email; it is the ID the live site checks, which can differ from the ID in a dashboard URL. Verify the request and the account you intend to approve before adding the ID. Never ask for the person's password, login link, cookies, or session token. Under **Project configuration → Environment variables**, set **NOTES_APPROVED_ACCOUNT_IDS** for production Functions to the comma-separated account IDs you explicitly approve, including the site owner's ID if they should retain their direct approval. Redeploy production for changes to take effect. [Netlify Functions environment variable guide](https://docs.netlify.com/build/functions/environment-variables/)

If the setting is absent, the only built-in explicit grant is for the site owner's account approved during setup. Setting the variable replaces that grant; set it to `none` to disable all explicit grants. Setting the list does not change Identity roles. To revoke access, remove the ID from that list and remove the `notes` role as applicable. Never put student emails, roll numbers, account IDs, or credentials into the public repository.

The panel stores the linked Identity account ID and its approval state in a site-private Netlify Blobs store. The website verifies both the email and the live account ID. For a replaced account, revoke the old link, use **Reset revoked link**, and have the student link the new account; for a legacy grant, remove its Identity role and environment entry as well when revoking access.
