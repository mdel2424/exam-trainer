# Publish the public trainer

Create a fresh source export for a new repository. The export contains the app, the original demo, tests and the Pages workflow. It excludes private exam packs, source materials, progress backups, generated sites and previous Git history.

```sh
npm run export:project -- /absolute/path/to/new-folder
cd /absolute/path/to/new-folder
npm ci
npm run build
npm test
```

The destination's parent must exist, and the destination itself must be new. Open `dist/index.html` to try the demo. Initialize the export as a new Git repository and connect it to a new, empty GitHub repository. Check the Git author and committer settings before committing if you want to keep your name or email out of the commit metadata. The chosen GitHub account or organization will be visible as the repository owner.

```sh
git init -b main
git add .
git commit -m "Initial public release"
git remote add origin YOUR_NEW_REPO_URL
git push -u origin main
```

For hosting, select **GitHub Actions** under **Settings → Pages → Build and deployment**. The workflow tests and uploads `dist/` with the public demo. Keep `dist-private/` on your device. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

If an earlier repository tracked school data, keep that repository private. Deleting the files in a new commit leaves older commits accessible. Check any former deployments, workflow artifacts, releases and other copies separately. [GitHub's guide to removing sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
