# Verification

- `npm run build` generates the public demo. `npm test` checks grading, progress merge, practice actions, MathML, public/private build isolation and the public export.
- `npm run build:private` builds the packs in the local registry. Run `node scripts/build.mjs --private --check` to verify the generated files. Check answers against your source materials when authoring new packs.
- `npm run test:browser` exercises the public demo and additional fictional fixtures at desktop and narrow widths. It covers offline practice, draft persistence, the wrong-answer log, independent exam views, maths and progress import/export.
- `npm run test:sync` exercises two browser contexts with a simulated GitHub API and test tokens. Real-account verification is separate.

Install Chromium with `npx playwright install chromium` if needed. Screenshots and reports go to `artifacts/` or the directory specified by `TRAINER_ARTIFACTS_DIR`.
