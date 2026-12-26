# Kalpa HR Workboard
A responsive, GitHub Pages-ready task management frontend for an HR team.

## Start immediately (demo)
1. Extract this ZIP to your **L&D Web** folder (preferably a new subfolder).
2. Open **index.html** in Chrome or Edge. The sample dashboard loads instantly.
3. Use the **Switch demo user** dropdown in the sidebar (or Demo user on mobile).
4. In manager mode, assign/edit/delete tasks, filter by reportee/status/priority,
   export CSV reports, add demo reportees, and browse task deadlines in Calendar.
5. Switch to any reportee to see only their assigned tasks and update statuses.

Demo mode uses fictitious sample users and browser localStorage. It is not real
authentication, not a shared database, and is not appropriate for confidential
employee information. Demo tasks persist on the same browser/device only.

## Publish the frontend on GitHub Pages
1. Create a new GitHub repository, e.g. hr-workboard.
2. Upload **index.html**, **styles.css**, **app.js**, **config.js** and optionally
   **README.md** and **supabase-setup.sql** to the repository root. Do not upload
   the ZIP itself as the website. Keep all four app files in the same directory.
3. In repository Settings > Pages, use Deploy from a branch, select the main
   branch and /(root), then save. Open the Pages URL displayed after deployment.
4. For a private HR portal, understand your organization's GitHub access and
   Pages visibility settings. Publishing the frontend does not protect the data
   by itself. Obtain company IT approval before processing employee records.

## Enable secure shared team access (required for real multi-user use)
GitHub Pages hosts static files, not a database or authentication server.
The optional Supabase setup provides a shared database, password authentication,
and server-enforced row-level permissions. Use a company-authorized Supabase
project and follow your IT team's data governance requirements.

1. Create a NEW Supabase project. Open SQL Editor and run **supabase-setup.sql**
   once. It creates profiles, tasks, row-level security policies, and a trigger
   that prevents reportees from editing fields other than status.
2. In Authentication settings, disable public user sign-ups. Create or invite
   approved accounts using Authentication > Users. Use unique strong passwords
   or approved password enrollment; do not share or commit passwords.
3. Add each user's profile and reporting relationship using the commented
   examples at the bottom of the SQL file. First run an INSERT for the manager,
   then INSERT reportees with that manager's ID. Use the exact account email.
   Check that each user has one profile and the intended manager_id.
4. In project settings, obtain the project URL and its public anon/publishable
   key. Edit **config.js** to set `supabaseUrl` and `supabaseAnonKey`.
   Never use a service-role key, secret key, token or database password in
   client-side files, GitHub or a public repository.
5. Upload the updated config.js to your Pages repository. Reload the portal.
   The demo switch disappears and the sign-in screen appears.
6. Sign in as manager, create a test task for a reportee. Sign in as that
   reportee on a separate browser, update its status, then refresh manager
   view. Verify unrelated manager/reportee accounts cannot access other teams.
7. Create regular database backups, establish access offboarding and ensure
   company policies permit hosting HR data externally. Restrict export access
   to authorized accounts. For highly sensitive or regulated records, use a
   company-approved environment and security review before production.

### Permissions
- Manager: view and assign tasks to self/direct reports, edit and delete tasks
  assigned to the current team, see reportee status totals, export visible data.
- Reportee: view own assignments, change any of the four task statuses, view
  own calendar and export their own visible tasks. Cannot change title, owner,
  dates, priority, or delete tasks. A manager who reports to another manager
  may manage their direct reports; assignments to themselves are manager-editable.
- Admin (Supabase console): create users, map reporting relationships, remove
  access, manage data. No unprotected in-app admin panel.
- Demo mode is for preview only, with no real access controls.

### Status definitions
- **Not yet started**: assigned but not started.
- **In progress**: actively working toward a deliverable.
- **Ongoing**: recurring or continuous responsibility; status is manual.
- **Completed**: finished.

The calendar displays task due dates (not recurring event instances). Completion
percentage = completed assignments / all assignments x 100. Overdue tasks are
non-completed tasks whose due date is earlier than today's local date.
Shared mode refreshes on sign-in, task mutations, and the Refresh button; it does
not send automated notifications or provide live push updates.

## Files
- index.html: application entry point.
- styles.css: responsive layout and interface.
- app.js: task assignment, dashboard, calendar, CSV exports, demo and shared data.
- config.js: optional shared workspace configuration.
- supabase-setup.sql: server-side schema and permissions.
- README.md: this guide.

No build or npm installation required. The frontend can also be run from a
static local web server (e.g. Python's `python -m http.server 8000` inside the
project folder, then open http://localhost:8000). For the shared mode, use HTTPS
in production. The package contains sample data only.
