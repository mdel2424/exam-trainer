# Exam trainer: instructions for a fresh session

Read README.md, HANDOFF.md and AUTHORING.md before making changes. This folder is a standalone project; do not assume access to its original sample-course repository or a previous conversation.

## User intent

Keep this a minimal material-to-question trainer. Codex reads supplied lecture notes, practice exams/quizzes and professor guidance and produces an exam pack. The site offers a mix of real and synthetic questions, brief explanations and a separate wrong-answer log per exam. The learner seeks deeper explanations elsewhere. Do not add a lecture viewer, elaborate study planner, runtime AI generation or backend unless requested.

## Pack authoring

- Keep web/ generic. Each new assessment belongs in exams/<unique-slug>/exam.json and SOURCE-MAP.md. Register it using scripts/register-exam.mjs. Give it a short tabLabel, meaningful course/title, scope and date when known. Preserve other packs.
- Read sources before authoring. Real exercises retain the original task/data and precise locators. MCQ conversions, new scenarios and changed numbers are synthetic. Cite real parent question IDs when available. Flag missing materials; never invent professor emphasis or official solutions.
- Every question needs a short explanation, source locator and honest answerStatus. MCQs need one defensible answer and stable option IDs. Numerical fields need independently checked values and tolerances. Written answers need a concise rubric and learner self-rating; do not claim semantic auto-grading.
- Keep existing exam/question/option IDs. IDs are namespaced by exam. Answer-bearing edits produce new revisions automatically. An unrelated new assessment needs a new exam ID, even if its question IDs happen to match.
- Do not publish supplied PDFs/notes themselves unless the user requests it. Paths in source metadata are descriptive, not runtime file dependencies.

## Implementation and progress

- Edit web/ and packs, then build. dist/ is generated and ignored. No scripts here may depend on a parent/sibling course directory.
- Per-exam records and sessions live under exam-trainer-progress-v1. Keep progress version 1 compatible or write/test an explicit migration. Export/import must merge histories and exclude credentials.
- core.js owns validation, grading, history and deterministic progress merge. app.js owns hash routing/UI and local storage. sync.js owns GitHub transport, connection settings and a durable outbox. README/HANDOFF describe the sync format.
- Attempts are immutable UUID events. Notes use timestamps, including empty-note clears. Shared sessions merge response fields independently; new runs win by creation time. Use nextTime(doc) for edits so imported future clocks remain comparable. Preserve commutative, associative, idempotent merges and caller immutability.
- Gist marker: exam-trainer-sync.json, app exam-trainer/version 1. Each browser writes ONLY exam-trainer-device-<device-id>.json. Never replace/delete another browser's file or unrelated Gists. Validate owner, secret visibility and format before applying remote data.
- Tokens stay in local connection settings and go only to api.github.com. Never include them in progress, exports, Gists, logs, screenshots, source files or CI secrets. Raw gist.githubusercontent.com reads are unauthenticated. Explain unlisted Gist visibility in setup.
- Preserve offline drafts and the persistent outbox. Edits during upload must remain pending. Disconnect removes local credentials while preserving local/cloud history. Sync is global; exam views and logs remain separate.

## Verification and hosting

Run npm run build and npm test. For UI changes run npm run test:browser; for sync/progress changes also run npm run test:sync. Install dependencies with npm ci and Chromium with npx playwright install chromium if needed. Inspect relevant desktop/narrow screenshots. Tests simulate GitHub with fake tokens; report that live-account verification remains separate.

The standalone Pages workflow publishes dist/ on main. Source materials and browser progress are not part of deployment. Follow EXTRACTING.md for moving from the original course checkout. In that original checkout only, its own legacy-course-site/scripts/embed-trainer.mjs builds/copies this app; that adapter is deliberately outside this portable folder.
