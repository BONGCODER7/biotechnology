# Invite-only Notes release checklist

Do not merge before the prerequisites are complete. This branch does not change production.

1. Use owner-controlled Google Drive folders or files, containing material you may share. Set General access to Restricted, check inherited permissions and share as Viewer with the same Google accounts you approve for Notes. For old links, ask the actual file owners to remove broad sharing. Git history, copied links, earlier deployments and downloaded copies cannot be recalled by this website change.
2. In the correct Netlify project, enable Identity and choose Identity → Registration → Registration preferences → Invite only. Invite the intended users and assign the `notes` role in Netlify. Do not auto-grant roles. Only the people authorized to manage access should have project team privileges. The website role does not grant Google Drive access.
3. Set `PRIVATE_NOTES_URLS` as a Functions-only production environment variable. Use a JSON object with keys `course-id:resource-id` from the catalog and values containing verified restricted Drive URLs. Never commit working links or credentials. The build must publish only `dist`.
4. Verify the public homepage, sign-in and invitation flow, and check that the function returns 401 when logged out, 403 for an account without the role, and Notes data only for an approved account. Confirm direct Drive access is also denied for unauthorized Google accounts. Confirm /notes-data.js no longer serves public data and that sign-out hides Notes.
5. To revoke access, remove the Netlify role and Drive Viewer permissions. Netlify roles in existing sessions update on token refresh. Previously downloaded copies cannot be revoked.
