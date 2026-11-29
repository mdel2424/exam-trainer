# Exam trainer

Read README.md, HANDOFF.md and AUTHORING.md before making changes. This is a standalone project.

## Scope and privacy

- Keep this a minimal material-to-question trainer. Learners practice with short feedback and separate wrong-answer logs. A Codex session prepares each pack from material supplied by the learner.
- Put personal notes, source documents, progress backups and course-specific fixtures in `private/`. Author personal packs under `private/exams/<slug>/` with `exam.json` and `SOURCE-MAP.md`, then run `node scripts/register-exam.mjs <slug>`. Publish the original demonstration pack only. `npm run build:private` generates the local study site in `dist-private/`. The public build, Pages and public source exporter use the demo.
- Read sources before authoring. Real exercises retain the original task/data and precise locators. MCQ conversions, new scenarios and changed numbers are synthetic. Cite real parent question IDs when available. Flag missing material and distinguish supplied answer keys from inferred answers.
- Give every question a short explanation, source locator and honest answer status. MCQs need one defensible answer and stable option IDs. Numerical answers need independently checked values and tolerances. Written answers use a concise rubric and learner self-rating.
- Keep existing exam, question and option IDs. Answer-bearing edits automatically produce new revisions. An unrelated assessment needs a new exam ID.

## Implementation and progress

- Edit `web/` and the relevant pack, then build. Both output directories are generated and ignored. Keep dependencies inside this project.
- Keep progress version 1 compatible or implement and test an explicit migration. Backups merge progress and exclude credentials. `core.js` owns validation, grading, history and deterministic merges. `app.js` owns routing, UI and local storage. `sync.js` owns GitHub transport, connection settings and the durable outbox.
- Attempts are immutable UUID events. Notes use timestamps, including empty-note clears. Shared sessions merge response fields independently. New runs win by creation time. Use `nextTime(doc)` for edits so imported future clocks remain comparable. Preserve commutative, associative and idempotent merges and caller immutability.
- Gist marker is `exam-trainer-sync.json` with app `exam-trainer` and version 1. A browser may write only `exam-trainer-device-<device-id>.json` for its own device. Validate remote owner, visibility and format before applying data.
- Keep tokens in local connection settings and send them only to `api.github.com`. Keep them out of progress, exports, Gists, logs, screenshots, sources and CI. Raw Gist requests are unauthenticated. Explain unlisted Gist visibility during setup.
- Preserve offline drafts and the persistent outbox. Edits during upload remain pending. Disconnect removes local credentials and preserves local/cloud history. Sync covers all exams. Exam views and logs stay separate.

## Verification

Run `npm run build` and `npm test`. For UI changes run `npm run test:browser` and inspect desktop and narrow screenshots. For sync/progress changes also run `npm run test:sync`. Install dependencies with `npm ci` and Chromium with `npx playwright install chromium` if needed. Browser tests use simulated GitHub credentials and API responses.

See EXTRACTING.md for public exports and Git history. Keep private packs in local storage on disk and source backups in your own private storage.
