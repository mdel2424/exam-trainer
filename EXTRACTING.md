# Extract into your own repository

Copy **exam-trainer/** only. It has no dependency on its parent, supplied PDFs, the old course site or this Codex session. The old app's compatibility scripts stay in legacy-course-site/. Source maps retain filenames/page references; source PDFs are not needed by the runtime.

1. In the current folder, export to a **new, nonexistent directory**. This copies source, packs, tests, workflow and handoff documents; it excludes generated output, dependencies, QA artifacts, Git metadata and browser progress.

   ```sh
   cd /path/to/exam-trainer
   npm run export:project -- "$HOME/projects/exam-trainer"
   cd "$HOME/projects/exam-trainer"
   npm ci
   npm run build
   npm test
   ```

   Choose another destination if that path already exists. The exporter refuses to overwrite it. Open `dist/index.html` to check the exported app. For the full browser checks, install Chromium with `npx playwright install chromium`, then run `npm run test:browser` and `npm run test:sync`.

2. Initialize a new Git history, keeping the current course checkout intact:

   ```sh
   git init -b main
   git add .
   git commit -m "Create reusable exam trainer"
   ```

3. Create an **empty GitHub repository** through GitHub's New repository page. Choose the name/visibility you want; skip its README, license and gitignore initialization because this folder already has content. Copy the repository's HTTPS or SSH clone URL, then run the commands below after replacing `YOUR_NEW_REPO_URL` with that URL:

   ```sh
   git remote add origin YOUR_NEW_REPO_URL
   git push -u origin main
   ```

   Use your normal GitHub Git authentication. The browser's Gist token has only Gist permission and is not a repository-push credential. No personal token belongs in the repo or Pages secrets.

4. In the new repo, open **Settings → Pages → Build and deployment → Source → GitHub Actions**. The included workflow builds, runs core/browser/sync tests, and publishes `dist/`. If the first run happened before Pages was enabled, rerun **Publish exam trainer** in Actions. Follow the URL from the successful deployment. Pages availability for private repositories depends on the GitHub plan; see [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

5. Before changing URLs, use the current trainer's Sync page to **Sync now** and **Export progress**. On the new site, connect to the **same GitHub account** to discover the existing trainer Gist. Import your export if you used local-only progress, or for any edits that had not uploaded. Browser storage is tied to the site origin; copying source files does not copy browser progress. On the same origin, storage keys are shared across paths.

Keep the original course folder until you've opened the new page and checked that your history arrived. The original site continues to work with its already-generated embedded trainer; ongoing universal development belongs in the new repository.

For your next Codex session, open the new repository and say:

> Read AGENTS.md and HANDOFF.md. This is my universal exam trainer. Add a new exam using NEW-EXAM-PROMPT.md and the material folder I provide. Keep existing exams and progress compatible.

The current project has been tested from an isolated exported folder with no course-site sibling. Remote repository creation/push is left to these steps; no new remote repository has been created from this session.
